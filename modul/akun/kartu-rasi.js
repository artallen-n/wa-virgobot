// modul/akun/kartu-rasi.js — skin .profile "Rasi" (PNG 1600x900), super simpel mengikuti kartu .ping/.info. Bukan modul perintah.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { WARNA, rasi } = require('../sistem/kartu') // warna & rasi Virgo yang sama persis dengan .ping/.info
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const SISI = 520
const PAD = 72

async function buatKartuRasi(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const isi = []
  const terpotong = { info: [] }
  const x = SISI + PAD
  const l = W - PAD - x
  const tengah = (y, str, o) => pas(SISI / 2 - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const judul = (y, s) => teks(x, y, s, { size: 28, w: 800, warna: WARNA.merekTua })
  const garis = (y) => `<rect x="${x}" y="${y}" width="${l}" height="2" fill="${WARNA.garis}"/>`

  // ----- panel kiri: nama bot, foto, nama, rasi Virgo -----
  isi.push(`<defs><clipPath id="bulat"><circle cx="${SISI / 2}" cy="286" r="140"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="#FFFFFF"/><rect width="${SISI}" height="${H}" fill="${WARNA.malam}"/>`)
  isi.push(tengah(86, bersih(data.bot, f[800]) || 'VirgoBot', { size: 40, min: 22, maks: SISI - 96, w: 800, warna: '#FFFFFF' }))
  isi.push(`<circle cx="${SISI / 2}" cy="286" r="140" fill="${WARNA.merek}" opacity="0.35"/>`)
  const foto = await fotoBulat(sharp, data.foto, data.mati)
  isi.push(foto
    ? `<image x="${SISI / 2 - 140}" y="146" width="280" height="280" clip-path="url(#bulat)" href="${foto}"/>`
    : `<g clip-path="url(#bulat)">${ikon('user', SISI / 2 - 122, 181, 244, WARNA.bintang)}</g>`)
  isi.push(tengah(496, data.nama || 'Pengguna', { size: 44, min: 26, maks: SISI - 80, w: 800, warna: '#FFFFFF' }))
  if (data.mati) isi.push(tengah(540, 'Almarhum', { size: 26, min: 26, maks: 300, w: 600, warna: WARNA.kabut }))
  isi.push(`<g opacity="${data.mati ? 0.35 : 1}">${rasi(80, 590, SISI - 160, 240)}</g>`)

  // ----- panel kanan: level, isian, medali, bio -----
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const xp = adaBatas ? `${angka(data.xp)} / ${angka(data.xpNaik)} XP` : `${angka(data.xp)} XP`
  isi.push(pas(x, 100, `Level ${data.level}`, { size: 52, min: 24, maks: 360, w: 800, warna: WARNA.tinta }))
  isi.push(pas(x + l - Math.min(500, lebar(xp, 26, 600)), 98, xp, { size: 26, min: 16, maks: 500, w: 600, warna: WARNA.redup }))
  isi.push(`<rect x="${x}" y="122" width="${l}" height="14" rx="7" fill="${WARNA.lintasan}"/>`)
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    if (p > 0) isi.push(`<rect x="${x}" y="122" width="${Math.max(14, l * p)}" height="14" rx="7" fill="${WARNA.merek}"/>`)
  }

  const info = data.info.slice(0, 9)
  info.forEach((it, i) => {
    const cx = x + (i % 3) * (l / 3)
    const cy = 194 + Math.floor(i / 3) * 90
    const maks = l / 3 - 20
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 18, 700) > maks) terpotong.info.push({ label: it.label, nilai: it.nilai })
    isi.push(teks(cx, cy, it.label, { size: 20, warna: WARNA.redup, maks }))
    isi.push(pas(cx, cy + 38, nilai, { size: 30, min: 18, maks, w: 700, warna: WARNA.tinta }))
  })

  isi.push(garis(468))
  isi.push(judul(520, 'Medali'))
  const med = bungkus(data.medali.join(' · ') || 'Belum ada medali', 24, l, 3)
  terpotong.medali = data.medali.length > 0 && (med.terpotong || data.medali.some((m) => adaHilang(m)))
  med.baris.forEach((b, i) => isi.push(teks(x, 560 + i * 34, b, { size: 24, warna: WARNA.tinta })))
  if (data.pajangan) {
    const p = `Pajangan: ${data.pajangan}`
    terpotong.pajangan = adaHilang(p) || lebar(bersih(p, f[400]), 22) > l
    isi.push(teks(x, 668, p, { size: 22, warna: WARNA.redup, maks: l }))
  }

  isi.push(garis(696))
  isi.push(judul(748, 'Bio'))
  const bio = bungkus(data.bio || 'Belum ada bio.', 24, l, 3)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(x, 788 + i * 34, b, { size: 24, warna: WARNA.tinta })))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuRasi }
