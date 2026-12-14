import clsx from 'clsx'
import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Check, MessageSquare } from 'lucide-react'
import { APPROVAL, PIECE_STATUS, PIECE_TYPE } from '../lib/constants'
import { hm, relDay } from '../lib/dates'
import { isPieceLate } from '../lib/selectors'
import { openModal, savePiece, useStore } from '../lib/store'
import { coverUrl } from '../lib/supabase'
import type { Piece, Space } from '../lib/types'
import { Badge, Dot, ink } from './ui'
import { TypeIcon } from './TypeIcon'
import { driveId, driveThumb } from '../lib/drive'

type CoverLike = { images: string[]; video_url?: string | null }
/** Portada: la primera imagen; si no hay y tiene video en Drive, la miniatura de Drive */
export function coverSrc(p: CoverLike, w = 800) {
  if (p.images[0]) return coverUrl(p.images[0])
  const id = driveId(p.video_url || '')
  return id ? driveThumb(id, w) : ''
}
/** Imagen de portada; si no hay o Drive no la da (archivo privado), muestra `fallback` */
export function PieceCover({ piece, alt = '', className, fallback, w }: { piece: CoverLike; alt?: string; className?: string; fallback: ReactNode; w?: number }) {
  const src = coverSrc(piece, w)
  const [bad, setBad] = useState('')
  if (!src || bad === src) return <>{fallback}</>
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setBad(src)} />
}

export function PieceRow({ piece, space, showSpace = true }: { piece: Piece; space?: Space; showSpace?: boolean }) {
  const st = PIECE_STATUS[piece.status]
  const done = piece.status === 'publicado'
  const late = isPieceLate(piece)
  const unresolved = useStore((s) => s.comments.filter((c) => c.piece_id === piece.id && c.author === 'cliente' && !c.resolved && c.kind !== 'aprobado').length)
  return (
    <div className={clsx('group flex items-center gap-2 rounded-xl py-1 pl-1 pr-2.5 transition-colors hover:bg-surface-2', late && 'bg-danger/[.06]')}>
      <button type="button"
        onClick={() => savePiece({ id: piece.id, status: done ? 'programado' : 'publicado' })}
        className="group/pub grid h-8 w-8 shrink-0 place-items-center rounded-full"
        aria-label={done ? 'Desmarcar publicada' : 'Marcar como publicada'} aria-pressed={done} title={done ? 'Publicada' : 'Marcar como publicada'}
      ><span className={clsx('grid h-[22px] w-[22px] place-items-center rounded-full border-2 transition-all duration-200 group-active/pub:scale-75', done ? 'border-transparent bg-ok text-white shadow-[0_0_12px_rgba(52,211,153,.5)]' : 'border-line-strong group-hover/pub:border-ok')}>{done && <Check size={13} strokeWidth={3} />}</span></button>
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left" onClick={() => openModal({ type: 'piece', id: piece.id })}>
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-3">
          <PieceCover piece={piece} w={200} className="h-full w-full object-cover" fallback={<span className="grid h-full w-full place-items-center text-muted"><TypeIcon type={piece.type} size={16} /></span>} />
        </div>
        <div className="min-w-0 flex-1">
          <div className={clsx('truncate text-[14px] font-medium', done && 'text-faint line-through')}>{piece.is_extra && '★ '}{piece.title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
            <span className="sm:hidden"><Badge color={st.color}>{st.label}</Badge></span>
            <span className={clsx('whitespace-nowrap', late && 'font-medium text-danger')}>{relDay(piece.publish_date)}{piece.publish_time ? ' · ' + hm(piece.publish_time) : ''}</span>
            <span className="inline-flex items-center gap-1"><TypeIcon type={piece.type} size={11} />{PIECE_TYPE[piece.type].label}</span>
            {showSpace && space && <span className="inline-flex items-center gap-1 whitespace-nowrap"><Dot color={space.color} size={6} />{space.name}</span>}
            {piece.approval !== 'sin_enviar' && <span style={{ color: ink(APPROVAL[piece.approval].color) }}>{APPROVAL[piece.approval].label}</span>}
            {unresolved > 0 && <span className="inline-flex items-center gap-1 font-medium text-warn"><MessageSquare size={11} />{unresolved}</span>}
          </div>
        </div>
        <span className="hidden shrink-0 sm:block"><Badge color={st.color}>{st.label}</Badge></span>
      </button>
    </div>
  )
}

/** Grilla estilo perfil de Instagram: lo más nuevo arriba a la izquierda */
export function IGGrid({ pieces, onOpen, showStatus = true }: { pieces: (Pick<Piece, 'id' | 'title' | 'type' | 'images' | 'status' | 'publish_date'> & { publish_time?: string | null; approval?: string; video_url?: string | null })[]; onOpen: (id: string) => void; showStatus?: boolean }) {
  const feed = pieces.filter((p) => p.type !== 'historia')
    .sort((a, b) => `${b.publish_date}${b.publish_time ?? ''}`.localeCompare(`${a.publish_date}${a.publish_time ?? ''}`))
  if (!feed.length) return <p className="py-10 text-center text-sm text-muted">No hay publicaciones de feed este mes.</p>
  return (
    <div className="mx-auto grid max-w-[560px] grid-cols-3 gap-[3px] overflow-hidden rounded-xl">
      {feed.map((p, i) => {
        const st = PIECE_STATUS[p.status]
        return (
          <motion.button key={p.id} onClick={() => onOpen(p.id)} className="group relative aspect-[4/5] overflow-hidden bg-surface-3 text-left" title={p.title}
            initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.35, delay: Math.min(i, 12) * 0.035, ease: [0.22, 1, 0.36, 1] }}>
            <PieceCover piece={p} alt={p.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              fallback={<div className="flex h-full w-full flex-col bg-gradient-to-br from-surface-2 to-surface-3 p-2 pb-7 pt-8">
                <span className="line-clamp-5 text-[11px] font-medium leading-snug text-ink sm:text-[13px]">{p.title}</span>
              </div>} />
            {(p.type === 'reel' || p.type === 'video' || p.type === 'carrusel') && (
              <span className="absolute right-1.5 top-1.5 rounded bg-black/55 p-0.5 text-white"><TypeIcon type={p.type} size={13} /></span>
            )}
            <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">{p.publish_date ? p.publish_date.slice(8) + '/' + p.publish_date.slice(5, 7) : ''} · {PIECE_TYPE[p.type].label}</span>
            {showStatus && <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: st.color }} />}
            {p.approval === 'aprobado' && <span className="absolute left-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ok text-[11px] font-bold text-white" title="Aprobado">✓</span>}
            {p.approval === 'cambios' && <span className="absolute left-1.5 top-1.5 rounded-full bg-danger px-1.5 text-[10px] font-semibold text-white" title="Cambios pedidos">Cambios</span>}
          </motion.button>
        )
      })}
    </div>
  )
}

export function StoriesRow({ pieces, onOpen }: { pieces: Pick<Piece, 'id' | 'title' | 'images' | 'publish_date' | 'type'>[]; onOpen: (id: string) => void }) {
  const st = pieces.filter((p) => p.type === 'historia')
  if (!st.length) return null
  return (
    <div className="mx-auto mb-4 flex max-w-[560px] gap-3 overflow-x-auto pb-1 no-scrollbar">
      {st.map((p) => (
        <button key={p.id} onClick={() => onOpen(p.id)} className="flex w-16 shrink-0 flex-col items-center gap-1">
          <span className="rounded-full p-[2px]" style={{ background: 'linear-gradient(45deg,#f59e0b,#ec4899,#8b5cf6)' }}>
            <span className="block h-14 w-14 overflow-hidden rounded-full border-2 border-[var(--bg)] bg-surface-3">
              {p.images[0] ? <img src={coverUrl(p.images[0])} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-muted"><TypeIcon type="historia" size={16} /></span>}
            </span>
          </span>
          <span className="w-full truncate text-center text-[10px] text-muted">{p.publish_date?.slice(8)}/{p.publish_date?.slice(5, 7)} {p.title}</span>
        </button>
      ))}
    </div>
  )
}
