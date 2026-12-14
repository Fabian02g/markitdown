import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { CountUp, celebrate, rise, stagger } from '../components/motion'
import { Link, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, Megaphone, Plus, Star, Target } from 'lucide-react'
import { addDaysKey, fmt, fmtMinutes, greeting, localDay, monthMatrix, todayKey, weekDays, WEEKDAYS_SHORT, cap } from '../lib/dates'
import { byDue, isTaskOverdue, spaceStats, useAgenda, useSpaces, type AgendaItem } from '../lib/selectors'
import { openModal, saveProfile, useStore } from '../lib/store'
import { PIECE_TYPE } from '../lib/constants'
import { ChotoSleeping } from '../components/Choto'
import { phraseOfDay } from '../lib/phrases'
import { TaskRow, TaskSwipe } from '../components/TaskRow'
import { WeekCard, itemKey } from '../components/Calendar'
import { Dot, Empty, Progress } from '../components/ui'
import { SetupCard } from '../components/SetupCard'
import { DailyTip } from '../components/DailyTip'
import { useMedia } from '../lib/useMedia'
import { TypeIcon } from '../components/TypeIcon'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

function Stat({ icon, label, value, tone, onClick }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone?: string; onClick?: () => void }) {
  return (
    <motion.button variants={rise} whileTap={{ scale: 0.97 }} onClick={onClick} className="card glow-hover group flex flex-col items-start gap-2 p-3 text-left transition-colors hover:border-line-strong sm:gap-3 sm:p-5">
      <span className="grid h-7 w-7 place-items-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl" style={{ background: `color-mix(in srgb, ${tone ?? 'var(--accent)'} 16%, transparent)`, color: tone ?? 'var(--accent-2)' }}>{icon}</span>
      <div>
        <div className="text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">{typeof value === 'number' ? <CountUp value={value} /> : value}</div>
        <div className="text-[11px] leading-tight text-muted sm:text-[12px]">{label}</div>
      </div>
    </motion.button>
  )
}

