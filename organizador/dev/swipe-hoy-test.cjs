// Panel → "Hoy": deslizar una tarea → la completa y ← la pasa a mañana (con hora, sin hora y atrasada)
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`swipe${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  const keys = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces[0].id
    const k = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
    await s.saveTask({ title: 'Con hora', space_id: sp, due_date: k(0), due_time: '23:30' })
    await s.saveTask({ title: 'Sin hora', space_id: sp, due_date: k(0) })
    await s.saveTask({ title: 'Atrasada', space_id: sp, due_date: k(-2) })
    return { hoy: k(0), man: k(1) } })
  await p.waitForTimeout(1200)
  const cdp = await ctx.newCDPSession(p)
  const swipe = async (title, dir) => {
    const el = p.getByText(title, { exact: true }).first(); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400)
    const bx = await el.boundingBox(); const y = bx.y + bx.height / 2, x0 = dir > 0 ? 90 : 320, x1 = dir > 0 ? 340 : 60
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] })
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 12, y: y + i * 0.3 }] }); await p.waitForTimeout(16) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1300)
  }
  const st = (title) => p.evaluate(async (t) => { const s = await import('/src/lib/store.ts'); const x = s.useStore.getState().tasks.find((y) => y.title === t); return { st: x.status, d: x.due_date } }, title)
  await swipe('Con hora', 1); ok((await st('Con hora')).st === 'done', 'con hora: deslizar → la completa')
  await swipe('Sin hora', -1); ok((await st('Sin hora')).d === keys.man, 'sin hora: deslizar ← la pasa a mañana')
  await swipe('Atrasada', 1); ok((await st('Atrasada')).st === 'done', 'atrasada: deslizar → la completa')
  ok(!(await p.getByRole('dialog').isVisible().catch(() => false)), 'deslizar no abre la tarea')
  ok(!(await p.getByRole('button', { name: 'Cerrar menú' }).isVisible().catch(() => false)), 'deslizar no abre el menú')
  // tocar sigue abriendo
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces[0].id; const d = new Date(); await s.saveTask({ title: 'Para abrir', space_id: sp, due_date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }) })
  await p.waitForTimeout(900); await p.getByText('Para abrir', { exact: true }).first().tap(); await p.waitForTimeout(800)
  ok(await p.getByRole('dialog').isVisible().catch(() => false), 'tocar la tarea la abre')
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
