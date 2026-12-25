// modul/akun/kartu-cv.js — skin .profile "CV Lamaran Kerja" (A4 potret 794x1123, dirender 2x supaya teks tajam). Bukan modul perintah.
// Menampilkan nomor HP pemain (data.nomorHp), termasuk saat profilnya dilihat orang lain.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 794
const H = 1123
const NAVY = '#1F3552'
const EMAS = '#D9A441'
const TINTA = '#1C2430'
const REDUP = '#66707F'
const TERANG = '#FFFFFF'
const PUDAR = '#AFC0D8'
const MERAH = '#C1121F'
const TTD_L = 170 // lebar blok tanda tangan
const TTD_X = 758 - TTD_L / 2 // sumbu tengahnya

// Coretan "lamaran ditolak" untuk almarhum. Ditempel SESUDAH saturasi diturunkan supaya tetap merah.
// lamaran = baseline baris DATA LAMARAN yang dicoret.
function lapisanDitolak(lamaran) {
  const coret = (x1, x2, y) => `<path d="M${x1} ${y}C${x1 + (x2 - x1) * 0.3} ${y - 5} ${x1 + (x2 - x1) * 0.65} ${y + 4} ${x2} ${y - 3}" fill="none" stroke="${MERAH}" stroke-width="3" stroke-linecap="round"/>`
  const isi = lamaran.map((y) => coret(478, 660, y - 5))
  // tanda tangan dicoret-coret
  isi.push(`<path transform="translate(${TTD_X - 650} 0)" d="M578 1018L650 1048L600 1012L690 1046L640 1010L722 1040" fill="none" stroke="${MERAH}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`)
  // stempel miring
  isi.push(`<g transform="translate(422 1042) rotate(-10) scale(0.72)" opacity="0.82"><rect x="-190" y="-62" width="380" height="124" rx="14" fill="none" stroke="${MERAH}" stroke-width="10"/><rect x="-174" y="-46" width="348" height="92" rx="8" fill="none" stroke="${MERAH}" stroke-width="3"/>` +
    `${teks(-lebar('DITOLAK', 66, 800) / 2, 16, 'DITOLAK', { size: 66, w: 800, warna: MERAH })}${teks(-lebar('PELAMAR SUDAH WAFAT', 16, 800) / 2, 39, 'PELAMAR SUDAH WAFAT', { size: 16, w: 800, warna: MERAH })}</g>`)
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`)
}

async function buatKartuCv(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const isi = []
  const terpotong = { info: [] }

  isi.push(`<defs><clipPath id="foto"><rect x="40" y="40" width="180" height="230" rx="8"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="#FFFFFF"/><rect width="260" height="${H}" fill="${NAVY}"/><rect x="260" width="${W - 260}" height="12" fill="${EMAS}"/>`)

  // ----- Kolom kiri: foto, kontak, data pribadi, level, koleksi -----
  isi.push(`<rect x="40" y="40" width="180" height="230" rx="8" fill="#C0282F"/>`)
  const foto = await fotoBulat(sharp, data.foto, data.mati)
  isi.push(foto
    ? `<image x="15" y="40" width="230" height="230" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 20, 62, 220, '#F4D7D9')}</g>`)
  isi.push(`<rect x="40" y="40" width="180" height="230" rx="8" fill="none" stroke="${data.mati ? '#111111' : TERANG}" stroke-width="${data.mati ? 8 : 4}"/>`)
  if (data.mati) {
    isi.push(`<g clip-path="url(#foto)"><path d="M40 92L92 40H124L40 124Z" fill="#111111"/></g>`)
    isi.push(`<rect x="70" y="256" width="120" height="30" rx="15" fill="#111111"/>`)
    isi.push(teks(90, 276, 'Almarhum', { size: 16, w: 700, warna: TERANG }))
  }

  let y = 326
  const judulKiri = (s) => {
    isi.push(teks(28, y, s, { size: 15, w: 800, warna: EMAS }))
    isi.push(`<rect x="28" y="${y + 9}" width="204" height="1.5" fill="${EMAS}" opacity="0.5"/>`)
    y += 34
  }
  const butir = (label, nilai) => {
    isi.push(teks(28, y, label, { size: 12, w: 600, warna: PUDAR, maks: 204 }))
    isi.push(pas(28, y + 19, nilai, { size: 16, min: 11, maks: 204, w: 700, warna: TERANG }))
    y += 44
  }
  judulKiri('KONTAK')
  butir('Nomor HP / WhatsApp', data.nomorHp || 'Tidak diketahui')
  y += 8
  judulKiri('DATA PRIBADI')
  const pribadi = (it) => /^gender|^award$|^heartbeat$/.test(it.ikon)
  for (const it of data.info.filter(pribadi)) {
    if (adaHilang(it.nilai, 700) || lebar(bersih(it.nilai, f[700]), 11, 700) > 204) terpotong.info.push({ label: it.label, nilai: it.nilai })
    butir(it.label, it.nilai)
  }
  y += 8
  judulKiri('LEVEL')
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const rasio = adaBatas ? Math.min(1, Math.max(0, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal))) : 1
  isi.push(pas(28, y + 2, `Level ${data.level}`, { size: 22, min: 14, maks: 204, w: 800, warna: TERANG }))
  isi.push(`<rect x="28" y="${y + 14}" width="204" height="8" rx="4" fill="#FFFFFF" opacity="0.2"/><rect x="28" y="${y + 14}" width="${Math.max(8, 204 * rasio)}" height="8" rx="4" fill="${EMAS}"/>`)
  isi.push(pas(28, y + 42, adaBatas ? `XP ${angka(data.xp)} / ${angka(data.xpNaik)}` : `XP ${angka(data.xp)}`, { size: 13, min: 9, maks: 204, w: 600, warna: PUDAR }))
  y += 84
  if (data.pajangan) {
    judulKiri('KOLEKSI')
    const p = bungkus(data.pajangan, 13, 204, Math.max(1, Math.min(5, Math.floor((1050 - y) / 19))))
    terpotong.pajangan = p.terpotong || adaHilang(data.pajangan)
    p.baris.forEach((b, i) => isi.push(teks(28, y + i * 19, b, { size: 13, warna: TERANG })))
  }
  isi.push(teks(28, 1094, `No. Pelamar ${data.nomorKartu || '-'}`, { size: 11, w: 600, warna: PUDAR, maks: 204 }))

  // ----- Kolom kanan -----
  const X = 292
  const L = 466
  isi.push(teks(X, 66, 'CURRICULUM VITAE', { size: 16, w: 800, warna: EMAS }))
  if (adaHilang(data.nama, 800) || lebar(bersih(data.nama, f[800]), 22, 800) > L) terpotong.info.push({ label: 'Nama', nilai: data.nama })
  isi.push(pas(X, 114, data.nama || 'Pengguna', { size: 40, min: 22, maks: L, w: 800, warna: TINTA }))
  isi.push(teks(X, 144, `Pelamar kerja • warga ${bersih(data.bot, f[600]) || 'VirgoBot'}`, { size: 15, w: 600, warna: REDUP, maks: L }))

  let k = 196
  const judul = (ik, s) => {
    isi.push(ikon(ik, X, k - 17, 22, NAVY))
    isi.push(teks(X + 32, k, s, { size: 17, w: 800, warna: NAVY }))
    isi.push(`<rect x="${X}" y="${k + 11}" width="${L}" height="2" fill="${NAVY}" opacity="0.2"/>`)
    k += 40
  }
  // Baris "label : nilai" di kolom kanan
  const barisData = (label, nilai, jarak) => {
    isi.push(teks(X, k, label, { size: 14, w: 600, warna: REDUP, maks: 180 }))
    isi.push(pas(X + 190, k, nilai, { size: 15, min: 11, maks: 276, w: 700, warna: TINTA }))
    k += jarak
  }

  judul('user', 'TENTANG SAYA')
  const bio = bungkus(data.bio || 'Saya pekerja keras, jujur, dan siap ditempatkan di grup mana saja.', 15, L, 6)
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(X, k + i * 23, b, { size: 15, warna: TINTA })))
  const riwayat = data.info.filter((it) => !pribadi(it)).slice(0, 7)
  // Isi sedikit = baris renggang; isi banyak = dirapatkan supaya tidak menabrak penutup (y 960)
  const BATAS = 935
  const barisMedali = Math.min(7, Math.ceil(data.medali.length / 2)) || 1
  const tinggi = (j, g) => k + Math.max(2, bio.baris.length) * 23 + 3 * (40 + g) + (3 + riwayat.length + barisMedali) * j
  const lega = tinggi(33, 40) <= BATAS
  const jarak = lega ? 33 : 26
  const sela = lega ? 40 : 20
  k += Math.max(2, bio.baris.length) * 23 + sela

  judul('pencil', 'DATA LAMARAN')
  const barisLamaran = [k, k + jarak, k + 2 * jarak]
  barisData('Posisi dilamar', 'Staf serba bisa', jarak)
  barisData('Gaji diharapkan', 'UMR + bonus daily', jarak)
  barisData('Ketersediaan', 'Siap kerja segera', jarak)
  k += sela

  judul('wallet', 'RIWAYAT & KEUANGAN')
  for (const it of riwayat) {
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 11, 700) > 276) terpotong.info.push({ label: it.label, nilai: it.nilai })
    barisData(it.label, nilai, jarak)
  }
  k += sela

  judul('trophy', 'PENGHARGAAN')
  const muat = 2 * Math.max(1, Math.min(7, Math.floor((BATAS - k) / jarak) + 1)) // 2 kolom
  const tampil = data.medali.length > muat ? data.medali.slice(0, muat - 1) : data.medali
  const daftar = data.medali.length > muat ? [...tampil, `+${data.medali.length - tampil.length} lainnya`] : tampil
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m) || lebar(bersih(m, f[600]), 13, 600) > 214)
  if (!daftar.length) isi.push(teks(X, k, 'Belum ada penghargaan.', { size: 14, warna: REDUP }))
  daftar.forEach((m, i) => {
    const mx = X + (i % 2) * 236
    const my = k + Math.floor(i / 2) * jarak
    isi.push(`<circle cx="${mx + 4}" cy="${my - 5}" r="3.5" fill="${EMAS}"/>`)
    isi.push(teks(mx + 16, my, m, { size: 13, w: 600, warna: TINTA, maks: 214 }))
  })

  // Penutup & tanda tangan
  isi.push(teks(X, 960, 'Demikian CV ini saya buat dengan sebenar-benarnya.', { size: 13, warna: REDUP, maks: L }))
  // Blok tanda tangan: rata tengah pada satu sumbu, ujung kanannya sejajar garis judul (x 758)
  const tengah = (y, str, o) => pas(TTD_X - Math.min(TTD_L, lebar(bersih(str, f[o.w || 400]), o.size, o.w || 400)) / 2, y, str, { ...o, maks: TTD_L })
  isi.push(tengah(996, 'Hormat saya,', { size: 13, min: 13, warna: TINTA }))
  isi.push(`<g transform="translate(${TTD_X} 1032)" fill="none" stroke="${NAVY}" stroke-linecap="round" stroke-linejoin="round"><path d="M-62 8C-50-8-36-26-30-20S-40 14-32 14S-14-16-6-14S-10 10 0 8S14-10 20-6S20 10 30 6S44-6 62-10" stroke-width="2.2"/><path d="M-52 20C-10 12 30 14 66 4" stroke-width="1.4"/></g>`)
  isi.push(`<rect x="${TTD_X - TTD_L / 2}" y="1058" width="${TTD_L}" height="1.5" fill="${TINTA}" opacity="0.45"/>`)
  isi.push(tengah(1080, data.nama || 'Pengguna', { size: 15, min: 10, w: 700, warna: TINTA }))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  let png = await gambar.png({ compressionLevel: 9 }).toBuffer()
  if (data.mati) png = await sharp(png).composite([{ input: lapisanDitolak(barisLamaran) }]).png({ compressionLevel: 9 }).toBuffer()
  return { png, terpotong }
}

module.exports = { buatKartuCv }
