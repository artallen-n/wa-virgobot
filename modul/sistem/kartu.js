// modul/sistem/kartu.js — gambar kartu .ping dan .info (PNG). Bukan modul perintah (loader hanya memuat modul/<nama>/index.js).
// Teks digambar lewat ../_inti/kartuteks.js (dipakai bersama kartu .profile).
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')

const W = 1200
const H = 800
const SISI = 456 // lebar panel kiri
const PAD = 56
const WARNA = {
  latar: '#FFFFFF', tinta: '#1F1730', redup: '#675E7A', garis: '#E8E2F1', lintasan: '#EEE8F7',
  merek: '#A478D6', merekTua: '#6D43A8', malam: '#2C1C4A', bintang: '#C9ACEC', kabut: '#B9AAD6',
  awas: '#B26B00', bahaya: '#B3261E',
}

// Rasi Virgo: [asensio rekta (jam), deklinasi (derajat), jari-jari titik]
const BINTANG = {
  nu: [11.76, 6.5, 4], beta: [11.85, 1.8, 5], eta: [12.33, -0.7, 4], gamma: [12.69, -1.4, 7], delta: [12.93, 3.4, 6],
  epsilon: [13.04, 11.0, 7], theta: [13.17, -5.5, 4], spica: [13.42, -11.2, 12], zeta: [13.58, -0.6, 6],
  tau: [14.03, 1.5, 4], v109: [14.77, 1.9, 5], iota: [14.27, -6.0, 4], mu: [14.72, -5.7, 5],
}
const RUAS = [['nu', 'beta'], ['beta', 'eta'], ['eta', 'gamma'], ['gamma', 'delta'], ['delta', 'epsilon'], ['gamma', 'theta'],
  ['theta', 'spica'], ['delta', 'zeta'], ['spica', 'zeta'], ['zeta', 'tau'], ['tau', 'v109'], ['spica', 'iota'], ['iota', 'mu']]

function rasi(x, y, l, t) {
  // Di langit, asensio rekta bertambah ke arah kiri
  const p = ([ra, dec]) => [x + ((14.77 - ra) / (14.77 - 11.76)) * l, y + ((11.0 - dec) / 22.2) * t]
  let out = ''
  for (const [a, b] of RUAS) {
    const [x1, y1] = p(BINTANG[a]); const [x2, y2] = p(BINTANG[b])
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${WARNA.merek}" stroke-width="2" opacity="0.6"/>`
  }
  for (const [nama, s] of Object.entries(BINTANG)) {
    const [cx, cy] = p(s)
    if (nama === 'spica') out += `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${WARNA.bintang}" stroke-width="1.5" opacity="0.55"/>`
    out += `<circle cx="${cx}" cy="${cy}" r="${s[2]}" fill="${nama === 'spica' ? '#FFFFFF' : WARNA.bintang}"/>`
  }
  return out
}

/**
 * data = {
 *   nama, versi, waktu,
 *   latensi: angka ms,
 *   beban: [{ label, nilai, persen (null = tanpa bar), catatan }] (4 baris),
 *   ringkas: [[label, nilai] x4]
 * }
 * Ukuran tetap 1200x800 (3:2). Info lain dikirim sebagai caption, bukan di gambar.
 */
