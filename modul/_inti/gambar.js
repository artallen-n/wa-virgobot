// modul/_inti/gambar.js — mesin pencarian gambar, Pixiv, dan Pinterest.
// Di-require langsung oleh virgobot.js (bukan modul perintah). core.X = fungsi/variabel milik file lain, dibaca saat dipakai.

const path = require('path')
const zlib = require('zlib')

module.exports = (core) => {
const { PIXIV_COOKIE, execFileP, fs, loadConf, log, rand } = core
// ===== Pencarian gambar =====

async function fetchImageBuffer(url, referer) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', ...(referer ? { Referer: referer } : {}) } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

function isLikelyRealImage(buf) {
  if (!buf || buf.length < 5000) return false
  const isJpeg = buf[0] === 0xFF && buf[1] === 0xD8
  const isPng = buf[0] === 0x89 && buf[1] === 0x50
  const isWebp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP'
  const isGif = buf.slice(0, 3).toString() === 'GIF'
  return isJpeg || isPng || isWebp || isGif
}

// Upgrade URL pinimg ke originals, fallback ke 736x/564x. Return buffer.
async function downloadPinimg(url, referer = 'https://www.pinterest.com/') {
  const mm = url.match(/^(https?:\/\/i\.pinimg\.com\/)(originals|736x|564x|474x|236x)(\/.+)$/)
  const candidates = []
  if (mm) {
    const [, host, curSize, path] = mm
    for (const s of ['originals', '736x', '564x', '474x', '236x']) {
      if (s === curSize) continue
      candidates.push(`${host}${s}${path}`)
    }
  }
  candidates.push(url)

  for (const u of candidates) {
    try {
      const buf = await fetchImageBuffer(u, referer)
      if (isLikelyRealImage(buf)) return buf
    } catch {}
  }
  throw new Error('Semua ukuran gambar gagal diunduh atau tidak valid')
}

// Pinterest: pakai search engine sebagai sumber utama.

// Bing Images pada halaman hasil yang dipilih acak, hanya mengambil gambar milik Pinterest
async function bingRandomPinterest(query) {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  const page = async (first) => {
    const res = await fetch(`https://www.bing.com/images/async?q=${encodeURIComponent(query + ' pinterest')}&first=${first}&count=35&mmasync=1`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    const rx = /murl&quot;:&quot;(https:\/\/i\.pinimg\.com\/[^&]+?)&quot;/g
    return [...new Set([...html.matchAll(rx)].map((m) => m[1]))]
  }
  const first = rand(1, 150)
  const urls = await page(first)
  log(`🎲 Pinterest Bing acak: mulai hasil ke-${first}, ${urls.length} gambar`)
  if (urls.length >= 5) return urls
  return [...new Set([...urls, ...await page(1)])] // halaman acak kosong: tambah dari halaman pertama
}

// Riwayat gambar terkirim per kata kunci (hilang saat bot dimatikan), supaya tidak berulang
const pinHistory = new Map()
const PIN_HISTORY_MAX = 200
const pinSeen = (query) => pinHistory.get(query.trim().toLowerCase()) || new Set()
function pinRemember(query, url) {
  const key = query.trim().toLowerCase()
  const set = pinSeen(query)
  set.add(url)
  if (set.size > PIN_HISTORY_MAX) set.delete(set.values().next().value)
  pinHistory.delete(key)
  pinHistory.set(key, set)
  if (pinHistory.size > 100) pinHistory.delete(pinHistory.keys().next().value)
}

async function bingPinterest(query) {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  const siteQuery = `site:pinterest.com ${query}`
  const res = await fetch(`https://www.bing.com/images/search?q=${encodeURIComponent(siteQuery)}&form=HDRSC2`, {
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const html = await res.text()
  const urls = new Set()
  const rx = /murl&quot;:&quot;(https:\/\/i\.pinimg\.com\/[^&]+?)&quot;/g
  let m
  while ((m = rx.exec(html)) !== null) urls.add(m[1].replace(/\\\//g, '/'))
  return [...urls]
}

async function googlePinterest(query) {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  const siteQuery = `site:pinterest.com ${query}`
  const res = await fetch(`https://www.google.com/search?q=${encodeURIComponent(siteQuery)}&tbm=isch&hl=en`, {
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const html = await res.text()
  const urls = new Set()
  const rx = /https:\/\/i\.pinimg\.com\/(?:originals|736x|564x|474x|236x)\/[a-f0-9\/]+\.(?:jpg|jpeg|png|webp)/gi
  let m
  while ((m = rx.exec(html)) !== null) urls.add(m[0])
  return [...urls]
}

async function pinterestDirect(query, count = 1) {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

  let cookieStr = ''; let csrf = ''
  try {
    const home = await fetch('https://www.pinterest.com/', {
      headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
      redirect: 'follow',
    })
    const sc = home.headers.getSetCookie?.() || []
    const parts = []
    for (const c of sc) {
      const pair = c.split(';')[0]
      parts.push(pair)
      if (pair.startsWith('csrftoken=')) csrf = pair.slice('csrftoken='.length)
    }
    cookieStr = parts.join('; ')
  } catch {}

  const headers = {
    'User-Agent': UA,
    'Accept': 'application/json, text/javascript, */*; q=0.01',
    'Accept-Language': 'en-US,en;q=0.9',
    'X-Requested-With': 'XMLHttpRequest',
    'X-Applied-Surface': 'unauth',
    'X-Pinterest-AppState': 'active',
    'X-Pinterest-Source-Url': '/search/pins/?q=' + query,
    'Referer': 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(query),
    ...(cookieStr ? { Cookie: cookieStr } : {}),
    ...(csrf ? { 'X-CSRFToken': csrf } : {}),
  }

  const tryEndpoint = async (endpoint) => {
    const data = JSON.stringify({ options: { query, scope: 'pins', page_size: 25 }, context: {} })
    const url = `https://www.pinterest.com/resource/${endpoint}/get/?source_url=${encodeURIComponent('/search/pins/?q=' + query)}&data=${encodeURIComponent(data)}&_=${Date.now()}`
    const res = await fetch(url, { headers })
    if (!res.ok) return null
    const json = await res.json()
    const results = json?.resource_response?.data?.results || []
    const urls = []
    for (const r of results) {
      const img = r?.images
      if (!img) continue
      const u = img.originals?.url || img['736x']?.url || img['564x']?.url
      if (u && /^https:\/\/i\.pinimg\.com\//.test(u)) urls.push(u)
    }
    return urls.length ? urls : null
  }

  for (const ep of ['SearchResource', 'BaseSearchResource']) {
    try { const u = await tryEndpoint(ep); if (u) return u } catch {}
  }

  try {
    const res = await fetch(`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`, {
      headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
    })
    if (!res.ok) return []
    const html = await res.text()
    const rx = /https:\/\/i\.pinimg\.com\/(originals|736x|564x|474x|236x)\/([a-f0-9\/]+\.(?:jpg|jpeg|png|webp))/gi
    const byHash = new Map()
    const prio = { originals: 5, '736x': 4, '564x': 3, '474x': 2, '236x': 1 }
    let m
    while ((m = rx.exec(html)) !== null) {
      const [, sz, hash] = m
      if (hash.replace(/[^a-f0-9]/gi, '').length < 16) continue
      const p = prio[sz] || 0
      const prev = byHash.get(hash)
      if (!prev || prev.priority < p) byHash.set(hash, { url: m[0], priority: p })
    }
    // Hasil halaman HTML yang sangat sedikit biasanya hanya gambar hiasan (mis. gradasi), jadi diabaikan
    if (byHash.size < 5) { log(`⚠️ Pinterest direct: hanya ${byHash.size} gambar dari halaman, diabaikan`); return [] }
    return [...byHash.values()].map((v) => v.url)
  } catch {}

  return []
}

// Pencarian lewat gallery-dl: hanya mengambil daftar alamat gambar (-g), tanpa mengunduh
function parseGdlPinUrls(stdout) {
  const urls = String(stdout).split(/\r?\n/).map((l) => l.trim())
    .filter((l) => /^https:\/\/i\.pinimg\.com\/\S+\.(jpg|jpeg|png|webp)$/i.test(l))
  return [...new Set(urls)]
}
async function galleryDlPinterest(query, limit = 25) {
  const url = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`
  try {
    const { stdout } = await execFileP('gallery-dl', ['-g', '--range', `1-${limit}`, url], { timeout: 90000, maxBuffer: 4 * 1024 * 1024 })
    return parseGdlPinUrls(stdout)
  } catch (e) {
    const urls = parseGdlPinUrls(e.stdout || '') // pakai hasil yang sempat keluar
    if (urls.length) return urls
    throw new Error(e.code === 'ENOENT' ? 'gallery-dl belum terpasang'
      : e.killed ? 'waktu habis'
      : String(e.stderr || e.message).trim().split('\n').pop().slice(0, 200))
  }
}

async function pinterestSearch(query, count = 1) {
  const seenUrls = pinSeen(query)
  const sources = [
    ['Bing acak', () => bingRandomPinterest(query)],
    ['Bing', () => bingPinterest(query)],
    ['Pinterest direct', () => pinterestDirect(query, count)],
    ['Google', () => googlePinterest(query)],
    // Opsi terakhir. Jangkauannya baru diperlebar (maks. 100) kalau sudah banyak yang pernah dikirim.
    ['gallery-dl', () => galleryDlPinterest(query, Math.min(100, 25 + seenUrls.size))],
  ]

  const collected = new Set()
  const repeats = new Set()
  for (const [name, fn] of sources) {
    try {
      const urls = await fn()
      if (urls && urls.length) {
        for (const u of urls) (seenUrls.has(u) ? repeats : collected).add(u)
        log(`✅ Pinterest ${name}: ${urls.length} URL (${collected.size} belum pernah dikirim)`)
        if (collected.size >= count * 5) break
      }
    } catch (e) {
      log(`Pinterest ${name} gagal: ${e.message.split('\n')[0]}`)
    }
  }

  const pool = collected.size ? collected : repeats // semua sudah pernah dikirim: boleh berulang
  if (!pool.size) throw new Error('Tidak ada gambar ditemukan di semua sumber Pinterest')
  return core.shuffle([...pool]).slice(0, count)
}

// Pixiv: AJAX search, buang hasil AI (aiType 2) kecuali pixiv_tampilkan_ai = ya.
// Mode r18 hanya R-18 (xRestrict > 0); mode safe/all disaring SFW (xRestrict === 0).
async function tryPixivPage(query, page, mode, { tampilkanAi = false } = {}) {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  const encoded = encodeURIComponent(query)
  const apiUrl = `https://www.pixiv.net/ajax/search/artworks/${encoded}` +
    `?word=${encoded}&order=date_d&mode=${mode}&p=${page}&s_mode=s_tag_full&type=all&lang=en`
  const res = await fetch(apiUrl, {
    headers: {
      'User-Agent': UA,
      'Accept': 'application/json',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': `https://www.pixiv.net/en/tags/${encoded}/artworks`,
      ...(PIXIV_COOKIE ? { Cookie: PIXIV_COOKIE } : {}),
    },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  // Header x-userid dari Pixiv: 0/kosong = tidak login (hanya status, nilainya tidak dicatat)
  const uidHeader = res.headers.get('x-userid')
  const loginStat = uidHeader === null ? 'tidak diketahui' : (uidHeader && uidHeader !== '0' ? 'ya' : 'TIDAK')
  const json = await res.json()
  if (json.error) throw new Error(json.message || 'error')
  const list = json?.body?.illustManga?.data || json?.body?.illust?.data || []
  const valid = list.filter((i) => i?.id)
  // aiType 2 = ilustrasi hasil AI generated; dibuang kecuali pixiv_tampilkan_ai = ya
  const noAi = tampilkanAi ? valid : valid.filter((i) => i.aiType !== 2)
  if (!tampilkanAi && valid.length !== noAi.length) log(`🤖 Dibuang ${valid.length - noAi.length} hasil AI di halaman ${page}`)
  const items = noAi.map((i) => ({
    id: String(i.id), title: i.title || '', xRestrict: i.xRestrict || 0,
    illustType: Number(i.illustType) || 0,
  }))
  // Diagnostik (tanpa nilai cookie): sebaran xRestrict hasil API untuk mode ini
  const r18n = items.filter((i) => i.xRestrict > 0).length
  log(`🔎 Pixiv API p${page} mode=${mode} cookie=${PIXIV_COOKIE ? 'ada' : 'kosong'} login=${loginStat}: mentah ${valid.length}, ${tampilkanAi ? 'semua' : 'non-AI'} ${items.length}, R-18 ${r18n}, SFW ${items.length - r18n}`)
  // Mode r18 hanya boleh mengembalikan karya R-18 (xRestrict > 0); mode lain hanya SFW agar R-18 tidak lolos saat .nsfw off
  return mode === 'r18' ? items.filter((i) => i.xRestrict > 0) : items.filter((i) => i.xRestrict === 0)
}

// Diagnostik sekali jalan saat R-18 kosong. Hanya mencetak status, tidak pernah mencetak isi cookie.
async function pixivDiagnose(query) {
  try {
    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    const c = PIXIV_COOKIE
    log(`🩺 Cookie: panjang ${c.length}, PHPSESSID ${/PHPSESSID=/.test(c) ? 'ada' : 'TIDAK ADA'}, kutip/spasi/baris baru di tepi ${/^["'\s]|["'\s]$|[\r\n]/.test(c) ? 'ADA (periksa start.sh)' : 'tidak ada'}`)
    const encoded = encodeURIComponent(query)
    const url = `https://www.pixiv.net/ajax/search/artworks/${encoded}?word=${encoded}&order=date_d&mode=r18&p=1&s_mode=s_tag_full&type=all&lang=en`
    const get = async (withCookie) => {
      const res = await core.withTimeout(fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json', Referer: `https://www.pixiv.net/en/tags/${encoded}/artworks`, ...(withCookie && c ? { Cookie: c } : {}) },
      }), 15000, 'Diagnostik Pixiv')
      const j = await res.json().catch(() => null)
      const list = (j?.body?.illustManga?.data || j?.body?.illust?.data || []).filter((i) => i?.id)
      return { status: res.status, ids: list.map((i) => String(i.id)), r18: list.filter((i) => i.xRestrict > 0).length }
    }
    const a = await get(true)
    const b = await get(false)
    const sama = a.ids.length > 0 && a.ids.join() === b.ids.join()
    log(`🩺 Dengan cookie: HTTP ${a.status}, ${a.ids.length} hasil, R-18 ${a.r18} | Tanpa cookie: HTTP ${b.status}, ${b.ids.length} hasil, R-18 ${b.r18} | hasil sama persis: ${sama ? 'YA (cookie tidak berpengaruh)' : 'tidak'}`)
    const page = await core.withTimeout(fetch('https://www.pixiv.net/', {
      headers: { 'User-Agent': UA, Accept: 'text/html', ...(c ? { Cookie: c } : {}) },
    }), 15000, 'Diagnostik beranda Pixiv')
    const html = await page.text()
    const st = /"userData":null/.test(html) ? 'TIDAK LOGIN' : /"userData":\{/.test(html) ? 'login' : 'tidak terbaca'
    log(`🩺 Beranda Pixiv: HTTP ${page.status}, status login: ${st}`)
  } catch (e) { log(`🩺 Diagnostik gagal: ${e.message.split('\n')[0]}`) }
}

async function pixivSearch(query, count = 1, nsfwOpt) {
  const nsfw = typeof nsfwOpt === 'boolean' ? nsfwOpt : !!core.nsfwAktif()
  const tampilkanAi = core.PENGATURAN?.v?.pixiv_tampilkan_ai === true

  if (nsfw && !PIXIV_COOKIE) log('⚠️ NSFW aktif tapi PIXIV_COOKIE kosong, hasil R-18 tidak akan muncul')

  const startPage = Math.floor(Math.random() * 10) + 1
  const pagesToTry = [...new Set([startPage, 1, 2])]
  const ambil = async (modes) => {
    for (const mode of modes) {
      for (const page of pagesToTry) {
        try {
          const items = await tryPixivPage(query, page, mode, { tampilkanAi })
          if (items.length) {
            log(`✅ Pixiv (page ${page}, mode ${mode}): ${items.length}`)
            return items
          }
        } catch (e) {
          log(`Pixiv p${page} m${mode}: ${e.message.split('\n')[0]}`)
        }
      }
    }
    return []
  }

  if (!nsfw) {
    const items = await ambil(['safe', 'all'])
    if (items.length) return core.shuffle(items).slice(0, count)
    throw new Error('Tidak ada ilustrasi ditemukan di Pixiv (semua halaman sudah dicoba)')
  }

  // NSFW aktif: campur acak hasil SFW dan R-18 (bukan hanya R-18)
  const sfw = await ambil(['safe', 'all'])
  const r18 = await ambil(['r18'])
  if (!sfw.length && !r18.length) {
    await pixivDiagnose(query)
    throw new Error('Tidak ada ilustrasi ditemukan di Pixiv (SFW maupun R-18). Cek cookie PIXIV_COOKIE masih berlaku.')
  }
  const seen = new Set()
  const gabung = []
  for (const it of [...sfw, ...r18]) {
    if (seen.has(it.id)) continue
    seen.add(it.id)
    gabung.push(it)
  }
  let pick
  if (count >= 2 && sfw.length && r18.length) {
    // Pastikan pilihan berisi campuran SFW dan R-18 saat meminta lebih dari satu
    const a = core.shuffle(sfw)[0]
    const b = core.shuffle(r18)[0]
    const sisa = core.shuffle(gabung.filter((i) => i.id !== a.id && i.id !== b.id)).slice(0, Math.max(0, count - 2))
    pick = core.shuffle([a, b, ...sisa])
  } else {
    pick = core.shuffle(gabung).slice(0, count)
  }
  log(`🎲 Pixiv campuran: ${sfw.length} SFW, ${r18.length} R-18`)
  return pick
}
async function fetchPixivImage(id) {
  for (const host of ['pixiv.re', 'pixiv.cat']) {
    try {
      const res = await fetch(`https://${host}/${id}.jpg`, { headers: { 'User-Agent': 'Mozilla/5.0' } })
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer())
        if (isLikelyRealImage(buf)) return buf
      }
    } catch {}
  }
  const metaRes = await fetch(`https://www.pixiv.net/ajax/illust/${id}/pages`, {
    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.pixiv.net/', ...(PIXIV_COOKIE ? { Cookie: PIXIV_COOKIE } : {}) },
  })
  if (!metaRes.ok) throw new Error(`Gagal metadata: HTTP ${metaRes.status}`)
  const meta = await metaRes.json()
  const pageUrl = meta?.body?.[0]?.urls?.regular || meta?.body?.[0]?.urls?.original
  if (!pageUrl) throw new Error('URL gambar tidak ditemukan')
  return fetchImageBuffer(pageUrl, 'https://www.pixiv.net/')
}

// ===== Ugoira Pixiv (animasi) =====
// Baca entri zip ugoira tanpa pustaka luar: hanya metode simpan (0) dan deflate (8).
function readZipEntries(buf, maxTotal) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('zip ugoira tidak valid')
  const min = Math.max(0, buf.length - 65557)
  let eocd = -1
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('zip ugoira tidak valid')
  const total = buf.readUInt16LE(eocd + 10)
  const cdSize = buf.readUInt32LE(eocd + 12)
  const cdOff = buf.readUInt32LE(eocd + 16)
  if (total > 10000) throw new Error('zip ugoira berisi terlalu banyak berkas')
  if (cdOff + cdSize > buf.length) throw new Error('zip ugoira rusak')
  const entries = []
  let p = cdOff
  let totalOut = 0
  for (let i = 0; i < total; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip ugoira rusak')
    const flags = buf.readUInt16LE(p + 8)
    const method = buf.readUInt16LE(p + 10)
    const compSize = buf.readUInt32LE(p + 20)
    const uncompSize = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const localOff = buf.readUInt32LE(p + 42)
    if (p + 46 + nameLen + extraLen + commentLen > buf.length) throw new Error('zip ugoira rusak')
    const name = buf.slice(p + 46, p + 46 + nameLen).toString('utf8').replace(/\\/g, '/')
    p += 46 + nameLen + extraLen + commentLen
    if (!name || name.endsWith('/')) continue
    if (flags & 1) throw new Error('zip ugoira terenkripsi')
    if (compSize === 0xFFFFFFFF || uncompSize === 0xFFFFFFFF || localOff === 0xFFFFFFFF) throw new Error('zip64 ugoira tidak didukung')
    if (totalOut + uncompSize > maxTotal) throw new Error('video ugoira terlalu besar')
    if (localOff + 30 > buf.length || buf.readUInt32LE(localOff) !== 0x04034b50) throw new Error('zip ugoira rusak')
    const dataStart = localOff + 30 + buf.readUInt16LE(localOff + 26) + buf.readUInt16LE(localOff + 28)
    if (dataStart + compSize > buf.length) throw new Error('zip ugoira rusak')
    const raw = buf.slice(dataStart, dataStart + compSize)
    let data
    if (method === 0) data = Buffer.from(raw)
    else if (method === 8) {
      try { data = zlib.inflateRawSync(raw, { maxOutputLength: Math.max(1, maxTotal - totalOut) }) }
      catch { throw new Error('gagal membuka frame ugoira') }
    } else throw new Error('kompresi zip ugoira tidak didukung')
    if (data.length > maxTotal - totalOut) throw new Error('video ugoira terlalu besar')
    totalOut += data.length
    entries.push({ name, data })
  }
  return entries
}

async function fetchPixivUgoiraMeta(id) {
  const res = await core.withTimeout(fetch(`https://www.pixiv.net/ajax/illust/${id}/ugoira_meta`, {
    headers: {
      'User-Agent': 'Mozilla/5.0', Accept: 'application/json',
      Referer: `https://www.pixiv.net/artworks/${id}`,
      ...(PIXIV_COOKIE ? { Cookie: PIXIV_COOKIE } : {}),
    },
  }), 20000, 'Metadata ugoira Pixiv')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (json?.error || !json?.body) throw new Error('metadata ugoira tidak tersedia')
  const zipUrl = String(json.body.originalSrc || json.body.src || '')
  if (!/^https:\/\/(?:[\w.-]+\.)?pximg\.net\//i.test(zipUrl)) throw new Error('URL ugoira tidak valid')
  const frames = (Array.isArray(json.body.frames) ? json.body.frames : [])
    .map((f) => ({ file: String(f?.file || ''), delay: Math.max(10, Math.min(10000, Math.round(Number(f?.delay) || 100))) }))
    .filter((f) => f.file)
  return { zipUrl, frames, mime: String(json.body.mime_type || 'image/jpeg') }
}

// Unduh zip ugoira, ekstrak frame, lalu rakit jadi MP4 H.264 (30 fps) di outFile.
async function fetchPixivUgoira(id, outFile) {
  const meta = await fetchPixivUgoiraMeta(id)
  const maxBytes = core.MAX_VIDEO_MB * 1024 * 1024
  const res = await core.withTimeout(fetch(meta.zipUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Referer: `https://www.pixiv.net/artworks/${id}`,
      ...(PIXIV_COOKIE ? { Cookie: PIXIV_COOKIE } : {}),
    },
  }), core.DL_TIMEOUT_MS, 'Unduh ugoira Pixiv')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const len = Number(res.headers.get('content-length') || 0)
  if (len > maxBytes) { try { await res.body?.cancel() } catch {}; throw new Error('video ugoira terlalu besar') }
  const zip = Buffer.from(await res.arrayBuffer())
  if (zip.length > maxBytes) throw new Error('video ugoira terlalu besar')
  const entries = readZipEntries(zip, maxBytes)
  const byName = new Map()
  const byBase = new Map()
  for (const e of entries) {
    const full = e.name.toLowerCase()
    const base = full.split('/').pop()
    byName.set(full, e)
    if (!byBase.has(base)) byBase.set(base, e)
  }
  let frames
  if (meta.frames.length) {
    frames = meta.frames.map((f) => {
      const full = f.file.replace(/\\/g, '/').toLowerCase()
      return { delay: f.delay, entry: byName.get(full) || byBase.get(full.split('/').pop()) }
    }).filter((f) => f.entry)
  } else {
    frames = entries
      .filter((e) => /\.(jpe?g|png|webp|gif)$/i.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
      .map((entry) => ({ entry, delay: 100 }))
  }
  if (!frames.length) throw new Error('frame ugoira tidak ditemukan')
  if (meta.frames.length && frames.length < meta.frames.length) log(`⚠️ Ugoira ${id}: ${meta.frames.length - frames.length} frame tidak ada di zip, dilewati`)

  const FPS = 30
  const counts = frames.map((f) => Math.max(1, Math.round((f.delay * FPS) / 1000)))
  const totalFrames = counts.reduce((a, b) => a + b, 0)
  if (totalFrames > 3000) throw new Error('durasi ugoira terlalu panjang')
  const extMime = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }
  const extFile = (frames[0].entry.name.match(/\.(jpe?g|png|webp|gif)$/i) || [])[1]
  const ext = extMime[meta.mime.toLowerCase()] || (extFile ? extFile.toLowerCase().replace('jpeg', 'jpg') : 'jpg')
  const durationMs = frames.reduce((a, f) => a + f.delay, 0)
  const workDir = `${outFile}.frames`
  try {
    fs.mkdirSync(workDir, { recursive: true })
    let n = 0
    for (let i = 0; i < frames.length; i++) {
      for (let k = 0; k < counts[i]; k++) {
        fs.writeFileSync(path.join(workDir, `frame_${String(n).padStart(6, '0')}.${ext}`), frames[i].entry.data)
        n++
      }
    }
    const pattern = path.resolve(workDir, `frame_%06d.${ext}`).replace(/\\/g, '/')
    await execFileP('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-framerate', String(FPS), '-start_number', '0', '-i', pattern,
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-movflags', '+faststart', '-an', outFile,
    ], { timeout: core.FFMPEG_TIMEOUT_MS })
    if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 1024) throw new Error('video ugoira kosong atau rusak')
    if (fs.statSync(outFile).size > maxBytes) throw new Error('video ugoira terlalu besar')
    log(`🎞️ Ugoira ${id}: ${frames.length} frame (${durationMs} ms) jadi video`)
    return { frames: frames.length, durationMs }
  } catch (e) {
    fs.rmSync(outFile, { force: true })
    throw e
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true })
  }
}


// ===== Helper tautan Pixiv dan Pinterest =====
function isPixivHost(url) {
  try { const h = new URL(url).hostname.toLowerCase(); return h === 'pixiv.net' || h === 'www.pixiv.net' }
  catch { return false }
}
function extractPixivId(url) {
  if (!isPixivHost(url)) return null
  try {
    const u = new URL(url)
    const m = u.pathname.match(/^\/(?:en\/)?artworks\/(\d+)(?:\/|$)/) ||
      u.pathname.match(/^\/i\/(\d+)(?:\/|$)/) ||
      (u.pathname.endsWith('/member_illust.php') ? u.search.match(/[?&]illust_id=(\d+)/) : null)
    return m ? m[1] : null
  } catch { return null }
}
async function fetchPixivLinkMetadata(id) {
  const res = await core.withTimeout(fetch(`https://www.pixiv.net/ajax/illust/${id}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0', Accept: 'application/json',
      Referer: `https://www.pixiv.net/artworks/${id}`,
      ...(PIXIV_COOKIE ? { Cookie: PIXIV_COOKIE } : {}),
    },
  }), 20000, 'Metadata Pixiv')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (json?.error || !json?.body) throw new Error('metadata tidak tersedia')
  const aiType = Number(json.body.illustAiType ?? json.body.aiType ?? 0)
  const illustType = Number(json.body.illustType)
  return {
    xRestrict: Number(json.body.xRestrict),
    pageCount: Math.max(1, Number(json.body.pageCount) || 1),
    title: String(json.body.title || ''),
    isAi: aiType === 2,
    isUgoira: illustType === 2 || String(json.body.type || '').toLowerCase() === 'ugoira',
  }
}
// Daftar domain Pinterest sah (termasuk domain regional); subdomain (jp., id., br., dst.) diterima lewat endsWith
const PINTEREST_HOSTS = [
  'pin.it', 'pinterest.com',
  'pinterest.at', 'pinterest.ca', 'pinterest.ch', 'pinterest.cl', 'pinterest.co.kr', 'pinterest.co.nz',
  'pinterest.co.uk', 'pinterest.co.jp', 'pinterest.com.au', 'pinterest.com.mx', 'pinterest.de',
  'pinterest.dk', 'pinterest.es', 'pinterest.fr', 'pinterest.ie', 'pinterest.it', 'pinterest.jp',
  'pinterest.nz', 'pinterest.ph', 'pinterest.pt', 'pinterest.ru', 'pinterest.se',
]
function isPinterestHost(url) {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    const h = u.hostname.toLowerCase()
    return PINTEREST_HOSTS.some((d) => h === d || h.endsWith('.' + d))
  } catch { return false }
}
function pinterestPinId(url) {
  try {
    const u = new URL(url)
    if (!isPinterestHost(url) || u.hostname.toLowerCase().endsWith('pin.it')) return null
    const m = u.pathname.match(/^\/pin\/(?:[^/]*--)?(\d+)(?:\/|$)/)
    return m ? m[1] : null
  } catch { return null }
}
async function resolvePinterestShortLink(url) {
  let current = url
  for (let i = 0; i <= 5; i++) {
    if (!core.isAllowedUrl(current, PINTEREST_HOSTS) || !isPinterestHost(current)) throw new Error('domain redirect tidak diizinkan')
    const res = await core.withTimeout(fetch(current, {
      method: 'GET', redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html' },
    }), 12000, 'Redirect Pinterest')
    if (res.status >= 300 && res.status < 400) {
      if (i === 5) { try { await res.body?.cancel() } catch {}; throw new Error('redirect melebihi 5 langkah') }
      const loc = res.headers.get('location')
      try { await res.body?.cancel() } catch {}
      if (!loc) throw new Error('redirect tanpa tujuan')
      const next = new URL(loc, current).toString()
      if (!core.isAllowedUrl(next, PINTEREST_HOSTS) || !isPinterestHost(next)) throw new Error('redirect ke domain lain ditolak')
      current = next
      continue
    }
    try { await res.body?.cancel() } catch {}
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return current
  }
  throw new Error('redirect melebihi 5 langkah')
}
function decodeHtmlAttr(s) {
  return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\\u002F/g, '/')
}
// Cari data pin sendiri di JSON bawaan halaman (__PWS_*), supaya video "pin terkait" tidak salah ambil.
function findPinNode(root, pinId) {
  let budget = 200000
  const walk = (n, depth) => {
    if (!n || typeof n !== 'object' || depth > 10 || budget-- < 0) return null
    if (!Array.isArray(n)) {
      const hit = n[pinId]
      if (hit && typeof hit === 'object' && (hit.videos || hit.images || hit.story_pin_data)) return hit
      if (String(n.id) === pinId && (n.videos || n.images || n.story_pin_data)) return n
    }
    for (const k of Array.isArray(n) ? n.keys() : Object.keys(n)) {
      const r = walk(n[k], depth + 1)
      if (r) return r
    }
    return null
  }
  return walk(root, 0)
}
// Pilih URL video terbaik dari video_list: mp4 dulu (resolusi terbesar <= 1280), lalu HLS (m3u8).
function pickPinVideoUrl(videoList) {
  const items = Object.values(videoList || {}).filter((v) => v && typeof v.url === 'string' && /^https:\/\/[\w.-]*pinimg\.com\//i.test(v.url))
  const area = (v) => (Number(v.width) || 0) * (Number(v.height) || 0)
  const mp4 = items.filter((v) => /\.mp4(?:[?#]|$)/i.test(v.url)).sort((a, b) => area(b) - area(a))
  const ok = mp4.find((v) => Math.max(Number(v.width) || 0, Number(v.height) || 0) <= 1280) || mp4[mp4.length - 1]
  if (ok) return ok.url
  const hls = items.find((v) => /\.m3u8(?:[?#]|$)/i.test(v.url))
  return hls ? hls.url : null
}
// Ambil URL video milik pin ini saja: meta tag dulu (khusus pin), lalu JSON data pin itu sendiri.
function extractPinVideoUrl(html, pinId) {
  const meta = (names) => {
    for (const n of names) {
      const rx = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]+content=["']([^"']+)`, 'i')
      const rx2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${n}["']`, 'i')
      const v = (html.match(rx) || html.match(rx2) || [])[1]
      if (v) { const u = decodeHtmlAttr(v); if (/^https:\/\/[\w.-]*pinimg\.com\/.+\.(?:mp4|m3u8)(?:[?#]|$)/i.test(u)) return u }
    }
    return null
  }
  const fromMeta = meta(['og:video', 'og:video:url', 'og:video:secure_url', 'twitter:player:stream'])
  if (fromMeta) return fromMeta
  const scripts = html.matchAll(/<script[^>]+type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)
  for (const sc of scripts) {
    if (!sc[1].includes(pinId)) continue
    let data
    try { data = JSON.parse(sc[1]) } catch { continue }
    const node = findPinNode(data, pinId)
    if (!node) continue
    const direct = pickPinVideoUrl(node.videos?.video_list)
    if (direct) return direct
    const pages = node.story_pin_data?.pages || []
    for (const pg of pages) for (const b of pg.blocks || []) {
      const u = pickPinVideoUrl(b.video?.video_list)
      if (u) return u
    }
  }
  return null
}
// Halaman pin + pemeriksaan identitas. Mengembalikan HTML.
async function loadPinterestHtml(pinUrl, pinId) {
  const res = await core.withTimeout(fetch(pinUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36', Accept: 'text/html' },
  }), 20000, 'Halaman Pinterest')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const finalUrl = res.url || pinUrl
  if (!core.isAllowedUrl(finalUrl, PINTEREST_HOSTS) || !isPinterestHost(finalUrl)) throw new Error('halaman dialihkan ke domain lain')
  const html = await res.text()
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1] ||
    html.match(/<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)/i)?.[1]
  const canonicalId = canonical ? pinterestPinId(decodeHtmlAttr(canonical)) : null
  const finalId = pinterestPinId(finalUrl)
  if ((canonicalId !== pinId && finalId !== pinId) || !html.includes(pinId)) {
    throw new Error('identitas pin tidak cocok')
  }
  return html
}
// Hasil: { video: false, imageUrl } untuk pin gambar, atau { video: true, videoUrl|null, imageUrl|null, weak } untuk pin video.
// weak = true bila "video" hanya ditebak dari isi halaman (bisa salah karena pin terkait); pemanggil boleh jatuh ke gambar.
async function fetchPinterestPinPage(pinUrl, pinId) {
  const html = await loadPinterestHtml(pinUrl, pinId)
  let imageUrl = null
  const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
  if (og) imageUrl = decodeHtmlAttr(og[1])
  if (imageUrl && (!/^https:\/\/i\.pinimg\.com\//i.test(imageUrl) || /placeholder|blank|avatars/i.test(imageUrl) || /\/236x\//i.test(imageUrl))) imageUrl = null
  const videoUrl = extractPinVideoUrl(html, pinId)
  if (videoUrl) return { video: true, videoUrl, imageUrl, weak: false }
  if (/<video\b|property=["']og:type["'][^>]*content=["']video|"video_list"\s*:/i.test(html) || (imageUrl && /\.(?:gif|mp4)(?:[?#]|$)/i.test(imageUrl))) {
    return { video: true, videoUrl: null, imageUrl, weak: true }
  }
  if (!imageUrl) throw new Error('URL gambar pin tidak ditemukan')
  return { video: false, imageUrl }
}
// Ubah link Pinterest apa pun (pin.it, domain regional, slug, query) menjadi https://www.pinterest.com/pin/<id>/
async function normalizePinterestPinUrl(url) {
  if (!isPinterestHost(url)) throw new Error('bukan link Pinterest')
  let cur = url
  if (new URL(cur).hostname.toLowerCase().endsWith('pin.it')) cur = await resolvePinterestShortLink(cur)
  const id = pinterestPinId(cur)
  if (!id) throw new Error('pin tidak ditemukan')
  return `https://www.pinterest.com/pin/${id}/`
}
// Cadangan tanpa yt-dlp: ambil mp4 (atau HLS lewat ffmpeg) langsung dari URL video di halaman pin.
async function downloadPinterestVideoDirect(pinUrl, outFile) {
  const pinId = pinterestPinId(pinUrl)
  if (!pinId) throw new Error('pin tidak ditemukan')
  const page = await fetchPinterestPinPage(pinUrl, pinId)
  if (!page.videoUrl) throw new Error('URL video pin tidak ditemukan')
  if (!/^https:\/\/[\w.-]*pinimg\.com\//i.test(page.videoUrl)) throw new Error('URL video tidak valid')
  const maxBytes = core.MAX_VIDEO_MB * 1024 * 1024
  if (/\.m3u8(?:[?#]|$)/i.test(page.videoUrl)) {
    await execFileP('ffmpeg', ['-y', '-loglevel', 'error', '-i', page.videoUrl, '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-fs', String(maxBytes), outFile], { timeout: core.DL_TIMEOUT_MS })
  } else {
    const res = await core.withTimeout(fetch(page.videoUrl, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.pinterest.com/' } }), 30000, 'Unduh video pin')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const len = Number(res.headers.get('content-length') || 0)
    if (len > maxBytes) { try { await res.body?.cancel() } catch {}; throw new Error('video terlalu besar') }
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > maxBytes) throw new Error('video terlalu besar')
    fs.writeFileSync(outFile, buf)
  }
  if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 10 * 1024) { fs.rmSync(outFile, { force: true }); throw new Error('video pin kosong atau rusak') }
}
async function downloadPinterestPinImage(url, pinUrl, prefix) {
  if (!/^https:\/\/i\.pinimg\.com\//i.test(url) || /placeholder|blank|avatars/i.test(url) || /\/236x\//i.test(url)) {
    throw new Error('URL gambar tidak valid')
  }
  const buf = await core.withTimeout(downloadPinimg(url, pinUrl), 30000, 'Unduh gambar pin')
  if (!buf || buf.length < 20 * 1024) throw new Error('gambar terlalu kecil')
  if (buf.length > core.MAX_PHOTO_MB * 1024 * 1024) throw new Error('gambar terlalu besar')
  const file = `tmp/${prefix}_pin_image`
  try {
    fs.writeFileSync(file, buf)
    const info = await core.probeVideoInfo(file)
    const longest = Math.max(info.width, info.height)
    if (longest < 300) throw new Error('resolusi gambar terlalu kecil')
    if (longest < 450 && Math.min(info.width, info.height) / longest >= 0.85) throw new Error('gambar persegi kecil ditolak')
    return buf
  } finally { fs.rmSync(file, { force: true }) }
}

return { fetchImageBuffer, downloadPinimg, pinRemember, pinterestSearch, pixivSearch, fetchPixivImage, fetchPixivUgoira, fetchPixivUgoiraMeta, isPixivHost, extractPixivId, fetchPixivLinkMetadata, PINTEREST_HOSTS, isPinterestHost, pinterestPinId, resolvePinterestShortLink, fetchPinterestPinPage, downloadPinterestPinImage, normalizePinterestPinUrl, downloadPinterestVideoDirect, extractPinVideoUrl }
}
