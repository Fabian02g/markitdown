// Panel: resumen del día en una franja finita (compu) y opción de ocultarlo en Configuración
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'; const SHOTS = process.env.SHOTS
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  for (const [name, opts] of [['compu', { viewport: { width: 1440, height: 1000 } }], ['movil', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext({ ...opts, colorScheme: 'dark' }); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`resumen${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
    const res = p.getByRole('region', { name: 'Resumen del día' })
    ok(await res.isVisible(), `${name}: el resumen se ve por defecto`)
    if (name === 'compu') {
      const h = (await res.boundingBox()).height; ok(h <= 48, `compu: franja finita (${Math.round(h)} px)`)
      if (SHOTS) await p.locator('main').screenshot({ path: `${SHOTS}/resumen-compu.png`, clip: undefined }).catch(() => {})
      await res.getByRole('button', { name: /Vencidas/ }).click(); await p.waitForTimeout(700)
      ok(p.url().includes('/tareas?f=overdue'), 'compu: tocar un número sigue llevando a su lista')
    }
    await p.goto(BASE + '/config'); await p.waitForTimeout(1200)
    await p.getByRole('button', { name: 'Ocultar', exact: true }).click(); await p.waitForTimeout(300)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(900)
    ok(await res.count() === 0, `${name}: "Ocultar" lo saca del panel`)
    await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(900)
    ok(await res.count() === 0, `${name}: se recuerda al volver a entrar`)
    await p.goto(BASE + '/config'); await p.waitForTimeout(1200)
    await p.getByRole('button', { name: 'Mostrar', exact: true }).click()
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(900)
    ok(await res.isVisible(), `${name}: "Mostrar" lo vuelve a poner`)
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
