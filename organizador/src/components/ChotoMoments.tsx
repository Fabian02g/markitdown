// Momentos de Choto: el festejo al terminar todo lo del día y la sorpresa de las huellitas.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PawPrint } from 'lucide-react'
import { todayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import { ChotoHappy } from './Choto'
import { celebrate, ease, haptic } from './motion'

const LINES = ['Choto está orgulloso de vos.', 'Choto te mueve la cola.', 'Ahora sí, un descanso. Choto aprueba.', 'Lo lograste. Choto te festeja.']

/** Cuando se completa la última tarea del día, aparece Choto contento (junto con los papelitos) */
export function ChotoCelebration() {
  const tasks = useStore((s) => s.tasks)
  const prev = useRef<Set<string> | null>(null)
  const [show, setShow] = useState<string | null>(null)

  useEffect(() => {
    const T = todayKey()
    const pending = tasks.filter((t) => t.due_date === T && !t.is_meeting && t.status !== 'done')
    const before = prev.current
    prev.current = new Set(pending.map((t) => t.id))
    if (!before || before.size === 0 || pending.length > 0) return
    // solo si la última se COMPLETÓ (no si se borró o se pasó a otro día)
    const completed = [...before].some((id) => tasks.find((t) => t.id === id)?.status === 'done')
    if (!completed) return
    setShow(LINES[Math.floor(Math.random() * LINES.length)])
    haptic(20)
    celebrate(window.innerWidth / 2, window.innerHeight * 0.45)
  }, [tasks])

  useEffect(() => {
    if (!show) return
    const t = setTimeout(() => setShow(null), 5200)
    return () => clearTimeout(t)
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        <motion.div key="choto" className="fixed inset-x-0 z-[65] flex justify-center px-4"
          style={{ bottom: 'calc(var(--nav-h, 0px) + 28px)' }}
          initial={{ opacity: 0, y: 30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
          <button type="button" onClick={() => setShow(null)} aria-live="polite"
            className="flex w-full max-w-sm items-center gap-3 rounded-3xl border p-3 pr-5 text-left shadow-2xl"
            style={{ background: 'var(--surface)', borderColor: 'color-mix(in srgb, var(--accent) 45%, var(--border))' }}>
            <ChotoHappy size={92} className="shrink-0" />
            <span>
              <span className="block text-[16px] font-semibold text-ink">¡Terminaste todo lo de hoy!</span>
              <span className="mt-0.5 block text-[13px] text-muted">{show}</span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---- Sorpresa: tocar 5 veces el logo y Choto deja sus huellitas ---- */
let trailFn: (() => void) | null = null
let taps: number[] = []
export function logoTap() {
  const now = Date.now()
  taps = [...taps.filter((t) => now - t < 2500), now]
  if (taps.length >= 5) { taps = []; trailFn?.() }
}

export function PawTrail() {
  const [runs, setRuns] = useState<number[]>([])
  const reduce = useReducedMotion()
  useEffect(() => {
    trailFn = () => {
      const id = Date.now()
      haptic(15)
      setRuns((r) => [...r, id])
      setTimeout(() => setRuns((r) => r.filter((x) => x !== id)), 5200)
    }
    return () => { trailFn = null }
  }, [])
  if (!runs.length) return null
  const W = window.innerWidth, H = window.innerHeight
  const N = 14
  return (
    <div className="pointer-events-none fixed inset-0 z-[75] overflow-hidden" aria-hidden>
      {runs.map((run) => (
        <div key={run}>
          {Array.from({ length: N }, (_, i) => {
            // camino en curva suave de abajo-izquierda a arriba-derecha; huellas alternadas izquierda/derecha
            const t = i / (N - 1)
            const x = W * (0.08 + 0.84 * t) + Math.sin(t * Math.PI * 2) * 30
            const y = H * (0.88 - 0.72 * t)
            const dx = 0.84 * W + Math.cos(t * Math.PI * 2) * 30 * Math.PI * 2, dy = -0.72 * H
            const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90
            const side = i % 2 ? 1 : -1
            const nx = Math.cos(((ang) * Math.PI) / 180) * 13 * side, ny = Math.sin(((ang) * Math.PI) / 180) * 13 * side
            return (
              <motion.span key={i} className="absolute text-accent-2" style={{ left: x + nx - 14, top: y + ny - 14, rotate: ang }}
                initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
                animate={{ opacity: [0, 1, 1, 0], scale: reduce ? 1 : [0.4, 1.1, 1, 1] }}
                transition={{ duration: 3.6, delay: reduce ? 0 : i * 0.14, times: [0, 0.08, 0.7, 1], ease }}>
                <PawPrint size={28} fill="currentColor" strokeWidth={1.5} />
              </motion.span>
            )
          })}
          <motion.div className="absolute inset-x-0 top-[18%] flex justify-center"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ duration: 4.6, delay: N * 0.14, times: [0, 0.12, 0.8, 1] }}>
            <span className="rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium text-ink shadow-xl inline-flex items-center gap-1.5"><PawPrint size={14} className="text-accent-2" fill="currentColor" />Choto pasó por acá</span>
          </motion.div>
        </div>
      ))}
    </div>
  )
}
