// Graba un video vertical (iPhone) mostrando lo nuevo, con textos explicativos y marcas de toque.
// Uso: EMAIL_B=<cuenta con datos> OUT=<carpeta> node dev/video-novedades.cjs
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

  // ---------- preparar sesiones (sin grabar) ----------
  const prep = async (email, signup) => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login')
    if (signup) { await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely') }
    await p.getByPlaceholder('Correo').fill(email); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: signup ? 'Crear cuenta' : 'Ingresar' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    for (const n of ['Ocultar', 'Ahora no']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await wait(p, 300) } }
    const st = await ctx.storageState(); await ctx.close().catch(() => {}); return st
  }
  const stA = await prep(`videoa${Date.now()}@test.dev`, true)
  const stB = await prep(process.env.EMAIL_B, false)

  // ---------- Parte 1: frase del día y Choto durmiendo (cuenta sin tareas) ----------
  {
    const ctx = await b.newContext({ ...PHONE, storageState: stA }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.addInitScript(() => {
      const off = Number(sessionStorage.getItem('__off') || 0); if (!off) return
      const R = Date
      class D extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off) } static now() { return R.now() + off } }
      window.Date = D
    })
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'parte1'); await wait(p, 700)
    await cap(p, '✨ Frase del día: el panel te recibe con una frase distinta cada día', 3800)
    for (const [n, t] of [[1, 'Al día siguiente… otra frase'], [2, 'Y al otro… otra más (son 90, no se repiten en 3 meses)']]) {
      await cap(p, ''); await wait(p, 300)
      await p.evaluate((ms) => sessionStorage.setItem('__off', String(ms)), n * 86_400_000); await p.reload(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 900)
      await cap(p, t, 3600)
    }
    await cap(p, '🐾 Día libre: cuando no hay nada para hoy, Choto duerme la siesta', 600)
    await p.getByRole('img', { name: 'Choto durmiendo la siesta' }).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    await wait(p, 5200)
    await cap(p, '¿Preferís una frase fija? Se elige en Configuración', 400)
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await wait(p, 600)
    await p.getByRole('button', { name: 'Abrir menú' }).tap(); await wait(p, 900)
    await p.locator('aside.absolute').getByRole('link', { name: 'Configuración' }).tap(); await wait(p, 1300)
    await p.getByText('Tu propia frase (opcional)').evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await wait(p, 3800)
    await cap(p, ''); await wait(p, 500)
    console.log('parte1', await stop(), 'cuadros'); await ctx.close().catch(() => {})
  }

  // ---------- Parte 2: festejo, huellitas y mejoras del celular (cuenta con un mes cargado) ----------
  {
    const ctx = await b.newContext({ ...PHONE, storageState: stB }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500)
    const stop = await startRec(ctx, p, 'parte2'); await wait(p, 700)
    await cap(p, '✅ Completá lo de hoy tocando el círculo de cada tarea', 2600)
    // tareas de hoy sin completar (no reuniones), de a una
    const T = key(new Date())
    const todo = await p.evaluate(async (T) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().tasks.filter((t) => t.due_date === T && t.status !== 'done' && !t.is_meeting).map((t) => t.title) }, T)
    for (const [i, title] of todo.entries()) {
      const row = p.locator('div').filter({ has: p.getByText(title, { exact: true }) }).filter({ has: p.getByRole('button', { name: 'Marcar como hecha' }) }).last()
      await row.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await wait(p, 900)
      if (i === todo.length - 1) await cap(p, 'La última del día…', 900)
      await row.getByRole('button', { name: 'Marcar como hecha' }).tap(); await wait(p, i === todo.length - 1 ? 300 : 1100)
    }
    await cap(p, '🎉 ¡Choto festeja con vos cuando terminás todo lo del día!', 5600)
    await cap(p, '🐾 Sorpresa escondida: tocá 5 veces el logo del menú', 600)
    await p.getByRole('button', { name: 'Abrir menú' }).tap(); await wait(p, 1200)
    const logo = p.locator('aside.absolute .cursor-pointer').first()
    for (let i = 0; i < 5; i++) { await logo.tap(); await wait(p, 230) }
    await wait(p, 5000); await cap(p, ''); await p.keyboard.press('Escape')
    await p.locator('aside.absolute').getByRole('button', { name: 'Cerrar menú' }).tap().catch(() => {}); await wait(p, 600)

    // Mi semana
    await p.getByRole('link', { name: 'Semana' }).last().tap(); await wait(p, 1200)
    await cap(p, '📅 Mi semana: resumen en una línea y los días arriba', 3200)
    await p.evaluate(() => { const el = document.querySelector('.snap-x'); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); scrollBy({ top: -120, behavior: 'smooth' }) }); await wait(p, 1500)
    await cap(p, '✋ Mantené apretado y arrastrá para pasar algo a otro día', 800)
    const cdp = await ctx.newCDPSession(p)
    const card = p.locator('.snap-x [data-drop-id] button').filter({ hasNotText: '+' }).first()
    const bx = await card.boundingBox()
    if (bx) {
      const x0 = bx.x + 60, y0 = bx.y + bx.height / 2
      await p.evaluate(({ x, y }) => { const t = document.createElement('div'); t.className = '__tap'; t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.animationDuration = '1.2s'; document.body.appendChild(t); setTimeout(() => t.remove(), 1300) }, { x: x0, y: y0 })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); await wait(p, 450)
      for (let i = 1; i <= 30; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (335 - x0) * i / 30, y: y0 + i * 0.6 }] }); await wait(p, 28) }
      await wait(p, 700)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(p, 1800)
    }
    await cap(p, ''); await wait(p, 300)

    // Publicación
    await p.getByRole('link', { name: 'Contenido' }).last().tap(); await wait(p, 1300)
    await cap(p, '🎬 Publicación: lo de siempre arriba…', 500)
    await p.getByText('Mitos de la ansiedad').first().tap(); await wait(p, 2600)
    const dlg = p.getByRole('dialog')
    await dlg.evaluate((d) => { const sc = [...d.querySelectorAll('*')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight); sc && sc.scrollBy({ top: 420, behavior: 'smooth' }) }); await wait(p, 1600)
    await cap(p, '…y copy, links, redes y extras en "Más detalles"', 900)
    await dlg.getByRole('button', { name: /Más detalles/ }).tap(); await wait(p, 3000)
    await cap(p, '↩️ El gesto "atrás" cierra la ventana sin cambiar de página', 1600)
    await p.goBack(); await wait(p, 2000)

    // Campana
    await cap(p, '🔔 Campana de avisos: clara, con íconos y sin textos repetidos', 500, 'bottom')
    await p.getByRole('button', { name: 'Próximos recordatorios' }).tap(); await wait(p, 3600)
    // tocar afuera cierra el panel (clic en el fondo transparente que lo rodea)
    await p.evaluate(() => { const bg = [...document.querySelectorAll('div.fixed.inset-0')].find((e) => e.className.includes('z-30') && !e.children.length); bg?.click() }); await wait(p, 700)
    if (await p.getByText('Próximos avisos').isVisible().catch(() => false)) throw new Error('la campana no se cerró')
    await cap(p, ''); await wait(p, 300)

    // Captura rápida sin zoom
    await cap(p, '⌨️ Escribir ya no agranda la pantalla', 400, 'top')
    await p.getByRole('button', { name: 'Captura rápida' }).tap({ timeout: 8000 }).catch(async (e) => {
      await p.screenshot({ path: path.join(OUT, 'debug-captura.png') }); console.log('  debug:', e.message.split('\n').slice(0, 6).join(' | ')); throw e })
    await wait(p, 900)
    await p.getByRole('dialog').getByRole('textbox').first().tap(); await p.keyboard.type('Grabar reel de envíos', { delay: 70 }); await wait(p, 1800)
    await p.keyboard.press('Escape'); await wait(p, 600)
    await cap(p, '¡Listo! 🐾', 1800)
    console.log('parte2', await stop(), 'cuadros'); await ctx.close().catch(() => {})
  }
  await b.close(); console.log('ok')
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
