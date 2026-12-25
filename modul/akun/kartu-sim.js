// modul/akun/kartu-sim.js — skin .profile "SIM" (PNG 1600x900): parodi "Surat Izin Main". Bukan modul perintah.
// Sengaja parodi: tanpa lambang negara/kepolisian dan ada tulisan bukan dokumen resmi. Golongan dari level (hiasan).
const crypto = require('crypto')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#1E2A36', kartu: '#F4F8FA', biru: '#0F6E8C', biruMuda: '#D7ECF2', tinta: '#10212B',
  redup: '#5B7784', garis: '#B6D5DF', kuning: '#F6B81A', merah: '#C62F3B', aspal: '#3A444E',
}
const GOLONGAN = [[35, 'B2'], [20, 'B1'], [10, 'A'], [0, 'C']]

async function buatKartuSim(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const hash = crypto.createHash('sha256').update(String(data.nomorKartu || '')).digest()
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const label = (x, y, s) => teks(x, y, s, { size: 16, w: 800, warna: C.biru })
  const gol = GOLONGAN.find(([min]) => (data.level | 0) >= min)?.[1] || 'C'
  const namaBot = (bersih(data.bot, f.judul) || 'VirgoBot').toUpperCase()

  isi.push('<defs><clipPath id="kartu"><rect x="40" y="40" width="1520" height="820" rx="44"/></clipPath><clipPath id="foto"><rect x="88" y="222" width="300" height="370" rx="14"/></clipPath></defs>')
  isi.push(`<rect width="${W}" height="${H}" fill="${C.latar}"/><rect x="40" y="40" width="1520" height="820" rx="44" fill="${C.kartu}"/>`)

  // latar: garis gelombang halus, kepala, dan jalan di bawah
  isi.push('<g clip-path="url(#kartu)">')
  isi.push(Array.from({ length: 16 }, (_, i) => `<path d="M40 ${220 + i * 36}C440 ${150 + i * 36} 900 ${300 + i * 36} 1560 ${200 + i * 36}" fill="none" stroke="${C.biruMuda}" stroke-width="2"/>`).join(''))
  isi.push(`<rect x="40" y="40" width="1520" height="150" fill="${C.biru}"/><rect x="40" y="190" width="1520" height="10" fill="${C.kuning}"/>`)
  isi.push(`<rect x="40" y="806" width="1520" height="54" fill="${C.aspal}"/><path d="M60 833H1560" stroke="${C.kuning}" stroke-width="6" stroke-dasharray="46 30"/>`)
  isi.push('</g>')

  // kepala
  isi.push(pas(88, 122, 'SURAT IZIN MAIN', { size: 62, min: 40, maks: 700, w: 'judul', warna: '#FFFFFF' }))
  isi.push(pas(90, 164, `SATUAN LALU LINTAS CHAT ${namaBot}  •  BUKAN DOKUMEN RESMI`, { size: 20, min: 14, maks: 900, w: 800, warna: C.biruMuda }))
  isi.push(`<rect x="1370" y="62" width="150" height="108" rx="18" fill="#FFFFFF"/>`)
  isi.push(tengah(1445, 90, 'GOLONGAN', { size: 16, min: 16, maks: 130, w: 800, warna: C.redup }))
  isi.push(tengah(1445, 156, gol, { size: 62, min: 40, maks: 130, w: 'judul', warna: C.biru }))

  // ----- kiri: foto + tanda tangan -----
  isi.push(`<rect x="88" y="222" width="300" height="370" rx="14" fill="${C.biruMuda}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="88" y="222" width="300" height="370" preserveAspectRatio="xMidYMid slice" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 98, 272, 280, C.redup)}</g>`)
  if (mati) isi.push('<g clip-path="url(#foto)"><path d="M288 212L398 322V378L232 212Z" fill="#000000"/></g>')
  isi.push(`<rect x="88" y="222" width="300" height="370" rx="14" fill="none" stroke="${mati ? C.tinta : C.biru}" stroke-width="${mati ? 10 : 5}"/>`)
  // coretan tanda tangan: bentuknya tetap per pemain
  const ttd = Array.from({ length: 6 }, (_, i) => `Q${128 + i * 36} ${612 + (hash[i] % 52)} ${146 + i * 36} ${636 + (hash[i + 6] % 14)}`).join('')
  isi.push(`<path d="M112 646${ttd}" fill="none" stroke="${C.tinta}" stroke-width="3" stroke-linecap="round"/><path d="M108 680H368" stroke="${C.garis}" stroke-width="2"/>`)
  isi.push(tengah(238, 702, 'Tanda tangan pemegang', { size: 15, min: 15, maks: 260, w: 600, warna: C.redup }))
  isi.push(label(88, 742, 'BERLAKU SAMPAI'))
  isi.push(pas(88, 778, mati ? 'DICABUT PERMANEN' : 'SEUMUR HIDUP', { size: 26, min: 18, maks: 300, w: 800, warna: mati ? C.merah : C.tinta }))

  // ----- tengah: data pemegang -----
  isi.push(label(432, 244, '1. NAMA PEMEGANG'))
  isi.push(pas(432, 290, data.nama || 'Pengguna', { size: 42, min: 22, maks: 660, w: 800, warna: C.tinta }))
  isi.push(label(432, 328, '2. NOMOR SIM'))
  isi.push(teks(432, 362, data.nomorKartu || '-', { size: 28, w: 700, warna: C.tinta }))
  const baris = data.info.slice(0, 8)
  baris.forEach((it, i) => {
    const x = 432 + (i % 2) * 340
    const y = 406 + Math.floor(i / 2) * 64
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 17, 700) > 316) terpotong.info.push({ label: it.label, nilai: it.nilai })
    isi.push(teks(x, y, `${i + 3}. ${it.label.toUpperCase()}`, { size: 16, w: 800, warna: C.biru, maks: 316 }))
    isi.push(pas(x, y + 30, nilai, { size: 26, min: 17, maks: 316, w: 700, warna: C.tinta }))
  })

  // level + XP sebagai indikator bensin
  isi.push(label(432, 686, 'LEVEL'))
  isi.push(pas(432, 764, String(data.level), { size: 70, min: 22, maks: 130, w: 'judul', warna: C.biru }))
  isi.push(label(590, 686, 'BENSIN (XP)'))
  isi.push(pas(590, 724, angka(data.xp), { size: 30, min: 16, maks: 500, w: 800, warna: C.tinta }))
  if (data.xpNaik !== null && data.xpNaik !== undefined) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    for (let i = 0; i < 20; i++) isi.push(`<rect x="${590 + i * 25}" y="738" width="20" height="22" rx="4" fill="${i < Math.round(p * 20) ? C.kuning : C.biruMuda}"/>`)
    isi.push(pas(590, 788, `naik level di ${angka(data.xpNaik)} XP`, { size: 17, min: 14, maks: 500, w: 600, warna: C.redup }))
  }

  // ----- kanan: prestasi, penumpang, catatan -----
  isi.push(`<path d="M1122 222V788" stroke="${C.garis}" stroke-width="3"/>`)
  isi.push(label(1152, 244, 'PRESTASI BERKENDARA'))
  const muat = data.medali.length > 6 ? 5 : data.medali.length
  const medali = data.medali.slice(0, muat)
  if (data.medali.length > muat) medali.push(`+${data.medali.length - muat} lainnya`)
  if (!medali.length) medali.push('Belum ada medali')
  medali.forEach((m, i) => {
    const y = 282 + i * 32
    isi.push(`<circle cx="1160" cy="${y - 7}" r="8" fill="${C.kuning}" stroke="${C.biru}" stroke-width="3"/>`)
    isi.push(pas(1180, y, m, { size: 21, min: 16, maks: 330, w: 600, warna: C.tinta }))
  })
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m, 600) || lebar(bersih(m, f[600]), 16, 600) > 330)

  isi.push(label(1152, 508, 'PENUMPANG'))
  const paj = bungkus(data.pajangan || 'Jok belakang kosong', 22, 358, 2)
  if (data.pajangan) terpotong.pajangan = paj.terpotong || adaHilang(data.pajangan)
  paj.baris.forEach((b, i) => isi.push(teks(1152, 542 + i * 30, b, { size: 22, warna: C.tinta })))

  isi.push(label(1152, 632, mati ? 'PESAN TERAKHIR' : 'CATATAN'))
  const bio = bungkus(data.bio || 'Belum ada bio.', 21, 358, 5)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1152, 666 + i * 29, b, { size: 21, warna: C.tinta })))

  if (mati) {
    const s = 'SIM DICABUT'
    isi.push(`<g transform="translate(250 476) rotate(-14)"><rect x="-162" y="-44" width="324" height="88" rx="10" fill="${C.kartu}" opacity="0.93" stroke="${C.merah}" stroke-width="7"/>${teks(-lebar(s, 46, 'judul') / 2, 17, s, { size: 46, w: 'judul', warna: C.merah })}</g>`)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.2, brightness: 0.92 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuSim }
