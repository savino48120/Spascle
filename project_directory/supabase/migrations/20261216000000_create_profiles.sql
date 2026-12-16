-- M2: learner profiles (project_documentation/gamification/supabase_auth_and_data.md §3–4).
-- One row per auth user, created by a trigger on sign-up. Learners can read and
-- edit only their own row, and only the editable columns.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 32),
  time_zone text not null default 'UTC',
  scientific_context text not null default 'materials-science' check (
    scientific_context in ('materials-science', 'chemistry', 'physics', 'biology', 'biochemistry', 'general-programming')
  ),
  is_league_opt_out boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Learner profile; one row per auth user, created on sign-up.';
comment on column public.profiles.time_zone is 'IANA time zone, used for daily streaks and quests.';

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Rows are created by handle_new_user() and removed with the auth user, so
-- clients get no insert or delete, and may update only the editable columns.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, time_zone, scientific_context, is_league_opt_out) on public.profiles to authenticated;

-- Validates the time zone (not expressible as a CHECK: the zone list is not
-- immutable) and keeps updated_at current.
create function public.prepare_profile_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.time_zone) then
    raise exception 'Unknown time zone: %', new.time_zone using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_prepare_row
  before insert or update on public.profiles
  for each row execute function public.prepare_profile_row();

-- Creates the profile when an auth user signs up. Sign-up metadata is
-- user-controlled, so every value is sanitised and falls back to a default.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 32);
  requested_time_zone text := new.raw_user_meta_data ->> 'time_zone';
begin
  insert into public.profiles (id, display_name, time_zone)
  values (
    new.id,
    case when char_length(requested_name) >= 2 then requested_name else 'Learner' end,
    case
      when exists (select 1 from pg_catalog.pg_timezone_names where name = requested_time_zone) then requested_time_zone
      else 'UTC'
    end
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prepare_profile_row() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
