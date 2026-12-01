// Video de Choto en la compu (2880×1800), claro y oscuro. Uso:
// OUT=<carpeta> xvfb-run -a -s "-screen 0 3000x1900x24" node dev/video-web.cjs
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
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 2880, maxHeight: 1800 })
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
  const b = await chromium.launch({ headless: false, args: ['--force-device-scale-factor=2'], ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const DESK = { viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 }, deviceScaleFactor: 2 }
  const wait = (p, ms) => p.waitForTimeout(ms)
  const cap = async (p, t, ms = 0) => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate((t) => window.__cap(t), t); if (ms) await wait(p, ms) }
  // sesión nueva sin tareas, en modo claro
  const prep = await b.newContext(DESK); const q = await prep.newPage()
  await q.goto(BASE + '/login'); await q.evaluate(() => localStorage.setItem('theme', 'light'))
  await q.getByText('Crear cuenta').last().click(); await q.getByPlaceholder('Tu nombre').fill('Aracely')
  await q.getByPlaceholder('Correo').fill(`videoweb${Date.now()}@test.dev`); await q.getByPlaceholder('Contraseña').fill('secreto123')
  await q.getByRole('button', { name: 'Crear cuenta' }).click(); await q.getByText(/, Aracely/).waitFor(); await wait(q, 1200)
  for (const n of ['Ocultar', 'Ahora no']) { const x = q.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await wait(q, 300) } }
  const st = await prep.storageState(); await prep.close().catch(() => {})

  const ctx = await b.newContext({ ...DESK, storageState: st }); const p = await ctx.newPage(); await p.addInitScript(overlay)
  await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
  const stop = await startRec(ctx, p, 'web'); await wait(p, 500)
  const themeBtn = () => p.locator('aside').first().getByRole('button', { name: /Cambiar a modo/ })
  const click = async (loc) => { const bx = await loc.boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2, { steps: 12 }); await wait(p, 200); await p.mouse.down(); await p.mouse.up() }

  await cap(p, '☀️ Mi Panel en la compu, modo claro, con la frase del día', 3600)
  await cap(p, '🐾 Día libre: Choto duerme la siesta', 600)
  await p.mouse.move(560, 560, { steps: 20 }); await wait(p, 4800)
  await cap(p, '🌙 Cambiás de tema con el sol / luna del menú', 500)
  await click(themeBtn()); await wait(p, 1200)
  await cap(p, 'Choto durmiendo, en modo oscuro', 4200)
  await click(themeBtn()); await wait(p, 900)
  await cap(p, '🐾 Sorpresa: tocá 5 veces el logo del menú', 600)
  const logo = p.locator('aside .cursor-pointer').first(); const lb = await logo.boundingBox()
  await p.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2, { steps: 14 })
  for (let i = 0; i < 5; i++) { await p.mouse.down(); await p.mouse.up(); await wait(p, 200) }
  await wait(p, 5200)
  // tareas de hoy
  await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces; const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await s.saveTask({ title: 'Enviar PDP de enero', space_id: sp.find((x) => x.name === 'Psico Marti').id, due_date: k, due_time: '10:00' })
    await s.saveTask({ title: 'Editar reel limpieza dental', space_id: sp.find((x) => x.name === 'Maga Odonto').id, due_date: k, due_time: '15:00' }) })
  await cap(p, '✅ Completá lo de hoy tocando el círculo', 1800)
  const c = () => p.getByRole('button', { name: 'Marcar como hecha' }).first()
  await click(c()); await wait(p, 1200)
  await cap(p, 'La última del día…', 700); await click(c()); await wait(p, 300)
  await cap(p, '🎉 Choto contento festeja con vos (modo claro)', 5800)
  await cap(p, '🌙 Lo mismo en modo oscuro', 400); await click(themeBtn()); await wait(p, 900)
  await click(p.getByRole('button', { name: 'Marcar pendiente' }).last()); await wait(p, 1000)
  await cap(p, 'Completamos otra vez la última…', 600); await click(c()); await wait(p, 300)
  await cap(p, '🎉 Choto festeja también en modo oscuro', 5800)
  await cap(p, '¡Listo! 🐾', 1800)
  console.log('web', await stop(), 'cuadros'); await ctx.close().catch(() => {}); await b.close(); console.log('ok')
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
