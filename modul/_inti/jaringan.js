// modul/_inti/jaringan.js — pengambilan HTTP yang tetap jalan saat DNS diblokir ISP (DoH).
// Helper murni (bukan pola (core) =>): di-require langsung oleh modul booru, nhentai, alkitab, dan alquran.
// Cara kerja: host di-resolve lewat DNS-over-HTTPS (dns.google dan cloudflare-dns.com paralel, yang tercepat dipakai),
// lalu disambung langsung ke IP hasil DoH dengan SNI/header Host asli. Kalau DoH gagal, fetch bawaan dipakai sebagai cadangan.
// Semua percobaan dalam satu panggilan fetchAman berbagi satu batas waktu (`timeoutMs`): sisa waktu dibagi rata ke IP
// yang belum dicoba dan sebagian kecil disisihkan untuk jalur cadangan, jadi satu IP yang menggantung tidak menghabiskan
// seluruh anggaran. Opsi `keepAlive: true` memakai ulang koneksi TLS per host+IP (dipakai .kodenuklir yang mengunduh
// banyak halaman dan modul booru). Opsi `idleMs` memutus permintaan yang tidak ada kemajuan (koneksi/transfer macet)
// setelah sekian milidetik, jadi koneksi menggantung cepat ditinggalkan tanpa menghukum unduhan lambat yang tetap jalan.
// Tidak membaca pengaturan sendiri; kunci API tidak pernah dicetak ke pesan galat.

const net = require('net')
const http = require('http')
const https = require('https')

const CACHE_TTL_MS = 10 * 60 * 1000
const DOH = [
  { url: 'https://dns.google/resolve', headers: { accept: 'application/dns-json' } },
  { url: 'https://cloudflare-dns.com/dns-query', headers: { accept: 'application/dns-json' } },
]
const dnsCache = new Map() // host -> { ips, exp }
const dnsInflight = new Map() // host -> Promise<ips> (gabungan permintaan bersamaan)
const agents = new Map() // 'https://host:port|ip' -> Agent keepAlive

function teksGalat(e) {
  const c = e && e.cause
  const kode = c && (c.code || c.errno)
  return [e && e.message, kode && kode !== e.message ? `(${kode})` : ''].filter(Boolean).join(' ')
}

