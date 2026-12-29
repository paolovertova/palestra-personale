/* node strumenti/riposo/scatta.cjs: rifà le foto di Zeus che dorme in public/riposo, una per trasformazione. */
const { chromium } = require('playwright')
const { writeFileSync } = require('node:fs')
;(async () => {
  const { build } = await import('vite')
  const r = await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: __dirname + '/zeus.ts', formats: ['iife'], name: 'M' } } })
  const b = await chromium.launch()
  const p = await b.newPage()
  p.on('pageerror', (e) => console.log(String(e)))
  await p.setContent('<body></body>')
  await p.addScriptTag({ content: [r].flat()[0].output[0].code })
  for (const n of process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3, 4]) {
    const u = await p.evaluate((x) => window.fotografa(x), n)
    writeFileSync(`${__dirname}/../../public/riposo/zeus-${n}.webp`, Buffer.from(u.split(',')[1], 'base64'))
  }
  await b.close()
})()
