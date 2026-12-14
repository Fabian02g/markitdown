-- Cuántas veces se postergó una tarea: sube cuando una tarea sin terminar que ya tocaba (hoy o vencida)
-- pasa a una fecha posterior. Si se vuelve a traer a hoy o antes (p. ej. "Deshacer"), baja.
alter table public.tasks add column if not exists postponed int not null default 0;

create or replace function public.tasks_count_postponed() returns trigger
language plpgsql security definer set search_path = public as $$
declare today date;
begin
  new.postponed := old.postponed;  -- lo maneja solo la base de datos
  if old.due_date is null or new.due_date is null or new.due_date = old.due_date then return new; end if;
  select (now() at time zone coalesce(p.timezone, 'America/Asuncion'))::date into today from profiles p where p.id = new.user_id;
  today := coalesce(today, (now() at time zone 'America/Asuncion')::date);
  if new.due_date > old.due_date and old.due_date <= today and old.status <> 'done' and new.status <> 'done' then
    new.postponed := old.postponed + 1;
  elsif new.due_date < old.due_date and new.due_date <= today and old.postponed > 0 and new.status <> 'done' then
    new.postponed := old.postponed - 1;
  end if;
  return new;
end $$;

drop trigger if exists tasks_count_postponed on public.tasks;
create trigger tasks_count_postponed before update on public.tasks
  for each row execute function public.tasks_count_postponed();
