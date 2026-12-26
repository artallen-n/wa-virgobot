// modul/akun/kartu-medsos.js — skin .profile "Medsos" (PNG lebar 1600, tinggi mengikuti isi): halaman profil media sosial di browser. Bukan modul perintah.
// Situsnya fiktif: alamat = <namabot>.com/@<namauser>. Semua hiasan digambar sendiri; ikon Tabler (MIT), font Plus Jakarta Sans (OFL).
// Pemain sudahmati = profilnya mendadak ramai dan dapat komentar dari akun anonim.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, chip, adaHilang } = require('./kartu')

const W = 1600
// Satu palet: ungu (utama) + pink (aksen reaksi) di atas latar lavender
const C = {
  latar: '#F3F1FA', tab: '#DEDAF0', putih: '#FFFFFF', isian: '#F1EFFA', garis: '#E6E2F4',
  tinta: '#1E1A3A', redup: '#6E6A8F', utama: '#5B43C4', lembut: '#EEEAFC', aksen: '#D9508A',
}
const CAPTION = 'Denger denger bandar bisa nyetting rtp slot, tapi masa sih. Hmm jadi agak ngeri kalo main gituan.'
const PENGOMENTAR = 'definitelybukanpriabermasker'
const KOMENTAR = 'Turut bersuka cita atas wafatnya beliau. Semoga bisa jual ginjal lagi di reset akun berikutnya.'
// Akun & tren di bawah ini karangan (hiasan), bukan orang atau layanan nyata
const SARAN = [['Bandar Ramah', 'rtp_pasti_jujur'], ['Tukang Parkir', 'maju_terus_kiri'], ['Admin Cicilan', 'jatuhtempo_besok']]
const TREN = [['#NyettingRTP', '12,4 rb postingan'], ['#TobatSlot', '8.120 postingan'], ['#PinjolJatuhTempo', '5.904 postingan'], ['#PamerFumo', '2.311 postingan']]
// Tiga kolom rata atas, jarak antar kartu seragam. Sama persis untuk hidup/almarhum, dengan/tanpa gambar.
const ATAS = 142
const JARAK = 20
const KIRI = { x: 24, l: 260 }
const TENGAH = { x: 304, l: 800 }
const KANAN = { x: 1124, l: 452 }
const P = 24 // jarak isi dari tepi kartu
// Postingan & komentar: avatar di satu kolom, semua isinya mulai dari garis yang sama
const AX = TENGAH.x + P + 28
const GX = TENGAH.x + P + 72
const GL = TENGAH.l - P * 2 - 72

// 'Budi Santoso' -> 'budisantoso'; nama yang isinya emoji/aksara lain semua -> cadangan
const slug = (s, cadangan) => String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9._]/g, '').replace(/^\.+|\.+$/g, '').slice(0, 24) || cadangan

// Tinggi mengikuti bentuk gambar (dibatasi 1:2 s.d. 1:1 terhadap lebar); di luar itu tetap utuh, sisanya versi buramnya
async function fotoPostingan(sharp, buffer, abu) {
  if (!buffer) return null
  try {
    const { width, height } = await sharp(buffer).metadata()
    const tinggi = Math.round(Math.max(GL / 2, Math.min(GL, (GL * height) / width)))
    const latar = await sharp(buffer).resize(GL, tinggi, { fit: 'cover' }).blur(24).modulate({ brightness: 0.7 }).toBuffer()
    const depan = await sharp(buffer).resize(GL, tinggi, { fit: 'inside' }).png().toBuffer()
    let hasil = await sharp(latar).composite([{ input: depan }]).png().toBuffer()
    if (abu) hasil = await sharp(hasil).grayscale().png().toBuffer()
    return { tinggi, href: `data:image/png;base64,${hasil.toString('base64')}` }
  } catch { return null } // file rusak: postingan teks saja
}

async function buatKartuMedsos(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []
  const terpotong = { info: [] }
  const mati = !!data.mati
  const angka = (n) => Number(n).toLocaleString('id-ID')
  const ukur = (s, size, w = 400) => lebar(bersih(s, fonts()[w]), size, w)
  const tulis = (x, y, s, size = 20, w = 400, warna = C.tinta, maks = 0) => isi.push(teks(x, y, s, { size, w, warna, maks }))
  const kanan = (x, y, s, size = 20, w = 400, warna = C.tinta) => isi.push(teks(x, y, s, { size, w, warna, rata: 'kanan' }))
  const tengah = (cx, y, s, size, w, warna) => tulis(cx - ukur(s, size, w) / 2, y, s, size, w, warna)
  const kotak = (x, y, l, t, r, warna, lain = '') => isi.push(`<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="${r}" fill="${warna}" ${lain}/>`)
  const kartu = (x, y, l, t) => kotak(x, y, l, t, 20, C.putih, `stroke="${C.garis}" stroke-width="2"`)
  const garis = (x, y, l) => kotak(x, y, l, 2, 0, C.garis)
  const gambarIkon = (nama, x, y, u, warna = C.tinta) => isi.push(ikon(nama, x, y, u, warna))
  const lencana = (x, y, n = '99+') => {
    kotak(x, y, 44, 24, 12, C.aksen)
    tengah(x + 22, y + 17, n, 14, 800, C.putih)
  }
  const selengkapnya = (x, y) => tulis(x, y, 'Lihat selengkapnya', 18, 800, C.utama)

  const nama = bersih(data.nama, fonts()[800]) || 'Pengguna'
  const namaBot = bersih(data.bot, fonts()[800]) || 'VirgoBot'
  const user = slug(data.nama, 'pengguna')
  const domain = `${slug(data.bot, 'virgobot').replace(/[._]/g, '') || 'virgobot'}.com`

  const foto = await fotoBulat(sharp, data.foto, mati)
  let nomor = 0
  const avatar = (cx, cy, r) => {
    const id = `av${++nomor}`
    isi.push(`<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.garis}"/>`)
    isi.push(foto
      ? `<image x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${id})" href="${foto}"/>`
      : `<g clip-path="url(#${id})">${ikon('user', cx - r * 0.8, cy - r * 0.6, r * 1.6, '#ACA7CC')}</g>`)
  }
  const bulatan = (cx, cy, r, warna, huruf) => {
    isi.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${warna}"/>`)
    if (huruf) tengah(cx, cy + r * 0.36, huruf, r, 800, C.putih)
    else gambarIkon('user', cx - r * 0.65, cy - r * 0.65, r * 1.3, C.putih)
  }

  // ----- browser: tab + bilah alamat -----
  isi.push(`<defs><linearGradient id="sampul" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.utama}"/><stop offset="1" stop-color="${C.aksen}"/></linearGradient></defs>`)
  kotak(0, 0, W, 56, 0, C.tab)
  ;['#FF5F57', '#FEBC2E', '#28C840'].forEach((w, i) => isi.push(`<circle cx="${30 + i * 28}" cy="29" r="8" fill="${w}"/>`))
  isi.push(`<path d="M116 56V26Q116 12 130 12H508Q522 12 522 26V56Z" fill="${C.putih}"/>`)
  gambarIkon('zodiac-virgo', 132, 22, 24, C.utama)
  tulis(166, 41, `${mati ? '(99+) ' : ''}${nama} (@${user})`, 18, 600, C.tinta, 310)
  gambarIkon('x', 488, 24, 20, C.redup)
  gambarIkon('plus', 536, 22, 24, C.redup)
  kotak(0, 56, W, 66, 0, C.putih)
  garis(0, 121, W)
  gambarIkon('arrow-left', 24, 74, 30)
  gambarIkon('arrow-right', 76, 74, 30, '#BDB9D6')
  gambarIkon('reload', 128, 74, 30)
  kotak(184, 66, 1330, 46, 23, C.isian)
  gambarIkon('lock', 204, 76, 25, C.redup)
  tulis(240, 97, domain, 23, 700, C.tinta, 500)
  tulis(240 + Math.min(500, ukur(domain, 23, 700)), 97, `/@${user}`, 23, 400, C.redup, 640)
  gambarIkon('bookmark', 1472, 76, 26, C.redup)
  gambarIkon('dots', 1546, 75, 28)

  // ----- kiri: menu + akun yang sedang masuk -----
  kartu(KIRI.x, ATAS, KIRI.l, 558)
  gambarIkon('zodiac-virgo', 46, ATAS + 24, 40, C.utama)
  isi.push(pas(98, ATAS + 55, namaBot, { size: 28, min: 18, maks: 170, w: 800, warna: C.tinta }))
  ;[['home', 'Beranda'], ['search', 'Cari'], ['bell', 'Notifikasi'], ['mail', 'Pesan'], ['bookmark', 'Disimpan'], ['user', 'Profil']].forEach(([ik, label], i) => {
    const y = ATAS + 92 + i * 64
    gambarIkon(ik, 52, y + 11, 30)
    tulis(98, y + 34, label, 22, 600)
    if (mati && (ik === 'bell' || ik === 'mail')) lencana(220, y + 14)
  })
  kotak(44, ATAS + 480, 220, 54, 27, C.utama)
  tengah(154, ATAS + 515, 'Posting', 22, 800, C.putih)
  const akunY = ATAS + 558 + JARAK
  kartu(KIRI.x, akunY, KIRI.l, 84)
  avatar(68, akunY + 42, 24)
  tulis(102, akunY + 38, nama, 18, 800, C.tinta, 138)
  tulis(102, akunY + 62, `@${user}`, 15, 400, C.redup, 138)
  gambarIkon('dots', 246, akunY + 30, 24, C.redup)
  const akhirKiri = akunY + 84

  // ----- tengah 1: kartu profil -----
  const X = TENGAH.x + P
  const L = TENGAH.l - P * 2
  const bio = bungkus(data.bio || 'Belum ada bio.', 20, L, 2)
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  const tinggiProfil = 490 + bio.baris.length * 28 + (terpotong.bio ? 28 : 0)
  kartu(TENGAH.x, ATAS, TENGAH.l, tinggiProfil)
  isi.push(`<path d="M${TENGAH.x} ${ATAS + 20}q0 -20 20 -20h${TENGAH.l - 40}q20 0 20 20v150h-${TENGAH.l}z" fill="url(#sampul)"/>`)
  ;[[900, 190, 70], [1010, 290, 96], [760, 150, 40]].forEach(([x, y, r]) => isi.push(`<clipPath id="c${x}"><rect x="${TENGAH.x}" y="${ATAS}" width="${TENGAH.l}" height="170"/></clipPath><circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" opacity="0.12" clip-path="url(#c${x})"/>`))
  isi.push(`<circle cx="${X + 74}" cy="${ATAS + 170}" r="80" fill="${C.putih}"/>`)
  avatar(X + 74, ATAS + 170, 74)
  const kananX = TENGAH.x + TENGAH.l - P
  const tombol = mati ? 'Kirim doa' : 'Ikuti'
  kotak(kananX - 148, ATAS + 188, 148, 46, 23, C.utama)
  tengah(kananX - 74, ATAS + 218, tombol, 19, 800, C.putih)
  kotak(kananX - 308, ATAS + 188, 148, 46, 23, C.putih, `stroke="${C.utama}" stroke-width="2"`)
  tengah(kananX - 234, ATAS + 218, 'Pesan', 19, 800, C.utama)

  let y = ATAS + 290
  const ukuranNama = Math.max(22, Math.min(34, Math.floor((34 * 540) / Math.max(1, ukur(nama, 34, 800)))))
  tulis(X, y, nama, ukuranNama, 800, C.tinta, 540)
  if (mati) {
    const x = X + Math.min(540, ukur(nama, ukuranNama, 800)) + 14
    kotak(x, y - 27, 124, 34, 17, C.tinta)
    tengah(x + 62, y - 4, 'Almarhum', 17, 700, C.putih)
  }
  y += 30
  tulis(X, y, `@${user}`, 19, 400, C.redup, L)
  y += 38
  bio.baris.forEach((b) => { tulis(X, y, b, 20, 400, data.bio ? C.tinta : C.redup); y += 28 })
  if (terpotong.bio) { selengkapnya(X, y); y += 28 }

  y += 14
  let x = X
  ;[[String(data.level), 'Level'], [String(data.medali.length), 'Medali'], [mati ? '48,2 rb' : angka(10 + (data.level | 0) * 2), mati ? 'Pelayat' : 'Pengikut'], [String(3 + ((data.level | 0) % 90)), 'Mengikuti']].forEach(([n, label]) => {
    tulis(x, y, n, 20, 800)
    x += ukur(n, 20, 800) + 7
    tulis(x, y, label, 19, 400, C.redup)
    x += ukur(label, 19) + 28
  })
  y += 32
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const xp = adaBatas ? `XP ${angka(data.xp)} dari ${angka(data.xpNaik)}` : `XP ${angka(data.xp)}`
  isi.push(pas(X, y, xp, { size: 16, min: 12, maks: L, w: 600, warna: C.redup }))
  if (lebar(xp, 12, 600) > L) terpotong.info.push({ label: 'XP', nilai: angka(data.xp) })
  kotak(X, y + 10, L, 8, 4, C.lembut)
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    if (p > 0) kotak(X, y + 10, Math.max(8, L * p), 8, 4, C.utama)
  }
  const tabY = ATAS + tinggiProfil
  garis(TENGAH.x, tabY - 58, TENGAH.l)
  ;['Postingan', 'Balasan', 'Media', 'Suka'].forEach((t, i) => {
    const cx = TENGAH.x + (TENGAH.l / 4) * (i + 0.5)
    tengah(cx, tabY - 22, t, 19, i ? 600 : 800, i ? C.redup : C.utama)
    if (!i) kotak(cx - 52, tabY - 6, 104, 6, 3, C.utama)
  })

  // ----- tengah 2: postingan + komentar -----
  const post = await fotoPostingan(sharp, data.postingan, mati)
  const caption = post ? [] : bungkus(CAPTION, 23, GL, 4).baris // gambar custom tampil tanpa caption
  const komentar = mati ? bungkus(KOMENTAR, 20, GL - 40, 4).baris : []
  const tinggiKomentar = mati ? 56 + komentar.length * 28 + 74 : 40
  const tinggiPost = 100 + (post ? post.tinggi + 12 : caption.length * 34 + 6) + 66 + 80 + tinggiKomentar + 16
  const postY = tabY + JARAK
  kartu(TENGAH.x, postY, TENGAH.l, tinggiPost)
  avatar(AX, postY + P + 28, 28)
  tulis(GX, postY + 48, nama, 21, 800, C.tinta, 400)
  tulis(GX, postY + 74, `@${user} · ${mati ? 'postingan terakhir' : 'baru saja'}`, 16, 400, C.redup, 400)
  gambarIkon('dots', kananX - 28, postY + 38, 28, C.redup)
  if (mati) {
    kotak(kananX - 202, postY + 33, 154, 38, 19, C.aksen)
    gambarIkon('heart-filled', kananX - 186, postY + 42, 20, C.putih)
    tulis(kananX - 158, postY + 58, 'Lagi ramai', 17, 800, C.putih)
  }
  y = postY + 100
  if (post) {
    isi.push(`<clipPath id="pos"><rect x="${GX}" y="${y}" width="${GL}" height="${post.tinggi}" rx="18"/></clipPath>`)
    isi.push(`<image x="${GX}" y="${y}" width="${GL}" height="${post.tinggi}" clip-path="url(#pos)" href="${post.href}"/>`)
    y += post.tinggi + 12
  } else {
    caption.forEach((b) => { tulis(GX, y + 24, b, 23); y += 34 })
    y += 6
  }

  // baris reaksi: ikon pertama rata garis isi, simpan rata tepi kanan
  const reaksi = mati ? ['128 rb', '12,8 rb', '6,4 rb'] : [angka(3 + (data.level | 0)), '0', angka(1 + Math.floor((data.level | 0) / 10))]
  ;[[mati ? 'heart-filled' : 'heart', 'Suka'], ['message-circle', 'Komentar'], ['send', 'Bagikan']].forEach(([ik, label], i) => {
    const x = GX + i * 214
    gambarIkon(ik, x, y + 16, 28, mati && !i ? C.aksen : C.tinta)
    tulis(x + 38, y + 37, reaksi[i], 19, 800)
    tulis(x + 45 + ukur(reaksi[i], 19, 800), y + 37, label, 18, 400, C.redup)
  })
  gambarIkon('bookmark', kananX - 28, y + 16, 28)
  y += 66
  garis(X, y, L)
  y += 16
  bulatan(AX, y + 24, 24, '#ACA7CC')
  kotak(GX, y, GL, 48, 24, C.isian)
  tulis(GX + 20, y + 31, 'Tulis komentar...', 18, 400, C.redup)
  gambarIkon('send', kananX - 44, y + 12, 24, C.utama)
  y += 64
  if (mati) {
    const t = 56 + komentar.length * 28
    bulatan(AX, y + 24, 24, C.tinta)
    kotak(GX, y, GL, t, 18, C.isian)
    tulis(GX + 20, y + 32, PENGOMENTAR, 19, 800)
    tulis(GX + 28 + ukur(PENGOMENTAR, 19, 800), y + 32, '· anonim', 16, 400, C.redup)
    komentar.forEach((b, i) => tulis(GX + 20, y + 64 + i * 28, b, 20))
    y += t + 26
    tulis(GX + 20, y, 'Baru saja', 15, 400, C.redup)
    tulis(GX + 112, y, 'Suka', 15, 800, C.redup)
    tulis(GX + 164, y, 'Balas', 15, 800, C.redup)
    gambarIkon('heart-filled', kananX - 82, y - 15, 18, C.aksen)
    kanan(kananX - 8, y, '9,9 rb', 15, 700, C.redup)
    tulis(GX, y + 38, `Lihat ${reaksi[1]} komentar lainnya`, 18, 800, C.utama)
  } else {
    tulis(GX + 20, y + 18, 'Belum ada komentar. Jadilah yang pertama.', 17, 400, C.redup)
  }

  // ----- tengah 3: saran akun -----
  const saranY = postY + tinggiPost + JARAK
  kartu(TENGAH.x, saranY, TENGAH.l, 318)
  tulis(X, saranY + 42, 'Disarankan untukmu', 22, 800)
  SARAN.forEach(([n, u], i) => {
    const ry = saranY + 66 + i * 66
    bulatan(AX, ry + 28, 26, [C.utama, C.aksen, '#8A74DE'][i], n[0])
    tulis(GX, ry + 24, n, 19, 800)
    tulis(GX, ry + 48, `@${u}`, 16, 400, C.redup)
    kotak(kananX - 112, ry + 9, 112, 38, 19, C.lembut)
    tengah(kananX - 56, ry + 34, 'Ikuti', 17, 800, C.utama)
  })
  selengkapnya(X, saranY + 292)
  const akhirTengah = saranY + 318

  // ----- kanan: cari, tentang, medali, tren -----
  const RX = KANAN.x
  const RL = KANAN.l
  kotak(RX, ATAS, RL, 52, 26, C.putih, `stroke="${C.garis}" stroke-width="2"`)
  gambarIkon('search', RX + 20, ATAS + 13, 26, C.redup)
  tulis(RX + 58, ATAS + 34, `Cari di ${namaBot}`, 18, 400, C.redup, RL - 80)

  let ry = ATAS + 52 + JARAK
  const info = data.info.slice(0, 9)
  const tinggiTentang = 66 + Math.ceil(info.length / 2) * 58 + 46
  kartu(RX, ry, RL, tinggiTentang)
  tulis(RX + P, ry + 42, 'Tentang', 22, 800)
  const kolom = (RL - P * 2) / 2
  info.forEach((it, i) => {
    const x = RX + P + (i % 2) * kolom
    const by = ry + 64 + Math.floor(i / 2) * 58
    const nilai = bersih(it.nilai, fonts()[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 14, 700) > kolom - 50) terpotong.info.push({ label: it.label, nilai: it.nilai })
    kotak(x, by + 4, 40, 40, 12, C.lembut)
    gambarIkon(it.ikon, x + 8, by + 12, 24, C.utama)
    tulis(x + 50, by + 19, it.label, 14, 600, C.redup, kolom - 52)
    isi.push(pas(x + 50, by + 42, nilai, { size: 19, min: 14, maks: kolom - 50, w: 700, warna: C.tinta }))
  })
  selengkapnya(RX + P, ry + tinggiTentang - 22)
  ry += tinggiTentang + JARAK

  const m = data.medali.length ? chip(data.medali, RX + P, 0, RL - P * 2, 3, { lembut: C.lembut, tinta: C.tinta }) : null
  const paj = data.pajangan ? bungkus(`Pajangan: ${data.pajangan}`, 17, RL - P * 2, 2) : null
  const tinggiMedali = 64 + (m ? m.baris * 60 : 40) + (paj ? paj.baris.length * 26 + 6 : 0) + 42
  kartu(RX, ry, RL, tinggiMedali)
  tulis(RX + P, ry + 42, 'Medali', 22, 800)
  let my = ry + 62
  if (m) {
    isi.push(`<g transform="translate(0 ${my})">${m.svg}</g>`)
    terpotong.medali = m.terpotong || data.medali.some((s) => adaHilang(s, 600))
    my += m.baris * 60
  } else {
    tulis(RX + P, my + 20, 'Belum ada medali', 18, 400, C.redup)
    my += 40
  }
  if (paj) {
    terpotong.pajangan = paj.terpotong || adaHilang(data.pajangan)
    paj.baris.forEach((b, i) => tulis(RX + P, my + 20 + i * 26, b, 17))
  }
  selengkapnya(RX + P, ry + tinggiMedali - 20)
  ry += tinggiMedali + JARAK

  const tren = mati ? [['#TurutBersukaCita', '48,2 rb postingan'], ...TREN.slice(0, 3)] : TREN
  kartu(RX, ry, RL, 340)
  tulis(RX + P, ry + 42, 'Sedang tren', 22, 800)
  tren.forEach(([t, n], i) => {
    const by = ry + 64 + i * 56
    tulis(RX + P, by + 20, t, 19, 800)
    tulis(RX + P, by + 43, n, 15, 400, C.redup)
    gambarIkon('dots', RX + RL - P - 24, by + 14, 24, C.redup)
  })
  selengkapnya(RX + P, ry + 318)
  const akhirKanan = ry + 340

  // halaman setinggi isinya; teks hukum menempel di kiri bawah, jendela pesan di kanan bawah
  const tinggiPesan = 196
  const H = Math.ceil(Math.max(akhirTengah + 24, akhirKanan + JARAK + tinggiPesan, akhirKiri + 170))
  ;['Syarat dan Ketentuan', 'Kebijakan Privasi', 'Kebijakan Cookie · Aksesibilitas', 'Info Iklan · Lainnya', `© ${new Date().getFullYear()} ${namaBot}`].forEach((t, i) => tulis(KIRI.x + 20, H - 132 + i * 26, t, 15, 400, C.redup, KIRI.l - 30))

  const py = H - tinggiPesan
  kotak(RX - 4, py - 2, RL + 8, tinggiPesan + 20, 24, C.utama, 'opacity="0.10"')
  isi.push(`<path d="M${RX} ${py + 20}q0 -20 20 -20h${RL - 40}q20 0 20 20v${tinggiPesan - 20}h-${RL}z" fill="${C.putih}"/>`)
  isi.push(`<path d="M${RX} ${py + 20}q0 -20 20 -20h${RL - 40}q20 0 20 20v38h-${RL}z" fill="${C.utama}"/>`)
  gambarIkon('mail', RX + P, py + 15, 28, C.putih)
  tulis(RX + P + 40, py + 37, 'Pesan', 21, 800, C.putih)
  lencana(RX + P + 112, py + 17, mati ? '99+' : '2')
  gambarIkon('x', RX + RL - P - 22, py + 18, 22, C.putih)
  const pesan = mati
    ? [['Tukang Parkir', 'Parkirnya belum dibayar, Kak...'], ['Admin Cicilan', 'Tagihannya tetap jalan ya.']]
    : [['Bandar Ramah', 'Kak, RTP lagi bagus nih, yakin ga mau?'], ['Admin Cicilan', 'Jangan lupa besok jatuh tempo ya.']]
  pesan.forEach(([n, t], i) => {
    const by = py + 68 + i * 62
    bulatan(RX + P + 22, by + 26, 22, n === 'Admin Cicilan' ? '#8A74DE' : n === 'Tukang Parkir' ? C.aksen : C.utama, n[0])
    tulis(RX + P + 56, by + 22, n, 17, 800)
    tulis(RX + P + 56, by + 44, t, 15, 400, C.redup, RL - P * 2 - 90)
    isi.push(`<circle cx="${RX + RL - P - 8}" cy="${by + 26}" r="6" fill="${C.aksen}"/>`)
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${C.latar}"/>${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  // almarhum: dipudarkan, tapi tidak sepucat skin lain supaya keramaiannya tetap terlihat
  if (mati) gambar = gambar.modulate({ saturation: 0.45, brightness: 0.98 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuMedsos }
