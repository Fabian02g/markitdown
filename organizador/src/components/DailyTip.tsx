// Un truco por día en el panel: una línea, se despliega con "Ver cómo" y se oculta con la X
import { useState } from 'react'
import { ChevronDown, Lightbulb, X } from 'lucide-react'
import { motion } from 'motion/react'
import { todayKey } from '../lib/dates'
import { isStandalone } from '../lib/push'
import { hideTipToday, tipOfToday } from '../lib/tips'

export function DailyTip() {
  const day = todayKey()
  const mobile = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
  const [tip, setTip] = useState(() => tipOfToday(day, !mobile || isStandalone()))
  const [open, setOpen] = useState(false)
  if (!tip) return null
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-label="Truco del día"
      className="card overflow-hidden px-3 py-2" style={{ borderColor: 'color-mix(in srgb, var(--accent) 30%, var(--border))' }}>
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-accent-2" style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)' }}><Lightbulb size={15} /></span>
        <span className="min-w-0 flex-1 text-[13px]"><span className="text-muted">Truco: </span><b className="font-medium text-ink">{tip.title}</b></span>
        <button className="btn btn-ghost btn-sm shrink-0 text-accent-2" onClick={() => setOpen(!open)} aria-expanded={open}>
          Ver cómo<ChevronDown size={14} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
        </button>
        <button className="btn btn-ghost h-9 w-9 shrink-0 px-0 text-muted" onClick={() => { hideTipToday(day); setTip(null) }} aria-label="Ocultar el truco de hoy"><X size={16} /></button>
      </div>
      {open && <p className="fade-in px-1 pb-1 pt-2 text-[13px] text-muted">{tip.text}</p>}
    </motion.section>
  )
}
