-- Avisos de reuniones sin texto repetido: "Reunión: Reunión de equipo" → "Reunión de equipo"
create or replace function public.tasks_reminders_trg() returns trigger language plpgsql security definer set search_path = public as $$
declare sp text;
begin
  if tg_op = 'DELETE' then delete from reminders where kind='task' and ref_id = old.id and sent_at is null; return old; end if;
  select name into sp from spaces where id = new.space_id;
  perform schedule_item_reminders('task', new.id, new.user_id, new.due_date, new.due_time, new.reminder_rules,
    new.status <> 'done',
    case when new.is_meeting and new.title ~* '^\s*reuni[oó]n' then '📅 ' || new.title
         when new.is_meeting then '📅 Reunión: ' || new.title
         else '⏰ Vence: ' || new.title end,
    coalesce(sp, 'Sin espacio'), '/tareas?t=' || new.id);
  return new;
end $$;

-- corregir los avisos pendientes ya calculados
update public.reminders set title = regexp_replace(title, '^📅 Reunión: (?=\s*[Rr]euni[oó]n)', '📅 ')
where sent_at is null and kind = 'task' and title ~ '^📅 Reunión: \s*[Rr]euni[oó]n';

revoke all on function public.tasks_reminders_trg() from public, anon, authenticated;
