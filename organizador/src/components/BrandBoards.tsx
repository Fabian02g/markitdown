import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { ChevronDown, Plus } from 'lucide-react'
import { addDaysKey, cap, fmt, fmtMinutes, localDay, todayKey, weekDays } from '../lib/dates'
import type { AgendaItem } from '../lib/selectors'
import { openModal, useStore } from '../lib/store'
import type { Space, Task } from '../lib/types'
import { WeekCard, itemKey } from './Calendar'
import { TaskRow, TaskSwipe } from './TaskRow'
import { Dot } from './ui'

const KIND: Record<string, string> = { cliente: 'Freelance', fijo: 'Trabajo fijo', personal: 'Personal', proyecto: 'Proyecto' }

type Board = {
  id: string; name: string; color: string; kind: string
  late: AgendaItem[]; today: AgendaItem[]; tomorrow: AgendaItem[]; week: AgendaItem[]; later: AgendaItem[]
  undated: Task[]; done: Task[]
}

const mins = (l: AgendaItem[]) => l.reduce((a, i) => a + (i.done ? 0 : i.minutes), 0)
const short = (m: number) => (m ? fmtMinutes(m).replace(' min', 'm').replace(' h', 'h').replace(' ', '') : '')

/** Un tablero por marca: hoy abierto; mañana, esta semana, más adelante, sin fecha y terminadas se abren al tocarlas */
export function BrandBoards({ agenda, spaces, columns }: { agenda: AgendaItem[]; spaces: Space[]; columns: boolean }) {
  const tasks = useStore((s) => s.tasks)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const T = todayKey(), tm = addDaysKey(T, 1), we = weekDays(T)[6], since = addDaysKey(T, -6)

  const m = new Map<string, Board>()
  const get = (sid?: string | null) => {
    const k = sid && spaces.some((x) => x.id === sid) ? sid : ''
    if (!m.has(k)) {
      const sp = spaces.find((x) => x.id === k)
      m.set(k, { id: k, name: sp?.name ?? 'Sin marca', color: sp?.color ?? '#8a8a99', kind: sp ? KIND[sp.kind] ?? '' : '', late: [], today: [], tomorrow: [], week: [], later: [], undated: [], done: [] })
    }
    return m.get(k)!
  }
  for (const i of agenda) {
    const b = () => get(i.space?.id)
    if (i.date === T) b().today.push(i)
    else if (i.date < T) { if (i.overdue) b().late.push(i) }
    else if (i.done) continue
    else if (i.date === tm) b().tomorrow.push(i)
    else if (i.date <= we) b().week.push(i)
    else b().later.push(i)
  }
  for (const t of tasks) {
    if (!t.due_date && t.status !== 'done') get(t.space_id).undated.push(t)
    if (t.status === 'done' && t.completed_at && localDay(t.completed_at) >= since && t.due_date !== T) get(t.space_id).done.push(t)
  }
  const order = (id: string) => { const n = spaces.findIndex((x) => x.id === id); return n < 0 ? 1e6 : n }
  const boards = [...m.values()].sort((a, b) => order(a.id) - order(b.id))
  if (!boards.length) return null

  const toggle = (k: string) => setOpen((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const card = (i: AgendaItem, date = false) => {
    const c = <WeekCard item={i} hideSpace showDate={date} bar />
    return <div key={itemKey(i)}>{i.kind === 'task' && i.task ? <TaskSwipe task={i.task}>{c}</TaskSwipe> : c}</div>
  }

  const section = ({ b, k, title, date, n, m: mm, tone, defaultOpen }: { b: Board; k: string; title: string; date?: string; n: number; m?: number; tone?: string; defaultOpen?: boolean }, children: ReactNode) => {
    if (!n) return null
    const key = b.id + ':' + k
    const isOpen = defaultOpen ? !open.has(key) : open.has(key)
    return (
      <div key={k}>
        <button type="button" aria-expanded={isOpen} onClick={() => toggle(key)}
          className="flex min-h-9 w-full items-center gap-1.5 rounded-lg px-1 text-left text-[11px] font-semibold uppercase tracking-wider hover:bg-surface-2">
          <ChevronDown size={14} className={clsx('shrink-0 text-faint transition-transform', !isOpen && '-rotate-90')} />
          <span className={clsx('min-w-0 flex-1 truncate', tone ?? 'text-muted')}>{title}{date && <span className="font-medium text-faint"> · {date}</span>}</span>
          <span className="shrink-0 font-medium normal-case tracking-normal text-faint tabular-nums">{[short(mm ?? 0), n].filter(Boolean).join(' · ')}</span>
        </button>
        {isOpen && <div className="space-y-1.5 pb-1 pt-1">{children}</div>}
      </div>
    )
  }

  return (
    <div className={clsx('gap-3', columns ? 'grid snap-x grid-flow-col auto-cols-[minmax(264px,1fr)] items-start overflow-x-auto pb-1' : 'grid')}>
      {boards.map((b) => {
        const todayDone = b.today.filter((i) => i.done).length
        const pct = b.today.length ? (todayDone / b.today.length) * 100 : 0
        const ahead = b.tomorrow.length + b.week.length + b.later.length + b.undated.length
        return (
          <section key={b.id || 'sin'} aria-label={b.name} data-board={b.name} className="min-w-0 snap-start rounded-2xl border border-line bg-surface p-3">
            <div className="mb-2 flex items-start gap-2.5">
              <span className="mt-1"><Dot color={b.color} size={10} /></span>
              <div className="min-w-0 flex-1">
                {b.id ? <Link to={`/espacio/${b.id}`} className="block truncate py-0.5 text-[15px] font-semibold hover:underline">{b.name}</Link>
                  : <span className="block truncate py-0.5 text-[15px] font-semibold">{b.name}</span>}
                {b.kind && <span className="block text-[11px] text-muted">{b.kind}</span>}
              </div>
              <button type="button" className="btn btn-ghost btn-icon btn-sm -mr-1 shrink-0" aria-label={`Nueva tarea en ${b.name}`}
                onClick={() => openModal({ type: 'task', preset: { ...(b.id ? { space_id: b.id } : {}), due_date: T } })}><Plus size={16} /></button>
            </div>
            <div className="mb-2 px-0.5">
              <div className="mb-1 flex items-center justify-between text-[11px] text-muted">
                <span>Hoy</span>
                <span className="tabular-nums"><b className="font-semibold text-ink">{todayDone}/{b.today.length}</b>{mins(b.today) ? ` · ${short(mins(b.today))}` : ''}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: pct + '%', background: b.color }} /></div>
            </div>
            <div className="space-y-0.5">
              {section({ b: b, k: 'late', title: 'Atrasadas', tone: 'text-danger', n: b.late.length, m: mins(b.late), defaultOpen: true }, <>{b.late.map((i) => card(i, true))}</>)}
              {b.today.length
                ? section({ b: b, k: 'today', title: 'Hoy', date: cap(fmt(T, 'EEE d')), n: b.today.length, m: mins(b.today), defaultOpen: true }, <>{b.today.map((i) => card(i))}</>)
                : <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-[12px] text-muted">Nada para hoy{ahead ? ', con carga más adelante' : ''}</p>}
              {section({ b: b, k: 'tm', title: 'Mañana', date: cap(fmt(tm, 'EEE d')), n: b.tomorrow.length, m: mins(b.tomorrow) }, <>{b.tomorrow.map((i) => card(i))}</>)}
              {section({ b: b, k: 'week', title: 'Esta semana', n: b.week.length, m: mins(b.week) }, <>{b.week.map((i) => card(i, true))}</>)}
              {section({ b: b, k: 'later', title: 'Más adelante', n: b.later.length, m: mins(b.later) }, <>{b.later.slice(0, 12).map((i) => card(i, true))}{b.later.length > 12 && <Link to={b.id ? `/espacio/${b.id}` : '/tareas'} className="link-sm block px-1 text-xs text-muted hover:text-ink">+{b.later.length - 12} más</Link>}</>)}
              {section({ b: b, k: 'nodate', title: 'Sin fecha', n: b.undated.length }, <>{b.undated.map((t) => <TaskRow key={t.id} task={t} showSpace={false} compact swipe />)}</>)}
              {section({ b: b, k: 'done', title: 'Terminadas', date: '7 días', n: b.done.length }, <>{b.done.slice(0, 15).map((t) => <TaskRow key={t.id} task={t} showSpace={false} compact />)}</>)}
            </div>
          </section>
        )
      })}
    </div>
  )
}

