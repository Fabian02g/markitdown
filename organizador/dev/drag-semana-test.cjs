// Arrastre con el dedo en Mi semana (celular): mueve una tarjeta al día siguiente y verifica que cambie de día
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
  const email = `drag${Date.now()}@test.dev`
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click()
  await p.getByPlaceholder('Tu nombre').fill('QA'); await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, QA/).waitFor()
  const pad = (n) => String(n).padStart(2, '0'); const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  // lunes de esta semana
  const mon = new Date(); const tue = new Date(mon); tue.setDate(mon.getDate() + 1) // hoy y mañana (si hoy es domingo, mañana cae en la semana siguiente)
  await p.evaluate(async ({ a }) => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces.find((x) => x.name === 'Psico Marti').id
    await s.savePiece({ title: 'Pieza para mover', space_id: sp, type: 'carrusel', publish_date: a, publish_time: '19:00' }) }, { a: dk(mon) })
  await p.goto(BASE + '/semana'); await p.waitForTimeout(1500)
  const cdp = await ctx.newCDPSession(p)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const card = p.locator('.snap-x').getByText('Pieza para mover').first()
  await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(700); const box = await card.boundingBox()
  const sc = p.locator('.snap-x').first()
  const x0 = box.x + 40, y0 = box.y + box.height / 2
  await touch('touchStart', x0, y0); await p.waitForTimeout(400)
  console.log('activo tras mantener:', await p.evaluate(() => !!document.querySelector('.opacity-30')), 'x0,y0', Math.round(x0), Math.round(y0))
  // mover el dedo hacia la derecha, como alguien que busca el martes (que asoma a la derecha)
  const steps = 25, xEnd = Number(process.env.XEND || 360)
  for (let i = 1; i <= steps; i++) { await touch('touchMove', x0 + ((xEnd - x0) * i) / steps, y0 + i); await p.waitForTimeout(30) }
  const log = []
  for (let i = 0; i < Number(process.env.TICKS || 12); i++) { await p.waitForTimeout(100); log.push(Math.round(await sc.evaluate((e) => e.scrollLeft))) }
  if (OUT) await p.screenshot({ path: OUT + '/drag-durante.png' })
  const ov = await p.evaluate(() => { const o = [...document.querySelectorAll('body > *')].flatMap((n) => [...n.querySelectorAll('*')]).find((e) => getComputedStyle(e).position === 'fixed' && e.textContent?.includes('Pieza para mover')); if (!o) return null; const r = o.getBoundingClientRect(); const inner = o.querySelector('button')?.closest('div')?.getBoundingClientRect(); return { w: Math.round(r.width), inner: inner && Math.round(inner.width) } })
  // ¿qué día queda bajo el dedo?
  const under = await p.evaluate(({ x }) => { const cols = [...document.querySelectorAll('.snap-x > div')]; const c = cols.find((d) => { const r = d.getBoundingClientRect(); return r.left <= x && x <= r.right }); return c?.querySelector('.text-lg')?.textContent }, { x: xEnd })
  await touch('touchEnd'); await p.waitForTimeout(1200)
  const date = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().pieces.find((x) => x.title === 'Pieza para mover').publish_date })
  const speed = log.length > 1 ? Math.round(((log[log.length - 1] - log[0]) / ((log.length - 1) * 100)) * 1000) : 0
  console.log('scrollLeft durante el arrastre:', log.join(' '), `(~${speed}px/s)`)
  const want = under ? dk(new Date(mon.getFullYear(), mon.getMonth(), Number(under))) : null
  const okDay = date === want, okSpeed = speed < 900, okOv = ov && ov.w > 200
  console.log(okDay ? '✓' : '✗', 'queda en el día bajo el dedo', '|', okSpeed ? '✓' : '✗', 'desplazamiento calmo', '|', okOv ? '✓' : '✗', 'tarjeta arrastrada con su ancho')
  process.exitCode = okDay && okSpeed && okOv ? 0 : 1
  console.log('overlay ancho:', JSON.stringify(ov), '| número del día bajo el dedo:', under, '| fecha final:', date, '(hoy', dk(mon) + ', mañana', dk(tue) + ')')
  const modal = await p.getByRole('dialog').isVisible().catch(() => false); console.log(modal ? '✗' : '✓', 'no se abre nada al soltar'); if (modal) process.exitCode = 1
  await p.evaluate(async () => { const s = await import('/src/lib/supabase.ts').catch(() => null) })
  await b.close()
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
