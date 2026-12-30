create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'delete-expired-events',
  '0 3 * * *',
  $$delete from public.events where delete_at is not null and delete_at < now()$$
);
