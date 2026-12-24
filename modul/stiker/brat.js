// modul/stiker/brat.js — mesin stiker .brat / .bratvid: teks hitam di latar putih, rata kiri-kanan, blur opsional.
// Helper murni (bukan modul perintah): di-require oleh stiker/index.js. Gambar dirender ffmpeg (drawtext).
// Lebar huruf dibaca langsung dari tabel font (cmap + hmtx) supaya tata letak tidak perlu memanggil ffmpeg per kata.
const fs = require('fs')
const path = require('path')

const SISI = 512
const TEPI = 28
const BARIS = 1.08 // tinggi baris terhadap ukuran font
const UKURAN_MAKS = 190
const UKURAN_POTONG = 40 // di bawah ukuran ini, kata yang terlalu panjang dipecah daripada font terus dikecilkan
const DURASI_MAKS_MS = 10000 // batas durasi stiker animasi WhatsApp
const TAHAN_AKHIR_MS = 1500 // teks lengkap ditahan sebelum mengulang

// [file, pelebaran]: font yang tidak "narrow" dimampatkan mendatar supaya mirip Arial Narrow
function kandidatFont() {
  const win = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')
  return [
    ['brat.ttf', 1], // opsional: font pilihan sendiri di folder bot
    [path.join(win, 'ARIALN.TTF'), 1],
    [path.join(win, 'arial.ttf'), 0.82],
    ['/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Regular.ttf', 1],
    ['/System/Library/Fonts/Supplemental/Arial Narrow.ttf', 1],
    ['/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', 0.82],
    ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 0.76],
    ['meme.ttf', 1],
  ]
}

// Baca lebar tiap huruf dari file TTF/OTF
function bacaFont(buf) {
  const tabel = {}
  for (let i = 0; i < buf.readUInt16BE(4); i++) {
    const o = 12 + i * 16
    tabel[buf.toString('latin1', o, o + 4)] = buf.readUInt32BE(o + 8)
  }
  const upm = buf.readUInt16BE(tabel.head + 18)
  const jumlahMetrik = buf.readUInt16BE(tabel.hhea + 34)
  const naik = buf.readInt16BE(tabel.hhea + 4) / upm

  let sub4 = 0; let sub12 = 0
  for (let i = 0; i < buf.readUInt16BE(tabel.cmap + 2); i++) {
    const o = tabel.cmap + 4 + i * 8
    const platform = buf.readUInt16BE(o)
    if (platform !== 0 && platform !== 3) continue
    const s = tabel.cmap + buf.readUInt32BE(o + 4)
    const format = buf.readUInt16BE(s)
    if (format === 4) sub4 = s
    if (format === 12) sub12 = s
  }
  if (!sub4 && !sub12) throw new Error('cmap font tidak didukung')

  const glyph = (cp) => {
    if (sub12) {
      for (let i = 0, n = buf.readUInt32BE(sub12 + 12); i < n; i++) {
        const o = sub12 + 16 + i * 12
        if (cp >= buf.readUInt32BE(o) && cp <= buf.readUInt32BE(o + 4)) return buf.readUInt32BE(o + 8) + cp - buf.readUInt32BE(o)
      }
      return 0
    }
    if (cp > 0xffff) return 0
    const seg = buf.readUInt16BE(sub4 + 6) / 2
    for (let i = 0; i < seg; i++) {
      if (cp > buf.readUInt16BE(sub4 + 14 + i * 2)) continue
      const awal = buf.readUInt16BE(sub4 + 16 + seg * 2 + i * 2)
      if (cp < awal) return 0
      const delta = buf.readUInt16BE(sub4 + 16 + seg * 4 + i * 2)
      const posRange = sub4 + 16 + seg * 6 + i * 2
      const range = buf.readUInt16BE(posRange)
      if (!range) return (cp + delta) & 0xffff
      const g = buf.readUInt16BE(posRange + range + (cp - awal) * 2)
      return g ? (g + delta) & 0xffff : 0
    }
    return 0
  }
  const lebar = (teks) => {
    let total = 0
    for (const ch of teks) total += buf.readUInt16BE(tabel.hmtx + Math.min(glyph(ch.codePointAt(0)), jumlahMetrik - 1) * 4)
    return total / upm
  }
  return { glyph, lebar, naik }
}

