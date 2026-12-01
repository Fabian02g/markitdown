// Verifica que ninguna pantalla del celular quede tapada por la barra inferior ni por el botón +
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const email = `solape${Date.now()}@test.dev`
  let fails = 0
  for (const badge of ['0px', '64px']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
    await p.addInitScript((v) => { localStorage.setItem('tip-gestos', '1'); new MutationObserver(() => {}).observe(document, { childList: true }); window.__badge = v }, badge)
    await p.goto(BASE + '/login')
    if (badge === '0px') { await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('QA'); await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123'); await p.getByRole('button', { name: 'Crear cuenta' }).click() }
    else { await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123'); await p.getByRole('button', { name: 'Ingresar' }).click() }
    await p.getByText(/, QA/).waitFor()
    for (const r of ['/', '/agenda', '/semana', '/tareas', '/editorial', '/hoy', '/notas', '/proyectos', '/clientes', '/config']) {
      await p.goto(BASE + r); await p.evaluate((v) => document.documentElement.style.setProperty('--host-badge', v), badge)
      await p.waitForTimeout(900)
      const btn = p.getByRole('button', { name: /Entendido|Cerrar/ }).first(); if (await p.getByText('Novedades en Mi Panel').isVisible().catch(() => false)) { await btn.click(); await p.waitForTimeout(400) }
      for (let i = 0; i < 3; i++) { await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(350) }
      const res = await p.evaluate(() => {
        const nav = document.querySelector('nav.fixed'); const fab = nav.querySelector('[aria-label="Captura rápida"]')
        const limit = Math.min(nav.getBoundingClientRect().top, fab.getBoundingClientRect().top)
        const main = document.querySelector('main'); const maxB = main.getBoundingClientRect().bottom - parseFloat(getComputedStyle(main).paddingBottom)
        return { limit: Math.round(limit), maxB: Math.round(maxB) }
      })
      const ok = res.maxB <= res.limit - 8; if (!ok) fails++
      console.log(`${ok ? '✓' : '✗'} host-badge ${badge} ${r.padEnd(11)} contenido termina ${res.maxB}px, barra/+ empieza ${res.limit}px`)
    }
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