async function buatKartuPing(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []

  // Panel kiri: identitas, rasi Virgo, latensi
  isi.push(`<rect width="${SISI}" height="${H}" fill="${WARNA.malam}"/>`)
  const nama = bersih(data.nama, fonts()[800]) || 'VirgoBot'
  isi.push(teks(PAD, 92, nama, { size: 46, w: 800, warna: '#FFFFFF', maks: SISI - PAD * 2 }))
  isi.push(teks(PAD, 130, `v${data.versi}`, { size: 22, w: 600, warna: WARNA.kabut, maks: SISI - PAD * 2 }))
  isi.push(rasi(PAD + 8, 190, SISI - PAD * 2 - 16, 240))
  const [status, titik] = data.latensi < 500 ? ['Respons lancar', '#7BE0A8']
    : data.latensi < 1500 ? ['Respons agak lambat', '#FFCB6B'] : ['Respons lambat', '#FF8F87']
  isi.push(`<circle cx="${PAD + 8}" cy="513" r="8" fill="${titik}"/>`)
  isi.push(teks(PAD + 28, 522, status, { size: 26, w: 600, warna: '#FFFFFF' }))
  const angka = String(data.latensi)
  const ukuran = angka.length > 4 ? 96 : angka.length > 3 ? 120 : 160
  isi.push(teks(PAD - 6, 672, angka, { size: ukuran, w: 800, warna: '#FFFFFF' }))
  isi.push(teks(PAD + lebar(angka, ukuran, 800) + 6, 672, 'ms', { size: 40, w: 600, warna: WARNA.bintang }))
  isi.push(teks(PAD, 716, 'Waktu kirim balasan', { size: 22, warna: WARNA.kabut }))
  isi.push(teks(PAD, 756, data.waktu, { size: 20, warna: WARNA.kabut, maks: SISI - PAD * 2 }))

  // Panel kanan: beban mesin
  const x = SISI + PAD
  const kanan = W - PAD
  const l = kanan - x
  isi.push(teks(x, 92, 'Beban mesin', { size: 34, w: 800, warna: WARNA.merekTua }))
  data.beban.forEach((b, i) => {
    const y = 160 + i * 116
    const warnaBar = b.persen >= 90 ? WARNA.bahaya : b.persen >= 75 ? WARNA.awas : WARNA.merek
    isi.push(teks(x, y, b.label, { size: 28, w: 600, maks: 280 }))
    isi.push(teks(kanan, y, b.nilai, { size: 30, w: 700, rata: 'kanan', maks: l - 300, warna: b.persen >= 90 ? WARNA.bahaya : WARNA.tinta }))
    if (b.persen !== null && b.persen !== undefined) {
      const p = Math.max(0, Math.min(100, b.persen))
      isi.push(`<rect x="${x}" y="${y + 18}" width="${l}" height="14" rx="7" fill="${WARNA.lintasan}"/>`)
      if (p > 0) isi.push(`<rect x="${x}" y="${y + 18}" width="${Math.max(14, (l * p) / 100)}" height="14" rx="7" fill="${warnaBar}"/>`)
    }
    if (b.catatan) isi.push(teks(x, y + 62, b.catatan, { size: 20, warna: WARNA.redup, maks: l }))
  })

  // Angka ringkas 2x2
  isi.push(`<rect x="${x}" y="610" width="${l}" height="2" fill="${WARNA.garis}"/>`)
  data.ringkas.forEach(([label, nilai], i) => {
    const cx = x + (i % 2) * (l / 2)
    const cy = 650 + Math.floor(i / 2) * 82
    isi.push(teks(cx, cy, label, { size: 20, warna: WARNA.redup, maks: l / 2 - 20 }))
    isi.push(teks(cx, cy + 36, nilai, { size: 30, w: 700, maks: l / 2 - 20 }))
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${WARNA.latar}"/>${isi.join('')}</svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}

// Kartu .info: warna, font, dan rasi sama dengan .ping, tetapi susunannya header lebar + kotak
const KEPALA = 260 // tinggi header
const CELAH = 20

/**
 * data = {
 *   nama, versi, waktu, privat: boolean,
 *   runtime: [[label, nilai] x4],
 *   batas: [[label, nilai] x6]
 * }
 * Ukuran 1200x800. Rincian lengkap dikirim sebagai caption.
 */
async function buatKartuInfo(data) {
  fonts()
  const sharp = require('sharp')
  const l = W - PAD * 2
  const isi = [`<rect width="${W}" height="${KEPALA}" fill="${WARNA.malam}"/>`]

  // Header: identitas di kiri, rasi Virgo di kanan
  const nama = bersih(data.nama, fonts()[800]) || 'VirgoBot'
  isi.push(teks(PAD, 98, nama, { size: 56, w: 800, warna: '#FFFFFF', maks: 640 }))
  isi.push(teks(PAD, 142, `Info bot · v${data.versi}`, { size: 24, w: 600, warna: WARNA.kabut, maks: 640 }))
  isi.push(rasi(764, 44, 372, 172))

  // Lencana mode: titik dan teks dipusatkan pada garis tengah lencana yang sama
  const mode = data.privat ? 'Mode privat' : 'Mode publik'
  const tengah = 200
  const lencana = lebar(mode, 22, 600) + 64
  const dasar = tengah + 8 // setengah tinggi huruf kapital ukuran 22
  isi.push(`<rect x="${PAD}" y="${tengah - 24}" width="${lencana}" height="48" rx="24" fill="#FFFFFF" opacity="0.12"/>`)
  isi.push(`<circle cx="${PAD + 24}" cy="${tengah}" r="7" fill="${data.privat ? '#FFCB6B' : '#7BE0A8'}"/>`)
  isi.push(teks(PAD + 42, dasar, mode, { size: 22, w: 600, warna: '#FFFFFF' }))
  isi.push(teks(PAD + lencana + 20, dasar, data.waktu, { size: 20, warna: WARNA.kabut, maks: 400 }))

  // Runtime: empat kolom sejajar
  isi.push(teks(PAD, 318, 'Runtime', { size: 30, w: 800, warna: WARNA.merekTua }))
  data.runtime.forEach(([label, nilai], i) => {
    const x = PAD + i * (l / 4)
    isi.push(teks(x, 362, label, { size: 20, warna: WARNA.redup, maks: l / 4 - CELAH }))
    isi.push(teks(x, 400, nilai, { size: 30, w: 700, maks: l / 4 - CELAH }))
  })
  isi.push(`<rect x="${PAD}" y="432" width="${l}" height="2" fill="${WARNA.garis}"/>`)

  // Batas aktif: kotak 3x2
  isi.push(teks(PAD, 486, 'Batas aktif', { size: 30, w: 800, warna: WARNA.merekTua }))
  const lk = (l - CELAH * 2) / 3
  data.batas.forEach(([label, nilai], i) => {
    const x = PAD + (i % 3) * (lk + CELAH)
    const y = 512 + Math.floor(i / 3) * (112 + CELAH)
    isi.push(`<rect x="${x}" y="${y}" width="${lk}" height="112" rx="18" fill="${WARNA.lintasan}"/>`)
    isi.push(teks(x + 24, y + 40, label, { size: 20, warna: WARNA.redup, maks: lk - 48 }))
    isi.push(teks(x + 24, y + 86, nilai, { size: 34, w: 800, maks: lk - 48 }))
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${WARNA.latar}"/>${isi.join('')}</svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}

module.exports = { buatKartuPing, buatKartuInfo, WARNA, rasi } // WARNA & rasi juga dipakai skin profil Rasi
