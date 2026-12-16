// modul/_inti/jaringan.js — pengambilan HTTP yang tetap jalan saat DNS diblokir ISP (DoH).
// Helper murni (bukan pola (core) =>): di-require langsung oleh modul booru dan nhentai.
// Cara kerja: host di-resolve lewat DNS-over-HTTPS (dns.google lalu cloudflare-dns.com), lalu disambung langsung
// ke IP hasil DoH dengan SNI/header Host asli. Kalau DoH gagal, fetch bawaan dipakai sebagai cadangan.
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

function teksGalat(e) {
  const c = e && e.cause
  const kode = c && (c.code || c.errno)
  return [e && e.message, kode && kode !== e.message ? `(${kode})` : ''].filter(Boolean).join(' ')
}

async function resolveDoH(host) {
  if (net.isIP(host)) return [host]
  const cached = dnsCache.get(host)
  if (cached && cached.exp > Date.now()) return cached.ips
  for (const d of DOH) {
    try {
      const res = await fetch(`${d.url}?name=${encodeURIComponent(host)}&type=A`, {
        headers: d.headers,
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) continue
      const j = await res.json()
      const jawab = Array.isArray(j && j.Answer) ? j.Answer : []
      const ips = [...new Set(jawab
        .filter((a) => a && Number(a.type) === 1 && net.isIP(String(a.data)) === 4)
        .map((a) => String(a.data)))]
      if (ips.length) {
        dnsCache.set(host, { ips, exp: Date.now() + CACHE_TTL_MS })
        return ips
      }
    } catch {}
  }
  throw new Error(`DNS DoH gagal untuk ${host}`)
}

// Satu permintaan HTTP ke IP tertentu (Host & SNI tetap nama domain aslinya).
function mintaSekali(urlStr, o, ip) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr)
    const lib = u.protocol === 'http:' ? http : https
    const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 25000
    const maxBytes = Number(o.maxBytes) > 0 ? Number(o.maxBytes) : 0
    let selesai = false
    let habis = false
    const akhiri = (err, val) => {
      if (selesai) return
      selesai = true
      clearTimeout(timer)
      err ? reject(err) : resolve(val)
    }
    let req
    const timer = setTimeout(() => {
      habis = true
      try { req.destroy(new Error('melewati batas waktu')) } catch {}
    }, timeoutMs)
    req = lib.request(u, {
      method: (o.method || 'GET').toUpperCase(),
      headers: { ...(o.headers || {}) },
      agent: false,
      lookup: (hostname, opts, cb) => {
        const family = net.isIP(ip) || 4
        if (opts && opts.all) return cb(null, [{ address: ip, family }])
        cb(null, ip, family)
      },
    }, (res) => {
      const chunks = []
      let size = 0
      if (maxBytes && Number(res.headers['content-length'] || 0) > maxBytes) {
        res.resume()
        return akhiri(new Error('hasil terlalu besar'))
      }
      res.on('data', (chunk) => {
        size += chunk.length
        if (maxBytes && size > maxBytes) {
          res.destroy()
          return akhiri(new Error('hasil terlalu besar'))
        }
        chunks.push(chunk)
      })
      res.on('end', () => akhiri(null, { status: res.statusCode || 0, headers: res.headers, buf: Buffer.concat(chunks, size) }))
      res.on('error', (e) => akhiri(habis ? new Error('melewati batas waktu') : e))
      res.on('aborted', () => akhiri(new Error('koneksi terputus')))
    })
    req.on('error', (e) => akhiri(habis ? new Error('melewati batas waktu') : e))
    req.end()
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

// Ambil URL (GET, ikuti redirect) dan kembalikan objek mirip Response: { ok, status, headers.get, json, text, buffer, arrayBuffer }.
// o: { headers, timeoutMs, maxBytes, maxRedirects }
async function fetchAman(urlStr, o = {}) {
  const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 25000
  const maxByte = Number(o.maxBytes) > 0 ? Number(o.maxBytes) : 0
  const maxRedirect = Number.isFinite(Number(o.maxRedirects)) ? Number(o.maxRedirects) : 5
  const headers = { ...(o.headers || {}) }
  let dohGalat = null

  // Jalur utama: DoH -> sambung langsung ke IP
  try {
    let now = String(urlStr)
    for (let hop = 0; hop <= maxRedirect; hop++) {
      const u = new URL(now)
      const ips = await resolveDoH(u.hostname)
      let hasil = null
      let galatIp = null
      for (const ip of ips) {
        try {
          hasil = await mintaSekali(now, { method: o.method || 'GET', headers, timeoutMs, maxBytes: maxByte }, ip)
          break
        } catch (e) {
          galatIp = e
        }
      }
      if (!hasil) throw galatIp || new Error('tidak ada IP yang bisa dihubungi')
      const lokasi = hasil.headers && hasil.headers.location
      if ([301, 302, 303, 307, 308].includes(hasil.status) && lokasi) {
        if (hop === maxRedirect) throw new Error('terlalu banyak redirect')
        const tujuan = new URL(String(lokasi), now)
        if (tujuan.host !== u.host) {
          for (const k of Object.keys(headers)) if (/^(authorization|cookie)$/i.test(k)) delete headers[k]
        }
        now = tujuan.toString()
        continue
      }
      return bungkus(hasil.status, hasil.headers, hasil.buf)
    }
  } catch (e) {
    dohGalat = e
  }

  // Cadangan: fetch bawaan (mis. DoH ikut diblokir, atau domain cuma bisa lewat DNS lokal)
  try {
    const res = await fetch(String(urlStr), {
      method: (o.method || 'GET').toUpperCase(),
      headers: o.headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (maxByte && Number(res.headers.get('content-length') || 0) > maxByte) throw new Error('hasil terlalu besar')
    const buf = Buffer.from(await res.arrayBuffer())
    if (maxByte && buf.length > maxByte) throw new Error('hasil terlalu besar')
    return bungkus(res.status, { 'content-type': res.headers.get('content-type') }, buf)
  } catch (e) {
    const alasan = [dohGalat ? `DoH: ${teksGalat(dohGalat)}` : '', `langsung: ${teksGalat(e)}`].filter(Boolean).join('; ')
    throw new Error(`gagal terhubung (${alasan})`)
  }
}

module.exports = { fetchAman, resolveDoH }
