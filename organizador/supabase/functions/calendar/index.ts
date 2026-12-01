// Calendario suscribible (.ics) de Mi Panel: tareas con fecha, reuniones y publicaciones.
// GET /functions/v1/calendar?t=<calendar_token>  — solo lectura, el token es secreto por cuenta.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'

const APP = 'https://mi-panel-organizador.netlify.app'
const TYPE: Record<string, string> = { post: 'post', carrusel: 'carrusel', historia: 'historia', reel: 'reel', video: 'video', texto: 'texto', otro: 'pieza' }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
// líneas de máximo 75 bytes (RFC 5545)
function fold(line: string) {
  const enc = new TextEncoder(); const out: string[] = []; let cur = ''
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ch } else cur += ch
  }
  out.push(cur); return out.join('\r\n ')
}
const ymd = (d: string) => d.replaceAll('-', '')
const hm = (t: string) => t.slice(0, 5).replace(':', '') + '00'
function addMin(date: string, time: string, min: number) {
  const [y, m, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number)
  const x = new Date(Date.UTC(y, m - 1, d, h, mi + min))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${x.getUTCFullYear()}${p(x.getUTCMonth() + 1)}${p(x.getUTCDate())}T${p(x.getUTCHours())}${p(x.getUTCMinutes())}00`
}
function nextDay(date: string) {
  const [y, m, d] = date.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + 1))
  return x.toISOString().slice(0, 10).replaceAll('-', '')
}
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')

function event(o: { uid: string; date: string; time: string | null; minutes: number; title: string; desc: string; url: string; updated: string }) {
  const L = ['BEGIN:VEVENT', `UID:${o.uid}@mipanel`, `DTSTAMP:${stamp(o.updated)}`]
  if (o.time) { L.push(`DTSTART:${ymd(o.date)}T${hm(o.time)}`, `DTEND:${addMin(o.date, o.time, Math.max(15, o.minutes))}`) }
  else { L.push(`DTSTART;VALUE=DATE:${ymd(o.date)}`, `DTEND;VALUE=DATE:${nextDay(o.date)}`, 'TRANSP:TRANSPARENT') }
  L.push(`SUMMARY:${esc(o.title)}`, `DESCRIPTION:${esc(o.desc)}`, `URL:${o.url}`, 'END:VEVENT')
  return L.map(fold)
}

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get('t') ?? ''
  if (!/^[0-9a-f]{36}$/.test(token)) return new Response('Enlace no válido', { status: 404 })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data: prof } = await sb.from('profiles').select('id, timezone').eq('calendar_token', token).maybeSingle()
  if (!prof) return new Response('Enlace no válido', { status: 404 })

  const from = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10)
  const [sp, tk, pc] = await Promise.all([
    sb.from('spaces').select('id, name').eq('user_id', prof.id),
    sb.from('tasks').select('id, title, due_date, due_time, status, is_meeting, estimate_min, space_id, updated_at').eq('user_id', prof.id).gte('due_date', from).limit(2000),
    sb.from('pieces').select('id, title, type, publish_date, publish_time, status, space_id, updated_at').eq('user_id', prof.id).gte('publish_date', from).limit(2000),
  ])
  const name = new Map((sp.data ?? []).map((s) => [s.id, s.name]))
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mi Panel//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Mi Panel', `X-WR-TIMEZONE:${prof.timezone || 'America/Asuncion'}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M']
  for (const t of tk.data ?? []) {
    const done = t.status === 'done', where = t.space_id ? name.get(t.space_id) ?? '' : ''
    lines.push(...event({ uid: 'tarea-' + t.id, date: t.due_date, time: t.due_time, minutes: t.is_meeting ? (t.estimate_min || 60) : Math.min(t.estimate_min || 30, 120),
      title: `${done ? '✓ ' : ''}${t.title}`, desc: [where, t.is_meeting ? 'Reunión' : 'Tarea', `Abrir en Mi Panel: ${APP}/tareas?t=${t.id}`].filter(Boolean).join('\n'),
      url: `${APP}/tareas?t=${t.id}`, updated: t.updated_at }))
  }
  for (const p of pc.data ?? []) {
    const done = p.status === 'publicado'
    lines.push(...event({ uid: 'pieza-' + p.id, date: p.publish_date, time: p.publish_time, minutes: 15,
      title: `${done ? '✓ ' : ''}Publicar ${TYPE[p.type] ?? 'pieza'}: ${p.title}`, desc: [name.get(p.space_id) ?? '', `Abrir en Mi Panel: ${APP}/editorial?p=${p.id}`].filter(Boolean).join('\n'),
      url: `${APP}/editorial?p=${p.id}`, updated: p.updated_at }))
  }
  lines.push('END:VCALENDAR')
  return new Response(lines.join('\r\n') + '\r\n', { headers: {
    'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="mi-panel.ics"',
    'Cache-Control': 'private, max-age=300', 'X-Robots-Tag': 'noindex',
  } })
})