// Query DoH: dua penyedia dijalankan bersamaan, jawaban valid pertama yang dipakai.
async function resolveDoH(host, maxMs) {
  if (net.isIP(host)) return [host]
  const cached = dnsCache.get(host)
  if (cached && cached.exp > Date.now()) return cached.ips
  const ada = dnsInflight.get(host)
  if (ada) return ada
  const ms = Number(maxMs) > 0 ? Math.max(500, Math.min(8000, Number(maxMs))) : 8000
  const p = (async () => {
    try {
      const ips = await Promise.any(DOH.map(async (d) => {
        const res = await fetch(`${d.url}?name=${encodeURIComponent(host)}&type=A`, {
          headers: d.headers,
          signal: AbortSignal.timeout(ms),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const j = await res.json()
        const jawab = Array.isArray(j && j.Answer) ? j.Answer : []
        const list = [...new Set(jawab
          .filter((a) => a && Number(a.type) === 1 && net.isIP(String(a.data)) === 4)
          .map((a) => String(a.data)))]
        if (!list.length) throw new Error('tidak ada A')
        return list
      }))
      dnsCache.set(host, { ips, exp: Date.now() + CACHE_TTL_MS })
      return ips
    } catch {
      throw new Error(`DNS DoH gagal untuk ${host}`)
    }
  })()
  dnsInflight.set(host, p)
  try { return await p } finally { dnsInflight.delete(host) }
}

// Agent keep-alive per host+IP (kunci terpisah supaya soket yang dipakai ulang jelas milik IP yang sama).
function agentUntuk(isHttps, u, ip) {
  const port = u.port || (isHttps ? 443 : 80)
  const key = `${isHttps ? 'https' : 'http'}://${u.hostname}:${port}|${ip}`
  let a = agents.get(key)
  if (!a) {
    const Agent = isHttps ? https.Agent : http.Agent
    a = new Agent({ keepAlive: true, maxSockets: 6, maxFreeSockets: 4, timeout: 60000, scheduling: 'lifo' })
    agents.set(key, a)
  }
  return a
}

// Satu permintaan HTTP ke IP tertentu (Host & SNI tetap nama domain aslinya).
function mintaSekali(urlStr, o, ip) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr)
    const lib = u.protocol === 'http:' ? http : https
    const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 25000
    const maxBytes = Number(o.maxBytes) > 0 ? Number(o.maxBytes) : 0
    const idleMs = Number(o.idleMs) > 0 ? Number(o.idleMs) : 0
    let selesai = false
    let habis = false
    let alasanHabis = 'melewati batas waktu'
    let idleTimer = null
    const body = o.body == null ? null : (Buffer.isBuffer(o.body) ? o.body : Buffer.from(String(o.body)))
    const headers = { ...(o.headers || {}) }
    if (body && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-length')) headers['Content-Length'] = body.length
    const akhiri = (err, val) => {
      if (selesai) return
      selesai = true
      clearTimeout(timer)
      clearTimeout(idleTimer)
      err ? reject(err) : resolve(val)
    }
    let req
    // Timer idle direset tiap ada kemajuan (header respons / potongan data), jadi unduhan lambat
    // yang tetap mengalir tidak diputus selama belum melewati batas total `timeoutMs`.
    const pasangIdle = () => {
      if (!idleMs) return
      clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        habis = true
        alasanHabis = 'koneksi macet'
        try { req.destroy(new Error(alasanHabis)) } catch {}
      }, idleMs)
    }
    const timer = setTimeout(() => {
      habis = true
      alasanHabis = 'melewati batas waktu'
      try { req.destroy(new Error(alasanHabis)) } catch {}
    }, timeoutMs)
    pasangIdle()
    req = lib.request(u, {
      method: (o.method || 'GET').toUpperCase(),
      headers,
      agent: o.keepAlive ? agentUntuk(lib === https, u, ip) : false,
      lookup: (hostname, opts, cb) => {
        const family = net.isIP(ip) || 4
        if (opts && opts.all) return cb(null, [{ address: ip, family }])
        cb(null, ip, family)
      },
    }, (res) => {
      pasangIdle()
      const chunks = []
      let size = 0
      if (maxBytes && Number(res.headers['content-length'] || 0) > maxBytes) {
        res.resume()
        akhiri(new Error('hasil terlalu besar'))
        try { req.destroy() } catch {}
        return
      }
      res.on('data', (chunk) => {
        pasangIdle()
        size += chunk.length
        if (maxBytes && size > maxBytes) {
          res.destroy()
          return akhiri(new Error('hasil terlalu besar'))
        }
        chunks.push(chunk)
      })
      res.on('end', () => akhiri(null, { status: res.statusCode || 0, headers: res.headers, buf: Buffer.concat(chunks, size) }))
      res.on('error', (e) => akhiri(habis ? new Error(alasanHabis) : e))
      res.on('aborted', () => akhiri(habis ? new Error(alasanHabis) : new Error('koneksi terputus')))
    })
    req.on('error', (e) => akhiri(habis ? new Error(alasanHabis) : e))
    req.end(body || undefined)
  })
}

function bungkus(status, headers, buf) {
  const h = headers || {}
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (k) => {
        const v = h[String(k).toLowerCase()]
        return v == null ? null : (Array.isArray(v) ? v.join(', ') : String(v))
      },
    },
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    buffer: async () => buf,
    text: async () => buf.toString('utf8'),
    json: async () => JSON.parse(buf.toString('utf8')),
  }
}

// Ambil URL (ikuti redirect) dan kembalikan objek mirip Response: { ok, status, headers.get, json, text, buffer, arrayBuffer }.
// o: { method, headers, body, timeoutMs, maxBytes, maxRedirects, keepAlive, idleMs } — `body` (string/Buffer) untuk permintaan POST.
async function fetchAman(urlStr, o = {}) {
  const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 25000
  const maxByte = Number(o.maxBytes) > 0 ? Number(o.maxBytes) : 0
  const maxRedirect = Number.isFinite(Number(o.maxRedirects)) ? Number(o.maxRedirects) : 5
  const headers = { ...(o.headers || {}) }
  let metode = (o.method || 'GET').toUpperCase()
  let body = o.body
  const keepAlive = !!o.keepAlive
  const batasAkhir = Date.now() + timeoutMs
  // Sisihkan sebagian waktu untuk jalur cadangan fetch biasa (kalau DoH gagal/timeout).
  const cadanganMs = timeoutMs > 6000 ? Math.min(5000, Math.floor(timeoutMs / 4)) : 0
  const batasDoh = batasAkhir - cadanganMs
  const sisa = (batas) => batas - Date.now()
  let dohGalat = null
  let ipGalat = [] // "ip: alasan" percobaan terakhir, untuk pesan galat yang jelas

  // Jalur utama: DoH -> sambung langsung ke IP
  try {
    let now = String(urlStr)
    for (let hop = 0; hop <= maxRedirect; hop++) {
      if (sisa(batasDoh) <= 0) throw new Error('waktu habis sebelum permintaan dikirim')
      const u = new URL(now)
      let ips
      try {
        ips = await resolveDoH(u.hostname, sisa(batasDoh))
      } catch (e) {
        dohGalat = e
        throw e
      }
      let hasil = null
      ipGalat = []
      for (let idx = 0; idx < ips.length; idx++) {
        const kiri = sisa(batasDoh)
        if (kiri <= 0) break
        // Bagi rata sisa waktu ke IP yang belum dicoba supaya satu IP menggantung tidak menghabiskan anggaran.
        const jatah = Math.max(1, Math.floor(kiri / (ips.length - idx)))
        const ip = ips[idx]
        try {
          hasil = await mintaSekali(now, { method: metode, headers, body, timeoutMs: jatah, maxBytes: maxByte, keepAlive, idleMs: o.idleMs }, ip)
          break
        } catch (e) {
          ipGalat.push(`${ip}: ${teksGalat(e)}`)
        }
      }
      if (!hasil) throw new Error(ipGalat.length ? `semua IP gagal (${ipGalat.join('; ')})` : 'waktu habis')
      const lokasi = hasil.headers && hasil.headers.location
      if ([301, 302, 303, 307, 308].includes(hasil.status) && lokasi) {
        if (hop === maxRedirect) throw new Error('terlalu banyak redirect')
        const tujuan = new URL(String(lokasi), now)
        if (tujuan.host !== u.host) {
          for (const k of Object.keys(headers)) if (/^(authorization|cookie)$/i.test(k)) delete headers[k]
        }
        // 303 (atau 301/302 untuk POST) -> lanjutkan sebagai GET tanpa body.
        if (hasil.status === 303 || ((hasil.status === 301 || hasil.status === 302) && metode !== 'GET' && metode !== 'HEAD')) {
          metode = 'GET'
          body = undefined
          for (const k of Object.keys(headers)) if (/^content-(type|length)$/i.test(k)) delete headers[k]
        }
        now = tujuan.toString()
        continue
      }
      return bungkus(hasil.status, hasil.headers, hasil.buf)
    }
  } catch (e) {
    if (!dohGalat) dohGalat = e
  }

  // Cadangan: fetch bawaan (mis. DoH ikut diblokir, atau domain cuma bisa lewat DNS lokal).
  // `idleMs` ikut dipakai saat membaca badan respons supaya koneksi yang macet cepat ditinggalkan.
  const idleMs = Number(o.idleMs) > 0 ? Number(o.idleMs) : 0
  const sisaLangsung = Math.max(1000, sisa(batasAkhir))
  const ctrl = new AbortController()
  let idleTimer = null
  let totalTimer = null
  let alasanFallback = ''
  const resetIdle = () => {
    if (!idleMs) return
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => { alasanFallback = 'koneksi macet'; try { ctrl.abort() } catch {} }, idleMs)
  }
  try {
    resetIdle()
    totalTimer = setTimeout(() => { alasanFallback = 'melewati batas waktu'; try { ctrl.abort() } catch {} }, sisaLangsung)
    const res = await fetch(String(urlStr), {
      method: (o.method || 'GET').toUpperCase(),
      headers: o.headers,
      ...(o.body != null ? { body: o.body } : {}),
      redirect: 'follow',
      signal: ctrl.signal,
    })
    resetIdle()
    if (maxByte && Number(res.headers.get('content-length') || 0) > maxByte) throw new Error('hasil terlalu besar')
    const chunks = []
    let size = 0
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        resetIdle()
        const buf = Buffer.from(value)
        size += buf.length
        if (maxByte && size > maxByte) {
          try { await reader.cancel() } catch {}
          throw new Error('hasil terlalu besar')
        }
        chunks.push(buf)
      }
    } else {
      const buf = Buffer.from(await res.arrayBuffer())
      size = buf.length
      if (maxByte && size > maxByte) throw new Error('hasil terlalu besar')
      chunks.push(buf)
    }
    return bungkus(res.status, {
      'content-type': res.headers.get('content-type'),
      'content-length': res.headers.get('content-length'),
      'content-range': res.headers.get('content-range'),
      'accept-ranges': res.headers.get('accept-ranges'),
    }, Buffer.concat(chunks, size))
  } catch (e) {
    const galat = alasanFallback ? new Error(alasanFallback) : e
    const alasan = [dohGalat ? `DoH: ${teksGalat(dohGalat)}` : '', `langsung: ${teksGalat(galat)}`].filter(Boolean).join('; ')
    throw new Error(`gagal terhubung (${alasan})`)
  } finally {
    clearTimeout(idleTimer)
    clearTimeout(totalTimer)
  }
}

module.exports = { fetchAman, resolveDoH }
