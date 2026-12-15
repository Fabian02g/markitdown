// Portada automática de Drive en la ventana de un reel
// Uso: IMG1=<png> node dev/portada-drive-test.cjs
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
const pad = (n) => String(n).padStart(2, '0'); const K = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
async function signup(b, opts, init) {
  const ctx = await b.newContext({ ...opts, acceptDownloads: true }); const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  if (init) await p.addInitScript(init)
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`pdrive${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  return { ctx, p }
}
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  for (const [name, opts] of [['compu', { viewport: { width: 1280, height: 900 } }], ['movil', devices['iPhone 13']]]) {
    const { ctx, p } = await signup(b, opts); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
    let shared = true
    await p.route('https://drive.google.com/thumbnail**', (r) => shared ? r.fulfill({ path: process.env.IMG1, contentType: 'image/png' }) : r.fulfill({ status: 302, headers: { location: 'data:text/html,login' } }))
    await p.route('https://drive.google.com/file/**', (r) => r.fulfill({ contentType: 'text/html', body: '<body>video</body>' }))
    const open = (t) => p.evaluate(async (t) => { const s = await import('/src/lib/store.ts'); s.openModal({ type: 'piece', id: s.useStore.getState().pieces.find((x) => x.title === t).id }) }, t)
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const cl = s.useStore.getState().spaces.find((x) => x.kind === 'cliente')
      await s.savePiece({ title: 'Reel con Drive', type: 'reel', space_id: cl.id, video_url: 'https://drive.google.com/file/d/1AbCdEfGhIjK/view?usp=drive_link' })
      await s.savePiece({ title: 'Reel privado', type: 'reel', space_id: cl.id, video_url: 'https://drive.google.com/file/d/1PrIvAdO999/view' })
      await s.savePiece({ title: 'Reel sin link', type: 'reel', space_id: cl.id }) })
    await open('Reel con Drive'); await p.waitForTimeout(1000); const dlg = p.getByRole('dialog').first()
    const tile = dlg.getByRole('img', { name: 'Portada automática de Drive' })
    await tile.evaluate((i) => i.complete && i.naturalWidth ? 1 : new Promise((r) => { i.onload = r; i.onerror = r }))
    ok(await tile.isVisible(), `${name}: con link de Drive se ve la portada automática`)
    ok(await dlg.getByText('De Drive', { exact: true }).isVisible(), `${name}: dice "De Drive"`)
    ok(await dlg.getByText(/Ya tiene portada: sale sola del video de Drive, no tenés que hacer nada/).isVisible(), `${name}: explica que no tiene que hacer nada`)
    ok(await dlg.getByRole('button', { name: 'Elegir otro cuadro' }).isVisible(), `${name}: el botón dice "Elegir otro cuadro"`)
    // al elegir un cuadro o subir una imagen, la automática desaparece
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1])
    await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 }); await p.waitForTimeout(300)
    ok(await tile.count() === 0 && await dlg.getByText('La primera imagen es la portada').isVisible(), `${name}: con imagen subida, manda la imagen`)
    await dlg.getByRole('button', { name: 'Quitar imagen' }).click(); await p.waitForTimeout(400)
    ok(await tile.isVisible(), `${name}: al quitarla vuelve la de Drive`)
    await dlg.getByRole('button', { name: 'Cancelar' }).click(); await p.waitForTimeout(600)
    // archivo no compartido: avisa
    shared = false; await p.unroute('https://drive.google.com/thumbnail**'); await p.route('https://drive.google.com/thumbnail**', (r) => r.fulfill({ status: 403, contentType: 'text/html', body: 'no' }))
    await open('Reel privado'); await p.waitForTimeout(1500)
    ok(await dlg.getByText(/No se pudo traer la portada de Drive/).isVisible() && await tile.count() === 0, `${name}: si no está compartido, avisa cómo arreglarlo`)
    ok(await dlg.getByRole('button', { name: 'Cuadro del video' }).isVisible(), `${name}: sin portada de Drive el botón dice "Cuadro del video"`)
    await dlg.getByRole('button', { name: 'Cancelar' }).click(); await p.waitForTimeout(600)
    await open('Reel sin link'); await p.waitForTimeout(1000)
    ok(await dlg.getByText(/Si ponés el link del video de Drive, la portada sale sola/).isVisible(), `${name}: sin link explica que con Drive sale sola`)
    ok(errs.length === 0, `${name}: sin errores ` + errs.join(' | '))
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
