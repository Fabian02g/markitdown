// Ficha de marca de un cliente: todo lo que hoy está en chats o en la cabeza, en un solo lugar
import { useState } from 'react'
import { Copy, ExternalLink, Palette, Plus, X } from 'lucide-react'
import { normalizeUrl, saveSpace, toast } from '../lib/store'
import type { BrandKit, Space } from '../lib/types'
import { Field, Modal } from './ui'

const copy = async (text: string, what: string) => {
  try { await navigator.clipboard.writeText(text); toast(`${what} copiado`, { tone: 'ok' }) } catch { toast('No se pudo copiar') }
}

export function BrandCard({ space }: { space: Space }) {
  const [edit, setEdit] = useState(false)
  const b = space.brand ?? {}
  const empty = !b.colors?.length && !b.fonts && !b.tone && !b.avoid && !b.hashtags && !b.contact && !b.links?.length && !b.dates?.length
  const row = (label: string, value?: string, copyable?: boolean) => value ? (
    <div className="text-[13px]">
      <div className="mb-0.5 flex items-center justify-between gap-2 text-[12px] text-muted">{label}
        {copyable && <button className="link-sm text-accent-2" onClick={() => copy(value, label)} aria-label={`Copiar ${label.toLowerCase()}`}><Copy size={13} /></button>}</div>
      <p className="whitespace-pre-wrap">{value}</p>
    </div>
  ) : null
  return (
    <section className="card card-pad">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="h2 flex items-center gap-2"><Palette size={15} className="text-accent-2" />Ficha de marca</h2>
        <button className="link-sm text-xs text-accent-2 hover:underline" onClick={() => setEdit(true)}>{empty ? 'Completar' : 'Editar'}</button>
      </div>
      {empty ? <p className="text-[13px] text-muted">Colores, tipografías, tono, palabras a evitar, hashtags, contacto y links de {space.name}, siempre a mano.</p> : (
        <div className="space-y-3">
          {!!b.colors?.length && (
            <div>
              <div className="mb-1 text-[12px] text-muted">Colores <span className="text-faint">(tocá para copiar)</span></div>
              <div className="flex flex-wrap gap-1.5">
                {b.colors.map((c) => (
                  <button key={c} onClick={() => copy(c, 'Color ' + c)} className="flex items-center gap-1.5 rounded-lg border border-line px-1.5 py-1 text-[12px] tabular-nums hover:bg-surface-2" aria-label={`Copiar color ${c}`}>
                    <span className="h-5 w-5 rounded-md border border-line" style={{ background: c }} />{c}
                  </button>
                ))}
              </div>
            </div>
          )}
          {row('Tipografías', b.fonts)}
          {row('Tono de voz', b.tone)}
          {row('Evitar', b.avoid)}
          {row('Hashtags', b.hashtags, true)}
          {row('Contacto', b.contact)}
          {!!b.links?.length && (
            <div className="flex flex-wrap gap-1.5">
              {b.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm"><ExternalLink size={13} />{l.label || 'Link'}</a>)}
            </div>
          )}
          {!!b.dates?.length && row('Fechas propias', b.dates.map((d) => `${d.md.split('-').reverse().join('/')} · ${d.label}`).join('\n'))}
        </div>
      )}
      {edit && <BrandEditor space={space} onClose={() => setEdit(false)} />}
    </section>
  )
}

function BrandEditor({ space, onClose }: { space: Space; onClose: () => void }) {
  const [b, setB] = useState<BrandKit>(() => ({ colors: [], links: [], dates: [], ...(space.brand ?? {}) }))
  const [color, setColor] = useState('#8b5cf6')
  const up = <K extends keyof BrandKit>(k: K, v: BrandKit[K]) => setB((x) => ({ ...x, [k]: v }))
  const save = async () => {
    const links = (b.links ?? []).filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: normalizeUrl(l.url) }))
    if (links.some((l) => !l.url)) return toast('Hay un link que no es válido', { tone: 'error' })
    const dates = (b.dates ?? []).filter((d) => d.label.trim() && /^\d{2}-\d{2}$/.test(d.md))
    const r = await saveSpace({ id: space.id, brand: { ...b, links: links as { label: string; url: string }[], dates } })
    if (r) { toast('Ficha de marca guardada', { tone: 'ok' }); onClose() }
  }
  const text = (k: 'fonts' | 'tone' | 'avoid' | 'hashtags' | 'contact', label: string, ph: string, rows = 2) => (
    <Field label={label}><textarea rows={rows} spellCheck lang="es" className="input" placeholder={ph} value={b[k] ?? ''} onChange={(e) => up(k, e.target.value)} /></Field>
  )
  return (
    <Modal onClose={onClose} title={`Ficha de marca · ${space.name}`} wide
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={save}>Guardar</button></>}>
      <div className="space-y-4">
        <div>
          <span className="label">Colores</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(b.colors ?? []).map((c) => (
              <span key={c} className="flex items-center gap-1 rounded-lg border border-line py-0.5 pl-1.5 pr-0.5 text-[12px] tabular-nums">
                <span className="h-5 w-5 rounded-md border border-line" style={{ background: c }} />{c}
                <button type="button" className="grid h-7 w-7 place-items-center rounded-md text-faint hover:text-danger" onClick={() => up('colors', (b.colors ?? []).filter((x) => x !== c))} aria-label={`Quitar ${c}`}><X size={13} /></button>
              </span>
            ))}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-11 cursor-pointer rounded border border-line bg-transparent" aria-label="Elegir color" />
            <input className="input h-9 w-28" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Código del color" />
            <button type="button" className="btn btn-sm" onClick={() => { const c = color.trim().toLowerCase(); if (/^#[0-9a-f]{3,8}$/.test(c) && !(b.colors ?? []).includes(c)) up('colors', [...(b.colors ?? []), c]) }}><Plus size={13} />Agregar</button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('fonts', 'Tipografías', 'Ej.: Poppins para títulos, Inter para textos')}
          {text('tone', 'Tono de voz', 'Ej.: cercano, tuteo, sin tecnicismos')}
          {text('avoid', 'Palabras o cosas a evitar', 'Ej.: nada de rojo, no prometer resultados')}
          {text('hashtags', 'Hashtags', '#odontologia #asuncion')}
        </div>
        {text('contact', 'Contacto', 'Nombre, teléfono o mail de quien aprueba', 2)}
        <div>
          <span className="label">Links (Canva, Drive, Instagram, web…)</span>
          <div className="space-y-2">
            {(b.links ?? []).map((l, i) => (
              <div key={i} className="flex gap-2">
                <input className="input w-32 shrink-0" placeholder="Nombre" value={l.label} onChange={(e) => up('links', (b.links ?? []).map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Nombre del link" />
                <input className="input" placeholder="https://" value={l.url} onChange={(e) => up('links', (b.links ?? []).map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} aria-label="Dirección del link" />
                <button type="button" className="btn btn-icon btn-ghost shrink-0" onClick={() => up('links', (b.links ?? []).filter((_, j) => j !== i))} aria-label="Quitar link"><X size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-sm" onClick={() => up('links', [...(b.links ?? []), { label: '', url: '' }])}><Plus size={13} />Agregar link</button>
          </div>
        </div>
        <div>
          <span className="label">Fechas propias del cliente (aniversario, lanzamientos…)</span>
          <p className="-mt-1 mb-2 text-xs text-muted">Aparecen en el calendario editorial todos los años.</p>
          <div className="space-y-2">
            {(b.dates ?? []).map((d, i) => (
              <div key={i} className="flex gap-2">
                <input type="date" className="input w-44 shrink-0" value={d.md ? `2026-${d.md}` : ''} onChange={(e) => up('dates', (b.dates ?? []).map((x, j) => (j === i ? { ...x, md: e.target.value.slice(5) } : x)))} aria-label="Día" />
                <input className="input" placeholder="Ej.: Aniversario" value={d.label} onChange={(e) => up('dates', (b.dates ?? []).map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Nombre de la fecha" />
                <button type="button" className="btn btn-icon btn-ghost shrink-0" onClick={() => up('dates', (b.dates ?? []).filter((_, j) => j !== i))} aria-label="Quitar fecha"><X size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-sm" onClick={() => up('dates', [...(b.dates ?? []), { md: '', label: '' }])}><Plus size={13} />Agregar fecha</button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
