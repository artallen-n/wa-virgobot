// modul/hd/index.js — .hd (alias di _inti/alias.js): perbesar gambar sesuai hd_skala (bawaan 2x), khusus anime.
// URUTAN: (1) mesin lokal pilihan hd_mesin (waifu2x-ncnn-vulkan atau realcugan-ncnn-vulkan)  ->  (2) API cadangan (HD_API_* di env start.bat/start.sh, opsional).
//  - hd_lokal = tidak  -> lokal dilewati, langsung API.
//  - waifu2x tidak ditemukan / error / timeout -> API. API kosong -> pesan jelas ke pengguna.
//  - Gambar yang DIKIRIM dibatasi hd_input_maks_px (sisi terpanjang, bawaan 2560). Hasil = ukuran asli x hd_skala.
//  - Pemain wajib .daftar. Member dibatasi limit_hd_harian kali per hari (pengaturan.ini bagian [limit]), owner tanpa batas.
//    limit_harian_aktif = tidak mematikan hitungan untuk semua orang.
//    Jatah diambil DI DALAM submit (setelah gambar lolos cek ukuran) dan dikembalikan kalau hasil tidak terkirim.
// Semua nilai diatur di pengaturan.ini bagian [gambar]. Cara pasang waifu2x: README.md "Gambar lokal".
const { aliasTeks } = require('../_inti/alias')
const { downloadMediaMessage } = require('@whiskeysockets/baileys')
const fs = require('fs')
const path = require('path')
const { cariProgram } = require('../_inti/cariprogram')
const { postGambar, isImg, bersih } = require('../_inti/apicadangan')
const limit = require('../_inti/limitharian')

