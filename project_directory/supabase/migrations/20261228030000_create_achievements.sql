-- M6: achievements and account deletion (project_documentation/gamification/gamification_mechanics.md §8).
--
-- Unlocks are derived from facts the database already holds (code runs,
-- completed nodes, the longest streak), so sync_my_achievements() is safe to
-- call at any time: it can only grant what a learner has really earned, and
-- grants each achievement and its crystals once.

create table public.achievements (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  reward_crystals integer not null check (reward_crystals between 0 and 100),
  sort_order integer not null unique
);

comment on table public.achievements is 'Achievement catalogue; titles and art live in lib/gamification/achievements.ts.';

alter table public.achievements enable row level security;

create policy "achievements: read all" on public.achievements
  for select to anon, authenticated
  using (true);

revoke all on public.achievements from anon, authenticated;
grant select on public.achievements to anon, authenticated;

insert into public.achievements (slug, reward_crystals, sort_order) values
  ('first-run', 5, 1),
  ('hello-lab', 20, 2),
  ('array-wrangler', 15, 3),
  ('plot-twist', 10, 4),
  ('steady-hands', 15, 5),
  ('unbreakable', 50, 6);

create table public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_slug text not null references public.achievements (slug) on delete restrict,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_slug)
);

comment on table public.user_achievements is 'Achievements each learner has unlocked; written only by sync_achievements().';

alter table public.user_achievements enable row level security;

create policy "user_achievements: read own" on public.user_achievements
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.user_achievements from anon, authenticated;
grant select on public.user_achievements to authenticated;

-- Set by record_code_run(has_figure => true): the browser reports Matplotlib
-- figures (decision D3), like exercise passes.
alter table public.learner_stats add column first_figure_at timestamptz;

-- Grants every achievement the learner has earned but not yet unlocked, adds
-- their crystals, and returns them as [{slug, reward_crystals}] (empty if none).
create function public.sync_achievements(target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  stats_row public.learner_stats%rowtype;
  earned_slugs text[] := '{}';
  unlocked jsonb;
  reward_total integer;
begin
  select * into stats_row from public.learner_stats where user_id = target_user_id;

  if stats_row.last_code_run_at is not null then
    earned_slugs := array_append(earned_slugs, 'first-run');
  end if;
  if exists (
    select 1 from public.lesson_progress progress
    join public.course_nodes node on node.id = progress.node_id
    where progress.user_id = target_user_id and node.node_type = 'lab'
  ) then
    earned_slugs := array_append(earned_slugs, 'hello-lab');
  end if;
  -- The last NumPy step on the roadmap; roadmap order means the earlier ones are done.
  if exists (
    select 1 from public.lesson_progress
    where user_id = target_user_id and node_id = 'scientific-python/array-operations/exercise'
  ) then
    earned_slugs := array_append(earned_slugs, 'array-wrangler');
  end if;
  if stats_row.first_figure_at is not null then
    earned_slugs := array_append(earned_slugs, 'plot-twist');
  end if;
  if coalesce(stats_row.longest_streak, 0) >= 7 then
    earned_slugs := array_append(earned_slugs, 'steady-hands');
  end if;
  if coalesce(stats_row.longest_streak, 0) >= 30 then
    earned_slugs := array_append(earned_slugs, 'unbreakable');
  end if;

  with inserted as (
    insert into public.user_achievements (user_id, achievement_slug)
    select target_user_id, slug from unnest(earned_slugs) as slug
    on conflict do nothing
    returning achievement_slug
  )
  select
    coalesce(jsonb_agg(jsonb_build_object('slug', achievement.slug, 'reward_crystals', achievement.reward_crystals) order by achievement.sort_order), '[]'::jsonb),
    coalesce(sum(achievement.reward_crystals), 0)
  into unlocked, reward_total
  from inserted
  join public.achievements achievement on achievement.slug = inserted.achievement_slug;

  if reward_total > 0 then
    insert into public.learner_stats (user_id) values (target_user_id) on conflict (user_id) do nothing;
    update public.learner_stats
    set crystals = crystals + reward_total, updated_at = now()
    where user_id = target_user_id;
  end if;

  return unlocked;
end;
$$;

revoke execute on function public.sync_achievements(uuid) from public, anon, authenticated;
grant execute on function public.sync_achievements(uuid) to service_role;

-- Learner-callable wrapper: unlocks what the signed-in learner has earned.
-- Returns {achievements_unlocked: [...], crystals}.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.sync_my_achievements()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  unlocked jsonb;
begin
  if current_user_id is null then
    raise exception 'Sign in to earn achievements' using errcode = 'insufficient_privilege';
  end if;

  unlocked := public.sync_achievements(current_user_id);
  return jsonb_build_object(
    'achievements_unlocked', unlocked,
    'crystals', coalesce((select crystals from public.learner_stats where user_id = current_user_id), 0)
  );
end;
$$;

revoke execute on function public.sync_my_achievements() from public, anon;
grant execute on function public.sync_my_achievements() to authenticated;

-- record_code_run gains has_figure; the old signature is dropped so the API
-- has one function. A figure is recorded even when the run is rate limited.
drop function public.record_code_run();

create function public.record_code_run(has_figure boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  previous_run_at timestamptz;
  completed_quests jsonb := '[]'::jsonb;
  run_status text := 'rate_limited';
begin
  if current_user_id is null then
    raise exception 'Sign in to track quests' using errcode = 'insufficient_privilege';
  end if;

  insert into public.learner_stats (user_id) values (current_user_id) on conflict (user_id) do nothing;
  select last_code_run_at into previous_run_at from public.learner_stats where user_id = current_user_id for update;

  if has_figure then
    update public.learner_stats
    set first_figure_at = coalesce(first_figure_at, now())
    where user_id = current_user_id;
  end if;

  if previous_run_at is null or previous_run_at <= now() - interval '3 seconds' then
    update public.learner_stats set last_code_run_at = now() where user_id = current_user_id;
    completed_quests := public.advance_daily_quests(current_user_id, public.learner_local_date(current_user_id), 'run-code', 1);
    run_status := 'recorded';
  end if;

  return jsonb_build_object(
    'status', run_status,
    'quests_completed', completed_quests,
    'achievements_unlocked', public.sync_achievements(current_user_id)
  );
end;
$$;

revoke execute on function public.record_code_run(boolean) from public, anon;
grant execute on function public.record_code_run(boolean) to authenticated;

-- Deletes the signed-in learner's account. Every learner table references
-- auth.users with on delete cascade, so this removes all their data.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Sign in to delete your account' using errcode = 'insufficient_privilege';
  end if;
  delete from auth.users where id = current_user_id;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
