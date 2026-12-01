// Evidencia medible para la auditoría de diseño: axe (WCAG A/AA), objetivos táctiles, foco visible,
// desbordes, contraste y rendimiento móvil. Uso: BASE=... OUT=... node dev/ux-audit.cjs
const { chromium, devices } = require('playwright')
const fs = require('fs'); const path = require('path')
const BASE = process.env.BASE || 'http://localhost:5173'; const OUT = process.env.OUT || '/tmp'
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const pad = (n) => String(n).padStart(2, '0'); const d0 = new Date()
const day = (n) => { const d = new Date(); d.setDate(Math.min(d.getDate() + n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const report = { axe: {}, touch: {}, focus: {}, overflow: {}, perf: {}, keyboard: {} }

async function seed(p) {
  return p.evaluate(async ({ days }) => {
    const s = await import('/src/lib/store.ts'); const st = s.useStore.getState()
    const sp = (n) => st.spaces.find((x) => x.name === n).id
    const tasks = [
      ['Editar reel limpieza dental', 'Maga Odonto', days[0], '11:00', 'high', true], ['Enviar PDP de diciembre', 'Psico Marti', days[0], '16:00', 'urgent', true],
      ['Reunión de equipo', 'Garabato', days[0], '09:30', 'medium', false], ['Flyer promo envíos gratis con un título bastante largo para ver cómo corta', 'One Box Courier', days[1], null, 'medium', false],
      ['Turno dentista', 'Personal', days[2], '18:00', 'low', false], ['Informe mensual de redes', 'Garabato', days[3], null, 'high', false]]
    for (const [title, spn, d, t, pr, top] of tasks) await s.saveTask({ title, space_id: sp(spn), due_date: d, due_time: t, priority: pr, is_top: top, estimate_min: 60 })
    const pieces = [['Mitos de la ansiedad', 'Psico Marti', 'carrusel', days[0], '19:00'], ['Reel respiración 4-7-8', 'Psico Marti', 'reel', days[2], null], ['Tips de cepillado', 'Maga Odonto', 'post', days[1], '12:00'], ['Historia horarios', 'One Box Courier', 'historia', days[3], null]]
    for (const [title, spn, type, d, t] of pieces) await s.savePiece({ title, space_id: sp(spn), type, publish_date: d, publish_time: t })
    await s.saveNote({ title: 'Ideas para enero', body: 'Serie "un día en el consultorio"', category: 'Idea de contenido' })
    return sp('Psico Marti')
  }, { days: [0, 1, 2, 3].map(day) })
}

async function audit(p, label) {
  await p.addScriptTag({ content: axeSrc })
  const r = await p.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, ex: v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join('').trim().slice(0, 140)) }))
  })
  report.axe[label] = r
}

async function touchTargets(p, label) {
  report.touch[label] = await p.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role=button], [role=checkbox]')) {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el)
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || r.bottom < 0 || r.top > innerHeight * 3) continue
      if (r.width < 24 || r.height < 24) out.push({ el: (el.getAttribute('aria-label') || el.textContent || el.type || el.tagName).trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), tag: el.tagName.toLowerCase() + (el.type ? ':' + el.type : '') })
    }
    const under44 = [...document.querySelectorAll('button, a[href], [role=button]')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44 && r.top < innerHeight * 3 }).length
    const total = [...document.querySelectorAll('button, a[href], [role=button]')].filter((el) => el.getBoundingClientRect().width).length
    return { under24: out, under44, total }
  })
}

async function overflow(p, label) {
  report.overflow[label] = await p.evaluate(() => {
    const doc = document.documentElement.scrollWidth > innerWidth + 1
    const clipped = [...document.querySelectorAll('select, button, .chip')].filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => (el.value || el.textContent || '').trim().slice(0, 30)).slice(0, 12)
    return { horizontalScroll: doc, clippedControls: clipped }
  })
}

async function keyboardFocus(p) {
  // ¿se ve dónde está el foco al navegar con Tab?
  const samples = []
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Tab')
    samples.push(await p.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null
      const cs = getComputedStyle(el)
      const visible = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || /ring|0px 0px 0px [1-9]/.test(cs.boxShadow) && cs.boxShadow !== 'none'
      return { el: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow.slice(0, 40), visible }
    }))
  }
  report.focus.samples = samples.filter(Boolean)
  // modal: ¿el foco queda dentro?
  await p.keyboard.press('Escape'); await p.keyboard.press('n'); await p.waitForTimeout(500)
  let escaped = 0
  for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => !!document.activeElement?.closest('[role=dialog]')))) escaped++ }
  report.keyboard.focusLeavesModal = escaped
  report.keyboard.dialogHasLabel = await p.evaluate(() => { const d = document.querySelector('[role=dialog]'); return !!(d && (d.getAttribute('aria-label') || d.getAttribute('aria-labelledby'))) })
  await p.keyboard.press('Escape')
}

;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const email = `uxaudit${Date.now()}@test.dev`
  const d = await (await b.newContext({ viewport: { width: 1366, height: 860 } })).newPage()
  await d.goto(BASE + '/login'); await d.getByText('Crear cuenta').last().click()
  await d.getByPlaceholder('Tu nombre').fill('Aracely'); await d.getByPlaceholder('Correo').fill(email); await d.getByPlaceholder('Contraseña').fill('secreto123')
  await d.getByRole('button', { name: 'Crear cuenta' }).click(); await d.getByText(/, Aracely/).waitFor()
  const psico = await seed(d)
  const pages = [['panel', '/'], ['tareas', '/tareas'], ['editorial', '/editorial'], ['cliente', '/espacio/' + psico], ['semana', '/semana'], ['config', '/config']]
  for (const theme of ['dark', 'light']) {
    await d.evaluate((t) => localStorage.setItem('theme', t), theme)
    for (const [n, u] of pages) { await d.goto(BASE + u); await d.waitForTimeout(1400); await audit(d, `compu-${theme}-${n}`) }
  }
  await d.evaluate(() => localStorage.setItem('theme', 'dark'))
  await d.goto(BASE + '/tareas'); await d.waitForTimeout(1000); await keyboardFocus(d)

  const mctx = await b.newContext({ ...devices['iPhone 13'] }); const m = await mctx.newPage()
  await m.goto(BASE + '/login'); await m.getByPlaceholder('Correo').fill(email); await m.getByPlaceholder('Contraseña').fill('secreto123')
  await m.getByRole('button', { name: 'Ingresar' }).click(); await m.getByText(/, Aracely/).waitFor()
  for (const [n, u] of pages) {
    await m.goto(BASE + u); await m.waitForTimeout(1400)
    await touchTargets(m, n); await overflow(m, n); await audit(m, `celular-${n}`)
    await m.screenshot({ path: path.join(OUT, `ux-cel-${n}.png`), fullPage: true })
  }
  // portal del cliente en el celular
  const tok = await d.evaluate(async (id) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().spaces.find((x) => x.id === id).portal_token }, psico)
  const c = await (await b.newContext({ ...devices['iPhone 13'] })).newPage()
  await c.goto(BASE + '/c/' + tok); await c.waitForTimeout(1500); await touchTargets(c, 'portal'); await overflow(c, 'portal'); await audit(c, 'celular-portal')
  await c.screenshot({ path: path.join(OUT, 'ux-cel-portal.png'), fullPage: true })

  // rendimiento: carga en frío en celular con CPU 4x más lenta y red 4G
  const pctx = await b.newContext({ ...devices['iPhone 13'] }); const pp = await pctx.newPage(); const cdp = await pctx.newCDPSession(pp)
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  let bytes = 0; pp.on('response', async (r) => { try { if (r.url().startsWith(BASE)) bytes += Number(r.headers()['content-length'] || (await r.body()).length) } catch {} })
  const PERF = process.env.PERF_URL || BASE
  let bytes2 = 0; pp.on('response', async (r) => { try { if (r.url().startsWith(PERF)) bytes2 += Number(r.headers()['content-length'] || 0) } catch {} })
  const t0 = Date.now(); await pp.goto(PERF + '/login', { waitUntil: 'load', timeout: 120000 }); const loadMs = Date.now() - t0
  const lcp = await pp.evaluate(() => new Promise((res) => { new PerformanceObserver((l) => { const e = l.getEntries(); res(Math.round(e[e.length - 1].startTime)) }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => res(null), 3000) }))
  report.perf = { url: PERF, loadMs, lcpMs: lcp, kbComprimidos: Math.round(bytes2 / 1024), condiciones: '4G (1,6 Mbps, 150 ms) + CPU 4x más lenta' }
  fs.writeFileSync(path.join(OUT, 'ux-audit.json'), JSON.stringify(report, null, 1))
  console.log('ok', email)
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
