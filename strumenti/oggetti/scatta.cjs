/* node strumenti/oggetti/scatta.cjs [nomi…]: rifà le foto degli oggetti in public/oggetti. */
const { chromium } = require('playwright')
const { writeFileSync } = require('node:fs')
;(async () => {
  const { build } = await import('vite')
  const r = await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: __dirname + '/modelli.ts', formats: ['iife'], name: 'M' } } })
  const codice = [r].flat()[0].output[0].code
  const b = await chromium.launch()
  const nomi = process.argv.slice(2)
  const tutti = nomi
  const apri = async () => {
    const p = await b.newPage()
    p.on('pageerror', (e) => console.log(String(e)))
    await p.setContent('<body></body>')
    await p.addScriptTag({ content: codice })
    return p
  }
  const prima = await apri()
  const lista = tutti.length ? tutti : await prima.evaluate(() => window.NOMI)
  // tre alla volta
  await Promise.all(
    [prima, await apri(), await apri()].map(async (p) => {
      for (let n = lista.shift(); n; n = lista.shift()) {
        const u = await p.evaluate((x) => window.fotografa(x), n)
        writeFileSync(`${__dirname}/../../public/oggetti/${n}.webp`, Buffer.from(u.split(',')[1], 'base64'))
      }
    }),
  )
  await b.close()
})()
