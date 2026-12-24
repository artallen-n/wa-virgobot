// modul/_inti/kartusambut.js — gambar sambutan member baru (.sambutmember). Helper murni.
// Ada sambutmember.jpg/png: gambar itu digelapkan, lalu foto profil + WELCOME + nama di tengah.
// Tidak ada: latar digambar sendiri dengan bahasa desain kartu .profile (tidak digelapkan).
const { fonts, bersih, lebar, teks } = require('./kartuteks')
const { ikon } = require('../akun/kartu')

// Ukuran acuan isi tengah; gambar dengan rasio lain diskalakan dari sini
const W = 1600
const H = 900
const WARNA = {
  latarA: '#7C66CF', latarB: '#C8BBF3', kanan: '#FBFAFF', lembut: '#EEE9FD',
  garis: '#D8CFF6', utama: '#5B43C4', tinta: '#2A1A62', bayang: '#B3A9DA',
}
const R = 190 // jari-jari foto
const FOTO_Y = 332
const NAMA_MAKS = 1200

// Kandidat nama pertama yang masih punya huruf setelah emoji dibuang. NFKC mengubah huruf hias (𝓐, Ａ) jadi huruf biasa.
const pilihNama = (daftar) => daftar
  .map((n) => bersih(String(n || '').normalize('NFKC'), fonts()[700]))
  .find(Boolean) || 'Member Baru'

// Teks rata tengah: dikecilkan sampai muat, baru dipotong "…"
function tengah(cx, y, str, { size, min = size, w, warna, maks }) {
  let u = size
  while (u > min && lebar(str, u, w) > maks) u--
  return teks(cx - Math.min(maks, lebar(str, u, w)) / 2, y, str, { size: u, w, warna, maks })
}

async function fotoData(sharp, foto) {
  if (!foto) return null
  try {
    const buf = await sharp(foto).rotate().resize(R * 2, R * 2, { fit: 'cover' }).flatten({ background: WARNA.garis }).png().toBuffer()
    return `data:image/png;base64,${buf.toString('base64')}`
  } catch { return null } // format tidak terbaca: pakai placeholder
}

// Foto bulat (atau placeholder siluet) dengan outline putih
function avatar(cx, foto) {
  const isi = foto
    ? `<image x="${cx - R}" y="${FOTO_Y - R}" width="${R * 2}" height="${R * 2}" clip-path="url(#bulat)" href="${foto}"/>`
    : `<circle cx="${cx}" cy="${FOTO_Y}" r="${R}" fill="${WARNA.garis}"/><g clip-path="url(#bulat)">${ikon('user', cx - 166, FOTO_Y - 142, 332, WARNA.bayang)}</g>`
  return `<defs><clipPath id="bulat"><circle cx="${cx}" cy="${FOTO_Y}" r="${R}"/></clipPath></defs>${isi}` +
    `<circle cx="${cx}" cy="${FOTO_Y}" r="${R + 6}" fill="none" stroke="#FFFFFF" stroke-width="12"/>`
}

const kilau = (x, y, r, opacity = 1) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${WARNA.utama}" opacity="${opacity}"/>`
const titik = (x, y, kolom, baris) => Array.from({ length: kolom * baris }, (_, i) =>
  `<circle cx="${x + (i % kolom) * 24}" cy="${y + Math.floor(i / kolom) * 24}" r="3.5" fill="${WARNA.utama}" opacity="0.18"/>`).join('')

// Isi di atas foto latar milik owner: semua putih supaya terbaca di latar gelap
const isiDiFoto = (nama, foto) =>
  avatar(W / 2, foto) +
  tengah(W / 2, 674, 'WELCOME', { size: 128, w: 800, warna: '#FFFFFF', maks: 1400 }) +
  tengah(W / 2, 764, nama, { size: 56, min: 36, w: 600, warna: '#FFFFFF', maks: NAMA_MAKS })

