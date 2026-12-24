// Adjuntar un archivo a una tarea y responder un comentario de una pieza (se guardan de verdad en la base)
// Uso: node dev/adjuntos-test.cjs
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5174'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  for (const [name, opts] of [['compu', { viewport: { width: 1280, height: 900 } }], ['movil', devices['iPhone 13']]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
    await p.addInitScript(() => { try { localStorage.setItem('tip-gestos', '1') } catch {} })
    await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
    await p.getByPlaceholder('Correo').fill(`adj${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
    await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1200)
    for (const n of ['Ocultar', 'Ahora no', 'Entendido']) { const x = p.getByRole('button', { name: n }); while (await x.first().isVisible().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300) } }
    await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const r = await s.saveTask({ title: 'Con archivo' }); s.openModal({ type: 'task', id: r.id }) })
    await p.waitForTimeout(900); const dlg = p.getByRole('dialog')
    const more = dlg.getByRole('button', { name: /y archivos/ }); if (await more.isVisible().catch(() => false)) await more.click()
    await dlg.locator('input[type=file]').setInputFiles({ name: 'brief.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') })
    await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(3000)
    ok(await p.getByText(/No se pudo/).count() === 0, `${name}: adjuntar sin error`)
    const rows = await p.evaluate(async () => { const s = await import('/src/lib/supabase.ts'); const { data } = await s.supabase.from('attachments').select('name,task_id'); return data })
    ok(rows.length === 1 && rows[0].name === 'brief.txt', `${name}: el adjunto quedó en la base`)
    await p.reload(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(2000)
    ok(await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().attachments.length === 1 }), `${name}: sigue al recargar`)
    // responder un comentario en una pieza
    const res = await p.evaluate(async () => { const s = await import('/src/lib/store.ts'); const sp = await import('/src/lib/supabase.ts'); const cl = s.useStore.getState().spaces.find((x) => x.kind === 'cliente')
      const pc = await s.savePiece({ title: 'Post', space_id: cl.id }); const c = await s.addComment(pc, 'Respuesta de prueba'); if (c) await s.resolveComment(c)
      const { data } = await sp.supabase.from('piece_comments').select('body,resolved'); return data })
    ok(res.length === 1 && res[0].body === 'Respuesta de prueba' && res[0].resolved === true, `${name}: responder y resolver un comentario`)
    ok(errs.length === 0, `${name}: sin errores ` + errs.join(' | '))
    await ctx.close()
  }
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
