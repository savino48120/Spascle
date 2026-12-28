-- M5: daily quests, quest crystals and streak freezes (gamification_mechanics.md §3, §4, §6).
--
-- Quests are three rows per learner per local date, chosen deterministically
-- from the pool below and stored the first time they are needed, so a refresh
-- can never reroll them. Progress moves only inside award_xp() (XP, lessons,
-- exercises, perfect knowledge checks) and record_code_run(); quest rewards
-- are crystals, granted once when progress first reaches the target.

create table public.daily_quests (
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_date date not null,
  slot smallint not null check (slot between 1 and 3),
  quest_kind text not null check (quest_kind in ('earn-xp', 'complete-lessons', 'complete-exercise', 'perfect-check', 'run-code')),
  target integer not null check (target between 1 and 100),
  reward_crystals integer not null check (reward_crystals between 1 and 50),
  progress integer not null default 0,
  completed_at timestamptz,
  primary key (user_id, quest_date, slot),
  check (progress between 0 and target),
  check ((completed_at is null) = (progress < target))
);

comment on table public.daily_quests is 'Three quests per learner per local date. Written only by security definer functions.';

alter table public.daily_quests enable row level security;

create policy "daily_quests: read own" on public.daily_quests
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.daily_quests from anon, authenticated;
grant select on public.daily_quests to authenticated;

alter table public.learner_stats add column last_code_run_at timestamptz;
comment on column public.learner_stats.last_code_run_at is 'Last run counted towards a run-code quest (rate limit for record_code_run).';
comment on column public.learner_stats.streak_freezes is 'Freezes held (max 2): earned at every 7th streak day or bought with crystals; each covers one missed day.';

-- The learner's local date (profile time zone, UTC when unset or unknown).
create function public.learner_local_date(target_user_id uuid, moment timestamptz default now())
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  learner_time_zone text;
begin
  select time_zone into learner_time_zone from public.profiles where id = target_user_id;
  return (moment at time zone coalesce(learner_time_zone, 'UTC'))::date;
exception
  when invalid_parameter_value then
    return (moment at time zone 'UTC')::date;
end;
$$;

-- Picks a stable index in [0, option_count) from the learner, date and slot.
create function public.quest_pick(target_user_id uuid, quest_date date, slot integer, option_count integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (('x' || substr(md5(target_user_id::text || ':' || quest_date::text || ':' || slot::text), 1, 8))::bit(32)::bigint % option_count)::integer;
$$;

-- Stores the learner's three quests for a date if they don't exist yet.
-- Slot 1: earn 20 / 30 / 50 XP (5 / 10 / 15 crystals).
-- Slot 2: complete 1 / 2 / 3 lessons (5 / 10 / 15 crystals).
-- Slot 3: run code 3 times (5), pass an exercise (10) or ace a knowledge check first try (10).
create function public.ensure_daily_quests(target_user_id uuid, for_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  xp_tier integer := public.quest_pick(target_user_id, for_date, 1, 3);
  lesson_tier integer := public.quest_pick(target_user_id, for_date, 2, 3);
  third_quest integer := public.quest_pick(target_user_id, for_date, 3, 3);
begin
  insert into public.daily_quests (user_id, quest_date, slot, quest_kind, target, reward_crystals)
  values
    (target_user_id, for_date, 1, 'earn-xp', (array[20, 30, 50])[xp_tier + 1], (array[5, 10, 15])[xp_tier + 1]),
    (target_user_id, for_date, 2, 'complete-lessons', lesson_tier + 1, (array[5, 10, 15])[lesson_tier + 1]),
    (
      target_user_id, for_date, 3,
      (array['run-code', 'complete-exercise', 'perfect-check'])[third_quest + 1],
      (array[3, 1, 1])[third_quest + 1],
      (array[5, 10, 10])[third_quest + 1]
    )
  on conflict (user_id, quest_date, slot) do nothing;
end;
$$;

-- Moves matching quests for a date forward and pays crystals for any that
-- reach their target now. Returns the newly completed quests as a jsonb array
-- of { quest_kind, target, reward_crystals }.
create function public.advance_daily_quests(target_user_id uuid, for_date date, advanced_kind text, amount integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  completed_quests jsonb;
  earned_crystals integer;
begin
  perform public.ensure_daily_quests(target_user_id, for_date);

  with advanced as (
    update public.daily_quests
    set
      progress = least(target, progress + amount),
      completed_at = case when progress + amount >= target then now() end
    where user_id = target_user_id
      and quest_date = for_date
      and quest_kind = advanced_kind
      and completed_at is null
    returning quest_kind, target, reward_crystals, completed_at
  )
  select
    coalesce(jsonb_agg(jsonb_build_object('quest_kind', quest_kind, 'target', target, 'reward_crystals', reward_crystals))
      filter (where completed_at is not null), '[]'::jsonb),
    coalesce(sum(reward_crystals) filter (where completed_at is not null), 0)
  into completed_quests, earned_crystals
  from advanced;

  if earned_crystals > 0 then
    update public.learner_stats
    set crystals = crystals + earned_crystals, updated_at = now()
    where user_id = target_user_id;
  end if;

  return completed_quests;
end;
$$;

revoke execute on function public.learner_local_date(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.ensure_daily_quests(uuid, date) from public, anon, authenticated;
revoke execute on function public.advance_daily_quests(uuid, date, text, integer) from public, anon, authenticated;
grant execute on function public.learner_local_date(uuid, timestamptz) to service_role;
grant execute on function public.ensure_daily_quests(uuid, date) to service_role;
grant execute on function public.advance_daily_quests(uuid, date, text, integer) to service_role;

-- award_xp() from M4, extended with streak freezes and quest progress.
--
-- Streak rule: a local day counts once it has 10+ XP. The day after the last
-- counted day extends the streak. A later day still extends it when the learner
-- holds a freeze for every missed day (those freezes are used up); otherwise
-- the streak restarts at 1. Every 7th streak day earns a freeze (max 2 held).
--
-- Adds to the M4 reply: streak_freezes, streak_freezes_used,
-- is_streak_freeze_earned and quests_completed (jsonb array).
create or replace function public.award_xp(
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
  missed_day_count integer;
  streak_freezes_used integer := 0;
  is_streak_freeze_earned boolean := false;
  quests_completed jsonb := '[]'::jsonb;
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
      'is_streak_extended', false,
      'streak_freezes', stats_row.streak_freezes,
      'streak_freezes_used', 0,
      'is_streak_freeze_earned', false,
      'quests_completed', '[]'::jsonb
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
    missed_day_count := local_date - coalesce(stats_row.last_active_date, local_date) - 1;
    if stats_row.last_active_date is null then
      stats_row.current_streak := 1;
    elsif missed_day_count = 0 then
      stats_row.current_streak := stats_row.current_streak + 1;
    elsif stats_row.current_streak > 0 and missed_day_count <= stats_row.streak_freezes then
      streak_freezes_used := missed_day_count;
      stats_row.streak_freezes := stats_row.streak_freezes - missed_day_count;
      stats_row.current_streak := stats_row.current_streak + 1;
    else
      stats_row.current_streak := 1;
    end if;

    if stats_row.current_streak % 7 = 0 and stats_row.streak_freezes < 2 then
      stats_row.streak_freezes := stats_row.streak_freezes + 1;
      is_streak_freeze_earned := true;
    end if;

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
    streak_freezes = stats_row.streak_freezes,
    last_active_date = stats_row.last_active_date,
    updated_at = now()
  where user_id = target_user_id;

  quests_completed := quests_completed || public.advance_daily_quests(target_user_id, local_date, 'earn-xp', xp_amount);
  if xp_source_type = 'lesson' then
    quests_completed := quests_completed || public.advance_daily_quests(target_user_id, local_date, 'complete-lessons', 1);
  elsif xp_source_type = 'exercise' then
    quests_completed := quests_completed || public.advance_daily_quests(target_user_id, local_date, 'complete-exercise', 1);
  elsif xp_source_type = 'bonus' and award_idempotency_key like 'knowledge-check:%' then
    quests_completed := quests_completed || public.advance_daily_quests(target_user_id, local_date, 'perfect-check', 1);
  end if;

  -- Quest rewards may have added crystals after the update above.
  select crystals into stats_row.crystals from public.learner_stats where user_id = target_user_id;

  return jsonb_build_object(
    'xp_awarded', xp_amount,
    'previous_total_xp', previous_total_xp,
    'total_xp', stats_row.total_xp,
    'crystals', stats_row.crystals,
    'current_streak', stats_row.current_streak,
    'is_streak_extended', is_streak_extended,
    'streak_freezes', stats_row.streak_freezes,
    'streak_freezes_used', streak_freezes_used,
    'is_streak_freeze_earned', is_streak_freeze_earned,
    'quests_completed', quests_completed
  );
end;
$$;

-- complete_node() from M4: same rules; the reply now also merges the quest
-- and freeze fields of both awards (node XP and the knowledge-check bonus).
create or replace function public.complete_node(target_node_id text, is_knowledge_check_first_try boolean default false)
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
        'is_streak_extended', false,
        'streak_freezes', coalesce(stats_row.streak_freezes, 0),
        'streak_freezes_used', 0,
        'is_streak_freeze_earned', false,
        'quests_completed', '[]'::jsonb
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

  -- Totals come from the latest award; amounts, flags and quests cover both.
  return jsonb_build_object('status', 'completed')
    || coalesce(bonus_award, node_award)
    || jsonb_build_object(
      'xp_awarded', (node_award ->> 'xp_awarded')::integer + coalesce((bonus_award ->> 'xp_awarded')::integer, 0),
      'previous_total_xp', node_award -> 'previous_total_xp',
      'is_streak_extended', (node_award ->> 'is_streak_extended')::boolean or coalesce((bonus_award ->> 'is_streak_extended')::boolean, false),
      'streak_freezes_used', (node_award ->> 'streak_freezes_used')::integer + coalesce((bonus_award ->> 'streak_freezes_used')::integer, 0),
      'is_streak_freeze_earned', (node_award ->> 'is_streak_freeze_earned')::boolean or coalesce((bonus_award ->> 'is_streak_freeze_earned')::boolean, false),
      'quests_completed', (node_award -> 'quests_completed') || coalesce(bonus_award -> 'quests_completed', '[]'::jsonb)
    );
end;
$$;

-- Today's quests for the signed-in learner, created on first call.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.get_daily_quests()
returns setof public.daily_quests
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  local_date date;
begin
  if current_user_id is null then
    raise exception 'Sign in to see quests' using errcode = 'insufficient_privilege';
  end if;

  local_date := public.learner_local_date(current_user_id);
  perform public.ensure_daily_quests(current_user_id, local_date);
  return query
    select * from public.daily_quests
    where user_id = current_user_id and quest_date = local_date
    order by slot;
end;
$$;

-- Counts one finished code run towards today's run-code quest. Quest progress
-- only, never XP; at most one counted run every 3 seconds.
--
-- Returns jsonb: status ('recorded' or 'rate_limited') and quests_completed.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.record_code_run()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  previous_run_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Sign in to track quests' using errcode = 'insufficient_privilege';
  end if;

  insert into public.learner_stats (user_id) values (current_user_id) on conflict (user_id) do nothing;
  select last_code_run_at into previous_run_at from public.learner_stats where user_id = current_user_id for update;

  if previous_run_at is not null and previous_run_at > now() - interval '3 seconds' then
    return jsonb_build_object('status', 'rate_limited', 'quests_completed', '[]'::jsonb);
  end if;

  update public.learner_stats set last_code_run_at = now() where user_id = current_user_id;

  return jsonb_build_object(
    'status', 'recorded',
    'quests_completed', public.advance_daily_quests(current_user_id, public.learner_local_date(current_user_id), 'run-code', 1)
  );
end;
$$;

-- Buys one streak freeze for 20 crystals (mechanics §4); at most 2 held.
--
-- Returns jsonb: status ('purchased', 'not_enough_crystals' or 'max_freezes'),
-- crystals and streak_freezes after the call.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.buy_streak_freeze()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  freeze_price constant integer := 20;
  stats_row public.learner_stats%rowtype;
  purchase_status text;
begin
  if current_user_id is null then
    raise exception 'Sign in to buy a streak freeze' using errcode = 'insufficient_privilege';
  end if;

  insert into public.learner_stats (user_id) values (current_user_id) on conflict (user_id) do nothing;
  select * into stats_row from public.learner_stats where user_id = current_user_id for update;

  if stats_row.streak_freezes >= 2 then
    purchase_status := 'max_freezes';
  elsif stats_row.crystals < freeze_price then
    purchase_status := 'not_enough_crystals';
  else
    update public.learner_stats
    set crystals = crystals - freeze_price, streak_freezes = streak_freezes + 1, updated_at = now()
    where user_id = current_user_id
    returning * into stats_row;
    purchase_status := 'purchased';
  end if;

  return jsonb_build_object('status', purchase_status, 'crystals', stats_row.crystals, 'streak_freezes', stats_row.streak_freezes);
end;
$$;

revoke execute on function public.get_daily_quests() from public, anon;
revoke execute on function public.record_code_run() from public, anon;
revoke execute on function public.buy_streak_freeze() from public, anon;
grant execute on function public.get_daily_quests() to authenticated;
grant execute on function public.record_code_run() to authenticated;
grant execute on function public.buy_streak_freeze() to authenticated;
