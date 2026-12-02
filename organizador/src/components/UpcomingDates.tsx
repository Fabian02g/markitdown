// "Se vienen": próximas fechas especiales con un botón para planificar la publicación
import { CalendarPlus, Sparkles } from 'lucide-react'
import { daysBetween, fmt, todayKey } from '../lib/dates'
import { upcomingDates } from '../lib/specialDates'
import { openModal } from '../lib/store'
import type { Space } from '../lib/types'
import { HScroll } from './ui'

export function UpcomingDates({ clients, spaceId, days = 45 }: { clients: Space[]; spaceId?: string; days?: number }) {
  const t = todayKey()
  const list = upcomingDates(t, days, clients).filter((d) => !d.spaceId || !spaceId || d.spaceId === spaceId).slice(0, 6)
  if (!list.length) return null
  const when = (date: string) => { const n = daysBetween(t, date); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días` }
  return (
    <section aria-label="Fechas especiales" className="mb-4">
      <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold text-muted"><Sparkles size={13} className="text-accent-2" />Se vienen</div>
      <HScroll className="-mx-1 gap-2 px-1 pb-1">
        {list.map((d) => (
          <div key={d.date + d.label} className="card flex shrink-0 items-center gap-3 px-3 py-2">
            <span className="min-w-0">
              <span className="block max-w-[200px] truncate text-[13px] font-medium">{d.label}</span>
              <span className="block text-[12px] text-muted">{fmt(d.date, "EEE d 'de' MMM")} · {when(d.date)}</span>
            </span>
            <button className="btn btn-sm shrink-0" aria-label={`Planificar ${d.label}`}
              onClick={() => openModal({ type: 'piece', preset: { publish_date: d.date, title: d.label.replace(/ \(.+\)$/, ''), ...(d.spaceId || spaceId ? { space_id: d.spaceId ?? spaceId } : {}) } })}>
              <CalendarPlus size={14} />Planificar
            </button>
          </div>
        ))}
      </HScroll>
    </section>
  )
}
