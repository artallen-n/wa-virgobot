// modul/booru/index.js — Pencarian gambar Danbooru & Gelbooru (.danbooru, .gelbooru)
// API key & username/user_id dibaca dari PENGATURAN.v (env start.bat/start.sh: DANBOORU_USERNAME/DANBOORU_API_KEY, GELBOORU_USER_ID/GELBOORU_API_KEY).
// Hasil dewasa hanya ditampilkan bila .nsfw aktif untuk chat terkait (config.json: nsfwPixiv bawaan / nsfwGroups per grup). Tag yang dikecualikan diatur di pengaturan.ini [gambar] booru_exclude_tag.
// Koneksi lewat _inti/jaringan.js (DoH) supaya tetap jalan saat domain diblokir DNS ISP.

const { fetchAman } = require('../_inti/jaringan')

module.exports = (api) => {
  const core = api.core
  const P = () => core.PENGATURAN.v
  const POOL = 100 // jumlah post yang diambil sekali panggil (disaring lalu dipilih acak)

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
  const ratingLabel = (r) => ({
    g: 'general (aman)', s: 'sensitive', q: 'questionable', e: 'explicit',
    general: 'general (aman)', sensitive: 'sensitive', questionable: 'questionable', explicit: 'explicit',
  }[String(r || '').toLowerCase()] || String(r || '-'))

  async function getJson(url, headers, what, secrets, timeoutMs = 30000) {
    let res
    try {
      res = await core.withTimeout(fetchAman(url, { headers, timeoutMs }), timeoutMs + 2000, what)
    } catch (e) {
      throw new Error(`${what} gagal terhubung: ${scrub(e.message, secrets)}`)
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
      if (res.status === 429) throw fail('terlalu banyak permintaan ke API, coba lagi sebentar')
      if (res.status === 422 || res.status === 400) throw fail('tag tidak valid atau terlalu banyak')
      throw fail(`HTTP ${res.status}`)
    }
    return res.json()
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
        let imgUrl = p.file_url || p.large_file_url
        if (String(imgUrl).startsWith('/')) imgUrl = `https://danbooru.donmai.us${imgUrl}`
        const imgRes = await core.withTimeout(fetchAman(imgUrl, {
          headers: { 'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`, Referer: 'https://danbooru.donmai.us/', Accept: 'image/*,*/*' },
          timeoutMs,
        }), timeoutMs + 2000, 'Unduh gambar Danbooru')
        if (!imgRes.ok) throw new Error(`unduh gambar gagal (HTTP ${imgRes.status})`)
        const buf = await imgRes.buffer()
        const maxBytes = (Number(v.foto_maks_mb) || 16) * 1024 * 1024
        if (buf.length > maxBytes) { await reply(`❌ Gambar terlalu besar (${(buf.length / 1048576).toFixed(1)} MB).`); return }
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
        await reply(`❌ Gagal .danbooru: ${why}`).catch(() => {})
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
        const imgUrl = p.file_url || p.sample_url
        const imgRes = await core.withTimeout(fetchAman(imgUrl, {
          headers: { 'User-Agent': `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`, Referer: 'https://gelbooru.com/', Accept: 'image/*,*/*' },
          timeoutMs,
        }), timeoutMs + 2000, 'Unduh gambar Gelbooru')
        if (!imgRes.ok) throw new Error(`unduh gambar gagal (HTTP ${imgRes.status})`)
        const buf = await imgRes.buffer()
        const maxBytes = (Number(v.foto_maks_mb) || 16) * 1024 * 1024
        if (buf.length > maxBytes) { await reply(`❌ Gambar terlalu besar (${(buf.length / 1048576).toFixed(1)} MB).`); return }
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
        await reply(`❌ Gagal .gelbooru: ${why}`).catch(() => {})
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
      carigambar: `▸ *.danbooru <tag>* — cari gambar Danbooru (beberapa tag pisah spasi/koma, bisa rating:general/sensitive/questionable/explicit; hasil dewasa perlu *.nsfw on*)\n▸ *.gelbooru <tag>* — cari gambar Gelbooru (beberapa tag pisah spasi/koma, bisa rating:general/sensitive/questionable/explicit; hasil dewasa perlu *.nsfw on*)`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
    _sim: { parseExclude, parseGelbooru, parseQuery, hasExcluded, isImageUrl, ratingLabel, ratingOf },
  }
}
