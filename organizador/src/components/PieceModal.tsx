import { useRef, useState } from 'react'
import clsx from 'clsx'
import { useShallow } from 'zustand/react/shallow'
import { CheckCircle2, ChevronDown, Download, ExternalLink, ImagePlus, MessageSquare, Send, Trash2, X } from 'lucide-react'
import { APPROVAL, CHANNELS, PIECE_STATUS, PIECE_STATUS_ORDER, PIECE_TYPE, PILLARS } from '../lib/constants'
import { hm, fmt, localDay } from '../lib/dates'
import { useClients } from '../lib/selectors'
import { addComment, closeModal, deletePiece, normalizeUrl, removeCover, resolveComment, savePiece, toast, uploadCover, useStore } from '../lib/store'
import { coverUrl } from '../lib/supabase'
import type { Approval, Piece, PieceStatus, PieceType } from '../lib/types'
import { ReminderRules } from './ReminderRules'
import { FramePicker } from './FramePicker'
import { ImageViewer } from './ImageViewer'
import { saveImages } from '../lib/download'
import { driveId, driveThumb, driveView } from '../lib/drive'
import { Badge, ConfirmButton, Dot, Field, HScroll, Modal } from './ui'
import { useMedia } from '../lib/useMedia'
import { TypeIcon } from './TypeIcon'

type Draft = Omit<Piece, 'id' | 'user_id' | 'created_at' | 'updated_at'>


