import { useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { CalendarClock, ListChecks, Paperclip, Repeat, Star, Users } from 'lucide-react'
import { PRIORITY, TASK_STATUS } from '../lib/constants'
import { hm, relDay } from '../lib/dates'
import { isPast, isTaskOverdue, useSpaceMap } from '../lib/selectors'
import { openModal, saveTask, toast, toggleTask, useStore } from '../lib/store'
import { SwipeRow } from './motion'
import { addDaysKey, todayKey } from '../lib/dates'
import type { Task } from '../lib/types'
import { Badge, CheckCircle, Dot } from './ui'

export function TaskRow({ task, showSpace = true, compact, swipe }: { task: Task; showSpace?: boolean; compact?: boolean; swipe?: boolean }) {
  const spaces = useSpaceMap()
  const nAtt = useStore((s) => s.attachments.filter((a) => a.task_id === task.id).length)
  const sp = task.space_id ? spaces.get(task.space_id) : undefined
  const [justDone, setJustDone] = useState(false)
  const done = task.status === 'done' || justDone
  // completar con un instante de pausa para que se vea el ✓ antes de que salga de la lista
  const complete = () => {
    if (task.status === 'done') return toggleTask(task)
    setJustDone(true)
    setTimeout(() => { toggleTask(task); setJustDone(false) }, 420)
  }
  const overdue = isTaskOverdue(task)
  const subDone = task.subtasks.filter((s) => s.done).length
  const meetingPassed = task.is_meeting && task.status !== 'done' && isPast(task)
  const open = () => openModal({ type: 'task', id: task.id })
  const showPrio = !done && (task.priority === 'urgent' || task.priority === 'high')
  // la fila es un contenedor; adentro, el círculo de completar y el botón que abre la tarea van uno al lado del otro (no anidados)
  const row = (
    <div data-task-row={task.id}
      className={clsx('group flex items-center gap-2 rounded-xl border border-transparent pl-1.5 pr-3 transition-colors hover:border-line hover:bg-surface-2',
        overdue && 'bg-danger/[.06]')}>
      <CheckCircle checked={done} onChange={complete} color={sp?.color} />
      <button type="button" onClick={open} className={clsx('flex min-w-0 flex-1 items-center gap-3 text-left', compact ? 'py-2' : 'py-2.5')}>
        <div className="min-w-0 flex-1">
          <div className={clsx('flex items-center gap-1.5 truncate text-[14px] font-medium', done && 'text-faint line-through')}>
            {task.is_top && <Star size={13} aria-label="Prioridad del día" className="shrink-0 fill-[var(--accent-2)] text-accent-2" />}
            {task.is_meeting && <Users size={13} aria-label="Reunión" className="shrink-0 text-muted" />}
            <span className="truncate">{task.title}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted">
            {task.due_date && (
              <span className={clsx('inline-flex items-center gap-1', overdue && 'font-medium text-danger')}>
                <CalendarClock size={12} />{relDay(task.due_date)}{task.due_time ? ' · ' + hm(task.due_time) : ''}{overdue ? ' · vencida' : meetingPassed ? ' · ya pasó' : ''}
              </span>
            )}
            {showSpace && sp && <span className="inline-flex items-center gap-1.5"><Dot color={sp.color} size={6} />{sp.name}</span>}
            {task.category && !compact && <span>{task.category}</span>}
            {task.status !== 'done' && task.postponed > 0 && <span className={clsx('inline-flex items-center gap-1', task.postponed >= 2 && 'font-medium text-warn')} title="Veces que la pasaste para más adelante"><Repeat size={12} />Postergada {task.postponed === 1 ? '1 vez' : `${task.postponed} veces`}</span>}
            {task.subtasks.length > 0 && <span className="inline-flex items-center gap-1"><ListChecks size={12} />{subDone}/{task.subtasks.length}</span>}
            {nAtt > 0 && <span className="inline-flex items-center gap-1"><Paperclip size={12} />{nAtt}</span>}
            {!compact && task.tags.slice(0, 3).map((t) => <span key={t} className="text-faint">#{t}</span>)}
          </div>
        </div>
        {!compact && task.status !== 'todo' && task.status !== 'done' && <span className="hidden shrink-0 sm:block"><Badge color={TASK_STATUS[task.status].color}>{TASK_STATUS[task.status].label}</Badge></span>}
        {showPrio && <Badge color={PRIORITY[task.priority].color} className="shrink-0">{PRIORITY[task.priority].label}</Badge>}
      </button>
    </div>
  )
  if (!swipe) return row
  return <TaskSwipe task={task} onComplete={complete}>{row}</TaskSwipe>
}

/** Gestos de una tarea: deslizar → completa, ← la pasa a mañana (en el celular) */
export function TaskSwipe({ task, onComplete, children }: { task: Task; onComplete?: () => void; children: ReactNode }) {
  const tomorrow = addDaysKey(task.due_date && task.due_date > todayKey() ? task.due_date : todayKey(), 1)
  return (
    <SwipeRow disabled={task.status === 'done'} onRight={onComplete ?? (() => toggleTask(task))}
      onLeft={() => {
        const prev = { due_date: task.due_date, due_time: task.due_time }
        saveTask({ id: task.id, due_date: tomorrow })
        toast('Pasada para ' + (tomorrow === addDaysKey(todayKey(), 1) ? 'mañana' : tomorrow.split('-').reverse().slice(0, 2).join('/')),
          { action: { label: 'Deshacer', run: () => { saveTask({ id: task.id, ...prev }) } } })
      }}>
      {children}
    </SwipeRow>
  )
}
