import { describe, expect, it } from 'vitest'
import { caricaCopia, cambiaCodice, cifra, codiceValido, creaAlbum, creaCopia, dbAlbum, decifra, leggiConfig, provaCodice } from './album'

const testo = (b: ArrayBuffer) => new TextDecoder().decode(b)

describe('album', () => {
  it('accetta solo codici di almeno 4 cifre', () => {
    expect(codiceValido('1234')).toBe(true)
    expect(codiceValido('123')).toBe(false)
    expect(codiceValido('12a4')).toBe(false)
  })
  it('apre solo col codice giusto, cambia codice e rimette le foto da una copia', async () => {
    const k = await creaAlbum('2468')
    const cfg = (await leggiConfig())!
    expect(await provaCodice('2468', cfg)).not.toBeNull()
    expect(await provaCodice('1111', cfg)).toBeNull()

    const foto = await cifra(k, new TextEncoder().encode('foto-di-prova'))
    const mini = await cifra(k, new TextEncoder().encode('mini'))
    await dbAlbum.foto.put({ id: 'a', aggiunta: 1, tipo: 'image/jpeg', foto, mini })
    // i dati salvati non sono leggibili in chiaro
    expect(testo(foto.dati)).not.toContain('foto-di-prova')

    const copia = await (await creaCopia()).text()
    const k2 = await cambiaCodice(k, '9999')
    expect(await provaCodice('2468', (await leggiConfig())!)).toBeNull()
    expect(testo(await decifra(k2, (await dbAlbum.foto.get('a'))!.foto))).toBe('foto-di-prova')

    await dbAlbum.foto.clear()
    await expect(caricaCopia(copia, '9999', k2)).rejects.toThrow('sbagliato')
    expect(await caricaCopia(copia, '2468', k2)).toBe(1)
    expect(testo(await decifra(k2, (await dbAlbum.foto.get('a'))!.foto))).toBe('foto-di-prova')
  })
})
