// modul/akun/kartu-retro.js — skin .profile "Retro OS" (PNG 1600x900): desktop akhir 90-an. Bukan modul perintah.
// Sengaja tanpa logo/nama OS asli. Pemain sudahmati = judul jendela nonaktif + dialog "operasi ilegal".
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  desktop: '#008080', abu: '#C0C0C0', terang: '#FFFFFF', muda: '#DFDFDF', bayang: '#808080', hitam: '#000000',
  biru: '#000080', biruMuda: '#1084D0', redup: '#404040',
}

const kotak = (x, y, l, t, warna) => `<rect x="${x}" y="${y}" width="${l}" height="${t}" fill="${warna}"/>`
// Bevel dua lapis: timbul (tombol/jendela) atau cekung (kolom isian)
function bevel(x, y, l, t, { cekung = false, isi = C.abu } = {}) {
  const [a, b, c, d] = cekung ? [C.bayang, C.terang, C.hitam, C.muda] : [C.terang, C.hitam, C.muda, C.bayang]
  return kotak(x, y, l, t, b) + kotak(x, y, l - 3, t - 3, a) + kotak(x + 3, y + 3, l - 6, t - 6, d) +
    kotak(x + 3, y + 3, l - 9, t - 9, c) + kotak(x + 6, y + 6, l - 12, t - 12, isi)
}

