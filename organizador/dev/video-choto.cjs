// Video de Choto y el modo claro (iPhone, 1170×2532). Uso:
// EMAIL_B=<cuenta con datos> OUT=<carpeta> xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-choto.cjs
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
  const cap = async (p, t, ms = 0, where = 'top') => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate(([t, w]) => { window.__cap(t); const c = document.getElementById('__cap'); if (c) { c.style.top = w === 'bottom' ? 'auto' : (w === 'high' ? '18px' : ''); c.style.bottom = w === 'bottom' ? 'calc(var(--nav-h, 0px) + 40px)' : '' } }, [t, where]); if (ms) await wait(p, ms) }
  const prep = async (email, signup) => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.evaluate(() => localStorage.setItem('theme', 'light'))
    if (signup) { await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely') }
    await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: signup ? 'Crear cuenta' : 'Ingresar' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await wait(p, 300) } }
    const st = await ctx.storageState(); await ctx.close().catch(() => {}); return st
  }
  const toggleTheme = async (p, to) => {
    await p.getByRole('button', { name: 'Abrir menú' }).tap(); await wait(p, 900)
    await p.locator('aside.absolute').getByRole('button', { name: to === 'dark' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro' }).tap(); await wait(p, 1300)
    await p.locator('aside.absolute').getByRole('button', { name: 'Cerrar menú' }).tap(); await wait(p, 700)
  }
  const stA = await prep(`videoc${Date.now()}@test.dev`, true)
  const stB = await prep(process.env.EMAIL_B, false)

  // ---------- Parte 1: primer plano de las animaciones, claro y oscuro (SKIP_CERCA=1 la saltea) ----------
  if (!process.env.SKIP_CERCA) {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage(); await p.addInitScript(overlay)
    await p.goto(BASE + '/dev/preview/choto.html?theme=light'); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'c1'); await wait(p, 500)
    await cap(p, '🐾 Choto de cerca, en modo claro', 6500, 'high')
    await cap(p, ''); await p.goto(BASE + '/dev/preview/choto.html?theme=dark'); await wait(p, 600)
    await cap(p, '🌙 Y en modo oscuro', 5500, 'high')
    await cap(p, ''); await wait(p, 300)
    console.log('c1', await stop(), 'cuadros'); await ctx.close().catch(() => {})
  }

  // ---------- Parte 2: la app en modo claro (cuenta sin tareas) ----------
  {
    const ctx = await b.newContext({ ...PHONE, storageState: stA }); const p = await ctx.newPage(); await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'c2'); await wait(p, 500)
    await cap(p, '☀️ La app en modo claro, con la frase del día', 3600)
    await cap(p, '🐾 Día libre: Choto duerme la siesta', 600)
    await p.getByRole('img', { name: 'Choto durmiendo la siesta' }).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await wait(p, 5800)
    await cap(p, '🌙 Cambiás de tema desde el menú (sol / luna)', 400)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 600)
    await toggleTheme(p, 'dark')
    await p.getByRole('img', { name: 'Choto durmiendo la siesta' }).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await cap(p, 'Choto durmiendo, en modo oscuro', 4200)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 500)
    await cap(p, '☀️ Volvemos al modo claro', 300); await toggleTheme(p, 'light')
    await cap(p, '🐾 Sorpresa: tocá 5 veces el logo del menú', 500)
    await p.getByRole('button', { name: 'Abrir menú' }).tap(); await wait(p, 1100)
    const logo = p.locator('aside.absolute .cursor-pointer').first()
    for (let i = 0; i < 5; i++) { await logo.tap(); await wait(p, 230) }
    await wait(p, 5200); await cap(p, ''); await wait(p, 300)
    console.log('c2', await stop(), 'cuadros'); await ctx.close().catch(() => {})
  }

  // ---------- Parte 3: festejo en claro y en oscuro (cuenta con datos) ----------
  {
    const ctx = await b.newContext({ ...PHONE, storageState: stB }); const p = await ctx.newPage(); await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'c3'); await wait(p, 500)
    await cap(p, '✅ Completá lo de hoy tocando el círculo', 2200)
    const T = key(new Date())
    const todo = await p.evaluate(async (T) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().tasks.filter((t) => t.due_date === T && t.status !== 'done' && !t.is_meeting).map((t) => t.title) }, T)
    const row = (title) => p.locator('div').filter({ has: p.getByText(title, { exact: true }) }).filter({ has: p.locator('[aria-pressed]') }).last()
    for (const [i, title] of todo.entries()) {
      await row(title).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await wait(p, 800)
      if (i === todo.length - 1) await cap(p, 'La última del día…', 800)
      await row(title).getByRole('button', { name: 'Marcar como hecha' }).tap(); await wait(p, i === todo.length - 1 ? 300 : 1000)
    }
    await cap(p, '🎉 Choto contento festeja con vos (modo claro)', 5800)
    await cap(p, '🌙 Lo mismo en modo oscuro', 300)
    await toggleTheme(p, 'dark')
    const last = todo[todo.length - 1]
    await row(last).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await wait(p, 900)
    await row(last).getByRole('button', { name: 'Marcar pendiente' }).tap(); await wait(p, 1200)
    await cap(p, 'Completamos otra vez la última…', 700)
    await row(last).getByRole('button', { name: 'Marcar como hecha' }).tap(); await wait(p, 300)
    await cap(p, '🎉 Choto festeja también en modo oscuro', 5800)
    await cap(p, '¡Listo! 🐾', 1800)
    console.log('c3', await stop(), 'cuadros'); await ctx.close().catch(() => {})
  }
  await b.close(); console.log('ok')
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