// Kartu bawaan (tanpa sambutmember.jpg/png)
function kartuBawaan(nama, foto, bot) {
  const namaBot = bersih(bot, fonts()[800]) || 'VirgoBot'
  let u = 52
  while (u > 34 && lebar(nama, u, 700) > NAMA_MAKS - 96) u--
  const lebarPil = Math.min(NAMA_MAKS, lebar(nama, u, 700) + 96)
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${WARNA.latarA}"/><stop offset="1" stop-color="${WARNA.latarB}"/></linearGradient>
<clipPath id="kartu"><rect x="40" y="40" width="1520" height="820" rx="40"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect x="40" y="40" width="1520" height="820" rx="40" fill="${WARNA.kanan}"/>
<g clip-path="url(#kartu)">
<path d="M40 560C220 470 330 660 560 690S700 800 760 860H40Z" fill="#E3DAFB"/>
<path d="M40 690C190 610 300 800 500 780S700 850 720 860H40Z" fill="#D5CAFA" opacity="0.8"/>
<path d="M1560 330C1390 290 1330 470 1180 540S900 790 680 860H1560Z" fill="#EEE9FD"/>
<path d="M1560 640C1420 590 1330 760 1180 770S900 840 720 860H1560Z" fill="#E3DAFB"/>
<circle cx="1330" cy="90" r="170" fill="#EEE9FD" opacity="0.7"/>
<path d="M1390 92l44-52h30l-44 52zM1446 92l44-52h30l-44 52zM1502 92l44-52h30l-44 52z" fill="${WARNA.utama}" opacity="0.28"/>
${titik(90, 450, 4, 3)}${titik(1380, 780, 6, 2)}</g>
<rect x="80" y="80" width="72" height="72" rx="22" fill="${WARNA.utama}"/>
${ikon('zodiac-virgo', 92, 92, 48, '#FFFFFF')}
${teks(172, 130, namaBot, { size: 40, w: 800, warna: WARNA.tinta, maks: 360 })}
<circle cx="800" cy="${FOTO_Y}" r="${R + 34}" fill="none" stroke="${WARNA.utama}" stroke-width="3" opacity="0.45"/>
<circle cx="800" cy="${FOTO_Y + 8}" r="${R + 16}" fill="${WARNA.utama}" opacity="0.18"/>
${avatar(800, foto)}
${kilau(1076, 190, 30)}${kilau(520, 404, 24)}${kilau(1108, 262, 12, 0.6)}
${tengah(800, 690, 'WELCOME', { size: 120, w: 800, warna: WARNA.tinta, maks: 1400 })}
<rect x="${800 - lebarPil / 2}" y="728" width="${lebarPil}" height="84" rx="42" fill="${WARNA.utama}"/>
${tengah(800, 770 + u * 0.36, nama, { size: u, w: 700, warna: '#FFFFFF', maks: NAMA_MAKS - 96 })}`
}

const bungkusSvg = (w, h, isi) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${isi}</svg>`)

/**
 * data = { latar (Buffer|null), foto (Buffer|null), nama: [kandidat, urut prioritas], bot }
 * Mengembalikan Buffer JPEG. Latar yang rusak/tidak terbaca = pakai kartu bawaan.
 */
async function buatKartuSambut({ latar, foto, nama, bot }) {
  fonts()
  const sharp = require('sharp')
  const n = pilihNama(nama)
  const pp = await fotoData(sharp, foto)
  const jpeg = { quality: 92, chromaSubsampling: '4:4:4' }
  if (latar) {
    try {
      // Rasio gambar asli dipertahankan (tidak dipotong); sisi terpanjang 1600
      const { data, info } = await sharp(latar).rotate().resize(W, W, { fit: 'inside' })
        .flatten({ background: '#000000' }).png().toBuffer({ resolveWithObject: true })
      const { width: w, height: h } = info
      const s = Math.min(w / W, h / H)
      const svg = bungkusSvg(w, h, `<rect width="${w}" height="${h}" fill="#000000" opacity="0.55"/>` +
        `<g transform="translate(${(w - W * s) / 2} ${(h - H * s) / 2}) scale(${s})">${isiDiFoto(n, pp)}</g>`)
      return await sharp(data).composite([{ input: svg }]).jpeg(jpeg).toBuffer()
    } catch {} // jatuh ke kartu bawaan
  }
  return sharp(bungkusSvg(W, H, kartuBawaan(n, pp, bot))).jpeg(jpeg).toBuffer()
}

module.exports = { buatKartuSambut }
