// Video vertical (iPhone): recordatorios compactos, portada de reels y "Abrir en Drive".
// Uso: VIDEO=<clip .webm> THUMB=<.jpg> OUT=<carpeta> xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-portada.cjs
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


;(async () => {
  const b = await chromium.launch({ headless: false, args: ['--force-device-scale-factor=3'], ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const wait = (p, ms) => p.waitForTimeout(ms)
  const cap = async (p, t, ms = 0, where = 'top') => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate(([t, w]) => { window.__cap(t); const c = document.getElementById('__cap'); if (c) { c.style.top = w === 'bottom' ? 'auto' : ''; c.style.bottom = w === 'bottom' ? 'calc(var(--nav-h, 0px) + 40px)' : '' } }, [t, where]); if (ms) await wait(p, ms) }
  const scrollDlg = (p, top) => p.getByRole('dialog').evaluate((d, top) => { const sc = [...d.querySelectorAll('*')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight); sc && sc.scrollBy({ top, behavior: 'smooth' }) }, top)
  const center = async (loc) => { await loc.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })) }

  // sesión con datos de ejemplo (sin grabar)
  let st, cl
  {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`videop${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await wait(p, 300) } }
    cl = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const S = s.useStore.getState(); const c = S.spaces.find((x) => x.kind === 'cliente')
      const k = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
      for (const x of S.pieces.filter((x) => x.space_id === c.id)) await s.deletePiece?.(x.id)
      const ps = [['Promo fin de año', 'post', 1], ['Tips para regalar', 'carrusel', 2], ['Abriendo paquetes', 'reel', 3, 'https://drive.google.com/file/d/1DEMOabcXYZ/view?usp=drive_link'], ['Día libre con la de Marketing', 'reel', 4], ['Horarios de diciembre', 'post', 5], ['Detrás de escena', 'reel', 6]]
      for (const [title, type, n, video_url] of ps) await s.savePiece({ title, type, space_id: c.id, publish_date: k(n), video_url: video_url || '' })
      await s.saveTask({ title: 'Mandar presupuesto', space_id: c.id, due_date: k(0), due_time: '18:00' })
      await s.saveProfile({ task_rules: ['d:1@18:00', 'm:60'] })
      return c.id })
    await wait(p, 1200); st = await ctx.storageState(); await ctx.close()
  }

  const ctx = await b.newContext({ ...PHONE, storageState: st }); const p = await ctx.newPage()
  await p.addInitScript(overlay)
  // Drive no está disponible en este entorno: se simula la miniatura y la vista previa
  await p.route('https://drive.google.com/thumbnail**', (r) => r.fulfill({ path: process.env.THUMB, contentType: 'image/jpeg' }))
  await p.route('https://drive.google.com/file/**', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#111;color:#999;font:14px system-ui;display:grid;place-items:center;height:100vh">Vista previa de Drive</body>' }))
  await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
  const stop = await startRec(ctx, p, 'portada'); await wait(p, 600)

  // 1) recordatorios
  await cap(p, 'Pedido 1: los recordatorios ocupaban mucho lugar en las tareas', 2600)
  await p.getByText('Mandar presupuesto').first().tap(); await wait(p, 1200)
  const dlg = p.getByRole('dialog')
  const line = dlg.getByRole('button', { name: /Recordatorios:/ })
  await center(line); await wait(p, 900)
  await cap(p, 'Ahora es una sola línea', 2800)
  await cap(p, 'Si querés cambiarlos, tocá "Cambiar"', 1400)
  await line.tap(); await wait(p, 2200)
  await cap(p, '"Ninguno" quita los avisos de esta tarea', 1200)
  await dlg.getByRole('button', { name: 'Ninguno' }).tap(); await wait(p, 1800)
  await dlg.getByRole('button', { name: /^Listo/ }).tap(); await wait(p, 1600)
  await dlg.getByRole('button', { name: 'Guardar' }).tap(); await wait(p, 1200)
  await cap(p, ''); await wait(p, 300)

  // 2) portada de reels
  await p.goto(BASE + `/espacio/${cl}`); await wait(p, 1600)
  await p.getByRole('button', { name: 'Grilla' }).first().tap(); await wait(p, 1000)
  await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 600)
  await cap(p, 'Pedido 2: que los reels no se vean vacíos en el feed', 3000)
  await cap(p, 'Si el reel tiene el link de Drive, usa la miniatura del video sola (acá simulada: Drive no está disponible en mi entorno de prueba)', 5200)
  await cap(p, 'Y si no, le ponés la portada vos', 1200)
  await p.locator('button[title="Día libre con la de Marketing"]').tap(); await wait(p, 1400)
  const pick = dlg.getByRole('button', { name: /Cuadro del video/ })
  await center(pick); await wait(p, 1000)
  await cap(p, 'En los reels, el campo ahora se llama "Portada"', 2600)
  await cap(p, '"Cuadro del video": elegís el video de tu galería…', 1200)
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), pick.tap()])
  await fc.setFiles(process.env.VIDEO); await wait(p, 1200)
  const slider = dlg.getByRole('slider', { name: 'Momento del video' })
  await p.waitForFunction(() => { const r = document.querySelector('input[aria-label="Momento del video"]'); return r && !r.disabled }, null, { timeout: 10000 })
  await center(slider); await wait(p, 900)
  await cap(p, '…y movés la barra hasta el momento que querés', 600)
  const setV = (v) => slider.evaluate((r, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(r, String(v)); r.dispatchEvent(new Event('input', { bubbles: true })) }, v)
  for (let v = 0; v <= 7.2; v += 0.3) { await setV(v.toFixed(2)); await wait(p, 120) }
  for (let v = 7.2; v >= 4.2; v -= 0.3) { await setV(v.toFixed(2)); await wait(p, 120) }
  await wait(p, 1400)
  await cap(p, 'Tocás "Usar como portada" (se guarda solo la imagen, no el video)', 1400)
  await dlg.getByRole('button', { name: 'Usar como portada' }).tap()
  await dlg.locator('img[src*="/covers/"]').first().waitFor({ timeout: 15000 }); await center(dlg.locator('img[src*="/covers/"]').first()); await wait(p, 2400)
  await dlg.getByRole('button', { name: 'Guardar' }).tap(); await wait(p, 1400)
  await center(p.locator('button[title="Día libre con la de Marketing"]')); await wait(p, 600)
  await cap(p, 'Listo: el feed ya no se ve vacío', 3600)
  await cap(p, ''); await wait(p, 300)

  // 3) abrir en Drive
  await cap(p, 'Si la vista previa del video no carga…', 600)
  await p.locator('button[title="Abriendo paquetes"]').tap(); await wait(p, 1200)
  await dlg.getByRole('button', { name: /Más detalles/ }).tap(); await wait(p, 900)
  await center(dlg.getByRole('link', { name: 'Abrir en Drive' })); await wait(p, 1200)
  await cap(p, '…tenés "Abrir en Drive" y cómo compartir el link para que se vea', 4200)
  await p.goBack(); await wait(p, 900)
  await cap(p, 'Todo esto llega con el aviso de novedades', 2200)
  await cap(p, ''); await wait(p, 500)
  console.log('cuadros', await stop()); await ctx.close(); await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
