// Popup de novedades: aparece una vez por actualización, se guarda en la cuenta, cuentas nuevas no lo ven.
const { chromium, devices } = require('playwright')
const { execSync } = require('child_process')
const BASE = process.env.BASE || 'http://localhost:5173'
const OUT = process.env.OUT || '/tmp'
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++ }
// simula una cuenta creada antes de la actualización (vía SQL de administración)
const ageAccount = (email) => execSync(`bash dev/sql.sh "update public.profiles set created_at='2026-11-20' where id=(select id from auth.users where email='${email}')"`)
;(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {})
  const email = `novedades${Date.now()}@test.dev`
  const d = await (await b.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 2 })).newPage()
  await d.goto(BASE + '/login'); await d.getByText('Crear cuenta').last().click()
  await d.getByPlaceholder('Tu nombre').fill('Aracely'); await d.getByPlaceholder('Correo').fill(email); await d.getByPlaceholder('Contraseña').fill('secreto123')
  await d.getByRole('button', { name: 'Crear cuenta' }).click(); await d.getByText(/, Aracely/).waitFor(); await d.waitForTimeout(1800)
  ok(!(await d.getByText('Novedades en Mi Panel').isVisible()), 'cuenta nueva: no ve novedades viejas')
  ageAccount(email)
  await d.reload(); await d.getByText(/, Aracely/).waitFor()
  ok(await d.getByText('Novedades en Mi Panel').waitFor({ timeout: 6000 }).then(() => true, () => false), 'cuenta existente: aparece el popup al entrar')
  await d.waitForTimeout(800); await d.screenshot({ path: `${OUT}/novedades-compu.png` })
  // celular, misma cuenta, antes de cerrarlo en la compu → también lo ve
  const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage()
  await m.goto(BASE + '/login'); await m.getByPlaceholder('Correo').fill(email); await m.getByPlaceholder('Contraseña').fill('secreto123')
  await m.getByRole('button', { name: 'Ingresar' }).click(); await m.getByText(/, Aracely/).waitFor()
  ok(await m.getByText('Novedades en Mi Panel').waitFor({ timeout: 6000 }).then(() => true, () => false), 'celular: también aparece')
  await m.waitForTimeout(800); await m.screenshot({ path: `${OUT}/novedades-celular.png` })
  // cerrar con la X en la compu
  await d.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); await d.waitForTimeout(1200)
  ok(await d.getByRole('dialog').count() === 0, 'la ✕ lo cierra')
  await d.reload(); await d.getByText(/, Aracely/).waitFor(); await d.waitForTimeout(2000)
  ok(!(await d.getByText('Novedades en Mi Panel').isVisible()), 'al volver a entrar, no aparece más')
  await m.reload(); await m.getByText(/, Aracely/).waitFor(); await m.waitForTimeout(2000)
  ok(!(await m.getByText('Novedades en Mi Panel').isVisible()), 'cerrado en la compu → tampoco aparece en el celular (se guarda en la cuenta)')
  // releer desde Configuración
  await d.goto(BASE + '/config'); await d.getByRole('button', { name: 'Ver novedades' }).click()
  ok(await d.getByText('Novedades en Mi Panel').waitFor({ timeout: 4000 }).then(() => true, () => false), 'Configuración → "Ver novedades" lo vuelve a mostrar')
  await d.getByRole('button', { name: '¡Entendido!' }).click(); await d.waitForTimeout(500)
  await d.goto(BASE + '/'); await d.getByText(/, Aracely/).waitFor(); await d.waitForTimeout(1800)
  ok(!(await d.getByText('Novedades en Mi Panel').isVisible()), 'releerlo no lo hace reaparecer solo')
  await b.close(); console.log(fails ? `${fails} fallas` : 'TODO OK'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
