// modul/_inti/kartuteks.js — teks untuk kartu gambar (.ping, .info, .profile, .rpg, .cekfx, sambutan). Helper murni.
// Teks diubah jadi path vektor (opentype.js) lalu dirender sharp, jadi hasilnya sama di Windows/Linux
// tanpa perlu memasang font di sistem. Font: Plus Jakarta Sans (OFL) di aset/font/. Skin spreadsheet, terminal & retro memakai
// DejaVu (aset/font/LICENSE-DejaVu.txt) lewat w: 'mono' | 'monoB' | 'ui' | 'uiB'; dimuat hanya saat dipakai.
// Skin judol, guild & sim memakai Anton (meme.ttf) lewat w: 'judul'.
const path = require('path')

let fontCache = null
let opentype = null
function fonts() {
  if (fontCache) return fontCache
  opentype = require('opentype.js')
  const muat = (n) => opentype.loadSync(path.join(__dirname, '..', '..', 'aset', 'font', `PlusJakartaSans-${n}.ttf`))
  fontCache = { 400: muat('Regular'), 600: muat('SemiBold'), 700: muat('Bold'), 800: muat('ExtraBold') }
  const lain = { mono: 'DejaVuSansMono', monoB: 'DejaVuSansMono-Bold', ui: 'DejaVuSansCondensed', uiB: 'DejaVuSansCondensed-Bold' }
  for (const [kunci, berkas] of Object.entries(lain)) {
    let f = null
    Object.defineProperty(fontCache, kunci, { get: () => f || (f = opentype.loadSync(path.join(__dirname, '..', '..', 'aset', 'font', `${berkas}.ttf`))) })
  }
  // 'judul' = Anton (meme.ttf, OFL) di folder bot; berkas tidak ada = Plus Jakarta Sans ExtraBold
  let judul = null
  Object.defineProperty(fontCache, 'judul', {
    get: () => {
      if (judul) return judul
      try { judul = opentype.loadSync(path.join(__dirname, '..', '..', 'meme.ttf')) } catch { judul = fontCache[800] }
      return judul
    },
  })
  return fontCache
}

// Buang karakter yang tidak ada di font (emoji, huruf hias) supaya tidak jadi kotak kosong
const bersih = (s, f) => [...String(s)].filter((c) => f.charToGlyphIndex(c) > 0).join('').replace(/\s+/g, ' ').trim()
const lebar = (s, size, w = 400) => fonts()[w].getAdvanceWidth(s, size)

function teks(x, y, str, { size = 28, w = 400, warna = '#1F1730', rata = 'kiri', maks = 0 } = {}) {
  const f = fonts()[w]
  let s = bersih(str, f)
  if (maks && lebar(s, size, w) > maks) {
    while (s && lebar(s + '…', size, w) > maks) s = s.slice(0, -1)
    s = s.trimEnd() + '…'
  }
  const l = lebar(s, size, w)
  const x0 = rata === 'kanan' ? x - l : x
  return `<path d="${f.getPath(s, x0, y, size).toPathData(1)}" fill="${warna}"/>`
}

module.exports = { fonts, bersih, lebar, teks }
