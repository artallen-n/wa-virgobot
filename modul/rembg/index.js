// modul/rembg/index.js — .rembg (alias di _inti/alias.js): hapus background gambar -> PNG transparan.
// URUTAN: (1) rembg lokal (Python, `rembg i`)  ->  (2) API cadangan (REMBG_API_* di env start.bat/start.sh, opsional).
//  - rembg_lokal = tidak  -> lokal dilewati, langsung API.
//  - rembg tidak ditemukan / error / timeout -> API. API kosong -> pesan jelas ke pengguna.
//  - Pemain wajib .daftar. Member dibatasi limit_rembg_harian kali per hari (pengaturan.ini bagian [limit]), owner tanpa batas.
//    limit_harian_aktif = tidak mematikan hitungan untuk semua orang.
//    Jatah diambil DI DALAM submit (setelah gambar tertulis di tmp) dan dikembalikan kalau hasil tidak terkirim.
// Hasil dikirim sebagai DOKUMEN PNG supaya transparansinya tidak hilang (WhatsApp mengubah foto biasa jadi JPEG).
// Cara pasang rembg: README.md "Gambar lokal".
const { aliasTeks } = require('../_inti/alias')
const { downloadMediaMessage } = require('@whiskeysockets/baileys')
const fs = require('fs')
const { cariProgram } = require('../_inti/cariprogram')
const { postGambar, isImg, bersih } = require('../_inti/apicadangan')
const limit = require('../_inti/limitharian')

