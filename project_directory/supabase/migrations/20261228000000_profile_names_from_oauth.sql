-- Google and GitHub sign-ins carry no display_name in their metadata. Fall back
-- to the provider's name fields (full_name, name, user_name) before 'Learner'.
-- Same sanitising as before: trimmed, at most 32 characters, at least 2.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := left(btrim(coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'user_name'), ''),
    ''
  )), 32);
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
