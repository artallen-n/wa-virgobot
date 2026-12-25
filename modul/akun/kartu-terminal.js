// modul/akun/kartu-terminal.js — skin .profile "Terminal" (PNG 1600x900): jendela command line. Bukan modul perintah.
// Foto profil diubah jadi ASCII art. Pemain sudahmati = "kernel panic".
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#030604', jendela: '#07110B', bilah: '#132418', garis: '#1F4D2E', tinta: '#C9FFD6',
  hijau: '#39E66B', redup: '#5E9E70', kuning: '#FFC857', merah: '#FF5C57',
}
const RAMP = ' .:-=+*#%@'

// Foto -> baris-baris ASCII (makin terang pikselnya makin padat hurufnya). Tanpa foto = ikon siluet.
async function ascii(sharp, foto, x, y, sisi, warna) {
  const size = 11
  const kolom = Math.floor(sisi / fonts().mono.getAdvanceWidth('M', size))
  const baris = Math.floor(sisi / size)
  const baca = (buf) => sharp(buf).rotate().flatten({ background: '#000000' }).resize(kolom, baris, { fit: 'fill' })
    .grayscale().normalise().raw().toBuffer({ resolveWithObject: true })
  const siluet = () => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#000"/>${ikon('user', 30, 30, 240, '#FFFFFF')}</svg>`)
  let hasil
  try {
    hasil = await baca(foto || siluet())
  } catch { hasil = await baca(siluet()) } // format foto tidak terbaca
  const { data, info } = hasil
  let svg = ''
  for (let j = 0; j < baris; j++) {
    let s = ''
    for (let i = 0; i < kolom; i++) s += RAMP[Math.floor((data[(j * kolom + i) * info.channels] / 256) * RAMP.length)]
    // tidak lewat teks(): spasi di awal & berderet harus dipertahankan
    svg += `<path d="${fonts().monoB.getPath(s, x, y + (j + 1) * size, size).toPathData(1)}" fill="${warna}"/>`
  }
  return svg
}

async function buatKartuTerminal(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []
  const terpotong = { info: [] }
  const mati = !!data.mati
  const aksen = mati ? C.merah : C.hijau
  const t = (id, en) => (data.en ? en : id)
  const angka = (n) => Number(n).toLocaleString(data.en ? 'en-US' : 'id-ID')
  const namaBot = bersih(data.bot, fonts().mono) || 'VirgoBot'
  const host = namaBot.toLowerCase().replace(/[^a-z0-9]/g, '') || 'virgobot'
  const user = mati ? (data.en ? 'ghost' : 'arwah') : (data.en ? 'player' : 'pemain')
  const mono = (x, y, s, size = 24, warna = C.tinta, w = 'mono', maks = 0) => isi.push(teks(x, y, s, { size, w, warna, maks }))
  const perintah = (x, y, cmd) => {
    const p = `${user}@${host}:~$`
    mono(x, y, p, 22, aksen, 'monoB', 420)
    mono(x + Math.min(420, lebar(p, 22, 'monoB')) + 14, y, cmd, 22, C.tinta)
  }

  // Jendela
  isi.push(`<rect width="${W}" height="${H}" fill="${C.latar}"/>`)
  isi.push(`<rect x="28" y="28" width="1544" height="844" rx="14" fill="${C.jendela}" stroke="${C.garis}" stroke-width="3"/>`)
  isi.push(`<path d="M28 84V42A14 14 0 0 1 42 28H1558A14 14 0 0 1 1572 42V84Z" fill="${C.bilah}"/>`)
  isi.push(['#FF5C57', '#FFC857', '#39E66B'].map((w, i) => `<circle cx="${62 + i * 32}" cy="56" r="9" fill="${w}"/>`).join(''))
  const judul = `${user}@${host}: ~/${t('profil', 'profile')}`
  mono(800 - Math.min(900, lebar(judul, 22, 'monoB')) / 2, 64, judul, 22, C.tinta, 'monoB', 900)

  // ----- kiri: foto ASCII, level, XP -----
  perintah(60, 128, t('./foto.sh', './photo.sh'))
  isi.push(await ascii(sharp, data.foto, 60, 148, 440, mati ? C.tinta : C.hijau))
  isi.push(`<rect x="52" y="144" width="456" height="452" fill="none" stroke="${C.garis}" stroke-width="2"/>`)

  mono(60, 652, 'LEVEL', 22, C.kuning, 'monoB')
  isi.push(pas(60, 724, String(data.level), { size: 72, min: 24, maks: 440, w: 'monoB', warna: C.tinta }))
  mono(60, 770, 'XP', 22, C.kuning, 'monoB')
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const xp = adaBatas ? `${angka(data.xp)} / ${angka(data.xpNaik)}` : angka(data.xp)
  isi.push(pas(110, 770, xp, { size: 24, min: 14, maks: 390, w: 'mono', warna: C.tinta }))
  if (lebar(xp, 14, 'mono') > 390) terpotong.info.push({ label: 'XP', nilai: xp })
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    const n = Math.round(p * 24)
    mono(60, 812, `[${'#'.repeat(n)}${'·'.repeat(24 - n)}] ${Math.floor(p * 100)}%`, 22, aksen, 'monoB', 440)
  }

  // ----- kanan -----
  const X = 556
  const L = 984
  perintah(X, 128, 'whoami')
  isi.push(pas(X, 184, data.nama || 'Pengguna', { size: 46, min: 24, maks: L, w: 'monoB', warna: aksen }))
  isi.push(`<path d="M${X} 204H${X + L}" stroke="${C.garis}" stroke-width="2" stroke-dasharray="8 6"/>`)

  data.info.slice(0, 8).forEach((it, i) => {
    const x = X + (i % 2) * 500
    const y = 244 + Math.floor(i / 2) * 64
    const nilai = bersih(it.nilai, fonts().monoB) || '-'
    if (adaHilang(it.nilai, 'monoB') || lebar(nilai, 17, 'monoB') > 470) terpotong.info.push({ label: it.label, nilai: it.nilai })
    mono(x, y, it.label.toLowerCase(), 18, C.kuning, 'mono', 470)
    isi.push(pas(x, y + 30, nilai, { size: 26, min: 17, maks: 470, w: 'monoB', warna: C.tinta }))
  })

  const bagian = (y, cmd, teksIsi, maksBaris, warna = C.tinta) => {
    perintah(X, y, cmd)
    const b = bungkus(teksIsi, 22, L, maksBaris, 'mono')
    if (!b.baris.length) b.baris.push(t('Lihat di pesan bawah gambar', 'See the message below'))
    b.baris.forEach((s, i) => mono(X, y + 34 + i * 30, s, 22, warna))
    return { potong: b.terpotong, bawah: y + 34 + (b.baris.length - 1) * 30 }
  }
  const medali = data.medali.join(', ')
  const med = bagian(522, t('ls medali/', 'ls medals/'), medali || t('(kosong)', '(empty)'), 3, medali ? C.hijau : C.redup)
  terpotong.medali = !!medali && (med.potong || data.medali.some((m) => adaHilang(m, 'mono')))
  const paj = bagian(med.bawah + 40, t('cat pajangan.txt', 'cat display.txt'), data.pajangan || t('(kosong)', '(empty)'), 1, data.pajangan ? C.tinta : C.redup)
  terpotong.pajangan = !!data.pajangan && (paj.potong || adaHilang(data.pajangan, 'mono'))
  const bio = bagian(paj.bawah + 40, 'cat bio.txt', data.bio || t('Belum ada bio.', 'No bio yet.'), 3, data.bio ? C.tinta : C.redup)
  terpotong.bio = !!data.bio && (bio.potong || String(data.bio).split('\n').some((b) => adaHilang(b, 'mono')))
  // Baris terakhir menempel di bawah bio, seperti terminal asli
  const akhir = bio.bawah + 34
  if (!mati) {
    perintah(X, akhir, '')
    const lebarPrompt = Math.min(420, lebar(`${user}@${host}:~$`, 22, 'monoB'))
    isi.push(`<rect x="${X + lebarPrompt + 14}" y="${akhir - 19}" width="13" height="24" fill="${C.hijau}"/>`)
  }

  if (mati) {
    const tengah = (y, s, size, w) => teks(280 - lebar(s, size, w) / 2, y, s, { size, w, warna: C.tinta })
    isi.push(`<rect x="72" y="446" width="416" height="116" fill="${C.latar}" stroke="${C.tinta}" stroke-width="6"/>`)
    isi.push(tengah(498, 'KERNEL PANIC', 40, 'monoB'))
    isi.push(tengah(536, t('pemain sudah meninggal', 'player has died'), 22, 'mono'))
    mono(X, akhir, t('[ GAGAL ] jantung.service berhenti permanen', '[ FAILED ] heart.service stopped permanently'), 20, C.merah, 'monoB')
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuTerminal }
