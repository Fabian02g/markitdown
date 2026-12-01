// Calendario de Mi Panel en el iPhone (o Google): enlace privado de solo lectura
import { useState } from 'react'
import { CalendarPlus, Copy, RefreshCw } from 'lucide-react'
import { toast, useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { ConfirmButton } from './ui'

const BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendar?t=`

export function CalendarLink() {
  const token = useStore((s) => s.profile?.calendar_token)
  const [busy, setBusy] = useState(false)
  if (!token) return null
  const https = BASE + token
  const webcal = https.replace(/^https?:/, 'webcal:')

  const copy = async () => {
    try { await navigator.clipboard.writeText(https); toast('Enlace copiado', { tone: 'ok' }) } catch { toast('No se pudo copiar') }
  }
  const rotate = async () => {
    setBusy(true)
    const { data, error } = await supabase.rpc('rotate_calendar_token')
    setBusy(false)
    if (error || !data) return toast('No se pudo generar el enlace nuevo', { tone: 'error' })
    useStore.setState((s) => ({ profile: s.profile ? { ...s.profile, calendar_token: data as string } : s.profile }))
    toast('Enlace nuevo listo. Volvé a agregarlo en tu calendario.', { tone: 'ok' })
  }

  return (
    <div className="space-y-3">
      <a href={webcal} className="btn btn-primary w-full sm:w-auto"><CalendarPlus size={16} />Agregar al calendario del iPhone</a>
      <ol className="list-decimal space-y-1 pl-5 text-[13px] text-muted">
        <li>Tocá el botón y elegí <b className="text-ink">Suscribirse</b>.</li>
        <li>Aparece un calendario aparte, <b className="text-ink">"Mi Panel"</b>, con tus tareas con fecha, reuniones y publicaciones. Tu calendario de siempre no se toca.</li>
        <li>Se actualiza solo. Lo que completás aparece con ✓. Para editar, tocá el evento y abrí el enlace a Mi Panel.</li>
      </ol>
      <p className="text-xs text-muted">Para ocultarlo: app Calendario → <b>Calendarios</b> → destildá "Mi Panel". Para que se actualice más seguido: Ajustes → Calendario → Cuentas → Obtener datos.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={copy}><Copy size={14} />Copiar enlace (Google u otros)</button>
        <ConfirmButton className="btn-sm btn-ghost text-muted" onConfirm={rotate}><RefreshCw size={14} className={busy ? 'animate-spin' : ''} />Generar enlace nuevo</ConfirmButton>
      </div>
      <p className="text-xs text-faint">El enlace es privado: quien lo tenga puede ver tu agenda. Si lo compartiste por error, generá uno nuevo y el anterior deja de funcionar.</p>
    </div>
  )
}
