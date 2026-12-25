// modul/akun/kartu-ktp.js — skin .profile "KTP" (PNG 1600x900). Bukan modul perintah.
// Parodi kartu identitas untuk game: sengaja tanpa lambang negara/NIK asli, dan diberi tulisan "bukan dokumen resmi".
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const TINTA = '#10202E'
const REDUP = '#3F6178'
const BIRU = '#1F5F8B'
const GARIS = '#8FBFD9'

// Garis gelombang tipis ala kertas pengaman
const gelombang = () => Array.from({ length: 30 }, (_, i) => {
  const y = 60 + i * 28
  return `<path d="M40 ${y}${'q95 -26 190 0t190 0'.repeat(4)}" fill="none" stroke="#5FA6CC" stroke-width="1.5" opacity="0.22"/>`
}).join('')

async function buatKartuKtp(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []
  const terpotong = { info: [] }
  const f = fonts()
  const tengah = (x, y, str, o) => pas(x - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)

  isi.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#BFE3F5"/><stop offset="0.55" stop-color="#E4F4FB"/><stop offset="1" stop-color="#A9D6EE"/></linearGradient><clipPath id="kartu"><rect x="30" y="30" width="1540" height="840" rx="46"/></clipPath><clipPath id="foto"><rect x="1180" y="210" width="330" height="410" rx="10"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="#1B3A52"/>`)
  isi.push(`<rect x="30" y="30" width="1540" height="840" rx="46" fill="url(#bg)"/>`)
  isi.push(`<g clip-path="url(#kartu)">${gelombang()}<g opacity="0.06">${ikon('zodiac-virgo', 560, 240, 480, BIRU)}</g></g>`)

  // Kepala kartu
  const namaBot = (bersih(data.bot, f[800]) || 'VirgoBot').toUpperCase()
  isi.push(ikon('zodiac-virgo', 90, 66, 88, BIRU))
  isi.push(tengah(800, 100, `PROVINSI ${namaBot}`, { size: 46, min: 24, maks: 1100, w: 800, warna: TINTA }))
  isi.push(tengah(800, 150, 'KARTU TANDA PEMAIN', { size: 36, min: 24, maks: 1100, w: 700, warna: BIRU }))
  isi.push(`<rect x="1430" y="78" width="80" height="27" fill="#C8102E"/><rect x="1430" y="105" width="80" height="27" fill="#FFFFFF"/>`)
  isi.push(`<rect x="80" y="176" width="1440" height="3" fill="${BIRU}" opacity="0.6"/>`)

  // Data diri: "Label : nilai"
  isi.push(teks(90, 240, 'NIK', { size: 42, w: 800, warna: TINTA }))
  isi.push(teks(390, 240, `: ${data.nomorKartu || '-'}`, { size: 42, w: 800, warna: TINTA }))
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const baris = [
    { label: 'Nama', nilai: data.nama || 'Pengguna' },
    ...data.info.slice(0, 9),
    { label: 'Level', nilai: String(data.level) },
    { label: 'XP', nilai: adaBatas ? `${angka(data.xp)} / ${angka(data.xpNaik)}` : angka(data.xp) },
  ]
  const jarak = Math.min(46, Math.floor(420 / Math.max(1, baris.length - 1)))
  baris.forEach((it, i) => {
    const y = 290 + i * jarak
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 20, 700) > 720) terpotong.info.push({ label: it.label, nilai: it.nilai })
    isi.push(teks(90, y, it.label, { size: 27, w: 600, warna: REDUP, maks: 285 }))
    isi.push(teks(390, y, ':', { size: 27, w: 600, warna: REDUP }))
    isi.push(pas(412, y, nilai, { size: 29, min: 20, maks: 720, w: 700, warna: TINTA }))
  })

  // Pas foto berlatar merah
  isi.push(`<rect x="1180" y="210" width="330" height="410" rx="10" fill="#B3202A"/>`)
  const foto = await fotoBulat(sharp, data.foto, data.mati) // hasil persegi; dipotong lewat clipPath
  isi.push(foto
    ? `<image x="1140" y="210" width="410" height="410" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 1145, 250, 400, '#F4D7D9')}</g>`)
  isi.push(`<rect x="1180" y="210" width="330" height="410" rx="10" fill="none" stroke="${data.mati ? TINTA : '#FFFFFF'}" stroke-width="${data.mati ? 14 : 6}"/>`)
  if (data.mati) {
    // pita duka di sudut foto + label Almarhum (sama seperti kartu default)
    isi.push(`<g clip-path="url(#foto)"><path d="M1180 300L1270 210H1325L1180 355Z" fill="#111111"/></g>`)
    isi.push(`<rect x="1255" y="596" width="180" height="46" rx="23" fill="${TINTA}"/>`)
    isi.push(tengah(1345, 627, 'Almarhum', { size: 24, min: 24, maks: 170, w: 700, warna: '#FFFFFF' }))
  }

  // Tanda tangan
  isi.push(tengah(1345, 674, data.mati ? 'BERLAKU: SAMPAI AKHIR HAYAT' : 'BERLAKU: SEUMUR HIDUP', { size: 20, min: 14, maks: 330, w: 700, warna: REDUP }))
  isi.push(tengah(1345, 718, data.nama || 'Pengguna', { size: 30, min: 18, maks: 300, w: 600, warna: TINTA }))
  isi.push(`<path d="M1210 750c40-14 55 10 90-2s45-22 70-4 60 8 110-8" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`)

  // Bawah: medali & pajangan (kiri), bio (kanan)
  isi.push(`<rect x="80" y="750" width="1440" height="2" fill="${GARIS}"/>`)
  const semuaMedali = data.medali.join(', ')
  const med = bungkus(semuaMedali || 'Belum ada medali', 22, 620, data.pajangan ? 2 : 3)
  terpotong.medali = data.medali.length > 0 && (med.terpotong || data.medali.some((m) => adaHilang(m)))
  isi.push(teks(90, 786, 'Medali', { size: 23, w: 800, warna: BIRU }))
  med.baris.forEach((b, i) => isi.push(teks(200, 786 + i * 28, b, { size: 22, warna: TINTA })))
  if (data.pajangan) {
    const p = bersih(data.pajangan, f[400])
    terpotong.pajangan = adaHilang(data.pajangan) || lebar(p, 22) > 620
    isi.push(teks(90, 848, 'Pajangan', { size: 23, w: 800, warna: BIRU }))
    isi.push(teks(220, 848, p, { size: 22, warna: TINTA, maks: 600 }))
  }
  const bio = bungkus(data.bio || 'Belum ada bio.', 22, 560, 3)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  isi.push(teks(870, 786, 'Bio', { size: 23, w: 800, warna: BIRU }))
  bio.baris.forEach((b, i) => isi.push(teks(940, 786 + i * 28, b, { size: 22, warna: TINTA })))

  isi.push(tengah(800, 892, 'Kartu profil game, bukan dokumen resmi', { size: 17, min: 17, maks: 700, w: 600, warna: '#CFE8F6' }))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuKtp }
