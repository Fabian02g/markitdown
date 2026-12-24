import { useEffect, useRef, useState } from 'react'
import { Download, Paperclip, X } from 'lucide-react'
import { deleteAttachment, openAttachment } from '../lib/store'
import { supabase } from '../lib/supabase'
import { saveImages } from '../lib/download'
import type { Attachment } from '../lib/types'
import { ImageViewer } from './ImageViewer'

const isImage = (mime: string) => mime.startsWith('image/')

/** Archivos de una tarea: las imágenes se ven en miniatura (tocar = en grande); el resto, en lista. */
export function TaskFiles({ saved, pending, onAdd, onRemovePending, title }: {
  saved: Attachment[]; pending: File[]; onAdd: (f: File[]) => void; onRemovePending: (i: number) => void; title: string
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [urls, setUrls] = useState<Record<string, string>>({}) // ruta → enlace temporal (el bucket es privado)
  const [local, setLocal] = useState<Map<File, string>>(new Map()) // vista previa de lo que todavía no se subió
  const [broken, setBroken] = useState<string[]>([]) // imágenes que este navegador no puede mostrar
  const [view, setView] = useState<number | null>(null)

  const paths = saved.filter((a) => isImage(a.mime)).map((a) => a.path).join('\n')
  useEffect(() => {
    if (!paths) return
    let alive = true
    supabase.storage.from('files').createSignedUrls(paths.split('\n'), 3600).then(({ data }) => {
      if (alive && data) setUrls(Object.fromEntries(data.filter((d) => d.path && d.signedUrl).map((d) => [d.path as string, d.signedUrl as string])))
    })
    return () => { alive = false }
  }, [paths])
  useEffect(() => {
    const m = new Map(pending.filter((f) => isImage(f.type)).map((f) => [f, URL.createObjectURL(f)]))
    setLocal(m)
    return () => m.forEach((u) => URL.revokeObjectURL(u))
  }, [pending])

  const images = [
    ...saved.flatMap((a) => (urls[a.path] && !broken.includes(urls[a.path]) ? [{ key: a.id, url: urls[a.path], name: a.name, att: a, file: null }] : [])),
    ...pending.flatMap((f) => { const url = local.get(f); return url && !broken.includes(url) ? [{ key: url, url, name: f.name, att: null, file: f }] : [] }),
  ]
  const shown = new Set<unknown>(images.map((x) => x.att ?? x.file))
  const remove = (a: Attachment) => { if (window.confirm(`¿Eliminar "${a.name}"? No se puede deshacer.`)) deleteAttachment(a) }
  const name = title.trim() || 'foto'

  return (
    <div>
      <span className="label">Archivos</span>
      {images.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {images.map((x, i) => (
            <div key={x.key} className="relative h-20 w-20 max-sm:h-24 max-sm:w-24 overflow-hidden rounded-xl border border-line bg-surface-2">
              <button type="button" onClick={() => setView(i)} aria-label={`Ver ${x.name} en grande`} title="Ver en grande" className="block h-full w-full cursor-zoom-in">
                <img src={x.url} alt="" className="h-full w-full object-cover" onError={() => setBroken((b) => [...b, x.url])} />
              </button>
              {x.att && <button type="button" title="Descargar" aria-label={`Descargar ${x.name}`} onClick={() => saveImages([x.url], name)}
                className="absolute bottom-0.5 right-0.5 grid h-6 w-6 max-sm:h-8 max-sm:w-8 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/20 transition-colors hover:bg-black/90"><Download size={12} /></button>}
              {x.file && <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-center text-[10px] font-medium text-white">Sin guardar</span>}
              <button type="button" title="Eliminar" aria-label={`Eliminar ${x.name}`} onClick={() => { if (x.att) remove(x.att); else onRemovePending(pending.indexOf(x.file as File)) }}
                className="absolute right-0.5 top-0.5 grid h-6 w-6 max-sm:h-8 max-sm:w-8 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/20 transition-colors hover:bg-black/90"><X size={12} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-1">
        {saved.filter((a) => !shown.has(a)).map((a) => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
            <Paperclip size={14} className="shrink-0 text-muted" />
            <button type="button" className="min-w-0 flex-1 truncate text-left hover:underline" onClick={() => openAttachment(a)}>{a.name}</button>
            <span className="shrink-0 text-xs text-faint">{Math.ceil(a.size / 1024)} KB</span>
            <button type="button" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint hover:bg-surface-3 hover:text-danger" onClick={() => remove(a)} aria-label="Eliminar archivo"><X size={14} /></button>
          </div>
        ))}
        {pending.map((f, i) => !shown.has(f) && (
          <div key={i} className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2 text-sm text-muted">
            <Paperclip size={14} className="shrink-0" /> <span className="min-w-0 flex-1 truncate">{f.name}</span><span className="shrink-0 text-xs">se sube al guardar</span>
            <button type="button" className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-surface-3" onClick={() => onRemovePending(i)} aria-label="Quitar"><X size={14} /></button>
          </div>
        ))}
      </div>
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { onAdd(Array.from(e.target.files ?? [])); e.target.value = '' }} />
      <button type="button" className="btn btn-sm mt-2" onClick={() => fileRef.current?.click()}><Paperclip size={14} />Adjuntar archivo</button>
      {view !== null && images.length > 0 && <ImageViewer srcs={images.map((x) => x.url)} index={view} onIndex={setView} onClose={() => setView(null)}
        onDownload={(k) => saveImages([images[k].url], name)} />}
    </div>
  )
}
