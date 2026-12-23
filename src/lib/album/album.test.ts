import { describe, expect, it } from 'vitest'
import { caricaCopia, cambiaCodice, cifra, codiceValido, creaAlbum, creaCopia, dbAlbum, decifra, leggiConfig, provaCodice } from './album'

const testo = (b: ArrayBuffer) => new TextDecoder().decode(b)
const scrivi = (t: string) => new TextEncoder().encode(t)

describe('album', () => {
  it('accetta solo codici di almeno 4 cifre', () => {
    expect(codiceValido('1234')).toBe(true)
    expect(codiceValido('123')).toBe(false)
    expect(codiceValido('12a4')).toBe(false)
  })
  it('apre solo col codice giusto, cambia codice e rimette foto e video da una copia', async () => {
    const k = await creaAlbum('2468')
    expect(await provaCodice('2468', (await leggiConfig())!)).not.toBeNull()
    expect(await provaCodice('1111', (await leggiConfig())!)).toBeNull()

    const foto = await cifra(k, scrivi('foto-di-prova'))
    await dbAlbum.foto.put({ id: 'a', aggiunta: 1, tipo: 'image/jpeg', foto, mini: await cifra(k, scrivi('mini')) })
    await dbAlbum.foto.put({ id: 'v', aggiunta: 2, tipo: 'video/mp4', durata: 12, foto: await cifra(k, scrivi('video-di-prova')), mini: await cifra(k, scrivi('mini-v')) })
    // i dati salvati non sono leggibili in chiaro
    expect(testo(foto.dati)).not.toContain('foto-di-prova')

    const copia = await creaCopia()
    // cambiare codice non tocca le foto: la chiave delle foto resta la stessa
    const k2 = await cambiaCodice(k, '9999')
    expect(await provaCodice('2468', (await leggiConfig())!)).toBeNull()
    const kNuovo = (await provaCodice('9999', (await leggiConfig())!))!
    expect(testo(await decifra(kNuovo, (await dbAlbum.foto.get('a'))!.foto))).toBe('foto-di-prova')

    await dbAlbum.foto.clear()
    await expect(caricaCopia(copia, '9999', k2)).rejects.toThrow('sbagliato')
    expect(await caricaCopia(copia, '2468', k2)).toBe(2)
    const v = (await dbAlbum.foto.get('v'))!
    expect(v.durata).toBe(12)
    expect(testo(await decifra(kNuovo, v.foto))).toBe('video-di-prova')

    // su un album nuovo (altra chiave) la copia si cifra di nuovo
    await dbAlbum.foto.clear()
    const k3 = await creaAlbum('5555')
    expect(await caricaCopia(copia, '2468', k3)).toBe(2)
    expect(testo(await decifra(k3, (await dbAlbum.foto.get('a'))!.foto))).toBe('foto-di-prova')
  })
})
