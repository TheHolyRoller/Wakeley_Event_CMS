insert into public.editors (email)
values ('danielwakeley7@gmail.com')
on conflict (email) do nothing;
