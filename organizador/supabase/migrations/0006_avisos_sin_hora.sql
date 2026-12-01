-- =====================================================================
--  Avisos más limpios para tareas y piezas SIN hora:
--  los avisos "X minutos/horas antes" se omiten (no hay hora de referencia);
--  quedan "día anterior" y "mismo día". El texto muestra solo la fecha.
-- =====================================================================
create or replace function public.schedule_item_reminders(
  p_kind text, p_ref uuid, p_user uuid, p_date date, p_time time, p_rules text[],
  p_active boolean, p_title text, p_body text, p_url text
) returns void language plpgsql security definer set search_path = public as $$
declare tz text; due timestamp; r text; fa timestamptz; defaults text[]; when_txt text;
begin
  delete from reminders where kind = p_kind and ref_id = p_ref and sent_at is null;
  if not p_active or p_date is null then return; end if;
  select timezone, case when p_kind = 'task' then task_rules else piece_rules end into tz, defaults from profiles where id = p_user;
  tz := coalesce(tz, 'America/Asuncion');
  due := p_date + coalesce(p_time, time '09:00');
  when_txt := case when p_time is null then to_char(p_date, 'DD/MM') else to_char(due, 'DD/MM HH24:MI') end;
  foreach r in array coalesce(p_rules, defaults, '{}') loop
    if p_time is null and r ~ '^(m|h):' then continue; end if;
    fa := rule_fire_at(r, due, tz);
    if fa is not null and fa > now() and fa <= (due at time zone tz) then
      insert into reminders(user_id, kind, ref_id, rule, fire_at, title, body, url)
      values (p_user, p_kind, p_ref, r, fa, p_title,
              p_body || case when rule_label(r) <> '' then ' · ' || rule_label(r) else '' end || ' (' || when_txt || ')',
              p_url)
      on conflict do nothing;
    end if;
  end loop;
end $$;
revoke all on function public.schedule_item_reminders(text,uuid,uuid,date,time,text[],boolean,text,text,text) from public, anon, authenticated;

-- Recalcular los avisos pendientes con la regla nueva, sin cambiar la fecha de última edición
begin;
alter table public.tasks disable trigger tasks_touch;
alter table public.pieces disable trigger pieces_touch;
update public.tasks set due_date = due_date where status <> 'done' and due_date >= current_date - 1;
update public.pieces set publish_date = publish_date where status <> 'publicado' and publish_date >= current_date - 1;
alter table public.tasks enable trigger tasks_touch;
alter table public.pieces enable trigger pieces_touch;
commit;
