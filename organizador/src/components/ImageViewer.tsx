import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useBackCloses } from './ui'

/** Ver una imagen en grande, encima del modal. Tocar la imagen acerca; deslizar pasa a la siguiente. */
export function ImageViewer({ srcs, index, onIndex, onClose, onDownload }: {
  srcs: string[]; index: number; onIndex: (i: number) => void; onClose: () => void; onDownload?: (i: number) => void
}) {
  const n = srcs.length
  const i = Math.min(Math.max(index, 0), n - 1)
  const [zoom, setZoom] = useState<{ w: number; fx: number; fy: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [touchUI] = useState(() => matchMedia('(pointer: coarse)').matches)
  useBackCloses(true, onClose)

  const go = (d: number) => { if (n < 2) return; setZoom(null); onIndex((i + d + n) % n) }
  const toggleZoom = (fx = 0.5, fy = 0.5) => {
    if (zoom) return setZoom(null)
    const w = img.current?.getBoundingClientRect().width ?? 0
    if (w) setZoom({ w: w * 2.5, fx, fy })
  }

  // foco adentro mientras está abierto; al cerrar vuelve a la miniatura
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    return () => prev?.focus?.()
  }, [])
  // centrar el punto tocado al acercar
  useEffect(() => {
    const b = box.current; if (!zoom || !b || !img.current) return
    b.scrollLeft = zoom.fx * img.current.offsetWidth - b.clientWidth / 2
    b.scrollTop = zoom.fy * img.current.offsetHeight - b.clientHeight / 2
  }, [zoom])
  useEffect(() => {
    // en captura: Escape cierra solo el visor, no la ventana de la pieza
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (zoom) setZoom(null); else onClose() }
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'Tab') {
        const els = [...(root.current?.querySelectorAll<HTMLElement>('button') ?? [])]
        if (!els.length) return
        const at = els.indexOf(document.activeElement as HTMLElement)
        e.preventDefault()
        els[(at + (e.shiftKey ? -1 : 1) + els.length) % els.length].focus()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  })

  const btn = 'grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20'
  return createPortal(
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`Imagen ${i + 1} de ${n}`}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}
      className="fixed inset-0 z-[80] flex flex-col bg-black/95 text-white"
      onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2" style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top))' }}>
        <span className="pl-1 text-sm tabular-nums text-white/80">{n > 1 ? `${i + 1} / ${n}` : ''}</span>
        <div className="flex gap-1.5">
          <button type="button" className={btn} onClick={() => toggleZoom()} aria-label={zoom ? 'Alejar' : 'Acercar'} title={zoom ? 'Alejar' : 'Acercar'}>
            {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
          </button>
          {onDownload && <button type="button" className={btn} onClick={() => onDownload(i)} aria-label="Descargar imagen" title="Descargar"><Download size={19} /></button>}
          <button ref={closeBtn} type="button" className={btn} onClick={onClose} aria-label="Cerrar imagen" title="Cerrar"><X size={20} /></button>
        </div>
      </div>
      <div ref={box} className={zoom ? 'min-h-0 flex-1 overflow-auto' : 'relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 sm:px-20'}
        onClick={(e) => { if (e.target === e.currentTarget && !zoom) onClose() }}
        onTouchStart={(e) => { if (!zoom && e.touches.length === 1) touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => {
          const s = touch.current; touch.current = null; if (!s || zoom) return
          const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
          else if (dy > 100 && Math.abs(dy) > Math.abs(dx)) onClose()
        }}>
        <img ref={img} key={srcs[i]} src={srcs[i]} alt={`Imagen ${i + 1}`} draggable={false}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); toggleZoom((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) }}
          className={zoom ? 'max-w-none cursor-zoom-out select-none' : 'max-h-full max-w-full cursor-zoom-in select-none rounded-lg object-contain'}
          style={zoom ? { width: zoom.w } : undefined} />
      </div>
      {n > 1 && !zoom && <>
        <button type="button" className={`${btn} absolute left-2 top-1/2 -translate-y-1/2 max-sm:hidden`} onClick={() => go(-1)} aria-label="Imagen anterior"><ChevronLeft size={22} /></button>
        <button type="button" className={`${btn} absolute right-2 top-1/2 -translate-y-1/2 max-sm:hidden`} onClick={() => go(1)} aria-label="Imagen siguiente"><ChevronRight size={22} /></button>
      </>}
      <p className="shrink-0 px-4 pt-2 text-center text-xs text-white/60" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        {touchUI
          ? zoom ? 'Mové para recorrerla. Tocá para alejar.' : n > 1 ? 'Tocá para acercar. Deslizá para ver las otras.' : 'Tocá la imagen para acercar.'
          : zoom ? 'Usá la rueda para recorrerla. Clic para alejar.' : n > 1 ? 'Clic para acercar. Flechas para pasar.' : 'Clic en la imagen para acercar.'}
      </p>
    </motion.div>,
    document.body,
  )
}