async function buatKartuRetro(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []
  const terpotong = { info: [] }
  const mati = !!data.mati
  const t = (id, en) => (data.en ? en : id)
  const angka = (n) => Number(n).toLocaleString(data.en ? 'en-US' : 'id-ID')
  const tulis = (x, y, s, size = 22, w = 'ui', warna = C.hitam, maks = 0) => isi.push(teks(x, y, s, { size, w, warna, maks }))
  const tengah = (cx, y, s, size, w = 'ui', warna = C.hitam, maks = 400) => tulis(cx - Math.min(maks, lebar(bersih(s, fonts()[w]), size, w)) / 2, y, s, size, w, warna, maks)
  const nama = bersih(data.nama, fonts().uiB) || 'Pengguna'
  const namaBot = bersih(data.bot, fonts().uiB) || 'VirgoBot'

  const bilahJudul = (x, y, l, judul, aktif = true) => {
    const id = aktif ? 'aktif' : 'mati'
    isi.push(`<rect x="${x}" y="${y}" width="${l}" height="44" fill="url(#${id})"/>`)
    isi.push(ikon('zodiac-virgo', x + 8, y + 6, 32, C.terang))
    tulis(x + 50, y + 31, judul, 24, 'uiB', aktif ? C.terang : C.abu, l - 190)
  }
  const tombolJendela = (x, y) => {
    isi.push(bevel(x, y, 38, 34) + kotak(x + 10, y + 22, 16, 4, C.hitam))
    isi.push(bevel(x + 40, y, 38, 34) + `<path d="M${x + 49} ${y + 9}h20v17h-20z" fill="none" stroke="${C.hitam}" stroke-width="2"/>` + kotak(x + 48, y + 8, 22, 4, C.hitam))
    isi.push(bevel(x + 84, y, 38, 34) + `<path d="M${x + 95} ${y + 9}l16 16M${x + 111} ${y + 9}l-16 16" stroke="${C.hitam}" stroke-width="4"/>`)
  }
  // Kotak kelompok: garis "terukir" dengan judul memotong garis atas
  const grup = (x, y, l, t, judul) => {
    isi.push(`<path d="M${x + 1} ${y + 1}h${l}v${t}h-${l}z" fill="none" stroke="${C.terang}" stroke-width="2"/><path d="M${x} ${y}h${l}v${t}h-${l}z" fill="none" stroke="${C.bayang}" stroke-width="2"/>`)
    isi.push(kotak(x + 14, y - 12, lebar(judul, 21, 'uiB') + 16, 24, C.abu))
    tulis(x + 22, y + 7, judul, 21, 'uiB')
  }

  isi.push(`<defs><linearGradient id="aktif"><stop offset="0" stop-color="${C.biru}"/><stop offset="1" stop-color="${C.biruMuda}"/></linearGradient><linearGradient id="mati"><stop offset="0" stop-color="${C.bayang}"/><stop offset="1" stop-color="#B5B5B5"/></linearGradient><clipPath id="foto"><rect x="88" y="190" width="360" height="360"/></clipPath></defs>`)
  isi.push(kotak(0, 0, W, H, C.desktop))

  // Jendela utama + bilah menu
  isi.push(bevel(28, 22, 1544, 798))
  bilahJudul(36, 30, 1528, `${t('Properti Pemain', 'Player Properties')} - ${nama}`, !mati)
  tombolJendela(1434, 35)
  let x = 52
  ;t(['Berkas', 'Edit', 'Tampilan', 'Bantuan'], ['File', 'Edit', 'View', 'Help']).forEach((m) => {
    tulis(x, 103, m, 22)
    isi.push(kotak(x, 108, lebar(m[0], 22, 'ui'), 2, C.hitam))
    x += lebar(m, 22, 'ui') + 36
  })
  isi.push(kotak(36, 118, 1528, 2, C.bayang) + kotak(36, 120, 1528, 2, C.terang))

  // ----- kiri: foto, nama, level -----
  grup(64, 154, 408, 488, t('Foto', 'Photo'))
  isi.push(bevel(82, 184, 372, 372, { cekung: true, isi: C.terang }))
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="88" y="190" width="360" height="360" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 118, 225, 300, C.bayang)}</g>`)
  isi.push(pas(268 - Math.min(372, lebar(nama, 34, 'uiB')) / 2, 599, nama, { size: 34, min: 20, maks: 372, w: 'uiB', warna: C.hitam }))
  tengah(268, 628, mati ? t('Status: Almarhum', 'Status: Deceased') : t('Status: Aktif', 'Status: Active'), 20, 'ui', C.redup)

  grup(64, 672, 408, 126, `Level ${bersih(String(data.level), fonts().uiB)}`)
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const xp = adaBatas ? `XP ${angka(data.xp)} ${t('dari', 'of')} ${angka(data.xpNaik)}` : `XP ${angka(data.xp)}`
  isi.push(pas(84, 718, xp, { size: 22, min: 14, maks: 368, w: 'ui', warna: C.hitam }))
  if (lebar(xp, 14, 'ui') > 368) terpotong.info.push({ label: 'XP', nilai: angka(data.xp) })
  isi.push(bevel(84, 736, 368, 40, { cekung: true, isi: C.terang }))
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    for (let i = 0; i < Math.round(p * 22); i++) isi.push(kotak(92 + i * 16, 743, 12, 26, C.biru))
  }

  // ----- kanan: data pemain (tabel), medali, pajangan, bio -----
  const X = 500
  const L = 1040
  isi.push(bevel(X, 142, L, 310, { cekung: true, isi: C.terang }))
  ;[t('Data pemain', 'Player data'), ''].forEach((s, i) => {
    isi.push(bevel(X + 6 + i * 514, 148, 514, 40))
    if (s) tulis(X + 20, 175, s, 21, 'uiB')
  })
  data.info.slice(0, 8).forEach((it, i) => {
    const x = X + 20 + (i % 2) * 514
    const y = 215 + Math.floor(i / 2) * 62
    const nilai = bersih(it.nilai, fonts().uiB) || '-'
    if (adaHilang(it.nilai, 'uiB') || lebar(nilai, 17, 'uiB') > 484) terpotong.info.push({ label: it.label, nilai: it.nilai })
    tulis(x, y, it.label, 18, 'ui', C.redup, 484)
    isi.push(pas(x, y + 29, nilai, { size: 27, min: 17, maks: 484, w: 'uiB', warna: C.hitam }))
  })

  const bidang = (y, t, judul, teksIsi, maksBaris) => {
    tulis(X, y, judul, 21, 'uiB')
    isi.push(bevel(X, y + 10, L, t, { cekung: true, isi: C.terang }))
    const b = bungkus(teksIsi, 22, L - 36, maksBaris, 'ui')
    if (!b.baris.length) b.baris.push(t('Lihat di pesan bawah gambar', 'See the message below'))
    b.baris.forEach((s, i) => tulis(X + 18, y + 42 + i * 29, s, 22))
    return b.terpotong
  }
  const medali = data.medali.join(', ')
  const medaliPotong = bidang(476, 96, t('Medali', 'Medals'), medali || t('Belum ada medali', 'No medals yet'), 3)
  terpotong.medali = !!medali && (medaliPotong || data.medali.some((m) => adaHilang(m, 'ui')))
  const pajPotong = bidang(606, 46, t('Pajangan', 'On display'), data.pajangan || t('Tidak ada', 'None'), 1)
  terpotong.pajangan = !!data.pajangan && (pajPotong || adaHilang(data.pajangan, 'ui'))
  const bioPotong = bidang(690, 100, 'Bio', data.bio || t('Belum ada bio.', 'No bio yet.'), 3)
  terpotong.bio = !!data.bio && (bioPotong || String(data.bio).split('\n').some((b) => adaHilang(b, 'ui')))

  // Taskbar
  isi.push(kotak(0, 836, W, 64, C.abu) + kotak(0, 836, W, 3, C.terang))
  isi.push(bevel(8, 846, 148, 46))
  isi.push(ikon('zodiac-virgo', 22, 853, 32, C.biru))
  tulis(62, 878, t('Mulai', 'Start'), 25, 'uiB')
  isi.push(bevel(170, 846, 420, 46, { cekung: true, isi: C.muda }))
  tulis(188, 877, `${namaBot} - ${t('Properti Pemain', 'Player Properties')}`, 22, 'uiB', C.hitam, 385)
  isi.push(bevel(1250, 846, 342, 46, { cekung: true }))
  tulis(1268, 877, `ID ${data.nomorKartu || '-'}`, 21, 'ui', C.hitam, 312)

  if (mati) { // dialog galat menimpa foto saja (selebar kolom kiri, data tetap terbaca)
    isi.push(kotak(66, 326, 430, 232, 'rgba(0,0,0,0.35)'))
    isi.push(bevel(54, 314, 430, 232))
    bilahJudul(62, 322, 414, `${namaBot}.exe`)
    isi.push(bevel(432, 327, 38, 34) + `<path d="M443 336l16 16M459 336l-16 16" stroke="${C.hitam}" stroke-width="4"/>`)
    isi.push('<circle cx="106" cy="420" r="30" fill="#C00000"/><path d="M93 407l26 26M119 407l-26 26" stroke="#FFFFFF" stroke-width="8"/>')
    ;t(['Pemain ini melakukan', 'operasi ilegal:', 'meninggal dunia.'], ['This player has', 'performed an illegal', 'operation: dying.']).forEach((s, i) => tulis(152, 400 + i * 30, s, 24, 'ui', C.hitam, 316))
    ;t(['Tutup', 'Rincian'], ['Close', 'Details']).forEach((s, i) => {
      const x = 108 + i * 170
      isi.push(bevel(x, 482, 150, 46))
      tengah(x + 75, 513, s, 22)
    })
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuRetro }
