// modul/rpg/kartu.js — gambar kartu .rpg (PNG 1600x900). Bukan modul perintah (loader hanya memuat index.js).
// Kerangka mengikuti kartu .profile (panel kiri identitas, panel kanan isi), dengan tema kuil: merah-putih + torii.
const { fonts, bersih, lebar, teks } = require('../_inti/kartuteks')
const { ikon } = require('../akun/kartu')

const W = 1600
const H = 900
const WARNA = {
  latarA: '#9E1B26', latarB: '#D7372F', merah: '#C8252C', merahTua: '#86141F', vermilion: '#E2472F',
  kertas: '#FFFCF9', kiri: '#FFF0EA', lembut: '#FDEBE7', garis: '#F1CFC8', tinta: '#3A1116', redup: '#94575A',
  emas: '#D9A441', arang: '#35171A', stamina: '#E39A26',
}
const TIER = { biasa: ['Biasa', '#8A7B78'], rare: ['Rare', '#C96A1B'], legend: ['Legendaris', '#C8252C'] }
const SLOT_MAKS = 6 // fumo tim yang muat di gambar; selebihnya ditulis di caption

// Kecilkan huruf sampai muat; baru dipotong "…" bila sudah mencapai ukuran minimum
function pas(x, y, str, { size, min, maks, rata, ...opsi }) {
  const w = opsi.w || 400
  const s = bersih(str, fonts()[w])
  let u = size
  while (u > min && lebar(s, u, w) > maks) u--
  return teks(x, y, s, { ...opsi, size: u, maks, rata })
}
const tengah = (x, y, str, o) => pas(x - Math.min(o.maks, lebar(bersih(str, fonts()[o.w || 400]), o.size, o.w)) / 2, y, str, o)

// Gerbang torii: kasagi melengkung, nuki, dua tiang, dan alas. (cx = tengah, y = puncak, l = lebar, t = tinggi)
function torii(cx, y, l, t, { tiang = WARNA.vermilion, atap = WARNA.arang, alas = WARNA.arang } = {}) {
  const k = l / 440
  const X = (v) => cx + v * k
  const tp = 30 * k
  const pilar = (v) => `<path d="M${X(v) - tp / 2 + 3 * k} ${y + 40}h${tp - 6 * k}L${X(v) + tp / 2 + (v < 0 ? -1 : 9) * k} ${y + t}h${-tp - 8 * k}Z" fill="${tiang}"/>` +
    `<rect x="${X(v) - tp / 2 - (v < 0 ? 17 : 7) * k}" y="${y + t - 8}" width="${tp + 24 * k}" height="30" rx="8" fill="${alas}"/>`
  return pilar(-166) + pilar(166) +
    `<rect x="${X(-206)}" y="${y + 84}" width="${412 * k}" height="${22 * k}" rx="4" fill="${tiang}"/>` +
    `<rect x="${X(-14)}" y="${y + 46}" width="${28 * k}" height="40" fill="${tiang}"/>` +
    `<path d="M${X(-214)} ${y + 20}Q${cx} ${y + 50} ${X(214)} ${y + 20}L${X(210)} ${y + 40}Q${cx} ${y + 68} ${X(-210)} ${y + 40}Z" fill="${tiang}"/>` +
    `<path d="M${X(-226)} ${y - 8}Q${cx} ${y + 30} ${X(226)} ${y - 8}L${X(218)} ${y + 22}Q${cx} ${y + 54} ${X(-218)} ${y + 22}Z" fill="${atap}"/>`
}

// Sakura lima kelopak
const sakura = (x, y, r, warna, opacity = 1, putar = 0) => `<g transform="translate(${x} ${y}) rotate(${putar})" opacity="${opacity}">` +
  [0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0 0C${-r * 0.75} ${-r * 0.35} ${-r * 0.55} ${-r} ${-r * 0.16} ${-r}L0 ${-r * 0.8}L${r * 0.16} ${-r}C${r * 0.55} ${-r} ${r * 0.75} ${-r * 0.35} 0 0Z" fill="${warna}"/>`).join('') +
  `<circle r="${r * 0.16}" fill="${WARNA.emas}"/></g>`

// Motif ombak seigaiha
function ombak(x, y, kolom, baris, r, warna, opacity) {
  let out = ''
  for (let b = 0; b < baris; b++) {
    for (let i = 0; i < kolom; i++) {
      const cx = x + i * r * 2 + (b % 2) * r
      const cy = y + b * r * 0.6
      for (const s of [1, 0.66, 0.33]) out += `<path d="M${cx - r * s} ${cy}A${r * s} ${r * s} 0 0 1 ${cx + r * s} ${cy}" fill="none" stroke="${warna}" stroke-width="2.5" opacity="${opacity}"/>`
    }
  }
  return out
}

// Kertas shide (zigzag) yang menggantung di nuki
const shide = (x, y) => `<path d="M${x} ${y}h16l-9 18h12l-9 18h12l-14 26l3-19h-12l9-18h-12Z" fill="#FFFFFF" stroke="${WARNA.merah}" stroke-width="2" stroke-linejoin="round"/>`

// Bintang digambar sebagai path (font tidak punya glyph bintang)
function bintang(x, y, r, isi) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const j = i % 2 ? r * 0.45 : r
    return `${(x + Math.cos(a) * j).toFixed(1)} ${(y + Math.sin(a) * j).toFixed(1)}`
  })
  return `<path d="M${p.join('L')}Z" fill="${isi ? WARNA.emas : WARNA.garis}"/>`
}

const bar = (x, y, l, persen, warna) => {
  const p = Math.max(0, Math.min(1, persen))
  return `<rect x="${x}" y="${y}" width="${l}" height="10" rx="5" fill="${WARNA.garis}"/>` +
    (p > 0 ? `<rect x="${x}" y="${y}" width="${Math.max(10, l * p)}" height="10" rx="5" fill="${warna}"/>` : '')
}

async function fotoBulat(sharp, foto) {
  if (!foto) return null
  try {
    return `data:image/png;base64,${(await sharp(foto).rotate().resize(300, 300, { fit: 'cover' }).png().toBuffer()).toString('base64')}`
  } catch { return null } // format foto tidak terbaca: pakai siluet
}

const angka = (n) => Number(n).toLocaleString('id-ID')

/**
 * data = {
 *   bot, nama, foto (Buffer|null), level, xp, xpButuh, koin,
 *   timMaks, tim: [{ nama, tier, level, bintang, bintangMaks, hp (persen), stamina, staminaMaks }],
 *   power: { atk, def, hp, spd } | null, skill: [string], item: [string], itemMaks, hadiah: { koin, xpFumo }
 * }
 * Mengembalikan { png, terpotong: { nama, tim, skill, item } } supaya pemanggil bisa melengkapi di caption.
 */
