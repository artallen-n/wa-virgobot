// modul/akun/kartu-judol.js — skin .profile "Judol" (PNG 1600x900): parodi situs "gacor" lokal bercorak Jawa Barat. Bukan modul perintah.
// Semua hiasan digambar sendiri sebagai SVG (mega mendung, tahu Sumedang, es teh plastik, angklung), tanpa logo/nama situs asli.
// Angka RTP hanya hiasan (pola tetap per pemain). Pemain sudahmati = RUNGKAD.
const crypto = require('crypto')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#14062E', panel: '#22104A', dalam: '#2F1863', tinta: '#FFFFFF', redup: '#BCA9E8',
  kuning: '#FFE600', pink: '#FF2E93', sian: '#22E5FF', hijau: '#7CFF4F', hitam: '#14062E',
}

const panel = (x, y, l, t, garis) => `<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="18" fill="${C.panel}" stroke="${garis}" stroke-width="3"/>`

// Awan mega mendung (batik Cirebon): lapisan lengkung bertumpuk
const awan = (x, y, s, opacity) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-width="7" stroke-linecap="round" opacity="${opacity}">${
  [[C.sian, 1], [C.pink, 0.78], [C.kuning, 0.56]].map(([warna, k]) =>
    `<path transform="scale(${k})" d="M-120 20C-150 20-150-26-110-26C-112-62-56-74-38-46C-26-92 48-92 56-48C76-76 130-60 122-24C156-28 160 20 126 20C96 20 96 46 60 40C30 36 26 20 0 28C-30 38-42 16-66 26C-90 36-96 20-120 20Z" stroke="${warna}"/>`).join('')
}</g>`

// Simbol gulungan, digambar di kotak 100x100
const SIMBOL = {
  tahu: '<path d="M12 40L50 22L90 36L54 56Z" fill="#FFD36B"/><path d="M12 40L54 56V86L14 68Z" fill="#D9932B"/><path d="M54 56L90 36V64L54 86Z" fill="#B87418"/><path d="M34 40l5 2M56 34l5 2M66 42l5-2" stroke="#B87418" stroke-width="4" stroke-linecap="round"/>',
  esteh: '<path d="M62 6L52 40" stroke="#FF2E93" stroke-width="7" stroke-linecap="round"/><path d="M30 28Q50 40 70 28L82 74Q80 94 50 94Q20 94 18 74Z" fill="#E8F7FF" opacity="0.35" stroke="#E8F7FF" stroke-width="3"/><path d="M24 52Q50 60 76 52L81 74Q79 91 50 91Q21 91 19 74Z" fill="#C8741E"/><rect x="32" y="58" width="17" height="17" rx="3" fill="#FFF3D6" opacity="0.75" transform="rotate(-12 40 66)"/><rect x="52" y="66" width="15" height="15" rx="3" fill="#FFF3D6" opacity="0.6" transform="rotate(16 60 73)"/><path d="M38 24l12 9 12-9" fill="none" stroke="#FFE600" stroke-width="5"/>',
  angklung: '<path d="M12 84H90M20 84V14M20 20H84V84" stroke="#C98A3B" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    [[30, 24, 56], [48, 32, 48], [66, 42, 38]].map(([x, y, t]) => `<rect x="${x}" y="${y}" width="13" height="${t}" rx="6" fill="#F2C879" stroke="#8A5A1E" stroke-width="2.5"/>`).join(''),
  zonk: '<path d="M24 24L76 76M76 24L24 76" stroke="#FF2E93" stroke-width="16" stroke-linecap="round"/>',
}
const gulungan = (x, y, nama) =>
  `<rect x="${x}" y="${y}" width="190" height="150" rx="16" fill="${C.dalam}" stroke="${C.kuning}" stroke-width="4"/><g transform="translate(${x + 30} ${y + 10}) scale(1.3)">${SIMBOL[nama]}</g>`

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

  isi.push('<defs><clipPath id="foto"><rect x="72" y="208" width="320" height="320" rx="28"/></clipPath></defs>')
  isi.push(`<rect width="${W}" height="${H}" fill="${C.latar}"/>`)
  isi.push(awan(1010, 108, 0.8, 0.55) + awan(1500, 880, 1.2, 0.35) + awan(60, 884, 1, 0.35))

  // Teks berjalan
  const berita = mati
    ? `TURUT BERDUKA CITA  •  ${nama} RUNGKAD TOTAL  •  POLA GACORNYA TIDAK IKUT DIBAWA MATI`
    : `INFO GACOR  •  ${nama} LAGI HOKI (KATANYA)  •  ANTI RUNGKAD*  •  *SYARAT & KETENTUAN: TETAP RUNGKAD`
  isi.push(`<rect width="${W}" height="54" fill="${mati ? C.tinta : C.kuning}"/>`)
  isi.push(pas(32, 37, berita, { size: 26, min: 16, maks: 1536, w: 800, warna: C.hitam }))

  // Kepala situs
  const merek = `${namaBot} GACOR 88`
  isi.push(pas(34, 135, merek, { size: 66, min: 28, maks: 760, w: 'judul', warna: C.kuning }))
  isi.push(teks(36, 164, 'SITUS PARODI PALING GACOR SE-JAWA BARAT', { size: 18, w: 800, warna: C.sian }))
  isi.push(teks(1566, 108, 'ID MEMBER', { size: 18, w: 800, warna: C.redup, rata: 'kanan' }))
  isi.push(teks(1566, 144, data.nomorKartu || '-', { size: 28, w: 800, warna: C.tinta, rata: 'kanan' }))

  // ----- kiri: member -----
  isi.push(panel(32, 184, 400, 660, C.pink))
  isi.push(`<rect x="72" y="208" width="320" height="320" rx="28" fill="${C.dalam}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="72" y="208" width="320" height="320" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 92, 232, 280, C.redup)}</g>`)
  if (mati) isi.push(`<g clip-path="url(#foto)"><path d="M290 190L420 320V372L238 190Z" fill="#000000"/></g>`)
  isi.push(`<rect x="72" y="208" width="320" height="320" rx="28" fill="none" stroke="${mati ? C.tinta : C.kuning}" stroke-width="${mati ? 10 : 6}"/>`)
  isi.push(tengah(232, 582, nama, { size: 40, min: 24, maks: 360, w: 800, warna: C.tinta }))
  isi.push(`<rect x="72" y="600" width="320" height="42" rx="21" fill="${mati ? C.tinta : C.pink}"/>`)
  isi.push(tengah(232, 629, mati ? 'ALMARHUM · RUNGKAD' : 'MEMBER VVIP ULTRA PRO MAX', { size: 20, min: 14, maks: 296, w: 800, warna: mati ? C.hitam : C.tinta }))
  isi.push(teks(72, 694, 'LEVEL', { size: 22, w: 800, warna: C.sian }))
  isi.push(pas(72, 766, String(data.level), { size: 72, min: 24, maks: 120, w: 'judul', warna: C.tinta }))
  isi.push(teks(220, 694, 'XP', { size: 22, w: 800, warna: C.sian }))
  isi.push(pas(220, 736, angka(data.xp), { size: 34, min: 16, maks: 172, w: 800, warna: C.tinta }))
  if (lebar(angka(data.xp), 16, 800) > 172) terpotong.info.push({ label: 'XP', nilai: angka(data.xp) })
  if (data.xpNaik !== null && data.xpNaik !== undefined) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    isi.push(`<rect x="72" y="788" width="320" height="14" rx="7" fill="${C.dalam}"/>`)
    if (p > 0) isi.push(`<rect x="72" y="788" width="${Math.max(14, 320 * p)}" height="14" rx="7" fill="${C.hijau}"/>`)
    isi.push(pas(72, 828, `naik level di ${angka(data.xpNaik)} XP`, { size: 18, min: 14, maks: 320, w: 600, warna: C.redup }))
  }

  // ----- tengah: saldo, gulungan, data -----
  const wallet = data.info.find((it) => it.label === 'Wallet')?.nilai || '-'
  isi.push(panel(456, 184, 664, 124, C.kuning))
  isi.push(teks(788 - lebar(mati ? 'SALDO WARISAN' : 'SALDO MEMBER', 18, 800) / 2, 214, mati ? 'SALDO WARISAN' : 'SALDO MEMBER', { size: 18, w: 800, warna: C.redup }))
  isi.push(tengah(788, 288, wallet, { size: 66, min: 22, maks: 624, w: 'judul', warna: C.kuning }))
  if (adaHilang(wallet, 'judul') || lebar(bersih(wallet, f.judul), 22, 'judul') > 624) terpotong.info.push({ label: 'Wallet', nilai: wallet })

  const reel = mati ? ['zonk', 'zonk', 'zonk'] : ['tahu', 'esteh', 'angklung']
  reel.forEach((s, i) => isi.push(gulungan(477 + i * 216, 324, s)))
  const seruan = mati ? 'SALDO AMBLAS, NYAWA IKUT WD' : 'SCATTER TAHU SUMEDANG, MAXWIN DI HATI'
  isi.push(tengah(788, 508, seruan, { size: 26, min: 18, maks: 650, w: 'judul', warna: mati ? C.tinta : C.hijau }))

  isi.push(panel(456, 524, 664, 320, C.sian))
  isi.push(judul(482, 566, 'DATA MEMBER', C.sian))
  const baris = data.info.filter((it) => it.label !== 'Wallet').slice(0, 7)
  baris.push({ label: 'Pajangan', nilai: data.pajangan || 'Tidak ada', pajangan: true })
  baris.forEach((it, i) => {
    const x = 482 + (i % 2) * 316
    const y = 604 + Math.floor(i / 2) * 64
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 17, 700) > 296) {
      if (it.pajangan) terpotong.pajangan = !!data.pajangan
      else terpotong.info.push({ label: it.label, nilai: it.nilai })
    }
    isi.push(teks(x, y, it.label.toUpperCase(), { size: 16, w: 800, warna: C.redup, maks: 296 }))
    isi.push(pas(x, y + 30, nilai, { size: 26, min: 17, maks: 296, w: 700, warna: C.tinta }))
  })

  // ----- kanan: RTP, badge, testimoni -----
  isi.push(panel(1144, 184, 424, 240, C.hijau))
  isi.push(judul(1170, 228, mati ? 'RTP MATI' : 'RTP LIVE', C.hijau))
  ;['Odading Maxwin', 'Cireng Scatter', 'Seblak Pedas 88'].forEach((game, i) => {
    const y = 268 + i * 54
    const rtp = mati ? 0 : 70 + (acak[i] % 29)
    isi.push(teks(1170, y, game, { size: 22, w: 700, warna: C.tinta }))
    isi.push(teks(1542, y, `${rtp}%`, { size: 22, w: 800, warna: C.kuning, rata: 'kanan' }))
    isi.push(`<rect x="1170" y="${y + 10}" width="372" height="12" rx="6" fill="${C.dalam}"/>`)
    if (rtp) isi.push(`<rect x="1170" y="${y + 10}" width="${3.72 * rtp}" height="12" rx="6" fill="${[C.hijau, C.sian, C.pink][i]}"/>`)
  })

  isi.push(panel(1144, 440, 424, 224, C.kuning))
  isi.push(judul(1170, 484, 'BADGE MEMBER', C.kuning))
  const muat = data.medali.length > 5 ? 4 : data.medali.length
  const medali = data.medali.slice(0, muat)
  if (data.medali.length > muat) medali.push(`+${data.medali.length - muat} lainnya`)
  if (!medali.length) medali.push('Belum ada medali')
  medali.forEach((m, i) => {
    const y = 518 + i * 32
    isi.push(`<circle cx="1180" cy="${y - 7}" r="9" fill="${C.kuning}" stroke="${C.pink}" stroke-width="3"/>`)
    isi.push(pas(1202, y, m, { size: 22, min: 16, maks: 340, w: 600, warna: C.tinta }))
  })
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m, 600) || lebar(bersih(m, f[600]), 16, 600) > 340)

  isi.push(panel(1144, 680, 424, 164, C.pink))
  isi.push(judul(1170, 722, mati ? 'PESAN TERAKHIR' : 'TESTIMONI MEMBER', C.pink))
  const bio = bungkus(data.bio || 'Belum ada bio.', 20, 372, 4)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(teks(1170, 752 + i * 26, b, { size: 20, warna: C.tinta })))

  isi.push(teks(800, 880, 'Hanya parodi. Judi bikin rungkad, yang gacor cuma dompet bandar', { size: 18, w: 600, warna: C.redup, rata: 'kiri' }).replace('<path ', `<path transform="translate(${-lebar('Hanya parodi. Judi bikin rungkad, yang gacor cuma dompet bandar', 18, 600) / 2} 0)" `))

  if (mati) {
    const s = 'RUNGKAD'
    isi.push(`<g transform="translate(788 399) rotate(-5)"><rect x="-220" y="-60" width="440" height="120" rx="16" fill="${C.latar}" opacity="0.9" stroke="${C.tinta}" stroke-width="9"/>${teks(-lebar(s, 76, 'judul') / 2, 29, s, { size: 76, w: 'judul', warna: C.tinta })}</g>`)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuJudol }
