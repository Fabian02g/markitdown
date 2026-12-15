// Video del visor de imágenes (celular y compu) y la aclaración de la portada.
// Uso: SEG=celu|compu VIDEO=<clip .webm> IMG1=<png> IMG2=<png> OUT=<carpeta> xvfb-run -a -s "-screen 0 2400x2700x24" node dev/video-visor.cjs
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
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, ...(process.env.SEG === 'celu' ? { maxWidth: 1170, maxHeight: 2532 } : { maxWidth: 2160, maxHeight: 1350 }) })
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
  const b = await chromium.launch({ headless: false, ...(process.env.SEG === 'celu' ? { args: ['--force-device-scale-factor=3'] } : {}), ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const wait = (p, ms) => p.waitForTimeout(ms)
  const cap = async (p, t, ms = 0) => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate((t) => window.__cap(t), t); if (ms) await wait(p, ms) }
  const center = async (loc) => { await loc.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })) }
  const DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 }
  const clean = async (p) => { for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await wait(p, 250) } await p.evaluate(() => document.querySelectorAll('[aria-label="Ocultar"]').forEach((x) => x.click())); await wait(p, 500) }
  // cuenta con un carrusel de 2 imágenes y un reel
  let st
  {
    const ctx = await b.newContext(DESK); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`videovisor${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const ob = s.useStore.getState().spaces.find((x) => x.name === 'One Box Courier').id
      const r = await s.savePiece({ title: 'Tips para regalar', type: 'carrusel', space_id: ob }); await s.savePiece({ title: 'Abriendo paquetes', type: 'reel', space_id: ob })
      s.openModal({ type: 'piece', id: r.id }) })
    await wait(p, 800); const dlg = p.getByRole('dialog')
    await dlg.locator('input[type=file][accept="image/*"]').setInputFiles([process.env.IMG1, process.env.IMG2])
    await dlg.locator('img[src*="/covers/"]').nth(1).waitFor({ timeout: 15000 }); await dlg.getByRole('button', { name: 'Guardar' }).click(); await wait(p, 1500)
    st = await ctx.storageState(); await ctx.close()
  }
  const open = (p, t) => p.evaluate(async (t) => { const s = await import('/src/lib/store.ts'); s.openModal({ type: 'piece', id: s.useStore.getState().pieces.find((x) => x.title === t).id }) }, t)
  const viewer = (p) => p.getByRole('dialog', { name: /^Imagen \d de/ })

  // ---------- Celular ----------
  if (process.env.SEG !== 'compu') {
    const ctx = await b.newContext({ ...PHONE, storageState: st }); const p = await ctx.newPage(); await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200); await clean(p)
    const cdp = await ctx.newCDPSession(p)
    const swipe = async (x0, x1, y) => {
      await p.evaluate(async ({ x0, x1, y }) => { const el = document.querySelector('[aria-label^="Imagen "][role=dialog] img').parentElement
        const T = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y })
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [T(x0)], changedTouches: [T(x0)] }))
        await new Promise((r) => setTimeout(r, 220))
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [T(x1)] })) }, { x0, x1, y })
    }
    const stop = await startRec(ctx, p, 'visor-celu'); await wait(p, 400)
    await open(p, 'Tips para regalar'); await wait(p, 1000)
    const dlg = p.getByRole('dialog').first()
    const t1 = dlg.getByRole('button', { name: 'Ver imagen 1 en grande' }); await center(t1); await wait(p, 900)
    await cap(p, 'Tocá la imagen para verla en grande', 1800)
    await t1.tap(); await wait(p, 600); await cap(p, ''); await wait(p, 1600)
    await cap(p, 'Deslizá para ver la siguiente', 1200)
    await swipe(320, 70, 420); await wait(p, 1600); await swipe(70, 320, 420); await wait(p, 1200)
    await cap(p, 'Tocá la imagen para acercar y ver detalles', 1400)
    const im = viewer(p).locator('img'); const bb = await im.boundingBox()
    await im.tap({ position: { x: bb.width * 0.5, y: bb.height * 0.35 } }); await wait(p, 900); await cap(p, ''); await wait(p, 600)
    await viewer(p).locator('img').evaluate((e) => e.parentElement.scrollBy({ top: 140, left: 60, behavior: 'smooth' })); await wait(p, 1800)
    await cap(p, 'Tocá otra vez para alejar', 1000); await viewer(p).locator('img').tap(); await wait(p, 1400)
    await cap(p, 'También podés descargarla desde acá', 2200)
    await cap(p, 'Con la X volvés a la pieza', 900)
    await viewer(p).getByRole('button', { name: 'Cerrar imagen' }).tap(); await wait(p, 1200)
    await cap(p, 'Los botones de descargar y quitar siguen en cada imagen', 2600)
    await dlg.getByRole('button', { name: 'Cancelar' }).tap(); await wait(p, 700)
    // portada de reel
    await open(p, 'Abriendo paquetes'); await wait(p, 1000)
    const fp = dlg.getByRole('button', { name: 'Cuadro del video' }); await center(fp); await wait(p, 900)
    await cap(p, 'Portada de reels: ahora aclara que el video no se sube', 3200)
    await dlg.locator('input[type=file][accept="video/*"]').setInputFiles(process.env.VIDEO); await wait(p, 900)
    await center(dlg.getByRole('button', { name: 'Usar como portada' })); await wait(p, 900)
    await dlg.getByLabel('Momento del video').fill('2'); await wait(p, 600)
    await cap(p, 'Elegís el video solo para sacar la foto: se guarda únicamente la imagen', 3600)
    await cap(p, ''); await wait(p, 300)
    console.log('celu', await stop()); await ctx.close()
  }
  // ---------- Compu ----------
  if (process.env.SEG !== 'celu') {
    const ctx = await b.newContext({ ...DESK, storageState: st }); const p = await ctx.newPage(); await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200); await clean(p)
    const stop = await startRec(ctx, p, 'visor-compu'); await wait(p, 400)
    await open(p, 'Tips para regalar'); await wait(p, 1000)
    const dlg = p.getByRole('dialog').first()
    const t1 = dlg.getByRole('button', { name: 'Ver imagen 1 en grande' }); await center(t1); await wait(p, 700)
    await cap(p, 'En la compu: clic en la imagen para verla en grande', 1200)
    await t1.hover(); await wait(p, 500); await t1.click(); await wait(p, 600); await cap(p, ''); await wait(p, 1400)
    await cap(p, 'Flechas para pasar (también con el teclado)', 900)
    const nx = viewer(p).getByRole('button', { name: 'Imagen siguiente' }); await nx.hover(); await wait(p, 400); await nx.click(); await wait(p, 1600)
    await viewer(p).getByRole('button', { name: 'Imagen anterior' }).click(); await wait(p, 1000)
    await cap(p, 'Clic en la imagen para acercar', 800)
    const im = viewer(p).locator('img'); const bb = await im.boundingBox()
    await p.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height * 0.3, { steps: 8 }); await wait(p, 300)
    await p.mouse.click(bb.x + bb.width * 0.5, bb.y + bb.height * 0.3); await wait(p, 600); await cap(p, ''); await wait(p, 600)
    await p.mouse.wheel(0, 300); await wait(p, 1600)
    await viewer(p).getByRole('button', { name: 'Alejar' }).click(); await wait(p, 1000)
    await cap(p, 'Escape o clic afuera para cerrar', 1600)
    await p.keyboard.press('Escape'); await wait(p, 1400)
    await cap(p, ''); await wait(p, 300)
    console.log('compu', await stop()); await ctx.close()
  }
  await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
