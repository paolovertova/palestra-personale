import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { db } from './db'
import { togliAlbum } from './pulizia'

describe('togliAlbum', () => {
  it('cancella i database dell’album e lascia stare i dati dell’app', async () => {
    await db.meta.put({ chiave: 'prova', valore: 1 } as never)
    for (const nome of ['album-foto', 'cassaforte']) {
      const d = new Dexie(nome)
      d.version(1).stores({ foto: '&id' })
      await d.table('foto').put({ id: 'a' })
      d.close()
    }
    localStorage.setItem('locale:album-rimasti', '3')
    await togliAlbum()
    expect(await Dexie.exists('album-foto')).toBe(false)
    expect(await Dexie.exists('cassaforte')).toBe(false)
    expect(localStorage.getItem('locale:album-rimasti')).toBeNull()
    expect(await db.meta.get('prova')).toBeTruthy()
    await togliAlbum() // la seconda volta non c'è niente da fare
  })
})