export function PieceModal({ id, preset }: { id?: string; preset?: Partial<Piece> }) {
  const existing = useStore((s) => (id ? s.pieces.find((p) => p.id === id) : undefined))
  const profile = useStore((s) => s.profile)
  const comments = useStore(useShallow((s) => (id ? s.comments.filter((c) => c.piece_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)) : [])))
  const clients = useClients()
  const [d, setD] = useState<Draft>(() => existing ? { ...existing } : {
    space_id: clients[0]?.id ?? '', title: '', type: 'post', status: 'idea', approval: 'sin_enviar', concept: '', copy: '', pillar: '',
    channels: ['Instagram'], production_date: null, delivery_date: null, publish_date: null, publish_time: null, design_url: '', video_url: '',
    images: [], notes: '', is_extra: false, extra_billed: false, extra_amount: null, is_paid: false, share_with_client: true, published_at: null, published_where: '', reminder_rules: null,
    ...preset,
  })
  const [uploading, setUploading] = useState(false)
  const saved = useRef(false)
  const uploaded = useRef<string[]>([])
  const initial = useRef<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reply, setReply] = useState('')
  const phone = useMedia('(max-width: 767px)')
  const [more, setMore] = useState(false)
  const [view, setView] = useState<number | null>(null)
  const [thumbFail, setThumbFail] = useState('') // id de Drive cuya miniatura no cargó (archivo no compartido)
  const fileRef = useRef<HTMLInputElement>(null)
  const up = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))

  if (initial.current === null) initial.current = JSON.stringify(d)
  const requestClose = () => {
    if (!saved.current && JSON.stringify(d) !== initial.current && !window.confirm('Tenés cambios sin guardar en esta pieza. ¿Descartarlos?')) return
    if (!saved.current) uploaded.current.forEach((x) => removeCover(x)) // imágenes subidas que no se llegaron a guardar
    closeModal()
  }

  if (id && !existing) return null
  if (!clients.length) {
    return <Modal onClose={closeModal} title="Nueva pieza"><p className="text-sm text-muted">Primero creá un cliente en <b>Clientes freelance</b>.</p></Modal>
  }

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!d.title.trim()) return toast('Poné un título o tema')
    if (!d.space_id) return toast('Elegí el cliente')
    const design = normalizeUrl(d.design_url), video = normalizeUrl(d.video_url)
    if (design === null) return toast('El link al diseño no es válido (tiene que empezar con https://)', { tone: 'error' })
    if (video === null) return toast('El link del video no es válido', { tone: 'error' })
    setSaving(true)
    const payload: Partial<Piece> = { ...d, design_url: design, video_url: video, title: d.title.trim(), publish_time: d.publish_date && d.publish_time ? hm(d.publish_time) : null }
    const r = await savePiece(existing ? { ...payload, id: existing.id } : payload)
    setSaving(false)
    if (r) {
      // imágenes que se quitaron de una pieza existente: borrarlas del almacenamiento
      existing?.images.filter((x) => !d.images.includes(x)).forEach((x) => removeCover(x))
      saved.current = true
      closeModal(); toast(existing ? 'Pieza actualizada' : 'Pieza creada', { tone: 'ok' })
    }
  }

  const onFiles = async (files: FileList | File[] | null, front = false) => {
    if (!files?.length) return
    setUploading(true)
    const paths: string[] = []
    for (const f of Array.from(files)) { const p = await uploadCover(f); if (p) { paths.push(p); uploaded.current.push(p) } }
    setUploading(false)
    up('images', front ? [...paths, ...d.images] : [...d.images, ...paths])
  }

  const vid = driveId(d.video_url)
  const isVideo = d.type === 'reel' || d.type === 'video'
  const autoCover = isVideo && !!vid && d.images.length === 0
  const autoOk = autoCover && thumbFail !== vid
  const filled = [d.copy.trim() && 'Copy', d.production_date && 'Producción', d.delivery_date && 'Entrega', (d.design_url || d.video_url) && 'Links',
    d.notes.trim() && 'Observaciones', d.is_extra && 'Extra', d.is_paid && 'Pauta'].filter(Boolean) as string[]

  const titleEl = (<>
          <input spellCheck lang="es" autoCapitalize="sentences" autoFocus={!existing} className="w-full bg-transparent text-lg font-semibold outline-none placeholder:text-faint" placeholder="Título o tema"
            value={d.title} onChange={(e) => up('title', e.target.value)} />
  </>)
  const clientChips = (<>
            {clients.map((c) => (
              <button type="button" key={c.id} className={clsx('chip', d.space_id === c.id && 'chip-on')} onClick={() => up('space_id', c.id)}>
                <Dot color={c.color} size={7} />{c.name}
              </button>
            ))}
  </>)
  const typeChips = (<>
            {(Object.keys(PIECE_TYPE) as PieceType[]).map((t) => (
              <button type="button" key={t} className={clsx('chip', d.type === t && 'chip-on')} onClick={() => up('type', t)}>
                <TypeIcon type={t} size={13} />{PIECE_TYPE[t].label}
              </button>
            ))}
  </>)
  const publishFields = (<>
            <Field label="Publicación"><input type="date" className="input" value={d.publish_date ?? ''} onChange={(e) => up('publish_date', e.target.value || null)} /></Field>
            <Field label="Hora"><input type="time" className="input" disabled={!d.publish_date} value={hm(d.publish_time)} onChange={(e) => up('publish_time', e.target.value || null)} /></Field>
  </>)
  const prodFields = (<>
            <Field label="Producción"><input type="date" className="input" value={d.production_date ?? ''} onChange={(e) => up('production_date', e.target.value || null)} /></Field>
            <Field label="Entrega / aprobación"><input type="date" className="input" value={d.delivery_date ?? ''} onChange={(e) => up('delivery_date', e.target.value || null)} /></Field>
  </>)
  const conceptField = (<>
          <Field label="Idea / concepto (lo ve el cliente)">
            <textarea spellCheck lang="es" autoCapitalize="sentences" rows={2} className="input" value={d.concept} onChange={(e) => up('concept', e.target.value)} placeholder="De qué trata, qué se va a mostrar…" />
          </Field>
  </>)
  const copyField = (<>
          <Field label="Copy / caption">
            <textarea spellCheck lang="es" autoCapitalize="sentences" rows={4} className="input" value={d.copy} onChange={(e) => up('copy', e.target.value)} />
          </Field>
  </>)
  const imagesField = (<>
          <div>
            <span className="label">{isVideo ? 'Portada' : 'Diseños e imágenes'}</span>
            {isVideo && <p className={clsx('-mt-1 mb-2 text-xs', autoCover && !autoOk ? 'text-warn' : 'text-muted')}>
              {d.images.length > 0 ? 'La primera imagen es la portada que se ve en el feed.'
                : autoOk ? 'Ya tiene portada: sale sola del video de Drive, no tenés que hacer nada. Si querés otro momento del video, tocá "Elegir otro cuadro" y buscá el video en tu compu o celu (no se sube, solo se guarda la imagen).'
                : autoCover ? 'No se pudo traer la portada de Drive. Compartí el video como "Cualquier persona con el enlace", o subí una imagen.'
                : 'Si ponés el link del video de Drive, la portada sale sola. También podés subir una imagen o sacar un cuadro de un video de tu compu o celu (el video no se sube, solo la imagen).'}
            </p>}
            <div className="flex flex-wrap gap-2">
              {autoOk && (
                <div className="relative h-20 w-20 max-sm:h-24 max-sm:w-24 overflow-hidden rounded-xl border border-line bg-surface-2">
                  <img src={driveThumb(vid, 400)} alt="Portada automática de Drive" className="h-full w-full object-cover" onError={() => setThumbFail(vid)} />
                  <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-center text-[10px] font-medium text-white">De Drive</span>
                </div>
              )}
              {d.images.map((p, i) => (
                <div key={p} className="group relative h-20 w-20 max-sm:h-24 max-sm:w-24 overflow-hidden rounded-xl border border-line bg-surface-2">
                  <button type="button" onClick={() => setView(i)} aria-label={`Ver imagen ${i + 1} en grande`} title="Ver en grande" className="block h-full w-full cursor-zoom-in">
                    <img src={coverUrl(p)} alt="" className="h-full w-full object-cover" />
                  </button>
                  <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">{i + 1}</span>
                  <button type="button" title="Descargar" aria-label={`Descargar imagen ${i + 1}`} onClick={() => saveImages([coverUrl(p)], d.title || 'diseno')}
                    className="absolute bottom-0.5 right-0.5 grid h-6 w-6 max-sm:h-8 max-sm:w-8 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/20 transition-colors hover:bg-black/90"><Download size={12} /></button>
                  <button type="button" title="Quitar imagen" aria-label="Quitar imagen" onClick={() => { up('images', d.images.filter((x) => x !== p)); if (!existing?.images.includes(p)) { uploaded.current = uploaded.current.filter((x) => x !== p); removeCover(p) } }}
                    className="absolute right-0.5 top-0.5 grid h-6 w-6 max-sm:h-8 max-sm:w-8 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/20 transition-colors hover:bg-black/90"><X size={12} /></button>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className="grid h-20 w-20 max-sm:h-24 max-sm:w-24 place-items-center rounded-xl border border-dashed border-line-strong text-muted transition-colors hover:border-[var(--accent)] hover:text-ink">
                {uploading ? <span className="text-xs">Subiendo…</span> : <ImagePlus size={20} />}
              </button>
              {isVideo && <FramePicker disabled={uploading} label={autoOk ? 'Elegir otro cuadro' : undefined} onPick={(f) => onFiles([f], true)} />}
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = '' }} />
            </div>
            {view !== null && d.images.length > 0 && <ImageViewer srcs={d.images.map(coverUrl)} index={view} onIndex={setView} onClose={() => setView(null)}
              onDownload={(k) => saveImages([coverUrl(d.images[k])], d.title || 'diseno')} />}
            {d.images.length > 1 && <button type="button" className="mt-2 inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-accent-2 hover:underline" onClick={() => saveImages(d.images.map(coverUrl), d.title || 'diseno')}><Download size={13} />Descargar todas ({d.images.length})</button>}
          </div>
  </>)
  const linksFields = (<>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link al diseño (Canva, Drive, Figma…)"><input className="input" value={d.design_url} onChange={(e) => up('design_url', e.target.value)} placeholder="https://" /></Field>
            <Field label="Video en Google Drive"><input className="input" value={d.video_url} onChange={(e) => up('video_url', e.target.value)} placeholder="Link para compartir" /></Field>
          </div>
          {d.video_url && !vid && <p className="-mt-2 text-xs text-danger">Ese link no parece de Google Drive.</p>}
          {vid && <>
            <iframe src={`https://drive.google.com/file/d/${vid}/preview`} className="aspect-video w-full rounded-xl border border-line" allow="autoplay" title="Video" />
            <div className="-mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted">¿No se ve? En Drive compartilo como "Cualquier persona con el enlace".</p>
              <a className="btn btn-sm" href={driveView(vid)} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Abrir en Drive</a>
            </div>
          </>}
  </>)
  const notesField = (<>
          <Field label="Observaciones (solo vos)"><textarea spellCheck lang="es" autoCapitalize="sentences" rows={2} className="input" value={d.notes} onChange={(e) => up('notes', e.target.value)} /></Field>
  </>)
  const commentsBlock = (<>
          {existing && (
            <div className="rounded-2xl border border-line p-3">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><MessageSquare size={15} />Comentarios del cliente</div>
              {comments.length === 0 && <p className="text-xs text-muted">Todavía no hay comentarios. Compartí el enlace del cliente desde su plan.</p>}
              <div className="space-y-2">
                {comments.map((c) => (
                  <div key={c.id} className={clsx('rounded-xl px-3 py-2 text-sm', c.author === 'yo' ? 'ml-6 bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]' : 'mr-6 bg-surface-2', c.resolved && 'opacity-50')}>
                    <div className="mb-0.5 flex items-center gap-2 text-[11px] text-muted">
                      <b className="text-ink">{c.author === 'yo' ? 'Vos' : c.author_name || 'Cliente'}</b>
                      {c.kind === 'aprobado' && <Badge color="#34d399">Aprobó</Badge>}
                      {c.kind === 'cambios' && <Badge color="#f87171">Pidió cambios</Badge>}
                      <span>{new Date(c.created_at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      {c.author === 'cliente' && (
                        <button type="button" className="link-sm ml-auto inline-flex items-center gap-1 hover:text-ink" onClick={() => resolveComment(c)}>
                          <CheckCircle2 size={12} />{c.resolved ? 'Reabrir' : 'Resuelto'}
                        </button>
                      )}
                    </div>
                    {c.body && <p className="whitespace-pre-wrap">{c.body}</p>}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input spellCheck lang="es" autoCapitalize="sentences" className="input h-9" placeholder="Responder al cliente…" value={reply} onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && reply.trim()) { e.preventDefault(); addComment(existing, reply.trim()); setReply('') } }} />
                <button type="button" className="btn btn-icon" disabled={!reply.trim()} onClick={() => { addComment(existing, reply.trim()); setReply('') }} aria-label="Enviar"><Send size={15} /></button>
              </div>
            </div>
          )}
  </>)
  const statusField = (<>
          <Field label="Estado">
            <select className="input" value={d.status} onChange={(e) => up('status', e.target.value as PieceStatus)}>
              {PIECE_STATUS_ORDER.map((k) => <option key={k} value={k}>{PIECE_STATUS[k].label}</option>)}
            </select>
          </Field>
  </>)
  const approvalField = (<>
          <Field label="Aprobación del cliente">
            <select className="input" value={d.approval} onChange={(e) => up('approval', e.target.value as Approval)}>
              {Object.entries(APPROVAL).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Field>
  </>)
  const publishedBlock = (<>
          {d.status === 'publicado' ? (
            <div className="rounded-xl border border-ok/30 bg-ok/10 p-3 text-sm">
              <div className="flex items-center gap-1.5 font-medium text-ok"><CheckCircle2 size={15} />Publicada</div>
              {d.published_at && <p className="mt-0.5 text-xs text-muted">{fmt(localDay(d.published_at))} · {new Date(d.published_at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</p>}
              <input className="input mt-2 h-9" placeholder="¿Dónde? (Instagram, link…)" value={d.published_where} onChange={(e) => up('published_where', e.target.value)} />
            </div>
          ) : (
            <button type="button" className="btn w-full" onClick={() => setD((x) => ({ ...x, status: 'publicado', published_at: new Date().toISOString(), published_where: x.published_where || x.channels[0] || '' }))}>
              <CheckCircle2 size={15} />Marcar como publicada
            </button>
          )}
  </>)
  const channelsField = (<>
          <div>
            <span className="label">Redes</span>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <button type="button" key={c} className={clsx('chip', d.channels.includes(c) && 'chip-on')}
                  onClick={() => up('channels', d.channels.includes(c) ? d.channels.filter((x) => x !== c) : [...d.channels, c])}>{c}</button>
              ))}
            </div>
          </div>
  </>)
  const pillarField = (<>
          <Field label="Pilar">
            <input className="input" list="pillars" value={d.pillar} onChange={(e) => up('pillar', e.target.value)} />
            <datalist id="pillars">{PILLARS.map((p) => <option key={p} value={p} />)}</datalist>
          </Field>
  </>)
  const checksBlock = (<>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={d.share_with_client} onChange={(e) => up('share_with_client', e.target.checked)} />Mostrar al cliente</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={d.is_extra} onChange={(e) => up('is_extra', e.target.checked)} />Extra (fuera del acuerdo)</label>
            {d.is_extra && (
              <div className="ml-6 space-y-2 rounded-xl border border-warn/30 bg-warn/[.07] p-2.5 fade-in">
                <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--ok)]" checked={d.extra_billed} onChange={(e) => up('extra_billed', e.target.checked)} />Ya lo cobré</label>
                <input type="number" min={0} inputMode="numeric" className="input h-9 text-[13px]" placeholder="Monto a cobrar (opcional)"
                  value={d.extra_amount ?? ''} onChange={(e) => up('extra_amount', e.target.value === '' ? null : Math.max(0, Number(e.target.value)))} />
              </div>
            )}
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={d.is_paid} onChange={(e) => up('is_paid', e.target.checked)} />Lleva pauta</label>
          </div>
  </>)
  const remindersBlock = (<>
          {d.publish_date && d.status !== 'publicado' && (
            <ReminderRules value={d.reminder_rules} defaults={profile?.piece_rules ?? []} onChange={(v) => up('reminder_rules', v)} />
          )}
  </>)
  const openDesign = (<>
          {d.design_url && <a className="btn btn-sm w-full" href={d.design_url} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Abrir diseño</a>}
  </>)

  return (
    <Modal
      wide onClose={requestClose}
      title={existing ? 'Editar pieza' : 'Nueva pieza de contenido'}
      footer={<>
        {existing && <ConfirmButton className="btn-ghost mr-auto text-danger" onConfirm={() => { saved.current = true; deletePiece(existing); closeModal() }}><Trash2 size={15} />Eliminar</ConfirmButton>}
        <button className="btn btn-ghost" onClick={requestClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={() => submit()} disabled={saving || uploading}>{saving ? 'Guardando…' : 'Guardar'}</button>
      </>}
    >
      <form onSubmit={submit} className={clsx(phone ? 'space-y-4' : 'grid gap-5 md:grid-cols-[1fr_260px]')}>
        {phone ? (
          // celular: primero lo de siempre; lo ocasional queda en "Más detalles"
          <>
            {titleEl}
            <HScroll className="-mx-1 gap-1.5 px-1">{clientChips}</HScroll>
            <HScroll className="-mx-1 gap-1.5 px-1">{typeChips}</HScroll>
            <div className="grid grid-cols-2 gap-3">{publishFields}</div>
            <div className="grid grid-cols-2 gap-3">{statusField}{approvalField}</div>
            {conceptField}
            {imagesField}
            {commentsBlock}
            <div className="rounded-2xl border border-line">
              <button type="button" aria-expanded={more} className="flex min-h-12 w-full items-center gap-2 px-3 text-left"
                onClick={(e) => { const el = e.currentTarget; setMore(!more); if (!more) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }}>
                <span className="flex-1">
                  <span className="block text-[14px] font-medium">Más detalles</span>
                  <span className="block text-xs text-muted">{filled.length ? filled.join(' · ') : 'Copy, fechas de producción y entrega, links, redes, extra'}</span>
                </span>
                <ChevronDown size={18} className={clsx('shrink-0 text-muted transition-transform', more && 'rotate-180')} />
              </button>
              {more && (
                <div className="space-y-4 border-t border-line p-3 fade-in">
                  <div className="grid grid-cols-2 gap-3">{prodFields}</div>
                  {copyField}
                  {linksFields}
                  {notesField}
                  {publishedBlock}
                  {channelsField}
                  {pillarField}
                  {checksBlock}
                  {remindersBlock}
                  {openDesign}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-4">
              {titleEl}
              <div className="flex flex-wrap gap-1.5">{clientChips}</div>
              <div className="flex flex-wrap gap-1.5">{typeChips}</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{publishFields}{prodFields}</div>
              {conceptField}
              {copyField}
              {imagesField}
              {linksFields}
              {notesField}
              {commentsBlock}
            </div>
            <aside className="space-y-4">
              {statusField}
              {approvalField}
              {publishedBlock}
              {channelsField}
              {pillarField}
              {checksBlock}
              {remindersBlock}
              {openDesign}
            </aside>
          </>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
