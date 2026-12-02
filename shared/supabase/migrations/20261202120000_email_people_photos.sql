-- Profile photos of the people you mail with, in Berichten (web, and iOS when it wants them too).
--
-- Someone you mail who also uses PAVE shows with their PAVE photo instead of their initials. The app asks with the
-- addresses of a conversation; it gets back, per address that belongs to a PAVE account with a photo, where that photo
-- is. Never which account it is, never your own, never more than the photo. A photo in the private pave-avatars bucket
-- is then opened through a signed link, which this adds a read rule for: only files that are someone's profile photo
-- right now, and only after two-step verification (the restrictive rule of 20261112160000_profile_avatars.sql).
--
-- Not applied yet. This is part of the shared schema: run it only together with the team.

create or replace function public.email_people_photos(addresses text[])
returns table (address text, avatar_path text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select lower(p.email), p.avatar_path, case when p.avatar_url like 'https://%' then p.avatar_url end
  from public.profiles p
  where (select auth.uid()) is not null
    and public.is_mfa_verified()
    -- One conversation's worth at a time: enough for the app, too little to go through everyone's addresses quickly.
    and coalesce(array_length(addresses, 1), 0) between 1 and 100
    and p.email is not null
    and lower(p.email) in (select lower(btrim(entry)) from unnest(addresses) as entry)
    and p.id <> (select auth.uid())
    and (p.avatar_path is not null or p.avatar_url like 'https://%');
$$;

comment on function public.email_people_photos(text[]) is
  'Berichten: the PAVE profile photo (storage path or https link) per e-mail address that belongs to another account.';

revoke all on function public.email_people_photos(text[]) from public, anon;
grant execute on function public.email_people_photos(text[]) to authenticated;

-- Whether a file in pave-avatars is someone's profile photo now. Security definer, so the rule below can look in
-- profiles, which a person otherwise only sees their own row of.
create or replace function public.is_current_profile_photo(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.avatar_path = path);
$$;

revoke all on function public.is_current_profile_photo(text) from public, anon;
grant execute on function public.is_current_profile_photo(text) to authenticated;

drop policy if exists "Signed-in accounts read profile photos in use" on storage.objects;
create policy "Signed-in accounts read profile photos in use"
  on storage.objects for select to authenticated
  using (bucket_id = 'pave-avatars' and public.is_current_profile_photo(name));
