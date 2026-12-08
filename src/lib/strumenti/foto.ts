/** Rimpicciolisce una foto (lato lungo al massimo `lato` px) e la restituisce come JPEG in data URL. */
export function comprimiFoto(file: File, lato = 900, qualita = 0.8): Promise<string> {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, lato / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      ok(c.toDataURL('image/jpeg', qualita))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      ko(new Error('Questa immagine non si apre: prova con una foto JPEG o PNG.'))
    }
    img.src = url
  })
}
