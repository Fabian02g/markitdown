-- Enlaces de avisos: solo rutas internas simples (sin "//" ni "\" al inicio: evita redirecciones a otros sitios)
update public.reminders set url = '/' where url !~ '^/[A-Za-z0-9]' and url <> '/';
alter table public.reminders drop constraint if exists reminders_url_local;
alter table public.reminders add constraint reminders_url_local check (url = '/' or url ~ '^/[A-Za-z0-9][A-Za-z0-9/?=&_.%-]*$');
