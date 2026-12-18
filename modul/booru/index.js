// modul/booru/index.js — Pencarian gambar Danbooru & Gelbooru (.danbooru, .gelbooru)
// API key & username/user_id dibaca dari PENGATURAN.v (env start.bat/start.sh: DANBOORU_USERNAME/DANBOORU_API_KEY, GELBOORU_USER_ID/GELBOORU_API_KEY).
// Hasil dewasa hanya ditampilkan bila .nsfw aktif untuk chat terkait (config.json: nsfwPixiv bawaan / nsfwGroups per grup). Tag yang dikecualikan diatur di pengaturan.ini [gambar] booru_exclude_tag.
// Koneksi lewat _inti/jaringan.js (DoH) supaya tetap jalan saat domain diblokir DNS ISP.

const fs = require('fs')
const { fetchAman } = require('../_inti/jaringan')

module.exports = (api) => {
  const core = api.core
  const P = () => core.PENGATURAN.v
  const POOL = 100 // jumlah post yang diambil sekali panggil (disaring lalu dipilih acak)
  const COBA_MAKS = 4 // percobaan ulang permintaan API/gambar booru
  const JEDA_COBA_MS = 300
  const IDLE_API_MS = 12000 // koneksi/permintaan API tanpa kemajuan dianggap macet
  const IDLE_GAMBAR_MS = 10000 // koneksi/transfer gambar tanpa kemajuan dianggap macet
  const PARALEL_GAMBAR = 4 // potongan paralel (HTTP Range) untuk gambar booru
  const UKURAN_POTONGAN = 256 * 1024
  const BATAS_ASLI_BYTES = 2 * 1024 * 1024 // gambar asli di atas ini langsung pakai versi sampel/preview bila ada
  const JATAH_ASLI_MS = 18000 // batas waktu mencoba gambar asli sebelum beralih ke versi sampel/preview

  const tunggu = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const bisaDiulang = (status) => status === 408 || status === 425 || status === 429 || status >= 500
  const errTerlaluBesar = (maxBytes) => {
    const e = new Error(`Gambar terlalu besar (lebih dari ${Math.round(maxBytes / 1048576)} MB).`)
    e.terlaluBesar = true
    return e
  }

  const parseExclude = (raw) => [...new Set(String(raw || '').split(/[,\n]+/).map((t) => t.trim().toLowerCase().replace(/^-+/, '')).filter(Boolean))]

  // Nama rating diseragamkan: general/sensitive/questionable/explicit (singkatan g/s/q/e diterima).
  const RATING = { g: 'general', general: 'general', s: 'sensitive', sensitive: 'sensitive', q: 'questionable', questionable: 'questionable', e: 'explicit', explicit: 'explicit' }
  const RATING_DAN = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' }
  const ratingOf = (r) => RATING[String(r || '').trim().toLowerCase()] || null

  // Pecah argumen menjadi daftar tag + (paling banyak satu) rating. Koma dan spasi sama-sama pemisah.
  // Contoh: "1girl,blue_archive,rating:general" -> { tags: ['1girl', 'blue_archive'], rating: 'general' }
  const parseQuery = (raw) => {
    const tokens = String(raw || '').trim().split(/[\s,]+/).filter(Boolean)
    const tags = []
    const ratings = []
    for (const tok of tokens) {
      const m = tok.match(/^rating:(.+)$/i)
      if (m) {
        const r = RATING[m[1].toLowerCase()]
        if (!r) return { error: `rating "${m[1]}" tidak dikenal (pakai rating:general / sensitive / questionable / explicit)` }
        if (!ratings.includes(r)) ratings.push(r)
        continue
      }
      const t = tok.toLowerCase()
      if (!tags.includes(t)) tags.push(t)
    }
    if (ratings.length > 1) return { error: `pilih satu rating saja (diberikan: ${ratings.join(', ')})` }
    return { tags, rating: ratings[0] || null }
  }

  // Gelbooru: terima nilai env yang bersih atau tempelan ("KEY&user_id=123", "api_key=KEY&user_id=123",
  // atau seluruh URL query). Kembalikan { key, uid } tanpa pernah mencetak nilainya.
  const parseGelbooru = (rawKey, rawUid) => {
    const s = String(rawKey || '').trim()
    let key = s
    let uid = String(rawUid || '').trim()
    const mk = s.match(/(?:^|[?&])api_key=([^&#\s]+)/i)
    const mu = s.match(/(?:^|[?&])user_id=(\d+)/i)
    if (mk) key = mk[1]
    else {
      const amp = key.search(/[?&#]/)
      if (amp >= 0) key = key.slice(0, amp)
    }
    if (mu && !/^\d+$/.test(uid)) uid = mu[1]
    const muid = uid.match(/user_id=(\d+)/i)
    if (muid) uid = muid[1]
    else if (!/^\d+$/.test(uid)) {
      const d = uid.match(/^(\d+)/)
      if (d) uid = d[1]
    }
    return { key: key.trim(), uid: uid.trim() }
  }

  const scrub = (text, secrets) => {
    let out = String(text || '')
    for (const s of secrets) if (s) out = out.split(s).join('***')
    return out.split('\n')[0].slice(0, 200)
  }

  // Tag yang dikecualikan dicocokkan utuh (bukan potongan kata); spasi dan garis bawah dianggap sama
  const hasExcluded = (tagStr, excluded) => {
    if (!excluded.length) return false
    const set = new Set(String(tagStr || '').toLowerCase().split(/\s+/).filter(Boolean))
    return excluded.some((t) => set.has(t) || set.has(t.replace(/\s+/g, '_')) || set.has(t.replace(/\s+/g, '-')))
  }

  const isImageUrl = (u) => /^https?:\/\//i.test(String(u || '')) && /\.(jpe?g|png|gif|webp)(?:[?#]|$)/i.test(String(u || ''))
  const absolutkanDanbooru = (u) => {
    const s = String(u || '').trim()
    if (!s) return ''
    return s.startsWith('/') ? `https://danbooru.donmai.us${s}` : s
  }
  const daftarKandidat = (urls) => {
    const out = []
    for (const raw of urls) {
      const u = String(raw || '').trim()
      if (!u || !isImageUrl(u) || out.includes(u)) continue
      out.push(u)
    }
    return out
  }
  const ratingLabel = (r) => ({
    g: 'general (aman)', s: 'sensitive', q: 'questionable', e: 'explicit',
    general: 'general (aman)', sensitive: 'sensitive', questionable: 'questionable', explicit: 'explicit',
  }[String(r || '').toLowerCase()] || String(r || '-'))

  // Jenis media yang boleh diunduh dari link post (zip/swf dan sejenisnya ditolak).
  const MEDIA_KIND = { jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'gif', mp4: 'video', webm: 'video' }
  const extOfUrl = (u) => {
    const s = String(u || '').trim()
    if (!s) return ''
    try {
      const m = new URL(s, 'https://x/').pathname.match(/\.([a-z0-9]{2,5})$/i)
      if (m) return m[1].toLowerCase()
    } catch {}
    const m = s.match(/\.([a-z0-9]{2,5})(?:[?#]|$)/i)
    return m ? m[1].toLowerCase() : ''
  }

  // Kenali link post Danbooru/Gelbooru (bukan link pencarian/tag). Mengembalikan { site, id } atau null.
  const parseBooruLink = (raw) => {
    const s = String(raw || '').trim()
    if (!s) return null
    const m = s.match(/https?:\/\/[^\s<>"']+/i) || s.match(/(?:^|\s)((?:www\.)?(?:danbooru\.donmai\.us|gelbooru\.com)\/[^\s<>"']+)/i)
    if (!m) return null
    let url = String(m[1] || m[0]).replace(/[)\].,;!?'"]+$/, '')
    if (!/^https?:/i.test(url)) url = `https://${url}`
    let u
    try { u = new URL(url) } catch { return null }
    const host = u.hostname.toLowerCase().replace(/^www\./, '')
    if (host === 'danbooru.donmai.us' || host.endsWith('.danbooru.donmai.us')) {
      const pm = u.pathname.match(/\/posts\/(\d+)(?:\/|$)/)
      return pm ? { site: 'danbooru', id: pm[1] } : null
    }
    if (host === 'gelbooru.com' || host.endsWith('.gelbooru.com')) {
      const pm = u.pathname.match(/\/posts\/(\d+)(?:\/|$)/)
      if (pm) return { site: 'gelbooru', id: pm[1] }
      const id = u.searchParams.get('id')
      if (id && /^\d+$/.test(id)) return { site: 'gelbooru', id }
    }
    return null
  }

  // Pilih URL media dari data post: gambar (file asli + sampel), video, atau GIF (hanya file asli).
  const pilihMedia = (site, p) => {
    if (!p || typeof p !== 'object') return null
    if (site === 'danbooru') {
      const fileUrl = absolutkanDanbooru(p.file_url)
      const largeUrl = absolutkanDanbooru(p.large_file_url)
      const ext = String(p.file_ext || '').toLowerCase() || extOfUrl(fileUrl) || extOfUrl(largeUrl)
      const kind = MEDIA_KIND[ext] || MEDIA_KIND[extOfUrl(fileUrl)]
      if (!kind) return null
      if (kind === 'image') {
        const candidates = daftarKandidat([fileUrl, largeUrl])
        if (!candidates.length) return null
        return { kind, ext: extOfUrl(candidates[0]) || ext || 'jpg', url: candidates[0], candidates }
      }
      if (!fileUrl) return null
      return { kind, ext: extOfUrl(fileUrl) || ext, url: fileUrl, candidates: [fileUrl] }
    }
    const fileUrl = String(p.file_url || '').trim()
    const sampleUrl = String(p.sample_url || '').trim()
    const ext = extOfUrl(fileUrl) || String(p.file_ext || '').toLowerCase()
    const kind = MEDIA_KIND[ext]
    if (!kind || !fileUrl) return null
    if (kind === 'image') {
      const candidates = daftarKandidat([fileUrl, sampleUrl])
      if (!candidates.length) return null
      return { kind, ext: extOfUrl(candidates[0]) || ext, url: candidates[0], candidates }
    }
    return { kind, ext, url: fileUrl, candidates: [fileUrl] }
  }

  const captionPost = (site, p, kind) => {
    const tagText = String(p.tag_string || p.tags || '').trim()
    const label = kind === 'video' ? '🎬' : kind === 'gif' ? '🎞️' : '🖼️'
    const name = site === 'danbooru' ? 'Danbooru' : 'Gelbooru'
    const url = site === 'danbooru'
      ? `https://danbooru.donmai.us/posts/${p.id}`
      : `https://gelbooru.com/index.php?page=post&s=view&id=${p.id}`
    return `${label} ${name} #${p.id}\n` +
      `🔞 Rating: ${ratingLabel(p.rating)}\n` +
      (tagText ? `🏷️ ${tagText.slice(0, 250)}${tagText.length > 250 ? '…' : ''}\n` : '') +
      `🔗 ${url}`
  }

  // Ambil JSON dengan retry (jaringan putus, koneksi macet, HTTP 429/5xx) dalam satu anggaran waktu `timeoutMs`.
  async function getJson(url, headers, what, secrets, timeoutMs = 30000) {
    const batas = Date.now() + timeoutMs
    let terakhir = null
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      const sisa = batas - Date.now()
      if (sisa < 1500) break
      let res
      try {
        res = await core.withTimeout(fetchAman(url, { headers, timeoutMs: sisa, keepAlive: true, idleMs: IDLE_API_MS }), sisa + 2000, what)
      } catch (e) {
        terakhir = new Error(`${what} gagal terhubung: ${scrub(e.message, secrets)}`)
        if (coba < COBA_MAKS && batas - Date.now() > 1500) {
          await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
          continue
        }
        throw terakhir
      }
      if (!res.ok) {
        const fail = (msg) => {
          const e = new Error(msg)
          e.status = res.status
          return e
        }
        if (res.status === 401 || res.status === 403) {
          throw fail(what === 'Gelbooru'
            ? 'API key ditolak, periksa GELBOORU_USER_ID (user ID angka, bukan username) dan GELBOORU_API_KEY di start.bat'
            : 'API key ditolak, periksa isian API di start.bat')
        }
        if (res.status === 422 || res.status === 400) throw fail('tag tidak valid atau terlalu banyak')
        const e = res.status === 429
          ? fail('terlalu banyak permintaan ke API, coba lagi sebentar')
          : fail(`HTTP ${res.status}`)
        if (!bisaDiulang(res.status)) throw e
        terakhir = e
        if (coba < COBA_MAKS && batas - Date.now() > 1500) {
          let jeda = JEDA_COBA_MS * coba
          if (res.status === 429) {
            const ra = Number(res.headers && res.headers.get && res.headers.get('retry-after'))
            if (Number.isFinite(ra) && ra > 0) jeda = Math.min(ra * 1000, 5000)
          }
          await tunggu(Math.min(jeda, Math.max(0, batas - Date.now() - 500)))
          continue
        }
        throw e
      }
      try {
        return await res.json()
      } catch (e) {
        terakhir = new Error(`${what} mengembalikan data tidak valid: ${scrub(e.message, secrets)}`)
        if (coba < COBA_MAKS && batas - Date.now() > 1500) {
          await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
          continue
        }
        throw terakhir
      }
    }
    throw terakhir || new Error(`${what} gagal terhubung: melewati batas waktu`)
  }

  // Unduh satu gambar utuh (tanpa Range) dengan retry + keep-alive + deteksi koneksi macet.
  async function ambilGambar(url, headers, what, timeoutMs, maxBytes, secrets) {
    const batas = Date.now() + timeoutMs
    let terakhir = null
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      const sisa = batas - Date.now()
      if (sisa < 1500) break
      let res
      try {
        res = await core.withTimeout(fetchAman(url, { headers, timeoutMs: sisa, keepAlive: true, idleMs: IDLE_GAMBAR_MS, maxBytes }), sisa + 2000, what)
      } catch (e) {
        const pesan = scrub(e.message, secrets)
        if (/terlalu besar/i.test(pesan)) throw errTerlaluBesar(maxBytes)
        terakhir = new Error(pesan)
        if (coba < COBA_MAKS && batas - Date.now() > 1500) await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
        continue
      }
      if (!res.ok) {
        const e = new Error(`unduh gambar gagal (HTTP ${res.status})`)
        e.status = res.status
        if (!bisaDiulang(res.status)) throw e
        terakhir = e
        if (coba < COBA_MAKS && batas - Date.now() > 1500) await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
        continue
      }
      const buf = await res.buffer()
      if (buf.length > maxBytes) throw errTerlaluBesar(maxBytes)
      return buf
    }
    throw terakhir || new Error(`${what} gagal: melewati batas waktu`)
  }

  // Unduh gambar agak besar sebagai beberapa potongan HTTP Range paralel (tiap potongan dicoba ulang bila macet).
  async function ambilRange(url, headers, total, what, timeoutMs, maxBytes, secrets) {
    const batas = Date.now() + timeoutMs
    const n = Math.min(PARALEL_GAMBAR, Math.max(1, Math.ceil(total / UKURAN_POTONGAN)))
    const ukuran = Math.ceil(total / n)
    const bagian = []
    for (let i = 0; i < n; i++) {
      const a = i * ukuran
      if (a >= total) break
      bagian.push({ a, b: Math.min(total - 1, a + ukuran - 1) })
    }
    const unduhBagian = async (bag) => {
      const panjang = bag.b - bag.a + 1
      let terakhir = null
      for (let coba = 1; coba <= COBA_MAKS; coba++) {
        const sisa = batas - Date.now()
        if (sisa < 1500) break
        const h = { ...headers, Range: `bytes=${bag.a}-${bag.b}` }
        try {
          const res = await core.withTimeout(fetchAman(url, { headers: h, timeoutMs: sisa, keepAlive: true, idleMs: IDLE_GAMBAR_MS, maxBytes: total }), sisa + 2000, what)
          if (res.status === 206) {
            const buf = await res.buffer()
            if (buf.length !== panjang) throw new Error(`potongan gambar tidak utuh (${buf.length}/${panjang} byte)`)
            return buf
          }
          if (res.status === 200) {
            const e = new Error('server mengabaikan Range')
            e.rangeDiabaikan = true
            throw e
          }
          const e = new Error(`unduh gambar gagal (HTTP ${res.status})`)
          e.status = res.status
          if (!bisaDiulang(res.status)) throw e
          terakhir = e
        } catch (e) {
          if (e.rangeDiabaikan) throw e
          const pesan = scrub(e.message, secrets)
          if (/terlalu besar/i.test(pesan)) throw errTerlaluBesar(maxBytes)
          if (e.status && !bisaDiulang(e.status)) throw e
          terakhir = new Error(pesan)
        }
        if (coba < COBA_MAKS && batas - Date.now() > 1500) await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
      }
      throw terakhir || new Error(`${what} gagal: melewati batas waktu`)
    }
    const hasil = await Promise.all(bagian.map((b) => unduhBagian(b)))
    return Buffer.concat(hasil, total)
  }

  // Unduh satu URL gambar: cek dukungan Range (1 byte) lalu unduh paralel bila didukung, atau GET biasa bila tidak.
  async function unduhSatuGambar(url, headers, what, timeoutMs, maxBytes, secrets, maksAsli = 0) {
    const batas = Date.now() + timeoutMs
    let terakhir = null
    let bolehFallback = false
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      const sisa = batas - Date.now()
      if (sisa < 1500) break
      let res
      try {
        res = await core.withTimeout(fetchAman(url, { headers: { ...headers, Range: 'bytes=0-0' }, timeoutMs: sisa, keepAlive: true, idleMs: IDLE_GAMBAR_MS, maxBytes }), sisa + 2000, what)
      } catch (e) {
        const pesan = scrub(e.message, secrets)
        if (/terlalu besar/i.test(pesan)) throw errTerlaluBesar(maxBytes)
        terakhir = new Error(pesan)
        if (coba < COBA_MAKS && batas - Date.now() > 1500) await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
        continue
      }
      if (res.status === 206) {
        const cr = String(res.headers.get('content-range') || '')
        const m = cr.match(/\/(\d+)\s*$/)
        const total = m ? Number(m[1]) : 0
        if (total > maxBytes) throw errTerlaluBesar(maxBytes)
        if (maksAsli && total > maksAsli) throw new Error('gambar asli terlalu besar, memakai versi lebih kecil')
        if (total > 0) {
          const sisaSetelah = batas - Date.now()
          if (sisaSetelah < 1500) break
          try {
            return await ambilRange(url, headers, total, what, sisaSetelah, maxBytes, secrets)
          } catch (e) {
            if (e.terlaluBesar) throw e
            if (!e.rangeDiabaikan) throw e
            terakhir = e
            bolehFallback = true
            break // server mengabaikan Range: pakai GET biasa di bawah
          }
        }
        // total tidak terbaca: pakai GET biasa
        const sisaAkhir = batas - Date.now()
        if (sisaAkhir >= 1500) {
          try {
            return await ambilGambar(url, headers, what, sisaAkhir, maxBytes, secrets)
          } catch (e) {
            if (e.terlaluBesar) throw e
            terakhir = e
          }
        }
        throw terakhir || new Error(`${what} gagal: melewati batas waktu`)
      }
      if (res.status === 200) {
        const buf = await res.buffer()
        if (buf.length > maxBytes) throw errTerlaluBesar(maxBytes)
        return buf
      }
      if (!res.ok) {
        const e = new Error(`unduh gambar gagal (HTTP ${res.status})`)
        e.status = res.status
        if (!bisaDiulang(res.status)) throw e
        terakhir = e
      } else {
        terakhir = new Error('server tidak mendukung unduhan Range')
        bolehFallback = true
        break
      }
      if (coba < COBA_MAKS && batas - Date.now() > 1500) await tunggu(Math.min(JEDA_COBA_MS * coba, Math.max(0, batas - Date.now() - 500)))
    }
    const sisaAkhir = batas - Date.now()
    if (bolehFallback && sisaAkhir >= 1500) {
      try {
        return await ambilGambar(url, headers, what, sisaAkhir, maxBytes, secrets)
      } catch (e) {
        if (e.terlaluBesar) throw e
        terakhir = e
      }
    }
    throw terakhir || new Error(`${what} gagal: melewati batas waktu`)
  }

  // Coba kandidat URL berurutan (mis. gambar asli lalu sample_url) dalam satu anggaran waktu total.
  async function unduhGambar(kandidat, headers, what, timeoutMs, maxBytes, secrets) {
    const batas = Date.now() + timeoutMs
    let terakhir = null
    for (let i = 0; i < kandidat.length; i++) {
      const sisa = batas - Date.now()
      if (sisa < 1500) break
      const adaBerikut = i < kandidat.length - 1
      // Sisihkan sebagian waktu untuk kandidat berikutnya (sample_url) bila gambar asli gagal/lambat.
      const jatah = adaBerikut ? Math.max(1500, Math.min(Math.floor(sisa * 0.65), JATAH_ASLI_MS)) : sisa
      try {
        return await unduhSatuGambar(kandidat[i], headers, what, jatah, maxBytes, secrets, adaBerikut ? BATAS_ASLI_BYTES : 0)
      } catch (e) {
        terakhir = e
      }
    }
    throw terakhir || new Error(`${what} gagal: melewati batas waktu`)
  }

  const ua = () => `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`

  // Ambil satu post Danbooru lewat ID (link /posts/<id>).
  async function ambilPostDanbooru(id, timeoutMs) {
    const v = P()
    const username = String(v.danbooru_username || '').trim()
    const key = String(v.danbooru_api_key || '').trim()
    const params = new URLSearchParams({ login: username, api_key: key })
    const data = await getJson(
      `https://danbooru.donmai.us/posts/${encodeURIComponent(id)}.json?${params}`,
      { 'User-Agent': ua(), Accept: 'application/json' },
      'Danbooru', [key], timeoutMs
    )
    if (!data || !data.id) throw new Error('post tidak ditemukan')
    return data
  }

  // Ambil satu post Gelbooru lewat ID (link index.php?page=post&s=view&id=<id> atau /posts/<id>).
  async function ambilPostGelbooru(id, timeoutMs) {
    const v = P()
    const { key, uid: userId } = parseGelbooru(v.gelbooru_api_key, v.gelbooru_user_id)
    const params = new URLSearchParams({
      page: 'dapi', s: 'post', q: 'index', json: '1',
      tags: `id:${id}`, api_key: key, user_id: userId,
    })
    const data = await getJson(
      `https://gelbooru.com/index.php?${params}`,
      { 'User-Agent': ua(), Accept: 'application/json' },
      'Gelbooru', [key], timeoutMs
    )
    const raw = data && data.post
    const list = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : [])
    const p = list.find((x) => x && String(x.id) === String(id)) || list[0]
    if (!p || !p.id) throw new Error('post tidak ditemukan')
    return p
  }

  // .danbooru/.gelbooru <link post>: unduh media dari post itu (gambar, video, atau GIF).
  // Aturan NSFW sama dengan pencarian: saat .nsfw nonaktif hanya rating general yang boleh diunduh.
  async function jalankanLink(mctx, site, id) {
    const { from, jid, msg, react, reply, send, submit } = mctx
    const { log, recordResult, uid, cleanTmp } = core
    const v = P()
    const nsfw = core.nsfwAktif(jid)
    const excluded = parseExclude(v.booru_exclude_tag)
    const timeoutMs = (Number(v.booru_timeout_detik) || 30) * 1000
    const secrets = [String(v.danbooru_api_key || '').trim(), parseGelbooru(v.gelbooru_api_key, v.gelbooru_user_id).key].filter(Boolean)
    const prefix = `booru_${uid()}`
    const nama = site === 'danbooru' ? 'Danbooru' : 'Gelbooru'
    return submit(async () => {
      try {
        log(`🖼️ .${site} link #${id} (${nsfw ? 'NSFW aktif' : 'aman saja'}) untuk ${from}`)
        const p = site === 'danbooru' ? await ambilPostDanbooru(id, timeoutMs) : await ambilPostGelbooru(id, timeoutMs)
        if (ratingOf(p.rating) !== 'general' && !nsfw) {
          await reply(`🔞 Post ini berrating ${ratingLabel(p.rating)}. Media dewasa hanya bisa diunduh bila *.nsfw on* (admin grup atau owner).`)
          return
        }
        const tagText = String(p.tag_string || p.tags || '')
        if (hasExcluded(tagText, excluded)) {
          await reply('❌ Konten ini memuat tag yang dikecualikan di pengaturan.ini.')
          return
        }
        const media = pilihMedia(site, p)
        if (!media) {
          await reply('❌ Post ini tidak punya gambar, video, atau GIF yang bisa diunduh (mungkin hanya arsip/zip atau medianya sudah dihapus).')
          return
        }
        const maxBytes = (Number(media.kind === 'video' ? v.video_maks_mb : v.foto_maks_mb) || (media.kind === 'video' ? 100 : 16)) * 1024 * 1024
        const unduhMs = media.kind === 'video'
          ? Math.max(timeoutMs, (Number(v.unduh_timeout_menit) || 5) * 60000)
          : media.kind === 'gif' ? Math.max(timeoutMs, 60000) : timeoutMs
        const headers = {
          'User-Agent': ua(),
          Referer: site === 'danbooru' ? 'https://danbooru.donmai.us/' : 'https://gelbooru.com/',
          Accept: '*/*',
        }
        const buf = media.kind === 'image'
          ? await unduhGambar(media.candidates, headers, `Unduh gambar ${nama}`, unduhMs, maxBytes, secrets)
          : await unduhSatuGambar(media.url, headers, `Unduh media ${nama}`, unduhMs, maxBytes, secrets)
        const cap = captionPost(site, p, media.kind)
        let hasil
        if (media.kind === 'image') {
          hasil = await send({ image: buf, caption: cap }, { quoted: msg })
        } else {
          const file = `tmp/${prefix}.${media.ext || 'bin'}`
          fs.writeFileSync(file, buf)
          const dikonversi = await core.ensureWhatsAppVideo(file, `.${site} ${media.kind}`)
          const out = fs.readFileSync(file)
          if (media.kind === 'gif' && !dikonversi && out.slice(0, 4).toString('ascii') === 'GIF8') {
            // ffmpeg tidak tersedia: GIF mentah dikirim sebagai gambar (tidak beranimasi) supaya tetap sampai.
            hasil = await send({ image: out, mimetype: 'image/gif', caption: cap }, { quoted: msg })
          } else {
            hasil = await send({
              video: out,
              mimetype: media.ext === 'webm' && !dikonversi ? 'video/webm' : 'video/mp4',
              ...(media.kind === 'gif' ? { gifPlayback: true } : {}),
              caption: cap,
            }, { quoted: msg })
          }
        }
        recordResult(hasil, jid, from)
        log(`✅ .${site} link #${p.id} terkirim`)
      } catch (e) {
        const mentah = scrub(e.message, secrets)
        const why = e.status === 404 ? 'post tidak ditemukan' : e.terlaluBesar ? mentah.replace(/^Gambar\b/i, 'Media') : mentah
        log(`❌ .${site} link gagal: ${why}`)
        await reply(`❌ Gagal .${site}: ${why}`).catch(() => {})
      } finally { cleanTmp(prefix); await react('') }
    })
  }

  // .danbooru <tag> [tag...] [rating:...]
  async function cmd_danbooru(mctx) {
    const { arg, from, jid, msg, react, reply, send, submit } = mctx
    const { log, recordResult } = core
    const v = P()
    const username = String(v.danbooru_username || '').trim()
    const key = String(v.danbooru_api_key || '').trim()
    const usage = 'Gunakan: *.danbooru <tag>* (beberapa tag dipisah spasi/koma, boleh tambah rating:general/sensitive/questionable/explicit)\nContoh: *.danbooru 1girl,blue_archive,rating:general\nHasil dewasa hanya tampil bila *.nsfw on* (admin grup/owner).'
    if (!username || !key) return reply('❌ .danbooru belum disiapkan (DANBOORU_USERNAME dan DANBOORU_API_KEY belum diisi di start.bat).')
    const q = String(arg || '').trim().replace(/\s+/g, ' ')
    if (!q) return reply(usage)
    const link = parseBooruLink(q)
    if (link) {
      if (link.site !== 'danbooru') return reply('❌ Link itu dari Gelbooru. Pakai *.gelbooru <link>* untuk mengunduhnya.')
      return jalankanLink(mctx, 'danbooru', link.id)
    }
    if (/(?:danbooru\.donmai\.us|gelbooru\.com)\//i.test(q)) {
      return reply('❌ Link booru tidak dikenali. Kirim link post, mis. https://danbooru.donmai.us/posts/123 atau https://gelbooru.com/index.php?page=post&s=view&id=123.')
    }
    const parsed = parseQuery(q)
    if (parsed.error) return reply(`❌ ${parsed.error}.`)
    if (!parsed.tags.length && !parsed.rating) return reply(usage)
    const nsfw = core.nsfwAktif(jid)
    if (!nsfw && parsed.rating && parsed.rating !== 'general') {
      return reply(`❌ Rating ${parsed.rating} hanya tersedia bila *.nsfw on* (admin grup/owner). Saat *.nsfw* nonaktif hanya rating general yang bisa dicari.`)
    }
    const wantRating = parsed.rating || (nsfw ? null : 'general')
    const autoRating = !parsed.rating && !nsfw
    const excluded = parseExclude(v.booru_exclude_tag)
    const timeoutMs = (Number(v.booru_timeout_detik) || 30) * 1000
    return submit(async () => {
      try {
        log(`🖼️ .danbooru "${q}" (${nsfw ? 'NSFW aktif' : 'aman saja'}) untuk ${from}`)
        // Rating aman otomatis ditambahkan ke query saat .nsfw nonaktif. Bila batas jumlah tag akun
        // terlampaui (HTTP 400/422), ulangi tanpa rating di query lalu saring di sisi bot.
        const buildTags = (withRating) => {
          const arr = [...parsed.tags]
          if (withRating && wantRating) arr.push(`rating:${RATING_DAN[wantRating]}`)
          return arr.join(' ')
        }
        const fetchList = async (tags) => {
          const params = new URLSearchParams({ limit: String(POOL), tags, login: username, api_key: key })
          return getJson(
            `https://danbooru.donmai.us/posts.json?${params}`,
            { 'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`, Accept: 'application/json' },
            'Danbooru', [key], timeoutMs
          )
        }
        let data
        try {
          data = await fetchList(buildTags(true))
        } catch (e) {
          if (autoRating && (e.status === 422 || e.status === 400)) data = await fetchList(buildTags(false))
          else throw e
        }
        const list = Array.isArray(data) ? data : []
        const ok = list.filter((p) => {
          if (!p || !p.id) return false
          if (wantRating && ratingOf(p.rating) !== wantRating) return false
          if (!isImageUrl(p.file_url || p.large_file_url || '')) return false
          if (hasExcluded(p.tag_string, excluded)) return false
          return true
        })
        if (!ok.length) {
          await reply(list.length && !nsfw
            ? '❌ Tidak ada hasil aman untuk tag ini. Hasil dewasa hanya ditampilkan bila *.nsfw on* (admin grup/owner).'
            : '❌ Tidak ada hasil.')
          return
        }
        const p = ok[Math.floor(Math.random() * ok.length)]
        const kandidat = daftarKandidat([absolutkanDanbooru(p.file_url), absolutkanDanbooru(p.large_file_url)])
        const maxBytes = (Number(v.foto_maks_mb) || 16) * 1024 * 1024
        const buf = await unduhGambar(kandidat, {
          'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`,
          Referer: 'https://danbooru.donmai.us/',
          Accept: 'image/*,*/*',
        }, 'Unduh gambar Danbooru', timeoutMs, maxBytes, [key])
        const tagText = String(p.tag_string || '').trim()
        const cap =
          `🖼️ Danbooru #${p.id}\n` +
          `🔞 Rating: ${ratingLabel(p.rating)}\n` +
          (tagText ? `🏷️ ${tagText.slice(0, 250)}${tagText.length > 250 ? '…' : ''}\n` : '') +
          `🔗 https://danbooru.donmai.us/posts/${p.id}`
        const hasil = await send({ image: buf, caption: cap }, { quoted: msg })
        recordResult(hasil, jid, from)
        log(`✅ .danbooru #${p.id} terkirim`)
      } catch (e) {
        const why = scrub(e.message, [key])
        log(`❌ .danbooru gagal: ${why}`)
        await reply(e.terlaluBesar ? `❌ ${why}` : `❌ Gagal .danbooru: ${why}`).catch(() => {})
      } finally { await react('') }
    })
  }

  // .gelbooru <tag> [tag...] [rating:...]
  async function cmd_gelbooru(mctx) {
    const { arg, from, jid, msg, react, reply, send, submit } = mctx
    const { log, recordResult } = core
    const v = P()
    const { key, uid: userId } = parseGelbooru(v.gelbooru_api_key, v.gelbooru_user_id)
    const usage = 'Gunakan: *.gelbooru <tag>* (beberapa tag dipisah spasi/koma, boleh tambah rating:general/sensitive/questionable/explicit)\nContoh: *.gelbooru 1girl,blue_archive,rating:general\nHasil dewasa hanya tampil bila *.nsfw on* (admin grup/owner).'
    if (!userId || !key) return reply('❌ .gelbooru belum disiapkan (GELBOORU_USER_ID dan GELBOORU_API_KEY belum diisi di start.bat).')
    const q = String(arg || '').trim().replace(/\s+/g, ' ')
    if (!q) return reply(usage)
    const link = parseBooruLink(q)
    if (link) {
      if (link.site !== 'gelbooru') return reply('❌ Link itu dari Danbooru. Pakai *.danbooru <link>* untuk mengunduhnya.')
      return jalankanLink(mctx, 'gelbooru', link.id)
    }
    if (/(?:danbooru\.donmai\.us|gelbooru\.com)\//i.test(q)) {
      return reply('❌ Link booru tidak dikenali. Kirim link post, mis. https://gelbooru.com/index.php?page=post&s=view&id=123 atau https://danbooru.donmai.us/posts/123.')
    }
    const parsed = parseQuery(q)
    if (parsed.error) return reply(`❌ ${parsed.error}.`)
    if (!parsed.tags.length && !parsed.rating) return reply(usage)
    const nsfw = core.nsfwAktif(jid)
    if (!nsfw && parsed.rating && parsed.rating !== 'general') {
      return reply(`❌ Rating ${parsed.rating} hanya tersedia bila *.nsfw on* (admin grup/owner). Saat *.nsfw* nonaktif hanya rating general yang bisa dicari.`)
    }
    const wantRating = parsed.rating || (nsfw ? null : 'general')
    const excluded = parseExclude(v.booru_exclude_tag)
    const timeoutMs = (Number(v.booru_timeout_detik) || 30) * 1000
    return submit(async () => {
      try {
        log(`🖼️ .gelbooru "${q}" (${nsfw ? 'NSFW aktif' : 'aman saja'}) untuk ${from}`)
        const tags = [
          ...parsed.tags,
          ...(wantRating ? [`rating:${wantRating}`] : []),
          ...excluded.map((t) => `-${t}`),
        ].join(' ')
        const params = new URLSearchParams({ page: 'dapi', s: 'post', q: 'index', json: '1', limit: String(POOL), tags, api_key: key, user_id: userId })
        const data = await getJson(
          `https://gelbooru.com/index.php?${params}`,
          { 'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`, Accept: 'application/json' },
          'Gelbooru', [key], timeoutMs
        )
        const raw = data && data.post
        const list = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : [])
        const ok = list.filter((p) => {
          if (!p || !p.id) return false
          if (wantRating && ratingOf(p.rating) !== wantRating) return false
          if (!isImageUrl(p.file_url || p.sample_url || '')) return false
          if (hasExcluded(p.tags, excluded)) return false
          return true
        })
        if (!ok.length) {
          await reply(list.length && !nsfw
            ? '❌ Tidak ada hasil aman untuk tag ini. Hasil dewasa hanya ditampilkan bila *.nsfw on* (admin grup/owner).'
            : '❌ Tidak ada hasil.')
          return
        }
        const p = ok[Math.floor(Math.random() * ok.length)]
        const kandidat = daftarKandidat([p.file_url, p.sample_url])
        const maxBytes = (Number(v.foto_maks_mb) || 16) * 1024 * 1024
        const buf = await unduhGambar(kandidat, {
          'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`,
          Referer: 'https://gelbooru.com/',
          Accept: 'image/*,*/*',
        }, 'Unduh gambar Gelbooru', timeoutMs, maxBytes, [key])
        const tagText = String(p.tags || '').trim()
        const cap =
          `🖼️ Gelbooru #${p.id}\n` +
          `🔞 Rating: ${ratingLabel(p.rating)}\n` +
          (tagText ? `🏷️ ${tagText.slice(0, 250)}${tagText.length > 250 ? '…' : ''}\n` : '') +
          `🔗 https://gelbooru.com/index.php?page=post&s=view&id=${p.id}`
        const hasil = await send({ image: buf, caption: cap }, { quoted: msg })
        recordResult(hasil, jid, from)
        log(`✅ .gelbooru #${p.id} terkirim`)
      } catch (e) {
        const why = scrub(e.message, [key])
        log(`❌ .gelbooru gagal: ${why}`)
        await reply(e.terlaluBesar ? `❌ ${why}` : `❌ Gagal .gelbooru: ${why}`).catch(() => {})
      } finally { await react('') }
    })
  }

  const HANDLERS = {
    '.danbooru': cmd_danbooru,
    '.gelbooru': cmd_gelbooru,
  }

  return {
    name: 'booru',
    menuOrder: 6,
    menus: {
      carigambar: `▸ *.danbooru <tag|link>* — cari gambar Danbooru (beberapa tag pisah spasi/koma, bisa rating:general/sensitive/questionable/explicit) atau unduh gambar/video/GIF dari link post; hasil dewasa perlu *.nsfw on*\n▸ *.gelbooru <tag|link>* — cari gambar Gelbooru (beberapa tag pisah spasi/koma, bisa rating:general/sensitive/questionable/explicit) atau unduh gambar/video/GIF dari link post; hasil dewasa perlu *.nsfw on*`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
    _sim: { parseExclude, parseGelbooru, parseQuery, hasExcluded, isImageUrl, ratingLabel, ratingOf, parseBooruLink, pilihMedia, extOfUrl, captionPost },
  }
}
