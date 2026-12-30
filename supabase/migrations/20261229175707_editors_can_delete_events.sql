drop policy if exists events_delete_editor_own on public.events;

create policy events_delete_editor
on public.events
for delete
to authenticated
using ((select public.is_editor()));
