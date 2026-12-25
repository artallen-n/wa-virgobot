// modul/akun/kartu.js — gambar kartu .profile (PNG 1600x900, 16:9). Bukan modul perintah.
// Skin (daftar di ./skin.js): default & dark digambar di sini (tata letak sama, beda TEMA; kasino, undead, natal, torii & necromancer di ./kartu-tema.js); ktp di ./kartu-ktp.js; passport di ./kartu-passport.js; rasi di ./kartu-rasi.js; trader di ./kartu-trader.js; judol di ./kartu-judol.js; guild di ./kartu-guild.js; sim di ./kartu-sim.js; spreadsheet di ./kartu-spreadsheet.js; terminal di ./kartu-terminal.js; retro di ./kartu-retro.js.
// Ikon & logo rasi Virgo: Tabler Icons (MIT) di aset/ikon/. Teks: ../_inti/kartuteks.js.
const fs = require('fs')
const path = require('path')
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const TEMA_LAIN = require('./kartu-tema') // kasino, undead, natal, torii & necromancer

const W = 1600
const H = 900
const WARNA = {
  latarA: '#7C66CF', latarB: '#C8BBF3', kiri: '#E6DFFC', kanan: '#FBFAFF', lembut: '#EEE9FD',
  garis: '#D8CFF6', utama: '#5B43C4', redup: '#6F5DBB', tinta: '#2A1A62', bayang: '#B3A9DA',
}

const ikonCache = new Map()
function ikon(nama, x, y, ukuran, warna = WARNA.utama) {
  let i = ikonCache.get(nama)
  if (!i) {
    const svg = fs.readFileSync(path.join(__dirname, '..', '..', 'aset', 'ikon', `${nama}.svg`), 'utf8')
    const buka = svg.match(/<svg[^>]*>/)[0]
    i = {
      isiPenuh: /fill="currentColor"/.test(buka),
      isi: (svg.match(/<path[^>]*\/>/g) || []).filter((p) => !p.includes('stroke="none"')).join(''),
    }
    ikonCache.set(nama, i)
  }
  const gaya = i.isiPenuh
    ? `fill="${warna}"`
    : `fill="none" stroke="${warna}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`
  return `<g transform="translate(${x} ${y}) scale(${ukuran / 24})" ${gaya}>${i.isi}</g>`
}

const rapikan = (s) => String(s).replace(/\s+/g, ' ').trim()
// true bila ada karakter yang tidak bisa digambar (emoji, huruf hias, aksara lain)
const adaHilang = (s, w = 400) => bersih(s, fonts()[w]) !== rapikan(s)

// Kecilkan huruf sampai muat; baru dipotong "…" bila sudah mencapai ukuran minimum
function pas(x, y, str, { size, min, maks, ...opsi }) {
  const s = bersih(str, fonts()[opsi.w || 400])
  let u = size
  while (u > min && lebar(s, u, opsi.w) > maks) u--
  return teks(x, y, s, { ...opsi, size: u, maks })
}

// Bungkus teks jadi maksimal `baris` baris (baris baru dari pengguna dipertahankan)
function bungkus(str, size, maks, baris, w = 400) {
  const f = fonts()[w]
  const hasil = []
  for (const par of String(str).split('\n')) {
    let kini = ''
    for (const kata of bersih(par, f).split(' ').filter(Boolean)) {
      const coba = kini ? `${kini} ${kata}` : kata
      if (lebar(coba, size, w) <= maks) { kini = coba; continue }
      if (kini) hasil.push(kini)
      kini = ''
      for (const h of kata) {
        if (lebar(kini + h, size, w) > maks) { hasil.push(kini); kini = '' }
        kini += h
      }
    }
    if (kini) hasil.push(kini)
  }
  const terpotong = hasil.length > baris
  const out = hasil.slice(0, baris)
  if (terpotong) {
    let akhir = out[baris - 1]
    while (akhir && lebar(`${akhir}…`, size, w) > maks) akhir = akhir.slice(0, -1)
    out[baris - 1] = `${akhir.trimEnd()}…`
  }
  return { baris: out, terpotong }
}

