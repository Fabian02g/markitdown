// Crea una cuenta demo con un mes cargado para revisar la interfaz. Uso: node dev/seed-demo.mjs <correo> <clave> <carpeta_portadas>
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'; import path from 'node:path'
const [email, password, coversDir] = process.argv.slice(2)
const env = Object.fromEntries(fs.readFileSync(new URL('../.env.production', import.meta.url), 'utf8').trim().split('\n').filter((l) => l.includes('=')).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
const pad = (n) => String(n).padStart(2, '0')
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data }

must(await sb.auth.signUp({ email, password, options: { data: { display_name: 'Aracely' } } }), 'signup')
const uid = must(await sb.auth.getUser(), 'user').user.id
const spaces = must(await sb.from('spaces').select('*').order('sort'), 'spaces')
const S = Object.fromEntries(spaces.map((s) => [s.name, s.id]))
const proj = must(await sb.from('spaces').insert([
  { name: 'Web Psico Marti', kind: 'proyecto', color: '#0ea5e9', sort: 10 },
  { name: 'Curso de Reels', kind: 'proyecto', color: '#f59e0b', sort: 11 },
]).select(), 'proyectos')
S['Web Psico Marti'] = proj[0].id; S['Curso de Reels'] = proj[1].id
must(await sb.from('profiles').update({ weekly_goal_text: 'Cerrar las PDP de enero de los 3 clientes', weekly_goal_target: 12 }).eq('id', uid), 'perfil')

const st = (title, done = false) => ({ id: crypto.randomUUID(), title, done })
const T = (title, space, d, o = {}) => ({ title, space_id: S[space], due_date: d === null ? null : day(d), priority: 'medium', status: 'todo', estimate_min: 60, ...o })
const now = new Date().toISOString()
const tasks = [
  // atrasadas
  T('Informe mensual de redes noviembre', 'Garabato', -2, { priority: 'high', category: 'Informes', estimate_min: 120 }),
  T('Responder propuesta de One Box', 'One Box Courier', -1, { priority: 'urgent', estimate_min: 30 }),
  T('Pagar monotributo', 'Personal', -1, { priority: 'high', estimate_min: 15 }),
  // hoy
  T('Reunión de equipo semanal', 'Garabato', 0, { due_time: '09:30', is_meeting: true, estimate_min: 45 }),
  T('Editar reel limpieza dental', 'Maga Odonto', 0, { due_time: '11:00', priority: 'high', is_top: true, estimate_min: 90, category: 'Edición de video', status: 'doing',
    subtasks: [st('Cortar tomas', true), st('Subtítulos', true), st('Música y color'), st('Exportar vertical')] }),
  T('Enviar PDP de enero a Psico Marti', 'Psico Marti', 0, { due_time: '16:00', priority: 'urgent', is_top: true, estimate_min: 60 }),
  T('Llamada con Maga por campaña de verano', 'Maga Odonto', 0, { due_time: '17:30', is_meeting: true, estimate_min: 30 }),
  T('Revisar métricas de noviembre', 'Garabato', 0, { status: 'done', completed_at: now, estimate_min: 40 }),
  T('Mandar factura a Psico Marti', 'Psico Marti', 0, { status: 'done', completed_at: now, estimate_min: 10 }),
  T('Comprar regalo para Romi', 'Personal', 0, { priority: 'low', estimate_min: 30, is_top: true }),
  // esta semana
  T('Diseñar flyer envíos gratis', 'One Box Courier', 1, { due_time: '10:00', priority: 'high', estimate_min: 120, category: 'Diseño gráfico' }),
  T('Grabar contenido en el consultorio', 'Maga Odonto', 1, { due_time: '15:00', is_meeting: true, estimate_min: 120 }),
  T('Planificar grilla de diciembre Garabato', 'Garabato', 1, { estimate_min: 90 }),
  T('Turno dentista', 'Personal', 2, { due_time: '18:00', priority: 'low', estimate_min: 60 }),
  T('Copy para carrusel de ansiedad', 'Psico Marti', 2, { estimate_min: 45, category: 'Redacción', status: 'doing' }),
  T('Reunión de cierre de mes', 'Garabato', 3, { due_time: '11:00', is_meeting: true, estimate_min: 60 }),
  T('Programar publicaciones de la semana', 'One Box Courier', 3, { estimate_min: 45 }),
  T('Esperando fotos del equipo de Maga', 'Maga Odonto', 3, { status: 'waiting', estimate_min: 15 }),
  T('Wireframe de la home', 'Web Psico Marti', 4, { priority: 'high', estimate_min: 180, subtasks: [st('Secciones'), st('Textos'), st('Versión celular')] }),
  T('Clase 1: guion y estructura', 'Curso de Reels', 5, { estimate_min: 120 }),
  T('Cumple de Romi', 'Personal', 5, { due_time: '20:00', is_meeting: true, priority: 'low', estimate_min: 180 }),
  // resto del mes
  T('Reporte de anuncios One Box', 'One Box Courier', 7, { estimate_min: 60, category: 'Informes' }),
  T('Sesión de fotos producto', 'One Box Courier', 8, { due_time: '09:00', is_meeting: true, estimate_min: 150 }),
  T('Propuesta CM para enero (Maga)', 'Maga Odonto', 9, { priority: 'high', estimate_min: 90 }),
  T('Textos de la web', 'Web Psico Marti', 10, { estimate_min: 120, category: 'Redacción' }),
  T('Reunión Garabato: planificación 2027', 'Garabato', 11, { due_time: '10:00', is_meeting: true, estimate_min: 90 }),
  T('Clase 2: edición en CapCut', 'Curso de Reels', 12, { estimate_min: 120 }),
  T('Navidad: contenido especial clientes', 'Garabato', 14, { priority: 'high', estimate_min: 120 }),
  T('Vacuna del perro', 'Personal', 15, { due_time: '17:00', priority: 'low', estimate_min: 45 }),
  T('Cierre de facturación diciembre', 'Personal', 21, { priority: 'high', estimate_min: 60 }),
  T('Balance anual de redes', 'Garabato', 24, { estimate_min: 180 }),
  // sin fecha
  T('Actualizar portfolio', 'Personal', null, { priority: 'low', estimate_min: 120 }),
  T('Armar banco de audios en tendencia', 'Garabato', null, { estimate_min: 60 }),
  T('Ideas de colaboración con otra marca', 'One Box Courier', null, { priority: 'low', estimate_min: 30 }),
]
must(await sb.from('tasks').insert(tasks, { defaultToNull: false }), 'tareas')

