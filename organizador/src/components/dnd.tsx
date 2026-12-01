import type { ReactNode } from 'react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors,
  pointerWithin, rectIntersection, type CollisionDetection, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { useState } from 'react'
import clsx from 'clsx'
import { motion } from 'motion/react'

// Soltar donde está el puntero/dedo; si no hay nada debajo, usar la superposición
const collision: CollisionDetection = (args) => { const p = pointerWithin(args); return p.length ? p : rectIntersection(args) }

export function DnD({ children, onDrop, overlay }: {
  children: ReactNode
  onDrop: (dragId: string, dropId: string) => void
  overlay?: (dragId: string) => ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )
  const [active, setActive] = useState<string | null>(null)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e: DragStartEvent) => { setActive(String(e.active.id)); navigator.vibrate?.(10) }}
      onDragCancel={() => setActive(null)}
      onDragEnd={(e: DragEndEvent) => { setActive(null); if (e.over) onDrop(String(e.active.id), String(e.over.id)) }}
    >
      {children}
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }}>{active && overlay ? (
        <motion.div initial={{ scale: 1, rotate: 0 }} animate={{ scale: 1.05, rotate: 2 }} transition={{ type: 'spring', stiffness: 500, damping: 28 }}
          className="rounded-xl" style={{ boxShadow: '0 18px 40px -12px rgb(0 0 0 / .6), 0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent)' }}>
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

export function Droppable({ id, children, className, overClass = 'ring-2 ring-[var(--accent)] ring-inset' }: { id: string; children: ReactNode; className?: string; overClass?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return <div ref={setNodeRef} className={clsx(className, 'transition-shadow duration-150', isOver && overClass)}>{children}</div>
}
