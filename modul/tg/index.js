// modul/tg/index.js — Stiker Telegram: .tg (konversi batch ke stiker WhatsApp), .tgzip (unduh pack asli jadi ZIP), dan .tgsetfps (owner).
// "direct": konteks lengkap (sock, msg, m, jid, isGroup, isOwner, from, text, first, arg, cmd, send, reply, react, submit, cutNotice).
// Token bot Telegram dari env TELEGRAM_BOT_TOKEN (core.PENGATURAN.v.telegram_bot_token); tidak pernah dicetak.
const fs = require('fs')
const crypto = require('crypto')
const { aliasTeks } = require('../_inti/alias')
const { USAGE_TG, USAGE_TGZIP, USAGE_TGFPS, batchRange, jumlahBatch, parseTgArg, parseZipArg } = require('./args')
const { buatZip } = require('./zip')
const { buatKlien } = require('./telegram')
const { siapkanWebm } = require('./webm')

const JEDA_KIRIM_MS = 400 // jeda antar stiker terkirim supaya tidak membanjiri WhatsApp
const PARALEL_UNDUH_ZIP = 3
const TUNGGU_KONEKSI_MS = 60000

// Galat karena koneksi WhatsApp putus/mati (bukan penolakan isi pack).
function galatKoneksi(e) {
  const code = e && e.output && e.output.statusCode
  if (code === 428 || code === 408) return true
  const msg = String((e && e.message) || '').toLowerCase()
  return /connection closed|socket destroyed|timed out/.test(msg)
}
const galatPutus = () => Object.assign(new Error('Connection Closed'), { output: { statusCode: 428 } })
const jeda = (ms) => new Promise((r) => setTimeout(r, ms))
const TOKEN_KOSONG = '❌ Telegram belum disiapkan: isi env *TELEGRAM_BOT_TOKEN* di start.bat/start.sh lalu restart bot.'

// Patch semua chunk ANMF (frame WebP animasi): set bit no-blend (0x02) di byte flags
// supaya decoder WhatsApp tidak menumpuk frame lama (ghosting/trails). Ukuran file tidak berubah.
function patchNoBlend(file) {
  const buf = fs.readFileSync(file)
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return 0
  let p = 12
  let jumlah = 0
  while (p + 8 <= buf.length) {
    const type = buf.toString('ascii', p, p + 4)
    const size = buf.readUInt32LE(p + 4)
    if (p + 8 + size > buf.length) break
    if (type === 'ANMF' && size >= 16) {
      buf[p + 8 + 15] |= 0x02
      jumlah++
    }
    p += 8 + size + (size & 1)
  }
  if (jumlah) fs.writeFileSync(file, buf)
  return jumlah
}

function ekstensiStiker(st, filePath = '') {
  const m = String(filePath || '').match(/\.([A-Za-z0-9]{2,5})$/)
  if (m) return m[1].toLowerCase()
  if (st.is_animated) return 'tgs'
  if (st.is_video) return 'webm'
  return 'webp'
}

function emojiStiker(st) {
  const e = String(st.emoji || '').replace(/[\r\n]/g, '').trim()
  return e && e.length <= 16 ? e : '🤖'
}

function judulPack(set) {
  const t = String(set.title || set.name || '').replace(/\s+/g, ' ').trim().slice(0, 40)
  return t || 'Telegram Sticker'
}

function namaAman(teks) {
  return String(teks || '').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'telegram_sticker'
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (true) {
      const i = next++
      if (i >= items.length) return
      out[i] = await fn(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

module.exports = (api) => {
  const core = api.core

  function klienTelegram(token) {
    const { BOT_NAME, BOT_VERSION, log } = core
    return buatKlien(token, { userAgent: `${BOT_NAME || 'VirgoBot'}/${BOT_VERSION || ''}`, log })
  }

  function tokenTelegram() {
    return String(core.PENGATURAN.v.telegram_bot_token || '').trim()
  }

  // .tg — konversi batch stiker pack Telegram ke stiker WhatsApp.
  async function cmd_tg(mctx) {
    const { arg, reply } = mctx
    const token = tokenTelegram()
    if (!token) return reply(TOKEN_KOSONG)
    const parsed = parseTgArg(arg)
    if (parsed.error === 'kosong') return reply(USAGE_TG)
    if (parsed.error === 'sumber') return reply('❌ Link atau nama pack Telegram tidak dikenali.\n\n' + USAGE_TG)
    if (parsed.error === 'batch') return reply('❌ Nomor batch harus angka bulat mulai 1. Contoh: *.tg NamaPack 2*')
    if (parsed.error === 'format') {
      return reply('❌ Nama pack khusus harus *<pack>|<author>* (keduanya wajib diisi), atau *default* supaya nama pack ikut judul Telegram.\n\n' + USAGE_TG)
    }
    return cmd_konversi(mctx, token, parsed)
  }

  // .tgzip — unduh semua stiker asli pack Telegram (webp/webm/tgs) sebagai satu ZIP.
  async function cmd_tgzip(mctx) {
    const { arg, reply } = mctx
    const token = tokenTelegram()
    if (!token) return reply(TOKEN_KOSONG)
    const parsed = parseZipArg(arg)
    if (parsed.error === 'kosong') return reply(USAGE_TGZIP)
    if (parsed.error === 'sumber') return reply('❌ Link atau nama pack Telegram tidak dikenali.\n\n' + USAGE_TGZIP)
    if (parsed.error === 'extra') return reply('❌ Cukup link atau nama pack saja (tanpa batch/nama pack).\n\n' + USAGE_TGZIP)
    return cmd_zip(mctx, token, parsed)
  }

  // Mode unduh: semua stiker asli (webp/webm/tgs) dikemas ZIP.
  function cmd_zip(mctx, token, parsed) {
    const { from, msg, reply, react, send, submit } = mctx
    const { log, secs } = core
    return submit(async () => {
      const t0 = Date.now()
      const klien = klienTelegram(token)
      try {
        log(`📦 .tgzip ZIP ${parsed.source} dari ${from}`)
        const set = await klien.stickerSet(parsed.source)
        const hasil = await mapLimit(set.stickers, PARALEL_UNDUH_ZIP, async (st, i) => {
          try {
            const f = await klien.filePath(st.file_id)
            const buf = await klien.unduh(f.file_path)
            return { ext: ekstensiStiker(st, f.file_path), buf }
          } catch (e) {
            throw new Error(`stiker #${i + 1}: ${String(e.message).split('\n')[0]}`)
          }
        })
        const aman = namaAman(set.name || parsed.source)
        const entries = hasil.map((h, i) => ({
          nama: `${aman}_${String(i + 1).padStart(2, '0')}.${h.ext}`,
          data: h.buf,
        }))
        const zip = buatZip(entries)
        const namaZip = `${aman}.zip`
        const mb = (zip.length / 1048576).toFixed(1)
        const cap = `📦 *${set.title}* — ${entries.length} stiker asli Telegram (ZIP, ${mb} MB)`
        await send({ document: zip, mimetype: 'application/zip', fileName: namaZip, caption: cap }, { quoted: msg })
        log(`✅ .tgzip ZIP ${set.name}: ${entries.length} file, ${mb} MB (${secs(t0)} dtk)`)
      } catch (e) {
        const alasan = String(e.message).split('\n')[0]
        log(`❌ .tgzip ZIP ${parsed.source} gagal: ${alasan}`)
        await reply('❌ Gagal mengunduh pack Telegram: ' + alasan).catch(() => {})
      } finally {
        await react('').catch(() => {})
      }
    })
  }

  // Mode konversi: batch ke-n (30 stiker per batch, mencakup semua stiker pack) -> satu sticker pack WhatsApp
  // (Baileys >= 7.2: `stickerPack`). Bila pengiriman pack gagal, jatuh ke kirim satu per satu seperti dulu.
  function cmd_konversi(mctx, token, parsed) {
    const { from, msg, reply, react, send, submit } = mctx
    const { FINAL_MAX_BYTES, S_MAX_SECONDS, addExif, cleanTmp, loadConf, log, makeTgWebp, probeDuration, probeFps, secs, toStickerImage, uid } = core
    return submit(async () => {
      const t0 = Date.now()
      const klien = klienTelegram(token)
      const prefix = `tg_${uid()}`
      const tungguKoneksi = () => (typeof core.tungguTerhubung === 'function' ? core.tungguTerhubung(TUNGGU_KONEKSI_MS) : Promise.resolve(null))
      let terkirim = 0
      let gagal = 0
      let dilewati = 0
      let kembar = 0
      let mode = 'pack'
      let putusKoneksi = false
      let sisaBatal = 0
      let meta = null
      const kumpul = [] // hasil konversi siap kirim: { buf, emoji, nomor }
      let set = null
      try {
        const conf = loadConf()
        const fps = conf.tgFps
        log(`📥 .tg batch ${parsed.batch} ${parsed.source} dari ${from} (${fps} fps)`)
        set = await klien.stickerSet(parsed.source)
        const total = set.stickers.length
        const totalBatch = jumlahBatch(total)
        if (parsed.batch > totalBatch) {
          await reply(`❌ Batch ${parsed.batch} tidak ada: pack *${set.title}* punya ${total} stiker (${totalBatch} batch, masing-masing maks 30 stiker).`)
          return
        }
        const [awal, akhir] = batchRange(parsed.batch, total)
        const daftar = set.stickers.slice(awal, akhir).map((st, i) => ({ st, nomor: awal + i + 1 }))
        if (!daftar.length) {
          await reply(`❌ Batch ${parsed.batch}/${totalBatch} *${set.title}* kosong.`)
          return
        }
        // Penamaan EXIF: tanpa argumen nama = global (.setpack/.setauthor); default = judul pack Telegram + author global; custom = <pack>|<author>.
        const packGlobal = String(conf.pack || '').trim().slice(0, 40) || 'Stiker Bot'
        const authorGlobal = String(conf.author || '').trim().slice(0, 40) || 'Bot'
        meta = parsed.naming === 'custom'
          ? { pack: parsed.pack, author: parsed.author }
          : parsed.naming === 'default'
            ? { pack: judulPack(set), author: authorGlobal }
            : { pack: packGlobal, author: authorGlobal }
        log(`📦 .tg ${set.name}: batch ${parsed.batch}/${totalBatch} (${awal + 1}-${akhir} dari ${total}), pack "${meta.pack}"`)

        for (const { st, nomor } of daftar) {
          const p = `${prefix}_${nomor}`
          const ext = ekstensiStiker(st)
          if (st.is_animated || ext === 'tgs') {
            dilewati++
            log(`⚠️ .tg ${set.name} #${nomor}: .tgs (Lottie) belum didukung, dilewati`)
            continue
          }
          // Akhiran _src: stiker statis Telegram berekstensi .webp, sama dengan output; tanpa ini ffmpeg membaca dan menulis file yang sama lalu gagal.
          const inF = `tmp/${p}_src.${ext}`
          const outF = `tmp/${p}.webp`
          try {
            const f = await klien.filePath(st.file_id)
            const asli = await klien.unduh(f.file_path)
            fs.writeFileSync(inF, asli)
            if (st.is_video || ext === 'webm') {
              const w = await siapkanWebm(core, inF, p, S_MAX_SECONDS)
              log(`🎞️ .tg ${set.name} #${nomor}: ${w.frames} frame, ${w.duration.toFixed(2)} dtk${w.diam ? ' (video 1-2 frame, dijadikan loop 1 dtk)' : ''}`)
              await makeTgWebp(w.input, outF, w.duration, w.srcFps, w.fps || fps)
              const frames = patchNoBlend(outF)
              if (frames === 0) log(`⚠️ .tg ${set.name} #${nomor}: hasil tidak punya frame animasi`)
            } else {
              if (ext !== 'webp') throw new Error(`format .${ext} belum didukung`)
              await toStickerImage(inF, outF)
            }
            await addExif(outF, meta.pack, meta.author, emojiStiker(st))
            const finalBytes = fs.statSync(outF).size
            if (finalBytes > FINAL_MAX_BYTES) throw new Error(`ukuran akhir ${(finalBytes / 1000).toFixed(0)} KB melebihi 990 KB`)
            kumpul.push({ buf: fs.readFileSync(outF), emoji: emojiStiker(st), nomor })
            if (kumpul.length % 5 === 0) log(`🔄 .tg ${set.name}: ${kumpul.length} stiker selesai dikonversi...`)
          } catch (e) {
            gagal++
            log(`❌ .tg ${set.name} #${nomor} gagal: ${String(e.message).split('\n')[0]}`)
          } finally {
            cleanTmp(p)
          }
        }

        // Kirim hasil batch sebagai satu sticker pack. Gambar kembar dibuang karena Baileys menolak pack berisi stiker identik.
        if (kumpul.length) {
          const unik = []
          const sudah = new Set()
          for (const k of kumpul) {
            const h = crypto.createHash('sha256').update(k.buf).digest('hex')
            if (sudah.has(h)) {
              kembar++
              log(`⚠️ .tg ${set.name} #${k.nomor}: gambar sama dengan stiker sebelumnya, dilewati`)
              continue
            }
            sudah.add(h)
            unik.push(k)
          }
          log(`📦 .tg ${set.name}: mengirim pack \"${meta.pack}\" (${unik.length} stiker)`)
          const isiPack = {
            stickerPack: {
              name: meta.pack,
              publisher: meta.author,
              cover: unik[0].buf,
              stickers: unik.map((k) => ({ data: k.buf, emojis: [k.emoji] })),
            },
          }
          let errPack = null
          for (let coba = 1; coba <= 2; coba++) {
            try {
              const siap = await tungguKoneksi()
              if (!siap && typeof core.tungguTerhubung === 'function') { errPack = galatPutus(); break }
              await send(isiPack, { quoted: msg })
              errPack = null
              break
            } catch (e) {
              errPack = e
              if (!galatKoneksi(e) || coba === 2) break
              log(`⚠️ .tg ${set.name}: pack gagal (${String(e.message).split('\n')[0]}), menunggu koneksi lalu coba lagi`)
              const s = await tungguKoneksi()
              if (!s && typeof core.tungguTerhubung === 'function') break
            }
          }
          if (!errPack) {
            terkirim = unik.length
            log(`📨 .tg ${set.name}: pack terkirim (${unik.length} stiker)`)
          } else if (galatKoneksi(errPack)) {
            putusKoneksi = true
            sisaBatal = unik.length
            log(`❌ .tg ${set.name}: koneksi WhatsApp terputus, ${unik.length} stiker batal dikirim`)
          } else {
            mode = 'satuan'
            log(`⚠️ .tg ${set.name}: pack gagal (${String(errPack.message).split('\n')[0]}), kirim satu per satu`)
            for (let i = 0; i < unik.length; i++) {
              const k = unik[i]
              let errKirim = null
              for (let coba = 1; coba <= 2; coba++) {
                try {
                  const siap = await tungguKoneksi()
                  if (!siap && typeof core.tungguTerhubung === 'function') { errKirim = galatPutus(); break }
                  await send({ sticker: k.buf }, terkirim === 0 ? { quoted: msg } : {})
                  errKirim = null
                  break
                } catch (e2) {
                  errKirim = e2
                  if (!galatKoneksi(e2) || coba === 2) break
                  log(`⚠️ .tg ${set.name} #${k.nomor}: koneksi terputus, menunggu lalu coba lagi`)
                  const s = await tungguKoneksi()
                  if (!s && typeof core.tungguTerhubung === 'function') break
                }
              }
              if (!errKirim) {
                terkirim++
                await jeda(JEDA_KIRIM_MS)
              } else if (galatKoneksi(errKirim)) {
                putusKoneksi = true
                sisaBatal = unik.length - i
                log(`❌ .tg ${set.name} #${k.nomor} gagal kirim: ${String(errKirim.message).split('\n')[0]}; ${sisaBatal} stiker batal dikirim`)
                break
              } else {
                gagal++
                log(`❌ .tg ${set.name} #${k.nomor} gagal kirim: ${String(errKirim.message).split('\n')[0]}`)
              }
            }
          }
        }

        // Selalu ada pesan informasi setelah proses batch selesai.
        const labelBatch = `Batch ${parsed.batch}/${totalBatch}`
        if (terkirim > 0) {
          const rinci = [mode === 'pack' ? `✅ ${terkirim} stiker dalam 1 pack` : `✅ ${terkirim} terkirim satu per satu (pack gagal terkirim)`]
          if (gagal) rinci.push(`❌ ${gagal} gagal`)
          if (putusKoneksi && sisaBatal) rinci.push(`⚠️ ${sisaBatal} batal dikirim (koneksi terputus)`)
          if (dilewati) rinci.push(`⚠️ ${dilewati} .tgs (Lottie) dilewati`)
          if (kembar) rinci.push(`🔁 ${kembar} kembar dilewati`)
          let teks = `✅ ${labelBatch} *${set.title}* selesai: ${rinci.join(', ')}.`
          if (mode === 'pack') teks += `\nPack: *${meta.pack}* — buka pesan pack di atas lalu simpan.`
          if (parsed.batch < totalBatch) {
            const argNama = parsed.naming === 'default' ? ' default' : parsed.naming === 'custom' ? ` ${parsed.pack}|${parsed.author}` : ''
            teks += `\nLanjut: *.tg ${set.name} ${parsed.batch + 1}${argNama}*`
          }
          await reply(teks).catch(() => {})
        } else if (putusKoneksi) {
          await reply(`❌ ${labelBatch} *${set.title}* gagal dikirim: koneksi WhatsApp terputus, ${sisaBatal} stiker batal. Coba lagi setelah bot tersambung.`).catch(() => {})
        } else if (dilewati > 0) {
          await reply(`⚠️ ${labelBatch} *${set.title}* selesai: ${dilewati} .tgs (Lottie) dilewati${gagal ? `, ${gagal} gagal` : ''}, tidak ada stiker terkirim.`).catch(() => {})
        } else {
          await reply(`❌ ${labelBatch} *${set.title}* gagal: ${gagal} stiker tidak bisa dikonversi.`).catch(() => {})
        }
        log(`✅ .tg ${set.name} batch ${parsed.batch}: ${terkirim} terkirim (${mode}), ${gagal} gagal, ${dilewati} dilewati, ${kembar} kembar (${secs(t0)} dtk)`)
      } catch (e) {
        const alasan = String(e.message).split('\n')[0]
        log(`❌ .tg ${parsed.source} gagal: ${alasan}`)
        await reply('❌ Gagal .tg: ' + alasan).catch(() => {})
      } finally {
        cleanTmp(prefix)
        await react('').catch(() => {})
      }
    })
  }

  // .tgsetfps — FPS animasi .tg (owner), disimpan di config.json: tgFps.
  async function cmd_tgsetfps(mctx) {
    const { arg, from, isOwner, reply } = mctx
    const { TG_FPS_MAX, TG_FPS_MIN, loadConf, log, saveConf } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const c = loadConf()
    if (!arg) return reply(`⚙️ FPS stiker Telegram saat ini: *${c.tgFps}*\n${USAGE_TGFPS}`)
    if (!/^\d+$/.test(arg)) return reply(`❌ Nilai harus angka bulat ${TG_FPS_MIN}-${TG_FPS_MAX}. Contoh: .tgsetfps 24`)
    const v = Number(arg)
    if (v < TG_FPS_MIN || v > TG_FPS_MAX) return reply(`❌ Di luar batas. Isi angka ${TG_FPS_MIN}-${TG_FPS_MAX}.`)
    c.tgFps = v
    saveConf(c)
    log(`⚙️ .tgsetfps ${v} oleh ${from}`)
    return reply(`⚙️ FPS stiker Telegram: *${v}*\nBerlaku untuk animasi hasil *.tg*.`)
  }

  const HANDLERS = {
    '.tg': cmd_tg,
    '.tgzip': cmd_tgzip,
    '.tgsetfps': cmd_tgsetfps,
  }

  const alias = (cmd) => {
    const t = aliasTeks(cmd)
    return t ? ` (alias ${t})` : ''
  }

  return {
    name: 'tg',
    menuOrder: 11,
    menus: {
      stiker: (cf) => `▸ *.tg <link|nama pack> [batch] [default|<pack>|<author>]*${alias('.tg')} — ubah pack stiker Telegram jadi sticker pack WhatsApp (statis/animasi, fps ${cf.tgFps})
   Batch 1 = stiker 1-30, 2 = 31-60, dst. sesuai jumlah stiker (bawaan 1; mis. 120 stiker = 4 batch); tiap batch dikirim sebagai 1 sticker pack
   Tanpa argumen nama: nama pack & author ikut *.setpack*/*.setauthor* (global)
   *default* = nama pack ikut judul pack Telegram (author tetap dari *.setauthor*); atau *<pack>|<author>*
   Contoh: *.tg NamaPack* (batch 1) · *.tg NamaPack 2 default* · *.tg NamaPack 1 Lucu|Budi*
   Transparansi & frame tanpa blend dijaga; .tgs (Lottie) dilewati saat konversi.
▸ *.tgzip <link|nama pack>*${alias('.tgzip')} — unduh semua stiker asli pack Telegram (.webp/.webm/.tgs) jadi ZIP`,
      pengaturan: (cf) => `▸ *.tgsetfps <1-30>*${alias('.tgsetfps')} — fps animasi .tg (owner; saat ini ${cf.tgFps})`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
    _sim: { patchNoBlend, ekstensiStiker, emojiStiker, judulPack, mapLimit, galatKoneksi },
  }
}
