// modul/gambar/index.js — Pencarian gambar: .pin .pixiv dan saklar .nsfw
// Dipindahkan dari virgobot.js tanpa perubahan perilaku. Modul ini dimuat otomatis oleh loader (folder modul/).
// "direct": perintah dijalankan langsung dengan konteks lengkap (sock, msg, m, jid, isGroup, isOwner, realOwner, from, text, first, arg, cmd,
// send, reply, react, submit, cutNotice) dan galatnya ditangani sama seperti perintah inti. Fungsi/variabel inti diambil lewat api.core.

const fs = require('fs')

module.exports = (api) => {
  const core = api.core

  // .nsfw — di chat pribadi: owner mengatur bawaan bot (nsfwPixiv);
  // di grup: admin grup atau owner mengatur khusus grup itu (config.json: nsfwGroups).
  async function cmd_nsfw(mctx) {
    const { arg, isGroup, isOwner, jid, msg, reply, sock } = mctx
    const { findParticipant, getMeta, isAdminP, loadConf, log, nsfwAktif, saveConf, senderIds } = core
    if (!isGroup && !isOwner) return reply('❌ Khusus owner atau bot.')
    const c = loadConf()
    const v = arg.toLowerCase()
    const on = v === 'on' || v === '1' || v === 'aktif' || v === 'true'
    const off = v === 'off' || v === '0' || v === 'nonaktif' || v === 'false'
    const status = () => {
      const bawaan = `Bawaan bot (chat pribadi): *${c.nsfwPixiv ? 'aktif' : 'nonaktif'}*`
      if (!isGroup) return `Status NSFW:\n${bawaan}`
      const kustom = typeof c.nsfwGroups[jid] === 'boolean'
      return `Status NSFW:\nGrup ini: *${nsfwAktif(jid) ? 'aktif' : 'nonaktif'}*${kustom ? '' : ' (mengikuti bawaan bot)'}\n${bawaan}`
    }
    if (!on && !off) {
      return reply(status() + `\nGunakan: *.nsfw aktif* atau *.nsfw nonaktif*` + (isGroup ? '\nHanya admin grup atau owner yang bisa mengubah.' : ''))
    }
    if (isGroup) {
      let boleh = isOwner
      if (!boleh) {
        try { boleh = isAdminP(findParticipant(await getMeta(sock, jid), senderIds(msg))) }
        catch (e) { log(`⚠️ .nsfw: cek admin gagal (${String(e.message).split('\n')[0]})`) }
      }
      if (!boleh) return reply('❌ Hanya admin grup atau owner yang bisa mengubah .nsfw di grup ini.')
      c.nsfwGroups[jid] = on
      saveConf(c)
      log(`${on ? '🔞' : '🛡️'} NSFW grup ${on ? 'diaktifkan' : 'dimatikan'} (${jid})`)
      return reply(on
        ? '✅ NSFW di grup ini diaktifkan (Pixiv, .sauce, .danbooru, .gelbooru, .kodenuklir).\n\n⚠️ Catatan: Sebaiknya jangan terlalu gegabah.'
        : '✅ NSFW di grup ini dimatikan.')
    }
    c.nsfwPixiv = on
    saveConf(c)
    log(`${on ? '🔞 NSFW bawaan bot diaktifkan' : '🛡️ NSFW bawaan bot dimatikan'}`)
    return reply(on
      ? '✅ NSFW bawaan bot (chat pribadi) diaktifkan (Pixiv, .sauce, .danbooru, .gelbooru, .kodenuklir).\n\n⚠️ Catatan: Sebaiknya jangan terlalu gegabah.'
      : '✅ NSFW bawaan bot (chat pribadi) dimatikan.')
  }

  // .pin
  async function cmd_pin(mctx) {
    const { arg, from, jid, m, msg, react, reply, send, submit } = mctx
    const { IMG_SEARCH_COUNT, MAX_VIDEO_MB, PINTEREST_HOSTS, cleanTmp, downloadPinimg, downloadPinterestPinImage, downloadVideo, fetchPinterestPinPage, findUrl, isAllowedUrl, isPinterestHost, log, pinRemember, pinterestPinId, pinterestSearch, platformErrorText, recordResult, resolvePinterestShortLink, tryGalleryFallback, uid, ytdlpWhy } = core
    const inputUrl = findUrl(arg, m)
    if (inputUrl && (!isAllowedUrl(inputUrl, PINTEREST_HOSTS) || !isPinterestHost(inputUrl))) return reply('❌ Link ini bukan dari Pinterest.')
    const pinIdFromUrl = inputUrl ? pinterestPinId(inputUrl) : null
    const isPinLink = !!(pinIdFromUrl || (inputUrl && (() => { try { return new URL(inputUrl).hostname.toLowerCase().endsWith('pin.it') } catch { return false } })()))
    if (inputUrl && !isPinLink) return reply('❌ Link pin Pinterest tidak valid.')
    if (!inputUrl && !arg) return reply('Gunakan: *.pin <kata kunci>* atau kirim link pin Pinterest (gambar/video).')
    return submit(async () => {
      const prefix = `pin_${uid()}`
      try {
        if (isPinLink) {
          let pinUrl = inputUrl
          if (!pinIdFromUrl) pinUrl = await resolvePinterestShortLink(pinUrl)
          const pinId = pinterestPinId(pinUrl)
          if (!pinId) throw new Error('pin tidak ditemukan')
          await reply('📌 Mengambil pin...')
          const canonUrl = `https://www.pinterest.com/pin/${pinId}/`
          const page = await fetchPinterestPinPage(pinUrl, pinId)
          const caption = `📌 Pinterest: ${canonUrl}`
          if (page.video) {
            // Pin video: yt-dlp -> ambil langsung dari halaman -> gallery-dl (semua ada di downloadVideo / tryGalleryFallback)
            const outF = `tmp/${prefix}.mp4`
            try {
              await reply('🎬 Pin ini video, mengunduh...')
              await downloadVideo(canonUrl, outF)
              const size = fs.statSync(outF).size
              if (size > MAX_VIDEO_MB * 1024 * 1024) { await reply(`❌ Video terlalu besar (${(size / 1048576).toFixed(1)} MB).`); return }
              const hasil = await send({ video: fs.readFileSync(outF), mimetype: 'video/mp4', caption }, { quoted: msg })
              recordResult(hasil, jid, from)
              log(`✅ .pin video selesai: ${pinId}`)
              return
            } catch (e) {
              // Deteksi video hanya tebakan (page.weak) dan ada gambar: kirim gambarnya saja
              if (page.weak && page.imageUrl) log(`⚠️ .pin ${pinId}: bukan video sungguhan (${ytdlpWhy(e)}), kirim gambar`)
              else {
                if (await tryGalleryFallback(canonUrl, e, `${prefix}_g`, async (content) => recordResult(await send(content, { quoted: msg }), jid, from))) return
                log(`❌ .pin video: ${ytdlpWhy(e)}`)
                await reply('❌ Gagal mengunduh video pin: ' + platformErrorText(e)).catch(() => {})
                return
              }
            }
          }
          const buf = await downloadPinterestPinImage(page.imageUrl, pinUrl, prefix)
          const hasil = await send({ image: buf, caption }, { quoted: msg })
          recordResult(hasil, jid, from)
          log(`✅ .pin link selesai: ${pinId}`)
          return
        }
        log(`📌 Pinterest: ${arg}`)
        await reply(`📌 Mencari "${arg}"...`)
        const urls = await pinterestSearch(arg, IMG_SEARCH_COUNT)
        if (!urls.length) { await reply('❌ Tidak ada hasil.'); return }
        let sent = 0
        for (const u of urls) {
          try {
            const buf = await downloadPinimg(u)
            const hasil = await send({ image: buf, caption: `📌 Pinterest: ${arg}` }, { quoted: msg })
            recordResult(hasil, jid, from)
            sent++
            pinRemember(arg, u)
            log(`🔗 .pin gambar: ${u}`)
          } catch (e) { log(`⚠️ Pinimg gagal: ${e.message}`) }
        }
        log(`✅ .pin selesai: ${sent}/${urls.length}`)
        if (!sent) await reply('❌ Gambar gagal diunduh.')
      } catch (e) {
        log(`❌ .pin: ${e.message.split('\n')[0]}`)
        const msgErr = isPinLink ? '❌ Pin tidak ditemukan atau tidak bisa dibuka.' : '❌ Gagal: ' + e.message.split('\n')[0]
        if (isPinLink && /gambar|resolusi|thumbnail|placeholder|ukuran|pinimg/i.test(e.message)) await reply('❌ Gambar pin tidak bisa diambil dengan benar.').catch(() => {})
        else await reply(msgErr).catch(() => {})
      } finally { cleanTmp(prefix); await react('') }
    })
  }

  // .pixiv — kirim ugoira (animasi) sebagai video MP4 berulang.
  async function kirimPixivUgoira(mctx, id, title) {
    const { from, jid, msg, send } = mctx
    const { MAX_VIDEO_MB, cleanTmp, ensureWhatsAppVideo, fetchPixivUgoira, recordResult, uid } = core
    const prefix = `pixiv_ugoira_${uid()}`
    const outFile = `tmp/${prefix}.mp4`
    try {
      await fetchPixivUgoira(id, outFile)
      await ensureWhatsAppVideo(outFile, `.pixiv ugoira ${id}`)
      const size = fs.statSync(outFile).size
      if (size > MAX_VIDEO_MB * 1024 * 1024) throw new Error('video ugoira terlalu besar')
      const caption = `🎨 ${title || '(tanpa judul)'} (ugoira)\nhttps://www.pixiv.net/artworks/${id}`
      const hasil = await send({
        video: fs.readFileSync(outFile),
        mimetype: 'video/mp4',
        gifPlayback: true,
        caption,
      }, { quoted: msg })
      recordResult(hasil, jid, from)
    } finally {
      cleanTmp(prefix)
    }
  }

  // .pixiv
  async function cmd_pixiv(mctx) {
    const { arg, from, jid, m, msg, react, reply, send, submit } = mctx
    const { IMG_SEARCH_COUNT, PENGATURAN, PIXIV_COOKIE, extractPixivId, fetchPixivImage, fetchPixivLinkMetadata, findUrl, isAllowedUrl, isPixivHost, log, nsfwAktif, pixivSearch, recordResult } = core
    const inputUrl = findUrl(arg, m)
    if (inputUrl && (!isAllowedUrl(inputUrl, ['pixiv.net']) || !isPixivHost(inputUrl))) return reply('❌ Link ini bukan dari Pixiv.')
    const pixivId = inputUrl ? extractPixivId(inputUrl) : null
    if (inputUrl && !pixivId) return reply('❌ Link Pixiv tidak valid.')
    if (!inputUrl && !arg) return reply('Gunakan: *.pixiv <kata kunci>*\nLink ilustrasi/ugoira Pixiv juga didukung.')
    const nsfwOn = nsfwAktif(jid)
    const tampilkanAi = (((PENGATURAN && PENGATURAN.v) || {}).pixiv_tampilkan_ai) === true
    return submit(async () => {
      try {
        if (pixivId) {
          log(`🎨 Pixiv link: ${pixivId}`)
          await reply('🎨 Mengambil ilustrasi Pixiv...')
          let metadata = null
          try { metadata = await fetchPixivLinkMetadata(pixivId) }
          catch (e) { log(`⚠️ Metadata Pixiv ${pixivId} tidak terbaca: ${e.message}`) }
          const restrict = metadata && Number.isFinite(metadata.xRestrict) ? metadata.xRestrict : 1
          if (metadata?.isAi && !tampilkanAi) {
            await reply('❌ Ilustrasi ini dibuat oleh AI. Atur pixiv_tampilkan_ai = ya di pengaturan.ini lalu restart bot untuk menampilkannya.')
            return
          }
          if (restrict > 0 && !nsfwOn) {
            await reply('❌ Konten ini hanya bisa dibuka jika .nsfw aktif.')
            return
          }
          if (restrict > 0 && !PIXIV_COOKIE) {
            await reply('❌ Konten R-18 butuh PIXIV_COOKIE yang terisi di start.bat/start.sh.')
            return
          }
          if (metadata?.isUgoira) {
            try {
              await kirimPixivUgoira(mctx, pixivId, metadata.title)
              log(`✅ .pixiv link ugoira selesai: ${pixivId}`)
            } catch (e) {
              log(`⚠️ .pixiv link ugoira ${pixivId} gagal: ${String(e.message).split('\n')[0]}`)
              await reply(/terlalu besar/i.test(e.message)
                ? `❌ Animasi ugoira terlalu besar (maks ${core.MAX_VIDEO_MB} MB).`
                : '❌ Animasi ugoira tidak bisa dibuka.')
            }
            return
          }
          let buf
          try { buf = await fetchPixivImage(pixivId) }
          catch (e) {
            log(`⚠️ .pixiv link ${pixivId} gagal: ${String(e.message).split('\n')[0]}`)
            await reply(restrict > 0
              ? '❌ Gagal membuka ilustrasi R-18. Pastikan PIXIV_COOKIE masih berlaku.'
              : '❌ Ilustrasi tidak bisa dibuka.')
            return
          }
          const title = metadata?.title || '(tanpa judul)'
          const pageCount = metadata?.pageCount || 1
          const pageNote = pageCount > 1 ? ` (halaman 1 dari ${pageCount})` : ''
          const hasil = await send({ image: buf, caption: `🎨 ${title}${pageNote}\nhttps://www.pixiv.net/artworks/${pixivId}` }, { quoted: msg })
          recordResult(hasil, jid, from)
          log(`✅ .pixiv link selesai: ${pixivId}`)
          return
        }
        log(`🎨 Pixiv: ${arg}`)
        await reply(`🎨 Mencari "${arg}"...`)
        const results = await pixivSearch(arg, IMG_SEARCH_COUNT, nsfwOn)
        if (!results.length) { await reply('❌ Tidak ada hasil.'); return }
        let sent = 0
        for (const r of results) {
          try {
            if (r.illustType === 2) {
              await kirimPixivUgoira(mctx, r.id, r.title)
              sent++
              continue
            }
            const buf = await fetchPixivImage(r.id)
            const hasil = await send({ image: buf, caption: `🎨 ${r.title || '(tanpa judul)'}\nhttps://www.pixiv.net/artworks/${r.id}` }, { quoted: msg })
            recordResult(hasil, jid, from)
            sent++
          } catch (e) { log(`⚠️ Ilustrasi ${r.id} gagal: ${e.message}`) }
        }
        log(`✅ .pixiv selesai: ${sent}/${results.length}`)
        if (!sent) await reply('❌ Gagal mengunduh ilustrasi.')
      } catch (e) {
        log(`❌ .pixiv: ${e.message.split('\n')[0]}`)
        const errText = /Tidak ada ilustrasi/i.test(e.message)
          ? '❌ Gagal: ' + e.message
          : '❌ Ilustrasi tidak ditemukan atau tidak bisa dibuka.'
        await reply(errText).catch(() => {})
      } finally { await react('') }
    })
  }

  const HANDLERS = {
    '.nsfw': cmd_nsfw,
    '.pin': cmd_pin,
    '.pixiv': cmd_pixiv,
  }

  return {
    name: 'gambar',
    menuOrder: 5,
    menus: {
      carigambar: `▸ *.pin <kata kunci/link>* — 1 gambar Pinterest (link pin video juga bisa)
▸ *.pixiv <kata kunci/link>* — 1 ilustrasi Pixiv (ugoira/animasi dikirim sebagai video; saat *.nsfw* aktif: campuran SFW/NSFW acak; hasil AI disembunyikan kecuali pixiv_tampilkan_ai = ya di pengaturan.ini)`,
      pengaturan: `▸ *.nsfw on/off* — konten dewasa Pixiv, .sauce, .danbooru, .gelbooru, .kodenuklir (chat pribadi: owner; di grup: admin grup atau owner)`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
  }
}