async function buatKartuRpg(data) {
  fonts()
  const sharp = require('sharp')
  const isi = []
  const terpotong = {}
  const utuh = (s, maks, min, w) => bersih(s, fonts()[w]) === String(s).replace(/\s+/g, ' ').trim() && lebar(String(s), min, w) <= maks

  isi.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${WARNA.latarA}"/><stop offset="1" stop-color="${WARNA.latarB}"/></linearGradient><clipPath id="bulat"><circle cx="270" cy="392" r="122"/></clipPath><clipPath id="kartu"><rect x="40" y="40" width="1520" height="820" rx="24"/></clipPath></defs>`)
  isi.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`)
  isi.push(ombak(0, 24, 22, 26, 38, '#FFFFFF', 0.14))
  isi.push(`<rect x="40" y="40" width="1520" height="820" rx="24" fill="${WARNA.kertas}"/>`)

  // Hiasan di dalam kartu: panel kiri, matahari, ombak, dan torii samar di belakang panel kanan
  isi.push('<g clip-path="url(#kartu)">')
  isi.push(`<rect x="40" y="40" width="460" height="820" fill="${WARNA.kiri}"/>`)
  isi.push(`<circle cx="270" cy="300" r="196" fill="${WARNA.merah}" opacity="0.13"/>`)
  isi.push(ombak(40, 790, 7, 6, 36, WARNA.merah, 0.2))
  isi.push(`<g opacity="0.055">${torii(1030, 170, 900, 690, { tiang: WARNA.merah, atap: WARNA.merah, alas: WARNA.merah })}</g>`)
  isi.push(`<rect x="500" y="40" width="8" height="820" fill="${WARNA.merah}"/>`)
  isi.push('</g>')

  // Panel kiri: logo, torii, foto, nama, level
  isi.push(`<rect x="80" y="70" width="60" height="60" rx="12" fill="${WARNA.merah}"/>`)
  isi.push(ikon('zodiac-virgo', 90, 80, 40, '#FFFFFF'))
  isi.push(pas(158, 112, bersih(data.bot, fonts()[800]) || 'VirgoBot', { size: 36, min: 22, maks: 302, w: 800, warna: WARNA.tinta }))
  isi.push(torii(270, 170, 430, 380))
  isi.push(shide(138, 264) + shide(386, 264))
  isi.push(`<circle cx="270" cy="392" r="134" fill="#FFFFFF"/><circle cx="270" cy="392" r="134" fill="none" stroke="${WARNA.emas}" stroke-width="5"/>`)
  isi.push(`<circle cx="270" cy="392" r="122" fill="${WARNA.lembut}"/>`)
  const foto = await fotoBulat(sharp, data.foto)
  isi.push(foto
    ? `<image x="148" y="270" width="244" height="244" clip-path="url(#bulat)" href="${foto}"/>`
    : `<g clip-path="url(#bulat)">${ikon('user', 164, 296, 212, '#DDA9A4')}</g>`)
  isi.push(sakura(397, 498, 28, '#F08C9B', 1, 12) + sakura(432, 472, 15, '#F6B4BD', 1, -20) + sakura(84, 214, 18, '#F08C9B', 0.9, 30))
  isi.push(sakura(462, 118, 13, '#F6B4BD', 0.9))

  const nama = bersih(data.nama, fonts()[800]) || 'Pemain'
  terpotong.nama = !utuh(data.nama, 390, 28, 800)
  isi.push(tengah(270, 620, nama, { size: 44, min: 28, maks: 390, w: 800, warna: WARNA.tinta }))

  isi.push(`<rect x="72" y="650" width="396" height="178" rx="18" fill="${WARNA.merah}"/>`)
  isi.push(`<rect x="80" y="658" width="380" height="162" rx="13" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.45"/>`)
  isi.push(tengah(146, 700, 'Level RPG', { size: 22, min: 18, maks: 116, w: 600, warna: '#FFE0DB' }))
  isi.push(tengah(146, 784, String(data.level), { size: 76, min: 24, maks: 116, w: 800, warna: '#FFFFFF' }))
  isi.push(`<rect x="214" y="678" width="2" height="122" fill="#FFFFFF" opacity="0.35"/>`)
  isi.push(teks(236, 700, 'XP', { size: 22, w: 600, warna: '#FFE0DB' }))
  isi.push(pas(236, 736, `${angka(data.xp)} / ${angka(data.xpButuh)}`, { size: 28, min: 16, maks: 208, w: 800, warna: '#FFFFFF' }))
  const p = Math.max(0, Math.min(1, data.xp / Math.max(1, data.xpButuh)))
  isi.push(`<rect x="236" y="750" width="208" height="10" rx="5" fill="${WARNA.merahTua}"/>`)
  if (p > 0) isi.push(`<rect x="236" y="750" width="${Math.max(10, 208 * p)}" height="10" rx="5" fill="#FFFFFF"/>`)
  isi.push(pas(236, 796, `RPG Coin ${angka(data.koin)}`, { size: 24, min: 15, maks: 208, w: 700, warna: '#FFE7AE' }))

  // Panel kanan
  const X = 548
  const L = 964
  const judul = (y, str, ik) => {
    const l = lebar(str, 32, 800)
    isi.push(ikon(ik, X, y - 30, 36, WARNA.merah))
    isi.push(teks(X + 50, y, str, { size: 32, w: 800, warna: WARNA.tinta }))
    isi.push(`<rect x="${X + 70 + l}" y="${y - 13}" width="${Math.max(0, L - 82 - l)}" height="3" fill="${WARNA.garis}"/>`)
    isi.push(`<rect x="${X + L - 8}" y="${y - 16}" width="9" height="9" transform="rotate(45 ${X + L - 3.5} ${y - 11.5})" fill="${WARNA.merah}"/>`)
  }

  // Tim: kotak 3x2
  judul(108, `Tim Fumo ${data.tim.length}/${data.timMaks}`, 'sword')
  const lk = (L - 36) / 3
  const slot = Math.max(data.tim.length ? Math.min(SLOT_MAKS, data.timMaks) : 0, Math.min(SLOT_MAKS, data.tim.length))
  if (!data.tim.length) {
    isi.push(`<rect x="${X}" y="134" width="${L}" height="330" rx="16" fill="${WARNA.lembut}" opacity="0.85"/>`)
    isi.push(tengah(X + L / 2, 292, 'Tim belum diatur', { size: 34, min: 24, maks: L - 60, w: 800, warna: WARNA.merah }))
    isi.push(tengah(X + L / 2, 338, 'Ketik .rpg tim <nama fumo> atau .rpg tim auto', { size: 24, min: 18, maks: L - 60, warna: WARNA.redup }))
  }
  for (let i = 0; i < slot; i++) {
    const x = X + (i % 3) * (lk + 18)
    const y = 134 + Math.floor(i / 3) * 172
    const f = data.tim[i]
    if (!f) {
      isi.push(`<rect x="${x}" y="${y}" width="${lk}" height="158" rx="16" fill="none" stroke="${WARNA.garis}" stroke-width="3" stroke-dasharray="10 9"/>`)
      isi.push(tengah(x + lk / 2, y + 87, 'Slot kosong', { size: 22, min: 18, maks: lk - 30, w: 600, warna: WARNA.redup }))
      continue
    }
    const [tier, warna] = TIER[f.tier] || TIER.biasa
    isi.push(`<rect x="${x}" y="${y}" width="${lk}" height="158" rx="16" fill="#FFFFFF" stroke="${WARNA.garis}" stroke-width="2"/>`)
    isi.push(`<path d="M${x + 16} ${y}h${lk - 32}a16 16 0 0 1 16 16h${-lk}a16 16 0 0 1 16-16Z" fill="${warna}"/>`)
    isi.push(pas(x + 18, y + 52, f.nama, { size: 30, min: 20, maks: 180, w: 800, warna: WARNA.tinta }))
    isi.push(teks(x + lk - 18, y + 50, `Lv ${f.level}`, { size: 22, w: 700, warna: WARNA.merah, rata: 'kanan', maks: 86 }))
    for (let b = 0; b < f.bintangMaks; b++) isi.push(bintang(x + 27 + b * 21, y + 73, 9, b < f.bintang))
    isi.push(teks(x + lk - 18, y + 80, tier, { size: 17, w: 600, warna, rata: 'kanan' }))
    const baris = [['HP', f.hp / 100, `${f.hp}%`, WARNA.merah], ['ST', f.stamina / Math.max(1, f.staminaMaks), `${f.stamina}/${f.staminaMaks}`, WARNA.stamina]]
    baris.forEach(([label, rasio, nilai, wb], n) => {
      const by = y + 108 + n * 30
      isi.push(teks(x + 18, by, label, { size: 17, w: 700, warna: WARNA.redup }))
      isi.push(bar(x + 52, by - 11, lk - 52 - 100, rasio, wb))
      isi.push(pas(x + lk - 18, by, nilai, { size: 18, min: 12, maks: 74, w: 700, warna: WARNA.tinta, rata: 'kanan' }))
    })
  }
  terpotong.tim = data.tim.length > SLOT_MAKS

  // Power tim: empat angka
  judul(522, 'Power tim', 'flame')
  const lp = (L - 48) / 4
  ;[['ATK', 'atk'], ['DEF', 'def'], ['HP', 'hp'], ['SPD', 'spd']].forEach(([label, k], i) => {
    const x = X + i * (lp + 16)
    isi.push(`<rect x="${x}" y="546" width="${lp}" height="92" rx="14" fill="${WARNA.lembut}"/>`)
    isi.push(`<rect x="${x}" y="564" width="6" height="56" rx="3" fill="${WARNA.merah}"/>`)
    isi.push(teks(x + 24, 578, label, { size: 19, w: 700, warna: WARNA.redup }))
    isi.push(pas(x + 24, 620, data.power ? angka(data.power[k]) : '-', { size: 36, min: 18, maks: lp - 40, w: 800, warna: WARNA.tinta }))
  })

  // Kotak bawah: skill, item, hadiah level berikutnya
  isi.push(`<rect x="${X}" y="662" width="${L}" height="166" rx="16" fill="#FFFFFF" stroke="${WARNA.merah}" stroke-width="2.5"/>`)
  const skill = data.skill.join(', ') || 'Belum ada'
  const item = data.item.join(', ') || 'Tidak ada'
  terpotong.skill = !utuh(skill, L - 300, 18, 600)
  terpotong.item = !utuh(item, L - 300, 18, 600)
  ;[['Skill kombinasi', skill], [`Item tim ${data.item.length}/${data.itemMaks}`, item], [`Hadiah Lv ${data.level + 1}`, `+${angka(data.hadiah.koin)} koin · +${angka(data.hadiah.xpFumo)} XP fumo tim`]].forEach(([label, nilai], i) => {
    const y = 704 + i * 48
    isi.push(pas(X + 28, y, label, { size: 22, min: 16, maks: 220, w: 800, warna: WARNA.merah }))
    isi.push(pas(X + 270, y, nilai, { size: 24, min: 18, maks: L - 300, w: 600, warna: WARNA.tinta }))
    if (i < 2) isi.push(`<rect x="${X + 28}" y="${y + 16}" width="${L - 56}" height="2" fill="${WARNA.garis}"/>`)
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi.join('')}</svg>`
  return { png: await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer(), terpotong }
}

module.exports = { buatKartuRpg }
