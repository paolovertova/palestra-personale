/**
 * Trasforma la cartolina in un'immagine, ricopiando quello che si vede: gli SVG al loro posto,
 * i riquadri ([data-riquadro]) e le scritte di una riga ([data-testo]) con i caratteri dell'app.
 */
const LATO = 1080

async function daSvg(svg: SVGSVGElement, w: number, h: number): Promise<HTMLImageElement> {
  const copia = svg.cloneNode(true) as SVGSVGElement
  copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copia.setAttribute('width', String(w))
  copia.setAttribute('height', String(h))
  copia.setAttribute('color', getComputedStyle(svg).color)
  const stile = getComputedStyle(document.documentElement)
  const testo = new XMLSerializer().serializeToString(copia).replace(/var\((--[\w-]+)\)/g, (_, n: string) => stile.getPropertyValue(n).trim() || '#000')
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(testo)}`
  await img.decode()
  return img
}

export async function immagineDi(el: HTMLElement): Promise<Blob> {
  const base = el.getBoundingClientRect()
  const k = LATO / base.width
  const tela = document.createElement('canvas')
  tela.width = LATO
  tela.height = Math.round(base.height * k)
  const c = tela.getContext('2d')!
  const fondo = el.dataset.fondo ?? '#14204a'
  c.fillStyle = fondo
  c.fillRect(0, 0, tela.width, tela.height)
  c.scale(k, k)
  // le misure si prendono tutte prima: mentre si disegna la pagina può scorrere
  const pezzi = [...el.querySelectorAll<HTMLElement | SVGSVGElement>('svg, [data-riquadro], [data-testo], [data-sfuma]')].map((e) => {
    let r = e.getBoundingClientRect()
    if (e instanceof HTMLElement && e.dataset.testo !== undefined) {
      const riga = document.createRange()
      riga.selectNodeContents(e)
      r = riga.getBoundingClientRect()
    }
    return { e, x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }
  })
  for (const { e, x, y, w, h } of pezzi) {
    if (!w || !h) continue
    const st = getComputedStyle(e)
    c.globalAlpha = 1
    if (e instanceof SVGSVGElement) {
      const img = await daSvg(e, Math.round(w * k), Math.round(h * k))
      c.globalAlpha = Number(st.opacity)
      c.drawImage(img, x, y, w, h)
    } else if (e.dataset.sfuma !== undefined) {
      const s = c.createLinearGradient(0, y, 0, y + h)
      s.addColorStop(0, `${fondo}00`)
      s.addColorStop(1, fondo)
      c.fillStyle = s
      c.fillRect(x, y, w, h + 1)
    } else if (e.dataset.riquadro !== undefined) {
      c.fillStyle = st.backgroundColor
      c.beginPath()
      c.roundRect(x, y, w, h, Math.min(parseFloat(st.borderTopLeftRadius) || 0, w / 2, h / 2))
      c.fill()
    } else {
      const testo = e.textContent ?? ''
      c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`
      if ('letterSpacing' in c) c.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing
      c.fillStyle = st.color
      const m = c.measureText(testo)
      c.fillText(testo, x, y + h / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2, base.width - x - 16)
    }
  }
  return new Promise((ok, no) => tela.toBlob((b) => (b ? ok(b) : no(new Error('immagine vuota'))), 'image/png'))
}

/** Apre «Condividi» del telefono (da lì si salva tra le foto o si manda); se non c'è, scarica il file. */
export async function condividi(blob: Blob, nome: string) {
  const file = new File([blob], nome, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
