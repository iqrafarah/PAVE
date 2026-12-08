-- The shortcuts under Ayla on the home screen (Instellingen › Weergave) follow the account to every device, web and iOS,
-- like the display mode from 20261119140000_profile_display_mode.sql. Part of the shared schema: run it with both teams.
-- The apps keep working without this column: they then show Kluis, Plan and Profiel, and a choice on the web stays in
-- that browser.

alter table public.profiles
  add column if not exists home_shortcuts text[];

alter table public.profiles drop constraint if exists profiles_home_shortcuts_check;
alter table public.profiles add constraint profiles_home_shortcuts_check
  check (
    home_shortcuts is null
    or (
      home_shortcuts <@ array['vault', 'vacancies', 'plan', 'messages', 'profile']::text[]
      and cardinality(home_shortcuts) <= 5
    )
  );

comment on column public.profiles.home_shortcuts is
  'The shortcuts on the home screen, in the order of the menu: vault, vacancies, plan, messages, profile. '
  'Null until chosen: then vault, plan and profile. Empty: no shortcuts.';

create or replace function public.guard_profile_self_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  own text[] := array[
    'preferred_name', 'avatar_path', 'theme_color', 'theme_custom_color', 'text_size', 'vault_layout', 'display_mode',
    'chat_expiry_days', 'chat_expiry_from', 'chat_expiry_keeps_pinned', 'chat_expiry_keeps_locked', 'ayla_uses_archive',
    'language', 'home_shortcuts', 'updated_at'
  ];
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if (to_jsonb(new) - own) is distinct from (to_jsonb(old) - own) then
      raise exception 'Only the name, photo and preferences can be changed here' using errcode = '42501';
    end if;
    if new.avatar_path is not null and split_part(new.avatar_path, '/', 1) <> new.id::text then
      raise exception 'The photo must be in the folder of this account' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

grant update (home_shortcuts) on public.profiles to authenticated;