module.exports = (api) => {
  const core = api.core
  const B = () => core.PENGATURAN.v // dibaca saat dipakai

  // Keterangan jatah di menu & petunjuk: ikut sakelar limit_harian_aktif di pengaturan.ini.
  const teksLimit = () => (B().limit_harian_aktif
    ? `limit ${B().limit_hd_harian}/hari untuk member (reset 00.00, owner tanpa batas)`
    : 'limit harian dimatikan (limit_harian_aktif = tidak), semua member bebas')

  const usage = () => `🖼️ *HD / Upscale anime (${B().hd_skala}x)*\nGunakan: kirim gambar dengan caption *.hd*, atau balas gambar dengan *.hd*\nAlias: ${aliasTeks('.hd')}\n\n• Khusus gambar anime/ilustrasi, hasil ${B().hd_skala}x lipat (mesin: ${B().hd_mesin}, skala: hd_skala)\n• Gambar yang dikirim maksimal *${B().hd_input_maks_px} px* di sisi terpanjang\n• Hasil dikirim sebagai ${B().hd_kirim_sebagai}\n• Wajib .daftar\n• Jatah: ${teksLimit()}`

  async function ukuran(file) {
    const { stdout } = await core.execFileP('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file])
    const mt = /^(\d+)x(\d+)/.exec(String(stdout).trim())
    if (!mt) throw new Error('ukuran gambar tidak terbaca')
    return { w: Number(mt[1]), h: Number(mt[2]) }
  }

  // Mesin lokal sesuai hd_mesin. Lempar galat dengan .kode = 'tidak-ada' kalau programnya tidak ditemukan.
  async function lokal(inF, outF) {
    const b = B()
    const skala = b.hd_skala
    const rc = b.hd_mesin === 'realcugan'
    const nama = rc ? 'realcugan' : 'waifu2x'
    const bin = cariProgram(`${nama}-ncnn-vulkan`, rc ? b.realcugan_perintah : b.waifu2x_perintah, nama)
    if (!bin) throw Object.assign(new Error(`${nama} tidak terdeteksi`), { kode: 'tidak-ada' })
    const dir = path.dirname(bin)
    const modelCfg = rc ? b.realcugan_model : b.waifu2x_model
    const model = fs.existsSync(path.join(dir, modelCfg)) ? path.join(dir, modelCfg) : modelCfg
    const noise = rc ? b.realcugan_noise : b.waifu2x_noise
    const gpu = String(rc ? b.realcugan_gpu : b.waifu2x_gpu)
    // Real-CUGAN mengenal skala 2/3/4. waifu2x hanya 2/4 (deret 1/2/4/8/...):
    // skala 3 dijalankan 2x dulu, lalu dirapikan ke ukuran 3x memakai ffmpeg.
    const s = rc || skala === 4 ? skala : 2
    const mentah = s === skala ? outF : `${outF}.${s}x.png`
    // path file WAJIB absolut karena cwd = folder program
    const args = ['-i', path.resolve(inF), '-o', path.resolve(mentah), '-s', String(s), '-n', String(noise), '-m', model, '-f', 'png']
    if (gpu.toLowerCase() !== 'auto' && /^-?\d+(,-?\d+)*$/.test(gpu)) args.push('-g', gpu)
    await core.execFileP(bin, args, { cwd: dir, timeout: b.hd_timeout_menit * 60000, windowsHide: true })
    if (!fs.existsSync(mentah) || fs.statSync(mentah).size < 100) throw new Error(`${nama} tidak menghasilkan gambar`)
    if (s !== skala) {
      const rasio = skala / s
      await core.execFileP('ffmpeg', ['-y', '-i', path.resolve(mentah), '-vf', `scale=trunc(iw*${rasio}/2)*2:trunc(ih*${rasio}/2)*2:flags=lanczos`, '-frames:v', '1', path.resolve(outF)], { timeout: b.hd_timeout_menit * 60000, windowsHide: true })
      try { fs.unlinkSync(mentah) } catch {}
      if (!fs.existsSync(outF) || fs.statSync(outF).size < 100) throw new Error(`${nama} tidak menghasilkan gambar`)
    }
    return fs.readFileSync(outF)
  }

  async function cadangan(buf, mime) {
    const b = B()
    const r = await postGambar({
      url: b.hd_api_url, key: b.hd_api_key, header: b.hd_api_key_header, awalan: b.hd_api_key_awalan,
      field: b.hd_api_field, param: String(b.hd_api_param || '').replace(/\{skala\}/gi, String(b.hd_skala)), hasil: b.hd_api_hasil,
      buf, mime, nama: 'gambar.' + core.mimeExt(mime), timeoutMs: b.api_timeout_detik * 1000, maksHasil: b.api_hasil_maks_mb * 1024 * 1024,
    })
    return r.buf
  }

  async function cmd_hd(mctx) {
    const { from, isOwner, m, msg, react, reply, send, sock, submit, jid } = mctx
    const { canNotify, cleanTmp, execFileP, log, mimeExt, recordResult, resolveMedia, uid } = core
    const me = await api.playerSelf(mctx)
    if (!me.key) return reply(api.NEED_DAFTAR)
    const found = resolveMedia(msg, m)
    if (!found) return reply(usage())
    if (found.isVideo) return reply('❌ .hd hanya untuk gambar (bukan video/GIF).')
    const b0 = B()
    // Sudah jelas tidak ada jalan sama sekali: jangan antre dan jangan unduh gambar dulu
    if (!b0.hd_lokal && !b0.hd_api_url) return reply('❌ .hd dimatikan: hd_lokal = tidak dan HD_API_URL belum diisi di start.bat/start.sh.')
    // Kunci jatah = akun pemain (me.key), bukan from: nomor dan LID orang yang sama tetap satu jatah.
    const opsi = () => ({
      makeStore: api.makeJsonStore, log, isOwner, perintah: 'hd', key: me.key,
      ids: [...api.senderNums(msg), ...(me.rec?.ids || [])], batas: B().limit_hd_harian,
      aktif: B().limit_harian_aktif,
    })
    const catatHabis = (r) => {
      if (isOwner || !canNotify(`limit:hd:${from}`, 60000)) return
      log(`🎟️ .hd jatah habis (${me.key}): ${r?.tutup ? 'ditutup untuk member' : `${r?.pakai}/${r?.batas}`}`)
    }
    // Cek awal TANPA memakai jatah: member yang sudah habis tidak perlu mengunduh gambar / masuk antrean.
    const cekJatah = limit.cek(opsi())
    if (!cekJatah.ok) { catatHabis(cekJatah); return reply(limit.teksHabis('.hd', cekJatah)) }

    return submit(async () => {
      const prefix = `hd_${uid()}`
      const inF = `tmp/${prefix}_in.${mimeExt(found.mime)}`
      const outF = `tmp/${prefix}_out.png`
      const t0 = Date.now()
      let jatah = null
      let berhasil = false
      try {
        const b = B()
        const buf = await downloadMediaMessage(found.target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
        fs.writeFileSync(inF, buf)
        let dim
        try { dim = await ukuran(inF) } catch { return reply('❌ Gambar tidak bisa dibaca.') }
        const maks = Math.max(dim.w, dim.h)
        if (maks > b.hd_input_maks_px) return reply(`❌ Gambar terlalu besar (${dim.w}×${dim.h}). Sisi terpanjang maksimal *${b.hd_input_maks_px} px*.`)

        // Jatah diambil di dalam submit, setelah semua penolakan awal: submit bisa kembali tanpa
        // menjalankan callback (disk penuh / masih ada proses / antrean penuh), dan jatah akan bocor.
        jatah = limit.ambil(opsi())
        if (!jatah.ok) { catatHabis(jatah); return reply(limit.teksHabis('.hd', jatah)) }

        let out = null
        let via = ''
        let alasanLokal = ''
        if (b.hd_lokal) {
          try { out = await lokal(inF, outF); via = 'lokal' } catch (e) {
            alasanLokal = e.kode === 'tidak-ada' ? bersih(e.message) : e.killed ? `${b.hd_mesin} melewati batas waktu` : bersih(e.stderr || e.message)
            log(`⚠️ .hd lokal gagal (${alasanLokal})${b.hd_api_url ? ', pindah ke API' : ''}`)
          }
        } else alasanLokal = 'lokal dimatikan (hd_lokal = tidak)'
        if (!out && b.hd_api_url) {
          try { out = await cadangan(buf, found.mime); via = 'API' } catch (e) {
            log(`❌ .hd API gagal: ${bersih(e.message, b.hd_api_key)}`)
            return reply(`❌ .hd gagal.\n• Lokal: ${alasanLokal}\n• API: ${bersih(e.message, b.hd_api_key)}`)
          }
        }
        if (!out) return reply(`❌ .hd belum bisa dipakai: ${alasanLokal}, dan API cadangan (HD_API_URL) belum diisi.`)

        const ext = isImg(out) || 'png'
        let kirim = { document: out, mimetype: `image/${ext === 'jpg' ? 'jpeg' : ext}`, fileName: `hd_${uid()}.${ext}` }
        if (b.hd_kirim_sebagai === 'gambar') {
          const jpg = `tmp/${prefix}_out.jpg`
          fs.writeFileSync(`tmp/${prefix}_fin.${ext}`, out)
          await execFileP('ffmpeg', ['-y', '-i', `tmp/${prefix}_fin.${ext}`, '-frames:v', '1', '-q:v', '2', jpg])
          kirim = { image: fs.readFileSync(jpg) }
        }
        const sec = ((Date.now() - t0) / 1000).toFixed(1)
        const hasil = await send({ ...kirim, caption: `🖼️ HD ${b.hd_skala}x (${via}) • ${sec} dtk${limit.teksSisa(jatah)}` }, { quoted: msg })
        berhasil = true // hasil sudah terkirim: jatah resmi terpakai
        recordResult(hasil, jid, from)
        log(`✅ .hd ${dim.w}x${dim.h} ${b.hd_skala}x via ${via} ${sec}s untuk ${from}`)
      } catch (e) {
        log(`❌ .hd gagal: ${bersih(e.message)}`)
        await reply('❌ Gagal .hd: ' + bersih(e.message)).catch(() => {})
      } finally {
        // Semua jalur gagal (reply ❌, API error, catch) otomatis mengembalikan jatah di sini.
        if (jatah && !jatah.bebas && !berhasil) { try { limit.kembalikan(jatah.token) } catch {} }
        cleanTmp(prefix); await react('')
      }
    })
  }

  const HANDLERS = { '.hd': cmd_hd }

  return {
    name: 'hd',
    menuOrder: 32,
    menus: {
      alatgambar: `▸ *.hd* (${aliasTeks('.hd')}) — perbesar gambar anime ${B().hd_skala}x, maks ${B().hd_input_maks_px} px, ${teksLimit()} — kirim/balas gambar`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
  }
}
