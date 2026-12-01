-- Calendario suscribible (iPhone / Google): enlace privado por cuenta, de solo lectura
alter table public.profiles add column if not exists calendar_token text unique default encode(extensions.gen_random_bytes(18), 'hex');
update public.profiles set calendar_token = encode(extensions.gen_random_bytes(18), 'hex') where calendar_token is null;

-- generar un enlace nuevo (el anterior deja de funcionar)
create or replace function public.rotate_calendar_token() returns text language plpgsql security definer set search_path = public as $$
declare t text := encode(extensions.gen_random_bytes(18), 'hex');
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  update profiles set calendar_token = t where id = auth.uid();
  return t;
end $$;
revoke all on function public.rotate_calendar_token() from public, anon;
grant execute on function public.rotate_calendar_token() to authenticated;
