-- Se quita el calendario suscribible (no se usa)
drop function if exists public.rotate_calendar_token();
alter table public.profiles drop column if exists calendar_token;
