// modul/fx/harga.js — harga pasar SUNGGUHAN untuk .fx mode asli (pengaturan.ini: fx_harga = asli).
// Sumber: 'yahoo' (tanpa key, TIDAK resmi: bisa berubah/diblokir kapan saja) atau 'twelvedata' (resmi, key gratis, 800 request/hari, 8/menit).
// Hemat jatah: (1) cache per pair, (2) permintaan bersamaan digabung, (3) satu request membawa riwayat lilin per menit, jadi
// SL/TP tetap terperiksa walau jarang mengambil, (4) batas harian sendiri, (5) jeda otomatis setelah gagal / HTTP 429.
// Waktu dipakai sebagai "indeks menit" = menit sejak 1970 (UTC). Lilin: [indeks, penutupan, pembukaan, tertinggi, terendah], urut naik.
// SL/TP/likuidasi hanya memakai penutupan; tiga angka lainnya khusus untuk gambar .cekfx.

const SIMBOL = {
  yahoo: { eurusd: 'EURUSD=X', gbpusd: 'GBPUSD=X', usdjpy: 'JPY=X', audusd: 'AUDUSD=X', usdidr: 'IDR=X', xauusd: 'GC=F', btcusd: 'BTC-USD' },
  twelvedata: { eurusd: 'EUR/USD', gbpusd: 'GBP/USD', usdjpy: 'USD/JPY', audusd: 'AUD/USD', usdidr: 'USD/IDR', xauusd: 'XAU/USD', btcusd: 'BTC/USD' },
}
const DAY_MIN = 1440
const menitKini = () => Math.floor(Date.now() / 60000)
const lilin = (i, c, o, h, l) => { const x = (v) => (Number(v) > 0 ? Number(v) : c); return [i, c, x(o), x(h), x(l)] }
const rapikan = (rows) => rows.filter(([i, p]) => Number.isFinite(i) && Number.isFinite(p) && p > 0).sort((a, b) => a[0] - b[0])

async function ambilJson(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
  return res.json()
}

async function yahoo(pair, since) {
  // 1 menit hanya tersedia untuk rentang pendek; kalau bot lama mati, pakai lilin 5 menit supaya jangkauannya lebih jauh
  const q = menitKini() - since <= 4 * DAY_MIN ? 'range=5d&interval=1m' : 'range=1mo&interval=5m'
  let gagal
  for (const host of ['query1', 'query2']) {
    try {
      const j = await ambilJson(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(SIMBOL.yahoo[pair])}?${q}`, { 'User-Agent': 'Mozilla/5.0' })
      const r = j?.chart?.result?.[0]
      const q0 = r?.indicators?.quote?.[0]
      const close = q0?.close
      if (!r?.timestamp || !close) throw new Error('data kosong')
      return rapikan(r.timestamp.map((t, k) => lilin(Math.floor(t / 60), close[k] == null ? NaN : Number(close[k]), q0.open?.[k], q0.high?.[k], q0.low?.[k])))
    } catch (e) { gagal = e; if (e.status === 429) break }
  }
  throw gagal
}

async function twelvedata(pair, since, key) {
  const gap = Math.max(0, menitKini() - since)
  const step = gap <= 4990 ? 1 : 5
  const size = Math.min(5000, Math.max(1500, Math.ceil(gap / step) + 10))
  const j = await ambilJson(`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(SIMBOL.twelvedata[pair])}&interval=${step}min&outputsize=${size}&timezone=UTC`,
    { Authorization: `apikey ${key}` }) // key lewat header, supaya tidak pernah ikut tercetak bersama URL
  if (j?.status === 'error' || !Array.isArray(j?.values)) throw Object.assign(new Error(`kode ${j?.code || '?'}`), { status: Number(j?.code) })
  return rapikan(j.values.map((v) => lilin(Math.floor(Date.parse(`${String(v.datetime).replace(' ', 'T')}Z`) / 60000), Number(v.close), v.open, v.high, v.low)))
}

// opt: { key, maksHarian, log, hitung: () => ({ hari, n }) disimpan pemanggil, simpan() }
function buatFeed(opt) {
  const cache = new Map() // "sumber:pair" -> { at, since, rows }
  const jalan = new Map() // permintaan yang sedang berlangsung
  const jeda = new Map() // "sumber" (429) atau "sumber:pair" -> waktu boleh coba lagi
  let menitan = [] // jatah 8/menit Twelve Data
  let sudahLaporHabis = ''

  const get = (src, pair) => cache.get(`${src}:${pair}`) || null

  function pakaiJatah(src) {
    const now = Date.now()
    const c = opt.hitung()
    const hari = new Date(now).toISOString().slice(0, 10) // reset jatah Twelve Data = 00.00 UTC
    if (c.hari !== hari) { c.hari = hari; c.n = 0 }
    if (c.n >= opt.maksHarian) {
      if (sudahLaporHabis !== hari) { sudahLaporHabis = hari; opt.log(`⚠️ fx: jatah harian API (${opt.maksHarian}) habis, lanjut besok`) }
      return false
    }
    if (src === 'twelvedata') {
      menitan = menitan.filter((t) => now - t < 60000)
      if (menitan.length >= 8) return false
      menitan.push(now)
    }
    c.n++
    opt.simpan()
    return true
  }

  // Pastikan cache berumur <= maxAgeMs DAN riwayatnya mencakup menit `since`. Tidak pernah melempar galat.
  async function ensure(src, pair, since, maxAgeMs) {
    const k = `${src}:${pair}`
    const e = cache.get(k)
    if (e && e.since <= since && Date.now() - e.at <= maxAgeMs) return e
    if (jalan.has(k)) { await jalan.get(k); return ensure(src, pair, since, maxAgeMs) }
    if (Date.now() < Math.max(jeda.get(src) || 0, jeda.get(k) || 0)) return e || null
    if (src === 'twelvedata' && !opt.key) return e || null
    if (!pakaiJatah(src)) return e || null
    const from = Math.min(since, menitKini() - 2 * DAY_MIN) // minimal 2 hari, untuk perubahan 24 jam
    const p = (async () => {
      try {
        const rows = await (src === 'twelvedata' ? twelvedata(pair, from, opt.key) : yahoo(pair, from))
        if (!rows.length) throw new Error('data kosong')
        cache.set(k, { at: Date.now(), since: from, rows })
      } catch (err) {
        if (err.status === 429) jeda.set(src, Date.now() + 10 * 60000)
        else jeda.set(k, Date.now() + 60000)
        opt.log(`⚠️ fx harga ${src} ${pair}: ${String(err.message).split('\n')[0]}`)
      } finally { jalan.delete(k) }
    })()
    jalan.set(k, p)
    await p
    return cache.get(k) || null
  }

  return { ensure, get }
}

module.exports = { buatFeed, menitKini, SIMBOL }
