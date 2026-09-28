-- Create profiles for users that existed before the profiles trigger.

insert into public.profiles (id)
select id
from auth.users
on conflict (id) do nothing;