module.exports = (api) => {
  const core = api.core
  const B = () => core.PENGATURAN.v

  // Keterangan jatah di menu & petunjuk: ikut sakelar limit_harian_aktif di pengaturan.ini.
  const teksLimit = () => (B().limit_harian_aktif
    ? `limit ${B().limit_rembg_harian}/hari untuk member (reset 00.00, owner tanpa batas)`
    : 'limit harian dimatikan (limit_harian_aktif = tidak), semua member bebas')

  const usage = () => `✂️ *Hapus background*\nGunakan: kirim gambar dengan caption *.rembg*, atau balas gambar dengan *.rembg*\nAlias: ${aliasTeks('.rembg')}\n\nHasil berupa PNG transparan (dikirim sebagai dokumen).\nWajib .daftar.\nJatah: ${teksLimit()}.`

  async function lokal(inF, outF) {
    const b = B()
    const bin = cariProgram('rembg', b.rembg_perintah)
    if (!bin) throw Object.assign(new Error('rembg tidak terdeteksi'), { kode: 'tidak-ada' })
    const args = ['i']
    if (b.rembg_model) args.push('-m', b.rembg_model)
    args.push(inF, outF)
    await core.execFileP(bin, args, { timeout: b.rembg_timeout_menit * 60000, windowsHide: true, maxBuffer: 16 * 1024 * 1024 })
    if (!fs.existsSync(outF) || fs.statSync(outF).size < 100) throw new Error('rembg tidak menghasilkan gambar')
    return fs.readFileSync(outF)
  }

  async function cadangan(buf, mime) {
    const b = B()
    const r = await postGambar({
      url: b.rembg_api_url, key: b.rembg_api_key, header: b.rembg_api_key_header, awalan: b.rembg_api_key_awalan,
      field: b.rembg_api_field, param: b.rembg_api_param, hasil: b.rembg_api_hasil,
      buf, mime, nama: 'gambar.' + core.mimeExt(mime), timeoutMs: b.api_timeout_detik * 1000, maksHasil: b.api_hasil_maks_mb * 1024 * 1024,
    })
    return r.buf
  }

  async function cmd_rembg(mctx) {
    const { from, isOwner, m, msg, react, reply, send, sock, submit, jid } = mctx
    const { canNotify, cleanTmp, log, mimeExt, recordResult, resolveMedia, uid } = core
    const me = await api.playerSelf(mctx)
    if (!me.key) return reply(api.NEED_DAFTAR)
    const found = resolveMedia(msg, m)
    if (!found) return reply(usage())
    if (found.isVideo) return reply('❌ .rembg hanya untuk gambar (bukan video/GIF).')
    const b0 = B()
    if (!b0.rembg_lokal && !b0.rembg_api_url) return reply('❌ .rembg dimatikan: rembg_lokal = tidak dan REMBG_API_URL belum diisi di start.bat/start.sh.')
    // Kunci jatah = akun pemain (me.key), bukan from: nomor dan LID orang yang sama tetap satu jatah.
    const opsi = () => ({
      makeStore: api.makeJsonStore, log, isOwner, perintah: 'rembg', key: me.key,
      ids: [...api.senderNums(msg), ...(me.rec?.ids || [])], batas: B().limit_rembg_harian,
      aktif: B().limit_harian_aktif,
    })
    const catatHabis = (r) => {
      if (isOwner || !canNotify(`limit:rembg:${from}`, 60000)) return
      log(`🎟️ .rembg jatah habis (${me.key}): ${r?.tutup ? 'ditutup untuk member' : `${r?.pakai}/${r?.batas}`}`)
    }
    // Cek awal TANPA memakai jatah: member yang sudah habis tidak perlu mengunduh gambar / masuk antrean.
    const cekJatah = limit.cek(opsi())
    if (!cekJatah.ok) { catatHabis(cekJatah); return reply(limit.teksHabis('.rembg', cekJatah)) }

    return submit(async () => {
      const prefix = `rembg_${uid()}`
      const inF = `tmp/${prefix}_in.${mimeExt(found.mime)}`
      const outF = `tmp/${prefix}_out.png`
      const t0 = Date.now()
      let jatah = null
      let berhasil = false
      try {
        const b = B()
        const buf = await downloadMediaMessage(found.target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
        fs.writeFileSync(inF, buf)

        // Jatah diambil di dalam submit: submit bisa kembali tanpa menjalankan callback (disk penuh /
        // masih ada proses / antrean penuh), jadi jatah tidak boleh diambil di luarnya.
        jatah = limit.ambil(opsi())
        if (!jatah.ok) { catatHabis(jatah); return reply(limit.teksHabis('.rembg', jatah)) }

        let out = null
        let via = ''
        let alasanLokal = ''
        if (b.rembg_lokal) {
          try { out = await lokal(inF, outF); via = 'lokal' } catch (e) {
            alasanLokal = e.kode === 'tidak-ada' ? 'rembg tidak terdeteksi' : e.killed ? 'rembg melewati batas waktu' : bersih(e.stderr || e.message)
            log(`⚠️ .rembg lokal gagal (${alasanLokal})${b.rembg_api_url ? ', pindah ke API' : ''}`)
          }
        } else alasanLokal = 'lokal dimatikan (rembg_lokal = tidak)'
        if (!out && b.rembg_api_url) {
          try { out = await cadangan(buf, found.mime); via = 'API' } catch (e) {
            log(`❌ .rembg API gagal: ${bersih(e.message, b.rembg_api_key)}`)
            return reply(`❌ .rembg gagal.\n• Lokal: ${alasanLokal}\n• API: ${bersih(e.message, b.rembg_api_key)}`)
          }
        }
        if (!out) return reply(`❌ .rembg belum bisa dipakai: ${alasanLokal}, dan API cadangan (REMBG_API_URL) belum diisi.`)

        const ext = isImg(out) || 'png'
        const sec = ((Date.now() - t0) / 1000).toFixed(1)
        const hasil = await send({ document: out, mimetype: `image/${ext === 'jpg' ? 'jpeg' : ext}`, fileName: `rembg_${uid()}.${ext}`, caption: `✂️ Background dihapus (${via}) • ${sec} dtk${limit.teksSisa(jatah)}` }, { quoted: msg })
        berhasil = true // hasil sudah terkirim: jatah resmi terpakai
        recordResult(hasil, jid, from)
        log(`✅ .rembg via ${via} ${sec}s untuk ${from}`)
      } catch (e) {
        log(`❌ .rembg gagal: ${bersih(e.message)}`)
        await reply('❌ Gagal .rembg: ' + bersih(e.message)).catch(() => {})
      } finally {
        // Semua jalur gagal (reply ❌, API error, catch) otomatis mengembalikan jatah di sini.
        if (jatah && !jatah.bebas && !berhasil) { try { limit.kembalikan(jatah.token) } catch {} }
        cleanTmp(prefix); await react('')
      }
    })
  }

  const HANDLERS = { '.rembg': cmd_rembg }

  return {
    name: 'rembg',
    menuOrder: 33,
    menus: {
      alatgambar: `▸ *.rembg* (${aliasTeks('.rembg')}) — hapus background gambar jadi PNG transparan, ${teksLimit()} — kirim/balas gambar`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
  }
}
