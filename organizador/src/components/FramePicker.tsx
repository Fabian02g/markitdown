import { useEffect, useRef, useState } from 'react'
import { Film } from 'lucide-react'

/** Elegir un cuadro de un video del celular/compu y usarlo como portada.
 *  El video no se sube: solo la imagen del cuadro elegido. */
export function FramePicker({ onPick, disabled, label = 'Cuadro del video' }: { onPick: (f: File) => void; disabled?: boolean; label?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [dur, setDur] = useState(0)
  const [t, setT] = useState(0)
  const [busy, setBusy] = useState(false)
  const vRef = useRef<HTMLVideoElement>(null)
  const fRef = useRef<HTMLInputElement>(null)
  useEffect(() => () => { if (src) URL.revokeObjectURL(src) }, [src])

  const seek = (x: number) => { setT(x); if (vRef.current) vRef.current.currentTime = x }
  const take = () => {
    const v = vRef.current
    if (!v || !v.videoWidth) return
    setBusy(true)
    const s = Math.min(1, 1350 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    c.toBlob((b) => {
      setBusy(false)
      if (!b) return
      onPick(new File([b], 'portada.jpg', { type: 'image/jpeg' }))
      setSrc(null)
    }, 'image/jpeg', 0.88)
  }
  const fmtT = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`

  return (
    <>
      <button type="button" onClick={() => fRef.current?.click()} disabled={disabled}
        className="flex h-20 w-20 max-sm:h-24 max-sm:w-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong px-1 text-center text-[11px] leading-tight text-muted transition-colors hover:border-[var(--accent)] hover:text-ink">
        <Film size={18} />{label}
      </button>
      <input ref={fRef} type="file" accept="video/*" hidden aria-label="Elegir video"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setDur(0); setT(0); setSrc(URL.createObjectURL(f)) } }} />
      {src && (
        <div className="basis-full space-y-2 rounded-xl border border-line bg-surface-2 p-2 fade-in" role="group" aria-label="Elegir cuadro del video">
          <p className="px-1 text-xs text-muted">Mové la barra hasta el momento que querés de portada. El video no se sube: solo se guarda esta imagen.</p>
          {/* #t: hace que Safari muestre el cuadro aunque no se reproduzca */}
          <video ref={vRef} src={src + '#t=0.001'} muted playsInline preload="auto" className="mx-auto max-h-[45dvh] w-auto rounded-lg bg-black"
            onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)} />
          <div className="flex items-center gap-2 px-1">
            <input type="range" min={0} max={dur || 0} step={0.05} value={t} disabled={!dur} aria-label="Momento del video"
              onChange={(e) => seek(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--accent)]" />
            <span className="w-16 shrink-0 text-right text-xs tabular-nums text-muted">{fmtT(t)} / {fmtT(dur)}</span>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-sm" onClick={() => setSrc(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!dur || busy} onClick={take}>Usar como portada</button>
          </div>
        </div>
      )}
    </>
  )
}
