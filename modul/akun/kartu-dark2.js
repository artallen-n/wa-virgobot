// modul/akun/kartu-dark2.js — varian kedua skin Dark Mode ('dark:v2', PNG 1600x900). Bukan modul perintah.
// Palet sama dengan Dark Mode (WARNA_GELAP), tata letak bento: header profil di atas, data di kiri bawah, medali & bio di kanan bawah.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, chip, adaHilang, WARNA_GELAP: C } = require('./kartu')

const W = 1600
const H = 900

const kotak = (x, y, l, t, r, isi, garis) =>
  `<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="${r}" fill="${isi}"${garis ? ` stroke="${garis}" stroke-width="2"` : ''}/>`
const titik = (x, y, kolom, baris) => Array.from({ length: kolom * baris }, (_, i) =>
  `<circle cx="${x + (i % kolom) * 20}" cy="${y + Math.floor(i / kolom) * 20}" r="3" fill="${C.utama}" opacity="0.16"/>`).join('')

async function buatKartuDark2(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const cek = (label, nilai, maks, min, w) => {
    if (adaHilang(nilai, w) || lebar(bersih(nilai, f[w]), min, w) > maks) terpotong.info.push({ label, nilai })
  }
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const judul = (x, y, nama, ik) => {
    isi.push(ikon(ik, x, y - 28, 34, C.utama))
    isi.push(teks(x + 48, y, nama, { size: 30, w: 800, warna: C.tinta }))
  }

  isi.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.latarA}"/><stop offset="1" stop-color="${C.latarB}"/></linearGradient><clipPath id="hero"><rect x="40" y="40" width="1520" height="300" rx="36"/></clipPath><clipPath id="bulat"><circle cx="210" cy="190" r="112"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`)

  // ----- header: foto, nama, level, wallet -----
  isi.push(kotak(40, 40, 1520, 300, 36, C.kiri))
  isi.push(`<g clip-path="url(#hero)">
<path d="M40 250C260 170 420 350 700 270S1100 220 1300 300S1500 290 1560 260V340H40Z" fill="${C.ombak1}" opacity="0.7"/>
<path d="M40 310C280 250 520 380 820 310S1300 270 1560 320V340H40Z" fill="${C.ombak2}" opacity="0.6"/>
<circle cx="1090" cy="50" r="130" fill="${C.utama}" opacity="0.06"/>${titik(1000, 70, 5, 3)}</g>`)

  isi.push(`<circle cx="210" cy="190" r="126" fill="none" stroke="${C.utama}" stroke-width="${mati ? 8 : 3}" opacity="${mati ? 1 : 0.55}"/>`)
  isi.push(`<circle cx="210" cy="190" r="112" fill="${C.garis}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="98" y="78" width="224" height="224" clip-path="url(#bulat)" href="${foto}"/>`
    : `<g clip-path="url(#bulat)">${ikon('user', 112, 106, 196, C.bayang)}</g>`)
  if (mati) {
    isi.push(kotak(125, 279, 170, 44, 22, '#3A4272'))
    isi.push(tengah(210, 309, 'Almarhum', { size: 23, min: 16, maks: 150, w: 700, warna: '#FFFFFF' }))
  }

  isi.push(pas(380, 146, bersih(data.nama, f[800]) || 'Pengguna', { size: 60, min: 30, maks: 690, w: 800, warna: C.tinta }))

  // Level & XP memanjang di bawah nama
  cek('Level', String(data.level), 130, 24, 800)
  cek('XP', angka(data.xp), 300, 18, 800)
  isi.push(kotak(380, 182, 172, 112, 24, C.kanan))
  isi.push(tengah(466, 214, 'Level', { size: 22, min: 16, maks: 150, w: 700, warna: C.redup }))
  isi.push(tengah(466, 278, String(data.level), { size: 62, min: 24, maks: 140, w: 800, warna: C.utama }))
  isi.push(kotak(568, 182, 520, 112, 24, C.kanan))
  isi.push(teks(596, 214, 'XP', { size: 22, w: 700, warna: C.redup }))
  isi.push(pas(596, 254, angka(data.xp), { size: 38, min: 18, maks: 300, w: 800, warna: C.tinta }))
  if (data.xpNaik !== null && data.xpNaik !== undefined) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    const batas = `dari ${angka(data.xpNaik)}`
    isi.push(pas(1060 - Math.min(150, lebar(batas, 20, 600)), 254, batas, { size: 20, min: 14, maks: 150, w: 600, warna: C.redup }))
    isi.push(kotak(596, 268, 464, 12, 6, C.garis))
    if (p > 0) isi.push(kotak(596, 268, Math.max(12, 464 * p), 12, 6, C.utama))
  }

  // Merek bot di pojok kanan atas header
  const namaBot = bersih(data.bot, f[800]) || 'VirgoBot'
  const lBot = Math.min(320, lebar(namaBot, 34, 800))
  isi.push(kotak(1524 - lBot - 78, 70, 62, 62, 20, C.utama))
  isi.push(ikon('zodiac-virgo', 1524 - lBot - 68, 80, 42, C.kanan))
  isi.push(pas(1524 - lBot, 113, namaBot, { size: 34, min: 20, maks: 320, w: 800, warna: C.tinta }))

  const wallet = data.info.find((it) => it.label === 'Wallet')
  if (wallet) {
    cek('Wallet', wallet.nilai, 364, 22, 800)
    isi.push(kotak(1116, 182, 412, 112, 24, C.lembut, C.garis))
    isi.push(ikon('wallet', 1140, 196, 28, C.utama))
    isi.push(teks(1178, 217, 'Wallet', { size: 22, w: 700, warna: C.redup }))
    isi.push(pas(1140, 272, bersih(wallet.nilai, f[800]) || '-', { size: 46, min: 22, maks: 364, w: 800, warna: C.utama }))
  }

  // ----- kiri bawah: data profil, 2 kolom -----
  isi.push(kotak(40, 364, 960, 496, 36, C.kanan, C.garis))
  judul(72, 420, 'Profil', 'user')
  const info = data.info.filter((it) => it !== wallet).slice(0, 8)
  const kolom = info.length <= 4 ? 1 : 2 // isian sedikit = 1 kolom lebar, supaya panel tetap terisi
  const baris = Math.max(1, Math.ceil(info.length / kolom))
  const tinggi = Math.floor((388 - (baris - 1) * 12) / baris)
  const lebarKotak = kolom === 1 ? 904 : 446
  const maks = lebarKotak - 112
  info.forEach((it, i) => {
    cek(it.label, it.nilai, maks, 18, 700)
    const x = 68 + (i % kolom) * 458
    const y = 446 + Math.floor(i / kolom) * (tinggi + 12)
    const tgh = y + tinggi / 2
    isi.push(kotak(x, y, lebarKotak, tinggi, 22, C.kiri))
    isi.push(kotak(x + 14, tgh - 30, 60, 60, 18, C.lembut))
    isi.push(ikon(it.ikon, x + 27, tgh - 17, 34, C.utama))
    isi.push(teks(x + 92, tgh - 12, it.label, { size: 19, w: 600, warna: C.redup, maks }))
    isi.push(pas(x + 92, tgh + 24, bersih(it.nilai, f[700]) || '-', { size: 30, min: 18, maks, w: 700, warna: C.tinta }))
  })

  // ----- kanan atas: medali & pajangan -----
  isi.push(kotak(1024, 364, 536, 248, 36, C.kanan, C.garis))
  judul(1056, 420, 'Medali', 'trophy')
  if (data.medali.length) {
    const medali = chip(data.medali, 1056, 444, 472, 2, C)
    isi.push(medali.svg)
    terpotong.medali = medali.terpotong || data.medali.some((m) => adaHilang(m, 600))
  } else {
    isi.push(teks(1056, 476, 'Belum ada medali', { size: 24, warna: C.redup }))
  }
  if (data.pajangan) {
    const p = `Pajangan: ${data.pajangan}`
    terpotong.pajangan = adaHilang(p) || lebar(bersih(p, f[400]), 22) > 472
    isi.push(teks(1056, 588, p, { size: 22, warna: C.tinta, maks: 472 }))
  }

  // ----- kanan bawah: bio -----
  isi.push(kotak(1024, 636, 536, 224, 36, C.lembut, C.garis))
  judul(1056, 692, 'Bio', 'pencil')
  const bio = bungkus(data.bio || 'Belum ada bio.', 24, 472, 3)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1056, 736 + i * 34, b, { size: 24, warna: data.bio ? C.tinta : C.redup })))
  if (terpotong.bio) isi.push(teks(1528, 838, 'Selengkapnya di bawah gambar', { size: 18, w: 600, warna: C.redup, rata: 'kanan' }))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuDark2 }
