// modul/akun/kartu-guild.js — skin .profile "Adventurer Guild" (PNG 1600x900): kartu anggota guild petualang. Bukan modul perintah.
// Semua hiasan digambar sendiri sebagai SVG. Rank dihitung dari level, job dari nomor kartu (keduanya hanya hiasan).
const crypto = require('crypto')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  kayu: '#3B2416', kayuGaris: '#2A180D', kulit: '#F1E2BC', kulitGelap: '#E3CD9A', tinta: '#3A2410',
  redup: '#85673F', garis: '#B8945A', merah: '#9E2B25', emas: '#D9A62E', perak: '#D8D8D8',
}
const RANK = [[60, 'S'], [45, 'A'], [30, 'B'], [20, 'C'], [10, 'D'], [5, 'E'], [0, 'F']]
const JOB = ['Pendekar', 'Pemanah', 'Penyihir', 'Tabib', 'Pengintai', 'Penjaga', 'Penjinak', 'Pandai Besi']

// Lambang guild: perisai dengan dua pedang bersilang
const lambang = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-50L42-34V4Q38 36 0 54Q-38 36-42 4V-34Z" fill="${C.merah}" stroke="${C.emas}" stroke-width="6" stroke-linejoin="round"/>${
  [1, -1].map((a) => `<g transform="scale(${a} 1)"><path d="M-22-24L18 18" stroke="${C.kulit}" stroke-width="7" stroke-linecap="round"/><path d="M8 26L26 8M19 19L27 27" stroke="${C.emas}" stroke-width="6" stroke-linecap="round"/></g>`).join('')}</g>`

// Segel lilin bergerigi berisi huruf rank
const segel = (x, y, warna) => `<path d="${Array.from({ length: 36 }, (_, i) => {
  const r = i % 2 ? 76 : 88
  return `${i ? 'L' : 'M'}${(x + r * Math.cos((i * Math.PI) / 18)).toFixed(1)} ${(y + r * Math.sin((i * Math.PI) / 18)).toFixed(1)}`
}).join('')}Z" fill="${warna}"/><circle cx="${x}" cy="${y}" r="62" fill="none" stroke="${C.kulit}" stroke-width="4" opacity="0.7"/>`