let fontCache = null
function muatFont() {
  if (fontCache) return fontCache
  for (const [file, mampat] of kandidatFont()) {
    try {
      fontCache = { file, mampat, ...bacaFont(fs.readFileSync(file)) }
      return fontCache
    } catch { /* coba kandidat berikutnya */ }
  }
  throw new Error('font untuk .brat tidak ditemukan')
}

// Teks jadi daftar baris ketikan, tiap baris daftar kata. Huruf yang tidak ada di font (mis. emoji) dibuang.
function pecahTeks(teks) {
  const font = muatFont()
  let dibuang = false
  const paragraf = String(teks || '').normalize('NFC').split(/\r?\n/).map((baris) => {
    let bersih = ''
    for (const ch of baris) {
      if (/\s/.test(ch)) bersih += ' '
      else if (/[\u200B-\u200F\u2060\uFE00-\uFE0F]/.test(ch)) continue
      else if (font.glyph(ch.codePointAt(0))) bersih += ch
      else dibuang = true
    }
    return bersih.split(' ').filter(Boolean)
  }).filter((kata) => kata.length)
  return { paragraf, dibuang, jumlahKata: paragraf.reduce((n, p) => n + p.length, 0) }
}

function susunBaris(font, paragraf, ukuran, lebarKotak, potong) {
  const spasi = font.lebar(' ') * ukuran
  const baris = []
  let no = 0 // nomor urut kata asli (potongan dari satu kata panjang memakai nomor yang sama)
  for (const p of paragraf) {
    let isi = []; let pakai = 0
    const tutup = () => { if (isi.length) baris.push(isi); isi = []; pakai = 0 }
    const tambah = (kata, w, nomor) => {
      if (isi.length && pakai + spasi + w > lebarKotak) tutup()
      pakai += (isi.length ? spasi : 0) + w
      isi.push({ kata, w, no: nomor })
    }
    for (const kata of p) {
      const nomor = no++
      const w = font.lebar(kata) * ukuran
      if (w <= lebarKotak) { tambah(kata, w, nomor); continue }
      if (!potong) return null
      let bagian = ''
      for (const ch of kata) {
        if (bagian && font.lebar(bagian + ch) * ukuran > lebarKotak) {
          tambah(bagian, font.lebar(bagian) * ukuran, nomor)
          tutup()
          bagian = ch
        } else bagian += ch
      }
      tambah(bagian, font.lebar(bagian) * ukuran, nomor)
    }
    tutup()
  }
  return baris
}

// Cari ukuran font terbesar yang membuat semua teks muat di kotak
function tataLetak(paragraf) {
  const font = muatFont()
  const W = Math.round(SISI / font.mampat / 2) * 2
  const tepiX = Math.round(TEPI / font.mampat)
  const lebarKotak = W - tepiX * 2
  const tinggiKotak = SISI - TEPI * 2
  const muat = (ukuran, potong) => {
    const baris = susunBaris(font, paragraf, ukuran, lebarKotak, potong)
    return baris && baris.length * ukuran * BARIS <= tinggiKotak ? baris : null
  }
  let ukuran = UKURAN_MAKS; let baris = null
  for (; ukuran >= UKURAN_POTONG; ukuran -= 2) if ((baris = muat(ukuran, false))) break
  if (!baris) for (ukuran = UKURAN_MAKS; ukuran > 6; ukuran -= 2) if ((baris = muat(ukuran, true))) break
  if (!baris) throw new Error('teks terlalu panjang')

  const tinggiBaris = ukuran * BARIS
  const atas = (SISI - baris.length * tinggiBaris) / 2
  const kata = []
  baris.forEach((isi, i) => {
    const dasar = Math.round(atas + i * tinggiBaris + tinggiBaris / 2 + ukuran * 0.34)
    const sisa = lebarKotak - isi.reduce((n, k) => n + k.w, 0)
    const jeda = isi.length > 1 ? sisa / (isi.length - 1) : 0
    let x = tepiX
    isi.forEach((k, j) => {
      // kata terakhir ditempel ke tepi kanan lewat tw supaya rata persis (kerning ikut terhitung)
      const kanan = isi.length > 1 && j === isi.length - 1
      kata.push({ teks: k.kata, x: kanan ? `${W - tepiX}-tw` : String(Math.round(x)), dasar, no: k.no })
      x += k.w + jeda
    })
  })
  return { W, ukuran, kata }
}

// Render satu gambar 512x512 (PNG). `jalankan(args)` = pemanggil ffmpeg.
// `tata` = hasil tataLetak(); `sampai` = hanya kata ber-nomor < sampai yang digambar (posisi & ukuran tetap sama dengan teks lengkap).
async function renderPng(jalankan, prefix, tata, blur, output, sampai = Infinity) {
  const { W, ukuran, kata: semua } = tata
  const kata = semua.filter((k) => k.no < sampai)
  const fontTmp = `tmp/${prefix}.ttf` // path relatif tanpa ':' supaya aman di filter ffmpeg (Windows)
  if (!fs.existsSync(fontTmp)) fs.copyFileSync(muatFont().file, fontTmp)
  const filters = kata.map((k, i) => {
    const file = `tmp/${prefix}_k${i}.txt`
    fs.writeFileSync(file, k.teks, 'utf8')
    return `drawtext=fontfile=${fontTmp}:textfile=${file}:expansion=none:fontsize=${ukuran}:fontcolor=black:x=${k.x}:y=${k.dasar}-max_glyph_a`
  })
  filters.push(`scale=${SISI}:${SISI}:flags=lanczos`, 'format=gbrp')
  if (blur > 0) filters.push(`gblur=sigma=${blur}:steps=2`)
  await jalankan(['-y', '-v', 'error', '-f', 'lavfi', '-i', `color=c=white:s=${W}x${SISI},format=rgb24`,
    '-vf', filters.join(','), '-frames:v', '1', output])
}

async function buatBrat(jalankan, prefix, paragraf, blur, output) {
  const png = `tmp/${prefix}.png`
  await renderPng(jalankan, prefix, tataLetak(paragraf), blur, png)
  await jalankan(['-y', '-v', 'error', '-i', png, '-c:v', 'libwebp', '-lossless', '0', '-q:v', '90', output])
}

// Jeda per kata dipersingkat bila totalnya melewati batas durasi stiker
function aturWaktu(jumlahKata, jedaMs) {
  const jeda = jumlahKata > 1 ? Math.min(jedaMs, Math.floor((DURASI_MAKS_MS - TAHAN_AKHIR_MS) / (jumlahKata - 1))) : jedaMs
  return { jeda, ulangAkhir: Math.max(1, Math.floor(TAHAN_AKHIR_MS / jeda)) }
}

// Stiker animasi: tiap frame menambah satu kata di posisi akhirnya (tata letak & ukuran font dihitung sekali dari teks lengkap), frame terakhir ditahan
async function buatBratVid(jalankan, prefix, paragraf, blur, jedaMs, output, maxBytes) {
  const n = paragraf.reduce((t, p) => t + p.length, 0)
  const { jeda, ulangAkhir } = aturWaktu(n, jedaMs)
  const frame = (i) => `tmp/${prefix}_f${String(i).padStart(3, '0')}.png`
  const tata = tataLetak(paragraf)
  for (let i = 0; i < n; i++) await renderPng(jalankan, prefix, tata, blur, frame(i), i + 1)
  for (let i = 0; i < ulangAkhir - 1; i++) fs.copyFileSync(frame(n - 1), frame(n + i))
  for (const q of [80, 55, 30]) {
    await jalankan(['-y', '-v', 'error', '-framerate', `1000/${jeda}`, '-i', `tmp/${prefix}_f%03d.png`,
      '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(q), '-pix_fmt', 'yuv420p', '-loop', '0', '-an', output])
    if (fs.statSync(output).size <= maxBytes) return { jeda }
  }
  throw new Error('ukuran stiker melebihi 990 KB, kurangi jumlah kata')
}

module.exports = { pecahTeks, buatBrat, buatBratVid }
