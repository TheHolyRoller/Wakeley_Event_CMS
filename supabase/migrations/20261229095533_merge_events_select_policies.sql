drop policy if exists events_select_published on public.events;
drop policy if exists events_select_editor_own on public.events;

create policy events_select_anon_published
on public.events
for select
to anon
using (published = true);

create policy events_select_authenticated
on public.events
for select
to authenticated
using (
  published = true
  or (
    (select public.is_editor())
    and owner = (select auth.uid())
  )
);
