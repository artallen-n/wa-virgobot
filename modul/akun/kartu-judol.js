// modul/akun/kartu-judol.js — skin .profile "Judol" (PNG 1600x900): lobi situs slot fiktif lengkap dengan pop-up iklan. Bukan modul perintah.
// Semua hiasan digambar sendiri sebagai SVG, tanpa logo/nama situs atau game asli, tanpa tautan/kontak. Disclaimer parodi di bawah wajib ada.
// Angka jackpot & RTP hanya hiasan (pola tetap per pemain). Pop-up hanya menimpa area gulungan supaya data pemain tidak tertutup.
const crypto = require('crypto')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#0B0614', panel: '#1A0F2B', dalam: '#2B1A45', tinta: '#FFFFFF', redup: '#AD9CC9',
  emas: '#FFC83D', emasMuda: '#FFF0B0', merah: '#E5213F', hijau: '#2EE88A', hitam: '#14080A',
}

const kotak = (x, y, l, t, r, isi, garis, tebal = 2) =>
  `<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="${r}" fill="${isi}"${garis ? ` stroke="${garis}" stroke-width="${tebal}"` : ''}/>`
const panel = (x, y, l, t) => kotak(x, y, l, t, 18, C.panel, '#4A2F6E')

// Simbol gulungan, digambar di kotak 100x100
const SIMBOL = {
  tujuh: '<path d="M20 14H82V30L54 88H30L58 34H36V44H20Z" fill="#E5213F" stroke="#FFC83D" stroke-width="5" stroke-linejoin="round"/>',
  permata: '<path d="M28 18H72L92 42L50 88L8 42Z" fill="#37C8FF"/><path d="M8 42H92M28 18L40 42L50 88L60 42L72 18M40 42L50 18L60 42" fill="none" stroke="#DDF6FF" stroke-width="3" stroke-linejoin="round"/>',
  mahkota: '<path d="M12 30L32 52L50 18L68 52L88 30L80 74H20Z" fill="#FFC83D" stroke="#FFF0B0" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="78" width="60" height="10" rx="3" fill="#FFC83D"/><circle cx="50" cy="62" r="7" fill="#E5213F"/>',
  silang: '<path d="M24 24L76 76M76 24L24 76" stroke="#8A7A9E" stroke-width="14" stroke-linecap="round"/>',
}
const gulungan = (x, y, nama) =>
  `${kotak(x, y, 190, 190, 16, 'url(#gulung)', C.emas, 4)}<g transform="translate(${x + 25} ${y + 25}) scale(1.4)">${SIMBOL[nama]}</g>`

// Jendela iklan: bingkai berbayang, kepala berwarna, dan tombol tutup di pojok
const popup = (x, y, l, t, warna, miring, isiDalam) => `<g transform="rotate(${miring} ${x + l / 2} ${y + t / 2})">
${kotak(x + 8, y + 12, l, t, 20, '#000000').replace('/>', ' opacity="0.55"/>')}
${kotak(x, y, l, t, 20, warna, C.emas, 5)}
${isiDalam}
<circle cx="${x + l - 4}" cy="${y + 4}" r="19" fill="${C.tinta}" stroke="${C.hitam}" stroke-width="3"/>
<path d="M${x + l - 11} ${y - 3}l14 14m0-14l-14 14" stroke="${C.hitam}" stroke-width="4" stroke-linecap="round"/></g>`

async function buatKartuJudol(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const acak = crypto.createHash('sha256').update(String(data.nomorKartu || '')).digest()
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  const judul = (x, y, s, warna) => teks(x, y, s, { size: 30, w: 'judul', warna })
  const namaBot = (bersih(data.bot, f.judul) || 'VirgoBot').toUpperCase()
  const nama = data.nama || 'Pengguna'

  isi.push(`<defs><clipPath id="foto"><rect x="72" y="208" width="320" height="320" rx="28"/></clipPath>
<linearGradient id="latar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A0B2E"/><stop offset="0.45" stop-color="${C.latar}"/></linearGradient>
<linearGradient id="emas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.emasMuda}"/><stop offset="1" stop-color="#F0A415"/></linearGradient>
<linearGradient id="gulung" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160B26"/><stop offset="0.5" stop-color="#3B2560"/><stop offset="1" stop-color="#160B26"/></linearGradient></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="url(#latar)"/>`)

  // Teks berjalan
  const berita = mati
    ? `INFO AKUN  •  Akun ${nama} telah dinonaktifkan  •  Turut berduka cita`
    : `Selamat datang, ${nama}  •  Bonus harian sudah tersedia  •  Penarikan diproses 24 jam  •  Jaga kerahasiaan akun Anda`
  isi.push(`<rect width="${W}" height="46" fill="${C.merah}"/>`)
  isi.push(pas(32, 31, berita, { size: 21, min: 14, maks: 1536, w: 700, warna: C.tinta }))

  // Kepala situs: merek, menu, saldo
  const wallet = data.info.find((it) => it.label === 'Wallet')?.nilai || '-'
  isi.push(pas(34, 132, `${namaBot}88`, { size: 68, min: 28, maks: 500, w: 'judul', warna: C.emas }))
  isi.push(teks(36, 164, 'SLOT ONLINE  •  MEMBER AREA', { size: 17, w: 800, warna: C.redup }))
  ;['LOBBY', 'SLOT', 'PROMO', 'VIP'].forEach((m, i) => {
    const x = 560 + i * 140
    isi.push(kotak(x, 90, 126, 52, 26, i === 0 ? 'url(#emas)' : C.panel, i === 0 ? null : '#4A2F6E'))
    isi.push(tengah(x + 63, 124, m, { size: 22, min: 16, maks: 110, w: 800, warna: i === 0 ? C.hitam : C.tinta }))
  })
  isi.push(kotak(1144, 66, 424, 100, 18, C.panel, C.emas, 3))
  isi.push(teks(1168, 96, mati ? 'SALDO TERAKHIR' : 'SALDO AKUN', { size: 17, w: 800, warna: C.redup }))
  isi.push(pas(1168, 148, wallet, { size: 46, min: 20, maks: 376, w: 'judul', warna: C.emas }))
  if (adaHilang(wallet, 'judul') || lebar(bersih(wallet, f.judul), 20, 'judul') > 376) terpotong.info.push({ label: 'Wallet', nilai: wallet })

  // ----- kiri: member -----
  isi.push(panel(32, 184, 400, 660))
  isi.push(`<rect x="72" y="208" width="320" height="320" rx="28" fill="${C.dalam}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="72" y="208" width="320" height="320" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 92, 232, 280, C.redup)}</g>`)
  if (mati) isi.push(`<g clip-path="url(#foto)"><path d="M290 190L420 320V372L238 190Z" fill="#000000"/></g>`)
  isi.push(`<rect x="72" y="208" width="320" height="320" rx="28" fill="none" stroke="${mati ? C.redup : C.emas}" stroke-width="6"/>`)
  isi.push(tengah(232, 582, nama, { size: 40, min: 24, maks: 360, w: 800, warna: C.tinta }))
  isi.push(`<rect x="72" y="600" width="320" height="42" rx="21" fill="${mati ? C.redup : 'url(#emas)'}"/>`)
  isi.push(tengah(232, 629, mati ? 'ALMARHUM' : 'MEMBER VVIP ULTRA PRO MAX', { size: 20, min: 14, maks: 296, w: 800, warna: C.hitam }))
  isi.push(tengah(232, 662, `ID ${data.nomorKartu || '-'}`, { size: 16, min: 12, maks: 320, w: 600, warna: C.redup }))
  isi.push(teks(72, 694, 'LEVEL', { size: 22, w: 800, warna: C.redup }))
  isi.push(pas(72, 766, String(data.level), { size: 72, min: 24, maks: 120, w: 'judul', warna: C.tinta }))
  isi.push(teks(220, 694, 'XP', { size: 22, w: 800, warna: C.redup }))
  isi.push(pas(220, 736, angka(data.xp), { size: 34, min: 16, maks: 172, w: 800, warna: C.tinta }))
  if (lebar(angka(data.xp), 16, 800) > 172) terpotong.info.push({ label: 'XP', nilai: angka(data.xp) })
  if (data.xpNaik !== null && data.xpNaik !== undefined) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    isi.push(`<rect x="72" y="788" width="320" height="14" rx="7" fill="${C.dalam}"/>`)
    if (p > 0) isi.push(`<rect x="72" y="788" width="${Math.max(14, 320 * p)}" height="14" rx="7" fill="url(#emas)"/>`)
    isi.push(pas(72, 828, `Level berikutnya: ${angka(data.xpNaik)} XP`, { size: 18, min: 14, maks: 320, w: 600, warna: C.redup }))
  }

  // ----- tengah: jackpot, gulungan, data -----
  isi.push(panel(456, 184, 664, 362))
  isi.push(tengah(788, 216, 'PROGRESSIVE JACKPOT', { size: 18, min: 14, maks: 600, w: 800, warna: C.redup }))
  const jackpot = `Rp${angka(1000000000 + (acak.readUInt32BE(4) % 8999999999))}`
  isi.push(tengah(788, 280, mati ? 'Rp0' : jackpot, { size: 62, min: 30, maks: 624, w: 'judul', warna: C.emas }))
  const reel = mati ? ['silang', 'silang', 'silang'] : ['tujuh', 'permata', 'mahkota']
  reel.forEach((s, i) => isi.push(gulungan(477 + i * 216, 300, s)))
  isi.push(kotak(668, 502, 240, 34, 17, mati ? C.dalam : C.merah))
  isi.push(tengah(788, 526, mati ? 'OFFLINE' : 'PUTAR', { size: 20, min: 14, maks: 200, w: 800, warna: C.tinta }))

  isi.push(panel(456, 562, 664, 282))
  isi.push(judul(482, 602, 'DATA MEMBER', C.emas))
  const baris = data.info.filter((it) => it.label !== 'Wallet').slice(0, 7)
  baris.push({ label: 'Pajangan', nilai: data.pajangan || 'Tidak ada', pajangan: true })
  baris.forEach((it, i) => {
    const x = 482 + (i % 2) * 316
    const y = 636 + Math.floor(i / 2) * 56
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 17, 700) > 296) {
      if (it.pajangan) terpotong.pajangan = !!data.pajangan
      else terpotong.info.push({ label: it.label, nilai: it.nilai })
    }
    isi.push(teks(x, y, it.label.toUpperCase(), { size: 16, w: 800, warna: C.redup, maks: 296 }))
    isi.push(pas(x, y + 28, nilai, { size: 25, min: 17, maks: 296, w: 700, warna: C.tinta }))
  })

  // ----- kanan: RTP, badge, bio -----
  isi.push(panel(1144, 184, 424, 240))
  isi.push(judul(1170, 228, 'RTP LIVE', C.emas))
  isi.push(`<circle cx="1536" cy="218" r="8" fill="${mati ? C.redup : C.hijau}"/>`)
  ;['Lucky Seven', 'Diamond Rush', 'Royal Crown'].forEach((game, i) => {
    const y = 268 + i * 54
    const rtp = mati ? 0 : 70 + (acak[i] % 29)
    isi.push(teks(1170, y, game, { size: 22, w: 700, warna: C.tinta }))
    isi.push(teks(1542, y, `${rtp}%`, { size: 22, w: 800, warna: C.hijau, rata: 'kanan' }))
    isi.push(`<rect x="1170" y="${y + 10}" width="372" height="12" rx="6" fill="${C.dalam}"/>`)
    if (rtp) isi.push(`<rect x="1170" y="${y + 10}" width="${3.72 * rtp}" height="12" rx="6" fill="${C.hijau}"/>`)
  })

  isi.push(panel(1144, 440, 424, 224))
  isi.push(judul(1170, 484, 'BADGE MEMBER', C.emas))
  const muat = data.medali.length > 5 ? 4 : data.medali.length
  const medali = data.medali.slice(0, muat)
  if (data.medali.length > muat) medali.push(`+${data.medali.length - muat} lainnya`)
  if (!medali.length) medali.push('Belum ada medali')
  medali.forEach((m, i) => {
    const y = 518 + i * 32
    isi.push(`<circle cx="1180" cy="${y - 7}" r="9" fill="${C.emas}" stroke="${C.emasMuda}" stroke-width="3"/>`)
    isi.push(pas(1202, y, m, { size: 22, min: 16, maks: 340, w: 600, warna: C.tinta }))
  })
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m, 600) || lebar(bersih(m, f[600]), 16, 600) > 340)

  isi.push(panel(1144, 680, 424, 164))
  isi.push(judul(1170, 722, mati ? 'PESAN TERAKHIR' : 'BIO MEMBER', C.emas))
  const bio = bungkus(data.bio || 'Belum ada bio.', 20, 372, 4)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1170, 752 + i * 26, b, { size: 20, warna: C.tinta })))

  isi.push(teks(800, 880, 'Hanya parodi. Judi bikin rungkad, yang gacor cuma dompet bandar', { size: 18, w: 600, warna: C.redup, rata: 'kiri' }).replace('<path ', `<path transform="translate(${-lebar('Hanya parodi. Judi bikin rungkad, yang gacor cuma dompet bandar', 18, 600) / 2} 0)" `))

  // ----- pop-up iklan (paling atas; dibatasi di area gulungan) -----
  if (mati) {
    isi.push(popup(568, 336, 440, 132, C.panel, -3,
      tengah(788, 392, 'AKUN DINONAKTIFKAN', { size: 38, min: 24, maks: 400, w: 'judul', warna: C.tinta }) +
      tengah(788, 436, 'Member telah berpulang', { size: 20, min: 14, maks: 400, w: 600, warna: C.redup })))
  } else {
    isi.push(popup(918, 432, 170, 108, '#5B21B6', 6,
      tengah(1003, 482, 'FREE SPIN', { size: 32, min: 20, maks: 156, w: 'judul', warna: C.tinta }) +
      tengah(1003, 522, '50x', { size: 34, min: 20, maks: 156, w: 'judul', warna: C.emasMuda })))
    isi.push(popup(538, 370, 380, 176, C.merah, -4,
      tengah(728, 408, 'PROMO NEW MEMBER', { size: 19, min: 14, maks: 340, w: 800, warna: C.tinta }) +
      tengah(728, 476, 'BONUS 100%', { size: 64, min: 36, maks: 344, w: 'judul', warna: C.emasMuda }) +
      kotak(618, 490, 220, 42, 21, 'url(#emas)') +
      tengah(728, 518, 'KLAIM SEKARANG', { size: 19, min: 14, maks: 200, w: 800, warna: C.hitam })))
    isi.push(popup(470, 292, 268, 76, '#0F5C3A', 3,
      `<circle cx="502" cy="330" r="18" fill="${C.hijau}"/><path d="M493 330l7 7 12-14" fill="none" stroke="${C.hitam}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      teks(530, 324, 'Withdraw berhasil', { size: 18, w: 800, warna: C.tinta, maks: 196 }) +
      teks(530, 350, 'Member ***a12 • 1 mnt lalu', { size: 15, w: 600, warna: '#BDF5D8', maks: 196 })))
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuJudol }
