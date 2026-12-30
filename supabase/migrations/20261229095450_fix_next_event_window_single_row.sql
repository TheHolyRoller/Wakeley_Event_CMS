create or replace function public.next_event_window(
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_timezone text,
  p_recurrence text,
  p_interval integer,
  p_recurrence_until timestamptz,
  p_now timestamptz default now()
)
returns table (next_start timestamptz, next_end timestamptz)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_duration interval := p_ends_at - p_starts_at;
  v_n integer := 0;
  v_start timestamptz;
  v_end timestamptz;
begin
  if p_recurrence = 'none' then
    if p_ends_at > p_now then
      next_start := p_starts_at;
      next_end := p_ends_at;
      return next;
    end if;
    return;
  end if;

  loop
    v_start := public.event_occurrence_start(
      p_starts_at, p_timezone, p_recurrence, p_interval, v_n
    );
    v_end := v_start + v_duration;

    if p_recurrence_until is not null and v_start > p_recurrence_until then
      return;
    end if;

    if v_end > p_now then
      next_start := v_start;
      next_end := v_end;
      return next;
      return;
    end if;

    v_n := v_n + 1;
    if v_n > 10000 then
      return;
    end if;
  end loop;
end;
$$;

revoke all on function public.next_event_window(timestamptz, timestamptz, text, text, integer, timestamptz, timestamptz) from public;
grant execute on function public.next_event_window(timestamptz, timestamptz, text, text, integer, timestamptz, timestamptz) to anon, authenticated;