function MiniCalendar({ items }: { items: AgendaItem[] }) {
  const nav = useNavigate()
  const t = todayKey()
  const ym = t.slice(0, 7)
  const busy = new Map<string, number>()
  items.forEach((i) => !i.done && busy.set(i.date, (busy.get(i.date) ?? 0) + 1))
  return (
    <div className="card card-pad">
      <div className="mb-3 flex items-center justify-between"><h2 className="h2">{cap(format(new Date(), 'MMMM', { locale: es }))}</h2><Link to="/agenda" className="text-xs text-accent-2 hover:underline">Agenda</Link></div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS_SHORT.map((d) => <div key={d} className="text-[10px] font-semibold uppercase text-faint">{d.charAt(0)}</div>)}
        {monthMatrix(ym).map((k) => {
          const n = busy.get(k) ?? 0
          return (
            <button key={k} onClick={() => nav(`/agenda?d=${k}`)}
              className={clsx('relative grid aspect-square place-items-center rounded-lg text-[12px] tabular-nums transition-colors hover:bg-surface-2',
                k.slice(0, 7) !== ym && 'text-faint', k === t && 'font-bold text-white')}
              style={k === t ? { background: 'var(--accent-strong)' } : undefined}>
              {Number(k.slice(8))}
              {n > 0 && k !== t && <span className="absolute bottom-1 h-1 w-1 rounded-full" style={{ background: n > 3 ? 'var(--warn)' : 'var(--accent-2)' }} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const profile = useStore((s) => s.profile)
  const tasks = useStore((s) => s.tasks)
  const pieces = useStore((s) => s.pieces)
  const spaces = useSpaces()
  const agenda = useAgenda()
  const nav = useNavigate()
  const [goalEdit, setGoalEdit] = useState(false)
  const T = todayKey()
  const tm = addDaysKey(T, 1)
  const wk = weekDays(T)

  const d = useMemo(() => {
    const todayTasks = tasks.filter((t) => t.due_date === T)
    const pending = todayTasks.filter((t) => t.status !== 'done')
    const overdue = tasks.filter((t) => isTaskOverdue(t))
    const doneToday = tasks.filter((t) => t.status === 'done' && t.completed_at && localDay(t.completed_at) === T)
    const pubsToday = pieces.filter((p) => p.publish_date === T)
    const pubsWeek = pieces.filter((p) => p.publish_date && p.publish_date >= wk[0] && p.publish_date <= wk[6] && p.status !== 'publicado')
    const minutes = pending.reduce((a, t) => a + (t.estimate_min || 0), 0)
    const open = tasks.filter((t) => t.status !== 'done')
    const top = [...open.filter((t) => t.is_top), ...open.filter((t) => !t.is_top && (t.due_date ?? '9999') <= T).sort(byDue)]
      .filter((t, i, a) => a.findIndex((x) => x.id === t.id) === i).slice(0, 3)
    const doneWeek = tasks.filter((t) => t.status === 'done' && t.completed_at && localDay(t.completed_at) >= wk[0] && localDay(t.completed_at) <= wk[6]).length
      + pieces.filter((p) => p.status === 'publicado' && p.published_at && localDay(p.published_at) >= wk[0] && localDay(p.published_at) <= wk[6]).length
    return { pending, overdue, doneToday, pubsToday, pubsWeek, minutes, top, doneWeek }
  }, [tasks, pieces, T, wk])

  // Festejo al completar todas las prioridades del día
  // (si con eso terminó todo lo del día, festeja Choto: no duplicar papelitos)
  const prevTop = useRef(d.top.length)
  const stillPending = d.pending.some((t) => !t.is_meeting)
  useEffect(() => {
    if (prevTop.current > 0 && d.top.length === 0 && d.doneToday.length > 0 && stillPending) celebrate()
    prevTop.current = d.top.length
  }, [d.top.length, d.doneToday.length, stillPending])

  const today = agenda.filter((i) => i.date === T)
  const timed = today.filter((i) => i.time)
  const untimed = today.filter((i) => !i.time)
  // en "Hoy" las tareas también se deslizan (→ completar, ← mañana), igual que en Tareas
  const swipeable = (i: AgendaItem, hideSpace?: boolean) => i.kind === 'task' && i.task ? <TaskSwipe task={i.task}><WeekCard item={i} hideSpace={hideSpace} /></TaskSwipe> : <WeekCard item={i} hideSpace={hideSpace} />
  // "Hoy" separado en un tablero por marca (o todo junto por horario); se recuerda en este dispositivo
  const [hoyView, setHoyView] = useState<'marca' | 'hora'>(() => { try { return localStorage.getItem('hoy-vista') === 'hora' ? 'hora' : 'marca' } catch { return 'marca' } })
  const pickView = (v: 'marca' | 'hora') => { setHoyView(v); try { localStorage.setItem('hoy-vista', v) } catch { /* sin almacenamiento */ } }
  const upcoming = agenda.filter((i) => !i.done && i.date > T && i.date <= addDaysKey(T, 14))
  const groups: [string, AgendaItem[]][] = [
    ['Mañana', upcoming.filter((i) => i.date === tm)],
    ['Esta semana', upcoming.filter((i) => i.date > tm && i.date <= wk[6])],
    ['Próximamente', upcoming.filter((i) => i.date > wk[6])],
  ]
  // entregas: tareas con fecha + piezas con fecha de entrega
  const deliveries = pieces.filter((p) => p.delivery_date && p.delivery_date >= T && p.delivery_date <= addDaysKey(T, 7) && !['aprobado', 'programado', 'publicado'].includes(p.status))

  const goal = profile?.weekly_goal_target || 10
  // cambia cada día; si eligió una frase propia en Configuración, se muestra esa
  const phrase = phraseOfDay(profile?.phrase, new Date(T + 'T12:00:00'))

  const wide = useMedia('(min-width: 1280px)')
  const stats: { icon: React.ReactNode; label: string; value: React.ReactNode; tone?: string; to: string }[] = [
    { icon: <CalendarClock size={18} />, label: 'Pendientes hoy', value: d.pending.length, to: '/tareas?f=today' },
    { icon: <CheckCircle2 size={18} />, label: 'Completadas hoy', value: d.doneToday.length, tone: 'var(--ok)', to: '/tareas?f=done' },
    { icon: <AlertTriangle size={18} />, label: 'Vencidas', value: d.overdue.length, tone: d.overdue.length ? 'var(--danger)' : 'var(--faint)', to: '/tareas?f=overdue' },
    { icon: <Clock size={18} />, label: 'Entregas (7 días)', value: deliveries.length + tasks.filter((t) => t.status !== 'done' && !t.is_meeting && t.due_date && t.due_date > T && t.due_date <= addDaysKey(T, 7)).length, tone: '#38bdf8', to: '/semana' },
    { icon: <Megaphone size={18} />, label: 'Publicaciones semana', value: d.pubsWeek.length, tone: '#f472b6', to: '/editorial' },
    { icon: <Target size={18} />, label: 'Estimado hoy', value: fmtMinutes(d.minutes), tone: '#facc15', to: '/semana' },
  ]
  const overdueOld = d.overdue.filter((t) => t.due_date !== T)

  const header = (
    <section className="card accent-glow overflow-hidden px-4 py-3.5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-[24px] font-semibold tracking-tight sm:text-[32px]">
            {greeting()}, {profile?.display_name || 'vos'}
          </motion.h1>
          <p className="mt-1 text-[13px] font-medium text-muted">{fmt(T, "EEEE d 'de' MMMM")}</p>
          <p className="mt-2 text-[13px] text-muted sm:text-[14px]">“{phrase}”</p>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button className="btn" onClick={() => openModal({ type: 'piece', preset: { publish_date: T } })}><Megaphone size={15} />Contenido</button>
          <button className="btn btn-primary" onClick={() => openModal({ type: 'task' })}><Plus size={16} />Nueva tarea</button>
        </div>
      </div>
    </section>
  )

  // indicadores: grilla en la compu, una sola fila deslizable en el celular
  const statsBlock = wide ? (
    <motion.section variants={stagger} initial="hidden" animate="show" className="grid grid-cols-6 gap-3">
      {stats.map((x) => <Stat key={x.label} icon={x.icon} label={x.label} value={x.value} tone={x.tone} onClick={() => nav(x.to)} />)}
    </motion.section>
  ) : (
    <section aria-label="Resumen del día" className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
      {stats.map((x) => (
        <button key={x.label} onClick={() => nav(x.to)} className="card flex shrink-0 snap-start items-center gap-2.5 px-3 py-2.5 text-left">
          <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${x.tone ?? 'var(--accent)'} 16%, transparent)`, color: x.tone ?? 'var(--accent-2)' }}>{x.icon}</span>
          <span><span className="block text-[17px] font-semibold leading-tight tabular-nums">{typeof x.value === 'number' ? <CountUp value={x.value} /> : x.value}</span><span className="block whitespace-nowrap text-[11px] text-muted">{x.label}</span></span>
        </button>
      ))}
    </section>
  )

  // tableros: uno por marca, en el orden de "Mis espacios"; lo que no tiene marca va al final
  const late = overdueOld.slice(0, 5)
  const boards = (() => {
    const m = new Map<string, { id: string; name: string; color: string; late: typeof late; items: AgendaItem[] }>()
    const get = (sid?: string) => {
      const k = sid && spaces.some((x) => x.id === sid) ? sid : ''
      if (!m.has(k)) { const sp = spaces.find((x) => x.id === k); m.set(k, { id: k, name: sp?.name ?? 'Sin marca', color: sp?.color ?? '#8a8a99', late: [], items: [] }) }
      return m.get(k)!
    }
    late.forEach((t) => get(t.space_id ?? undefined).late.push(t))
    today.forEach((i) => get(i.space?.id).items.push(i))
    const order = (id: string) => { const n = spaces.findIndex((x) => x.id === id); return n < 0 ? 1e6 : n }
    return [...m.values()].sort((a, b) => order(a.id) - order(b.id))
  })()
  const label = (txt: string, tone = 'text-muted') => <p className={clsx('px-1 text-[11px] font-semibold uppercase tracking-wider', tone)}>{txt}</p>

  const byTime = (
    <div className="space-y-1.5">
      {late.length > 0 && label('Atrasadas', 'text-danger')}
      {late.map((t) => <TaskRow key={t.id} task={t} swipe />)}
      {late.length > 0 && timed.length > 0 && <div className="pt-2">{label('Agenda')}</div>}
      {timed.map((i) => (
        <div key={itemKey(i)} className="flex gap-2 sm:gap-3">
          <div className="w-10 shrink-0 pt-3 text-right text-xs tabular-nums text-muted sm:w-11">{i.time}</div>
          <div className="min-w-0 flex-1">{swipeable(i)}</div>
        </div>
      ))}
      {/* sin hora: a todo el ancho, sin la columna de la hora vacía */}
      {untimed.length > 0 && (late.length > 0 || timed.length > 0) && <div className="pt-2">{label('Sin horario')}</div>}
      {untimed.map((i) => <div key={itemKey(i)}>{swipeable(i)}</div>)}
    </div>
  )

  const byBrand = (
    <div className={clsx('grid gap-3', wide && 'grid-cols-[repeat(auto-fill,minmax(250px,1fr))] items-start')}>
      {boards.map((b) => {
        const left = b.late.length + b.items.filter((i) => !i.done).length
        const total = b.late.length + b.items.length
        return (
          <section key={b.id || 'sin'} aria-label={b.name} data-board={b.name} className="min-w-0 overflow-hidden rounded-xl border border-line"
            style={{ background: `color-mix(in srgb, ${b.color} 6%, var(--surface))` }}>
            <div className="h-1" style={{ background: b.color }} />
            <div className="flex items-center gap-2 px-3 pb-1.5 pt-2.5">
              <Dot color={b.color} />
              {b.id ? <Link to={`/espacio/${b.id}`} className="min-w-0 flex-1 truncate py-0.5 text-[14px] font-semibold hover:underline">{b.name}</Link>
                : <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{b.name}</span>}
              <span className="shrink-0 text-xs tabular-nums text-muted">{left === 0 ? 'Listo' : `${total - left}/${total}`}</span>
            </div>
            <div className="space-y-1.5 px-2 pb-2">
              {b.late.length > 0 && label('Atrasadas', 'text-danger')}
              {b.late.map((t) => <TaskRow key={t.id} task={t} showSpace={false} swipe />)}
              {b.late.length > 0 && b.items.length > 0 && <div className="pt-1">{label('Hoy')}</div>}
              {b.items.map((i) => <div key={itemKey(i)}>{swipeable(i, true)}</div>)}
            </div>
          </section>
        )
      })}
    </div>
  )

  const agendaBlock = (
    <section className="card card-pad">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="h2">Hoy</h2>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {d.pubsToday.length > 0 && <Link to="/hoy" className="link-sm inline-flex items-center gap-1 text-muted hover:text-ink"><Megaphone size={13} />{d.pubsToday.filter((p) => p.status === 'publicado').length}/{d.pubsToday.length} publicadas</Link>}
          <Link to="/agenda" className="link-sm text-accent-2 hover:underline">Ver agenda</Link>
        </div>
      </div>
      {today.length === 0 && late.length === 0
        ? <Empty title="Día libre" art={<ChotoSleeping size={210} />}>No tenés nada agendado para hoy. Choto aprovecha para dormir la siesta.</Empty>
        : <>
            <div role="group" aria-label="Ver lo de hoy" className="mb-3 inline-flex rounded-lg border border-line bg-surface-2 p-0.5 text-xs">
              {([['marca', 'Por marca'], ['hora', 'Por horario']] as const).map(([v, t]) => (
                <button key={v} type="button" aria-pressed={hoyView === v} onClick={() => pickView(v)}
                  className={clsx('min-h-[28px] rounded-md px-3 font-medium transition-colors', hoyView === v ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>{t}</button>
              ))}
            </div>
            {hoyView === 'marca' ? byBrand : byTime}
          </>}
    </section>
  )

  // en el celular no repetir prioridades que ya están en "Hoy" (ahí se marcan con estrella)
  const shownToday = new Set([...late.map((t) => t.id), ...today.filter((i) => i.kind === 'task').map((i) => i.task!.id)])
  const topList = wide ? d.top : d.top.filter((t) => !shownToday.has(t.id))
  const prioritiesBlock = (topList.length > 0 || wide) && (
    <section className="card card-pad">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="h2 flex items-center gap-2"><Star size={16} className="text-accent-2" />Mis prioridades</h2>
        <span className="inline-flex items-center gap-1 text-xs text-muted">Marcá <Star size={12} aria-label="estrella" /> en una tarea para fijarla acá</span>
      </div>
      {topList.length === 0
        ? <Empty title="Sin prioridades para hoy">Agregá una tarea y marcala como prioridad del día.</Empty>
        : <div className="grid gap-2 md:grid-cols-3">
            {topList.map((t, i) => (
              <motion.div layout key={t.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                className="min-w-0 rounded-xl border border-line bg-surface-2 p-1">
                <div className="px-3 pt-2 text-[11px] font-semibold text-accent-2">Prioridad {i + 1}</div>
                <TaskRow task={t} compact />
              </motion.div>
            ))}
          </div>}
    </section>
  )

  const spaceList = spaces.filter((s) => s.kind !== 'proyecto')
  const spacesBlock = (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="h2">Mis espacios</h2>
        <Link to="/clientes" className="link-sm text-xs text-accent-2 hover:underline">Gestionar clientes</Link>
      </div>
      {wide ? (
        <div className="grid grid-cols-3 gap-3">
          {spaceList.map((s) => {
            const st = spaceStats(s.id, tasks, pieces); const total = st.pending + st.done
            return (
              <Link key={s.id} to={`/espacio/${s.id}`} className="card card-pad glow-hover group relative overflow-hidden">
                <div className="mb-3 flex items-center gap-2"><Dot color={s.color} /><span className="font-semibold">{s.name}</span>
                  <span className="ml-auto text-[11px] text-muted">{s.kind === 'cliente' ? 'Freelance' : s.kind === 'fijo' ? 'Trabajo fijo' : 'Personal'}</span></div>
                <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                  <div><div className="text-lg font-semibold tabular-nums">{st.pending}</div><div className="text-[11px] text-muted">Pendientes</div></div>
                  <div><div className="text-lg font-semibold tabular-nums text-ok">{st.done}</div><div className="text-[11px] text-muted">Hechas</div></div>
                  <div><div className={clsx('text-lg font-semibold tabular-nums', st.overdue ? 'text-danger' : 'text-faint')}>{st.overdue}</div><div className="text-[11px] text-muted">Vencidas</div></div>
                </div>
                <Progress value={total ? (st.done / total) * 100 : 0} color={s.color} />
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="card divide-y divide-[var(--border)] overflow-hidden">
          {spaceList.map((s) => {
            const st = spaceStats(s.id, tasks, pieces)
            return (
              <Link key={s.id} to={`/espacio/${s.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface-2">
                <Dot color={s.color} /><span className="min-w-0 flex-1 truncate text-[14px] font-medium">{s.name}</span>
                <span className="text-xs tabular-nums text-muted">{st.pending} pend.</span>
                {st.overdue > 0 && <span className="rounded-md bg-danger/15 px-1.5 py-0.5 text-[11px] font-semibold text-danger">{st.overdue} venc.</span>}
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )

  const goalBlock = (
    <section className="card card-pad">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="h2 flex items-center gap-2"><Target size={16} className="text-accent-2" />Objetivo semanal</h2>
        <button className="link-sm text-xs text-accent-2 hover:underline" onClick={() => setGoalEdit(!goalEdit)}>{goalEdit ? 'Listo' : 'Editar'}</button>
      </div>
      {goalEdit ? (
        <div className="space-y-2">
          <input className="input" aria-label="Objetivo de la semana" placeholder="Ej.: Terminar el PDP de diciembre" defaultValue={profile?.weekly_goal_text}
            onBlur={(e) => saveProfile({ weekly_goal_text: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-muted">Meta: completar
            <input type="number" min={1} className="input h-8 w-20" defaultValue={goal} onBlur={(e) => saveProfile({ weekly_goal_target: Math.max(1, Number(e.target.value) || 1) })} />
            tareas/publicaciones</label>
        </div>
      ) : (
        <p className="mb-3 text-sm text-muted">{profile?.weekly_goal_text || 'Definí una meta para esta semana.'}</p>
      )}
      <div className="mb-1.5 mt-3 flex items-baseline justify-between"><span className="text-2xl font-semibold tabular-nums">{d.doneWeek}<span className="text-sm text-muted"> / {goal}</span></span><span className="text-xs text-muted">{Math.min(100, Math.round((d.doneWeek / goal) * 100))}%</span></div>
      <Progress value={(d.doneWeek / goal) * 100} />
    </section>
  )

  const upcomingBlock = (
    <section className="card card-pad">
      <h2 className="h2 mb-3">Próximos vencimientos</h2>
      {groups.every(([, l]) => !l.length) && deliveries.length === 0 && <p className="text-sm text-muted">Nada en las próximas dos semanas.</p>}
      {deliveries.length > 0 && (
        <div className="mb-3">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Entregas a clientes</div>
          {deliveries.map((p) => (
            <button key={p.id} onClick={() => openModal({ type: 'piece', id: p.id })} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] hover:bg-surface-2">
              <Dot color={spaces.find((s) => s.id === p.space_id)?.color ?? '#888'} size={6} />
              <span className="flex-1 truncate">{PIECE_TYPE[p.type].label}: {p.title}</span>
              <span className="text-xs text-muted">{fmt(p.delivery_date!, 'EEE d')}</span>
            </button>
          ))}
        </div>
      )}
      {groups.map(([label, list]) => list.length > 0 && (
        <div key={label} className="mb-3 last:mb-0">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
          {list.slice(0, wide ? 6 : 4).map((i) => (
            <button key={itemKey(i)} onClick={() => openModal(i.kind === 'task' ? { type: 'task', id: i.id } : { type: 'piece', id: i.id })}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] hover:bg-surface-2">
              <Dot color={i.space?.color ?? '#888'} size={6} />
              {i.kind === 'piece' && <TypeIcon type={i.piece!.type} size={13} className="shrink-0 text-muted" />}
              <span className="flex-1 truncate">{i.title}</span>
              <span className="text-xs tabular-nums text-muted">{fmt(i.date, 'EEE d')}{i.time ? ' ' + i.time : ''}</span>
            </button>
          ))}
          {list.length > (wide ? 6 : 4) && <Link to="/semana" className="link-sm px-2 text-xs text-muted hover:text-ink">+{list.length - (wide ? 6 : 4)} más</Link>}
        </div>
      ))}
    </section>
  )

  if (!wide) {
    // celular y tablet: lo de hoy primero
    return (
      <div className="space-y-4">
        {header}
        <SetupCard /><DailyTip />
        {agendaBlock}
        {prioritiesBlock}
        {statsBlock}
        {upcomingBlock}
        {spacesBlock}
        {goalBlock}
      </div>
    )
  }
  return (
    <div className="space-y-5">
      {header}
      <SetupCard /><DailyTip />
      {statsBlock}
      <div className="grid gap-5 grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {agendaBlock}
          {prioritiesBlock}
          {spacesBlock}
        </div>
        <div className="space-y-5">
          {goalBlock}
          {upcomingBlock}
          <MiniCalendar items={agenda} />
        </div>
      </div>
    </div>
  )
}
