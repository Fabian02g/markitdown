-- Popup de novedades: última actualización que la usuaria ya vio (se guarda por cuenta, no por dispositivo)
alter table public.profiles add column if not exists last_seen_update text;
