// modul/nhentai/index.js — .kodenuklir (alias .nhentai): kirim gallery nhentai sebagai PDF
// API key dari env start.bat/start.sh (NHENTAI_API_KEY -> PENGATURAN.v.nhentai_api_key). Wajib .nsfw aktif untuk chat terkait (config.json: nsfwPixiv bawaan / nsfwGroups per grup).
// Memakai nhentai API v2 (GET /api/v2/galleries/{id}, GET /api/v2/cdn) lalu tiap halaman diubah ke JPEG lewat ffmpeg (bila perlu) dan dirangkai jadi PDF.
// Koneksi lewat _inti/jaringan.js (DoH): halaman diunduh paralel (kunci `nhentai_paralel`), tiap halaman dicoba ulang
// bergiliran ke semua server CDN dari /api/v2/cdn (+ i.nhentai.net) memakai koneksi keep-alive, dengan batas waktu
// per halaman `nhentai_timeout_detik`. Halaman JPEG yang lebarnya sudah <= MAX_PDF_PX langsung dipakai tanpa ffmpeg.

const fs = require('fs')
const { aliasTeks } = require('../_inti/alias')
const { fetchAman } = require('../_inti/jaringan')

module.exports = (api) => {
  const core = api.core
  const P = () => core.PENGATURAN.v
  const BASE = 'https://nhentai.net/api/v2'
  const MAX_PDF_PX = 1400 // lebar gambar di PDF (dibatasi supaya ukuran PDF wajar)
  const PERCOBAAN_MAKS = 8 // percobaan unduh satu halaman (bergiliran server CDN)
  const COBA_MIN_MS = 6000 // batas waktu minimum satu percobaan halaman
  const COBA_MAKS_MS = 12000 // batas waktu maksimum satu percobaan halaman (koneksi menggantung cepat ditinggalkan)
  const FFMPEG_PARALEL = 2 // proses ffmpeg bersamaan maksimal (semua .kodenuklir di modul ini)

  const ua = () => `VirgoBot/${core.BOT_VERSION} (+https://github.com/artallen-n/wa-virgobot)`

  const scrub = (text, secrets) => {
    let out = String(text || '')
    for (const s of secrets) if (s) out = out.split(s).join('***')
    return out.split('\n')[0].slice(0, 200)
  }

  const parseExclude = (raw) => [...new Set(String(raw || '').split(/[,\n]+/).map((t) => t.trim().toLowerCase().replace(/^-+/, '')).filter(Boolean))]

  const rapikanServer = (raw) => {
    const s = String(raw || '').trim()
    if (!s) return ''
    return (s.startsWith('//') ? `https:${s}` : s).replace(/\/+$/, '')
  }

  // Pool kerja paralel: tiap item diproses maksimal `limit` sekaligus, urutan hasil tetap.
  async function jalankanPool(daftar, limit, kerja) {
    const hasil = new Array(daftar.length)
    let next = 0
    const jumlahPekerja = Math.max(1, Math.min(limit, daftar.length))
    const pekerja = Array.from({ length: jumlahPekerja }, async () => {
      while (true) {
        const i = next++
        if (i >= daftar.length) return
        hasil[i] = await kerja(daftar[i], i)
      }
    })
    await Promise.all(pekerja)
    return hasil
  }

  const parseCode = (arg) => {
    const s = String(arg || '').trim()
    if (!s) return null
    const m = s.match(/\/g\/(\d+)/) || s.match(/\/galleries\/(\d+)/) || s.match(/^(\d+)$/) || s.match(/\b(\d{2,})\b/)
    return m ? m[1] : null
  }

  // Baca lebar/tinggi dari penanda SOF JPEG
  function jpegSize(buf) {
    if (!buf || buf.length < 4 || buf[0] !== 0xFF || buf[1] !== 0xD8) return null
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xFF) { i++; continue }
      const marker = buf[i + 1]
      if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) { i += 2; continue }
      if (marker === 0xD9 || marker === 0xDA) break
      const len = buf.readUInt16BE(i + 2)
      if (len < 2) break
      const isSof = marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC
      if (isSof) {
        if (i + 8 >= buf.length) return null
        const h = buf.readUInt16BE(i + 5)
        const w = buf.readUInt16BE(i + 7)
        return w > 0 && h > 0 ? { w, h } : null
      }
      i += 2 + len
    }
    return null
  }

  // PDF minimal 1.4: tiap halaman = 1 gambar JPEG (DCTDecode), tanpa pustaka luar
  function buildPdf(images) {
    const chunks = []
    const offsets = [0]
    let size = 0
    const push = (b) => {
      const buf = Buffer.isBuffer(b) ? b : Buffer.from(String(b), 'latin1')
      chunks.push(buf)
      size += buf.length
    }
    const addObj = (num, parts) => {
      offsets[num] = size
      push(`${num} 0 obj\n`)
      for (const part of parts) push(part)
      push('\nendobj\n')
    }
    push(Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))
    addObj(1, ['<< /Type /Catalog /Pages 2 0 R >>'])
    const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
    addObj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`])
    images.forEach((img, i) => {
      const pageNum = 3 + i * 3
      const contNum = pageNum + 1
      const imgNum = pageNum + 2
      addObj(pageNum, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${img.w} ${img.h}] /Resources << /XObject << /Im0 ${imgNum} 0 R >> >> /Contents ${contNum} 0 R >>`])
      const stream = `q\n${img.w} 0 0 ${img.h} 0 0 cm\n/Im0 Do\nQ\n`
      addObj(contNum, [`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}endstream`])
      addObj(imgNum, [
        `<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.buf.length} >>\nstream\n`,
        img.buf,
        '\nendstream',
      ])
    })
    const totalObjs = 2 + 3 * images.length
    const xrefStart = size
    push(`xref\n0 ${totalObjs + 1}\n`)
    push('0000000000 65535 f \n')
    for (let n = 1; n <= totalObjs; n++) push(`${String(offsets[n] || 0).padStart(10, '0')} 00000 n \n`)
    push(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`)
    return Buffer.concat(chunks, size)
  }

  // Batasi ffmpeg bersamaan lintas perintah .kodenuklir (slot diserahkan langsung ke penunggu berikutnya).
  let ffAktif = 0
  const ffAntre = []
  async function denganFfmpeg(fn) {
    if (ffAktif >= FFMPEG_PARALEL) await new Promise((r) => ffAntre.push(r))
    else ffAktif++
    try {
      return await fn()
    } finally {
      const lanjut = ffAntre.shift()
      if (lanjut) lanjut()
      else ffAktif--
    }
  }

  const ekstensiDari = (rel) => String(rel).match(/\.([a-z0-9]{2,5})(?:\?|$)/i)?.[1]?.toLowerCase() || 'img'

  // .kodenuklir <kode> (alias .nhentai)
  async function cmd_kodenuklir(mctx) {
    const { arg, from, jid, msg, react, reply, send, submit } = mctx
    const { log, cleanTmp, recordResult, uid } = core
    const v = P()
    if (!core.nsfwAktif(jid)) return reply('🔞 .kodenuklir hanya bisa dipakai bila *.nsfw on* (admin grup atau owner menyalakannya dengan *.nsfw on*).')
    const key = String(v.nhentai_api_key || '').trim()
    if (!key) return reply('❌ .kodenuklir belum disiapkan (NHENTAI_API_KEY belum diisi di start.bat).')
    const code = parseCode(arg)
    if (!code) {
      return reply(`Gunakan: *.kodenuklir <kode>*\nContoh: *.kodenuklir 177013\nAlias: ${aliasTeks('.kodenuklir', { tebal: true, pemisah: ' / ' })}\nKonten dewasa: hanya saat *.nsfw on*.`)
    }
    const excluded = parseExclude(v.booru_exclude_tag)
    const timeoutMs = (Number(v.nhentai_timeout_detik) || 30) * 1000
    return submit(async () => {
      const prefix = `nh_${uid()}`
      const headers = { 'User-Agent': ua(), Accept: 'application/json', Authorization: `Key ${key}` }
      // Satu tugas antrean dibatasi TASK_TIMEOUT_MS (timeout_tugas_menit). Sisakan jeda untuk kirim PDF.
      const batasTugasMs = Number(core.TASK_TIMEOUT_MS) || 8 * 60 * 1000
      const batasTugas = Date.now() + batasTugasMs - 10000
      const pesanWaktuHabis = (done, total) => `waktu tugas habis (${done}/${total} halaman). Naikkan timeout_tugas_menit di pengaturan.ini [antrean] atau turunkan nhentai_timeout_detik.`
      try {
        log(`🔞 .kodenuklir ${code} untuk ${from}`)
        await reply(`🔞 Mengambil gallery ${code}...`)
        let res
        try {
          res = await core.withTimeout(fetchAman(`${BASE}/galleries/${code}`, { headers, timeoutMs }), timeoutMs + 2000, 'nhentai')
        } catch (e) {
          throw new Error(`gagal terhubung ke nhentai: ${scrub(e.message, [key])}`)
        }
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) throw new Error('API key nhentai ditolak, periksa NHENTAI_API_KEY di start.bat')
          if (res.status === 404) throw new Error('gallery tidak ditemukan')
          if (res.status === 429) throw new Error('terlalu banyak permintaan ke nhentai, coba lagi sebentar')
          throw new Error(`HTTP ${res.status}`)
        }
        const gallery = await res.json()
        if (!gallery || !gallery.id) throw new Error('data gallery tidak valid')

        // Tag yang dikecualikan di pengaturan.ini juga berlaku untuk gallery ini
        if (excluded.length) {
          const tagSet = new Set()
          for (const t of Array.isArray(gallery.tags) ? gallery.tags : []) {
            if (t && t.name) tagSet.add(String(t.name).toLowerCase())
            if (t && t.slug) tagSet.add(String(t.slug).toLowerCase())
          }
          const hit = excluded.find((t) => tagSet.has(t) || tagSet.has(t.replace(/\s+/g, '_')) || tagSet.has(t.replace(/\s+/g, '-')))
          if (hit) {
            await reply(`❌ Konten ini memuat tag yang dikecualikan di pengaturan.ini (${hit}).`)
            return
          }
        }

        const pages = (Array.isArray(gallery.pages) ? gallery.pages : []).filter((p) => p && typeof p.path === 'string' && p.path.trim())
        if (!pages.length) throw new Error('gallery tidak punya halaman')

        // Hasil akhir PDF di-cache (dibagi semua chat, umur mengikuti CACHE_TTL_MS di _inti/infra.js).
        // Kunci memuat kode, ukuran PDF, dan daftar halaman supaya gallery yang berubah tidak memakai PDF lama.
        const outPdf = `tmp/${prefix}.pdf`
        const pathHalaman = pages.map((p) => String(p.path).replace(/^\/+/, '')).join('|')
        await core.cachedProduce('.kodenuklir', ['pdf-v1', code, MAX_PDF_PX, pathHalaman], outPdf, async () => {
          // Alamat CDN diambil dari /api/v2/cdn (jangan tebak subdomain); i.nhentai.net jadi cadangan terakhir
          let servers = []
          try {
            const cdnRes = await core.withTimeout(fetchAman(`${BASE}/cdn`, { headers, timeoutMs }), timeoutMs + 2000, 'nhentai CDN')
            if (cdnRes.ok) {
              const j = await cdnRes.json()
              if (Array.isArray(j?.image_servers)) servers = j.image_servers.filter(Boolean).map(String)
            }
          } catch {}
          const daftarServer = [...new Set(servers.map(rapikanServer).filter(Boolean))]
          const urutanServer = daftarServer.length ? daftarServer : ['https://i.nhentai.net']
          const paralel = Math.max(1, Math.min(8, Math.floor(Number(v.nhentai_paralel) || 2)))
          // Total waktu satu halaman = nhentai_timeout_detik. Tiap percobaan dibatasi pendek (6-12 dtk) supaya
          // koneksi yang menggantung cepat ditinggalkan dan pindah ke server CDN lain.
          const jatahCobaMs = Math.max(COBA_MIN_MS, Math.min(COBA_MAKS_MS, Math.floor(timeoutMs / PERCOBAAN_MAKS)))
          const headerGambar = { 'User-Agent': ua(), Referer: 'https://nhentai.net/' }
          let selesai = 0

          // Unduh satu halaman: bergiliran server CDN + retry, total waktu satu halaman dibatasi timeoutMs
          // dan tidak boleh melewati batas tugas antrean.
          const unduhHalaman = async (i, berhenti) => {
            const rel = String(pages[i].path).replace(/^\/+/, '')
            const tenggat = Math.min(Date.now() + timeoutMs, batasTugas)
            let alasan = ''
            for (let coba = 0; coba < PERCOBAAN_MAKS; coba++) {
              if (berhenti()) break
              const kiri = tenggat - Date.now()
              if (kiri < 3000) break
              // Mulai dari server yang berbeda tiap halaman supaya beban tersebar, lalu pindah server saat retry.
              const server = urutanServer[(i + coba) % urutanServer.length]
              const jatah = Math.min(kiri, jatahCobaMs)
              try {
                const imgRes = await fetchAman(`${server}/${rel}`, { headers: headerGambar, timeoutMs: jatah, keepAlive: true })
                if (!imgRes.ok) { alasan = `HTTP ${imgRes.status}`; continue }
                const raw = await imgRes.buffer()
                if (raw.length) return raw
                alasan = 'kosong'
              } catch (e) {
                alasan = scrub(e.message, [key])
              }
            }
            if (Date.now() >= batasTugas - 3000) throw new Error(pesanWaktuHabis(selesai, pages.length))
            throw new Error(`halaman ${i + 1} gagal diunduh: ${alasan || 'melewati batas waktu'}`)
          }

          // Ubah halaman jadi JPEG yang aman untuk PDF; JPEG dengan lebar <= MAX_PDF_PX dipakai apa adanya (tanpa ffmpeg).
          const siapkanHalaman = async (i, raw) => {
            const rel = String(pages[i].path).replace(/^\/+/, '')
            const src = `tmp/${prefix}_src_${i}.${ekstensiDari(rel)}`
            const out = `tmp/${prefix}_out_${i}.jpg`
            let buf = raw
            let dim = jpegSize(raw)
            if (!dim || dim.w > MAX_PDF_PX) {
              try {
                fs.writeFileSync(src, raw)
                await denganFfmpeg(() => core.execFileP('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-frames:v', '1', '-vf', `scale='trunc(min(${MAX_PDF_PX},iw)/2)*2':-2`, '-q:v', '3', out]))
                buf = fs.readFileSync(out)
                dim = jpegSize(buf)
              } finally {
                try { fs.rmSync(src, { force: true }); fs.rmSync(out, { force: true }) } catch {}
              }
            }
            if (!dim) throw new Error(`halaman ${i + 1} tidak bisa diubah ke JPEG`)
            return { buf, w: dim.w, h: dim.h }
          }

          let batal = false
          const images = await jalankanPool(pages, paralel, async (p, i) => {
            if (batal) return null
            try {
              const raw = await unduhHalaman(i, () => batal)
              if (batal) return null
              const img = await siapkanHalaman(i, raw)
              selesai++
              return img
            } catch (e) {
              batal = true
              throw e
            }
          })

          fs.writeFileSync(outPdf, buildPdf(images))
        })
        const pdf = fs.readFileSync(outPdf)
        const rawTitle = String(gallery.title?.english || gallery.title?.pretty || gallery.title?.japanese || 'gallery').trim()
        const title = rawTitle || 'gallery'
        const safeTitle = title.replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'gallery'
        const cap =
          `📕 *${title}*\n` +
          `🔢 Kode: ${code}\n` +
          `📄 ${pages.length} halaman\n` +
          `🔗 https://nhentai.net/g/${code}/\n` +
          `🔞 Konten dewasa`
        const hasil = await send({ document: pdf, mimetype: 'application/pdf', fileName: `${safeTitle}_${code}.pdf`, caption: cap }, { quoted: msg })
        recordResult(hasil, jid, from)
        log(`✅ .kodenuklir ${code} (${pages.length} hlm, ${(pdf.length / 1048576).toFixed(1)} MB) terkirim`)
      } catch (e) {
        const why = scrub(e.message, [key])
        log(`❌ .kodenuklir gagal: ${why}`)
        await reply(`❌ Gagal .kodenuklir: ${why}`).catch(() => {})
      } finally { cleanTmp(prefix); await react('') }
    })
  }

  const HANDLERS = { '.kodenuklir': cmd_kodenuklir }

  return {
    name: 'nhentai',
    menuOrder: 7,
    menus: {
      carigambar: `▸ *.kodenuklir <kode>* (${aliasTeks('.kodenuklir')}) — kirim gallery nhentai sebagai PDF (wajib *.nsfw on*)`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
    _sim: { parseCode, parseExclude, jpegSize, buildPdf, rapikanServer, jalankanPool, ekstensiDari, PERCOBAAN_MAKS, COBA_MIN_MS, COBA_MAKS_MS, FFMPEG_PARALEL },
  }
}