async function buatKartuGuild(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const hash = crypto.createHash('sha256').update(String(data.nomorKartu || '')).digest()
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const judul = (x, y, s, l) => teks(x, y, s, { size: 28, w: 'judul', warna: C.merah }) +
    `<path d="M${x} ${y + 14}H${x + l}" stroke="${C.garis}" stroke-width="2"/>`
  const rank = RANK.find(([min]) => (data.level | 0) >= min)?.[1] || 'F'
  const namaBot = (bersih(data.bot, f.judul) || 'VirgoBot').toUpperCase()

  isi.push('<defs><clipPath id="foto"><rect x="100" y="206" width="300" height="330" rx="10"/></clipPath></defs>')
  // meja kayu + lembar perkamen
  isi.push(`<rect width="${W}" height="${H}" fill="${C.kayu}"/>`)
  isi.push(Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 112 + 40}C400 ${i * 112 + 20} 1100 ${i * 112 + 68} ${W} ${i * 112 + 36}" stroke="${C.kayuGaris}" stroke-width="5" fill="none"/>`).join(''))
  isi.push(`<rect x="40" y="40" width="1520" height="820" rx="22" fill="${C.kulit}"/>`)
  isi.push(`<rect x="58" y="58" width="1484" height="784" rx="14" fill="none" stroke="${C.garis}" stroke-width="3"/><rect x="68" y="68" width="1464" height="764" rx="10" fill="none" stroke="${C.garis}" stroke-width="1"/>`)
  isi.push([[58, 58], [1542, 58], [58, 842], [1542, 842]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${C.emas}" stroke="${C.tinta}" stroke-width="3"/>`).join(''))

  // kepala
  isi.push(lambang(140, 130, 0.95))
  isi.push(pas(204, 138, `GUILD PETUALANG ${namaBot}`, { size: 54, min: 24, maks: 860, w: 'judul', warna: C.tinta }))
  isi.push(teks(206, 170, 'KARTU ANGGOTA RESMI  •  BERLAKU SELAMA MASIH BERNYAWA', { size: 17, w: 800, warna: C.redup }))
  isi.push(teks(1496, 112, 'NOMOR ANGGOTA', { size: 16, w: 800, warna: C.redup, rata: 'kanan' }))
  isi.push(teks(1496, 148, data.nomorKartu || '-', { size: 28, w: 800, warna: C.tinta, rata: 'kanan' }))
  isi.push(`<path d="M100 188H1500" stroke="${C.tinta}" stroke-width="3"/>`)

  // ----- kiri: potret -----
  isi.push(`<rect x="100" y="206" width="300" height="330" rx="10" fill="${C.kulitGelap}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="100" y="206" width="300" height="330" preserveAspectRatio="xMidYMid slice" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 110, 236, 280, C.redup)}</g>`)
  if (mati) isi.push('<g clip-path="url(#foto)"><path d="M300 196L410 306V362L244 196Z" fill="#000000"/></g>')
  isi.push(`<rect x="100" y="206" width="300" height="330" rx="10" fill="none" stroke="${C.tinta}" stroke-width="${mati ? 10 : 6}"/>`)
  isi.push(tengah(250, 588, data.nama || 'Pengguna', { size: 38, min: 22, maks: 300, w: 800, warna: C.tinta }))
  isi.push(tengah(250, 622, mati ? 'Gugur dalam tugas' : `Job: ${JOB[hash[0] % JOB.length]}`, { size: 22, min: 16, maks: 300, w: 600, warna: mati ? C.merah : C.redup }))
  isi.push(segel(250, 732, mati ? C.tinta : C.merah))
  isi.push(tengah(250, 706, 'RANK', { size: 18, min: 18, maks: 100, w: 800, warna: C.kulit }))
  isi.push(tengah(250, 772, mati ? '†' : rank, { size: 64, min: 40, maks: 100, w: mati ? 800 : 'judul', warna: C.kulit }))

  // ----- tengah: lembar status -----
  isi.push(judul(450, 238, 'LEMBAR STATUS', 610))
  data.info.slice(0, 8).forEach((it, i) => {
    const x = 450 + (i % 2) * 314
    const y = 284 + Math.floor(i / 2) * 80
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 17, 700) > 244) terpotong.info.push({ label: it.label, nilai: it.nilai })
    isi.push(ikon(it.ikon, x, y - 2, 38, C.merah))
    isi.push(teks(x + 52, y + 10, it.label.toUpperCase(), { size: 16, w: 800, warna: C.redup, maks: 244 }))
    isi.push(pas(x + 52, y + 42, nilai, { size: 27, min: 17, maks: 244, w: 700, warna: C.tinta }))
  })

  // level + XP
  isi.push(judul(450, 640, 'PENGALAMAN', 610))
  isi.push(teks(450, 696, 'LEVEL', { size: 18, w: 800, warna: C.redup }))
  isi.push(pas(450, 770, String(data.level), { size: 68, min: 22, maks: 130, w: 'judul', warna: C.tinta }))
  isi.push(teks(610, 696, 'XP', { size: 18, w: 800, warna: C.redup }))
  isi.push(pas(610, 734, angka(data.xp), { size: 32, min: 16, maks: 450, w: 800, warna: C.tinta }))
  if (data.xpNaik !== null && data.xpNaik !== undefined) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    isi.push(`<rect x="610" y="750" width="450" height="16" rx="8" fill="${C.kulitGelap}" stroke="${C.garis}" stroke-width="2"/>`)
    if (p > 0) isi.push(`<rect x="610" y="750" width="${Math.max(16, 450 * p)}" height="16" rx="8" fill="${C.merah}"/>`)
    isi.push(pas(610, 798, `naik level di ${angka(data.xpNaik)} XP`, { size: 18, min: 14, maks: 450, w: 600, warna: C.redup }))
  }

  // ----- kanan: tanda jasa, pendamping, catatan -----
  isi.push('<path d="M1092 212V812" stroke="#B8945A" stroke-width="2"/>')
  isi.push(judul(1124, 238, 'TANDA JASA', 376))
  const muat = data.medali.length > 6 ? 5 : data.medali.length
  const medali = data.medali.slice(0, muat)
  if (data.medali.length > muat) medali.push(`+${data.medali.length - muat} lainnya`)
  if (!medali.length) medali.push('Belum ada medali')
  medali.forEach((m, i) => {
    const y = 288 + i * 34
    isi.push(`<path d="M1134 ${y - 19}l11 11-11 11-11-11z" fill="${C.emas}" stroke="${C.tinta}" stroke-width="2"/>`)
    isi.push(pas(1158, y, m, { size: 22, min: 16, maks: 342, w: 600, warna: C.tinta }))
  })
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m, 600) || lebar(bersih(m, f[600]), 16, 600) > 342)

  isi.push(judul(1124, 522, 'PENDAMPING', 376))
  const paj = bungkus(data.pajangan || 'Berpetualang sendirian', 22, 376, 2)
  if (data.pajangan) terpotong.pajangan = paj.terpotong || adaHilang(data.pajangan)
  paj.baris.forEach((b, i) => isi.push(teks(1124, 570 + i * 30, b, { size: 22, warna: C.tinta })))

  isi.push(judul(1124, 660, mati ? 'WASIAT' : 'CATATAN PETUALANG', 376))
  const bio = bungkus(data.bio || 'Belum ada bio.', 22, 376, 4)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1124, 706 + i * 30, b, { size: 22, warna: C.tinta })))

  if (mati) {
    const s = 'GUGUR'
    isi.push(`<g transform="translate(250 450) rotate(-12)"><rect x="-140" y="-48" width="280" height="96" rx="10" fill="${C.kulit}" opacity="0.92" stroke="${C.merah}" stroke-width="7"/>${teks(-lebar(s, 60, 'judul') / 2, 22, s, { size: 60, w: 'judul', warna: C.merah })}</g>`)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.2, brightness: 0.9 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuGuild }
