// modul/akun/kartu-trader.js — skin .profile "Trader" (PNG 1600x900): layar terminal trading. Bukan modul perintah.
// Grafik lilin hanya hiasan (bukan data pasar): polanya tetap per pemain; pemain sudahmati = anjlok + "MARGIN CALL".
const crypto = require('crypto')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#0B0F14', panel: '#121821', garis: '#232C38', tinta: '#E8EDF2', redup: '#7F8C9B',
  naik: '#26C281', turun: '#EF4D5A', kuning: '#F0B90B',
}

const panel = (x, y, l, t) => `<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="14" fill="${C.panel}" stroke="${C.garis}" stroke-width="2"/>`

function grafik(kunci, mati, x, y, l, t) {
  const h = crypto.createHash('sha512').update(String(kunci || '')).digest()
  const n = 32
  let harga = 40
  const lilin = Array.from({ length: n }, (_, i) => {
    const buka = harga
    const acak = (h[i] % 21) - 8 // cenderung naik
    harga = mati && i >= n - 10 ? harga * 0.72 : Math.max(8, harga + acak)
    return { buka, tutup: harga, atas: Math.max(buka, harga) + (h[i + 32] % 7), bawah: Math.max(0, Math.min(buka, harga) - (h[i + 32] % 5)) }
  })
  const maks = Math.max(...lilin.map((c) => c.atas))
  const py = (v) => y + t - (v / maks) * t
  const kisi = [0, 1, 2, 3].map((i) => `<path d="M${x} ${y + (i * t) / 3}H${x + l}" stroke="${C.garis}" stroke-width="1" stroke-dasharray="4 6"/>`).join('')
  return kisi + lilin.map((c, i) => {
    const cx = x + (i + 0.5) * (l / n)
    const warna = c.tutup >= c.buka ? C.naik : C.turun
    return `<path d="M${cx} ${py(c.atas)}V${py(c.bawah)}" stroke="${warna}" stroke-width="2"/><rect x="${cx - 6}" y="${py(Math.max(c.buka, c.tutup))}" width="12" height="${Math.max(3, Math.abs(py(c.buka) - py(c.tutup)))}" fill="${warna}"/>`
  }).join('')
}

async function buatKartuTrader(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const isi = []
  const terpotong = { info: [] }
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const label = (x, y, s) => teks(x, y, s, { size: 20, w: 800, warna: C.kuning })
  const angka = (n) => Number(n).toLocaleString('id-ID')

  isi.push('<defs><clipPath id="foto"><rect x="122" y="148" width="220" height="220" rx="24"/></clipPath></defs>')
  isi.push(`<rect width="${W}" height="${H}" fill="${C.latar}"/>`)

  // Kepala terminal
  const namaBot = (bersih(data.bot, f[800]) || 'VirgoBot').toUpperCase()
  isi.push(ikon('zodiac-virgo', 36, 30, 50, C.kuning))
  isi.push(pas(102, 68, `${namaBot} TERMINAL`, { size: 34, min: 20, maks: 700, w: 800, warna: C.tinta }))
  isi.push(teks(1564, 66, `ID ${data.nomorKartu || '-'}`, { size: 22, w: 600, warna: C.redup, rata: 'kanan' }))
  isi.push(`<rect y="96" width="${W}" height="2" fill="${C.garis}"/>`)

  // ----- kiri: akun trader -----
  isi.push(panel(32, 120, 400, 748))
  isi.push('<rect x="122" y="148" width="220" height="220" rx="24" fill="#1D2633"/>')
  const foto = await fotoBulat(sharp, data.foto, data.mati)
  isi.push(foto
    ? `<image x="122" y="148" width="220" height="220" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 132, 163, 200, C.redup)}</g>`)
  isi.push(`<rect x="122" y="148" width="220" height="220" rx="24" fill="none" stroke="${data.mati ? C.tinta : C.kuning}" stroke-width="${data.mati ? 8 : 3}"/>`)
  isi.push(tengah(232, 430, data.nama || 'Pengguna', { size: 40, min: 24, maks: 360, w: 800, warna: C.tinta }))
  isi.push(tengah(232, 468, data.mati ? 'Almarhum · akun dilikuidasi' : 'Trader aktif', { size: 22, min: 16, maks: 360, w: 600, warna: data.mati ? C.turun : C.naik }))
  isi.push(`<rect x="64" y="504" width="336" height="2" fill="${C.garis}"/>`)
  isi.push(label(64, 552, 'LEVEL'))
  isi.push(pas(64, 648, String(data.level), { size: 92, min: 24, maks: 336, w: 800, warna: C.tinta }))
  isi.push(label(64, 718, 'XP'))
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  isi.push(pas(64, 764, angka(data.xp), { size: 40, min: 18, maks: 336, w: 800, warna: C.tinta }))
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    isi.push(`<rect x="64" y="788" width="336" height="10" rx="5" fill="${C.garis}"/>`)
    if (p > 0) isi.push(`<rect x="64" y="788" width="${Math.max(10, 336 * p)}" height="10" rx="5" fill="${C.naik}"/>`)
    isi.push(teks(64, 832, `target ${angka(data.xpNaik)}`, { size: 20, warna: C.redup, maks: 336 }))
  }

  // ----- tengah atas: saldo + grafik -----
  const wallet = data.info.find((it) => it.label === 'Wallet')?.nilai || '-'
  isi.push(panel(456, 120, 688, 390))
  isi.push(label(484, 160, 'SALDO WALLET'))
  isi.push(pas(484, 216, wallet, { size: 48, min: 22, maks: 630, w: 800, warna: data.mati ? C.turun : C.naik }))
  if (lebar(bersih(wallet, f[800]), 22, 800) > 630) terpotong.info.push({ label: 'Wallet', nilai: wallet })
  isi.push(grafik(data.nomorKartu, data.mati, 484, 244, 632, 240))

  // ----- tengah bawah: data akun (seperti tabel order) -----
  isi.push(panel(456, 532, 688, 336))
  isi.push(label(484, 572, 'DATA AKUN'))
  data.info.filter((it) => it.label !== 'Wallet').slice(0, 8).forEach((it, i) => {
    const x = 484 + (i % 2) * 328
    const y = 614 + Math.floor(i / 2) * 68
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 17, 700) > 300) terpotong.info.push({ label: it.label, nilai: it.nilai })
    isi.push(teks(x, y, it.label, { size: 18, warna: C.redup, maks: 300 }))
    isi.push(pas(x, y + 30, nilai, { size: 26, min: 17, maks: 300, w: 700, warna: C.tinta }))
  })

  // ----- kanan: medali, pajangan, bio -----
  isi.push(panel(1168, 120, 400, 748))
  isi.push(label(1194, 160, 'MEDALI'))
  const med = bungkus(data.medali.join(', ') || 'Belum ada medali', 22, 348, 7)
  terpotong.medali = data.medali.length > 0 && (med.terpotong || data.medali.some((m) => adaHilang(m)))
  med.baris.forEach((b, i) => isi.push(teks(1194, 200 + i * 32, b, { size: 22, warna: C.tinta })))
  isi.push(label(1194, 450, 'PAJANGAN'))
  const paj = bungkus(data.pajangan || 'Tidak ada', 22, 348, 3)
  if (data.pajangan) terpotong.pajangan = paj.terpotong || adaHilang(data.pajangan)
  paj.baris.forEach((b, i) => isi.push(teks(1194, 490 + i * 32, b, { size: 22, warna: C.tinta })))
  isi.push(label(1194, 618, 'BIO'))
  const bio = bungkus(data.bio || 'Belum ada bio.', 22, 348, 7)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1194, 658 + i * 30, b, { size: 22, warna: C.tinta })))

  if (data.mati) {
    const s = 'MARGIN CALL'
    isi.push(`<g transform="translate(800 366) rotate(-10)"><rect x="-290" y="-66" width="580" height="132" rx="16" fill="${C.latar}" opacity="0.85" stroke="${C.tinta}" stroke-width="8"/>${teks(-lebar(s, 68, 800) / 2, 24, s, { size: 68, w: 800, warna: C.tinta })}</g>`)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuTrader }
