// modul/akun/kartu-undead2.js — varian kedua skin Undead ('undead:v2', PNG 1600x900): layar status gelap bergaya souls-like. Bukan modul perintah.
// Versi Inggris ('undead:v2:en'): data.en = true, isiannya sudah diterjemahkan lewat ./kartu-inggris.js.
// Semua hiasan digambar sendiri sebagai SVG (reruntuhan, bingkai lengkung, api unggun & pedang), tanpa aset/nama game mana pun.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon, fotoBulat, pas, bungkus, adaHilang } = require('./kartu')

const W = 1600
const H = 900
const C = {
  latar: '#070605', kabut: '#2A2420', batu: '#15110F', garis: '#5A4A33', emas: '#C2A366',
  tulang: '#E6DCC6', redup: '#968A75', darah: '#8E1F1C', bara: '#FF7A22', api: '#FFC15A',
}

// Garis pemisah emas yang memudar di ujung, dengan belah ketupat di tengah
const sekat = (x, y, l) => `<rect x="${x}" y="${y}" width="${l}" height="2" fill="url(#sekat)"/><path d="M${x + l / 2} ${y - 7}l8 8-8 8-8-8Z" fill="${C.latar}" stroke="${C.emas}" stroke-width="2"/>`

// Lengkung gotik (bingkai foto & reruntuhan)
const lengkung = (x, y, l, t) => `M${x} ${y + t}V${y + l * 0.62}C${x} ${y + l * 0.26} ${x + l * 0.24} ${y + l * 0.06} ${x + l / 2} ${y}C${x + l * 0.76} ${y + l * 0.06} ${x + l} ${y + l * 0.26} ${x + l} ${y + l * 0.62}V${y + t}Z`

// Asap tipis dari bara yang baru padam: sedikit gumpalan samar + tiga helai pendek. Sengaja halus, bukan fokus kartu.
const asap = () => {
  // [x, y, jari-jari, opasitas]
  const gumpal = [[-4, 8, 14, 0.14], [-12, -18, 16, 0.1], [6, -42, 19, 0.07], [-2, -68, 22, 0.04]]
  const helai = [['M-8 14C-30-6 4-24-12-46S6-74-6-94', 4, 0.34], ['M14 14C32-4 12-22 28-40S24-58 32-68', 3, 0.24], ['M-28 18C-44 4-30-12-42-26S-40-44-46-52', 2.5, 0.18]]
  return `<g filter="url(#kabur)" fill="#B9B2A6">${gumpal.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}</g>
<g filter="url(#halus)" fill="none" stroke="#CFC9BD" stroke-linecap="round">${helai.map(([d, t, o]) => `<path d="${d}" stroke-width="${t}" opacity="${o}"/>`).join('')}</g>`
}
const bara = () => [[-34, 20, 4], [-12, 26, 5], [10, 18, 3], [28, 24, 4], [2, 30, 3]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#C4481A"/>`).join('')

// Api unggun di tumpukan batu dengan pedang patah tertancap; padam bila pemain mati
const unggun = (x, y, mati) => `<g transform="translate(${x} ${y})">
${mati ? '' : '<ellipse cx="0" cy="0" rx="190" ry="120" fill="url(#cahaya)"/>'}
<g transform="rotate(9)"><path d="M-6-118H6V6L0 22-6 6Z" fill="#8B867C"/><path d="M0-112V4" stroke="#4C4942" stroke-width="2"/><path d="M-34-122Q0-112 34-122L32-112Q0-102-32-112Z" fill="#6B5A3A"/><rect x="-5" y="-154" width="10" height="34" rx="3" fill="#3A2A1C"/><circle cy="-160" r="8" fill="#6B5A3A"/></g>
${mati ? '' : `<path d="M-46 14C-62-18-30-34-30-58C-12-44-14-28-8-24C-14-52 10-64 8-92C34-66 22-46 28-34C36-40 38-48 36-58C58-34 62-6 44 14Z" fill="${C.bara}" opacity="0.92"/><path d="M-22 14C-30-6-12-18-10-36C4-24 2-12 8-10C10-22 18-26 16-38C32-20 34 0 22 14Z" fill="${C.api}"/>`}
<g fill="#26201C" stroke="#4A3F35" stroke-width="2"><path d="M-92 30l10-22 30-4 14 24Z"/><path d="M-50 32l12-20 34 2 8 20Z"/><path d="M-8 34l14-22 32 2 8 18Z"/><path d="M36 30l14-24 28 6 14 18Z"/></g>${mati ? bara() + asap() : ''}</g>`

async function buatKartuUndead2(data) {
  fonts()
  const sharp = require('sharp')
  const f = fonts()
  const mati = !!data.mati
  const isi = []
  const terpotong = { info: [] }
  const en = !!data.en
  const t = (id, ing) => (en ? ing : id)
  const angka = (n) => Number(n).toLocaleString(en ? 'en-US' : 'id-ID')
  const tengah = (cx, y, str, o) => pas(cx - Math.min(o.maks, lebar(bersih(str, f[o.w]), o.size, o.w)) / 2, y, str, o)
  // Huruf kapital berjarak renggang untuk judul
  const renggang = (x, y, str, size, warna, jarak = 6, rataTengah = false) => {
    const huruf = [...str]
    const l = huruf.reduce((n, h) => n + lebar(h, size, 700) + jarak, -jarak)
    let cx = rataTengah ? x - l / 2 : x
    return huruf.map((h) => {
      const p = h === ' ' ? '' : teks(cx, y, h, { size, w: 700, warna })
      cx += lebar(h, size, 700) + jarak
      return p
    }).join('')
  }

  isi.push(`<defs>
<linearGradient id="langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.latar}"/><stop offset="0.72" stop-color="${C.kabut}"/><stop offset="1" stop-color="${C.latar}"/></linearGradient>
<linearGradient id="sekat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.emas}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.emas}"/><stop offset="1" stop-color="${C.emas}" stop-opacity="0"/></linearGradient>
<radialGradient id="cahaya"><stop offset="0" stop-color="${C.bara}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.bara}" stop-opacity="0"/></radialGradient>
<filter id="kabur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="halus" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>
<clipPath id="foto"><path d="${lengkung(88, 70, 324, 410)}"/></clipPath></defs>`)

  // ----- latar: kabut, reruntuhan, abu bara -----
  isi.push(`<rect width="${W}" height="${H}" fill="url(#langit)"/>`)
  isi.push(`<g fill="${C.latar}" opacity="0.55"><path d="${lengkung(520, 300, 240, 600)}"/><path d="${lengkung(820, 420, 180, 480)}"/><path d="M1040 900V470l24-20 14 30 22-62 20 40V900Z"/><path d="M430 900V600l30 18 20-44 26 30V900Z"/></g>`)
  isi.push(`<path d="M0 800C220 750 380 850 640 810S1100 760 1300 820S1520 790 1600 800V900H0Z" fill="${C.latar}"/>`)
  if (!mati) {
    isi.push([[120, 690, 3], [360, 720, 2], [318, 660, 3], [150, 610, 2], [470, 770, 2], [620, 850, 3], [980, 866, 2], [1090, 180, 2], [1570, 640, 3], [46, 420, 2], [1084, 560, 3], [468, 330, 2]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.bara}" opacity="0.7"/>`).join(''))
  }
  isi.push(`<rect x="20" y="20" width="1560" height="860" fill="none" stroke="${C.garis}" stroke-width="2"/><rect x="30" y="30" width="1540" height="840" fill="none" stroke="${C.garis}" stroke-width="1" opacity="0.5"/>`)

  // ----- kiri: potret, nama, bar XP, api unggun -----
  isi.push(`<path d="${lengkung(88, 70, 324, 410)}" fill="${C.batu}"/>`)
  const foto = await fotoBulat(sharp, data.foto, mati)
  isi.push(foto
    ? `<image x="45" y="70" width="410" height="410" preserveAspectRatio="xMidYMid slice" clip-path="url(#foto)" href="${foto}"/>`
    : `<g clip-path="url(#foto)">${ikon('user', 100, 186, 300, C.garis)}</g>`)
  isi.push(`<path d="${lengkung(88, 70, 324, 410)}" fill="none" stroke="${C.emas}" stroke-width="4"/><path d="${lengkung(74, 52, 352, 442)}" fill="none" stroke="${C.garis}" stroke-width="2"/>`)
  isi.push(tengah(250, 548, bersih(data.nama, f[800]) || t('Pengguna', 'User'), { size: 42, min: 22, maks: 380, w: 800, warna: C.tulang }))
  isi.push(renggang(250, 580, mati ? t('TELAH GUGUR', 'FALLEN') : 'UNDEAD', 18, mati ? C.darah : C.emas, 8, true))
  const adaBatas = data.xpNaik !== null && data.xpNaik !== undefined
  const p = adaBatas ? Math.max(0, Math.min(1, (data.xp - data.xpAwal) / Math.max(1, data.xpNaik - data.xpAwal))) : 1
  isi.push(`<rect x="70" y="598" width="360" height="16" fill="${C.latar}" stroke="${C.emas}" stroke-width="2"/>`)
  if (p > 0) isi.push(`<rect x="73" y="601" width="${354 * p}" height="10" fill="${C.darah}"/>`)
  const xp = `XP ${angka(data.xp)}${adaBatas ? ` / ${angka(data.xpNaik)}` : ''}`
  if (lebar(xp, 14, 600) > 360) terpotong.info.push({ label: 'XP', nilai: angka(data.xp) })
  isi.push(tengah(250, 640, xp, { size: 18, min: 14, maks: 360, w: 600, warna: C.redup }))
  isi.push(unggun(250, 818, mati))

  // ----- tengah: status -----
  isi.push(renggang(790, 90, 'STATUS', 30, C.tulang, 12, true))
  isi.push(sekat(500, 110, 580))
  isi.push(renggang(512, 182, 'LEVEL', 26, C.emas))
  if (lebar(String(data.level), 30, 800) > 300) terpotong.info.push({ label: 'Level', nilai: String(data.level) })
  const lv = String(data.level)
  isi.push(pas(1068 - Math.min(300, lebar(lv, 62, 800)), 196, lv, { size: 62, min: 30, maks: 300, w: 800, warna: C.tulang }))
  isi.push(sekat(500, 224, 580))

  const wallet = data.info.find((it) => it.label === 'Wallet')
  const baris = data.info.filter((it) => it !== wallet).slice(0, 8)
  baris.push({ ikon: 'award', label: t('Pajangan', 'Showcase'), nilai: data.pajangan || t('Tidak ada', 'None'), pajangan: true })
  baris.forEach((it, i) => {
    const y = 250 + i * 65
    const nilai = bersih(it.nilai, f[700]) || '-'
    if (adaHilang(it.nilai, 700) || lebar(nilai, 18, 700) > 300) {
      if (it.pajangan) terpotong.pajangan = !!data.pajangan
      else terpotong.info.push({ label: it.label, nilai: it.nilai })
    }
    isi.push(`<rect x="500" y="${y}" width="580" height="56" fill="${C.latar}" opacity="${i % 2 ? 0.45 : 0.72}"/><rect x="500" y="${y}" width="3" height="56" fill="${C.garis}"/>`)
    isi.push(ikon(it.ikon, 520, y + 13, 30, C.emas))
    isi.push(teks(566, y + 36, it.label, { size: 22, w: 600, warna: C.redup, maks: 476 - Math.min(300, lebar(nilai, 26, 700)) }))
    isi.push(pas(1062 - Math.min(300, lebar(nilai, 26, 700)), y + 37, nilai, { size: 26, min: 18, maks: 300, w: 700, warna: C.tulang }))
  })

  // ----- kanan: jiwa (wallet), gelar (medali), pesan (bio) -----
  const panel = (y, t) => `<rect x="1120" y="${y}" width="420" height="${t}" fill="${C.latar}" opacity="0.8"/><rect x="1120" y="${y}" width="420" height="${t}" fill="none" stroke="${C.garis}" stroke-width="2"/>`
  const saldo = wallet?.nilai || '-'
  if (adaHilang(saldo, 800) || lebar(bersih(saldo, f[800]), 20, 800) > 380) terpotong.info.push({ label: 'Wallet', nilai: saldo })
  isi.push(panel(70, 150))
  isi.push(renggang(1330, 110, 'WALLET', 20, C.emas, 5, true))
  isi.push(sekat(1150, 128, 360))
  isi.push(tengah(1330, 190, saldo, { size: 46, min: 20, maks: 380, w: 800, warna: C.tulang }))

  isi.push(panel(244, 330))
  isi.push(renggang(1330, 284, t('GELAR', 'TITLES'), 20, C.emas, 8, true))
  isi.push(sekat(1150, 302, 360))
  const muat = data.medali.length > 6 ? 5 : data.medali.length
  const medali = data.medali.slice(0, muat)
  if (data.medali.length > muat) medali.push(`+${data.medali.length - muat} ${t('lainnya', 'more')}`)
  if (!medali.length) isi.push(tengah(1330, 414, t('Belum ada gelar', 'No titles yet'), { size: 22, min: 16, maks: 380, w: 400, warna: C.redup }))
  medali.forEach((m, i) => {
    const y = 344 + i * 40
    isi.push(`<path d="M1154 ${y - 16}l8 8-8 8-8-8Z" fill="${C.emas}"/>`)
    isi.push(pas(1176, y, m, { size: 23, min: 16, maks: 340, w: 600, warna: C.tulang }))
  })
  terpotong.medali = data.medali.length > muat || data.medali.some((m) => adaHilang(m, 600) || lebar(bersih(m, f[600]), 16, 600) > 340)

  isi.push(panel(598, 232))
  isi.push(renggang(1330, 638, mati ? t('PESAN TERAKHIR', 'LAST MESSAGE') : t('PESAN', 'MESSAGE'), 20, C.emas, 6, true))
  isi.push(sekat(1150, 656, 360))
  const bio = bungkus(data.bio || t('Belum ada bio.', 'No bio yet.'), 22, 372, 4)
  if (!bio.baris.length) bio.baris.push(t('Lihat di pesan bawah gambar', 'See the message below'))
  terpotong.bio = !!data.bio && (bio.terpotong || String(data.bio).split('\n').some((b) => adaHilang(b)))
  bio.baris.forEach((b, i) => isi.push(tengah(1330, 696 + i * 32, b, { size: 22, min: 18, maks: 380, w: 400, warna: data.bio ? C.tulang : C.redup })))
  const namaBot = bersih(data.bot, f[700]) || 'VirgoBot'
  isi.push(tengah(1330, 858, namaBot.toUpperCase(), { size: 15, min: 12, maks: 380, w: 700, warna: C.redup }))

  if (mati) {
    isi.push(`<rect x="88" y="300" width="324" height="96" fill="#000000" opacity="0.85"/>`)
    isi.push(renggang(250, 362, t('JIWA PADAM', 'SOUL FADED'), 34, '#C0302B', 4, true))
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  let gambar = sharp(Buffer.from(svg))
  if (mati) gambar = gambar.modulate({ saturation: 0.45, brightness: 0.95 })
  return { png: await gambar.png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuUndead2 }
