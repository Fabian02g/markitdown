// Visor de imágenes de una pieza: tocar la miniatura la abre en grande
// Uso: IMG1=<png> IMG2=<png> node dev/visor-test.cjs
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
const pad = (n) => String(n).padStart(2, '0'); const K = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
async function signup(b, opts, init) {
  const ctx = await b.newContext({ ...opts, acceptDownloads: true }); const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  if (init) await p.addInitScript(init)
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`visor${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  return { ctx, p }
}
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  for (const [name, opts] of [['compu', { viewport: { width: 1280, height: 900 } }], ['movil', devices['iPhone 13']]]) {
    const { ctx, p } = await signup(b, opts); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const cl = s.useStore.getState().spaces.find((x) => x.kind === 'cliente'); const r = await s.savePiece({ title: 'Promo Visor', type: 'carrusel', space_id: cl.id }); s.openModal({ type: 'piece', id: r.id }) })
    await p.waitForTimeout(900); const dlg = p.getByRole('dialog').first()
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1, process.env.IMG2])
    await dlg.locator('img[src*="/covers/"]').nth(1).waitFor({ timeout: 15000 })
    const src2 = await dlg.locator('img[src*="/covers/"]').nth(1).getAttribute('src')
    await dlg.getByRole('button', { name: 'Ver imagen 1 en grande' }).click(); await p.waitForTimeout(400)
    const v = p.getByRole('dialog', { name: /Imagen \d de 2/ }); const loaded = () => v.locator('img').evaluate((i) => i.complete && i.naturalWidth ? 1 : new Promise((r) => { i.onload = r }))
    ok(await p.getByRole('dialog', { name: /Imagen 1 de 2/ }).isVisible(), `${name}: tocar la miniatura abre la imagen en grande`); await loaded()
    const box = await v.locator('img').boundingBox(); const vp = p.viewportSize()
    ok(box.width > vp.width * 0.6 || box.height > vp.height * 0.5, `${name}: la imagen se ve grande (${Math.round(box.width)}x${Math.round(box.height)})`)
    ok(await v.getByText('1 / 2').isVisible(), `${name}: muestra 1 / 2`)
    ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Cerrar imagen', `${name}: el foco va al botón cerrar`)
    if (name === 'compu') {
      await v.getByRole('button', { name: 'Imagen siguiente' }).click(); await p.waitForTimeout(300)
      ok(await v.locator('img').getAttribute('src') === src2 && await p.getByRole('dialog', { name: /Imagen 2 de 2/ }).isVisible(), 'compu: flecha siguiente pasa a la 2')
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300)
      ok(await p.getByRole('dialog', { name: /Imagen 1 de 2/ }).isVisible(), 'compu: teclado → vuelve a la 1')
    } else {
      const img = v.locator('img'); const bb = await img.boundingBox(); const y = bb.y + bb.height / 2
      await p.evaluate(({ x0, x1, y }) => { const el = document.querySelector('[aria-label^="Imagen 1 de"] img').parentElement
        const T = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y })
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [T(x0)], changedTouches: [T(x0)] }))
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [T(x1)] })) }, { x0: 300, x1: 80, y })
      await p.waitForTimeout(300)
      ok(await p.getByRole('dialog', { name: /Imagen 2 de 2/ }).isVisible(), 'movil: deslizar pasa a la siguiente')
    }
    // acercar tocando la imagen y alejar
    const cur = p.getByRole('dialog', { name: /Imagen \d de 2/ })
    await cur.locator('img').evaluate((i) => i.complete && i.naturalWidth ? 1 : new Promise((r) => { i.onload = r })); const w0 = (await cur.locator('img').boundingBox()).width
    await cur.locator('img').click(); await p.waitForTimeout(300)
    const w1 = (await cur.locator('img').boundingBox()).width
    ok(w1 > w0 * 2, `${name}: tocar la imagen acerca (${Math.round(w0)} → ${Math.round(w1)})`)
    ok(await cur.getByRole('button', { name: 'Alejar' }).isVisible(), `${name}: botón Alejar`)
    await cur.getByRole('button', { name: 'Alejar' }).click(); await p.waitForTimeout(300)
    ok(Math.abs((await cur.locator('img').boundingBox()).width - w0) < 2, `${name}: vuelve al tamaño normal`)
    // descargar desde el visor (compu)
    if (name === 'compu') {
      const [dl] = await Promise.all([p.waitForEvent('download'), cur.getByRole('button', { name: 'Descargar imagen' }).click()])
      ok(dl.suggestedFilename() === 'promo-visor.jpg', 'compu: descargar desde el visor (' + dl.suggestedFilename() + ')')
    }
    // Escape / cerrar: se cierra solo el visor, la pieza sigue abierta
    if (name === 'compu') await p.keyboard.press('Escape'); else await cur.getByRole('button', { name: 'Cerrar imagen' }).click()
    await p.waitForTimeout(500)
    ok(await p.getByRole('dialog', { name: /Imagen/ }).count() === 0, `${name}: se cierra el visor`)
    ok(await dlg.isVisible() && await dlg.locator('img[src*="/covers/"]').count() === 2, `${name}: la pieza sigue abierta con sus 2 imágenes`)
    if (name === 'compu') {
      ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Ver imagen 1 en grande', 'compu: el foco vuelve a la miniatura')
      // botón atrás del navegador cierra el visor, no la pieza
      await dlg.getByRole('button', { name: 'Ver imagen 2 en grande' }).click(); await p.waitForTimeout(400)
      await p.goBack(); await p.waitForTimeout(600)
      ok(await p.getByRole('dialog', { name: /Imagen/ }).count() === 0 && await dlg.isVisible(), 'compu: "atrás" cierra solo el visor')
      // tocar afuera de la imagen cierra
      await dlg.getByRole('button', { name: 'Ver imagen 1 en grande' }).click(); await p.waitForTimeout(400)
      await p.mouse.click(150, 200); await p.waitForTimeout(400)
      ok(await p.getByRole('dialog', { name: /Imagen/ }).count() === 0 && await dlg.isVisible(), 'compu: tocar el fondo cierra el visor')
    }
    // X y descargar siguen funcionando en la miniatura
    ok(await dlg.getByRole('button', { name: 'Quitar imagen' }).first().isVisible() && await dlg.getByRole('button', { name: 'Descargar imagen 1' }).isVisible(), `${name}: X y descargar siguen en la miniatura`)
    // texto de la portada en reels
    await dlg.locator('.chip, button').filter({ hasText: /^Reel$/ }).first().click().catch(() => {}); await p.waitForTimeout(300)
    if (await dlg.getByText('Portada', { exact: true }).isVisible().catch(() => false)) ok(await dlg.getByText('La primera imagen es la portada que se ve en el feed.').isVisible(), `${name}: con imágenes, la primera es la portada`)
    ok(errs.length === 0, `${name}: sin errores ` + errs.join(' | '))
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
