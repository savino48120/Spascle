-- M7: weekly leagues (project_documentation/gamification/gamification_mechanics.md §7).
--
-- Weeks run Monday 00:00 to Monday 00:00 UTC, so everyone in a cohort races
-- over the same hours. A learner joins a cohort of their tier (up to 30) with
-- their first XP of the week; their score is the XP they earn that week. When
-- the week is over, close_finished_leagues() ranks each cohort: the top 7 move
-- up a tier, the bottom 5 move down (never below Copper).
--
-- Decision D3, revisited (29 Dec 2026): all XP counts. Every XP source is
-- either once per course node or capped per day, so a learner who fakes passes
-- can at most claim the published course's XP once: one strong week, not a
-- lasting lead. Revisit when the course is much larger or cheating shows up.
--
-- Privacy: other learners see only a shortened display name ("Ada L.") and
-- weekly XP, never ids or other fields. Opted-out learners are never placed,
-- and opting out removes them from this week's cohort.

alter table public.learner_stats
  add column league_tier smallint not null default 1 check (league_tier between 1 and 7);

comment on column public.learner_stats.league_tier is '1 Copper, 2 Bronze, 3 Silver, 4 Gold, 5 Platinum, 6 Titanium, 7 Palladium. Changed only by close_finished_leagues().';

