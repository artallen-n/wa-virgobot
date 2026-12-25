// modul/akun/kartu-passport.js — skin .profile "Passport" (PNG 1600x900). Bukan modul perintah.
// Parodi paspor untuk game: sengaja tanpa lambang/kode negara asli, dan diberi tulisan "bukan dokumen resmi".
// Tata letak: buku terbuka, halaman kiri = catatan (medali, pajangan, bio, cap), halaman kanan = halaman identitas.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const SAMPUL = '#14284B'
const EMAS = '#D9B45B'
const TINTA = '#1B2438'
const REDUP = '#6B6250'
const AKSEN = '#1F4E79'

// Garis pengaman bergelombang pada kertas
const guilloche = (x, lebarHal) => Array.from({ length: 34 }, (_, i) => {
  const y = 52 + i * 24
  const n = Math.ceil(lebarHal / 120)
  return `<path d="M${x} ${y}${'q30 -18 60 0t60 0'.repeat(n)}" fill="none" stroke="${i % 2 ? '#B9855A' : '#5E8FA8'}" stroke-width="1.2" opacity="0.17"/>`
}).join('')

// Cap imigrasi: lingkaran atau kotak, sedikit miring dan pudar
function cap(x, y, putar, warna, atas, bawah, bulat) {
  const f = fonts()[800]
  const tulis = (s, dy, size) => teks(-lebar(s, size, 800) / 2, dy, bersih(s, f), { size, w: 800, warna })
  const bingkai = bulat
    ? `<circle r="64" fill="none" stroke="${warna}" stroke-width="5"/><circle r="54" fill="none" stroke="${warna}" stroke-width="2"/>`
    : `<rect x="-92" y="-44" width="184" height="88" rx="10" fill="none" stroke="${warna}" stroke-width="5"/><rect x="-83" y="-35" width="166" height="70" rx="6" fill="none" stroke="${warna}" stroke-width="2"/>`
  return `<g transform="translate(${x} ${y}) rotate(${putar})" opacity="0.62">${bingkai}${tulis(atas, -6, 20)}${tulis(bawah, 22, 17)}</g>`
}

// Baris MRZ: huruf diberi jarak tetap supaya mirip huruf mesin
const mrz = (x, y, str) => [...str].map((h, i) => teks(x + i * 21.4 + (18 - lebar(h, 28, 600)) / 2, y, h, { size: 28, w: 600, warna: TINTA })).join('')
const mrzAman = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<').replace(/^<+|<+$/g, '')
const isiMrz = (s) => s.slice(0, 44).padEnd(44, '<')

async function buatKartuPassport(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const isi = []
  const terpotong = { info: [] }
  const tengah = (x, y, str, o) => pas(x - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const nomor = String(data.nomorKartu || 'VG-0000-0000-0000').replace(/-/g, '')

  isi.push('<defs><clipPath id="foto"><rect x="610" y="190" width="270" height="350" rx="12"/></clipPath><clipPath id="kiri"><rect x="34" y="34" width="526" height="826" rx="22"/></clipPath><clipPath id="kanan"><rect x="568" y="34" width="998" height="826" rx="22"/></clipPath></defs>')
  isi.push(`<rect width="${W}" height="${H}" fill="${SAMPUL}"/>`)
  isi.push(`<rect x="12" y="12" width="1576" height="876" rx="34" fill="none" stroke="${EMAS}" stroke-width="3"/>`)
  isi.push('<rect x="34" y="34" width="526" height="826" rx="22" fill="#F3EBD8"/><rect x="568" y="34" width="998" height="826" rx="22" fill="#F8F2E2"/>')
  isi.push(`<g clip-path="url(#kiri)">${guilloche(34, 526)}</g>`)
  isi.push(`<g clip-path="url(#kanan)">${guilloche(568, 998)}<g opacity="0.06">${ikon('zodiac-virgo', 970, 240, 440, AKSEN)}</g></g>`)
  isi.push('<rect x="548" y="34" width="32" height="826" fill="#000000" opacity="0.12"/><path d="M564 40V854" stroke="#8C7B55" stroke-width="2" stroke-dasharray="14 12"/>')

  // ----- halaman kiri: catatan perjalanan -----
  const judulKiri = (y, s) => {
    isi.push(teks(70, y, s, { size: 24, w: 800, warna: AKSEN }))
    isi.push(`<rect x="70" y="${y + 10}" width="450" height="2" fill="#C9B98F"/>`)
  }
  judulKiri(88, 'MEDALI / MEDALS')
  const semuaMedali = data.medali.join(', ')
  const med = bungkus(semuaMedali || 'Belum ada medali', 22, 450, 5)
  terpotong.medali = data.medali.length > 0 && (med.terpotong || data.medali.some((m) => adaHilang(m)))
  med.baris.forEach((b, i) => isi.push(teks(70, 132 + i * 30, b, { size: 22, warna: TINTA })))

  judulKiri(316, 'BAWAAN / PAJANGAN')
  const teksPajangan = data.pajangan || 'Tidak ada'
  const paj = bungkus(teksPajangan, 22, 450, 2)
  if (data.pajangan) terpotong.pajangan = paj.terpotong || adaHilang(data.pajangan)
  paj.baris.forEach((b, i) => isi.push(teks(70, 360 + i * 30, b, { size: 22, warna: TINTA })))

  judulKiri(452, 'BIO / CATATAN')
  const bio = bungkus(data.bio || 'Belum ada bio.', 22, 450, 4)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(70, 496 + i * 30, b, { size: 22, warna: TINTA })))

  judulKiri(648, 'VISA / CAP PERJALANAN')
  isi.push(cap(148, 748, -14, '#B3202A', 'TRAVELER', 'ENTRY', true))
  isi.push(cap(318, 726, 8, '#1F5F8B', 'GRUP LAIN', 'ARRIVAL', false))
  isi.push(cap(442, 790, -9, '#2E7D4F', 'LEVEL ' + data.level, 'VERIFIED', true))

  // ----- halaman kanan: identitas -----
  const namaBot = (bersih(data.bot, f[800]) || 'VirgoBot').toUpperCase()
  isi.push(ikon('zodiac-virgo', 610, 62, 76, AKSEN))
  isi.push(pas(706, 98, `REPUBLIK ${namaBot}`, { size: 34, min: 20, maks: 520, w: 800, warna: TINTA }))
  isi.push(teks(706, 134, 'PASPOR PEMAIN  /  PLAYER PASSPORT', { size: 22, w: 700, warna: AKSEN }))
  isi.push(teks(1530, 90, 'No. Paspor / Passport No.', { size: 17, w: 600, warna: REDUP, rata: 'kanan' }))
  isi.push(teks(1530, 130, nomor, { size: 30, w: 800, warna: '#9E1B25', rata: 'kanan' }))
  isi.push(`<rect x="610" y="158" width="920" height="3" fill="${AKSEN}" opacity="0.55"/>`)

  isi.push('<rect x="610" y="190" width="270" height="350" rx="12" fill="#D8CFB6"/>')
  const foto = await fotoBulat(sharp, data.foto, data.mati)
  isi.push(foto
    ? `<image x="570" y="190" width="350" height="350" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 575, 215, 340, '#F8F2E2')}</g>`)
  isi.push(`<rect x="610" y="190" width="270" height="350" rx="12" fill="none" stroke="${data.mati ? '#111111' : AKSEN}" stroke-width="${data.mati ? 12 : 4}"/>`)

  const angka = (n) => Number(n).toLocaleString('id-ID')
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const isian = (x, y, label, nilai, maks, size) => {
    const s = bersih(nilai, f[700]) || '-'
    if (adaHilang(nilai, 700) || lebar(s, 17, 700) > maks) terpotong.info.push({ label, nilai })
    isi.push(teks(x, y, label.toUpperCase(), { size: 16, w: 600, warna: REDUP, maks }))
    isi.push(pas(x, y + 33, s, { size, min: 17, maks, w: 700, warna: TINTA }))
  }
  isian(914, 204, 'Nama', data.nama || 'Pengguna', 616, 36)
  const baris = [
    ...data.info.slice(0, 9),
    { label: 'Level', nilai: String(data.level) },
    { label: 'XP', nilai: adaBatas ? `${angka(data.xp)} / ${angka(data.xpNaik)}` : angka(data.xp) },
  ]
  const jumlahBaris = Math.ceil(baris.length / 2)
  const jarak = Math.min(78, Math.floor(390 / Math.max(1, jumlahBaris - 1)))
  baris.forEach((it, i) => isian(914 + (i % 2) * 318, 278 + Math.floor(i / 2) * jarak, it.label, it.nilai, 296, 27))

  // Tanda tangan di bawah foto
  isi.push(teks(610, 574, data.mati ? 'MASA BERLAKU: HABIS' : 'BERLAKU: SEUMUR HIDUP', { size: 18, w: 700, warna: REDUP, maks: 270 }))
  isi.push(tengah(745, 634, data.nama || 'Pengguna', { size: 30, min: 18, maks: 260, w: 600, warna: TINTA }))
  isi.push(`<path d="M620 658c38-18 60 12 94-2s40-24 66-4 56 6 96-8" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`)
  isi.push(tengah(745, 692, 'Tanda tangan pemegang', { size: 16, min: 16, maks: 260, w: 600, warna: REDUP }))

  // MRZ
  isi.push('<rect x="568" y="724" width="998" height="116" fill="#FFFFFF" opacity="0.6"/>')
  isi.push(mrz(596, 768, isiMrz(`P<VGB${mrzAman(data.nama) || 'PENGGUNA'}`)))
  isi.push(mrz(596, 814, isiMrz(`${nomor}<VGB<LV${data.level}<${data.mati ? 'ALMARHUM' : 'PEMAIN'}`)))

  if (data.mati) {
    // pita duka di sudut foto, label Almarhum, dan cap paspor dibatalkan
    isi.push('<g clip-path="url(#foto)"><path d="M610 280L700 190H755L610 335Z" fill="#111111"/></g>')
    isi.push(`<rect x="655" y="482" width="180" height="46" rx="23" fill="${TINTA}"/>`)
    isi.push(tengah(745, 513, 'Almarhum', { size: 24, min: 24, maks: 170, w: 700, warna: '#FFFFFF' }))
    isi.push(`<g transform="translate(1210 440) rotate(-16)" opacity="0.5"><rect x="-260" y="-66" width="520" height="132" rx="16" fill="none" stroke="#111111" stroke-width="10"/>${teks(-lebar('DIBATALKAN', 68, 800) / 2, 24, 'DIBATALKAN', { size: 68, w: 800, warna: '#111111' })}</g>`)
  }

  isi.push(tengah(800, 881, 'Paspor profil game, bukan dokumen resmi', { size: 17, min: 17, maks: 700, w: 600, warna: '#C9D6EC' }))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuPassport }
