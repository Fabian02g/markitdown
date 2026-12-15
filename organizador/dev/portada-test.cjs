// Portada de reels (subir / cuadro del video / miniatura de Drive), "Abrir en Drive" y recordatorios compactos
// Uso: VIDEO=<archivo .webm> node dev/portada-test.cjs
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
const VIDEO = process.env.VIDEO
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(e.message))
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`portada${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  const info = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const st = s.useStore.getState()
    const cl = st.spaces.find((x) => x.kind === 'cliente')
    const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await s.savePiece({ title: 'Reel sin portada', type: 'reel', space_id: cl.id, publish_date: k, video_url: 'https://drive.google.com/file/d/ABCdef123_x/view?usp=drive_link' })
    await s.saveTask({ title: 'Tarea con aviso', space_id: cl.id, due_date: k, due_time: '23:00' })
    return { cl: cl.id, name: cl.name } })
  await p.waitForTimeout(1000)

  // feed: sin portada y Drive privado → se ve el título (no una imagen rota)
  await p.goto(BASE + `/espacio/${info.cl}`); await p.waitForTimeout(1500)
  const feedBtn = p.getByRole('button', { name: /Feed|Grilla/ }).first(); if (await feedBtn.isVisible().catch(() => false)) { await feedBtn.click(); await p.waitForTimeout(800) }
  const cell = p.locator('button[title="Reel sin portada"]')
  if (await cell.count()) {
    await p.waitForTimeout(2500)
    ok(await cell.getByText('Reel sin portada').isVisible(), 'feed: si Drive no da la miniatura, se ve el título')
    ok(await cell.locator('img').count() === 0, 'feed: sin imagen rota')
  } else ok(false, 'feed: no encontré la celda del reel')

  // abrir el reel
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const id = s.useStore.getState().pieces.find((x) => x.title === 'Reel sin portada').id; s.openModal({ type: 'piece', id }) })
  await p.waitForTimeout(1000); const dlg = p.getByRole('dialog')
  ok(await dlg.getByText('Portada', { exact: true }).isVisible(), 'reel: el campo se llama "Portada"')
  ok(await dlg.getByText(/No se pudo traer la portada de Drive/).isVisible(), 'reel: si Drive no da la miniatura, avisa cómo compartir')
  // links de Drive (en el celular están en "Más detalles")
  await dlg.getByRole('button', { name: /Más detalles/ }).click(); await p.waitForTimeout(600)
  const open = dlg.getByRole('link', { name: 'Abrir en Drive' })
  ok(await open.getAttribute('href') === 'https://drive.google.com/file/d/ABCdef123_x/view', 'botón "Abrir en Drive" con el link correcto')
  ok(await dlg.getByText(/¿No se ve\? En Drive compartilo/).isVisible(), 'aviso de cómo compartir en Drive')
  // recordatorios compactos en la pieza
  ok(await dlg.getByRole('button', { name: /Recordatorios:.*Cambiar/ }).isVisible(), 'pieza: recordatorios en una línea')

  // cuadro del video
  await dlg.locator('input[aria-label="Elegir video"]').setInputFiles(VIDEO)
  const slider = dlg.getByRole('slider', { name: 'Momento del video' })
  await slider.waitFor(); await p.waitForFunction(() => { const r = document.querySelector('input[aria-label="Momento del video"]'); return r && !r.disabled && Number(r.max) > 8 }, null, { timeout: 10000 })
  ok(true, 'cuadro del video: carga el video y la barra')
  await slider.evaluate((r) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '7.5'); r.dispatchEvent(new Event('input', { bubbles: true })) })
  await p.waitForTimeout(700)
  ok((await dlg.getByText(/0:07 \/ 0:09/).count()) > 0, 'cuadro del video: muestra el momento elegido')
  await dlg.getByRole('button', { name: 'Usar como portada' }).click()
  await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 })
  ok(true, 'cuadro del video: queda como portada')
  // color del cuadro: segundo 7.5 = tercera escena (naranja)
  const col = await dlg.locator('img[src*="/covers/"]').first().evaluate(async (img) => { const bm = await createImageBitmap(await (await fetch(img.src)).blob()); const c = document.createElement('canvas'); c.width = 4; c.height = 4; const x = c.getContext('2d'); x.drawImage(bm, 0, 0, 4, 4); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]] }).catch((e) => String(e))
  ok(col && col[0] > 200 && col[2] < 80, `cuadro del video: es el momento elegido (color ${col})`)
  await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(1500)
  const imgs = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().pieces.find((x) => x.title === 'Reel sin portada').images })
  ok(imgs.length === 1 && imgs[0].endsWith('.jpg'), 'se guarda como imagen (no se sube el video)')
  await p.goto(BASE + `/espacio/${info.cl}`); await p.waitForTimeout(1500)
  if (await feedBtn.isVisible().catch(() => false)) { await feedBtn.click(); await p.waitForTimeout(800) }
  ok(await cell.locator('img[src*="/covers/"]').count() === 1, 'feed: el reel muestra la portada')

  // recordatorios compactos en la tarea
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const id = s.useStore.getState().tasks.find((x) => x.title === 'Tarea con aviso').id; s.openModal({ type: 'task', id }) })
  await p.waitForTimeout(900)
  const line = dlg.getByRole('button', { name: /Recordatorios:/ })
  ok(await line.isVisible(), 'tarea: recordatorios cerrados en una línea')
  const h = (await line.boundingBox()).height; ok(h <= 52, `tarea: ocupa poco (${Math.round(h)} px)`)
  ok(await dlg.getByRole('button', { name: /15 min antes/ }).count() === 0, 'tarea: no muestra todas las opciones')
  await line.click(); await p.waitForTimeout(300)
  ok(await dlg.getByRole('button', { name: /15 min antes/ }).isVisible(), 'tarea: "Cambiar" abre las opciones')
  await dlg.getByRole('button', { name: 'Ninguno' }).click(); await p.waitForTimeout(200)
  ok(await dlg.getByText('Sin recordatorios').isVisible(), 'tarea: "Ninguno" quita todos')
  await dlg.getByRole('button', { name: /^Listo/ }).click(); await p.waitForTimeout(200)
  ok(await dlg.getByRole('button', { name: /Recordatorios: ninguno/ }).isVisible(), 'tarea: "Listo" la vuelve a cerrar')
  await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(1200)
  const rr = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().tasks.find((x) => x.title === 'Tarea con aviso').reminder_rules })
  ok(Array.isArray(rr) && rr.length === 0, 'tarea: se guarda sin recordatorios')
  // Configuración sigue abierta (sin "Cambiar")
  await p.goto(BASE + '/config'); await p.waitForTimeout(1500)
  ok(await p.getByRole('button', { name: /Recordatorios:/ }).count() === 0, 'Configuración: los de siempre se ven completos')
  ok(errs.length === 0, 'sin errores de página ' + errs.join(' | '))
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
