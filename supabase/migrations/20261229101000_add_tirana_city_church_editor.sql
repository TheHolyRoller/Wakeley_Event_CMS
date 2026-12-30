insert into public.editors (email)
values ('tiranacitychurch@gmail.com')
on conflict (email) do nothing;