create table public.league_cohorts (
  id bigint generated always as identity primary key,
  week_start date not null check (extract(isodow from week_start) = 1),
  tier smallint not null check (tier between 1 and 7),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.league_cohorts is 'One weekly group of up to 30 learners of the same tier. Closed once the week is ranked.';

create index league_cohorts_week_tier_idx on public.league_cohorts (week_start, tier);

create table public.league_memberships (
  cohort_id bigint not null references public.league_cohorts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  joined_at timestamptz not null default now(),
  final_rank integer check (final_rank > 0),
  final_xp integer check (final_xp >= 0),
  outcome text check (outcome in ('promoted', 'stayed', 'demoted')),
  primary key (cohort_id, user_id),
  unique (user_id, week_start)
);

comment on table public.league_memberships is 'Who is in which cohort each week. final_rank, final_xp and outcome are set when the week closes.';

-- Both tables are read only through get_my_league(), which returns a safe
-- subset; clients get no direct access (RLS on, no policies, no grants).
alter table public.league_cohorts enable row level security;
alter table public.league_memberships enable row level security;
revoke all on public.league_cohorts from anon, authenticated;
revoke all on public.league_memberships from anon, authenticated;

-- The Monday (UTC) that starts the league week containing a moment.
create function public.league_week_start(moment timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select date_trunc('week', moment at time zone 'UTC')::date;
$$;

-- What other learners see instead of the full display name: links and email
-- addresses are hidden, and a name with several words becomes "First L.".
create function public.league_display_name(full_display_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when full_display_name ~* '(https?:|www\.|@|\.(com|net|org|io|xyz|ru)\b)' then 'Learner'
    when array_length(name_words, 1) > 1
      then name_words[1] || ' ' || upper(left(name_words[array_length(name_words, 1)], 1)) || '.'
    else coalesce(name_words[1], 'Learner')
  end
  from (select regexp_split_to_array(btrim(full_display_name), '\s+') as name_words) as split_name;
$$;

-- Puts a learner in a cohort for the week containing `occurred_at`, unless they
-- are already in one or have opted out. Fills the newest open cohort of their
-- tier, or starts a new one when it holds 30.
create function public.join_league_week(target_user_id uuid, occurred_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_week_start date := public.league_week_start(occurred_at);
  learner_tier smallint;
  target_cohort_id bigint;
begin
  if exists (
    select 1 from public.league_memberships where user_id = target_user_id and week_start = target_week_start
  ) or coalesce((select is_league_opt_out from public.profiles where id = target_user_id), true) then
    return;
  end if;

  select coalesce((select league_tier from public.learner_stats where user_id = target_user_id), 1) into learner_tier;

  -- One placement at a time per week and tier, so cohorts never exceed 30.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('league:' || target_week_start::text || ':' || learner_tier::text));

  select cohort.id into target_cohort_id
  from public.league_cohorts cohort
  where cohort.week_start = target_week_start
    and cohort.tier = learner_tier
    and cohort.closed_at is null
    and (select count(*) from public.league_memberships member where member.cohort_id = cohort.id) < 30
  order by cohort.id desc
  limit 1;

  if target_cohort_id is null then
    insert into public.league_cohorts (week_start, tier) values (target_week_start, learner_tier)
    returning id into target_cohort_id;
  end if;

  insert into public.league_memberships (cohort_id, user_id, week_start, joined_at)
  values (target_cohort_id, target_user_id, target_week_start, occurred_at)
  on conflict do nothing;
end;
$$;

revoke execute on function public.join_league_week(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.join_league_week(uuid, timestamptz) to service_role;

-- Every XP award goes through xp_events, so this is the one place to join.
create function public.join_league_on_xp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.join_league_week(new.user_id, new.created_at);
  return new;
end;
$$;

create trigger xp_events_join_league
  after insert on public.xp_events
  for each row execute function public.join_league_on_xp();

-- Opting out takes the learner out of any cohort that is still running.
create function public.leave_league_on_opt_out()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.league_memberships member
  using public.league_cohorts cohort
  where member.cohort_id = cohort.id
    and member.user_id = new.id
    and cohort.closed_at is null;
  return new;
end;
$$;

create trigger profiles_leave_league_on_opt_out
  after update of is_league_opt_out on public.profiles
  for each row
  when (new.is_league_opt_out and not old.is_league_opt_out)
  execute function public.leave_league_on_opt_out();

-- A learner's XP in the league week that starts on `for_week_start`.
create function public.weekly_xp(target_user_id uuid, for_week_start date)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::integer
  from public.xp_events
  where user_id = target_user_id
    and created_at >= (for_week_start::timestamp at time zone 'UTC')
    and created_at < ((for_week_start + 7)::timestamp at time zone 'UTC');
$$;

revoke execute on function public.weekly_xp(uuid, date) from public, anon, authenticated;
grant execute on function public.weekly_xp(uuid, date) to service_role;

-- Ranks and closes every cohort whose week ended before `as_of`, and moves
-- learners between tiers. Safe to run any number of times: closed cohorts are
-- skipped, so a missed run catches up on the next one. Ties go to whoever
-- joined first. Returns the number of cohorts closed.
create function public.close_finished_leagues(as_of timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  finished_cohort public.league_cohorts%rowtype;
  closed_cohort_count integer := 0;
begin
  for finished_cohort in
    select * from public.league_cohorts
    where closed_at is null and week_start < public.league_week_start(as_of)
    order by id
    for update skip locked
  loop
    with ranked_member as (
      select
        member.user_id,
        public.weekly_xp(member.user_id, finished_cohort.week_start) as final_xp,
        row_number() over (
          order by public.weekly_xp(member.user_id, finished_cohort.week_start) desc, member.joined_at, member.user_id
        )::integer as final_rank,
        count(*) over ()::integer as cohort_size
      from public.league_memberships member
      where member.cohort_id = finished_cohort.id
    )
    update public.league_memberships member set
      final_xp = ranked_member.final_xp,
      final_rank = ranked_member.final_rank,
      outcome = case
        when ranked_member.final_rank <= 7 and finished_cohort.tier < 7 then 'promoted'
        when ranked_member.final_rank > ranked_member.cohort_size - 5 and finished_cohort.tier > 1 then 'demoted'
        else 'stayed'
      end
    from ranked_member
    where member.cohort_id = finished_cohort.id and member.user_id = ranked_member.user_id;

    insert into public.learner_stats (user_id)
    select user_id from public.league_memberships where cohort_id = finished_cohort.id
    on conflict (user_id) do nothing;

    update public.learner_stats stats set
      league_tier = finished_cohort.tier + case member.outcome when 'promoted' then 1 when 'demoted' then -1 else 0 end,
      updated_at = now()
    from public.league_memberships member
    where member.cohort_id = finished_cohort.id and member.user_id = stats.user_id;

    update public.league_cohorts set closed_at = now() where id = finished_cohort.id;
    closed_cohort_count := closed_cohort_count + 1;
  end loop;

  return closed_cohort_count;
end;
$$;

revoke execute on function public.close_finished_leagues(timestamptz) from public, anon, authenticated;
grant execute on function public.close_finished_leagues(timestamptz) to service_role;

-- The signed-in learner's league this week, as jsonb:
--   tier, week_start, week_ends_at, weekly_xp, is_opted_out,
--   rank (null until they join),
--   leaderboard: [{rank, display_name, weekly_xp, is_me}] (empty until they join),
--   last_week: {tier, rank, outcome} or null.
-- The leaderboard holds shortened names and XP only, never user ids.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.get_my_league()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_week_start date := public.league_week_start(now());
  learner_tier smallint;
  is_opted_out boolean;
  current_cohort_id bigint;
  leaderboard jsonb := '[]'::jsonb;
  last_week jsonb;
begin
  if current_user_id is null then
    raise exception 'Sign in to see your league' using errcode = 'insufficient_privilege';
  end if;

  select coalesce((select league_tier from public.learner_stats where user_id = current_user_id), 1) into learner_tier;
  select coalesce((select is_league_opt_out from public.profiles where id = current_user_id), false) into is_opted_out;

  select member.cohort_id into current_cohort_id
  from public.league_memberships member
  where member.user_id = current_user_id and member.week_start = current_week_start;

  if current_cohort_id is not null then
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'rank', ranked_member.member_rank,
        'display_name', ranked_member.shown_name,
        'weekly_xp', ranked_member.member_xp,
        'is_me', ranked_member.is_me
      ) order by ranked_member.member_rank
    ), '[]'::jsonb) into leaderboard
    from (
      select
        row_number() over (order by scored.member_xp desc, scored.joined_at, scored.user_id)::integer as member_rank,
        case when scored.user_id = current_user_id then scored.display_name else public.league_display_name(scored.display_name) end as shown_name,
        scored.member_xp,
        scored.user_id = current_user_id as is_me
      from (
        select member.user_id, member.joined_at, profile.display_name, public.weekly_xp(member.user_id, current_week_start) as member_xp
        from public.league_memberships member
        join public.profiles profile on profile.id = member.user_id
        where member.cohort_id = current_cohort_id and not profile.is_league_opt_out
      ) as scored
    ) as ranked_member;
  end if;

  select jsonb_build_object('tier', cohort.tier, 'rank', member.final_rank, 'outcome', member.outcome) into last_week
  from public.league_memberships member
  join public.league_cohorts cohort on cohort.id = member.cohort_id
  where member.user_id = current_user_id
    and member.week_start = current_week_start - 7
    and cohort.closed_at is not null;

  return jsonb_build_object(
    'tier', learner_tier,
    'week_start', current_week_start,
    'week_ends_at', (current_week_start + 7)::timestamp at time zone 'UTC',
    'weekly_xp', public.weekly_xp(current_user_id, current_week_start),
    'is_opted_out', is_opted_out,
    'rank', (select (entry ->> 'rank')::integer from jsonb_array_elements(leaderboard) as entry where (entry ->> 'is_me')::boolean),
    'leaderboard', leaderboard,
    'last_week', last_week
  );
end;
$$;

revoke execute on function public.get_my_league() from public, anon;
grant execute on function public.get_my_league() to authenticated;

-- Learners who already earned XP this week join now rather than on their next award.
select public.join_league_week(user_id, min(created_at))
from public.xp_events
where created_at >= (public.league_week_start(now())::timestamp at time zone 'UTC')
group by user_id;

-- Weekly rollover: Mondays at 00:05 UTC, just after the week ends.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('close-finished-leagues', '5 0 * * 1', 'select public.close_finished_leagues()');
