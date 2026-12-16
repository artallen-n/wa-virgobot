// modul/ai.js — .ai: tanya AI (tanpa ingatan, 1 proses = 1 jawaban; pesan yang di-reply ikut dibaca sebagai konteks;
// foto/stiker/video yang dikirim atau di-reply ikut dilihat (video: frame pada detik ai_video_frame_detik; stiker animasi: frame pertama) bila modelnya mendukung gambar). Urutan: Ollama lokal dulu, API cadangan kedua (AI_API_* di env start.bat/start.sh;
// ai_lokal = tidak melewati Ollama; AI_API_PROVIDER = openai atau gemini)
// Aturan:
//  - hanya pemain terdaftar (pemain sudahmati tetap boleh bertanya)
//  - GLOBAL hanya 1 proses AI pada satu waktu (yang lain ditolak, tidak diantre)
//  - TANPA wallet: member dibatasi limit_ai_harian kali per hari (pengaturan.ini bagian [limit]),
//    owner tanpa batas. limit_harian_aktif = tidak mematikan hitungan untuk semua orang.
//    Jatah diambil setelah gambar siap dan dikembalikan lewat limit.kembalikan()
//    kalau AI gagal/timeout (lihat _inti/limitharian.js)
//  - model, system prompt, dan temperature diatur owner, disimpan di ai_config.json
const { downloadMediaMessage } = require('@whiskeysockets/baileys')
const fs = require('fs')
const pino = require('pino')
const { chatOpenAI, chatGemini, bersih } = require('../_inti/apicadangan')
const limit = require('../_inti/limitharian')

module.exports = (api) => {
  const { playerSelf, THIN, log, NEED_DAFTAR, makeJsonStore } = api

  const store = makeJsonStore('./ai_config.json', 'ai_config.json')
  const DEFAULTS = {
    host: 'http://127.0.0.1:11434', // pakai 127.0.0.1 (bukan localhost) supaya tidak nyasar ke IPv6 di Windows
    model: 'gemma3:1b',
    prompt: 'Kamu asisten WhatsApp. Jawab singkat, jelas, dan sopan dalam bahasa Indonesia kecuali pengguna memakai bahasa lain. Jangan mengarang fakta; kalau tidak tahu, bilang tidak tahu.',
    maxTokens: 350, // batas panjang jawaban (token)
    timeoutSec: 120, // batas waktu satu proses
    temperature: 0.7,
  }
  const Q_MAX_BAWAAN = 600 // batas karakter pertanyaan bila pengaturan.ini tidak menyebutkan (ai_maks_karakter)
  const PROMPT_MAX = 1500 // batas karakter system prompt
  const ANSWER_MAX = 3500 // batas karakter jawaban yang dikirim ke WhatsApp
  const TEMP_MIN = 0
  const TEMP_MAX = 2

  function cfg() {
    const raw = store.read()
    const c = { ...DEFAULTS }
    if (typeof raw.host === 'string' && /^https?:\/\//.test(raw.host)) c.host = raw.host.replace(/\/+$/, '')
    if (typeof raw.model === 'string' && raw.model.trim()) c.model = raw.model.trim().slice(0, 100)
    if (typeof raw.prompt === 'string') c.prompt = raw.prompt.slice(0, PROMPT_MAX)
    if (Number.isInteger(raw.maxTokens) && raw.maxTokens >= 16 && raw.maxTokens <= 2000) c.maxTokens = raw.maxTokens
    if (Number.isInteger(raw.timeoutSec) && raw.timeoutSec >= 10 && raw.timeoutSec <= 600) c.timeoutSec = raw.timeoutSec
    if (Number.isFinite(raw.temperature) && raw.temperature >= TEMP_MIN && raw.temperature <= TEMP_MAX) c.temperature = raw.temperature
    return c
  }
  // Simpan hanya field yang berbeda dari bawaan supaya file tetap kecil dan mudah dibaca.
  function patch(obj) {
    const cur = store.read()
    store.save({ ...cur, ...obj })
  }

  // Argumen _inti/limitharian.js. Kunci = akun pemain (me.key), bukan ctx.from: nomor dan LID orang
  // yang sama harus tetap satu jatah. Batas dan sakelar limit_harian_aktif dibaca dari pengaturan.ini saat dipakai.
  const opsiJatah = (c, me) => ({
    makeStore: makeJsonStore,
    log,
    isOwner: c.isOwner,
    perintah: 'ai',
    key: me.key,
    ids: [...api.senderNums(c.msg), ...(me.rec?.ids || [])],
    batas: api.core.PENGATURAN.v.limit_ai_harian,
    aktif: api.core.PENGATURAN.v.limit_harian_aktif,
  })
  const catatHabis = (c, me, r) => {
    if (c.isOwner || !api.core.canNotify(`limit:ai:${c.from}`, 60000)) return
    log(`🎟️ .ai jatah habis (${me.key}): ${r?.tutup ? 'ditutup untuk member' : `${r?.pakai}/${r?.batas}`}`)
  }
  const teksJatah = (info) => {
    const batas = api.core.PENGATURAN.v.limit_ai_harian
    if (info.mati) return '🎟️ Jatah harian sedang dimatikan di pengaturan.ini (limit_harian_aktif = tidak), jadi semua orang bebas memakai .ai tanpa batas.'
    if (info.bebas) return `🎟️ Jatah: ${batas} kali per hari untuk member (reset pukul 00.00), owner tanpa batas.`
    if (info.tutup) return '🎟️ .ai sedang ditutup untuk member (owner tetap bisa).'
    if (!info.ok) return `🎟️ Jatahmu hari ini sudah habis (${info.pakai}/${info.batas}), reset sekitar ${limit.teksReset(info.resetMs)} lagi (owner tanpa batas).`
    return `🎟️ Jatah: ${info.batas} kali per hari untuk member (reset pukul 00.00), owner tanpa batas. Sisa jatahmu hari ini: ${info.sisa}/${info.batas} (dikembalikan kalau AI gagal)`
  }

  // Batas panjang pertanyaan dibaca dari pengaturan.ini [limit] ai_maks_karakter saat dipakai.
  // Nilai tidak sah/tidak ada (mis. core tiruan lama) jatuh ke bawaan 600.
  const qMaks = () => {
    const n = Number(api.core.PENGATURAN?.v?.ai_maks_karakter)
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : Q_MAX_BAWAAN
  }

  let running = null // { key, since, ctrl } — satu-satunya proses AI yang boleh berjalan

  async function ollama(c, path, body, ctrl) {
    const res = await fetch(c.host + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl ? ctrl.signal : AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      let msg = ''
      try { msg = (await res.json()).error || '' } catch {}
      const e = new Error(msg || `HTTP ${res.status}`)
      e.status = res.status
      throw e
    }
    return res.json()
  }
  const installedModels = async (c) => ((await ollama(c, '/api/tags')).models || []).map((m) => String(m.name || m.model || '')).filter(Boolean)

  // Apakah model Ollama bisa melihat gambar. Ollama baru menyebutnya di `capabilities`; versi lama dikenali dari bagian "vision"/"clip" modelnya.
  async function cekVision(c) {
    const info = await ollama(c, '/api/show', { model: c.model })
    if (Array.isArray(info?.capabilities)) return info.capabilities.includes('vision')
    return Object.keys(info?.projector_info || {}).length > 0
      || Object.keys(info?.model_info || {}).some((k) => k.includes('.vision.'))
      || (info?.details?.families || []).some((f) => f === 'clip' || f === 'mllama')
  }
  const alasanOllama = (c, e) => (/fetch failed|ECONNREFUSED|timeout|aborted/i.test(String(e.message) + String(e.cause?.code || '') + e.name)
    ? 'Ollama tidak bisa dihubungi'
    : e.status === 404 ? `model *${c.model}* tidak ditemukan di Ollama`
    : String(e.message).split('\n')[0].slice(0, 120))

  // Media untuk AI: foto/video yang dikirim bersama .ai, lalu stiker/foto/video yang di-reply.
  function sumberGambar(msg, m) {
    const found = api.core.resolveMedia(msg, m)
    const media = found && { jenis: !found.isVideo ? 'gambar' : found.gif ? 'GIF' : 'video', media: found }
    if (found?.target === msg) return media
    const st = api.core.findStickerSource(msg, m)
    if (st) return st.lottie ? { lottie: true } : { jenis: st.sticker ? 'stiker' : 'gambar', stiker: st }
    return media
  }

  // Unduh lalu ubah jadi JPG: video = frame pada detik ai_video_frame_detik (terlalu pendek = frame pertama), animasi = frame pertama, transparan diratakan ke latar putih, ukuran besar diperkecil.
  async function siapkanGambar(sock, sumber) {
    const { cleanTmp, execFileP, isAnimatedWebp, loadSticker, uid, unwrapDoc, webpToPng, PENGATURAN } = api.core
    const B = PENGATURAN.v
    const maksMb = sumber.media?.isVideo ? B.video_maks_mb : B.foto_maks_mb
    const maks = maksMb * 1024 * 1024
    const asli = sumber.media?.target.message
    // Dokumen yang dikirim dengan caption dibungkus documentWithCaptionMessage: tanpa dibuka, fileLength
    // tidak terbaca dan ukurannya baru ketahuan setelah seluruh file diunduh.
    const msgMedia = unwrapDoc(asli?.ephemeralMessage?.message || asli)
    const info = sumber.stiker?.sticker || msgMedia?.imageMessage || msgMedia?.videoMessage || msgMedia?.documentMessage
      || sumber.stiker?.message?.documentMessage
    const besar = () => new Error(`ukuran file lebih dari ${maksMb} MB`)
    if (Number(info?.fileLength?.toNumber?.() ?? info?.fileLength ?? 0) > maks) throw besar()

    let timer
    const unduh = sumber.stiker
      ? loadSticker(sock, sumber.stiker).then((r) => r.buf)
      : downloadMediaMessage(sumber.media.target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage, logger: pino({ level: 'silent' }) })
    const buf = await Promise.race([
      unduh,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('unduhan melewati batas waktu')), B.api_timeout_detik * 1000) }),
    ]).finally(() => clearTimeout(timer))
    if (buf.length > maks) throw besar()

    const prefix = `ai_${uid()}`
    try {
      let inF = `tmp/${prefix}_in`
      fs.writeFileSync(inF, buf)
      const gerak = isAnimatedWebp(buf)
      if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
        const pngF = `tmp/${prefix}.png`
        await webpToPng(inF, pngF)
        inF = pngF
      }
      const px = B.ai_gambar_maks_px
      const outF = `tmp/${prefix}.jpg`
      const ambil = (detik) => execFileP('ffmpeg', ['-y', '-v', 'error', ...(detik > 0 ? ['-ss', String(detik)] : []), '-i', inF, '-filter_complex',
        `scale='min(${px},iw)':'min(${px},ih)':force_original_aspect_ratio=decrease,format=rgba,split[a][b];[a]drawbox=c=white:t=fill:replace=1[bg];[bg][b]overlay=format=auto`,
        '-frames:v', '1', '-q:v', '3', outF])
      let detik = sumber.media?.isVideo ? B.ai_video_frame_detik : 0
      if (detik > 0) {
        // Video lebih pendek dari detik yang diminta tidak menghasilkan frame: kembali ke frame pertama.
        try { await ambil(detik) } catch {}
        if (!fs.existsSync(outF) || !fs.statSync(outF).size) detik = 0
      }
      if (!detik) await ambil(0)
      return { mime: 'image/jpeg', b64: fs.readFileSync(outF).toString('base64'), gerak, detik }
    } finally { cleanTmp(prefix) }
  }

  // Teks pesan yang di-reply (teks biasa atau caption). Footer jawaban .ai (waktu, sisa jatah) dibuang.
  const quotedText = (m) => {
    const raw = (m.extendedTextMessage || m.imageMessage || m.videoMessage || m.documentMessage)?.contextInfo?.quotedMessage
    const q = api.core.unwrapDoc(raw?.ephemeralMessage?.message || raw)
    let t = String(q?.conversation || q?.extendedTextMessage?.text || q?.imageMessage?.caption || q?.videoMessage?.caption || q?.documentMessage?.caption || '')
    const footer = t.lastIndexOf(`\n${THIN}\n⏱️ `)
    const dariAi = footer >= 0
    if (dariAi) t = t.slice(0, footer)
    return { text: t.trim(), dariAi }
  }
  // Tidak ada riwayat: konteks hanya pesan yang di-reply, digabung ke satu pesan user
  // supaya sama perilakunya di Ollama, OpenAI, dan Gemini.
  const susunTanya = (q, konteks) => {
    if (!konteks.text) return q
    const isi = konteks.text.length > ANSWER_MAX ? konteks.text.slice(0, ANSWER_MAX).trimEnd() + '…' : konteks.text
    const label = konteks.dariAi ? 'Jawabanmu sebelumnya, yang sedang di-reply pengguna' : 'Pesan yang sedang di-reply pengguna'
    return `${label}:\n"""\n${isi}\n"""\n\nPesan pengguna sekarang (tanggapi ini, pakai pesan di atas sebagai konteks):\n${q}`
  }

  async function cmdAi(c) {
    const { arg, m, msg, reply, sock } = c
    const me = await playerSelf(c)
    if (!me.key) return reply(NEED_DAFTAR)
    const cf = cfg()
    let q = String(arg || '').trim()
    let konteks = quotedText(m) // .ai <teks> + reply pesan = isi pesan itu jadi konteks
    if (!q) { q = konteks.text; konteks = { text: '', dariAi: false } } // .ai tanpa teks + reply = isi pesan itu pertanyaannya
    const sumber = sumberGambar(msg, m)
    if (sumber?.lottie) return reply('❌ Stiker jenis Lottie belum bisa dibaca AI.')
    if (!q && sumber) q = `Jelaskan isi ${sumber.jenis} ini.`
    const opsi = opsiJatah(c, me)
    if (!q) return reply(`🤖 *TANYA AI*\n${THIN}\nGunakan: *.ai <pertanyaan>* (maks ${qMaks()} karakter)\nBisa juga reply pesan lalu ketik *.ai*\n🖼️ Foto/stiker/video: kirim foto/video dengan caption *.ai*, atau reply medianya; video & animasi hanya satu frame (model AI harus mendukung gambar)\nReply jawaban AI + *.ai <pertanyaan>* untuk melanjutkan obrolan\n${teksJatah(limit.cek(opsi))}\n🧠 Tanpa ingatan: AI hanya membaca pertanyaanmu, gambarnya, dan pesan yang kamu reply.\n⏳ AI hanya melayani 1 orang pada satu waktu.`)
    const qMax = qMaks()
    if (q.length > qMax) return reply(`❌ Pertanyaan terlalu panjang (${q.length} karakter). Maksimal ${qMax}.`)
    // Jatah habis = tolak lebih awal, sebelum "AI sibuk". Hitungan belum naik (cek).
    const cekJatah = limit.cek(opsi)
    if (!cekJatah.ok) { catatHabis(c, me, cekJatah); return reply(limit.teksHabis('.ai', cekJatah)) }
    if (running) return reply('⏳ AI sedang memproses pertanyaan lain. Coba lagi sebentar lagi (jatahmu tidak berkurang).')

    // Slot proses diambil SINKRON sebelum await apa pun supaya dua pesan serentak tidak lolos bersamaan.
    const ctrl = new AbortController()
    running = { key: me.key, since: Date.now(), ctrl }
    let jatah = null
    let berhasil = false
    try {
      const B = api.core.PENGATURAN.v
      const provider = B.ai_api_provider === 'gemini' ? 'gemini' : 'openai'
      const apiLabel = provider === 'gemini' ? 'Gemini' : 'API'
      const adaApi = provider === 'gemini' ? !!B.ai_api_key : !!B.ai_api_url // Gemini cukup key; OpenAI butuh URL

      // Gambar diperiksa dan disiapkan SEBELUM jatah diambil. Gambar tidak pernah dibuang diam-diam:
      // model yang tidak bisa melihat dilewati, supaya AI tidak mengarang isi gambar.
      let pakaiLokal = B.ai_lokal
      let alasanLokal = 'lokal dimatikan (ai_lokal = tidak)'
      const apiLihat = !sumber || B.ai_api_gambar
      let gambar = null
      if (sumber) {
        if (pakaiLokal) {
          try {
            if (!await cekVision(cf)) { pakaiLokal = false; alasanLokal = `model *${cf.model}* tidak bisa melihat gambar` }
          } catch (e) { pakaiLokal = false; alasanLokal = alasanOllama(cf, e) }
        }
        if (!pakaiLokal && !(adaApi && apiLihat)) {
          const alasanApi = !adaApi ? 'API cadangan belum diisi' : 'AI_API_GAMBAR = tidak'
          log(`⚠️ .ai gambar ditolak (${me.key}): ${alasanLokal}; ${alasanApi}`)
          return reply(`❌ AI belum bisa melihat ${sumber.jenis}: ${alasanLokal}; ${alasanApi}.\n🎟️ Jatahmu tidak berkurang.`)
        }
        try { gambar = await siapkanGambar(sock, sumber) }
        catch (e) {
          log(`⚠️ .ai gagal membaca ${sumber.jenis} (${me.key}): ${String(e.message).split('\n')[0]}`)
          const nama = sumber.jenis[0].toUpperCase() + sumber.jenis.slice(1)
          const sebab = /^ukuran file/.test(e.message) ? `${nama} terlalu besar: ${e.message}.` : `${nama} tidak bisa dibaca. Coba kirim ulang, lalu ulangi *.ai*.`
          return reply(`❌ ${sebab}\n🎟️ Jatahmu tidak berkurang.`)
        }
      }
      const teks = susunTanya(q, konteks)
      // Beri tahu AI apa yang dilihatnya, supaya frame pertama tidak disangka gambar diam.
      const keterangan = !sumber ? ''
        : sumber.media?.isVideo ? `[Terlampir: 1 ${sumber.jenis} dari pengguna; yang terlihat hanya ${gambar.detik ? `satu frame pada detik ke-${gambar.detik}` : 'frame pertamanya'}, tanpa gerakan dan suara]`
        : gambar.gerak ? `[Terlampir: 1 ${sumber.jenis} animasi dari pengguna; yang terlihat hanya frame pertamanya]`
        : `[Terlampir: 1 ${sumber.jenis} dari pengguna]`
      const tanya = sumber ? `${keterangan}\n${teks}` : teks
      // Jatah diambil DI SINI (setelah pertanyaan & gambar siap, sebelum AI dipanggil): penolakan gambar
      // di atas tidak boleh memakan jatah. Gagal menjawab = kembalikan(token) di blok finally.
      jatah = limit.ambil(opsi)
      if (!jatah.ok) { catatHabis(c, me, jatah); return reply(limit.teksHabis('.ai', jatah)) }
      // URUTAN: (1) Ollama lokal -> (2) API cadangan (AI_API_* di env start.bat/start.sh). Jatah hanya terpakai kalau salah satunya menjawab.
      const t0 = Date.now()
      let text = ''
      let via = ''
      const gagal = [] // alasan tiap tahap yang gagal
      if (pakaiLokal) {
        const timer = setTimeout(() => ctrl.abort(), cf.timeoutSec * 1000)
        try {
          const data = await ollama(cf, '/api/chat', {
            model: cf.model,
            stream: false,
            keep_alive: '10m',
            messages: [{ role: 'system', content: cf.prompt }, { role: 'user', content: tanya, ...(gambar && { images: [gambar.b64] }) }], // tidak ada riwayat: 1 proses 1 jawaban
            options: { num_predict: cf.maxTokens, temperature: cf.temperature },
          }, ctrl)
          text = String(data?.message?.content || '').trim()
          if (text) via = 'lokal'; else gagal.push('lokal memberi jawaban kosong')
        } catch (e) {
          gagal.push(ctrl.signal.aborted ? (api.isShuttingDown() ? 'bot sedang dimatikan' : `Ollama melewati batas waktu ${cf.timeoutSec} detik`)
            : /fetch failed|ECONNREFUSED/i.test(String(e.message) + String(e.cause?.code || '')) ? 'Ollama tidak bisa dihubungi'
            : e.status === 404 ? `model *${cf.model}* tidak ditemukan di Ollama`
            : String(e.message).split('\n')[0].slice(0, 120))
        } finally { clearTimeout(timer) }
      } else gagal.push(alasanLokal)

      if (!text && adaApi && apiLihat && !api.isShuttingDown()) {
        if (B.ai_lokal) log(`⚠️ .ai lokal gagal (${gagal[gagal.length - 1]}), pindah ke ${apiLabel}`)
        const ctrl2 = new AbortController()
        running.ctrl = ctrl2
        const timer2 = setTimeout(() => ctrl2.abort(), B.api_timeout_detik * 1000)
        try {
          const o = {
            url: B.ai_api_url, key: B.ai_api_key, model: B.ai_api_model,
            messages: [{ role: 'system', content: cf.prompt }, { role: 'user', content: tanya, ...(gambar && { images: [gambar] }) }],
            temperature: cf.temperature, maxTokens: cf.maxTokens, signal: ctrl2.signal,
          }
          text = provider === 'gemini' ? await chatGemini(o) : await chatOpenAI(o)
          if (text) via = apiLabel; else gagal.push(`${apiLabel} memberi jawaban kosong`)
        } catch (e) {
          gagal.push(ctrl2.signal.aborted && api.isShuttingDown() ? 'bot sedang dimatikan' : `${apiLabel}: ${bersih(e.message, B.ai_api_key)}`)
        } finally { clearTimeout(timer2) }
      } else if (!text && !apiLihat) {
        gagal.push('API cadangan tidak dipakai untuk gambar (AI_API_GAMBAR = tidak)')
      } else if (!text) {
        gagal.push(provider === 'gemini' ? 'kunci Gemini (AI_API_KEY) belum diisi' : 'API cadangan belum diisi')
      }

      if (!text) {
        const why = gagal.join('; ')
        log(`⚠️ .ai gagal (${me.key}): ${why}`)
        return reply(`❌ AI gagal menjawab: ${why}.\n🎟️ Jatahmu dikembalikan.`)
      }
      // Jawaban sudah ada: jatah resmi terpakai (tidak dikembalikan di blok finally).
      if (text.length > ANSWER_MAX) text = text.slice(0, ANSWER_MAX).trimEnd() + '…'
      const sec = ((Date.now() - t0) / 1000).toFixed(1)
      log(`🤖 .ai ${me.key} via=${via} model=${via === 'lokal' ? cf.model : B.ai_api_model} temp=${cf.temperature} ${sec}s ${text.length} karakter${konteks.text ? ` (+konteks ${konteks.text.length})` : ''}${sumber ? ` (+${sumber.jenis})` : ''}`)
      // Jawaban langsung tampil tanpa header/nama model; info kecepatan & sisa jatah di bawah.
      // Awalan "\n${THIN}\n⏱️ " WAJIB tetap: quotedText() memakainya untuk membuang footer saat di-reply.
      const hasil = await reply(`${text}\n${THIN}\n⏱️ ${sec} dtk${via !== 'lokal' ? ` • via ${via}` : ''}${limit.teksSisa(jatah)}`)
      berhasil = true
      return hasil
    } finally {
      // Jaring pengaman: error tak terduga / kiriman gagal = jatah kembali (kecuali owner dan token hari lalu).
      if (jatah && !jatah.bebas && !berhasil) { try { limit.kembalikan(jatah.token) } catch {} }
      running = null
    }
  }

  async function cmdModel(c) {
    const { arg, reply } = c
    const cf = cfg()
    const name = String(arg || '').trim().split(/\s+/)[0]
    let list = null; let err = ''
    try { list = await installedModels(cf) } catch (e) { err = /fetch failed|ECONNREFUSED|timeout|aborted/i.test(String(e.message) + String(e.cause?.code || '') + e.name) ? 'Ollama tidak bisa dihubungi' : String(e.message).split('\n')[0] }
    if (!name) {
      let lihat = ''
      if (list) { try { lihat = `\nBisa lihat gambar: ${await cekVision(cf) ? 'ya ✅' : 'tidak ❌'}` } catch {} }
      return reply(`🧠 *MODEL AI*\n${THIN}\nAktif: *${cf.model}*${lihat}\nHost: ${cf.host}\nTerpasang: ${list ? (list.length ? list.map((x) => (x === cf.model ? `*${x}* ✅` : x)).join(', ') : '(kosong)') : `⚠️ ${err}`}\n\nGanti: *.aimodel <nama>* (contoh: .aimodel gemma3:270m)`)
    }
    if (!/^[A-Za-z0-9._:\/-]{1,100}$/.test(name)) return reply('❌ Nama model tidak valid.')
    if (!list) return reply(`❌ Tidak bisa memeriksa daftar model: ${err}.\nModel tidak diganti.`)
    const hit = list.find((x) => x === name) || list.find((x) => x === name + ':latest')
    if (!hit) return reply(`❌ Model *${name}* belum terpasang di Ollama.\nTerpasang: ${list.join(', ') || '(kosong)'}\nPasang dulu di terminal: ollama pull ${name}`)
    patch({ model: hit })
    log(`🧠 .aimodel -> ${hit}`)
    return reply(`✅ Model AI sekarang: *${hit}*`)
  }

  async function cmdPrompt(c) {
    const { arg, reply } = c
    const cf = cfg()
    const t = String(arg || '').trim()
    if (!t) return reply(`📝 *SYSTEM PROMPT AI*\n${THIN}\n${cf.prompt}\n${THIN}\nGanti: *.aiprompt <teks>* (maks ${PROMPT_MAX} karakter, boleh beberapa baris)\nKembali ke bawaan: *.aiprompt reset*`)
    if (t.toLowerCase() === 'reset') { const cur = store.read(); delete cur.prompt; store.save(cur); return reply('✅ System prompt dikembalikan ke bawaan.') }
    if (t.length > PROMPT_MAX) return reply(`❌ Terlalu panjang (${t.length}). Maksimal ${PROMPT_MAX} karakter.`)
    patch({ prompt: t })
    log(`📝 .aiprompt diubah (${t.length} karakter)`)
    return reply(`✅ System prompt diperbarui (${t.length} karakter).`)
  }

  async function cmdTemp(c) {
    const { arg, reply } = c
    const cf = cfg()
    const t = String(arg || '').trim().toLowerCase()
    if (!t) {
      return reply(`🌡️ *TEMPERATURE AI*\n${THIN}\nSekarang: *${cf.temperature}*\nBawaan: ${DEFAULTS.temperature}\nRentang: ${TEMP_MIN} – ${TEMP_MAX}\n\nGanti: *.aitemp <angka>* (contoh: .aitemp 0.5)\nKembali ke bawaan: *.aitemp reset*\n\n• 0 – 0.3 : stabil & konsisten, cocok untuk fakta\n• 0.4 – 0.9 : seimbang\n• 1 ke atas : makin kreatif, tapi lebih mudah ngawur`)
    }
    if (t === 'reset') {
      const cur = store.read(); delete cur.temperature; store.save(cur)
      log('🌡️ .aitemp -> reset')
      return reply(`✅ Temperature dikembalikan ke bawaan: *${DEFAULTS.temperature}*`)
    }
    if (!/^\d+([.,]\d+)?$/.test(t)) return reply(`❌ Angka tidak valid. Pakai angka ${TEMP_MIN}–${TEMP_MAX}, contoh: *.aitemp 0.5*`)
    const v = Math.round(Number(t.replace(',', '.')) * 100) / 100
    if (!Number.isFinite(v) || v < TEMP_MIN || v > TEMP_MAX) return reply(`❌ Di luar rentang. Temperature harus ${TEMP_MIN}–${TEMP_MAX}.`)
    patch({ temperature: v })
    log(`🌡️ .aitemp -> ${v}`)
    return reply(`✅ Temperature AI sekarang: *${v}*`)
  }

  // ----- Dipakai modul lain (.translate): satu jawaban teks, berbagi kunci "satu proses AI" dengan .ai -----
  const adaApiAi = () => {
    const B = api.core.PENGATURAN.v
    return B.ai_api_provider === 'gemini' ? !!B.ai_api_key : !!B.ai_api_url
  }
  const tersedia = () => !!api.core.PENGATURAN.v.ai_lokal || adaApiAi()
  // Hasil: { text, via } atau { sibuk: true }. Gagal = melempar galat (tanpa kunci API di pesannya).
  async function teks({ key, system, prompt, temperature, maxTokens }) {
    if (running) return { sibuk: true }
    let ctrl = new AbortController()
    running = { key, since: Date.now(), ctrl }
    try {
      const B = api.core.PENGATURAN.v
      const cf = cfg()
      const messages = [{ role: 'system', content: system }, { role: 'user', content: prompt }]
      const gagal = []
      if (B.ai_lokal) {
        const timer = setTimeout(() => ctrl.abort(), cf.timeoutSec * 1000)
        try {
          const data = await ollama(cf, '/api/chat', { model: cf.model, stream: false, keep_alive: '10m', messages, options: { num_predict: maxTokens, temperature } }, ctrl)
          const text = String(data?.message?.content || '').trim()
          if (text) return { text, via: 'lokal' }
          gagal.push('lokal memberi jawaban kosong')
        } catch (e) { gagal.push(alasanOllama(cf, e)) }
        finally { clearTimeout(timer) }
      }
      if (adaApiAi() && !api.isShuttingDown()) {
        ctrl = new AbortController()
        running.ctrl = ctrl
        const timer = setTimeout(() => ctrl.abort(), B.api_timeout_detik * 1000)
        try {
          const o = { url: B.ai_api_url, key: B.ai_api_key, model: B.ai_api_model, messages, temperature, maxTokens, signal: ctrl.signal }
          const text = B.ai_api_provider === 'gemini' ? await chatGemini(o) : await chatOpenAI(o)
          if (text) return { text, via: 'API' }
          gagal.push('API memberi jawaban kosong')
        } catch (e) { gagal.push(bersih(e.message, B.ai_api_key)) }
        finally { clearTimeout(timer) }
      }
      throw new Error(gagal.join('; ') || 'AI belum disiapkan')
    } finally { running = null }
  }

  const OWNER_CMDS = new Set(['.aimodel', '.aiprompt', '.aitemp'])
  return {
    name: 'ai',
    expose: { teks, tersedia },
    menuOrder: 40,
    menus: {
      hiburan: `▸ *.ai <pertanyaan>* — tanya AI lokal/API; reply pesan untuk jadi konteks, bisa lihat foto/stiker/video (limit harian member, tanpa ingatan)`,
      pengaturan: `▸ *.aimodel [nama]* — lihat/ganti model Ollama (owner)
▸ *.aiprompt [teks/reset]* — lihat/ganti system prompt (owner)
▸ *.aitemp [0-2/reset]* — lihat/ganti temperature AI (owner)`,
    },
    cmds: ['.ai', '.aimodel', '.aiprompt', '.aitemp'],
    async run(c) {
      if (OWNER_CMDS.has(c.cmd) && !c.isOwner) return c.reply('❌ Khusus owner.')
      switch (c.cmd) {
        case '.ai': return cmdAi(c)
        case '.aimodel': return cmdModel(c)
        case '.aiprompt': return cmdPrompt(c)
        case '.aitemp': return cmdTemp(c)
      }
    },
    flush() { try { running?.ctrl.abort() } catch {} }, // saat shutdown: hentikan proses AI, jatah dikembalikan di blok finally
  }
}
