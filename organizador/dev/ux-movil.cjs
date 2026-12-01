// Auditoría de experiencia en el celular: recorre pantallas y modales, mide y saca capturas.
// Uso: EMAIL=... OUT=carpeta node dev/ux-movil.cjs
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true })
const R = []; const note = (k, v) => { R.push([k, v]); console.log(k.padEnd(34), typeof v === 'string' ? v : JSON.stringify(v)) }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  const errs = []; p.on('pageerror', (e) => errs.push(e.message))
  await p.goto(BASE + '/login'); await p.getByPlaceholder('Correo').fill(process.env.EMAIL); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Ingresar' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1500)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); if (await x.first().isVisible().catch(() => false)) await x.first().click() }
  let i = 0; const shot = async (name) => p.screenshot({ path: path.join(OUT, `${String(++i).padStart(2, '0')}-${name}.png`) })
  const metrics = (scope = 'body') => p.evaluate((scope) => {
    const root = document.querySelector(scope) || document.body; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
    const inputs = [...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select')].filter(vis)
    const zoom = inputs.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length
    const taps = [...root.querySelectorAll('button, a[href], [role=button], input[type=checkbox], select')].filter(vis)
    const small = taps.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 && r.width < 44 }).length
    const tiny = taps.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 32 || r.width < 32 }).map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 18))
    const texts = [...root.querySelectorAll('span, p, div, button, label')].filter((e) => vis(e) && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
    const under12 = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).length
    return { inputs: inputs.length, zoomIOS: zoom, controles: taps.length, menos44: small, menos32: tiny.length, ej32: [...new Set(tiny)].slice(0, 6), textoMenor12: under12, overflow: document.documentElement.scrollWidth > innerWidth }
  }, scope)
  const dialogInfo = () => p.evaluate(() => {
    const d = document.querySelector('[role=dialog]'); if (!d) return null
    const r = d.getBoundingClientRect(); const btns = [...d.querySelectorAll('button')].filter((x) => /Guardar|Crear|Agregar|Ver \d/.test(x.textContent))
    const save = btns[btns.length - 1]; const sr = save?.getBoundingClientRect()
    const sc = [...d.querySelectorAll('*')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)
    return { alto: Math.round(r.height), pantalla: innerHeight, guardarVisible: !!sr && sr.bottom <= innerHeight && sr.top >= 0, scrollInterno: sc ? Math.round(sc.scrollHeight - sc.clientHeight) : 0 }
  })
  const screens = [['/', 'panel'], ['/agenda', 'agenda'], ['/semana', 'semana'], ['/tareas', 'tareas'], ['/editorial', 'contenido'], ['/hoy', 'hoy-sale'], ['/notas', 'notas'], ['/proyectos', 'proyectos'], ['/clientes', 'clientes'], ['/config', 'config']]
  for (const [r, n] of screens) {
    await p.goto(BASE + r); await p.waitForTimeout(1300); await shot(n)
    const h = await p.evaluate(() => +(document.documentElement.scrollHeight / innerHeight).toFixed(1)); note(`pantalla ${n}`, { ...(await metrics('main')), altoPantallas: h })
  }
  const step = async (name, fn) => { try { await fn() } catch (e) { note('PASO FALLÓ ' + name, e.message.split('\n')[0].slice(0, 120)); await p.keyboard.press('Escape').catch(() => {}) } }
  // espacio de cliente
  await step('cliente', async () => {
  await p.goto(BASE + '/'); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Abrir menú' }).click(); await p.waitForTimeout(500); await shot('menu')
  note('menú lateral', await metrics('aside.absolute'))
  await p.locator('aside.absolute').getByRole('link', { name: 'Psico Marti' }).click(); await p.waitForTimeout(1300); await shot('cliente-psico'); note('pantalla cliente', await metrics('main'))
  await p.evaluate(() => scrollBy(0, 700)); await p.waitForTimeout(500); await shot('cliente-psico-2')
  })
  await step('modales', async () => {
  // modales
  await p.goto(BASE + '/'); await p.waitForTimeout(900)
  await p.getByRole('button', { name: 'Captura rápida' }).click(); await p.waitForTimeout(600); await shot('captura'); note('modal captura rápida', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  await p.getByRole('dialog').getByRole('textbox').first().tap(); await p.waitForTimeout(400)
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.goto(BASE + '/tareas'); await p.waitForTimeout(900)
  await p.getByRole('button', { name: 'Tarea', exact: true }).click(); await p.waitForTimeout(700); await shot('nueva-tarea'); note('modal nueva tarea', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  // gesto atrás con modal abierto
  const urlA = p.url(); await p.goBack().catch(() => {}); await p.waitForTimeout(900)
  note('atrás con modal abierto', { modalSigue: await p.getByRole('dialog').isVisible().catch(() => false), url: p.url().replace(BASE, ''), antes: urlA.replace(BASE, '') })
  // y cerrar con la X no debe mover la página
  await p.getByRole('button', { name: 'Tarea', exact: true }).click(); await p.waitForTimeout(600)
  await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).first().click(); await p.waitForTimeout(900)
  note('cerrar con X', { url: p.url().replace(BASE, ''), modalSigue: await p.getByRole('dialog').isVisible().catch(() => false) })
  await p.goto(BASE + '/tareas'); await p.waitForTimeout(1000)
  await p.locator('[data-task-row]').first().locator('button').nth(1).click(); await p.waitForTimeout(700); await shot('editar-tarea'); note('modal editar tarea', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.goto(BASE + '/editorial'); await p.waitForTimeout(1200)
  await p.getByRole('button', { name: 'Nueva pieza' }).click(); await p.waitForTimeout(700); await shot('nueva-pieza'); note('modal nueva pieza', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  await p.getByText('Mitos de la ansiedad').first().click(); await p.waitForTimeout(800); await shot('editar-pieza'); note('modal editar pieza', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  for (const v of ['Calendario', 'Por estado', 'Por cliente']) { const t = p.getByRole('button', { name: v, exact: true }); if (await t.isVisible().catch(() => false)) { await t.click(); await p.waitForTimeout(900); await shot('contenido-' + v.toLowerCase().replace(' ', '-')) } }
  await p.goto(BASE + '/notas'); await p.waitForTimeout(900); await p.getByText('Ideas de reels para enero').click(); await p.waitForTimeout(700); await shot('nota'); note('modal nota', { ...(await dialogInfo()), ...(await metrics('[role=dialog]')) })
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  await p.goto(BASE + '/'); await p.waitForTimeout(800); await p.getByRole('button', { name: /Buscar/ }).first().click(); await p.waitForTimeout(400); await p.keyboard.type('reel'); await p.waitForTimeout(600); await shot('buscar'); note('búsqueda', await metrics('[role=dialog]'))
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.getByRole('button', { name: /Notificaciones|Avisos/ }).first().click().catch(() => {}); await p.waitForTimeout(600); await shot('campana')
  await p.goto(BASE + '/tareas'); await p.waitForTimeout(900); await p.getByRole('button', { name: 'Columnas' }).click(); await p.waitForTimeout(900); await shot('tareas-columnas')
  await p.getByRole('button', { name: 'Calendario' }).click(); await p.waitForTimeout(900); await shot('tareas-calendario')
  })
  // portal del cliente
  await step('portal', async () => {
  const tok = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().spaces.find((x) => x.name === 'Psico Marti').portal_token })
  const c = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); await c.goto(`${BASE}/c/${tok}`); await c.waitForTimeout(2500); await c.screenshot({ path: path.join(OUT, `${String(++i).padStart(2, '0')}-portal.png`) })
  note('portal cliente', await c.evaluate(() => ({ alto: +(document.documentElement.scrollHeight / innerHeight).toFixed(1), overflow: document.documentElement.scrollWidth > innerWidth })))
  await c.locator('button').filter({ hasText: /Mitos/ }).first().click().catch(() => {}); await c.waitForTimeout(800); await c.screenshot({ path: path.join(OUT, `${String(++i).padStart(2, '0')}-portal-pieza.png`) })
  })
  note('errores de página', errs.length ? errs.slice(0, 3) : 'ninguno')
  fs.writeFileSync(path.join(OUT, 'metricas.json'), JSON.stringify(R, null, 1)); await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
