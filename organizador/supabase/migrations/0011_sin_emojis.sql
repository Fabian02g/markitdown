-- Sin emojis en avisos, notificaciones y resumen diario
CREATE OR REPLACE FUNCTION public.tasks_reminders_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sp text;
begin
  if tg_op = 'DELETE' then delete from reminders where kind='task' and ref_id = old.id and sent_at is null; return old; end if;
  select name into sp from spaces where id = new.space_id;
  perform schedule_item_reminders('task', new.id, new.user_id, new.due_date, new.due_time, new.reminder_rules,
    new.status <> 'done',
    case when new.is_meeting and new.title ~* '^\s*reuni[oó]n' then new.title
         when new.is_meeting then 'Reunión: ' || new.title
         else 'Vence: ' || new.title end,
    coalesce(sp, 'Sin espacio'), '/tareas?t=' || new.id);
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.pieces_reminders_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sp text; tl text;
begin
  if tg_op = 'DELETE' then delete from reminders where kind='piece' and ref_id = old.id and sent_at is null; return old; end if;
  select name into sp from spaces where id = new.space_id;
  tl := case new.type when 'post' then 'post' when 'carrusel' then 'carrusel' when 'historia' then 'historia'
                      when 'reel' then 'reel' when 'video' then 'video' else 'pieza' end;
  perform schedule_item_reminders('piece', new.id, new.user_id, new.publish_date, new.publish_time, new.reminder_rules,
    new.status <> 'publicado',
    'Publicar ' || tl || ': ' || new.title, coalesce(sp, ''), '/editorial?p=' || new.id);
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.take_due_notifications()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p record; loc timestamp; d date; npub int; ntask int; nover int; body text; result jsonb;
begin
  for p in select * from profiles where digest_enabled loop
    loc := now() at time zone p.timezone; d := loc::date;
    if loc::time >= p.digest_time and (p.last_digest_on is null or p.last_digest_on < d) then
      update profiles set last_digest_on = d where id = p.id;
      select count(*) into npub from pieces where user_id = p.id and publish_date = d and status <> 'publicado';
      select count(*) into ntask from tasks where user_id = p.id and due_date = d and status <> 'done';
      select count(*) into nover from tasks where user_id = p.id and due_date < d and status <> 'done' and not is_meeting;
      if npub + ntask + nover > 0 then
        select coalesce(string_agg(x, ' · '), '') into body from (
          select 'Sale ' || coalesce(to_char(pc.publish_time,'HH24:MI') || ' ', '') ||
                 case pc.type when 'post' then 'Post' when 'carrusel' then 'Carrusel' when 'historia' then 'Historia'
                              when 'reel' then 'Reel' when 'video' then 'Video' else 'Pieza' end
                 || ' ' || s.name || ': ' || pc.title as x
          from pieces pc join spaces s on s.id = pc.space_id
          where pc.user_id = p.id and pc.publish_date = d and pc.status <> 'publicado'
          order by pc.publish_time nulls last limit 4) q;
        insert into reminders(user_id, kind, fire_at, title, body, url) values (
          p.id, 'digest', now(),
          'Hoy: ' || npub || case when npub = 1 then ' publicación' else ' publicaciones' end
                 || ' y ' || ntask || case when ntask = 1 then ' tarea' else ' tareas' end
                 || case when nover > 0 then ' · ' || nover || ' vencida' || case when nover = 1 then '' else 's' end else '' end,
          coalesce(nullif(body,''), 'Abrí tu panel para ver el día.'), '/');
      end if;
    end if;
  end loop;

  with due as (
    update reminders set sent_at = now()
    where id in (select id from reminders where sent_at is null and fire_at <= now() and fire_at > now() - interval '12 hours'
                 order by fire_at for update skip locked limit 500)
    returning *
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', due.id, 'title', due.title, 'body', due.body, 'url', due.url, 'kind', due.kind,
      'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
               from push_subscriptions s where s.user_id = due.user_id))), '[]'::jsonb)
  into result from due;
  -- limpiar avisos viejos
  delete from reminders where sent_at < now() - interval '30 days';
  return result;
end $function$;

-- avisos pendientes ya calculados
update public.reminders set title = regexp_replace(title, '^(📅|⏰|📣)\s*', '') where sent_at is null and title ~ '^(📅|⏰|📣)';
revoke all on function public.tasks_reminders_trg() from public, anon, authenticated;
revoke all on function public.pieces_reminders_trg() from public, anon, authenticated;
revoke all on function public.take_due_notifications() from public, anon, authenticated;
