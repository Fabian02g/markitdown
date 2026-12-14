// Video de todos los cambios pedidos: celular (postergadas, recordatorios, portada, descargar, Drive) y compu (resumen).
// Uso: VIDEO=<clip .webm> THUMB=<.jpg> IMG1=<png> IMG2=<png> OUT=<carpeta> xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-cambios.cjs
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
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1170, maxHeight: 2532 })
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
  const b = await chromium.launch({ headless: false, args: ['--force-device-scale-factor=3'], ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const wait = (p, ms) => p.waitForTimeout(ms)
  const cap = async (p, t, ms = 0, where = 'top') => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate(([t, w]) => { window.__cap(t); const c = document.getElementById('__cap'); if (c) { c.style.top = w === 'bottom' ? 'auto' : ''; c.style.bottom = w === 'bottom' ? 'calc(var(--nav-h, 0px) + 40px)' : '' } }, [t, where]); if (ms) await wait(p, ms) }
  const center = async (loc) => { await loc.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })) }
  const k = (n) => key(new Date(Date.now() + n * 86400000))

  // ---------- datos de ejemplo (sin grabar) ----------
  const email = `videoc${Date.now()}@test.dev`
  let st, cl
  {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await wait(p, 300) } }
    cl = await p.evaluate(async (K) => { const s = await import('/src/lib/store.ts'); const S = s.useStore.getState(); const c = S.spaces.find((x) => x.kind === 'cliente')
      const ps = [['Promo fin de año', 'post', K[1]], ['Tips para regalar', 'carrusel', K[2]], ['Abriendo paquetes', 'reel', K[3], 'https://drive.google.com/file/d/1DEMOabcXYZ/view?usp=drive_link'], ['Día libre con la de Marketing', 'reel', K[4]], ['Horarios de diciembre', 'post', K[5]], ['Detrás de escena', 'reel', K[6]]]
      for (const [title, type, d, video_url] of ps) await s.savePiece({ title, type, space_id: c.id, publish_date: d, video_url: video_url || '' })
      for (const [title, d] of [['Mandar presupuesto', K[0]], ['Editar fotos de la boda', K[0]], ['Armar PDP de enero', K[0]], ['Responder mails', K[0]]]) await s.saveTask({ title, space_id: c.id, due_date: d })
      await s.saveProfile({ task_rules: ['d:1@18:00', 'm:60'] })
      return c.id }, [0, 1, 2, 3, 4, 5, 6].map(k))
    // historial de postergadas (directo en la base de datos, sin la regla automática)
    execSync(`bash dev/sql.sh "set session_replication_role = replica; update tasks t set postponed = v.n from (values ('Editar fotos de la boda', 4), ('Armar PDP de enero', 2)) v(title, n), auth.users u where t.user_id = u.id and u.email = '${email}' and t.title = v.title; set session_replication_role = origin;"`)
    // carrusel con 2 diseños subidos
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const id = s.useStore.getState().pieces.find((x) => x.title === 'Tips para regalar').id; s.openModal({ type: 'piece', id }) })
    await wait(p, 800); const dlg = p.getByRole('dialog')
    await dlg.getByRole('button', { name: /Más detalles/ }).click().catch(() => {})
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1, process.env.IMG2])
    await dlg.locator('img[src*="/covers/"]').nth(1).waitFor({ timeout: 15000 }); await dlg.getByRole('button', { name: 'Guardar' }).click(); await wait(p, 1500)
    st = await ctx.storageState(); await ctx.close()
  }

  // ---------- CELULAR ----------
  if (process.env.SOLO !== 'compu') {
    const ctx = await b.newContext({ ...PHONE, storageState: st, acceptDownloads: true }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.route('https://drive.google.com/thumbnail**', (r) => r.fulfill({ path: process.env.THUMB, contentType: 'image/jpeg' }))
    await p.route('https://drive.google.com/file/**', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#111;color:#999;font:14px system-ui;display:grid;place-items:center;height:100vh">Vista previa de Drive</body>' }))
    await p.goto(BASE + '/tareas'); await p.getByText('Mandar presupuesto').first().waitFor(); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'celular'); await wait(p, 600)
    const dlg = p.getByRole('dialog')

    // 1) Postergadas
    await cap(p, '1. Postergadas: para saber qué venís pasando para adelante', 3200)
    await cap(p, 'Deslizá una tarea de hoy hacia la izquierda para pasarla a mañana…', 800)
    const row = p.locator('[data-task-row]').filter({ hasText: 'Mandar presupuesto' }).first()
    await center(row); await wait(p, 900)
    const cdp = await ctx.newCDPSession(p); const bx = await row.boundingBox(); const y = bx.y + bx.height / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y }] })
    for (let i = 1; i <= 16; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320 - 260 * i / 16, y }] }); await wait(p, 30) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(p, 1800)
    await center(p.locator('[data-task-row]').filter({ hasText: 'Mandar presupuesto' }).first()); await wait(p, 600)
    await cap(p, '…y queda anotado: "Postergada 1 vez"', 3400)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 700)
    await cap(p, 'Arriba, "Postergadas" te muestra las que más venís moviendo', 1400)
    await p.getByRole('button', { name: /Postergadas · / }).tap(); await wait(p, 4200)
    await cap(p, 'Desde la segunda vez se marca en amarillo. Es solo un dato, sin retos', 3600)
    await p.getByRole('button', { name: /Postergadas · / }).tap(); await wait(p, 600)
    await cap(p, ''); await wait(p, 300)

    // 2) Recordatorios
    await cap(p, '2. Recordatorios: ahora ocupan una sola línea', 600)
    await p.getByText('Responder mails').first().tap(); await wait(p, 1200)
    const line = dlg.getByRole('button', { name: /Recordatorios:/ }); await center(line); await wait(p, 2600)
    await cap(p, 'Con "Cambiar" ves las opciones; "Ninguno" los saca de esa tarea', 900)
    await line.tap(); await wait(p, 2200)
    await dlg.getByRole('button', { name: 'Ninguno' }).tap(); await wait(p, 1400)
    await dlg.getByRole('button', { name: /^Listo/ }).tap(); await wait(p, 1400)
    await dlg.getByRole('button', { name: 'Guardar' }).tap(); await wait(p, 900)
    await cap(p, ''); await wait(p, 300)

    // 3) Portada de reels
    await p.goto(BASE + `/espacio/${cl}`); await wait(p, 1600)
    await p.getByRole('button', { name: 'Grilla' }).first().tap(); await wait(p, 900)
    await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 600)
    await cap(p, '3. Portada de los reels, para que el feed no se vea vacío', 3000)
    await cap(p, 'Si el reel tiene link de Drive, usa la miniatura del video (acá simulada: Drive no está disponible en mi entorno de prueba)', 5000)
    await cap(p, 'Y si no, elegís un cuadro del video', 1000)
    await p.locator('button[title="Día libre con la de Marketing"]').tap(); await wait(p, 1300)
    const pick = dlg.getByRole('button', { name: /Cuadro del video/ }); await center(pick); await wait(p, 1500)
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), pick.tap()])
    await fc.setFiles(process.env.VIDEO); await wait(p, 1000)
    const slider = dlg.getByRole('slider', { name: 'Momento del video' })
    await p.waitForFunction(() => { const r = document.querySelector('input[aria-label="Momento del video"]'); return r && !r.disabled }, null, { timeout: 10000 })
    await center(slider); await wait(p, 800)
    await cap(p, 'Movés la barra hasta el momento que querés…', 500)
    const setV = (v) => slider.evaluate((r, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(r, String(v)); r.dispatchEvent(new Event('input', { bubbles: true })) }, v)
    for (let v = 0; v <= 7.2; v += 0.3) { await setV(v.toFixed(2)); await wait(p, 110) }
    for (let v = 7.2; v >= 4.2; v -= 0.3) { await setV(v.toFixed(2)); await wait(p, 110) }
    await wait(p, 1000)
    await cap(p, '…y "Usar como portada" (se guarda solo la imagen)', 1200)
    await dlg.getByRole('button', { name: 'Usar como portada' }).tap()
    await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 }); await wait(p, 1600)
    await dlg.getByRole('button', { name: 'Guardar' }).tap(); await wait(p, 1200)
    await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 500)
    await cap(p, 'Listo, el feed ya no se ve vacío', 3200)
    await cap(p, ''); await wait(p, 300)

    // 4) Descargar diseños
    await cap(p, '4. Descargar tus diseños', 600)
    await p.locator('button[title="Tips para regalar"]').tap(); await wait(p, 1300)
    const d1 = dlg.getByRole('button', { name: 'Descargar imagen 1' }); await center(d1); await wait(p, 1400)
    await cap(p, 'Cada imagen tiene su botón para bajarla', 2400)
    await cap(p, 'En el iPhone se abre "Compartir" → "Guardar imagen" y va a Fotos (en esta prueba se descarga directo)', 1200)
    await d1.tap(); await wait(p, 3400)
    await cap(p, 'En los carruseles, "Descargar todas"', 1200)
    await center(dlg.getByRole('button', { name: /Descargar todas/ })); await wait(p, 600)
    await dlg.getByRole('button', { name: /Descargar todas/ }).tap(); await wait(p, 2800)
    await p.goBack(); await wait(p, 800)
    await cap(p, ''); await wait(p, 300)

    // 5) Abrir en Drive
    await cap(p, '5. Si la vista previa del video no carga…', 600)
    await p.locator('button[title="Abriendo paquetes"]').tap(); await wait(p, 1200)
    await dlg.getByRole('button', { name: /Más detalles/ }).tap(); await wait(p, 800)
    await center(dlg.getByRole('link', { name: 'Abrir en Drive' })); await wait(p, 1200)
    await cap(p, '…tenés "Abrir en Drive" y cómo compartir el link para que se vea', 4200)
    await p.goBack(); await wait(p, 700)
    await cap(p, ''); await wait(p, 400)
    console.log('celular', await stop(), 'cuadros'); await ctx.close()
  }

  // ---------- COMPU ----------
  {
    const DESK = { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 }
    const ctx = await b.newContext({ ...DESK, storageState: st }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
    for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await wait(p, 300) }
    await p.evaluate(() => { document.querySelectorAll('[aria-label="Ocultar"]').forEach((b) => b.click()) }); await wait(p, 500)
    const stop = await startRec(ctx, p, 'compu'); await wait(p, 500)
    await cap(p, '6. En la compu, el resumen del día ahora es una franja finita', 3800)
    await cap(p, 'Y si preferís no verlo: Configuración → "Resumen del día en el panel: Ocultar"', 1200)
    await p.goto(BASE + '/config'); await wait(p, 1500)
    await center(p.getByText('Resumen del día en el panel')); await wait(p, 1400)
    await p.getByRole('button', { name: 'Ocultar', exact: true }).click(); await wait(p, 1400)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 600)
    await p.evaluate(() => { document.querySelectorAll('[aria-label="Ocultar"]').forEach((b) => b.click()) }); await wait(p, 300)
    await cap(p, 'El panel queda sin números', 3400)
    await cap(p, ''); await wait(p, 400)
    console.log('compu', await stop(), 'cuadros'); await ctx.close()
  }
  await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
