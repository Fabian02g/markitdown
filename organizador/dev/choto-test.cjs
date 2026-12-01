// Choto: día libre (durmiendo), festejo al completar lo del día y huellitas al tocar 5 veces el logo
const { chromium, devices } = require('playwright'); const path = require('path')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT || '/tmp'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click()
  await p.getByPlaceholder('Tu nombre').fill('Aracely'); await p.getByPlaceholder('Correo').fill(`choto${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1200)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); if (await x.first().isVisible().catch(() => false)) await x.first().click() }
  // 1) día libre
  const sleeping = p.getByRole('img', { name: 'Choto durmiendo la siesta' })
  await sleeping.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200)
  ok(await sleeping.isVisible(), 'día libre: Choto durmiendo la siesta')
  await p.screenshot({ path: path.join(OUT, 'choto-1-dia-libre.png') })
  // 2) cargar dos tareas de hoy y completarlas
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces[0].id; const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await s.saveTask({ title: 'Enviar PDP', space_id: sp, due_date: k }); await s.saveTask({ title: 'Editar reel', space_id: sp, due_date: k }) })
  await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 0))
  // completar con el círculo (primera tarea: no festeja; última: festeja)
  const circles = () => p.getByRole('button', { name: 'Marcar como hecha' })
  const n0 = await circles().count(); ok(n0 >= 2, `hay círculos para completar (${n0})`)
  await circles().first().click(); await p.waitForTimeout(900)
  ok(!(await p.getByText('¡Terminaste todo lo de hoy!').isVisible().catch(() => false)), 'con una pendiente todavía no festeja')
  await circles().first().click(); await p.waitForTimeout(700)
  const cel = p.getByText('¡Terminaste todo lo de hoy!')
  ok(await cel.isVisible().catch(() => false), 'al completar la última: aparece Choto contento')
  await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, 'choto-2-festejo.png') })
  await p.waitForTimeout(5200); ok(!(await cel.isVisible().catch(() => false)), 'el festejo se va solo')
  // 3) huellitas: 5 toques al logo del menú
  await p.getByRole('button', { name: 'Abrir menú' }).click(); await p.waitForTimeout(500)
  const logo = p.locator('aside.absolute .cursor-pointer').first()
  for (let i = 0; i < 5; i++) { await logo.click(); await p.waitForTimeout(120) }
  await p.waitForTimeout(1900); ok(await p.getByText('Choto pasó por acá').count() > 0, '5 toques al logo: aparecen las huellitas')
  await p.screenshot({ path: path.join(OUT, 'choto-3-huellitas.png') })
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
