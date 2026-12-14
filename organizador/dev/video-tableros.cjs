// Video de los tableros por marca (compu y celular).
// Uso: OUT=<carpeta> xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-tableros.cjs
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
  const cap = async (p, t, ms = 0) => { if (t) console.log('  escena:', t.slice(0, 50)); await p.evaluate((t) => window.__cap(t), t); if (ms) await wait(p, ms) }
  const K = (n) => key(new Date(Date.now() + n * 86400000))
  const clean = async (p) => { for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await wait(p, 250) } await p.evaluate(() => document.querySelectorAll('[aria-label="Ocultar"]').forEach((x) => x.click())); await wait(p, 500) }
  let st
  {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`videot${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1200)
    await p.evaluate(async (Kd) => { const s = await import('/src/lib/store.ts'); const S = s.useStore.getState(); const sp = (n) => S.spaces.find((x) => x.name === n)?.id
      const T = [['Garabato', 'Subir búsqueda bk y subway', 0, '10:00', 30, true], ['Garabato', 'Terminar reportes', 0, '23:40', 90], ['Garabato', 'Subir horarios de bk', 0, '23:50', 20], ['Garabato', 'Subir ganadora de sorteo', 0, null, 10, true],
        ['Garabato', 'Reunión de equipo', 1, '09:00', 60], ['Garabato', 'Calendario de enero', 3, null, 120], ['Garabato', 'Informe mensual', 12, null, 90],
        ['Maga Odonto', 'Pasar propuesta de enero', 0, null, 45], ['Maga Odonto', 'Editar fotos del consultorio', -1, null, 60], ['Maga Odonto', 'Copys de la semana', 2, null, 40],
        ['Psico Marti', 'Responder brief 2027', 4, null, 30], ['Psico Marti', 'Planificar campaña', 15, null, 60], ['One Box Courier', 'Guion del reel', 1, null, 30]]
      for (const [n, title, d, time, est, done] of T) await s.saveTask({ title, space_id: sp(n), due_date: Kd[d + 2], due_time: time, estimate_min: est, ...(done ? { status: 'done' } : {}) })
      await s.savePiece({ title: 'Grabar con la de mkt', type: 'reel', space_id: sp('One Box Courier'), publish_date: Kd[2] })
      await s.savePiece({ title: 'Promo Navidad', type: 'carrusel', space_id: sp('Maga Odonto'), publish_date: Kd[4] })
    }, [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(K))
    await wait(p, 1000); st = await ctx.storageState(); await ctx.close()
  }
  // ---------- COMPU ----------
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, storageState: st }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500); await clean(p)
    const stop = await startRec(ctx, p, 'tab-compu'); await wait(p, 500)
    await p.locator('[data-board]').first().evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' })); await p.evaluate(() => scrollBy({ top: -140, behavior: 'smooth' })); await wait(p, 1000)
    await cap(p, 'Una columna por marca, como en el ejemplo', 3200)
    await cap(p, 'Arriba: cuánto llevás hecho hoy y el tiempo estimado', 3200)
    await cap(p, 'Mañana, la semana y más adelante quedan cerrados: se abren al tocarlos', 1000)
    const g = p.locator('[data-board="Garabato"]')
    await g.locator('button[aria-expanded]', { hasText: /^Mañana/ }).click(); await wait(p, 1600)
    await g.locator('button[aria-expanded]', { hasText: /^Esta semana/ }).click(); await wait(p, 2200)
    await g.locator('button[aria-expanded]', { hasText: /^Mañana/ }).click(); await wait(p, 300)
    await g.locator('button[aria-expanded]', { hasText: /^Esta semana/ }).click(); await wait(p, 900)
    await cap(p, 'Si una marca no tiene nada hoy, te lo dice', 3000)
    await cap(p, 'Completás tocando el círculo', 800)
    await p.locator('[data-board="Maga Odonto"]').getByRole('button', { name: 'Marcar como hecha' }).nth(1).click(); await wait(p, 2400)
    await cap(p, 'Con el "+" agregás una tarea directo a esa marca', 800)
    await p.getByRole('button', { name: 'Nueva tarea en Psico Marti' }).click(); await wait(p, 2600)
    await p.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click(); await wait(p, 700)
    await cap(p, '"Por horario" vuelve a la lista de antes', 800)
    await p.getByRole('button', { name: 'Por horario' }).click(); await wait(p, 2600)
    await p.getByRole('button', { name: 'Por marca' }).click(); await wait(p, 1200)
    await cap(p, ''); await wait(p, 300)
    console.log('compu', await stop()); await ctx.close()
  }
  // ---------- CELULAR ----------
  {
    const ctx = await b.newContext({ ...PHONE, storageState: st }); const p = await ctx.newPage()
    await p.addInitScript(overlay)
    await p.goto(BASE + '/'); await p.getByText(/, Aracely/).waitFor(); await wait(p, 1500); await clean(p)
    const stop = await startRec(ctx, p, 'tab-movil'); await wait(p, 500)
    await p.locator('[data-board]').first().evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' })); await p.evaluate(() => scrollBy({ top: -150, behavior: 'smooth' })); await wait(p, 1000)
    await cap(p, 'En el celular, un tablero debajo del otro', 3000)
    for (let i = 0; i < 6; i++) { await p.evaluate(() => scrollBy({ top: 260, behavior: 'smooth' })); await wait(p, 900) }
    await cap(p, 'Y se siguen deslizando las tareas para completar o pasar a mañana', 3200)
    await cap(p, ''); await wait(p, 300)
    console.log('movil', await stop()); await ctx.close()
  }
  await b.close()
})().catch((e) => { console.error('ERROR', e.message.split('\n')[0]); process.exit(1) })
