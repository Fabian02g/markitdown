import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors,
  pointerWithin, rectIntersection, type CollisionDetection, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import clsx from 'clsx'
import { motion } from 'motion/react'

// Respaldo (teclado): soltar donde está el puntero; si no hay nada debajo, usar la superposición
const collision: CollisionDetection = (args) => { const p = pointerWithin(args); return p.length ? p : rectIntersection(args) }

// Día/columna bajo el dedo, leído de la pantalla real. dnd-kit calcula mal la posición cuando la página
// y una fila horizontal se desplazan a la vez durante el arrastre (soltaba en "ningún lado").
const OverCtx = createContext<string | null>(null)
const dropAt = (x: number, y: number) => {
  for (const el of document.elementsFromPoint(x, y)) {
    const t = (el as HTMLElement).closest?.('[data-drop-id]') as HTMLElement | null
    if (t) return t.dataset.dropId ?? null
  }
  // el dedo quedó apenas arriba/abajo de una columna (p. ej. sobre la barra inferior): usar la de esa vertical
  let best: { id: string; d: number } | null = null
  for (const el of document.querySelectorAll<HTMLElement>('[data-drop-id]')) {
    const r = el.getBoundingClientRect()
    if (x < r.left || x > r.right || !r.height) continue
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
    if (d <= 160 && (!best || d < best.d)) best = { id: el.dataset.dropId!, d }
  }
  return best?.id ?? null
}

// mientras se arrastra: sin encaje de scroll (peleaba con el desplazamiento automático) y,
// al soltar, se ignora el toque que el navegador dispara sobre lo que quedó debajo del dedo
function dragging(on: boolean) {
  const root = document.documentElement
  if (on) { root.dataset.dragging = '1'; return }
  delete root.dataset.dragging
  const stop = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
  document.addEventListener('click', stop, true)
  setTimeout(() => document.removeEventListener('click', stop, true), 350)
}

export function DnD({ children, onDrop, overlay }: {
  children: ReactNode
  onDrop: (dragId: string, dropId: string) => void
  overlay?: (dragId: string) => ReactNode
}) {
  const sensors = useSensors(
    // el mouse solo con mouse; el dedo con su propio sensor (mantener apretado). Si el de puntero también
    // escucha el dedo, se queda con el toque y la espera de "mantener" no se aplica (arrastres que se cortan)
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )
  const [active, setActive] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const pos = useRef<{ x: number; y: number } | null>(null)

  // seguir el dedo/mouse mientras hay arrastre (también cuando solo se desplaza la pantalla)
  useEffect(() => {
    if (!active) return
    let raf = 0
    const update = () => { raf = 0; if (pos.current) setOver(dropAt(pos.current.x, pos.current.y)) }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update) }
    const move = (e: PointerEvent | TouchEvent | MouseEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      if (p) { pos.current = { x: p.clientX, y: p.clientY }; schedule() }
    }
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    return () => {
      window.removeEventListener('touchmove', move); window.removeEventListener('mousemove', move)
      window.removeEventListener('scroll', schedule, { capture: true }); if (raf) cancelAnimationFrame(raf)
    }
  }, [active])

  const start = (e: DragStartEvent) => {
    const ev = e.activatorEvent as (TouchEvent & MouseEvent) | null
    const p = ev && 'touches' in ev ? ev.touches[0] : ev
    pos.current = p && 'clientX' in p ? { x: p.clientX, y: p.clientY } : null
    setActive(String(e.active.id)); setOver(null); dragging(true); navigator.vibrate?.(10)
  }
  const end = (e: DragEndEvent) => {
    const viaPointer = pos.current ? dropAt(pos.current.x, pos.current.y) : null
    const target = pos.current ? viaPointer : e.over ? String(e.over.id) : null
    setActive(null); setOver(null); pos.current = null; dragging(false)
    if (target) onDrop(String(e.active.id), target)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      // desplazamiento automático más calmo al acercarse al borde (por defecto se iba disparado hasta el último día)
      // y solo dentro de filas/columnas con scroll propio: si se desplaza la página entera, los días se alejan del dedo
      autoScroll={{ acceleration: 2.5, canScroll: (el) => el !== document.scrollingElement && el !== document.documentElement && el !== document.body }}
      onDragStart={start}
      onDragCancel={() => { setActive(null); setOver(null); pos.current = null; dragging(false) }}
      onDragEnd={end}
    >
      <OverCtx.Provider value={active ? over : null}>{children}</OverCtx.Provider>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }}>{active && overlay ? (
        <motion.div initial={{ scale: 1, rotate: 0 }} animate={{ scale: 1.03, rotate: 1.5 }} transition={{ type: 'spring', stiffness: 500, damping: 28 }}
          className="pointer-events-none h-full w-full rounded-xl" style={{ boxShadow: '0 18px 40px -12px rgb(0 0 0 / .6), 0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent)' }}>
          {overlay(active)}
        </motion.div>) : null}</DragOverlay>
    </DndContext>
  )
}

export function Draggable({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  // sin atributos de control: el envoltorio no es un botón (adentro ya hay botones); el arrastre es con mouse o dedo
  const { listeners, setNodeRef, isDragging } = useDraggable({ id })
  return (
    <div ref={setNodeRef} {...listeners} className={clsx('touch-manipulation', isDragging && 'opacity-30', className)}>
      {children}
    </div>
  )
}

export function Droppable({ id, children, className, overClass = 'outline-2 outline-solid -outline-offset-2 outline-[var(--accent)]' }: { id: string; children: ReactNode; className?: string; overClass?: string }) {
  const { setNodeRef } = useDroppable({ id })
  const isOver = useContext(OverCtx) === id
  return <div ref={setNodeRef} data-drop-id={id} className={clsx(className, 'transition-shadow duration-150', isOver && overClass)}>{children}</div>
}
