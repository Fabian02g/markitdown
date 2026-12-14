// Video en la compu con todos los cambios: tableros, resumen, postergadas, recordatorios, portada, descargar y Drive.
// Uso: VIDEO=<clip .webm> THUMB=<.jpg> IMG1=<png> IMG2=<png> OUT=<carpeta> xvfb-run -a -s "-screen 0 2400x1600x24" node dev/video-todo-compu.cjs
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true })
const PHONE = { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3 }
// cuadros a resolución real del iPhone (1170×2532) con su marca de tiempo.
// Correr con pantalla virtual: xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-novedades.cjs
// (sin ventana, Chrome captura a 390×844 aunque se emule la densidad del iPhone)
async function startRec(ctx, page, name) {
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir)
  const cdp = await ctx.newCDPSession(page); const frames = []
  cdp.on('Page.screencastFrame', (f) => {
    const file = path.join(dir, String(frames.length).padStart(6, '0') + '.jpg')
    fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push({ file, t: f.metadata.timestamp })
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 2160, maxHeight: 1350 })
  return async () => {
    await cdp.send('Page.stopScreencast').catch(() => {})
    const lines = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, ((frames[i + 1]?.t ?? f.t + 0.8) - f.t)).toFixed(4)}`)
    lines.push(`file '${frames[frames.length - 1].file}'`)
    fs.writeFileSync(path.join(OUT, name + '.txt'), lines.join('\n')); return frames.length
  }
}
const pad = (n) => String(n).padStart(2, '0'); const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// texto explicativo arriba + círculo donde se toca
const overlay = () => {
  const css = `#__cap{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 64px);z-index:2147483647;pointer-events:none;
    display:flex;justify-content:center;transition:opacity .35s,transform .35s;opacity:0;transform:translateY(-6px)}
    #__cap span{background:rgba(124,58,237,.96);color:#fff;font:600 15px/1.35 Inter,system-ui,sans-serif;padding:10px 16px;border-radius:16px;
    box-shadow:0 10px 30px -8px rgba(0,0,0,.6);text-align:center;max-width:360px}
    #__cap.on{opacity:1;transform:none}
    .__tap{position:fixed;z-index:2147483646;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;pointer-events:none;
    background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.9);animation:__t .6s ease-out forwards}
    @keyframes __t{from{transform:scale(.5);opacity:1}to{transform:scale(1.4);opacity:0}}`
  const mount = () => {
    if (document.getElementById('__cap')) return
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st)
    const c = document.createElement('div'); c.id = '__cap'; c.innerHTML = '<span></span>'; document.body.appendChild(c)
    addEventListener('pointerdown', (e) => { const t = document.createElement('div'); t.className = '__tap'; t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; document.body.appendChild(t); setTimeout(() => t.remove(), 700) }, true)
  }
  window.__cap = (text) => { mount(); const c = document.getElementById('__cap'); if (!text) { c.classList.remove('on'); return } c.querySelector('span').textContent = text; c.classList.add('on') }
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', mount) : mount()
}




const { execSync } = require('child_process')
;(async () => {
  const b = await chromium.launch({ headless: false, ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const wait = (p, ms) => p.waitForTimeout(ms)
  const cap = async (p, t, ms = 0) => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate((t) => window.__cap(t), t); if (ms) await wait(p, ms) }
  const center = async (loc) => { await loc.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })) }
  const K = (n) => key(new Date(Date.now() + n * 86400000))
  const DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 }
  const clean = async (p) => { for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await wait(p, 250) } await p.evaluate(() => document.querySelectorAll('[aria-label="Ocultar"]').forEach((x) => x.click())); await wait(p, 500) }

  // ---------- datos de ejemplo ----------
  let st, oneBox
  {
    const ctx = await b.newContext(DESK); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    const email = `videopc${Date.now()}@test.dev`
    await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    oneBox = await p.evaluate(async (Kd) => { const s = await import('/src/lib/store.ts'); const S = s.useStore.getState(); const sp = (n) => S.spaces.find((x) => x.name === n)?.id
      const T = [['Garabato', 'Subir búsqueda bk y subway', 0, '10:00', 30, true], ['Garabato', 'Terminar reportes', 0, '23:40', 90], ['Garabato', 'Subir horarios de bk', 0, '23:50', 20], ['Garabato', 'Subir ganadora de sorteo', 0, null, 10, true],
        ['Garabato', 'Reunión de equipo', 1, '09:00', 60], ['Garabato', 'Calendario de enero', 3, null, 120], ['Garabato', 'Informe mensual', 12, null, 90],
        ['Maga Odonto', 'Pasar propuesta de enero', 0, null, 45], ['Maga Odonto', 'Editar fotos del consultorio', -1, null, 60], ['Maga Odonto', 'Copys de la semana', 2, null, 40],
        ['Psico Marti', 'Responder brief 2027', 4, null, 30], ['Psico Marti', 'Planificar campaña', 15, null, 60], ['One Box Courier', 'Guion del reel', 1, null, 30]]
      for (const [n, title, d, time, est, done] of T) await s.saveTask({ title, space_id: sp(n), due_date: Kd[d + 2], due_time: time, estimate_min: est, ...(done ? { status: 'done' } : {}) })
      const ob = sp('One Box Courier')
      const ps = [['Grabar con la de mkt', 'reel', 0], ['Promo fin de año', 'post', 1], ['Tips para regalar', 'carrusel', 2], ['Abriendo paquetes', 'reel', 3, 'https://drive.google.com/file/d/1DEMOabcXYZ/view?usp=drive_link'], ['Día libre con la de Marketing', 'reel', 4], ['Horarios de diciembre', 'post', 5], ['Detrás de escena', 'reel', 6]]
      for (const [title, type, d, video_url] of ps) await s.savePiece({ title, type, space_id: ob, publish_date: Kd[d + 2], video_url: video_url || '' })
      return ob }, [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(K))
    execSync(`bash dev/sql.sh "set session_replication_role = replica; update tasks t set postponed = v.n from (values ('Editar fotos del consultorio', 3), ('Calendario de enero', 2)) v(title, n), auth.users u where t.user_id = u.id and u.email = '${email}' and t.title = v.title; set session_replication_role = origin;"`)
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const id = s.useStore.getState().pieces.find((x) => x.title === 'Tips para regalar').id; s.openModal({ type: 'piece', id }) })
    await wait(p, 800); const dlg = p.getByRole('dialog')
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1, process.env.IMG2])
    await dlg.locator('img[src*="/covers/"]').nth(1).waitFor({ timeout: 15000 }); await dlg.getByRole('button', { name: 'Guardar' }).click(); await wait(p, 1500)
    st = await ctx.storageState(); await ctx.close()
  }

  const ctx = await b.newContext({ ...DESK, storageState: st, acceptDownloads: true }); const p = await ctx.newPage()
  await p.addInitScript(overlay)
  await p.route('https://drive.google.com/thumbnail**', (r) => r.fulfill({ path: process.env.THUMB, contentType: 'image/jpeg' }))
  await p.route('https://drive.google.com/file/**', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#111;color:#999;font:14px system-ui;display:grid;place-items:center;height:100vh">Vista previa de Drive</body>' }))
  await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500); await clean(p)
  const stop = await startRec(ctx, p, 'todo-compu'); await wait(p, 500)
  const dlg = p.getByRole('dialog')

  // 1) Tableros por marca
  await cap(p, '1. Tus marcas: una columna por cada una', 1000)
  await p.locator('[data-board]').first().evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' })); await p.evaluate(() => scrollBy({ top: -150, behavior: 'smooth' })); await wait(p, 2400)
  await cap(p, 'Arriba de cada una: cuánto llevás hecho hoy y el tiempo estimado', 3200)
  await cap(p, 'Mañana, la semana y más adelante se abren al tocarlos', 800)
  const g = p.locator('[data-board="Garabato"]')
  await g.locator('button[aria-expanded]', { hasText: /^Mañana/ }).click(); await wait(p, 1400)
  await g.locator('button[aria-expanded]', { hasText: /^Esta semana/ }).click(); await wait(p, 2000)
  await g.locator('button[aria-expanded]', { hasText: /^Mañana/ }).click(); await wait(p, 200)
  await g.locator('button[aria-expanded]', { hasText: /^Esta semana/ }).click(); await wait(p, 700)
  await cap(p, 'Con el "+" agregás una tarea directo a esa marca', 800)
  await p.getByRole('button', { name: 'Nueva tarea en Psico Marti' }).click(); await wait(p, 2200)
  await dlg.getByRole('button', { name: 'Cancelar' }).click(); await wait(p, 600)
  await cap(p, '"Por horario" vuelve a la lista de antes', 600)
  await p.getByRole('button', { name: 'Por horario' }).click(); await wait(p, 2200)
  await p.getByRole('button', { name: 'Por marca' }).click(); await wait(p, 800)

  // 2) Resumen
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 800)
  await cap(p, '2. El resumen del día ahora es una franja finita', 3200)
  await cap(p, 'Y se puede ocultar en Configuración', 600)
  await p.goto(BASE + '/config'); await wait(p, 1200)
  await center(p.getByText('Resumen del día en el panel')); await wait(p, 1200)
  await p.getByRole('button', { name: 'Ocultar', exact: true }).click(); await wait(p, 1000)
  await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 400); await clean(p)
  await cap(p, 'Panel sin números', 2600)
  await p.goto(BASE + '/config'); await wait(p, 800); await p.getByRole('button', { name: 'Mostrar', exact: true }).click(); await wait(p, 300)

  // 3) Postergadas
  await p.goto(BASE + '/tareas'); await wait(p, 1200)
  await cap(p, '3. Postergadas: queda anotado cada vez que pasás para adelante algo que ya te tocaba', 3600)
  await cap(p, 'Por ejemplo, paso esta tarea de hoy a mañana…', 800)
  await p.getByText('Pasar propuesta de enero').first().click(); await wait(p, 1200)
  await dlg.getByRole('button', { name: 'Mañana', exact: true }).click(); await wait(p, 800)
  await dlg.getByRole('button', { name: 'Guardar' }).click(); await wait(p, 1200)
  await center(p.locator('[data-task-row]').filter({ hasText: 'Pasar propuesta de enero' }).first()); await wait(p, 600)
  await cap(p, '…y ahora dice "Postergada 1 vez"', 3000)
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 600)
  await cap(p, '"Postergadas" te muestra las que más venís moviendo', 800)
  await p.getByRole('button', { name: /Postergadas · / }).click(); await wait(p, 3800)
  await p.getByRole('button', { name: /Postergadas · / }).click(); await wait(p, 400)

  // 4) Recordatorios
  await cap(p, '4. Recordatorios: una sola línea', 600)
  await p.getByText('Terminar reportes').first().click(); await wait(p, 1200)
  const line = dlg.getByRole('button', { name: /Recordatorios:/ }); await center(line); await wait(p, 2200)
  await cap(p, '"Cambiar" muestra las opciones; "Ninguno" los saca de esa tarea', 600)
  await line.click(); await wait(p, 2000)
  await dlg.getByRole('button', { name: /^Listo/ }).click(); await wait(p, 900)
  await dlg.getByRole('button', { name: 'Cancelar' }).click(); await wait(p, 600)

  // 5) Portada de reels
  await p.goto(BASE + `/espacio/${oneBox}`); await wait(p, 1400)
  await p.getByRole('button', { name: 'Grilla' }).first().click(); await wait(p, 900)
  await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 600)
  await cap(p, '5. Portada de los reels: si tiene link de Drive usa la miniatura (simulada: Drive no está disponible en mi entorno de prueba)', 4600)
  await cap(p, 'Y si no, elegís un cuadro del video', 600)
  await p.locator('button[title="Día libre con la de Marketing"]').click(); await wait(p, 1200)
  const pick = dlg.getByRole('button', { name: /Cuadro del video/ }); await center(pick); await wait(p, 1000)
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), pick.click()])
  await fc.setFiles(process.env.VIDEO); await wait(p, 900)
  const slider = dlg.getByRole('slider', { name: 'Momento del video' })
  await p.waitForFunction(() => { const r = document.querySelector('input[aria-label="Momento del video"]'); return r && !r.disabled }, null, { timeout: 10000 })
  await center(slider); await wait(p, 600)
  const setV = (v) => slider.evaluate((r, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(r, String(v)); r.dispatchEvent(new Event('input', { bubbles: true })) }, v)
  for (let v = 0; v <= 7.2; v += 0.3) { await setV(v.toFixed(2)); await wait(p, 100) }
  for (let v = 7.2; v >= 4.2; v -= 0.3) { await setV(v.toFixed(2)); await wait(p, 100) }
  await wait(p, 700)
  await cap(p, '"Usar como portada" (se guarda solo la imagen)', 800)
  await dlg.getByRole('button', { name: 'Usar como portada' }).click()
  await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 }); await wait(p, 1200)
  await dlg.getByRole('button', { name: 'Guardar' }).click(); await wait(p, 1000)
  await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 400)
  await cap(p, 'El feed ya no se ve vacío', 2800)

  // 6) Descargar
  await cap(p, '6. Descargar tus diseños', 500)
  await p.locator('button[title="Tips para regalar"]').click(); await wait(p, 1200)
  const d1 = dlg.getByRole('button', { name: 'Descargar imagen 1' }); await center(d1); await wait(p, 600)
  await d1.hover(); await wait(p, 1400)
  await cap(p, 'Cada imagen tiene su botón; en los carruseles, "Descargar todas"', 600)
  await d1.click(); await wait(p, 2200)
  await dlg.getByRole('button', { name: /Descargar todas/ }).click(); await wait(p, 2400)
  await dlg.getByRole('button', { name: 'Cancelar' }).click(); await wait(p, 600)

  // 7) Drive
  await cap(p, '7. Si la vista previa del video no carga…', 500)
  await p.locator('button[title="Abriendo paquetes"]').click(); await wait(p, 1200)
  await center(dlg.getByRole('link', { name: 'Abrir en Drive' })); await wait(p, 900)
  await cap(p, '…"Abrir en Drive" y cómo compartir el link para que se vea', 3800)
  await dlg.getByRole('button', { name: 'Cancelar' }).click(); await wait(p, 600)
  await cap(p, ''); await wait(p, 400)
  console.log('compu', await stop()); await ctx.close(); await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