const covers = fs.readdirSync(coversDir).filter((f) => f.endsWith('.jpg')).sort()
let ci = 0
const up = async () => {
  const p = `${uid}/${crypto.randomUUID()}.jpg`
  must(await sb.storage.from('covers').upload(p, fs.readFileSync(path.join(coversDir, covers[ci++ % covers.length])), { contentType: 'image/jpeg' }), 'portada')
  return p
}
const P = async (title, space, type, d, o = {}, imgs = 1) => ({ title, space_id: S[space], type, publish_date: day(d), status: 'idea', approval: 'sin_enviar', share_with_client: true, channels: ['Instagram'],
  images: imgs ? await Promise.all(Array.from({ length: imgs }, up)) : [], ...o })
const pieces = [
  // One Box: 4 videos + 4 estáticos
  await P('Reel: así llega tu paquete', 'One Box Courier', 'reel', -3, { status: 'publicado', approval: 'aprobado', published_at: now, publish_time: '18:00' }),
  await P('Envíos gratis en diciembre', 'One Box Courier', 'post', 2, { status: 'aprobado', approval: 'aprobado', publish_time: '12:00', copy: 'Todo diciembre, envíos gratis en compras desde Gs. 200.000 📦' }),
  await P('Carrusel: cómo rastrear tu envío', 'One Box Courier', 'carrusel', 4, { status: 'esperando', approval: 'pendiente' }, 3),
  await P('Reel: un día en el depósito', 'One Box Courier', 'reel', 7, { status: 'edicion' }),
  await P('Historia: horarios de fin de año', 'One Box Courier', 'historia', 9, { status: 'diseno' }),
  await P('Video testimonio cliente', 'One Box Courier', 'video', 13, { status: 'idea' }, 0),
  await P('Gráfica Navidad', 'One Box Courier', 'post', 23, { status: 'idea' }, 0),
  await P('Reel balance del año', 'One Box Courier', 'reel', 29, { status: 'idea' }, 0),
  await P('Sorteo aniversario', 'One Box Courier', 'post', 18, { status: 'redaccion', is_extra: true, extra_amount: 150000 }),
  // Psico Marti: 1 video + 5 estáticos
  await P('Mitos de la ansiedad', 'Psico Marti', 'carrusel', 0, { status: 'programado', approval: 'aprobado', publish_time: '19:00', concept: '5 mitos comunes y qué dice la evidencia.' }, 4),
  await P('Reel respiración 4-7-8', 'Psico Marti', 'reel', 3, { status: 'ajustes', approval: 'cambios' }),
  await P('Frase de la semana', 'Psico Marti', 'post', 6, { status: 'aprobado', approval: 'aprobado' }),
  await P('Carrusel: señales de burnout', 'Psico Marti', 'carrusel', 10, { status: 'revision', approval: 'pendiente' }, 3),
  await P('Fiestas y salud mental', 'Psico Marti', 'post', 20, { status: 'idea' }, 0),
  await P('Agenda de enero abierta', 'Psico Marti', 'post', 27, { status: 'idea' }, 0),
  // Maga Odonto: 3 videos + 3 estáticos
  await P('Tips de cepillado', 'Maga Odonto', 'post', 1, { status: 'aprobado', approval: 'aprobado', publish_time: '12:00' }),
  await P('Reel limpieza dental', 'Maga Odonto', 'reel', 2, { status: 'edicion' }),
  await P('Antes y después: blanqueamiento', 'Maga Odonto', 'carrusel', 5, { status: 'esperando', approval: 'pendiente' }, 2),
  await P('Reel: conocé el consultorio', 'Maga Odonto', 'reel', 11, { status: 'idea' }, 0),
  await P('Promo ortodoncia', 'Maga Odonto', 'post', 16, { status: 'diseno' }),
  await P('Video: preguntas frecuentes', 'Maga Odonto', 'video', 22, { status: 'idea' }, 0),
  // Garabato
  await P('Recap del año Garabato', 'Garabato', 'reel', 28, { status: 'idea' }, 0),
]
const ins = must(await sb.from('pieces').insert(pieces, { defaultToNull: false }).select('id,title'), 'piezas')
const id = (t) => ins.find((x) => x.title === t).id
must(await sb.from('piece_comments').insert([
  { piece_id: id('Reel respiración 4-7-8'), user_id: uid, author: 'cliente', author_name: 'Marti', kind: 'cambios', body: '¿Podemos hacerlo más lento y con música más suave?' },
  { piece_id: id('Reel respiración 4-7-8'), user_id: uid, author: 'yo', author_name: 'Aracely', kind: 'comentario', body: 'Dale, te paso una versión nueva mañana.' },
  { piece_id: id('Mitos de la ansiedad'), user_id: uid, author: 'cliente', author_name: 'Marti', kind: 'aprobado', body: '¡Me encanta! Aprobado.' },
  { piece_id: id('Envíos gratis en diciembre'), user_id: uid, author: 'cliente', author_name: 'One Box', kind: 'aprobado', body: 'Perfecto 👌' },
]), 'comentarios')
const month = day(0).slice(0, 7)
must(await sb.from('plans').insert([
  { space_id: S['One Box Courier'], month, stage: 3, brief: 'Foco en envíos gratis y fin de año.' },
  { space_id: S['Psico Marti'], month, stage: 2, brief: 'Salud mental en las fiestas.' },
  { space_id: S['Maga Odonto'], month, stage: 2, brief: 'Campaña de verano: blanqueamiento y ortodoncia.' },
]), 'planes')
must(await sb.from('notes').insert([
  { title: 'Ideas de reels para enero', body: 'Trends de audio para probar en los 3 clientes.', category: 'Idea', pinned: true, checklist: [{ id: crypto.randomUUID(), text: 'POV del consultorio', done: false }, { id: crypto.randomUUID(), text: 'Detrás de escena del depósito', done: true }, { id: crypto.randomUUID(), text: 'Mitos vs realidad', done: false }] },
  { title: 'Paleta One Box', body: 'Turquesa #14b8a6, azul #3b82f6, tipografía Poppins.', category: 'Referencia', space_id: S['One Box Courier'] },
  { title: 'Feedback de Marti', body: 'Prefiere tonos suaves, nada de rojo. Música instrumental.', category: 'Cliente', space_id: S['Psico Marti'], pinned: true },
  { title: 'Lista de compras', body: '', category: 'Personal', space_id: S['Personal'], checklist: [{ id: crypto.randomUUID(), text: 'Trípode nuevo', done: false }, { id: crypto.randomUUID(), text: 'Aro de luz', done: false }] },
  { title: 'Hashtags odontología', body: '#sonrisa #odontologia #asuncion #blanqueamiento', category: 'Referencia', space_id: S['Maga Odonto'] },
  { title: 'Precios 2027', body: 'Revisar tarifa de CM y de piezas extra.', category: 'Idea' },
], { defaultToNull: false }), 'notas')
console.log('ok', tasks.length, 'tareas,', pieces.length, 'publicaciones')
