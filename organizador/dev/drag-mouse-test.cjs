// Arrastre con mouse en la compu: Semana (día), Columnas de tareas (estado) y Agenda mensual (día)
const { chromium } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click()
  await p.getByPlaceholder('Tu nombre').fill('QA'); await p.getByPlaceholder('Correo').fill(`dragm${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, QA/).waitFor()
  const pad = (n) => String(n).padStart(2, '0'); const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); const wed = new Date(mon); wed.setDate(mon.getDate() + 2); const thu = new Date(mon); thu.setDate(mon.getDate() + 3)
  await p.evaluate(async ({ a }) => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces.find((x) => x.name === 'Garabato').id
    await s.saveTask({ title: 'Tarea arrastrable', space_id: sp, due_date: a }) }, { a: dk(wed) })
  const state = () => p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const t = s.useStore.getState().tasks.find((x) => x.title === 'Tarea arrastrable'); return { d: t.due_date, st: t.status } })
  const drag = async (src, dst) => {
    const a = await src.boundingBox(), c = await dst.boundingBox()
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down()
    for (let i = 1; i <= 15; i++) { await p.mouse.move(a.x + a.width / 2 + ((c.x + c.width / 2 - a.x - a.width / 2) * i) / 15, a.y + a.height / 2 + ((c.y + 40 - a.y - a.height / 2) * i) / 15); await p.waitForTimeout(16) }
    await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(900)
  }
  let fails = 0; const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FALLA', msg); if (!ok) fails++ }
  await p.goto(BASE + '/semana'); await p.waitForTimeout(1200)
  await drag(p.locator('[data-drop-id]').getByText('Tarea arrastrable').first(), p.locator(`[data-drop-id="day:${dk(thu)}"]`))
  check((await state()).d === dk(thu), 'Semana: pasa al jueves')
  check(!(await p.getByRole('dialog').isVisible().catch(() => false)), 'Semana: no abre la tarea al soltar')
  await p.goto(BASE + '/tareas'); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Columnas' }).click(); await p.waitForTimeout(700)
  const cols = await p.locator('[data-drop-id]').evaluateAll((els) => els.map((e) => e.dataset.dropId)); const target = cols.find((c) => /doing/.test(c))
  await drag(p.getByText('Tarea arrastrable').first(), p.locator(`[data-drop-id="${target}"]`))
  check((await state()).st === 'doing', `Columnas: pasa a "En curso" (${target})`)
  await p.goto(BASE + '/agenda'); await p.waitForTimeout(1200)
  await drag(p.getByText('Tarea arrastrable').first(), p.locator(`[data-drop-id="day:${dk(wed)}"]`))
  check((await state()).d === dk(wed), 'Agenda mensual: vuelve al miércoles')
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
