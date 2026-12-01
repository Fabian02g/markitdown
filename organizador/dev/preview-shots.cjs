// Capturas para previews: panel del celular, tareas (pista + filtros), sugerencia de publicación, modo claro y novedades
const { chromium, devices } = require('playwright'); const path = require('path')
const { execSync } = require('child_process')
const BASE = process.env.BASE || 'http://localhost:5173'; const OUT = process.env.OUT || '/tmp'
const pad = (n) => String(n).padStart(2, '0')
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const email = `preview${Date.now()}@test.dev`
  const d = await (await b.newContext({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 2 })).newPage()
  await d.goto(BASE + '/login'); await d.getByText('Crear cuenta').last().click()
  await d.getByPlaceholder('Tu nombre').fill('Aracely'); await d.getByPlaceholder('Correo').fill(email); await d.getByPlaceholder('Contraseña').fill('secreto123')
  await d.getByRole('button', { name: 'Crear cuenta' }).click(); await d.getByText(/, Aracely/).waitFor()
  await d.evaluate(async ({ days }) => {
    const s = await import('/src/lib/store.ts'); const st = s.useStore.getState(); const sp = (n) => st.spaces.find((x) => x.name === n).id
    const T = [['Reunión de equipo', 'Garabato', days[0], '09:30', 'medium', false, true], ['Editar reel limpieza dental', 'Maga Odonto', days[0], '11:00', 'high', true, false],
      ['Enviar PDP de diciembre', 'Psico Marti', days[0], '16:00', 'urgent', true, false], ['Informe mensual de redes', 'Garabato', days[-1 + 1] && days[4], null, 'high', false, false],
      ['Turno dentista', 'Personal', days[2], '18:00', 'low', false, false], ['Comprar regalo cumple Romi', 'Personal', days[3], null, 'medium', false, false]]
    for (const [title, n, dd, t, pr, top, meet] of T) await s.saveTask({ title, space_id: sp(n), due_date: dd, due_time: t, priority: pr, is_top: top, is_meeting: meet, estimate_min: 60 })
    await s.saveTask({ title: 'Flyer atrasado', space_id: sp('One Box Courier'), due_date: days[4], priority: 'urgent' })
    for (const [title, n, type, dd, t] of [['Mitos de la ansiedad', 'Psico Marti', 'carrusel', days[0], '19:00'], ['Tips de cepillado', 'Maga Odonto', 'post', days[1], '12:00'], ['Reel respiración 4-7-8', 'Psico Marti', 'reel', days[2], null]])
      await s.savePiece({ title, space_id: sp(n), type, publish_date: dd, publish_time: t })
  }, { days: [day(0), day(1), day(2), day(3), day(-2)] })
  // simular cuenta existente para ver las novedades
  execSync(`bash dev/sql.sh "update public.profiles set created_at='2026-11-20', last_seen_update='2026-12-01-b' where id=(select id from auth.users where email='${email}')"`)

  const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage()
  await m.goto(BASE + '/login'); await m.getByPlaceholder('Correo').fill(email); await m.getByPlaceholder('Contraseña').fill('secreto123')
  await m.getByRole('button', { name: 'Ingresar' }).click(); await m.getByText(/, Aracely/).waitFor()
  await m.getByText('Novedades en Mi Panel').waitFor({ timeout: 8000 }); await m.waitForTimeout(900)
  await m.screenshot({ path: path.join(OUT, 'p1-novedades.png') })
  await m.getByRole('button', { name: '¡Entendido!' }).click(); await m.waitForTimeout(600)
  await m.getByRole('button', { name: 'Ocultar' }).click().catch(() => {}); await m.waitForTimeout(400)
  await m.screenshot({ path: path.join(OUT, 'p2-panel-celular.png') })
  await m.mouse.wheel(0, 640); await m.waitForTimeout(500); await m.screenshot({ path: path.join(OUT, 'p3-panel-celular-2.png') })
  await m.goto(BASE + '/tareas'); await m.waitForTimeout(1000); await m.screenshot({ path: path.join(OUT, 'p4-tareas-celular.png') })
  await m.getByRole('button', { name: /^Filtros/ }).click(); await m.waitForTimeout(600); await m.screenshot({ path: path.join(OUT, 'p5-filtros-celular.png') })
  await m.keyboard.press('Escape')
  // compu: sugerencia de publicación
  await d.goto(BASE + '/'); await d.waitForTimeout(800)
  if (await d.getByText('Novedades en Mi Panel').isVisible()) { await d.getByRole('button', { name: '¡Entendido!' }).click(); await d.waitForTimeout(400) }
  await d.getByRole('button', { name: 'Nueva tarea' }).first().click()
  await d.getByRole('dialog').getByRole('button', { name: 'One Box Courier' }).click()
  await d.getByRole('dialog').getByPlaceholder('¿Qué tenés que hacer?').fill('Hacer reel de envíos gratis'); await d.waitForTimeout(500)
  await d.screenshot({ path: path.join(OUT, 'p6-sugerencia-publicacion.png') })

  d.once('dialog', (x) => x.accept()); await d.keyboard.press('Escape'); await d.waitForTimeout(400)
  // modo claro en la compu
  await d.evaluate(() => localStorage.setItem('theme', 'light')); await d.reload(); await d.getByText(/, Aracely/).waitFor(); await d.waitForTimeout(1200)
  await d.screenshot({ path: path.join(OUT, 'p7-panel-claro.png') })
  await d.goto(BASE + '/tareas'); await d.waitForTimeout(1000); await d.screenshot({ path: path.join(OUT, 'p8-tareas-claro.png') })
  console.log('ok'); await b.close()
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
