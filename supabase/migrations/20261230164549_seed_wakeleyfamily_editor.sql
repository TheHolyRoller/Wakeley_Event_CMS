insert into public.editors (email)
values ('wakeleyfamily@gmail.com')
on conflict (email) do nothing;
