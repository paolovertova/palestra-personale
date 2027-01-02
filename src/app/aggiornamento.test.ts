import { expect, it } from 'vitest'
import { fileDellaVersione } from './aggiornamento'

it('dalla lista del service worker prende solo i file con l’impronta nel nome', () => {
  const sw = 'e.precacheAndRoute([{url:"index.html",revision:"ee46"},{url:"assets/index-A1.js",revision:null},{url:"assets/Corsa-B2.js",revision:null}],{})'
  expect(fileDellaVersione(sw)).toEqual(['assets/index-A1.js', 'assets/Corsa-B2.js'])
  expect(fileDellaVersione('')).toEqual([])
})
