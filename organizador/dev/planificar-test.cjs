// Fechas especiales, copiar el mes anterior, ficha de marca y corrector
const { chromium } = require('playwright'); const path = require('path')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT || '/tmp'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FALLA', m); if (!c) fails++ }
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  await ctx.clock.setFixedTime(new Date('2026-12-02T12:00:00-03:00')) // copiar el mes necesita días por delante
  const p = await ctx.newPage()
  const errs = []; p.on('pageerror', (e) => errs.push(e.message))
  await p.goto(BASE + '/login'); await p.getByText('Crear cuenta').last().click(); await p.getByPlaceholder('Tu nombre').fill('Aracely')
  await p.getByPlaceholder('Correo').fill(`plan${Date.now()}@test.dev`); await p.getByPlaceholder('Contraseña').fill('secreto123')
  await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByText(/, Aracely/).waitFor(); await p.waitForTimeout(1200)
  // piezas del mes anterior de Psico Marti (2 reels y 1 carrusel)
  const info = await p.evaluate(async () => {
    const s = await import('/src/lib/store.ts'); const sp = s.useStore.getState().spaces.find((x) => x.name === 'Psico Marti')
    const d = new Date(); const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1); const pm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`
    await s.savePiece({ space_id: sp.id, title: 'Reel A', type: 'reel', publish_date: pm + '-03', publish_time: '19:00', copy: 'texto', status: 'publicado' })
    await s.savePiece({ space_id: sp.id, title: 'Reel B', type: 'reel', publish_date: pm + '-17' })
    await s.savePiece({ space_id: sp.id, title: 'Carrusel C', type: 'carrusel', publish_date: pm + '-10', approval: 'aprobado' })
    return { id: sp.id, month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
  })
  // 1) fechas especiales en el calendario editorial
  await p.goto(BASE + '/editorial'); await p.waitForTimeout(1200)
  ok(await p.getByRole('region', { name: 'Fechas especiales' }).isVisible(), '"Se vienen" visible en Contenido')
  await p.getByRole('button', { name: 'Calendario', exact: true }).click(); await p.waitForTimeout(500)
  ok(await p.getByText('Navidad', { exact: true }).first().isVisible().catch(() => false) || await p.locator('[title*="Navidad"]').count() > 0, 'Navidad marcada en el calendario de diciembre')
  await p.screenshot({ path: path.join(OUT, 'p-fechas.png') })
  await p.getByRole('button', { name: /Planificar Navidad/ }).first().click(); await p.waitForTimeout(700)
  ok(await p.getByRole('dialog').locator('input[type=date]').first().inputValue() === `${info.month.slice(0, 4)}-12-25` && await p.getByRole('dialog').getByPlaceholder('Título o tema').inputValue() === 'Navidad', 'Planificar abre la pieza con fecha 25/12 y título')
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.getByRole('dialog').isVisible().catch(() => false)) { p.once('dialog', (x) => x.accept()); await p.keyboard.press('Escape') }
  await p.waitForTimeout(400)
  // 1b) también en Mi agenda: calendario y detalle del día
  await p.goto(BASE + `/agenda?d=${info.month.slice(0, 4)}-12-24`); await p.waitForTimeout(1200)
  ok(await p.locator('[title*="Nochebuena"]').first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'Mi agenda: Nochebuena marcada en el calendario')
  ok(await p.locator('#dia-detalle').getByText('Nochebuena').waitFor({ timeout: 8000 }).then(() => true, () => false), 'Mi agenda: el detalle del 24 dice Nochebuena')
  await p.screenshot({ path: path.join(OUT, 'p-agenda.png') })
  // 2) ficha de marca
  await p.goto(BASE + `/espacio/${info.id}`); await p.waitForTimeout(1500)
  await p.getByRole('button', { name: 'Completar' }).click(); await p.waitForTimeout(500)
  const dlg = p.getByRole('dialog')
  await dlg.getByLabel('Código del color').fill('#14b8a6'); await dlg.getByRole('button', { name: 'Agregar', exact: true }).click()
  await dlg.getByLabel('Código del color').fill('#3b82f6'); await dlg.getByRole('button', { name: 'Agregar', exact: true }).click()
  await dlg.getByPlaceholder(/Poppins/).fill('Poppins y Lora')
  await dlg.getByPlaceholder(/cercano/).fill('Cálido y cercano, sin tecnicismos')
  await dlg.getByPlaceholder(/#odontologia/).fill('#saludmental #psicologia')
  await dlg.getByRole('button', { name: 'Agregar link' }).click(); await dlg.getByLabel('Nombre del link').fill('Canva'); await dlg.getByLabel('Dirección del link').fill('canva.com/design/abc')
  await dlg.getByRole('button', { name: 'Agregar fecha' }).click(); await dlg.getByLabel('Día').fill(`2026-${info.month.slice(5)}-20`); await dlg.getByLabel('Nombre de la fecha').fill('Aniversario consultorio')
  await p.screenshot({ path: path.join(OUT, 'p-ficha-editar.png') })
  await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.getByText('Ficha de marca guardada').waitFor()
  const brand = await p.evaluate(async (id) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().spaces.find((x) => x.id === id).brand }, info.id)
  ok(brand.colors.length === 2 && brand.links[0].url === 'https://canva.com/design/abc' && brand.dates[0].label === 'Aniversario consultorio', 'ficha guardada (colores, link con https, fecha propia)')
  ok(await p.getByRole('button', { name: 'Copiar color #14b8a6' }).isVisible(), 'la ficha muestra los colores para copiar')
  ok(await p.getByText(/Aniversario consultorio \(Psico Marti\)/).first().isVisible().catch(() => false), 'la fecha propia aparece en "Se vienen" o el calendario')
  // 3) copiar mes anterior
  await p.getByRole('button', { name: 'Copiar mes anterior' }).click(); await p.waitForTimeout(500)
  await p.screenshot({ path: path.join(OUT, 'p-copiar.png') })
  await p.getByRole('dialog').getByRole('button', { name: /Crear 3 piezas/ }).click(); await p.getByText(/3 piezas creadas/).waitFor({ timeout: 10000 })
  const made = await p.evaluate(async ({ id, month }) => { const s = await import('/src/lib/store.ts'); return s.useStore.getState().pieces.filter((x) => x.space_id === id && x.publish_date?.startsWith(month)).map((x) => ({ t: x.type, d: x.publish_date, h: x.publish_time, st: x.status, ap: x.approval, copy: x.copy, title: x.title })) }, info)
  const dow = (d) => new Date(d + 'T00:00:00Z').getUTCDay()
  ok(made.length === 3 && made.filter((x) => x.t === 'reel').length === 2, 'se crean 2 reels y 1 carrusel')
  ok(made.every((x) => x.st === 'idea' && x.ap === 'sin_enviar' && !x.copy && x.title === 'Tema por definir'), 'como ideas, sin texto ni aprobación')
  const prevDows = [3, 17, 10].map((d) => dow(`${new Date(new Date().getFullYear(), new Date().getMonth() - 1, d).toISOString().slice(0, 10)}`))
  ok(made.some((x) => x.h && x.h.startsWith('19:00')), 'mantiene la hora')
  // 4) corrector
  await p.goto(BASE + '/notas'); await p.waitForTimeout(800)
  await p.getByRole('button', { name: 'Captura rápida' }).click().catch(() => {}); await p.waitForTimeout(500)
  const sc = await p.evaluate(() => [...document.querySelectorAll('[role=dialog] input, [role=dialog] textarea')].filter((e) => e.getAttribute('type') !== 'date' && e.getAttribute('type') !== 'time').every((e) => e.spellcheck && e.lang === 'es'))
  ok(sc, 'captura rápida con corrector en español')
  ok(errs.length === 0, 'sin errores de página ' + errs.slice(0, 2).join(' | '))
  console.log(fails ? `${fails} FALLAS` : 'TODO OK'); await b.close(); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
