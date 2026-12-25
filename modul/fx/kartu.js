// modul/fx/kartu.js — gambar candlestick .cekfx (SVG -> PNG lewat sharp). Helper murni: data & format angka dikirim pemanggil.
// Candle merah = naik, biru = turun. Lilin: { t: waktu ms, o, h, l, c } (harga mutlak).
const { teks, lebar } = require('../_inti/kartuteks')

const W = { latar: '#EFEFF1', grid: '#D6D2D8', gridHalus: '#E5E2E7', sumbu: '#85777F', judul: '#231F22', naik: '#E5484D', turun: '#55A8DC', label: '#231F22', terang: '#F2F2F2' }
const LEBAR = 1320
const WIB_MS = 7 * 3600 * 1000
const n = (v) => +v.toFixed(1)
const garis = (x1, y1, x2, y2, warna, tebal = 1, extra = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${warna}" stroke-width="${tebal}" ${extra}/>`
const kotak = (x, y, w, h, isi, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${isi}" ${extra}/>`
const tengah = (x, y, s, o) => teks(x - lebar(s, o.size, o.w || 400) / 2, y, s, o)
const warnaUbah = (r) => (r > 0.00005 ? W.naik : r < -0.00005 ? W.turun : W.sumbu)
const jam = (ms) => new Date(ms + WIB_MS).toISOString().slice(11, 16)

function rentang(candles) {
  let lo = Infinity; let hi = -Infinity
  for (const k of candles) { if (k.l < lo) lo = k.l; if (k.h > hi) hi = k.h }
  if (hi - lo <= 0) { const d = Math.abs(hi) * 0.001 || 1; lo -= d; hi += d }
  return { lo, hi }
}
// Jarak garis grid yang "bulat" (1, 2, 2.5, 5 x 10^k), tidak lebih halus dari angka desimal pair
function langkah(span, jumlah, dec) {
  const kasar = span / jumlah
  const p = 10 ** Math.floor(Math.log10(kasar))
  const s = [1, 2, 2.5, 5, 10].find((x) => x * p >= kasar) * p
  return Math.max(s, 10 ** -dec)
}
function lilin(candles, x0, slot, y) {
  const badan = Math.max(3, slot * 0.6)
  return candles.map((k, i) => {
    const x = x0 + slot * (i + 0.5)
    const warna = k.c >= k.o ? W.naik : W.turun
    const atas = y(Math.max(k.o, k.c))
    return garis(x, y(k.h), x, y(k.l), warna, 2) + kotak(x - badan / 2, atas, badan, Math.max(2, y(Math.min(k.o, k.c)) - atas), warna)
  }).join('')
}
function render(lbr, tinggi, isi) {
  const sharp = require('sharp')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lbr}" height="${tinggi}" viewBox="0 0 ${lbr} ${tinggi}">${kotak(0, 0, lbr, tinggi, W.latar)}${isi}</svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}

// Satu pair (1280x720). d = { pair, tf, harga, ubah (rasio 24 jam), ubahTeks, waktu, status, candles, dec, fmt(harga), slot, levels: [{ harga, label, warna }] }
function buatChart(d) {
  const L = 1280; const H = 720; const atasY = 96; const bawahY = 673; const kanan = 1130
  const RUANG = 4 // slot kosong di kanan candle terbaru
  const { candles, levels = [] } = d
  let { lo, hi } = rentang(candles)
  // Level posisi ikut melebarkan skala hanya bila dekat, supaya candle tidak gepeng
  const toleransi = (hi - lo) * 0.6
  const batasLo = lo - toleransi; const batasHi = hi + toleransi
  for (const l of levels) if (l.harga >= batasLo && l.harga <= batasHi) { lo = Math.min(lo, l.harga); hi = Math.max(hi, l.harga) }
  const pad = (hi - lo) * 0.065
  lo -= pad; hi += pad
  const y = (v) => atasY + ((hi - v) / (hi - lo)) * (bawahY - atasY)
  const slot = kanan / (d.slot + RUANG)
  const x0 = slot * (d.slot - candles.length) // candle terbaru selalu di posisi yang sama
  const akhir = candles[candles.length - 1].c
  let s = ''

  for (let gx = slot / 2; gx < kanan; gx += slot / 2) s += garis(gx, atasY, gx, bawahY, W.gridHalus, 0.8)
  for (let gy = atasY; gy <= bawahY; gy += slot / 2) s += garis(0, gy, kanan, gy, W.gridHalus, 0.8)
  const step = langkah(hi - lo, 6, d.dec)
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    s += garis(0, y(v), kanan, y(v), W.grid, 1.2)
    // angka skala yang tertimpa label harga terakhir tidak ditulis
    if (Math.abs(y(v) - y(akhir)) >= 28) s += teks(1143, y(v) + 7, d.fmt(v), { size: 22, warna: W.sumbu })
  }
  candles.forEach((k, i) => {
    if ((candles.length - 1 - i) % 8 !== 3) return
    const x = x0 + slot * (i + 0.5)
    s += garis(x, atasY, x, bawahY, W.grid, 1.2) + tengah(x, 702, jam(k.t), { size: 20, warna: W.sumbu })
  })
  s += garis(kanan, atasY, kanan, bawahY, W.grid, 1.5)
  s += lilin(candles, x0, slot, y)

  // Harga terakhir, digambar sebelum garis posisi supaya labelnya tidak tercoret
  s += garis(0, y(akhir), kanan, y(akhir), W.label, 1.8)
  s += kotak(kanan + 2, y(akhir) - 18, L - kanan - 6, 36, W.label) + teks(1143, y(akhir) + 8, d.fmt(akhir), { size: 23, w: 600, warna: W.terang })

  // Garis posisi; label digeser supaya tidak bertumpuk
  const tag = levels.map((l) => {
    const luar = l.harga > hi ? ' (di atas)' : l.harga < lo ? ' (di bawah)' : ''
    const yy = Math.min(bawahY, Math.max(atasY, y(l.harga)))
    if (!luar) s += garis(0, yy, kanan, yy, l.warna, 2, 'stroke-dasharray="10 7"')
    return { ...l, teks: `${l.label} ${d.fmt(l.harga)}${luar}`, y: yy }
  }).sort((a, b) => a.y - b.y)
  let prev = atasY - 16
  for (const t of tag) { t.y = Math.max(t.y, prev + 32); prev = t.y }
  let batas = bawahY - 16
  for (let i = tag.length - 1; i >= 0; i--) { tag[i].y = Math.min(tag[i].y, batas); batas = tag[i].y - 32 }
  for (const t of tag) s += kotak(8, t.y - 15, lebar(t.teks, 19, 700) + 20, 30, t.warna) + teks(18, t.y + 7, t.teks, { size: 19, w: 700, warna: '#FFFFFF' })

  // Header: pair, timeframe, harga, perubahan 24 jam; kanan: waktu & status pasar
  let x = 28
  for (const [isi, size, w, warna, jeda] of [[d.pair, 42, 800, W.judul, 18], [d.tf, 30, 600, W.sumbu, 28], [d.harga, 36, 800, W.judul, 18], [d.ubahTeks, 32, 700, warnaUbah(d.ubah), 0]]) {
    s += teks(x, 58, isi, { size, w, warna })
    x += lebar(isi, size, w) + jeda
  }
  s += teks(L - 25, 45, d.waktu, { size: 20, warna: W.sumbu, rata: 'kanan' }) + teks(L - 25, 74, d.status, { size: 20, warna: W.sumbu, rata: 'kanan', maks: 460 })
  return render(L, H, s)
}

// Semua pair, grid 2 kolom. d = { judul, status, sub, panel: [{ judul, harga, ubah, ubahTeks, candles, slot, catatan }] }
function buatRingkas(d) {
  const M = 20; const G = 16; const PW = (LEBAR - 2 * M - G) / 2; const PH = 250; const atas = 110
  const baris = Math.ceil((d.panel.length + 1) / 2)
  const H = atas + baris * PH + (baris - 1) * G + M
  const posisi = (i) => [M + (i % 2) * (PW + G), atas + Math.floor(i / 2) * (PH + G)]
  let s = teks(M + 4, 58, d.judul, { size: 38, w: 800, warna: W.judul }) + teks(M + 4, 94, d.status, { size: 21, warna: W.sumbu, maks: LEBAR - 2 * M })
  d.panel.forEach((p, i) => {
    const [px, py] = posisi(i)
    s += kotak(px, py, PW, PH, '#F8F8F9', `rx="10" stroke="${W.grid}" stroke-width="1.5"`)
    s += teks(px + 18, py + 38, p.judul, { size: 26, w: 700, warna: W.judul, maks: PW * 0.55 })
    s += teks(px + PW - 18, py + 38, p.harga, { size: 26, w: 700, warna: W.judul, rata: 'kanan' })
    s += teks(px + PW - 18, py + 70, p.ubahTeks, { size: 21, w: 700, warna: warnaUbah(p.ubah), rata: 'kanan' })
    if (p.catatan) s += teks(px + 18, py + 70, p.catatan, { size: 18, warna: W.sumbu, maks: PW * 0.65 })
    const a = py + 88; const b = py + PH - 14
    for (let gy = a; gy <= b; gy += 37) s += garis(px + 12, gy, px + PW - 12, gy, W.gridHalus)
    if (!p.candles.length) { s += tengah(px + PW / 2, (a + b) / 2, 'Harga tidak tersedia', { size: 22, warna: W.sumbu }); return }
    const { lo, hi } = rentang(p.candles)
    const slot = (PW - 24) / p.slot
    s += lilin(p.candles, px + 12 + slot * (p.slot - p.candles.length), slot, (v) => a + ((hi - v) / (hi - lo)) * (b - a))
  })
  const [kx, ky] = posisi(d.panel.length)
  d.sub.forEach((t, i) => { s += tengah(kx + PW / 2, ky + 92 + i * 40, t, { size: 22, warna: W.sumbu }) })
  return render(LEBAR, H, s)
}

module.exports = { buatChart, buatRingkas }
