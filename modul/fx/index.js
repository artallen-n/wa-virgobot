// modul/fx/index.js — forex fiktif berleverage: BELI (long) atau JUAL (short), leverage x1-x500 (BTC bawaan x100), stop loss (SL), take profit (TP).
// MODE GAMEPLAY (bawaan, fx_harga = gameplay): PASAR GLOBAL berkelanjutan, tiap pair punya satu jalur harga deterministik (seed + waktu perdagangan), jadi semua pair selalu punya
// harga, semua pemain melihat harga yang sama, dan tanpa timer harga tetap bisa dihitung ulang kapan pun. Pasar TUTUP Sabtu-Minggu (WIB):
// harga tidak bergerak, tidak bisa buka/tutup posisi (cek tetap bisa). Simulasi murni, bukan harga pasar sungguhan.
// MODE ASLI (pengaturan.ini: fx_harga = asli): harga sungguhan dari modul/fx/harga.js; pasar mengikuti jam pasar nyata (forex/emas tutup akhir pekan & libur, BTC 24 jam;
// buka/tutup ditentukan kesegaran harga, bukan isWeekend). Posisinya ditandai mode: 'asli' + src (sumber), dan step0 = menit sejak 1970 (UTC).
// Mode dan sumber DIKUNCI saat posisi dibuka, jadi mengganti pengaturan tidak bisa dipakai memanfaatkan selisih harga.
// Hasil SL/TP/likuidasi mode asli disimpan di pos.closed (riwayat API terbatas, jadi tidak boleh dihitung ulang).
// gambar = pemain yang menyalakan gambar .cekfx (.cekfx gambar on; bawaan mati = teks saja): { "<pemain>": true }
// Data di fx.json: { salt, api: { hari, n }, gambar, pos: { "<pemain>": { "<pair>:<1|-1>": { dir, lev, modal, step0, m0, sl, tp, chat, who, notified, spread, mode?, src?, closed? } } } }
// mode/src hanya ada di posisi asli; closed = { reason: 'sl'|'tp'|'liq', step, m } setelah kena SL/TP/likuidasi.
// step0 = checkpoint terakhir yang SUDAH diperiksa (saat dibuka, atau saat SL/TP terakhir diubah): menit perdagangan (gameplay) atau menit UTC (asli); pengecekan SL/TP/likuidasi mulai dari menit
// sesudahnya, jadi mengubah SL/TP tidak berlaku mundur ke harga yang sudah lewat. m0 = pengali harga saat masuk; sl/tp = pengali harga pemicu (atau null).
// Posisi yang kena SL/TP/likuidasi tetap tercatat sampai dicairkan dengan .tarikfx. Ditulis HANYA saat buka/ubah/tutup posisi, checkpoint posisi asli maju, tandai notifikasi, atau pertama kali (salt).
// Uang margin keluar dari wallet dan disimpan terpisah (tidak ikut .topsultan).
const { aliasTeks } = require('../_inti/alias')
const { buatFeed, menitKini } = require('./harga')
const { buatChart, buatRingkas } = require('./kartu')
const TF = { '5m': 5, '15m': 15, '1h': 60 } // timeframe gambar .cekfx <pair>
const TF_DEFAULT = '5m'
const CANDLE_DETAIL = 48
const CANDLE_RINGKAS = 24 // x 1 jam
const MIN_FX = 10000
const FEE = 0.001 // biaya admin 0,1% saat tutup, dari NILAI posisi (bukan dari untung), dibulatkan ke bawah (spread dihitung terpisah)
const FEE_TEKS = `${String(+(FEE * 100).toFixed(2)).replace('.', ',')}%`
const LEV_DEFAULT = 5
const LEV_MAX = 500 // batas mutlak; batas aktif dari pengaturan.ini (fx_leverage_maks, fx_leverage_maks_btc). nilai posisi = margin x (1 + arah x leverage x perubahan harga)
const RUIN = 0.02 // nilai posisi <= 2% margin = likuidasi total (jarak harga = (1-RUIN)/leverage)
const CAP_MULT = 50 // nilai maksimum 50x margin
const SLTP_MIN_PCT = 0.01 // jarak SL/TP minimal 0,01% dari harga masuk
const SLTP_MAX_PCT = 95
const MAX_NOTIFY_PER_TICK = 5
const NOTIFY_EVERY_MS = 60 * 1000
const NOTIFY = true // kirim pesan ke chat tempat posisi dibuka saat SL/TP/likuidasi kena

// ----- Waktu pasar (WIB = UTC+7, tanpa DST). Menit perdagangan tidak menghitung Sabtu-Minggu. -----
const WIB_MS = 7 * 3600 * 1000
const DAY_MS = 86400000
const MIN_PER_DAY = 1440
const EPOCH_DAY = 20794 // hari ke-N sejak 1970 (WIB) untuk Senin 2026-12-07; menit perdagangan 0 = Senin 00:00 WIB
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

// ----- Model harga -----
// Jalan acak murni (tanpa tarikan ke harga dasar, supaya harga tidak bisa "dibaca"), nilai harapan 1x, plus lonjakan berita.
// vol = simpangan harian (per hari perdagangan), sekitar 3x forex asli supaya permainan terasa hidup. usd/rho = kepekaan terhadap
// faktor USD bersama (+1 = naik saat USD menguat, -1 = turun saat USD menguat), jadi EUR/USD, GBP/USD, dst. cenderung searah dan melawan USD/JPY.
const SPIKE_P = 0.0004 // peluang lonjakan per menit (sekitar 0,6x sehari)
const SIGMA_FACTOR = Math.sqrt(0.73 / MIN_PER_DAY) // 73% ragam harian dari gerak biasa, 27% dari lonjakan
const M_MIN = 0.25 // pagar kewarasan: harga dijaga antara 0,25x dan 4x harga dasar
const M_MAX = 4

// Pair fiktif (harga dasar hanya titik awal tampilan, bukan harga pasar sungguhan)
const PAIRS = {
  eurusd: { label: 'EUR/USD', base: 1.085, dec: 4, vol: 0.015, usd: -1, rho: 0.5 },
  gbpusd: { label: 'GBP/USD', base: 1.27, dec: 4, vol: 0.018, usd: -1, rho: 0.45 },
  usdjpy: { label: 'USD/JPY', base: 150, dec: 2, vol: 0.018, usd: 1, rho: 0.45 },
  audusd: { label: 'AUD/USD', base: 0.66, dec: 4, vol: 0.02, usd: -1, rho: 0.4 },
  usdidr: { label: 'USD/IDR', base: 16000, dec: 0, vol: 0.01, usd: 1, rho: 0.25 },
  xauusd: { label: 'XAU/USD (emas)', base: 2650, dec: 2, vol: 0.03, usd: -1, rho: 0.25 },
  btcusd: { label: 'BTC/USD', base: 95000, dec: 0, vol: 0.08, usd: 0, rho: 0 },
}
const ALIAS = { emas: 'xauusd', gold: 'xauusd', xau: 'xauusd', btc: 'btcusd', idr: 'usdidr', jpy: 'usdjpy', eur: 'eurusd', gbp: 'gbpusd', aud: 'audusd' }
const MAX_POS_PER_PLAYER = Object.keys(PAIRS).length * 2

function normPair(s) {
  const t = String(s || '').toLowerCase().replace(/[^a-z]/g, '')
  if (PAIRS[t]) return t
  return ALIAS[t] || ''
}
function parseDir(s) {
  const t = String(s || '').toLowerCase()
  if (['beli', 'buy', 'long', 'b'].includes(t)) return 1
  if (['jual', 'sell', 'short', 'j'].includes(t)) return -1
  return 0
}
const dirLabel = (d) => (d > 0 ? 'BELI' : 'JUAL')
// Argumen sakelar gambar: ".cekfx gambar [on|off]" (atau ".fx cek gambar ..."). null = bukan sakelar.
function toggleArgs(cmd, toks) {
  let t = toks.map((x) => x.toLowerCase())
  if (cmd === '.fx' && ['cek', 'list', 'posisi'].includes(t[0])) t = t.slice(1)
  else if (cmd !== '.cekfx') return null
  return t[0] === 'gambar' ? t.slice(1) : null
}

// ----- Jam pasar -----
const wibDay = (ms) => Math.floor((ms + WIB_MS) / DAY_MS)
const wibMinuteOfDay = (ms) => Math.floor(((ms + WIB_MS) % DAY_MS) / 60000)
const weekdayOf = (dayNum) => (((dayNum + 4) % 7) + 7) % 7 // 0 = Minggu ... 6 = Sabtu (1 Jan 1970 hari Kamis)
const isWeekend = (ms) => { const w = weekdayOf(wibDay(ms)); return w === 0 || w === 6 }
// Indeks menit perdagangan: bertambah hanya Senin-Jumat, tetap selama Sabtu-Minggu.
function tradeIndex(ms) {
  const day = wibDay(ms)
  const n = day - EPOCH_DAY
  if (n < 0) return 0
  const tradingDays = Math.floor(n / 7) * 5 + Math.min(n % 7, 5)
  return tradingDays * MIN_PER_DAY + (isWeekend(ms) ? 0 : wibMinuteOfDay(ms))
}
// Kebalikannya: indeks menit perdagangan -> waktu nyata (ms)
function tradeIndexToMs(i) {
  i = Math.max(0, Math.floor(i))
  const td = Math.floor(i / MIN_PER_DAY)
  const dayNum = EPOCH_DAY + Math.floor(td / 5) * 7 + (td % 5)
  return dayNum * DAY_MS + (i % MIN_PER_DAY) * 60000 - WIB_MS
}
function nextOpenMs(now) { // Senin 00:00 WIB berikutnya (hanya bermakna saat akhir pekan)
  const day = wibDay(now); const w = weekdayOf(day)
  return (day + (w === 6 ? 2 : w === 0 ? 1 : 0)) * DAY_MS - WIB_MS
}
function nextCloseMs(now) { // Sabtu 00:00 WIB berikutnya
  const day = wibDay(now); const w = weekdayOf(day)
  return (day + (w >= 1 && w <= 5 ? 6 - w : 0)) * DAY_MS - WIB_MS
}
function fmtWIB(ms) {
  const d = new Date(ms + WIB_MS)
  const p = (n) => String(n).padStart(2, '0')
  return `${HARI[d.getUTCDay()]} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} WIB`
}

// ----- PRNG berseed (mulberry32): hasil identik berapa kali pun dihitung ulang -----
function rngAt(seed, i) {
  let a = ((seed >>> 0) ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function normAt(seed, i) {
  const r = rngAt(seed, i)
  const u1 = Math.max(r(), 1e-12); const u2 = r()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}
function hashStr(s, salt) {
  let h = ((salt >>> 0) ^ 0x811c9dc5) >>> 0
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) }
  return h >>> 0
}

// Pasar: priceAt(pair, i) = pengali harga (1 = harga dasar) pada menit perdagangan i. Disimpan bertahap di memori (dihitung sekali per menit).
function makeMarket(salt) {
  const usdSeed = hashStr('usd', salt)
  const seeds = {}
  for (const pair of Object.keys(PAIRS)) seeds[pair] = hashStr(pair, salt)
  const cache = {}
  for (const pair of Object.keys(PAIRS)) cache[pair] = [1]
  function stepFactor(pair, i) {
    const P = PAIRS[pair]
    const z = P.usd * P.rho * normAt(usdSeed, i) + Math.sqrt(1 - P.rho * P.rho) * normAt(seeds[pair], i)
    const s = P.vol * SIGMA_FACTOR
    let f = Math.exp(s * z - 0.5 * s * s)
    const r = rngAt(seeds[pair] ^ 0x5bd1e995, i)
    if (r() < SPIKE_P) {
      const mag = P.vol * (0.3 + 0.7 * r())
      f *= r() < 0.5 ? 1 - mag : 1 + mag
    }
    return f
  }
  function priceAt(pair, i) {
    const v = cache[pair]
    i = Math.max(0, Math.floor(i))
    while (v.length <= i) {
      const k = v.length
      v.push(Math.min(M_MAX, Math.max(M_MIN, v[k - 1] * stepFactor(pair, k))))
    }
    return v[i]
  }
  return { priceAt }
}

// Harga pemicu likuidasi (pengali harga) untuk posisi dengan harga masuk m0
const liqMult = (dir, lev, m0) => m0 * (1 - dir * (1 - RUIN) / lev)
const ratioAt = (dir, lev, m0, m) => Math.min(CAP_MULT, Math.max(0, 1 + dir * lev * (m / m0 - 1)))

// Hitung satu posisi dari menit setelah dibuka sampai menit perdagangan `ti`. Urutan cek tiap menit: SL, TP, likuidasi.
// SL tereksekusi di harga menit itu (bisa lebih buruk dari level SL kalau harga melompat), TP di level TP, likuidasi = nilai 0.
function evalPos(market, pair, pos, ti) {
  const { dir, lev, m0 } = pos
  let closed = null
  for (let i = pos.step0 + 1; i <= ti; i++) {
    closed = checkTick(pos, market.priceAt(pair, i), i)
    if (closed) break
  }
  const mNow = closed ? closed.m : market.priceAt(pair, ti)
  return viewOf(pos, ti, mNow, closed)
}
function checkTick(pos, m, i) {
  const { dir, lev, m0 } = pos
  if (pos.sl != null && (dir > 0 ? m <= pos.sl : m >= pos.sl)) return { reason: ratioAt(dir, lev, m0, m) <= RUIN ? 'liq' : 'sl', step: i, m }
  if (pos.tp != null && (dir > 0 ? m >= pos.tp : m <= pos.tp)) return { reason: 'tp', step: i, m: pos.tp }
  if (1 + dir * lev * (m / m0 - 1) <= RUIN) return { reason: 'liq', step: i, m }
  return null
}
function viewOf(pos, ti, m, closed) {
  const ratio = closed && closed.reason === 'liq' ? 0 : ratioAt(pos.dir, pos.lev, pos.m0, m)
  return { ti, m, m0: pos.m0, closed, ratio, value: Math.max(0, Math.floor(pos.modal * ratio + 1e-6)) } // +1e-6: buang galat floating-point (mis. 105999,9999 -> 106000)
}
// Mode asli: periksa lilin baru sejak checkpoint, simpan hasilnya di posisi. entry = cache dari harga.js (boleh null).
// Lilin terakhir masih berjalan, jadi tidak dijadikan checkpoint. view.known = false bila tidak ada harga sama sekali.
function syncReal(pos, entry, base) {
  let changed = false
  const last = entry && entry.rows[entry.rows.length - 1]
  if (!pos.closed && last && entry.since <= pos.step0) {
    for (const [i, price] of entry.rows) {
      if (i <= pos.step0) continue
      const hit = checkTick(pos, price / base, i)
      if (hit) { pos.closed = hit; changed = true; break }
      if (i < last[0]) { pos.step0 = i; changed = true }
    }
  }
  const closed = pos.closed || null
  const m = closed ? closed.m : last ? last[1] / base : pos.m0
  return { ...viewOf(pos, last ? last[0] : pos.step0, m, closed), known: !!(closed || last), changed }
}

const crypto32 = () => require('crypto').randomInt(0, 2 ** 32)
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x)

// Cari level pemicu (pengali harga) dari spesifikasi pemain: { pct } (persen dari harga masuk) atau { price } (harga mutlak).
// Hasil: { level } atau { error: 'side' | 'min' | 'far' | 'range' }.
function resolveLevel(spec, kind, dir, lev, m0, base) {
  let level; let dist
  if (spec.pct != null) {
    dist = spec.pct / 100
    if (!(spec.pct >= SLTP_MIN_PCT && spec.pct <= SLTP_MAX_PCT)) return { error: 'range' }
    level = kind === 'sl' ? m0 * (1 - dir * dist) : m0 * (1 + dir * dist)
  } else {
    level = spec.price / base
    if (!(level > 0)) return { error: 'range' }
    const below = level < m0
    if (kind === 'sl' ? (dir > 0 ? !below : below) : (dir > 0 ? below : !below)) return { error: 'side' }
    dist = Math.abs(level / m0 - 1)
  }
  if (dist < SLTP_MIN_PCT / 100) return { error: 'min' }
  if (kind === 'sl' && dist >= (1 - RUIN) / lev) return { error: 'far' } // SL harus lebih dekat dari titik likuidasi
  return { level }
}

// Buka posisi. Tidak menyentuh wallet. { error } tanpa mengubah data, atau { pos, pk }.
function openPos(d, market, key, pair, dir, amount, opt, now) {
  amount = Math.floor(Number(amount))
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'amount' }
  const lev = opt.lev
  const pk = `${pair}:${dir}`
  const bag = d.pos[key]
  if (bag && bag[pk]) return { error: 'ada' }
  if (bag && Object.keys(bag).length >= MAX_POS_PER_PLAYER) return { error: 'posmax' }
  const step0 = opt.quote ? opt.quote.i : tradeIndex(now)
  const m0 = opt.quote ? opt.quote.m : market.priceAt(pair, step0)
  let sl = null; let tp = null
  if (opt.sl) { const r = resolveLevel(opt.sl, 'sl', dir, lev, m0, PAIRS[pair].base); if (r.error) return { error: `sl-${r.error}` }; sl = r.level }
  if (opt.tp) { const r = resolveLevel(opt.tp, 'tp', dir, lev, m0, PAIRS[pair].base); if (r.error) return { error: `tp-${r.error}` }; tp = r.level }
  const pos = { dir, lev, modal: amount, step0, m0, sl, tp, chat: opt.chat || '', who: opt.who || '', notified: false, spread: opt.spread || 0 }
  if (opt.quote) { pos.mode = 'asli'; pos.src = opt.quote.src }
  if (!d.pos[key]) d.pos[key] = {}
  d.pos[key][pk] = pos
  return { pos, pk }
}
// Tutup posisi. Tidak menyentuh wallet.
function closePos(d, market, key, pk, ti, view) {
  const bag = d.pos[key]
  const pos = bag && bag[pk]
  if (!pos) return { error: 'none' }
  const pair = pk.split(':')[0]
  const v = view || evalPos(market, pair, pos, ti)
  const fee = Math.floor(v.value * FEE)
  // spread dihitung dari UKURAN posisi (margin x leverage) seperti broker asli; tidak pernah melebihi nilai yang tersisa
  const spread = Math.min(v.value - fee, Math.floor(pos.modal * pos.lev * (pos.spread || 0)))
  delete bag[pk]
  if (!Object.keys(bag).length) delete d.pos[key]
  return { pk, pair, dir: pos.dir, lev: pos.lev, modal: pos.modal, value: v.value, fee, spread, net: v.value - fee - spread, closed: v.closed, mode: pos.mode }
}
// Level baru SL/TP untuk posisi yang SUDAH berjalan. spec: { pct } (persen dari harga MASUK), { price } (harga mutlak) atau { entry } (tepat di harga masuk).
// Aturan realistis: level harus di sisi yang benar dari harga SEKARANG (SL di sisi rugi, TP di sisi untung) dan berjarak minimal SLTP_MIN_PCT dari harga sekarang;
// SL juga harus lebih dekat dari titik likuidasi. Hasil: { level } atau { error: 'range' | 'side' | 'min' | 'far' }.
function resolveEditLevel(spec, kind, pos, mNow, base) {
  const { dir, lev, m0 } = pos
  let level
  if (spec.entry) level = m0
  else if (spec.pct != null) {
    if (!(spec.pct >= SLTP_MIN_PCT && spec.pct <= SLTP_MAX_PCT)) return { error: 'range' }
    const dist = spec.pct / 100
    level = kind === 'sl' ? m0 * (1 - dir * dist) : m0 * (1 + dir * dist)
  } else {
    level = spec.price / base
    if (!(level > 0)) return { error: 'range' }
  }
  const wrongSide = kind === 'sl' ? (dir > 0 ? level >= mNow : level <= mNow) : (dir > 0 ? level <= mNow : level >= mNow)
  if (wrongSide) return { error: 'side' }
  if (Math.abs(level / mNow - 1) < SLTP_MIN_PCT / 100) return { error: 'min' }
  if (kind === 'sl') { const liq = liqMult(dir, lev, m0); if (dir > 0 ? level <= liq : level >= liq) return { error: 'far' } }
  return { level }
}
// Ubah SL/TP posisi berjalan. opt.sl / opt.tp: undefined = tidak disentuh, 'off' = hapus, atau spec. Tidak menyentuh wallet.
// Posisi yang sudah kena SL/TP/likuidasi tidak bisa diubah (tinggal dicairkan). Semua level divalidasi dulu; salah satu gagal = tidak ada yang berubah.
function editPos(d, market, key, pk, opt, ti, view) {
  const pos = d.pos[key] && d.pos[key][pk]
  if (!pos) return { error: 'none' }
  const pair = pk.split(':')[0]
  const v = view || evalPos(market, pair, pos, ti)
  if (v.closed) return { error: 'closed', closed: v.closed }
  let sl = pos.sl; let tp = pos.tp
  for (const kind of ['sl', 'tp']) {
    if (opt[kind] === undefined) continue
    let level = null
    if (opt[kind] !== 'off') {
      const r = resolveEditLevel(opt[kind], kind, pos, v.m, PAIRS[pair].base)
      if (r.error) return { error: `${kind}-${r.error}`, mNow: v.m }
      level = r.level
    }
    if (kind === 'sl') sl = level; else tp = level
  }
  pos.sl = sl; pos.tp = tp; pos.step0 = view ? view.ti : ti // pengecekan lanjut dari menit ini; harga yang sudah lewat tidak dihitung ulang dengan level baru
  return { pos, pk, pair, mNow: v.m }
}
// Buang semua posisi satu pemain (dipakai .deluser)
function purge(d, key) {
  const had = !!d.pos[key] || !!d.gambar?.[key]
  delete d.pos[key]
  delete d.gambar?.[key]
  return had
}

// Opsi tambahan .fx: x5 / 5x (leverage), sl <nilai> / sl2% (stop loss), tp <nilai> / tp5% (take profit).
// Nilai berakhiran % = persen pergerakan harga dari harga masuk; tanpa % = harga mutlak (pakai titik/koma desimal, tanpa pemisah ribuan).
function parseSpec(s) {
  const t = String(s || '').trim().toLowerCase()
  if (!t) return null
  const pm = t.match(/^(\d+(?:[.,]\d+)?)%$/)
  if (pm) return { pct: Number(pm[1].replace(',', '.')) }
  const nm = t.match(/^(\d+(?:[.,]\d+)?)$/)
  if (nm) { const v = Number(nm[1].replace(',', '.')); return v > 0 ? { price: v } : null }
  return null
}
function parseOpts(toks, maks = LEV_MAX) {
  const out = { lev: LEV_DEFAULT, sl: null, tp: null }
  for (let j = 0; j < toks.length; j++) {
    const t = toks[j].toLowerCase()
    let m
    if ((m = t.match(/^x(\d{1,3})$/) || t.match(/^(\d{1,3})x$/) || t.match(/^1:(\d{1,3})$/))) {
      const lev = Number(m[1])
      if (!(lev >= 1 && lev <= maks)) return { error: `Leverage pair ini harus 1 sampai ${maks} (contoh: x100 atau 1:100).` }
      out.lev = lev
    } else if ((m = t.match(/^(sl|tp)(.*)$/))) {
      const raw = m[2] !== '' ? m[2] : (toks[++j] || '')
      const spec = parseSpec(raw)
      if (!spec) return { error: `Nilai ${m[1].toUpperCase()} tidak valid. Contoh: ${m[1]} 2% (persen dari harga masuk) atau ${m[1]} 1.0800 (harga).` }
      out[m[1]] = spec
    } else return { error: `Opsi "${toks[j]}" tidak dikenal.` }
  }
  return out
}

// Opsi .fx ubah: sl <nilai|masuk|off> dan/atau tp <nilai|masuk|off>. 'off' (atau hapus/0) menghapus level itu; 'masuk' = tepat di harga masuk.
function parseEditOpts(toks) {
  const out = { sl: undefined, tp: undefined }
  for (let j = 0; j < toks.length; j++) {
    const m = toks[j].toLowerCase().match(/^(sl|tp)(.*)$/)
    if (!m) return { error: `Opsi "${toks[j]}" tidak dikenal. Yang bisa diubah: sl dan tp.` }
    const raw = (m[2] !== '' ? m[2] : (toks[++j] || '')).toLowerCase()
    if (['off', 'hapus', 'none', '0'].includes(raw)) out[m[1]] = 'off'
    else if (['masuk', 'entry', 'be'].includes(raw)) out[m[1]] = { entry: true }
    else {
      const spec = parseSpec(raw)
      if (!spec) return { error: `Nilai ${m[1].toUpperCase()} tidak valid. Contoh: ${m[1]} 2% (persen dari harga masuk), ${m[1]} 1.0800 (harga), ${m[1]} masuk, atau ${m[1]} off (hapus).` }
      out[m[1]] = spec
    }
  }
  if (out.sl === undefined && out.tp === undefined) return { error: 'Sebutkan sl dan/atau tp yang mau diubah.' }
  return out
}

module.exports = (api) => {
  const store = api.makeJsonStore('./fx.json', 'fx.json')
  let data = null
  let market = null
  let lastTi = -1
  let scanNeeded = true
  const cfg = api.core?.PENGATURAN?.v || {}
  const REAL = cfg.fx_harga === 'asli' // mode untuk posisi BARU
  const API_KEY = cfg.fx_api_key || ''
  const SRC = cfg.fx_api === 'twelvedata' && API_KEY ? 'twelvedata' : 'yahoo'
  const CACHE_MS = (cfg.fx_api_cache_detik || 60) * 1000
  const CHECK_MS = (cfg.fx_api_cek_menit || 5) * 60000
  const MAX_DAY = cfg.fx_api_maks_harian || 700
  const STALE_MIN = cfg.fx_api_basi_menit || 15
  const levCap = Math.min(LEV_MAX, cfg.fx_leverage_maks || LEV_MAX)
  const levCapBtc = Math.min(levCap, cfg.fx_leverage_maks_btc || 100)
  const maxLev = (pair) => (pair === 'btcusd' ? levCapBtc : levCap)
  const SPREAD = (cfg.fx_spread_persen ?? 0.01) / 100
  const feed = buatFeed({ key: API_KEY, maksHarian: MAX_DAY, log: (t) => api.log(t), hitung: () => load().api, simpan: () => persist() })
  if (REAL && cfg.fx_api === 'twelvedata' && !API_KEY) api.log('⚠️ fx: FX_API = twelvedata tapi FX_API_KEY kosong, memakai yahoo')
  const load = () => {
    if (data) return data
    const raw = store.read()
    const salt = Math.floor(Number(raw.salt))
    data = { salt: Number.isFinite(salt) && salt > 0 ? salt >>> 0 : 0, api: isObj(raw.api) ? raw.api : { hari: '', n: 0 }, pos: isObj(raw.pos) ? raw.pos : {}, gambar: isObj(raw.gambar) ? raw.gambar : {} }
    let fresh = false
    if (!data.salt) { data.salt = crypto32() || 1; fresh = true }
    market = makeMarket(data.salt)
    const nPos = Object.values(data.pos).reduce((n, b) => n + Object.keys(b).length, 0)
    api.log(`💱 fx.json dimuat: ${nPos} posisi`)
    if (fresh) store.save(data) // salt baru: simpan supaya pasar sama di restart berikutnya
    return data
  }
  const persist = () => store.save(data)
  if (api.onUserDelete) api.onUserDelete((key) => { if (purge(load(), key)) { persist(); return 'fx.json' } return null })
  // .resetall: kosongkan posisi semua pemain (salt & hitungan API penyedia tetap)
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d.pos).length
    if (!n && !Object.keys(d.gambar).length) return { label: 'fx.json', count: 0 }
    d.pos = {}
    d.gambar = {}
    persist()
    return { label: 'fx.json', count: n }
  })

  const price = (pair, m) => (PAIRS[pair].base * m).toFixed(PAIRS[pair].dec).replace('.', ',')
  const isReal = (pos) => pos.mode === 'asli'
  // Harga asli yang masih segar untuk transaksi. null = pasar tutup / sumber bermasalah.
  const quoteOf = (src, pair) => {
    const e = feed.get(src, pair)
    const last = e && e.rows[e.rows.length - 1]
    if (!last || menitKini() - last[0] > STALE_MIN || Date.now() - e.at > Math.max(CACHE_MS, 60000) + 30000) return null
    return { src, i: last[0], m: last[1] / PAIRS[pair].base }
  }
  const viewPos = (pair, pos, ti) => {
    if (!isReal(pos)) return { ...evalPos(market, pair, pos, ti), known: true }
    const v = syncReal(pos, feed.get(pos.src, pair), PAIRS[pair].base)
    if (v.changed) persist()
    return v
  }
  const tsOf = (pos, i) => (isReal(pos) ? i * 60000 : tradeIndexToMs(i))
  // Posisi asli hanya boleh ditransaksikan bila riwayat sejak checkpoint ikut terambil, supaya SL/TP/likuidasi tidak terlewati
  const liveQuote = (pair, pos) => (feed.get(pos.src, pair)?.since <= pos.step0 ? quoteOf(pos.src, pair) : null)
  const tradable = (pair, pos) => (isReal(pos) ? !!(pos.closed || liveQuote(pair, pos)) : !isWeekend(Date.now()))
  const realClosedText = (pair) => `🔒 Harga asli *${PAIRS[pair].label}* sedang tidak tersedia: pasarnya tutup (akhir pekan/libur/jeda) atau sumber harga bermasalah. Coba lagi nanti.`
  const pct = (v, base) => {
    if (!base) return '0,0%'
    const p = ((v - base) / base) * 100
    return `${p >= 0 ? '+' : '-'}${Math.abs(p).toFixed(1).replace('.', ',')}%`
  }
  const pct2 = (r) => {
    const p = r * 100
    if (Math.abs(p) < 0.005) return '0,00%'
    return `${p >= 0 ? '+' : '-'}${Math.abs(p).toFixed(2).replace('.', ',')}%`
  }
  const REASON_TEXT = {
    sl: (v, pair, pos) => `🛑 Stop loss kena ${fmtWIB(tsOf(pos, v.closed.step))} di ${price(pair, v.closed.m)}`,
    tp: (v, pair, pos) => `🎯 Take profit tercapai ${fmtWIB(tsOf(pos, v.closed.step))} di ${price(pair, v.closed.m)}`,
    liq: (v, pair, pos) => `💥 Dilikuidasi ${fmtWIB(tsOf(pos, v.closed.step))}`,
  }
  const lineOf = (pk, pos, ti) => {
    const pair = pk.split(':')[0]
    const v = viewPos(pair, pos, ti)
    let l2 = `   masuk ${price(pair, pos.m0)} → ${v.closed ? 'keluar' : 'kini'} ${v.known ? price(pair, v.m) : '(harga tidak tersedia)'}`
    if (!v.closed) l2 += ` · 💥 liq ${price(pair, liqMult(pos.dir, pos.lev, pos.m0))}`
    if (pos.sl != null) l2 += ` · 🛑 SL ${price(pair, pos.sl)}`
    if (pos.tp != null) l2 += ` · 🎯 TP ${price(pair, pos.tp)}`
    return `• *${PAIRS[pair].label}* ${dirLabel(pos.dir)} x${pos.lev} — margin ${api.rp(pos.modal)}, nilai *${v.known ? api.rp(v.value) : '?'}*${v.known ? ` (${pct(v.value, pos.modal)})` : ''}${isReal(pos) ? ' · 🌍 asli' : REAL ? ' · 🎮 fiktif' : ''}\n${l2}` +
      (v.closed ? `\n   ${REASON_TEXT[v.closed.reason](v, pair, pos)} — cairkan dengan *.tarikfx ${pair} ${pos.dir > 0 ? 'beli' : 'jual'}*` : '')
  }
  const DEAD_SLTP = '💀 Kamu sudah meninggal dunia. Arwah tidak bisa mengubah stop loss atau take profit.'
  const pairList = () => Object.entries(PAIRS).map(([k, v]) => `${k} (${v.label})`).join(', ')
  const marketHead = (now) => (isWeekend(now) ? `🔴 Pasar tutup (Sabtu-Minggu), buka lagi ${fmtWIB(nextOpenMs(now))}` : `🟢 Pasar buka, tutup ${fmtWIB(nextCloseMs(now))}`)
  const changeOf = (pair, ti, back) => market.priceAt(pair, ti) / market.priceAt(pair, Math.max(0, ti - back)) - 1
  const arrow = (r) => (r > 0.00005 ? '▲' : r < -0.00005 ? '▼' : '▬')
  function realMarketText(only) {
    const rows = (only ? [only] : Object.keys(PAIRS)).map((pair) => {
      const e = feed.get(SRC, pair)
      const last = e && e.rows[e.rows.length - 1]
      if (!last) return `▬ *${PAIRS[pair].label}* (tidak tersedia)`
      const change = (back) => {
        let old = e.rows[0]
        for (const r of e.rows) { if (r[0] > last[0] - back) break; old = r }
        return last[1] / old[1] - 1
      }
      const r24 = change(MIN_PER_DAY)
      const tutup = menitKini() - last[0] > STALE_MIN ? ` 🔴 tutup, data ${fmtWIB(last[0] * 60000)}` : ''
      const head = `${arrow(r24)} *${PAIRS[pair].label}* ${price(pair, last[1] / PAIRS[pair].base)}`
      return only ? `${head}${tutup}\n   1 jam ${pct2(change(60))} · 24 jam ${pct2(r24)}` : `${head} (${pct2(r24)})${tutup}`
    })
    return `📊 *PASAR (HARGA ASLI)*\n${api.THIN}\n${rows.join('\n')}\n${api.THIN}\n_Sumber: ${SRC === 'yahoo' ? 'Yahoo Finance' : 'Twelve Data'}. Uangnya tetap virtual._`
  }
  function marketText(now, only) {
    if (REAL) return realMarketText(only)
    const ti = tradeIndex(now)
    const keys = only ? [only] : Object.keys(PAIRS)
    const rows = keys.map((pair) => {
      const r24 = changeOf(pair, ti, MIN_PER_DAY)
      if (only) return `${arrow(r24)} *${PAIRS[pair].label}* ${price(pair, market.priceAt(pair, ti))}\n   1 jam ${pct2(changeOf(pair, ti, 60))} · 24 jam ${pct2(r24)}`
      return `${arrow(r24)} *${PAIRS[pair].label}* ${price(pair, market.priceAt(pair, ti))} (${pct2(r24)})`
    })
    return `📊 *PASAR FOREX (fiktif)*\n${api.THIN}\n${marketHead(now)}\n${rows.join('\n')}\n${api.THIN}\n_Perubahan = 24 jam perdagangan terakhir (Sabtu-Minggu tidak dihitung)._`
  }
  // ----- Gambar .cekfx -----
  // Gameplay: lilin dirakit dari harga per menit perdagangan. Asli: digabung dari lilin sumber.
  function candlesOf(pair, tf, jumlah, now) {
    const base = PAIRS[pair].base
    const out = []
    if (REAL) {
      let bucket = null
      for (const [i, c, o = c, h = c, l = c] of feed.get(SRC, pair)?.rows || []) {
        const b = Math.floor(i / tf)
        if (b !== bucket) { bucket = b; out.push({ t: b * tf * 60000, o, h, l, c }); continue }
        const k = out[out.length - 1]
        k.h = Math.max(k.h, h); k.l = Math.min(k.l, l); k.c = c
      }
      return out.slice(-jumlah)
    }
    const ti = tradeIndex(now)
    // Akhir pekan: ti berhenti tepat di batas hari, jadi titik terakhir digabung ke lilin Jumat
    const akhir = Math.floor((isWeekend(now) ? Math.max(0, ti - 1) : ti) / tf)
    for (let b = Math.max(0, akhir - jumlah + 1); b <= akhir; b++) {
      const awal = b * tf
      const ujung = b === akhir ? ti : awal + tf - 1
      const o = market.priceAt(pair, awal - 1) * base
      const k = { t: tradeIndexToMs(awal), o, h: o, l: o, c: o }
      for (let i = awal; i <= ujung; i++) {
        k.c = market.priceAt(pair, i) * base
        k.h = Math.max(k.h, k.c); k.l = Math.min(k.l, k.c)
      }
      out.push(k)
    }
    return out
  }
  // Harga terakhir + perubahan 1 jam & 24 jam (angka sama dengan teks pasar)
  function ringkasan(pair, now) {
    if (!REAL) {
      const ti = tradeIndex(now)
      return { m: market.priceAt(pair, ti), r1: changeOf(pair, ti, 60), r24: changeOf(pair, ti, MIN_PER_DAY), tutup: '' }
    }
    const e = feed.get(SRC, pair)
    const last = e && e.rows[e.rows.length - 1]
    if (!last) return null
    const change = (back) => {
      let old = e.rows[0]
      for (const r of e.rows) { if (r[0] > last[0] - back) break; old = r }
      return last[1] / old[1] - 1
    }
    const tutup = menitKini() - last[0] > STALE_MIN ? `Tutup, data ${fmtWIB(last[0] * 60000)}` : ''
    return { m: last[1] / PAIRS[pair].base, r1: change(60), r24: change(MIN_PER_DAY), tutup }
  }
  const sumberTeks = () => (REAL ? `Harga asli dari ${SRC === 'yahoo' ? 'Yahoo Finance' : 'Twelve Data'}` : 'Forex fiktif')
  const statusPasar = (now) => (REAL ? sumberTeks() : isWeekend(now) ? `Pasar tutup, buka lagi ${fmtWIB(nextOpenMs(now))}` : `Pasar buka, tutup ${fmtWIB(nextCloseMs(now))}`)
  // Garis posisi terbuka. Hanya posisi dengan sumber harga yang sama dengan chart (basis harga lain = garis menyesatkan).
  function levelsOf(pair, bag) {
    const list = Object.entries(bag || {}).filter(([pk, p]) => pk.startsWith(`${pair}:`) && !p.closed && (REAL ? isReal(p) && p.src === SRC : !isReal(p))).map(([, p]) => p)
    const out = []
    for (const p of list) {
      const arah = dirLabel(p.dir).toLowerCase()
      const add = (label, m, warna) => out.push({ label: `${label} ${arah}`, harga: m * PAIRS[pair].base, warna })
      add('Masuk', p.m0, '#4C4A52')
      if (p.sl != null) add('SL', p.sl, '#C67700')
      if (p.tp != null) add('TP', p.tp, '#1A8A4B')
      add('Likuidasi', liqMult(p.dir, p.lev, p.m0), '#8E3BAE')
    }
    // Harga masuk beli dan jual yang sama persis (di angka yang tampil) cukup satu label
    const masuk = list.map((p) => price(pair, p.m0))
    if (list.length > 1 && masuk.every((m) => m === masuk[0])) {
      return [{ label: 'Masuk beli & jual', harga: list[0].m0 * PAIRS[pair].base, warna: '#4C4A52' }, ...out.filter((l) => !l.label.startsWith('Masuk '))]
    }
    return out
  }
  // null = tidak ada data harga sama sekali (pemanggil kirim teks)
  function gambarPasar(pair, tfKey, bag, now) {
    const angka = (v) => v.toFixed(PAIRS[pair].dec).replace('.', ',')
    if (pair) {
      const info = ringkasan(pair, now)
      const candles = info && candlesOf(pair, TF[tfKey], CANDLE_DETAIL, now)
      if (!candles?.length) return null
      return buatChart({
        pair: PAIRS[pair].label, tf: tfKey, harga: price(pair, info.m), ubah: info.r24, ubahTeks: pct2(info.r24),
        waktu: fmtWIB(now), status: info.tutup || (REAL ? sumberTeks() : isWeekend(now) ? 'Pasar fiktif · tutup' : 'Pasar fiktif'),
        candles, slot: CANDLE_DETAIL, dec: PAIRS[pair].dec, fmt: angka, levels: levelsOf(pair, bag),
      })
    }
    const panel = Object.keys(PAIRS).map((k) => {
      const info = ringkasan(k, now)
      return {
        judul: PAIRS[k].label, harga: info ? price(k, info.m) : '-', ubah: info ? info.r24 : 0, ubahTeks: info ? `24 jam ${pct2(info.r24)}` : '',
        candles: info ? candlesOf(k, 60, CANDLE_RINGKAS, now) : [], slot: CANDLE_RINGKAS, catatan: info?.tutup || '',
      }
    })
    if (panel.every((p) => !p.candles.length)) return null
    return buatRingkas({
      judul: 'PASAR FOREX', status: statusPasar(now), panel,
      sub: [`${CANDLE_RINGKAS} candle · 1 candle = 1 jam`, 'Merah naik · Biru turun', 'Detail: .cekfx eurusd 15m', sumberTeks()],
    })
  }
  const closedText = (now) => `🔒 *PASAR FOREX TUTUP*\n${api.THIN}\nForex tidak bisa dimainkan Sabtu-Minggu (WIB). Buka lagi ${fmtWIB(nextOpenMs(now))}.\n*.cekfx* tetap bisa dipakai untuk melihat posisi dan harga terakhir.`
  const usage = (pr) => `💱 *FOREX (${REAL ? 'HARGA ASLI' : 'FIKTIF'})*\n${api.THIN}\nGunakan: *.fx <beli|jual> <pair> <jumlah|all> [x<leverage>] [sl <nilai>] [tp <nilai>]*\nContoh: .fx beli eurusd 50k\n.fx jual usdjpy 100k x10 sl 2% tp 5%\n• *beli* untung kalau harga naik, *jual* untung kalau harga turun\n• Leverage x1-x${levCap} (BTC maks x${levCapBtc}), bisa ditulis x500 atau 1:500, default x${LEV_DEFAULT}; spread ${String(SPREAD * 100).replace('.', ',')}% dari ukuran posisi: harga bergerak 1% = margin berubah x%. Kalau harga melawan posisimu sekitar ${((1 - RUIN) * 100).toFixed(0)}% / leverage, margin habis (dilikuidasi)\n• *sl* (stop loss) dan *tp* (take profit) opsional. Nilai berakhiran % = persen dari harga masuk (contoh sl 2%), tanpa % = harga (contoh sl 1.0800). SL harus lebih dekat dari titik likuidasi\n• Pair: ${pairList()}\n• Satu posisi per pair per arah. Harga pair sama untuk semua pemain\n• *.fx ubah <pair> [beli|jual] [sl <nilai|masuk|off>] [tp <nilai|masuk|off>]* mengubah SL/TP posisi yang sudah berjalan (contoh: .fx ubah eurusd sl masuk)
• *.cekfx [pair]* posisi + harga (teks), *.cekfx gambar on|off* pakai chart candlestick atau tidak, *.tarikfx <pair|all>* tutup posisi (biaya admin ${FEE_TEKS})\n• ${REAL ? 'Harga mengikuti pasar dunia nyata: forex/emas tutup di akhir pekan dan libur, BTC 24 jam' : 'Pasar tutup Sabtu-Minggu (WIB): tidak bisa buka/tutup posisi'}` + api.pinjolTail(pr)

  // Notifikasi: posisi yang kena SL/TP/likuidasi dikabari ke chat tempat posisi dibuka (satu kali per posisi).
  const NOTIF_TITLE = { sl: '🛑 *STOP LOSS KENA*', tp: '🎯 *TAKE PROFIT TERCAPAI*', liq: '💥 *POSISI DILIKUIDASI*' }
  function scan(force) {
    try {
      if (!NOTIFY || (api.isShuttingDown && api.isShuttingDown())) return
      const sock = api.getSock && api.getSock()
      if (!sock) return
      const d = load()
      const ti = tradeIndex(Date.now())
      if (!force && !scanNeeded && ti === lastTi) return
      let sent = 0; let changed = false; let more = false
      outer: for (const bag of Object.values(d.pos)) {
        for (const [pk, pos] of Object.entries(bag)) {
          if (pos.notified) continue
          const pair = pk.split(':')[0]
          const v = viewPos(pair, pos, ti)
          if (!v.closed) continue
          if (sent >= MAX_NOTIFY_PER_TICK) { more = true; break outer }
          pos.notified = true; changed = true; sent++
          if (!pos.chat) continue
          const text = `${NOTIF_TITLE[v.closed.reason]}\n${api.THIN}\n${pos.who ? `@${api.num(pos.who)} ` : ''}${PAIRS[pair].label} ${dirLabel(pos.dir)} x${pos.lev}\nMasuk ${price(pair, pos.m0)}${v.closed.reason === 'liq' ? '' : ` → keluar ${price(pair, v.closed.m)}`} (${fmtWIB(tsOf(pos, v.closed.step))})\nNilai posisi: ${api.rp(v.value)} dari margin ${api.rp(pos.modal)}\nCairkan dengan *.tarikfx ${pair} ${pos.dir > 0 ? 'beli' : 'jual'}*.`
          Promise.resolve(sock.sendMessage(pos.chat, pos.who ? { text, mentions: [pos.who] } : { text })).catch(() => {})
        }
      }
      lastTi = ti
      scanNeeded = more
      if (changed) persist()
    } catch (e) { api.log(`⚠️ fx notifikasi: ${String(e.message).split('\n')[0]}`) }
  }
  // Posisi asli yang masih terbuka, dikelompokkan per sumber+pair dengan checkpoint tertua (satu request untuk semua pemain)
  function openReal() {
    const need = new Map()
    for (const bag of Object.values(load().pos)) {
      for (const [pk, pos] of Object.entries(bag)) {
        if (!isReal(pos) || pos.closed || pos.notified) continue
        const pair = pk.split(':')[0]
        const k = `${pos.src}:${pair}`
        const old = need.get(k)
        need.set(k, { src: pos.src, pair, since: old ? Math.min(old.since, pos.step0) : pos.step0 })
      }
    }
    return [...need.values()]
  }
  let busy = false
  function tick() {
    const need = openReal()
    if (!need.length) return scan(Object.values(load().pos).some((bag) => Object.values(bag).some((p) => p.closed && !p.notified)))
    if (busy || (api.isShuttingDown && api.isShuttingDown())) return
    busy = true
    // Jeda cek melebar sendiri bila banyak pair, supaya pengecekan otomatis paling banyak memakai separuh jatah harian
    const every = Math.max(CHECK_MS, Math.ceil((need.length * DAY_MS) / (MAX_DAY * 0.5)))
    return Promise.all(need.map((n) => feed.ensure(n.src, n.pair, n.since, every - 5000)))
      .then(() => scan(true))
      .catch((e) => api.log(`⚠️ fx cek harga: ${String(e.message).split('\n')[0]}`))
      .finally(() => { busy = false })
  }
  // Ambil harga yang dibutuhkan satu perintah, SEBELUM bagian sinkron. Pair asing/argumen salah diabaikan di sini.
  async function prepare(c, key) {
    const toks = c.arg.toLowerCase().split(/\s+/).filter(Boolean)
    const need = new Map()
    const add = (src, pair, since, age) => {
      const k = `${src}:${pair}`
      const old = need.get(k)
      need.set(k, { src, pair, since: Math.min(since, old ? old.since : since), age: Math.min(age, old ? old.age : age) })
    }
    if (toggleArgs(c.cmd, toks)) return false
    const named = toks.map(normPair).find(Boolean)
    for (const [pk, pos] of Object.entries(load().pos[key] || {})) {
      const pair = pk.split(':')[0]
      if (isReal(pos) && !pos.closed && (!named || named === pair)) add(pos.src, pair, pos.step0, CACHE_MS)
    }
    if (REAL) {
      const listing = c.cmd === '.cekfx' || ['cek', 'list', 'posisi', 'pasar', 'market', 'harga'].includes(toks[0])
      if (listing) {
        // daftar semua pair boleh memakai cache lebih lama supaya hemat
        for (const pair of named ? [named] : Object.keys(PAIRS)) add(SRC, pair, menitKini(), named ? CACHE_MS : Math.max(CACHE_MS, 5 * 60000))
      } else if (c.cmd === '.fx' && parseDir(toks[0]) && named) add(SRC, named, menitKini(), CACHE_MS)
    }
    await Promise.all([...need.values()].map((n) => feed.ensure(n.src, n.pair, n.since, n.age)))
    return need.size > 0
  }
  const timer = NOTIFY ? setInterval(tick, NOTIFY_EVERY_MS) : null
  if (timer && timer.unref) timer.unref()

  async function run(c) {
    let me = await api.playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    // Menunggu jaringan dulu, lalu baca ulang pemain: saldo/akun bisa berubah selama menunggu. Sesudah ini tidak ada await lagi di jalur uang.
    if (await prepare(c, me.key)) {
      me = await api.playerSelf(c)
      if (!me.key) return c.reply(api.NEED_DAFTAR)
    }
    const dead = !!api.judolGet(me.key)?.sudahmati
    const pr = api.pinjolSettle(me.key)
    const d = load()
    const tail = api.pinjolTail(pr)
    const bag = d.pos[me.key]
    const now = Date.now()
    const ti = tradeIndex(now)
    let toks = c.arg.split(/\s+/).filter(Boolean)
    const sakelar = toggleArgs(c.cmd, toks)
    if (sakelar) {
      const v = sakelar.length === 1 ? sakelar[0] : ''
      if (v !== 'on' && v !== 'off') return c.reply(`🖼️ Gambar *.cekfx* kamu: *${d.gambar[me.key] ? 'aktif' : 'nonaktif'}*\nGunakan: *.cekfx gambar on* atau *.cekfx gambar off*` + tail)
      if (v === 'on') d.gambar[me.key] = true
      else delete d.gambar[me.key]
      persist()
      return c.reply((v === 'on' ? '✅ Gambar *.cekfx* aktif. Chart candlestick dikirim bersama teksnya.' : '✅ Gambar *.cekfx* dimatikan. *.cekfx* sekarang hanya teks.') + tail)
    }
    let mode = 'open'
    if (c.cmd === '.cekfx') mode = 'cek'
    else if (c.cmd === '.tarikfx') mode = 'tarik'
    else if (toks.length && ['cek', 'list', 'posisi'].includes(toks[0].toLowerCase())) { mode = 'cek'; toks = toks.slice(1) }
    else if (toks.length && ['tarik', 'tutup', 'close'].includes(toks[0].toLowerCase())) { mode = 'tarik'; toks = toks.slice(1) }
    else if (toks.length && ['ubah', 'edit', 'sltp'].includes(toks[0].toLowerCase())) { mode = 'ubah'; toks = toks.slice(1) }
    else if (toks.length === 1 && ['pasar', 'market', 'harga'].includes(toks[0].toLowerCase())) { mode = 'cek'; toks = [] }
    if (mode === 'cek' && toks[0] && ['pasar', 'market', 'harga'].includes(toks[0].toLowerCase())) toks = toks.slice(1)

    if (mode === 'cek') {
      const tfArg = toks.map((t) => t.toLowerCase()).find((t) => TF[t])
      const sisa = toks.filter((t) => !TF[t.toLowerCase()])
      const first = sisa[0] || ''
      const want = first ? normPair(first) : ''
      if (first && !want) return c.reply(`❌ Pair tidak dikenal. Pair: ${pairList()}` + tail)
      if (sisa.length > 1) return c.reply(`❌ Format: *.cekfx <pair> [${Object.keys(TF).join('|')}]*` + tail)
      const keys = bag ? Object.keys(bag).filter((pk) => !want || pk.startsWith(`${want}:`)) : []
      let body = ''
      if (keys.length) body += `💱 *POSISI FOREX*\n${api.THIN}\n${keys.map((pk) => lineOf(pk, bag[pk], ti)).join('\n')}\n${api.THIN}\n*.tarikfx <pair>* menutup posisi (biaya admin ${FEE_TEKS}).\n\n`
      else body += (want ? `ℹ️ Kamu tidak punya posisi di ${PAIRS[want].label}.\n\n` : 'ℹ️ Kamu belum punya posisi forex. Mulai dengan *.fx beli eurusd 50k*.\n\n')
      const pakaiGambar = !!d.gambar[me.key]
      if (pakaiGambar) {
        try {
          const image = await gambarPasar(want, tfArg || TF_DEFAULT, bag, now)
          if (image) {
            const hint = want ? `Timeframe: *.cekfx ${want} ${Object.keys(TF).join('|')}*` : 'Detail satu pair: *.cekfx <pair>*'
            return await c.send({ image, caption: body + hint + tail }, { quoted: c.msg })
          }
        } catch (e) {
          api.log(`⚠️ .cekfx: gambar gagal, kirim teks: ${String(e.message).split('\n')[0]}`)
        }
      }
      const hint = pakaiGambar ? '' : '\n_Mau pakai chart? Ketik *.cekfx gambar on*_'
      return c.reply(body + marketText(now, want) + hint + tail)
    }

    if (mode === 'ubah') {
      const FMT = '\nFormat: *.fx ubah <pair> [beli|jual] [sl <nilai|masuk|off>] [tp <nilai|masuk|off>]*\nContoh: .fx ubah eurusd sl masuk tp 5%'
      if (dead) return c.reply(DEAD_SLTP + tail)
      if (!REAL && isWeekend(now) && !Object.values(bag || {}).some(isReal)) return c.reply(closedText(now) + tail)
      if (!toks.length) return c.reply('✏️ *UBAH SL/TP*\n' + api.THIN + FMT + '\n• Persen dihitung dari harga masuk, tanpa % = harga. *masuk* = tepat di harga masuk, *off* = hapus.\n• SL harus di sisi rugi dan TP di sisi untung dari harga sekarang. Perubahan hanya berlaku ke depan.' + tail)
      if (!bag || !Object.keys(bag).length) return c.reply('💱 Kamu tidak punya posisi forex untuk diubah.' + tail)
      const pair = normPair(toks[0])
      if (!pair) return c.reply(`❌ Pair tidak dikenal. Pair: ${pairList()}` + tail)
      let rest = toks.slice(1); let dir = 0
      if (rest.length && parseDir(rest[0])) { dir = parseDir(rest[0]); rest = rest.slice(1) }
      const keys = Object.keys(bag).filter((pk) => pk.startsWith(`${pair}:`) && (!dir || pk.endsWith(`:${dir}`)))
      if (!keys.length) return c.reply('❌ Kamu tidak punya posisi di pair itu. Ketik *.cekfx*.' + tail)
      if (keys.length > 1) return c.reply(`❌ Kamu punya posisi BELI dan JUAL di ${PAIRS[pair].label}. Sebutkan arahnya.${FMT}` + tail)
      const opt = parseEditOpts(rest)
      if (opt.error) return c.reply(`❌ ${opt.error}${FMT}` + tail)
      const target = bag[keys[0]]
      let view
      if (isReal(target)) {
        view = viewPos(pair, target, ti)
        const q = liveQuote(pair, target)
        if (!view.closed && !q) return c.reply(realClosedText(pair) + tail)
        if (q) view.ti = q.i
      } else if (isWeekend(now)) return c.reply(closedText(now) + tail)
      // ----- bagian sinkron: validasi dan ubah tanpa await di antaranya -----
      const r = editPos(d, market, me.key, keys[0], opt, ti, view)
      const cur = r.mNow != null ? price(pair, r.mNow) : ''
      const E = {
        none: '❌ Posisi tidak ditemukan.',
        closed: `❌ Posisi itu sudah ${r.closed ? { sl: 'kena stop loss', tp: 'mencapai take profit', liq: 'dilikuidasi' }[r.closed.reason] : 'tertutup'}, tidak bisa diubah. Cairkan dengan *.tarikfx ${pair} ${keys[0].endsWith(':1') ? 'beli' : 'jual'}*.`,
        'sl-range': `❌ SL tidak valid. Persen harus ${SLTP_MIN_PCT}-${SLTP_MAX_PCT}%, atau pakai harga.`,
        'tp-range': `❌ TP tidak valid. Persen harus ${SLTP_MIN_PCT}-${SLTP_MAX_PCT}%, atau pakai harga.`,
        'sl-side': `❌ SL harus di sisi rugi dari harga sekarang (${cur}): ${keys[0].endsWith(':1') ? 'di bawah' : 'di atas'} harga itu.`,
        'tp-side': `❌ TP harus di sisi untung dari harga sekarang (${cur}): ${keys[0].endsWith(':1') ? 'di atas' : 'di bawah'} harga itu.`,
        'sl-min': `❌ SL terlalu dekat dengan harga sekarang (${cur}). Minimal ${SLTP_MIN_PCT}%.`,
        'tp-min': `❌ TP terlalu dekat dengan harga sekarang (${cur}). Minimal ${SLTP_MIN_PCT}%.`,
        'sl-far': '❌ SL terlalu jauh: harus lebih dekat dari titik likuidasi posisimu. Pakai SL yang lebih dekat.',
      }
      if (r.error) return c.reply((E[r.error] || '❌ SL/TP tidak bisa diubah.') + tail)
      persist()
      scanNeeded = true
      // -----
      api.log(`💱 .fx ubah ${me.key} ${r.pk} sl=${r.pos.sl} tp=${r.pos.tp}`)
      const p = r.pos
      return c.reply(
        `✏️ *SL/TP DIUBAH*\n${api.THIN}\n📌 ${PAIRS[pair].label} ${dirLabel(p.dir)} x${p.lev}\n🎯 Harga masuk: ${price(pair, p.m0)} · harga sekarang: ${cur}\n💥 Likuidasi di: ${price(pair, liqMult(p.dir, p.lev, p.m0))}\n` +
        `🛑 Stop loss: ${p.sl != null ? price(pair, p.sl) : 'tidak ada'}\n🎯 Take profit: ${p.tp != null ? price(pair, p.tp) : 'tidak ada'}\nPerubahan berlaku mulai sekarang (harga yang sudah lewat tidak dihitung ulang).` + tail)
    }

    if (mode === 'tarik') {
      if (!bag || !Object.keys(bag).length) return c.reply('💱 Kamu tidak punya posisi forex untuk ditutup.' + tail)
      const first = (toks[0] || '').toLowerCase()
      let keys
      if (!first) {
        keys = Object.keys(bag)
        if (keys.length !== 1) return c.reply(`💱 Kamu punya ${keys.length} posisi. Tutup dengan *.tarikfx <pair> [beli|jual]* atau *.tarikfx all*.\n${api.THIN}\n` + keys.map((pk) => lineOf(pk, bag[pk], ti)).join('\n') + tail)
      } else if (first === 'all') keys = Object.keys(bag)
      else {
        const pair = normPair(first)
        if (!pair) return c.reply(`❌ Pair tidak dikenal. Pair: ${pairList()}` + tail)
        const dir = toks[1] ? parseDir(toks[1]) : 0
        if (toks[1] && !dir) return c.reply('❌ Arah harus *beli* atau *jual*.' + tail)
        keys = Object.keys(bag).filter((pk) => pk.startsWith(`${pair}:`) && (!dir || pk.endsWith(`:${dir}`)))
        if (!keys.length) return c.reply('❌ Kamu tidak punya posisi di pair itu. Ketik *.cekfx*.' + tail)
      }
      // ----- bagian sinkron: hapus posisi dan kredit wallet tanpa await di antaranya -----
      let fee = 0; let spread = 0; let gross = 0; let modal = 0
      const pulled = []
      const held = []
      for (const pk of keys) {
        const pair = pk.split(':')[0]
        const pos = bag[pk]
        // periksa SL/TP dulu, supaya posisi yang sudah kena tidak ditutup di harga sekarang
        const view = isReal(pos) ? viewPos(pair, pos, ti) : undefined
        if (!tradable(pair, pos)) { held.push({ pair, pos }); continue }
        const r = closePos(d, market, me.key, pk, ti, view)
        if (r.error) continue
        fee += r.fee; spread += r.spread; gross += r.value; modal += r.modal
        pulled.push(r)
      }
      const heldText = held.map((h) => (isReal(h.pos) ? realClosedText(h.pair) : closedText(now))).join('\n')
      if (!pulled.length) return c.reply((heldText || '❌ Posisi tidak ditemukan.') + tail)
      const before = me.rec.wallet
      me.rec.wallet = Math.min(api.WALLET_MAX, before + gross - fee - spread)
      const got = me.rec.wallet - before
      persist()
      api.userSave()
      // -----
      const names = pulled.map((r) => `${PAIRS[r.pair].label} ${dirLabel(r.dir)} x${r.lev}`)
      api.log(`💱 .tarikfx ${me.key} ${names.join(',')} nilai ${gross} diterima ${got}`)
      const trig = pulled.filter((r) => r.closed).map((r) => `${PAIRS[r.pair].label} ${dirLabel(r.dir)}: ${{ sl: '🛑 kena stop loss', tp: '🎯 take profit tercapai', liq: '💥 dilikuidasi' }[r.closed.reason]}`)
      return c.reply(
        `💸 *TUTUP POSISI FOREX*\n${api.THIN}\nPosisi: ${names.join(', ')}\n💼 Margin: ${api.rp(modal)}\n📊 Nilai saat ditutup: ${api.rp(gross)}\n` +
        `🧾 Biaya admin ${FEE_TEKS}: ${api.rp(fee)}\n↔️ Spread: ${api.rp(spread)}\n✅ Masuk ke wallet: *${api.rp(got)}*\n💰 Saldo: ${api.rp(me.rec.wallet)}` +
        (trig.length ? `\n${trig.join('\n')}` : '') +
        (pulled.every((r) => r.closed && r.closed.reason === 'liq') ? '\n💥 Posisi sudah dilikuidasi, tidak ada yang bisa ditarik.' : '') +
        (heldText ? `\n\n⏸️ Belum ditutup:\n${heldText}` : '') + tail)
    }

    // .fx <beli|jual> <pair> <jumlah|all> [x<lev>] [sl <nilai>] [tp <nilai>]
    if (dead) return c.reply(api.DEAD_TEXT.fx)
    if (!toks.length) return c.reply(usage(pr))
    if (toks.length < 3) return c.reply('❌ Format: *.fx <beli|jual> <pair> <jumlah|all> [x<leverage>] [sl <nilai>] [tp <nilai>]*\nContoh: .fx beli eurusd 50k x5 sl 2%\n' + `Pair: ${pairList()}` + tail)
    const dir = parseDir(toks[0])
    if (!dir) return c.reply('❌ Arah harus *beli* atau *jual*. Contoh: .fx jual usdjpy 50k' + tail)
    const pair = normPair(toks[1])
    if (!pair) return c.reply(`❌ Pair tidak dikenal. Pair: ${pairList()}` + tail)
    const amount = toks[2].toLowerCase() === 'all' ? Math.floor(me.rec.wallet) : api.parseAmount(toks[2])
    if (!amount) return c.reply(`❌ Jumlah tidak valid. Contoh: *.fx beli eurusd 50k* atau *.fx beli eurusd all* (minimal ${api.rp(MIN_FX)}).` + tail)
    const opt = parseOpts(toks.slice(3), maxLev(pair))
    if (!opt.error) opt.lev = Math.min(opt.lev, maxLev(pair))
    if (opt.error) return c.reply(`❌ ${opt.error}\nFormat: *.fx <beli|jual> <pair> <jumlah|all> [x<leverage>] [sl <nilai>] [tp <nilai>]*` + tail)
    const quote = REAL ? quoteOf(SRC, pair) : null
    if (REAL && !quote) return c.reply(realClosedText(pair) + tail)
    if (!REAL && isWeekend(now)) return c.reply(closedText(now) + tail)
    if (amount < MIN_FX) return c.reply(`❌ Minimal margin ${api.rp(MIN_FX)}.` + tail)
    // Sama seperti .inves: uang di posisi tidak bisa disita auto-debet, jadi pemain berutang tidak boleh membuka posisi
    if (api.pinjolAktif(me.key)) return c.reply('❌ Kamu masih punya utang pinjol aktif. Lunasi dulu dengan *.bayarpinjol* sebelum trading forex.' + tail)
    if (me.rec.wallet < amount) return c.reply(`❌ Saldo tidak cukup. Saldo kamu ${api.rp(me.rec.wallet)}.` + tail)
    // ----- bagian sinkron: cek ulang, buka posisi, potong wallet -----
    opt.chat = c.jid
    opt.who = c.msg?.key?.participant || c.msg?.key?.remoteJid || ''
    opt.quote = quote
    opt.spread = SPREAD
    const r = openPos(d, market, me.key, pair, dir, amount, opt, now)
    const liqPct = (((1 - RUIN) * 100) / opt.lev).toFixed(2).replace('.', ',')
    const E = {
      ada: `❌ Kamu sudah punya posisi ${dirLabel(dir)} ${PAIRS[pair].label}. Tutup dulu dengan *.tarikfx ${pair} ${dir > 0 ? 'beli' : 'jual'}*.`,
      posmax: `❌ Batas ${MAX_POS_PER_PLAYER} posisi sekaligus sudah tercapai. Tutup salah satu dulu.`,
      'sl-side': `❌ Harga SL salah sisi. Untuk ${dirLabel(dir)}, SL harus ${dir > 0 ? 'di bawah' : 'di atas'} harga masuk.`,
      'tp-side': `❌ Harga TP salah sisi. Untuk ${dirLabel(dir)}, TP harus ${dir > 0 ? 'di atas' : 'di bawah'} harga masuk.`,
      'sl-min': `❌ SL terlalu dekat. Minimal ${SLTP_MIN_PCT}% dari harga masuk.`,
      'tp-min': `❌ TP terlalu dekat. Minimal ${SLTP_MIN_PCT}% dari harga masuk.`,
      'sl-far': `❌ SL terlalu jauh: dengan leverage x${opt.lev} posisimu dilikuidasi di sekitar ${liqPct}% sebelum SL kena. Pakai SL yang lebih dekat atau leverage lebih kecil.`,
      'sl-range': `❌ SL tidak valid. Persen harus ${SLTP_MIN_PCT}-${SLTP_MAX_PCT}%.`,
      'tp-range': `❌ TP tidak valid. Persen harus ${SLTP_MIN_PCT}-${SLTP_MAX_PCT}%.`,
    }
    if (r.error) return c.reply((E[r.error] || '❌ Posisi tidak bisa dibuka.') + tail)
    me.rec.wallet -= amount
    api.userSave() // wallet dipotong dulu, baru posisi disimpan: crash di antaranya paling jauh uang hilang, bukan tergandakan
    persist()
    api.medali?.catat?.(me.key, 'fx', 1, c)
    scanNeeded = true
    // -----
    api.log(`💱 .fx ${me.key} ${dirLabel(dir)} ${pair} x${opt.lev} ${amount}`)
    const p = r.pos
    return c.reply(
      `💱 *POSISI ${dirLabel(dir)} DIBUKA*\n${api.THIN}\n📌 Pair: *${PAIRS[pair].label}*\n💼 Margin: ${api.rp(amount)} (leverage x${p.lev})\n` +
      `🎯 Harga masuk: ${price(pair, p.m0)}\n💥 Likuidasi di: ${price(pair, liqMult(dir, p.lev, p.m0))}\n` +
      (p.sl != null ? `🛑 Stop loss: ${price(pair, p.sl)}\n` : '') + (p.tp != null ? `🎯 Take profit: ${price(pair, p.tp)}\n` : '') +
      `📦 Ukuran posisi: ${api.rp(amount * p.lev)} · spread saat tutup ${api.rp(Math.floor(amount * p.lev * SPREAD))}\n` +
      `💰 Sisa saldo: ${api.rp(me.rec.wallet)}\n` +
      (p.sl == null ? `Tanpa stop loss. Tambahkan lain kali dengan: sl ${+Math.min(2, 50 / p.lev).toFixed(2)}%\n` : '') +
      `Pantau dengan *.cekfx*, tutup dengan *.tarikfx ${pair} ${dir > 0 ? 'beli' : 'jual'}* (biaya admin ${FEE_TEKS}).` + tail)
  }

  return {
    name: 'fx',
    menuOrder: 50,
    menus: {
      ekonomi: `_${REAL ? 'Forex harga asli, uang virtual_ (perlu .daftar)' : 'Forex fiktif_ (perlu .daftar, tutup Sabtu-Minggu WIB)'}
▸ *.fx <beli/jual> <pair> <jumlah/all> [x<lev>] [sl <..>] [tp <..>]* — leverage x1-x${levCap}, BTC x${levCapBtc} (default x${LEV_DEFAULT}), min Rp10.000 (alias ${aliasTeks('.fx', { tebal: true, pemisah: ' / ' })})
▸ *.fx ubah <pair> [beli/jual] [sl <..>] [tp <..>]* — ubah SL/TP posisi berjalan
▸ *.cekfx [pair] [5m/15m/1h]* — posisi + harga; timeframe untuk chart (alias ${aliasTeks('.cekfx', { tebal: true, pemisah: ' / ' })})
▸ *.cekfx gambar <on/off>* — chart candlestick di .cekfx (default off)
▸ *.tarikfx <pair/all>* — tutup posisi (admin ${FEE_TEKS}, alias ${aliasTeks('.tarikfx', { tebal: true, pemisah: ' / ' })})`,
    },
    cmds: ['.fx', '.cekfx', '.tarikfx'],
    run,
    flush: () => { if (timer) clearInterval(timer) },
    _sim: { syncReal, feed, evalPos, openPos, closePos, editPos, resolveEditLevel, parseEditOpts, purge, makeMarket, resolveLevel, parseOpts, normPair, parseDir, liqMult, tradeIndex, tradeIndexToMs, isWeekend, nextOpenMs, nextCloseMs, fmtWIB, tick, PAIRS, LEV_MAX, FEE, RUIN, get: () => data },
  }
}
