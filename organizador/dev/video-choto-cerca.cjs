// Clip corto de Choto de cerca (claro y oscuro) para revisar las animaciones.
// Uso: OUT=<carpeta> xvfb-run -a -s "-screen 0 1400x2700x24" node dev/video-choto-cerca.cjs
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs')
const BASE = process.env.BASE || 'http://localhost:5174'; const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true })
;(async () => {
  const b = await chromium.launch({ headless: false, args: ['--force-device-scale-factor=3'], ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}) })
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3 }); const p = await ctx.newPage()
  await p.goto(BASE + '/dev/preview/choto.html?theme=light'); await p.waitForTimeout(1200)
  const dir = path.join(OUT, 'cerca'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir)
  const cdp = await ctx.newCDPSession(p); const frames = []
  cdp.on('Page.screencastFrame', (f) => { const file = path.join(dir, String(frames.length).padStart(6, '0') + '.jpg'); fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push({ file, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1170, maxHeight: 2532 })
  await p.waitForTimeout(8000)
  await p.goto(BASE + '/dev/preview/choto.html?theme=dark'); await p.waitForTimeout(8000)
  await cdp.send('Page.stopScreencast')
  fs.writeFileSync(path.join(OUT, 'cerca.txt'), frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, ((frames[i + 1]?.t ?? f.t + 0.5) - f.t)).toFixed(4)}`).join('\n') + `\nfile '${frames[frames.length - 1].file}'`)
  console.log(frames.length, 'cuadros'); await b.close()
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1) })
