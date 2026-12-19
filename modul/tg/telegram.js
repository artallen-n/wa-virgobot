// modul/tg/telegram.js — klien Telegram Bot API untuk .tg (helper murni, di-require modul/tg/index.js).
// Token TIDAK pernah dicetak ke log/pesan galat: semua URL dan pesan galat dibersihkan dulu.
// Permintaan lewat fetchAman (DoH) supaya tetap jalan saat DNS api.telegram.org diblokir.
const { fetchAman } = require('../_inti/jaringan')

const API_BASE = 'https://api.telegram.org'
const FILE_BASE = 'https://api.telegram.org/file'
const API_TIMEOUT_MS = 20000
const FILE_TIMEOUT_MS = 60000
const FILE_MAKS_BYTES = 20 * 1024 * 1024 // batas unduh file Bot API Telegram
const COBA_MAKS = 3
const JEDA_COBA_MS = 1200

const tidur = (ms) => new Promise((r) => setTimeout(r, ms))

function bersihkan(pesan, token) {
  let s = String(pesan == null ? '' : pesan)
  if (token) s = s.split(token).join('***')
  return s.replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot***')
}

function buatKlien(token, opts = {}) {
  const tokenBersih = String(token || '').trim()
  const ua = opts.userAgent || 'VirgoBot'
  const log = typeof opts.log === 'function' ? opts.log : () => {}
  if (!tokenBersih) throw new Error('TELEGRAM_BOT_TOKEN kosong')
  const akar = `${API_BASE}/bot${tokenBersih}`
  const dasarFile = `${FILE_BASE}/bot${tokenBersih}`

  const galat = (pesan, extra = {}) => {
    const e = new Error(bersihkan(pesan, tokenBersih))
    Object.assign(e, extra)
    return e
  }

  async function minta(url, what, o = {}) {
    let terakhir = null
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      let res
      try {
        res = await fetchAman(url, {
          headers: { Accept: 'application/json', 'User-Agent': ua, ...(o.headers || {}) },
          timeoutMs: o.timeoutMs || API_TIMEOUT_MS,
          keepAlive: true,
          idleMs: 15000,
          maxBytes: o.maxBytes,
        })
      } catch (e) {
        const alasan = /terlalu besar/i.test(String(e.message)) ? 'file terlalu besar' : String(e.message).split('\n')[0]
        terakhir = galat(`${what} gagal terhubung: ${alasan}`)
        if (coba < COBA_MAKS) {
          log(`⚠️ ${what} percobaan ${coba}/${COBA_MAKS}: ${terakhir.message}`)
          await tidur(JEDA_COBA_MS * coba)
          continue
        }
        throw terakhir
      }
      if (res.status === 429) {
        terakhir = galat(`${what} dibatasi Telegram (HTTP 429), coba lagi sebentar lagi.`)
        if (coba < COBA_MAKS) {
          log(`⚠️ ${what} HTTP 429, mencoba lagi`)
          await tidur(Math.min(5000, JEDA_COBA_MS * coba * 2))
          continue
        }
        throw terakhir
      }
      if (res.status >= 500) {
        terakhir = galat(`${what} gagal (HTTP ${res.status})`)
        if (coba < COBA_MAKS) {
          log(`⚠️ ${what} HTTP ${res.status}, mencoba lagi`)
          await tidur(JEDA_COBA_MS * coba)
          continue
        }
        throw terakhir
      }
      return res
    }
    throw terakhir || galat(`${what} gagal`)
  }

  async function panggil(method, params = {}) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) qs.set(k, String(v))
    const url = `${akar}/${method}${qs.toString() ? `?${qs}` : ''}`
    const res = await minta(url, `Telegram ${method}`)
    let j = null
    try { j = await res.json() } catch { throw galat(`Telegram ${method}: balasan bukan JSON (HTTP ${res.status})`) }
    if (!res.ok || !j || j.ok !== true) {
      const code = Number(j?.error_code) || res.status
      const desc = String(j?.description || `HTTP ${res.status}`)
      if (code === 401 || /unauthorized/i.test(desc)) {
        throw galat('Token bot Telegram ditolak, periksa TELEGRAM_BOT_TOKEN di start.bat/start.sh.', { code })
      }
      if (/STICKERSET_INVALID/i.test(desc)) {
        throw galat('Pack stiker Telegram tidak ditemukan atau tautannya salah.', { code, notFound: true })
      }
      if (code === 429) throw galat('Terlalu banyak permintaan ke Telegram, coba lagi sebentar lagi.', { code })
      throw galat(`Telegram ${method} gagal (HTTP ${code}): ${desc}`, { code })
    }
    return j.result
  }

  async function stickerSet(name) {
    const r = await panggil('getStickerSet', { name })
    const stickers = Array.isArray(r?.stickers) ? r.stickers : []
    if (!stickers.length) throw galat('Pack stiker Telegram kosong.')
    return {
      name: String(r.name || name),
      title: String(r.title || r.name || name),
      stickerType: String(r.sticker_type || 'regular'),
      stickers,
    }
  }

  async function filePath(fileId) {
    if (!fileId) throw galat('Stiker Telegram tidak punya file_id.')
    const r = await panggil('getFile', { file_id: fileId })
    if (!r || !r.file_path) throw galat('Telegram tidak memberi jalur file stiker.')
    return r
  }

  async function unduh(jalur, maxBytes = FILE_MAKS_BYTES) {
    const url = `${dasarFile}/${String(jalur).split('/').map(encodeURIComponent).join('/')}`
    const res = await minta(url, 'Unduh file Telegram', {
      timeoutMs: FILE_TIMEOUT_MS, maxBytes, headers: { Accept: '*/*' },
    })
    if (!res.ok) {
      throw galat(`Unduh file Telegram gagal (HTTP ${res.status})${res.status === 400 ? ': file mungkin sudah kedaluwarsa' : ''}`)
    }
    const buf = await res.buffer()
    if (!buf || !buf.length) throw galat('File Telegram kosong.')
    return buf
  }

  return { stickerSet, filePath, unduh }
}

module.exports = { buatKlien, bersihkan, FILE_MAKS_BYTES, COBA_MAKS }
