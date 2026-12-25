// modul/akun/kartu-spreadsheet.js — skin .profile "Spreadsheet" (PNG 1600x900): lembar kerja data. Bukan modul perintah.
// Tanpa logo/nama aplikasi asli. Font DejaVu (aset/font/), ikon Tabler (aset/ikon/).
// Pemain sudahmati = berkas hanya-baca, galat #REF!, nama dicoret & tab arsip.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  kertas: '#FFFFFF', kepala: '#F1F3F4', garis: '#D5D9DE', tinta: '#1F2328', redup: '#667079',
  hijau: '#137A4B', hijauMuda: '#E3F2EA', hijauBar: '#8FD0AE', belang: '#F7F9FA',
  merah: '#B3261E', merahMuda: '#FBE9E7', galat: '#2B2F33',
}

// Baris 1-16 setinggi 44 px; kolom A-F
const ATAS = 146
const T = 44
const KOLOM = { A: [56, 200], B: [256, 200], C: [456, 270], D: [726, 370], E: [1096, 252], F: [1348, 252] }
const yB = (n) => ATAS + (n - 1) * T

const kotak = (x, y, l, t, isi, garis = C.garis, tebal = 1) =>
  `<rect x="${x}" y="${y}" width="${l}" height="${t}" fill="${isi}" stroke="${garis}" stroke-width="${tebal}"/>`

// Sel (boleh gabungan): dari kolom k1 s.d. k2, baris b1 s.d. b2
function sel(k1, b1, { k2 = k1, b2 = b1, isi = C.kertas } = {}) {
  const x = KOLOM[k1][0]
  const l = KOLOM[k2][0] + KOLOM[k2][1] - x
  const y = yB(b1)
  const t = (b2 - b1 + 1) * T
  return { x, y, l, t, svg: kotak(x, y, l, t, isi) }
}

async function buatKartuSpreadsheet(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const tulis = (x, y, s, size = 22, warna = C.tinta, w = 'ui', maks = 0) => isi.push(teks(x, y, s, { size, w, warna, maks }))
  const muat = (x, y, s, size, min, maks, warna = C.tinta, w = 'ui') => isi.push(pas(x, y, s, { size, min, maks, w, warna }))
  const lebarTampil = (s, size, w, maks) => Math.min(maks, lebar(bersih(s, f[w]), size, w))
  const tengah = (cx, y, s, size, warna, w = 'ui', maks = 9999, min = size) => {
    let u = size
    while (u > min && lebar(bersih(s, f[w]), u, w) > maks) u--
    tulis(cx - lebarTampil(s, u, w, maks) / 2, y, s, u, warna, w, maks)
  }
  const taruh = (s) => { isi.push(s.svg); return s }
  const kepalaTabel = (k1, b, judul, k2 = k1) => {
    const s = taruh(sel(k1, b, { k2, isi: C.hijau }))
    tulis(s.x + 14, s.y + 29, judul, 21, '#FFFFFF', 'uiB')
  }

  const namaBot = bersih(data.bot, f.uiB) || 'VirgoBot'
  const nama = bersih(data.nama, f.uiB) || 'Pengguna'

  isi.push(`<rect width="${W}" height="${H}" fill="${C.kertas}"/>`)

  // ----- bilah judul -----
  isi.push(`<rect width="${W}" height="60" fill="${C.hijau}"/>`)
  isi.push(ikon('zodiac-virgo', 14, 10, 40, '#FFFFFF'))
  muat(68, 39, `${namaBot} Sheets  ·  data_pemain${mati ? ' (hanya baca)' : ''}`, 26, 18, 1000, '#FFFFFF', 'uiB')
  isi.push(teks(1576, 38, `ID ${data.nomorKartu || '-'}`, { size: 20, w: 'mono', warna: '#FFFFFF', rata: 'kanan' }))

  // ----- bilah rumus -----
  isi.push(kotak(0, 60, W, 52, C.kertas))
  isi.push(kotak(10, 68, 112, 36, C.kertas))
  tengah(66, 93, 'A8', 20, C.tinta, 'mono')
  tulis(140, 94, 'fx', 24, C.redup, 'uiB')
  isi.push(`<path d="M182 70V102" stroke="${C.garis}" stroke-width="2"/>`)
  const rumus = mati ? '=CEK_HIDUP(A8)  →  #REF! pemain sudah meninggal' : `=PROFIL("${nama}")`
  muat(198, 93, rumus, 20, 14, 1380, mati ? C.merah : C.tinta, mati ? 'monoB' : 'mono')

  // ----- kepala kolom, nomor baris, kisi -----
  isi.push(kotak(0, 112, 56, 34, C.kepala))
  isi.push('<path d="M48 120V140H26Z" fill="#B8BEC5"/>')
  for (const [huruf, [x, l]] of Object.entries(KOLOM)) {
    const aktif = huruf === 'A' || huruf === 'B'
    isi.push(kotak(x, 112, l, 34, aktif ? C.hijauMuda : C.kepala))
    tengah(x + l / 2, 136, huruf, 19, aktif ? C.hijau : C.redup, aktif ? 'uiB' : 'ui')
  }
  for (let b = 1; b <= 16; b++) {
    const aktif = b === 8 || b === 9
    isi.push(kotak(0, yB(b), 56, T, aktif ? C.hijauMuda : C.kepala))
    tengah(28, yB(b) + 29, String(b), 19, aktif ? C.hijau : C.redup, aktif ? 'uiB' : 'ui')
    for (const k of Object.keys(KOLOM)) isi.push(sel(k, b).svg)
  }

  // ----- A1:B7 foto -----
  const sf = taruh(sel('A', 1, { k2: 'B', b2: 7 }))
  const sisi = 284
  const fx = sf.x + (sf.l - sisi) / 2
  const fy = sf.y + (sf.t - sisi) / 2
  isi.push(kotak(fx, fy, sisi, sisi, C.kepala))
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="${fx}" y="${fy}" width="${sisi}" height="${sisi}" href="${foto}"/>`
    : ikon('user', fx + 22, fy + 30, 240, '#A7AFB8'))
  isi.push(kotak(fx, fy, sisi, sisi, 'none', mati ? C.galat : C.garis, mati ? 6 : 2))
  if (mati) {
    isi.push(kotak(fx, fy + sisi - 86, sisi, 86, C.galat, C.galat))
    tengah(fx + sisi / 2, fy + sisi - 46, '#REF!', 40, '#FFFFFF', 'monoB')
    tengah(fx + sisi / 2, fy + sisi - 16, 'BARIS PEMAIN DIHAPUS', 20, '#FFFFFF', 'uiB')
  }

  // ----- A8:B9 nama (sel aktif) -----
  const sn = taruh(sel('A', 8, { k2: 'B', b2: 9 }))
  let uNama = 42
  while (uNama > 24 && lebar(nama, uNama, 'uiB') > sn.l - 28) uNama--
  tengah(sn.x + sn.l / 2, sn.y + 58, nama, uNama, C.tinta, 'uiB', sn.l - 28)
  if (mati) { // coret nama: tinggi garis mengikuti ukuran huruf
    const l = lebarTampil(nama, uNama, 'uiB', sn.l - 28)
    isi.push(`<path d="M${sn.x + (sn.l - l) / 2 - 6} ${sn.y + 58 - uNama * 0.33}h${l + 12}" stroke="${C.tinta}" stroke-width="4"/>`)
  }
  const namaTerpotong = adaHilang(data.nama, 'uiB') || lebar(nama, 24, 'uiB') > sn.l - 28
  if (namaTerpotong) terpotong.info.push({ label: 'Nama', nilai: data.nama })

  // ----- A10:B14 ringkasan -----
  const st = taruh(sel('A', 10, { k2: 'B', isi: mati ? C.galat : C.hijauMuda }))
  tengah(st.x + st.l / 2, st.y + 30, mati ? 'STATUS: ALMARHUM' : 'STATUS: AKTIF', 22, mati ? '#FFFFFF' : C.hijau, 'uiB')

  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const ringkas = [['Level', String(data.level)], ['XP', angka(data.xp)], ['Target XP', adaBatas ? angka(data.xpNaik) : '-']]
  ringkas.forEach(([label, nilai], i) => {
    const a = taruh(sel('A', 11 + i, { isi: C.belang }))
    tulis(a.x + 14, a.y + 29, label, 21, C.redup)
    const b = taruh(sel('B', 11 + i))
    let u = 26
    while (u > 13 && lebar(nilai, u, 'uiB') > 176) u--
    tulis(b.x + b.l - 12 - lebarTampil(nilai, u, 'uiB', 176), b.y + 30, nilai, u, C.tinta, 'uiB', 176) // angka rata kanan
    if (lebar(nilai, 13, 'uiB') > 176) terpotong.info.push({ label, nilai })
  })

  // ----- A14:B16 data bar XP -----
  const sp = taruh(sel('A', 14, { k2: 'B', b2: 16 }))
  const p = adaBatas ? Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal))) : 0
  tulis(sp.x + 14, sp.y + 34, 'Progres level', 21, C.redup)
  isi.push(teks(sp.x + sp.l - 14, sp.y + 34, adaBatas ? `${Math.floor(p * 100)}%` : '-', { size: 24, w: 'uiB', warna: C.tinta, rata: 'kanan' }))
  isi.push(kotak(sp.x + 14, sp.y + 56, sp.l - 28, 52, C.kertas))
  if (p > 0) isi.push(`<rect x="${sp.x + 14}" y="${sp.y + 56}" width="${(sp.l - 28) * p}" height="52" fill="${mati ? '#B8BEC5' : C.hijauBar}"/>`)
  for (let i = 1; i < 10; i++) isi.push(`<path d="M${sp.x + 14 + (i * (sp.l - 28)) / 10} ${sp.y + 56}v52" stroke="${C.kertas}" stroke-width="2"/>`)

  // ----- C1:D10 tabel data akun -----
  kepalaTabel('C', 1, 'Atribut')
  kepalaTabel('D', 1, 'Nilai')
  const info = data.info.slice(0, 9)
  info.forEach((it, i) => {
    const b = i + 2
    const latar = mati ? (i % 2 ? C.kertas : C.merahMuda) : (i % 2 ? C.kertas : C.belang)
    const a = taruh(sel('C', b, { isi: latar }))
    isi.push(ikon(it.ikon, a.x + 12, a.y + 9, 26, mati ? C.redup : C.hijau))
    tulis(a.x + 48, a.y + 29, it.label, 21, C.tinta, 'ui', a.l - 58)
    const v = taruh(sel('D', b, { isi: latar }))
    const nilai = bersih(it.nilai, f.ui) || '-'
    muat(v.x + 14, v.y + 30, nilai, 23, 16, v.l - 28)
    if (adaHilang(it.nilai, 'ui') || lebar(nilai, 16, 'ui') > v.l - 28) terpotong.info.push({ label: it.label, nilai: it.nilai })
  })

  // ----- E1:F10 medali, satu per baris -----
  kepalaTabel('E', 1, `Medali (${data.medali.length})`, 'F')
  const lebih = data.medali.length > 9
  const tampil = data.medali.slice(0, lebih ? 8 : 9)
  const barisMedali = lebih ? [...tampil, `+${data.medali.length - tampil.length} lainnya`] : tampil
  for (let i = 0; i < 9; i++) {
    const s = taruh(sel('E', i + 2, { k2: 'F', isi: i % 2 ? C.kertas : C.belang }))
    const m = barisMedali[i]
    if (m === undefined) {
      if (i === 0) tulis(s.x + 14, s.y + 29, 'Belum ada medali', 21, C.redup)
      continue
    }
    isi.push(ikon('trophy', s.x + 12, s.y + 9, 26, mati ? C.redup : C.hijau))
    muat(s.x + 50, s.y + 30, m, 22, 15, s.l - 62)
  }
  terpotong.medali = lebih || tampil.some((m) => adaHilang(m, 'ui') || lebar(bersih(m, f.ui), 15, 'ui') > 442)

  // ----- baris 11 pajangan, baris 12-16 bio -----
  const pl = taruh(sel('C', 11, { isi: C.hijauMuda }))
  tulis(pl.x + 14, pl.y + 29, 'Pajangan', 21, C.hijau, 'uiB')
  const pv = taruh(sel('D', 11, { k2: 'F' }))
  const pajangan = bersih(data.pajangan || '', f.ui) || (data.pajangan ? 'Lihat di pesan bawah gambar' : '-')
  muat(pv.x + 14, pv.y + 30, pajangan, 22, 16, pv.l - 28)
  terpotong.pajangan = !!data.pajangan && (adaHilang(data.pajangan, 'ui') || lebar(pajangan, 16, 'ui') > pv.l - 28)

  kepalaTabel('C', 12, 'Bio', 'F')
  const sb = taruh(sel('C', 13, { k2: 'F', b2: 16 }))
  const bio = bungkus(data.bio || 'Belum ada bio.', 23, sb.l - 32, 5, 'ui')
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b, 'ui')))
  bio.baris.forEach((s, i) => tulis(sb.x + 16, sb.y + 34 + i * 32, s, 23, data.bio ? C.tinta : C.redup))

  // Bingkai sel aktif digambar terakhir supaya tidak tertimpa sel lain
  const aktif = mati ? C.galat : C.hijau
  isi.push(kotak(sn.x, sn.y, sn.l, sn.t, 'none', aktif, 4))
  isi.push(kotak(sn.x + sn.l - 6, sn.y + sn.t - 6, 12, 12, aktif, C.kertas, 2))

  // ----- tab lembar & bilah status -----
  isi.push(kotak(0, 850, W, 50, C.kepala))
  const tab = mati ? ['Arsip Almarhum', 'Profil', 'Medali'] : ['Profil', 'Medali', 'Bio']
  let x = 56
  tab.forEach((s, i) => {
    const l = lebar(s, 21, i ? 'ui' : 'uiB') + 56
    if (!i) isi.push(`<rect x="${x}" y="850" width="${l}" height="50" fill="${C.kertas}"/><rect x="${x}" y="895" width="${l}" height="5" fill="${aktif}"/>`)
    tulis(x + 28, 882, s, 21, i ? C.redup : aktif, i ? 'ui' : 'uiB')
    x += l
  })
  const status = mati ? 'GALAT: 1 baris tidak ditemukan' : `SIAP  ·  ${info.length} baris data`
  isi.push(teks(1576, 882, status, { size: 20, w: 'ui', warna: mati ? C.merah : C.redup, rata: 'kanan' }))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuSpreadsheet }
