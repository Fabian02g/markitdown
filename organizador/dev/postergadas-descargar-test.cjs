// Postergadas (contador en la base de datos y en pantalla, filtro) y descargar imágenes de una pieza
// Uso: IMG1=<png> IMG2=<png> node dev/postergadas-descargar-test.cjs
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
const pad = (n) => String(n).padStart(2, '0'); const K = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
async function signup(b, opts, init) {
  const ctx = await b.newContext({ ...opts, acceptDownloads: true }); const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
  if (init) await p.addInitScript(init)
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`poster${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1000)
  for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
  return { ctx, p }
}
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  // ---------- Postergadas (celular) ----------
  {
    const { ctx, p } = await signup(b, devices['iPhone 13'])
    await p.evaluate(async (k) => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces[0].id
      for (const [title, d] of [['Hoy A', k.hoy], ['Vieja B', k.ant], ['Futura C', k.fut]]) await s.saveTask({ title, space_id: sp, due_date: d }) }, { hoy: K(0), ant: K(-2), fut: K(5) })
    await p.waitForTimeout(800)
    const local = (t) => p.evaluate(async (t) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().tasks.find((x) => x.title === t).postponed }, t)
    const db = (t) => p.evaluate(async (t) => { const s = await import('/src/lib/supabase.ts'); const { data } = await s.supabase.from('tasks').select('postponed').eq('title', t).single(); return data.postponed }, t)
    const move = (t, d) => p.evaluate(async ([t, d]) => { const s = await import('/src/lib/store.ts'); const x = s.useStore.getState().tasks.find((y) => y.title === t); await s.saveTask({ id: x.id, due_date: d }) }, [t, d])
    await move('Hoy A', K(1)); await p.waitForTimeout(500)
    ok(await local('Hoy A') === 1 && await db('Hoy A') === 1, 'pasar a mañana una de hoy: cuenta 1 (pantalla y base de datos)')
    await move('Vieja B', K(1)); await p.waitForTimeout(300)
    ok(await db('Vieja B') === 1, 'pasar una vencida a mañana: cuenta 1')
    await move('Vieja B', K(3)); await p.waitForTimeout(300)
    ok(await db('Vieja B') === 1 && await local('Vieja B') === 1, 'mover otra vez una que todavía no toca: no cuenta')
    await move('Futura C', K(9)); await p.waitForTimeout(300)
    ok(await db('Futura C') === 0, 'mover una tarea futura: no cuenta')
    // simular que pasó el tiempo: vuelve a tocar hoy y se posterga otra vez
    await move('Vieja B', K(0)); await p.waitForTimeout(300)
    ok(await db('Vieja B') === 0, 'traerla de vuelta a hoy descuenta (como "Deshacer")')
    await move('Vieja B', K(2)); await move('Vieja B', K(0)); await p.waitForTimeout(200)
    await p.evaluate(async () => { const s = await import('/src/lib/supabase.ts'); await s.supabase.from('tasks').update({ postponed: 99 }).eq('title', 'Vieja B') })
    ok(await db('Vieja B') === 0, 'el contador no se puede cambiar a mano')
    await move('Vieja B', K(1)); await move('Vieja B', K(0)); await move('Vieja B', K(1)); await p.waitForTimeout(200)
    // swipe ← en Tareas y Deshacer
    await p.goto(BASE + '/tareas'); await p.waitForTimeout(1500)
    ok(await p.getByText('Postergada 1 vez').first().isVisible(), 'la tarea muestra "Postergada 1 vez"')
    const chip = p.getByRole('button', { name: /Postergadas · \d/ })
    ok(await chip.isVisible(), 'botón "Postergadas" en Tareas: ' + (await chip.textContent().catch(() => '')))
    await chip.click(); await p.waitForTimeout(600)
    const rows = await p.locator('[data-task-row]').allInnerTexts()
    ok(rows.length === 2 && rows.every((r) => /Postergada/.test(r)) && !rows.some((r) => r.includes('Futura C')), 'filtro: solo las postergadas pendientes')
    ok(await p.getByText('Las que pasaste para más adelante').isVisible(), 'filtro: explica qué son')
    // completar una postergada → sale de la lista
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const x = s.useStore.getState().tasks.find((y) => y.title === 'Hoy A'); await s.saveTask({ id: x.id, status: 'done' }) })
    await p.waitForTimeout(900)
    ok(await p.locator('[data-task-row]').count() === 1, 'completada: ya no aparece como postergada')
    // panel
    await move('Vieja B', K(0)); await p.waitForTimeout(200)
    await p.evaluate(async () => { const s = await import('/src/lib/supabase.ts'); const st = await import('/src/lib/store.ts'); const { data } = await s.supabase.from('tasks').select('*').eq('title', 'Vieja B').single(); st.useStore.setState((x) => ({ tasks: x.tasks.map((t) => t.id === data.id ? data : t) })) })
    await ctx.close()
  }
  // ---------- Descargar (compu) ----------
  {
    const { ctx, p } = await signup(b, { viewport: { width: 1280, height: 900 } })
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const cl = s.useStore.getState().spaces.find((x) => x.kind === 'cliente'); const r = await s.savePiece({ title: 'Promo Navidad', type: 'carrusel', space_id: cl.id }); s.openModal({ type: 'piece', id: r.id }) })
    await p.waitForTimeout(900); const dlg = p.getByRole('dialog')
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1, process.env.IMG2])
    await dlg.locator('img[src*="/covers/"]').nth(1).waitFor({ timeout: 15000 })
    const [d1] = await Promise.all([p.waitForEvent('download'), dlg.getByRole('button', { name: 'Descargar imagen 1' }).click()])
    ok(d1.suggestedFilename() === 'promo-navidad.jpg', 'compu: descarga una imagen (' + d1.suggestedFilename() + ')')
    const got = []; p.on('download', (d) => got.push(d.suggestedFilename()))
    await dlg.getByRole('button', { name: /Descargar todas \(2\)/ }).click(); await p.waitForTimeout(2500)
    ok(got.length === 2 && got.includes('promo-navidad-1.jpg') && got.includes('promo-navidad-2.jpg'), 'compu: "Descargar todas" baja las 2 (' + got.join(', ') + ')')
    // quitar una imagen: la X se ve sin pasar el mouse (tablet / pantalla táctil)
    await p.mouse.move(5, 5); await p.waitForTimeout(300)
    const x = dlg.getByRole('button', { name: 'Quitar imagen' }).first()
    const op = await x.evaluate((e) => getComputedStyle(e).opacity)
    ok(op === '1' && await x.isVisible(), 'compu: la X para quitar una imagen se ve sin pasar el mouse')
    const second = await dlg.locator('img[src*="/covers/"]').nth(1).getAttribute('src')
    await x.click(); await p.waitForTimeout(400)
    ok(await dlg.locator('img[src*="/covers/"]').count() === 1 && await dlg.locator('img[src*="/covers/"]').first().getAttribute('src') === second, 'compu: quitar la referencia deja solo el diseño final')
    await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(1200)
    const n = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().pieces.find((x) => x.title === 'Promo Navidad').images.length })
    ok(n === 1, 'compu: al guardar queda 1 imagen')
    await ctx.close()
  }
  // ---------- Descargar (iPhone: menú Compartir) ----------
  {
    const { ctx, p } = await signup(b, devices['iPhone 13'], () => {
      window.__shared = []; navigator.canShare = (d) => !!(d && d.files && d.files.length)
      navigator.share = async (d) => { window.__shared.push(d.files.map((f) => f.name + '|' + f.type + '|' + f.size)) }
    })
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const cl = s.useStore.getState().spaces.find((x) => x.kind === 'cliente'); const r = await s.savePiece({ title: 'Día libre', type: 'post', space_id: cl.id }); s.openModal({ type: 'piece', id: r.id }) })
    await p.waitForTimeout(900); const dlg = p.getByRole('dialog')
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1])
    await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 })
    const btn = dlg.getByRole('button', { name: 'Descargar imagen 1' })
    ok((await btn.boundingBox()).width >= 32, 'iPhone: el botón de descargar se ve y es fácil de tocar')
    await btn.tap(); await p.waitForTimeout(1500)
    const sh = await p.evaluate(() => window.__shared)
    ok(sh.length === 1 && /^dia-libre\.jpg\|image\/jpeg\|\d{3,}/.test(sh[0][0]), 'iPhone: abre "Compartir" con la imagen (' + JSON.stringify(sh) + ')')
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
