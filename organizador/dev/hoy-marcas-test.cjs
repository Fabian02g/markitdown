// Panel → "Hoy" separado en tableros por marca, con opción "Por horario" que se recuerda
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
const SHOTS = process.env.SHOTS
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  for (const [name, opts] of [['movil', { ...devices['iPhone 13'] }], ['compu', { viewport: { width: 1440, height: 1000 } }]]) {
    const ctx = await b.newContext({ ...opts, colorScheme: 'dark' }); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`marcas${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
    const names = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sps = s.useStore.getState().spaces.filter((x) => !x.archived).slice(0, 2)
      const k = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
      await s.saveTask({ title: 'Reel de A', space_id: sps[0].id, due_date: k(0), due_time: '10:00' })
      await s.saveTask({ title: 'Copy de A', space_id: sps[0].id, due_date: k(0) })
      await s.saveTask({ title: 'Fotos de B', space_id: sps[1].id, due_date: k(0), due_time: '09:00' })
      await s.saveTask({ title: 'Atrasada de B', space_id: sps[1].id, due_date: k(-2) })
      await s.saveTask({ title: 'Suelta', due_date: k(0) })
      await s.saveTask({ title: 'Mañana de A', space_id: sps[0].id, due_date: k(1), estimate_min: 90 })
      return sps.map((x) => x.name) })
    await p.waitForTimeout(1200)
    const board = (n) => p.locator(`[data-board="${n}"]`)
    ok(await p.getByRole('button', { name: 'Por marca' }).getAttribute('aria-pressed') === 'true', `${name}: por defecto "Por marca"`)
    ok(await board(names[0]).getByText('Reel de A').isVisible() && await board(names[0]).getByText('Copy de A').isVisible(), `${name}: tablero ${names[0]} con sus 2 tareas`)
    ok(await board(names[1]).getByText('Fotos de B').isVisible() && await board(names[1]).getByText('Atrasada de B').isVisible(), `${name}: tablero ${names[1]} con la de hoy y la atrasada`)
    ok(await board('Sin marca').getByText('Suelta').isVisible(), `${name}: lo sin marca va a "Sin marca"`)
    ok(await board(names[0]).getByText('Fotos de B').count() === 0, `${name}: no se mezclan marcas`)
    if (name === 'compu') { const a = await board(names[0]).boundingBox(), c = await board(names[1]).boundingBox(); ok(Math.abs(a.y - c.y) < 2 && c.x > a.x, 'compu: tableros en columnas lado a lado') }
    else { const a = await board(names[0]).boundingBox(), c = await board(names[1]).boundingBox(); ok(c.y > a.y, 'movil: tableros uno debajo del otro') }
    const ov = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth); ok(!ov, `${name}: sin scroll horizontal`)
    if (SHOTS) { await p.locator('section.card', { has: p.getByRole('heading', { name: 'Hoy' }) }).screenshot({ path: `${SHOTS}/hoy-${name}.png` }) }
    // secciones que se abren al tocarlas
    const tm = board(names[0]).locator('button[aria-expanded]', { hasText: /^Mañana/ })
    ok(await tm.getAttribute('aria-expanded') === 'false' && /1h30m · 1/.test(await tm.innerText()), `${name}: "Mañana" cerrada, con tiempo y cantidad`)
    ok(!(await board(names[0]).getByText('Mañana de A').isVisible().catch(() => false)), `${name}: lo de mañana no ocupa lugar`)
    await tm.click(); await p.waitForTimeout(300)
    ok(await board(names[0]).getByText('Mañana de A').isVisible(), `${name}: tocar "Mañana" la abre`)
    await tm.click(); await p.waitForTimeout(200)
    // + agrega una tarea en esa marca
    await board(names[1]).getByRole('button', { name: `Nueva tarea en ${names[1]}` }).click(); await p.waitForTimeout(700)
    const dlg = p.getByRole('dialog')
    ok(await dlg.locator('.chip-on', { hasText: names[1] }).count() === 1, `${name}: "+" abre una tarea nueva ya en ${names[1]}`)
    await p.keyboard.press('Escape'); await p.waitForTimeout(500)
    if (await dlg.isVisible().catch(() => false)) { await dlg.getByRole('button', { name: 'Cancelar' }).click().catch(() => {}); await p.waitForTimeout(400) }
    // completar dentro del tablero
    await board(names[0]).getByRole('button', { name: 'Marcar como hecha' }).first().click()
    await p.waitForTimeout(900)
    ok(await board(names[0]).getByText('1/2').isVisible().catch(() => false), `${name}: contador del tablero se actualiza (1/2)`)
    // por horario
    await p.getByRole('button', { name: 'Por horario' }).click(); await p.waitForTimeout(400)
    ok(await p.locator('[data-board]').count() === 0 && await p.getByText('Fotos de B').first().isVisible(), `${name}: "Por horario" muestra la lista junta`)
    await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1200)
    ok(await p.getByRole('button', { name: 'Por horario' }).getAttribute('aria-pressed') === 'true', `${name}: recuerda la vista elegida`)
    if (SHOTS && name === 'movil') { await p.getByRole('button', { name: 'Por marca' }).click(); await ctx.close(); continue }
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