// Susun medali sebagai chip; yang tidak muat diringkas jadi "+N lainnya"
function chip(daftar, x, y, maksLebar, maksBaris, warna = WARNA) {
  const size = 24
  const lebarChip = (s) => Math.min(maksLebar, lebar(s, size, 600) + 36)
  const tata = (items) => {
    let cx = 0
    let baris = 0
    const pos = items.map((s) => {
      const l = lebarChip(s)
      if (cx && cx + l > maksLebar) { cx = 0; baris++ }
      const p = { s, l, x: cx, baris }
      cx += l + 12
      return p
    })
    return { pos, jumlah: baris + 1 }
  }
  let n = daftar.length
  let t = tata(daftar)
  while (t.jumlah > maksBaris && n > 0) {
    n--
    t = tata([...daftar.slice(0, n), `+${daftar.length - n} lainnya`])
  }
  const svg = t.pos.map((p) => {
    const py = y + p.baris * 60
    return `<rect x="${x + p.x}" y="${py}" width="${p.l}" height="48" rx="24" fill="${warna.lembut}"/>` +
      teks(x + p.x + 18, py + 33, p.s, { size, w: 600, warna: warna.tinta, maks: p.l - 35 })
  }).join('')
  return { svg, terpotong: n < daftar.length, baris: t.jumlah }
}

// Efek latar di dalam kartu: gelombang lembut, garis miring, titik, dan kilau (digambar sendiri, tipis supaya teks tetap jelas)
const kilau = (x, y, r, opacity = 1) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${WARNA.utama}" opacity="${opacity}"/>`
const titik = (x, y, kolom, baris) => Array.from({ length: kolom * baris }, (_, i) =>
  `<circle cx="${x + (i % kolom) * 20}" cy="${y + Math.floor(i / kolom) * 20}" r="3" fill="${WARNA.utama}" opacity="0.16"/>`).join('')
const efekKartu = () => `<g clip-path="url(#kartu)">
<path d="M40 540C170 470 300 640 500 530V860H40Z" fill="#D5CAFA" opacity="0.6"/>
<path d="M40 700C190 610 310 800 500 710V860H40Z" fill="#BFAEF5" opacity="0.5"/>
<circle cx="500" cy="90" r="130" fill="#FFFFFF" opacity="0.35"/>
<path d="M500 770C760 700 940 900 1180 800S1470 640 1560 690V860H500Z" fill="#EFEAFD"/>
<path d="M900 860C1120 760 1300 890 1560 770V860Z" fill="#E3DAFB" opacity="0.8"/>
<path d="M1560 210C1430 270 1420 450 1560 530Z" fill="#F1EDFD"/>
<path d="M1390 92l44-52h30l-44 52zM1446 92l44-52h30l-44 52zM1502 92l44-52h30l-44 52z" fill="${WARNA.utama}" opacity="0.28"/>
${titik(70, 560, 4, 3)}${titik(1420, 800, 6, 2)}</g>`

