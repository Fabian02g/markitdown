// Deshacer al completar (círculo y deslizar) o al pasar a mañana, y el truco del día
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`undo${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1200)
  for (const n of ['Ocultar']) { const x = p.getByRole('button', { name: n, exact: true }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  // truco del día
  const tip = p.getByRole('region', { name: 'Truco del día' })
  ok(await tip.isVisible(), 'aparece el truco del día')
  const t1 = await tip.locator('b').first().textContent()
  await tip.getByRole('button', { name: /Ver cómo/ }).click(); await p.waitForTimeout(400)
  if (OUT) await p.screenshot({ path: OUT + '/truco.png' })
  ok((await tip.locator('p').textContent()).length > 30, `"Ver cómo" despliega la explicación (${t1})`)
  ok(!/[\u{1F300}-\u{1FAFF}]/u.test(await tip.textContent()), 'sin emojis')
  await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(800)
  ok((await tip.locator('b').first().textContent()) === t1, 'el mismo truco todo el día')
  await tip.getByRole('button', { name: 'Ocultar el truco de hoy' }).click(); await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(800)
  ok(!(await tip.isVisible().catch(() => false)), 'la X lo oculta por hoy')
  await p.evaluate(() => { const t = JSON.parse(localStorage.getItem('tip-today')); t.day = '2000-01-01'; localStorage.setItem('tip-today', JSON.stringify(t)) })
  await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(800)
  const t2 = await tip.locator('b').first().textContent().catch(() => null); ok(t2 && t2 !== t1, `al día siguiente, otro truco (${t2})`)
  // deshacer
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces[0].id; const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await s.saveTask({ title: 'Uno', space_id: sp, due_date: k }); await s.saveTask({ title: 'Dos', space_id: sp, due_date: k }) })
  await p.waitForTimeout(1000)
  const st = (t) => p.evaluate(async (t) => { const s = await import('/src/lib/store.ts'); const x = s.useStore.getState().tasks.find((y) => y.title === t); return { st: x.status, d: x.due_date } }, t)
  const before = await st('Uno')
  const row = p.locator('div').filter({ has: p.getByText('Uno', { exact: true }) }).filter({ has: p.locator('[aria-pressed]') }).last()
  await row.getByRole('button', { name: 'Marcar como hecha' }).click(); await p.waitForTimeout(900)
  ok((await st('Uno')).st === 'done', 'círculo: completada')
  await p.getByRole('button', { name: 'Deshacer' }).last().click(); await p.waitForTimeout(900)
  ok((await st('Uno')).st === before.st, 'Deshacer la vuelve a pendiente')
  const cdp = await ctx.newCDPSession(p)
  const swipe = async (title, dir) => { const el = p.getByText(title, { exact: true }).first(); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400)
    const bx = await el.boundingBox(); const y = bx.y + bx.height / 2, x0 = dir > 0 ? 90 : 320, x1 = dir > 0 ? 340 : 60
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] })
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 12, y }] }); await p.waitForTimeout(16) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1300) }
  await swipe('Dos', -1); ok((await st('Dos')).d !== before.d, 'deslizar ←: pasa a mañana')
  if (OUT) await p.screenshot({ path: OUT + '/deshacer.png' })
  await p.getByRole('button', { name: 'Deshacer' }).last().click(); await p.waitForTimeout(900)
  ok((await st('Dos')).d === before.d, 'Deshacer la devuelve a hoy')
  await swipe('Dos', 1); ok((await st('Dos')).st === 'done', 'deslizar →: completada')
  await p.getByRole('button', { name: 'Deshacer' }).last().click(); await p.waitForTimeout(900)
  ok((await st('Dos')).st !== 'done', 'Deshacer la reabre')
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
