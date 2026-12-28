-- M4: XP, crystals and streaks (gamification_mechanics.md §1–4, supabase_auth_and_data.md §3–5).
-- Learners read their own rows; every write goes through award_xp(), called by complete_node().

create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source_type text not null check (source_type in ('lesson', 'exercise', 'lab', 'review', 'bonus', 'quest')),
  source_id text not null check (char_length(source_id) between 1 and 200),
  amount integer not null check (amount > 0 and amount <= 100),
  idempotency_key text not null check (char_length(idempotency_key) between 1 and 300),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

comment on table public.xp_events is 'Every XP award. The idempotency key makes retries harmless; XP is never removed.';

create index xp_events_user_created_idx on public.xp_events (user_id, created_at desc);

alter table public.xp_events enable row level security;

create policy "xp_events: read own" on public.xp_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.xp_events from anon, authenticated;
grant select on public.xp_events to authenticated;

create table public.learner_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  crystals integer not null default 0 check (crystals >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  streak_freezes integer not null default 0 check (streak_freezes between 0 and 2),
  last_active_date date,
  updated_at timestamptz not null default now()
);

comment on table public.learner_stats is 'Running totals per learner, kept in step with xp_events by award_xp().';
comment on column public.learner_stats.current_streak is 'Days in a row with 10+ XP, as of last_active_date. Readers treat it as 0 once a full local day is missed.';
comment on column public.learner_stats.last_active_date is 'Latest local date (profile time zone) that counted towards the streak.';

alter table public.learner_stats enable row level security;

create policy "learner_stats: read own" on public.learner_stats
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.learner_stats from anon, authenticated;
grant select on public.learner_stats to authenticated;

-- Records one XP award and updates the learner's totals, crystals and streak
-- in the same transaction. Not callable by learners (only by complete_node(),
-- and by the service role for tests, which pass occurred_at to simulate days).
--
-- Streak rule: a local day (profile time zone) counts once it has 10+ XP. The
-- day after the last counted day extends the streak; any later day restarts it at 1.
--
-- Returns jsonb: xp_awarded (0 when the key was used before), previous_total_xp,
-- total_xp, crystals, current_streak, is_streak_extended.
create function public.award_xp(
  target_user_id uuid,
  xp_source_type text,
  xp_source_id text,
  xp_amount integer,
  award_idempotency_key text,
  occurred_at timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  learner_time_zone text;
  local_date date;
  local_day_xp integer;
  stats_row public.learner_stats%rowtype;
  previous_total_xp integer;
  inserted_row_count integer;
  is_streak_extended boolean := false;
begin
  -- Lock the learner's stats row first, so concurrent awards are applied one at a time.
  insert into public.learner_stats (user_id) values (target_user_id) on conflict (user_id) do nothing;
  select * into stats_row from public.learner_stats where user_id = target_user_id for update;
  previous_total_xp := stats_row.total_xp;

  insert into public.xp_events (user_id, source_type, source_id, amount, idempotency_key, created_at)
  values (target_user_id, xp_source_type, xp_source_id, xp_amount, award_idempotency_key, occurred_at)
  on conflict (user_id, idempotency_key) do nothing;
  get diagnostics inserted_row_count = row_count;

  if inserted_row_count = 0 then
    return jsonb_build_object(
      'xp_awarded', 0,
      'previous_total_xp', previous_total_xp,
      'total_xp', stats_row.total_xp,
      'crystals', stats_row.crystals,
      'current_streak', stats_row.current_streak,
      'is_streak_extended', false
    );
  end if;

  select coalesce(time_zone, 'UTC') into learner_time_zone from public.profiles where id = target_user_id;
  learner_time_zone := coalesce(learner_time_zone, 'UTC');
  local_date := (occurred_at at time zone learner_time_zone)::date;

  -- XP earned on that local day; the bounds keep the query on the (user_id, created_at) index.
  select coalesce(sum(amount), 0) into local_day_xp
  from public.xp_events
  where user_id = target_user_id
    and created_at >= (local_date::timestamp at time zone learner_time_zone)
    and created_at < ((local_date + 1)::timestamp at time zone learner_time_zone);

  if local_day_xp >= 10 and (stats_row.last_active_date is null or stats_row.last_active_date < local_date) then
    stats_row.current_streak := case
      when stats_row.last_active_date = local_date - 1 then stats_row.current_streak + 1
      else 1
    end;
    stats_row.longest_streak := greatest(stats_row.longest_streak, stats_row.current_streak);
    stats_row.last_active_date := local_date;
    is_streak_extended := true;
  end if;

  stats_row.total_xp := stats_row.total_xp + xp_amount;
  -- 1 crystal per 10 XP, counted across awards so remainders aren't lost.
  stats_row.crystals := stats_row.crystals + (stats_row.total_xp / 10 - previous_total_xp / 10);

  update public.learner_stats set
    total_xp = stats_row.total_xp,
    crystals = stats_row.crystals,
    current_streak = stats_row.current_streak,
    longest_streak = stats_row.longest_streak,
    last_active_date = stats_row.last_active_date,
    updated_at = now()
  where user_id = target_user_id;

  return jsonb_build_object(
    'xp_awarded', xp_amount,
    'previous_total_xp', previous_total_xp,
    'total_xp', stats_row.total_xp,
    'crystals', stats_row.crystals,
    'current_streak', stats_row.current_streak,
    'is_streak_extended', is_streak_extended
  );
end;
$$;

revoke execute on function public.award_xp(uuid, text, text, integer, text, timestamptz) from public, anon, authenticated;
grant execute on function public.award_xp(uuid, text, text, integer, text, timestamptz) to service_role;

-- complete_node now awards XP, so its result becomes jsonb.
drop function public.complete_node(text);

-- Records that the signed-in learner finished a roadmap node and awards XP.
--
-- Exercise passes and quiz results are reported by the browser (decision D3),
-- so this function is the trust boundary: published nodes only, in roadmap
-- order, XP once per node (idempotency keys), at most 10 new completions a
-- minute, and review XP capped at 5 a day.
--
-- XP (gamification_mechanics.md §1): lesson 10, exercise 15, lab 40; +5 for a
-- lesson's knowledge check passed first try; 2 for finishing an already
-- completed node again (once per node per local day, 5 a day).
--
-- Returns jsonb with status: 'completed', 'already_completed', 'unknown_node',
-- 'locked' or 'rate_limited'. The first two also carry the award_xp() fields
-- (xp_awarded is the total of this call's awards).
-- Raises insufficient_privilege when called without a signed-in user.
create function public.complete_node(target_node_id text, is_knowledge_check_first_try boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_node public.course_nodes%rowtype;
  learner_time_zone text;
  local_date date;
  inserted_row_count integer;
  todays_review_count integer;
  stats_row public.learner_stats%rowtype;
  review_award jsonb;
  node_award jsonb;
  bonus_award jsonb;
begin
  if current_user_id is null then
    raise exception 'Sign in to save progress' using errcode = 'insufficient_privilege';
  end if;

  select * into target_node
  from public.course_nodes
  where id = target_node_id and is_published;
  if not found then
    return jsonb_build_object('status', 'unknown_node');
  end if;

  if exists (
    select 1 from public.lesson_progress
    where user_id = current_user_id and node_id = target_node_id
  ) then
    select time_zone into learner_time_zone from public.profiles where id = current_user_id;
    learner_time_zone := coalesce(learner_time_zone, 'UTC');
    local_date := (now() at time zone learner_time_zone)::date;

    select count(*) into todays_review_count
    from public.xp_events
    where user_id = current_user_id
      and source_type = 'review'
      and created_at >= (local_date::timestamp at time zone learner_time_zone);

    if todays_review_count < 5 then
      review_award := public.award_xp(
        current_user_id, 'review', target_node_id, 2, 'review:' || target_node_id || ':' || local_date::text
      );
    else
      select * into stats_row from public.learner_stats where user_id = current_user_id;
      review_award := jsonb_build_object(
        'xp_awarded', 0,
        'previous_total_xp', coalesce(stats_row.total_xp, 0),
        'total_xp', coalesce(stats_row.total_xp, 0),
        'crystals', coalesce(stats_row.crystals, 0),
        'current_streak', coalesce(stats_row.current_streak, 0),
        'is_streak_extended', false
      );
    end if;
    return jsonb_build_object('status', 'already_completed') || review_award;
  end if;

  if exists (
    select 1
    from public.course_nodes earlier_node
    where earlier_node.course_slug = target_node.course_slug
      and earlier_node.is_published
      and earlier_node.position < target_node.position
      and not exists (
        select 1 from public.lesson_progress
        where user_id = current_user_id and node_id = earlier_node.id
      )
  ) then
    return jsonb_build_object('status', 'locked');
  end if;

  if (
    select count(*) from public.lesson_progress
    where user_id = current_user_id and completed_at > now() - interval '1 minute'
  ) >= 10 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  insert into public.lesson_progress (user_id, node_id)
  values (current_user_id, target_node_id)
  on conflict do nothing;
  get diagnostics inserted_row_count = row_count;
  if inserted_row_count = 0 then
    return jsonb_build_object('status', 'already_completed', 'xp_awarded', 0);
  end if;

  node_award := public.award_xp(
    current_user_id,
    target_node.node_type,
    target_node_id,
    case target_node.node_type when 'lesson' then 10 when 'exercise' then 15 else 40 end,
    target_node.node_type || ':' || target_node_id
  );

  if is_knowledge_check_first_try and target_node.node_type = 'lesson' then
    bonus_award := public.award_xp(current_user_id, 'bonus', target_node_id, 5, 'knowledge-check:' || target_node_id);
  end if;

  -- Totals come from the latest award; the amount and streak flag cover both.
  return jsonb_build_object('status', 'completed')
    || coalesce(bonus_award, node_award)
    || jsonb_build_object(
      'xp_awarded', (node_award ->> 'xp_awarded')::integer + coalesce((bonus_award ->> 'xp_awarded')::integer, 0),
      'previous_total_xp', node_award -> 'previous_total_xp',
      'is_streak_extended', (node_award ->> 'is_streak_extended')::boolean or coalesce((bonus_award ->> 'is_streak_extended')::boolean, false)
    );
end;
$$;

revoke execute on function public.complete_node(text, boolean) from public, anon;
grant execute on function public.complete_node(text, boolean) to authenticated;

-- Backfill: XP for nodes completed before M4 (no streak history to rebuild).
insert into public.xp_events (user_id, source_type, source_id, amount, idempotency_key, created_at)
select
  progress.user_id,
  node.node_type,
  node.id,
  case node.node_type when 'lesson' then 10 when 'exercise' then 15 else 40 end,
  node.node_type || ':' || node.id,
  progress.completed_at
from public.lesson_progress progress
join public.course_nodes node on node.id = progress.node_id
on conflict (user_id, idempotency_key) do nothing;

insert into public.learner_stats (user_id, total_xp, crystals)
select user_id, sum(amount), sum(amount) / 10
from public.xp_events
group by user_id
on conflict (user_id) do nothing;