// ----- skin Dark Mode: langit malam, bulan sabit, bintang -----
const WARNA_GELAP = {
  latarA: '#05060D', latarB: '#2A2F63', kiri: '#161B31', kanan: '#0E1120', lembut: '#1B213D',
  garis: '#313A68', utama: '#93A5FF', redup: '#8E98C8', tinta: '#EEF0FF', bayang: '#465080',
}
const bintang = (x, y, r, opacity = 1) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#FFE9A8" opacity="${opacity}"/>`
const efekGelap = () => `<g clip-path="url(#kartu)">
<path d="M40 540C170 470 300 640 500 530V860H40Z" fill="#1E2547" opacity="0.7"/>
<path d="M40 700C190 610 310 800 500 710V860H40Z" fill="#283163" opacity="0.6"/>
<circle cx="500" cy="90" r="130" fill="#93A5FF" opacity="0.06"/>
<path d="M500 770C760 700 940 900 1180 800S1470 640 1560 690V860H500Z" fill="#151A33"/>
<path d="M900 860C1120 760 1300 890 1560 770V860Z" fill="#1C2344" opacity="0.8"/>
<circle cx="1512" cy="68" r="34" fill="#FFE9A8" opacity="0.09"/>
<path transform="translate(613 16) scale(0.6)" d="M1500 62A40 40 0 1 0 1530 126A32 32 0 0 1 1500 62Z" fill="#FFE9A8"/>
${[[1420, 70, 10], [1385, 128, 5], [1538, 190, 7], [700, 72, 6], [980, 62, 4], [1240, 84, 7], [70, 250, 6], [470, 140, 5], [1530, 430, 5], [520, 420, 4], [1420, 804, 7], [1500, 832, 4], [76, 590, 8], [120, 560, 4]]
    .map(([x, y, r], i) => bintang(x, y, r, i % 3 ? 0.55 : 0.9)).join('')}</g>`

const TEMA = {
  default: {
    warna: WARNA, efek: efekKartu, diAtasUtama: '#FFFFFF', pil: [WARNA.tinta, '#FFFFFF'],
    hiasFoto: () => kilau(440, 214, 22) + kilau(92, 452, 18) + kilau(462, 266, 9, 0.6),
  },
  dark: {
    warna: WARNA_GELAP, efek: efekGelap, diAtasUtama: '#0E1120', pil: ['#3A4272', '#FFFFFF'],
    hiasFoto: () => bintang(440, 214, 22) + bintang(92, 452, 18) + bintang(462, 266, 9, 0.6),
  },
}

async function fotoBulat(sharp, foto, abu) {
  if (!foto) return null
  try {
    let img = sharp(foto).rotate().resize(320, 320, { fit: 'cover' })
    if (abu) img = img.grayscale()
    return `data:image/png;base64,${(await img.png().toBuffer()).toString('base64')}`
  } catch { return null } // format foto tidak terbaca: pakai siluet
}

/**
 * data = {
 *   bot, nama, foto (Buffer|null), mati,
 *   skin ('default' | 'dark' | 'ktp' | 'kasino' | 'undead' | 'natal' | 'passport' | 'rasi' | 'trader' | 'torii' | 'necromancer' | 'judol' | 'guild' | 'sim' | 'spreadsheet' | 'terminal' | 'retro', dua terakhir boleh berakhiran ':en'; tidak dikenal = default), nomorKartu (skin ktp, passport, trader & retro),
 *   level, xp, xpAwal, xpNaik (null = modul level tidak ada),
 *   info: [{ ikon, label, nilai }] (maks 9, grid 3 kolom),
 *   medali: [string], pajangan: string, bio: string
 * }
 * Mengembalikan { png, terpotong: { info: [{ label, nilai }], bio, medali, pajangan } } supaya pemanggil bisa melengkapi di caption.
 */
async function buatKartuProfil(data) {
  if (data.skin === 'cv') return require('./kartu-cv').buatKartuCv(data)
  if (data.skin === 'ktp') return require('./kartu-ktp').buatKartuKtp(data) // lazy: kartu-ktp memakai helper file ini
  if (data.skin === 'passport') return require('./kartu-passport').buatKartuPassport(data)
  if (data.skin === 'rasi') return require('./kartu-rasi').buatKartuRasi(data)
  if (data.skin === 'trader') return require('./kartu-trader').buatKartuTrader(data)
  if (data.skin === 'sim') return require('./kartu-sim').buatKartuSim(data)
  if (data.skin === 'guild') return require('./kartu-guild').buatKartuGuild(data)
  if (data.skin === 'judol') return require('./kartu-judol').buatKartuJudol(data)
  if (data.skin === 'spreadsheet') return require('./kartu-spreadsheet').buatKartuSpreadsheet(data)
  const [dasar, bahasa] = String(data.skin || '').split(':') // 'terminal:en' = versi Inggris
  if (dasar === 'terminal' || dasar === 'retro') {
    const en = bahasa === 'en'
    const isian = en ? { ...require('./kartu-inggris').terjemahkan(data), en } : data
    return dasar === 'terminal' ? require('./kartu-terminal').buatKartuTerminal(isian) : require('./kartu-retro').buatKartuRetro(isian)
  }
  fonts()
  const sharp = require('sharp')
  const tema = { dark: TEMA.dark, ...TEMA_LAIN }[data.skin] || TEMA.default
  const warnaTema = tema.warna
  const isi = []
  const terpotong = { info: [] }
  // Catat isian yang tidak utuh di gambar (terpotong atau berisi emoji/huruf tak dikenal) untuk ditulis di caption
  const cek = (label, nilai, maks, min, w) => {
    if (adaHilang(nilai, w) || lebar(bersih(nilai, fonts()[w]), min, w) > maks) terpotong.info.push({ label, nilai })
  }

  isi.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${warnaTema.latarA}"/><stop offset="1" stop-color="${warnaTema.latarB}"/></linearGradient><clipPath id="bulat"><circle cx="270" cy="340" r="150"/></clipPath><clipPath id="kartu"><rect x="40" y="40" width="1520" height="820" rx="40"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`)
  isi.push(`<rect x="40" y="40" width="1520" height="820" rx="40" fill="${warnaTema.kanan}"/>`)
  isi.push(`<path d="M80 40H500V860H80A40 40 0 0 1 40 820V80A40 40 0 0 1 80 40Z" fill="${warnaTema.kiri}"/>`)

  isi.push(tema.efek(data.mati))

  // Panel kiri: logo, foto, nama, level
  const namaBot = bersih(data.bot, fonts()[800]) || 'VirgoBot'
  isi.push(`<rect x="80" y="80" width="72" height="72" rx="22" fill="${tema.kiri?.logo || warnaTema.utama}"/>`)
  isi.push(ikon('zodiac-virgo', 92, 92, 48, tema.diAtasUtama))
  isi.push(pas(172, 130, namaBot, { size: 40, min: 24, maks: 290, w: 800, warna: tema.kiri?.tinta || warnaTema.tinta }))

  isi.push(`<circle cx="270" cy="340" r="166" fill="none" stroke="${warnaTema.utama}" stroke-width="${data.mati ? 8 : 3}" opacity="${data.mati ? 1 : 0.55}"/>`)
  isi.push(`<circle cx="270" cy="340" r="150" fill="${warnaTema.garis}"/>`)
  const foto = await fotoBulat(sharp, data.foto, data.mati)
  isi.push(foto
    ? `<image x="120" y="190" width="300" height="300" clip-path="url(#bulat)" href="${foto}"/>`
    : `<g clip-path="url(#bulat)">${ikon('user', 139, 227, 262, warnaTema.bayang)}</g>`)
  if (tema.bingkai) isi.push(tema.bingkai(data.mati)) // juga untuk almarhum; warnanya ikut dipudarkan
  if (!data.mati) isi.push(tema.hiasFoto())
  if (data.mati) {
    isi.push(`<rect x="180" y="467" width="180" height="46" rx="23" fill="${tema.pil[0]}"/>`)
    isi.push(teks(270 - lebar('Almarhum', 24, 700) / 2, 498, 'Almarhum', { size: 24, w: 700, warna: tema.pil[1] }))
  }

  if (data.mati && tema.hiasMati) isi.push(tema.hiasMati())

  // Nama di bawah foto, rata tengah
  const nama = bersih(data.nama, fonts()[800]) || 'Pengguna'
  let ukuranNama = 46
  while (ukuranNama > 28 && lebar(nama, ukuranNama, 800) > 390) ukuranNama--
  isi.push(teks(270 - Math.min(390, lebar(nama, ukuranNama, 800)) / 2, 574, nama, { size: ukuranNama, w: 800, warna: tema.kiri?.tinta || warnaTema.tinta, maks: 390 }))

  // Kotak level: Level | XP
  // tema boleh mewarnai kotak ini sendiri lewat `level`
  const lv = tema.level || { latar: warnaTema.kanan, label: warnaTema.redup, angka: warnaTema.utama, teks: warnaTema.tinta, trek: warnaTema.garis, isi: warnaTema.utama }
  isi.push(`<rect x="72" y="630" width="396" height="190" rx="32" fill="${lv.latar}" opacity="0.92"/>`)
  isi.push(`<rect x="212" y="662" width="3" height="126" rx="1.5" fill="${lv.trek}"/>`)
  const tengah = (x, y, str, o) => pas(x - Math.min(o.maks, lebar(str, o.size, o.w)) / 2, y, str, o)
  isi.push(tengah(142, 690, 'Level', { size: 28, min: 28, maks: 120, w: 700, warna: lv.label }))
  isi.push(tengah(142, 782, String(data.level), { size: 88, min: 24, maks: 120, w: 800, warna: lv.angka }))
  const angka = (n) => Number(n).toLocaleString('id-ID')
  cek('Level', String(data.level), 120, 24, 800)
  cek('XP', angka(data.xp), 204, 18, 800)
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  isi.push(teks(240, 690, 'XP', { size: 28, w: 700, warna: lv.label }))
  isi.push(pas(240, 734, angka(data.xp), { size: 40, min: 18, maks: 204, w: 800, warna: lv.teks || lv.angka }))
  if (adaBatas) {
    const p = Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal)))
    isi.push(`<rect x="240" y="750" width="200" height="12" rx="6" fill="${lv.trek}"/>`)
    if (p > 0) isi.push(`<rect x="240" y="750" width="${Math.max(12, 200 * p)}" height="12" rx="6" fill="${lv.isi}"/>`)
    isi.push(pas(240, 788, `dari ${angka(data.xpNaik)}`, { size: 22, min: 16, maks: 204, w: 600, warna: lv.label }))
  }

  // Panel kanan: grid info 3 kolom dengan jarak seragam
  const X = 548
  const L = 964
  const judul = (y, nama, ik) => {
    const l = lebar(nama, 32, 800)
    isi.push(ikon(ik, X, y - 30, 36, warnaTema.utama))
    isi.push(teks(X + 50, y, nama, { size: 32, w: 800, warna: warnaTema.tinta }))
    isi.push(`<rect x="${X + 70 + l}" y="${y - 12}" width="${Math.max(0, L - 70 - l)}" height="2" fill="${warnaTema.garis}"/>`)
  }
  // Tinggi tiap bagian dihitung dulu, lalu sisa ruang dibagi rata supaya tidak ada area kosong besar
  const info = data.info.slice(0, 9)
  const kolom = info.length <= 6 ? 2 : 3 // isian sedikit = 2 kolom seperti referensi, supaya ruang terisi
  const lebarKolom = Math.round(L / kolom) + 6
  const barisInfo = Math.ceil(info.length / kolom)
  const maksMedali = data.pajangan || barisInfo > 2 ? 2 : 3
  const medali = data.medali.length ? chip(data.medali, X, 0, L, maksMedali, warnaTema) : null
  const tMedali = medali ? medali.baris * 60 - 12 : 34
  const bio = bungkus(data.bio || 'Belum ada bio.', 24, L - 90 - (tema.ruangBio || 0), 3)
  // Bio yang isinya emoji semua tidak bisa digambar: arahkan ke caption
  if (!bio.baris.length) bio.baris.push('Lihat di pesan bawah gambar')
  const tBio = 82 + bio.baris.length * 32
  const tPajangan = data.pajangan ? 44 : 0
  // ruang y 76..828 = judul + grid + jeda + judul + medali + pajangan + jeda + bio
  const tinggiBio = tBio + 16 // kotak bio pas dengan isinya
  const sisa = 752 - (56 + barisInfo * 68 + 56 + tMedali + tPajangan + tinggiBio)
  const jedaGrid = barisInfo > 1 ? Math.max(20, Math.min(52, Math.floor((sisa * 0.45) / (barisInfo - 1)))) : 0
  const jeda = Math.max(0, Math.floor((sisa - jedaGrid * Math.max(0, barisInfo - 1)) / 2))

  judul(112, 'Profil', 'user')
  info.forEach((it, i) => {
    cek(it.label, it.nilai, 236, 18, 700)
    const x = X + (i % kolom) * lebarKolom
    const y = 132 + Math.floor(i / kolom) * (68 + jedaGrid)
    isi.push(`<rect x="${x}" y="${y}" width="68" height="68" rx="20" fill="${warnaTema.lembut}"/>`)
    isi.push(ikon(it.ikon, x + 15, y + 15, 38, warnaTema.utama))
    isi.push(teks(x + 84, y + 25, it.label, { size: 20, w: 600, warna: warnaTema.redup, maks: 230 }))
    isi.push(pas(x + 84, y + 61, bersih(it.nilai, fonts()[700]) || '-', { size: 30, min: 18, maks: 236, w: 700, warna: warnaTema.tinta }))
  })

  let y = 132 + barisInfo * 68 + Math.max(0, barisInfo - 1) * jedaGrid + jeda
  judul(y + 36, 'Medali', 'trophy')
  y += 56
  if (medali) {
    isi.push(`<g transform="translate(0 ${y})">${medali.svg}</g>`)
    terpotong.medali = medali.terpotong || data.medali.some((m) => adaHilang(m, 600))
  } else {
    isi.push(teks(X, y + 26, 'Belum ada medali', { size: 24, warna: warnaTema.redup }))
  }
  y += tMedali
  if (data.pajangan) {
    const p = `Pajangan: ${data.pajangan}`
    terpotong.pajangan = adaHilang(p) || lebar(bersih(p, fonts()[400]), 22) > L
    isi.push(teks(X, y + 34, p, { size: 22, warna: warnaTema.tinta, maks: L }))
  }

  // Kotak bio menempel di bawah; isinya di tengah secara vertikal
  const bioY = 828 - tinggiBio
  const atas = bioY + (tinggiBio - (36 + bio.baris.length * 32)) / 2
  isi.push(`<rect x="${X}" y="${bioY}" width="${L}" height="${tinggiBio}" rx="28" fill="${warnaTema.lembut}" stroke="${warnaTema.garis}" stroke-width="2"/>`)
  isi.push(ikon('pencil', X + 24, atas + 2, 32, warnaTema.utama))
  isi.push(teks(X + 68, atas + 29, 'Bio', { size: 28, w: 800, warna: warnaTema.utama }))
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  if (terpotong.bio) {
    const petunjuk = 'Selengkapnya di bawah gambar'
    isi.push(teks(X + L - 28, atas + 28, petunjuk, { size: 20, w: 600, warna: warnaTema.redup, rata: 'kanan' }))
  }
  bio.baris.forEach((b, i) => {
    isi.push(teks(X + 68, atas + 66 + i * 32, b, { size: 24, warna: data.bio ? warnaTema.tinta : warnaTema.redup }))
  })

  if (tema.atas) isi.push(tema.atas()) // hiasan yang menimpa kotak bio
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (data.mati) gambar = gambar.modulate({ saturation: 0.15, brightness: 0.95 }) // almarhum: seluruh kartu dipudarkan
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuProfil, ikon, fotoBulat, pas, bungkus, adaHilang }
