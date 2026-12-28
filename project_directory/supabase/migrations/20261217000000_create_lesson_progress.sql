-- M3b: course catalogue and lesson progress (project_documentation/gamification/supabase_auth_and_data.md §3–5).
-- course_nodes mirrors the roadmap built from data/python-course.ts; it is filled by
-- supabase/seeds/course_nodes.sql, which lib/course-catalogue.test.ts generates.
-- Learners read their own progress and write it only through complete_node().

create table public.course_nodes (
  id text primary key check (id ~ '^[a-z0-9-]+(/[a-z0-9-]+){1,2}$'),
  course_slug text not null check (course_slug ~ '^[a-z0-9-]+$'),
  module_slug text not null check (module_slug ~ '^[a-z0-9-]+$'),
  node_type text not null check (node_type in ('lesson', 'exercise', 'lab')),
  position integer not null check (position >= 0),
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.course_nodes is 'Roadmap steps (lessons, exercises, labs), synced from the TypeScript course outline.';
comment on column public.course_nodes.id is 'Roadmap node id: <module>/<lesson>, <module>/<lesson>/exercise or <module>/lab.';
comment on column public.course_nodes.position is 'Order on the roadmap within the course; earlier published nodes are prerequisites.';
comment on column public.course_nodes.is_published is 'False for unwritten content and for nodes removed from the outline (kept so progress rows stay valid).';

create index course_nodes_course_position_idx on public.course_nodes (course_slug, position);

-- Read only by security-definer functions; clients never query the catalogue directly.
alter table public.course_nodes enable row level security;
revoke all on public.course_nodes from anon, authenticated;

create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  node_id text not null references public.course_nodes (id) on delete restrict,
  completed_at timestamptz not null default now(),
  primary key (user_id, node_id)
);

comment on table public.lesson_progress is 'Roadmap nodes each learner has completed; written only by complete_node().';

create index lesson_progress_user_completed_idx on public.lesson_progress (user_id, completed_at desc);

alter table public.lesson_progress enable row level security;

create policy "lesson_progress: read own" on public.lesson_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- No insert, update or delete policies or grants: writes go through complete_node().
revoke all on public.lesson_progress from anon, authenticated;
grant select on public.lesson_progress to authenticated;

-- Records that the signed-in learner finished a roadmap node.
--
-- Exercise passes are reported by the browser (decision D3), so this function is
-- the trust boundary: it accepts only published nodes, in roadmap order, once per
-- node, and at most 10 new completions a minute.
--
-- Returns one of: 'completed', 'already_completed', 'unknown_node', 'locked', 'rate_limited'.
-- Raises insufficient_privilege when called without a signed-in user.
create function public.complete_node(target_node_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_node public.course_nodes%rowtype;
  inserted_row_count integer;
begin
  if current_user_id is null then
    raise exception 'Sign in to save progress' using errcode = 'insufficient_privilege';
  end if;

  select * into target_node
  from public.course_nodes
  where id = target_node_id and is_published;
  if not found then
    return 'unknown_node';
  end if;

  if exists (
    select 1 from public.lesson_progress
    where user_id = current_user_id and node_id = target_node_id
  ) then
    return 'already_completed';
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
    return 'locked';
  end if;

  if (
    select count(*) from public.lesson_progress
    where user_id = current_user_id and completed_at > now() - interval '1 minute'
  ) >= 10 then
    return 'rate_limited';
  end if;

  insert into public.lesson_progress (user_id, node_id)
  values (current_user_id, target_node_id)
  on conflict do nothing;
  get diagnostics inserted_row_count = row_count;

  return case when inserted_row_count = 1 then 'completed' else 'already_completed' end;
end;
$$;

revoke execute on function public.complete_node(text) from public, anon;
grant execute on function public.complete_node(text) to authenticated;
