// modul/sistem/index.js — Info sistem bot: .ping (semua orang), .info (semua orang), .dlplatformcepat (owner), .setppbot (owner)
// Dipindahkan dari virgobot.js; isi .ping/.info diperluas agar menampilkan batas aktif dari pengaturan.ini.
// "direct": perintah dijalankan langsung dengan konteks lengkap (sock, msg, m, jid, isGroup, isOwner, realOwner, from, text, first, arg, cmd,
// send, reply, react, submit, cutNotice) dan galatnya ditangani sama seperti perintah inti. Fungsi/variabel inti diambil lewat api.core.
const fs = require('fs')
const { downloadMediaMessage } = require('@whiskeysockets/baileys')
const { aliasTeks } = require('../_inti/alias')
const { buatKartuPing, buatKartuInfo } = require('./kartu')
const { monitorEventLoopDelay } = require('perf_hooks')
const os = require('os')

module.exports = (api) => {
  const core = api.core

  // Ringkasan status pengaturan.ini untuk .ping/.info
  const iniRingkas = (P, singkat = false) => {
    if (!P || !P.ada) return '⚠️ pengaturan.ini tidak ada/tidak terbaca (semua nilai bawaan)'
    const n = Number.isFinite(P.jumlah) ? P.jumlah : Object.keys(P.v).length
    const ubah = P.berubah.length
    if (singkat) return `⚙️ pengaturan.ini: ${n} nilai${ubah ? ` · ${ubah} diubah` : ' (semua bawaan)'}`
    return `📄 pengaturan.ini: ✅ terbaca, ${n} nilai${ubah ? `, ${ubah} diubah dari bawaan` : ' (semua nilai = bawaan)'}${P.dibuat ? ', dibuat otomatis dari pengaturan.contoh.ini' : ''}${P.warnings.length ? ` · ${P.warnings.length} peringatan (lihat terminal)` : ''}`
  }

  // Dipakai kartu gambar .ping dan .info
  const uptimeRingkas = () => {
    const detik = Math.floor(process.uptime())
    const hari = Math.floor(detik / 86400); const jam = Math.floor((detik % 86400) / 3600); const menit = Math.floor((detik % 3600) / 60)
    return hari ? `${hari} hr ${jam} jam` : jam ? `${jam} jam ${menit} mnt` : `${menit} mnt ${detik % 60} dtk`
  }
  const waktuWib = () => `${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB`

  // .ping — kesehatan & beban bot. Boleh dipakai siapa saja (dibatasi jeda 10 detik per chat).
  async function cmd_ping(mctx) {
    const { from, jid, msg, sock } = mctx
    const { BAILEYS_VERSION, BOT_DISK_LIMIT_BYTES, DL_TIMEOUT_MS, FFMPEG_TIMEOUT_MS, JOB_GAP_MS, MAX_AUDIO_MB, MAX_PARALLEL, MAX_QUEUE, MAX_VIDEO_MB, PENGATURAN, REPLY_DELAY_MAX, REPLY_DELAY_MIN, TASK_TIMEOUT_MS, activeUsers, botCpuUsage, cacheInfo, canNotify, cpuLimitInfo, cpuUsage, fmtGB, fmtUptime, loadConf, queue, ramLimitInfo, tmpBytes, tsOf, ROOT_DIR } = core
    if (!canNotify(`ping:${from}`, 10000)) return
    const t0 = Date.now()
    const sentAt = tsOf(msg) * 1000
    const delivery = sentAt ? Math.max(0, t0 - sentAt) : null
    // Reaksi dipakai untuk mengukur waktu kirim, supaya hasilnya cukup satu pesan gambar
    try { await sock.sendMessage(jid, { react: { text: '🏓', key: msg.key } }) } catch {}
    const rtt = Date.now() - t0
    // Pengukuran tambahan: lag event loop dan CPU bot berjalan bersamaan dengan pengukuran lain di bawah
    const loopMon = monitorEventLoopDelay({ resolution: 10 })
    loopMon.enable()
    const botCpuP = botCpuUsage().catch(() => ({ node: 0, tree: null, cores: os.cpus().length || 1 }))
    const cpus = os.cpus()
    const cpu = await cpuUsage()
    const ramLimit = await ramLimitInfo()
    const botCpu = await botCpuP
    loopMon.disable()
    // Nilai histogram sudah termasuk resolusi timer (10 ms), jadi dikurangi supaya yang tampil lag sebenarnya
    const loopMs = (n) => (Number.isFinite(n) && loopMon.count > 0 ? Math.max(0, n / 1e6 - 10).toFixed(1) : '-')
    const mem = process.memoryUsage()
    const mb = (n) => (n / 1048576).toFixed(0)
    let disk = '-'
    try {
      const d = await fs.promises.statfs(ROOT_DIR)
      disk = `${fmtGB((d.blocks - d.bfree) * d.bsize)} / ${fmtGB(d.blocks * d.bsize)} (kosong ${fmtGB(d.bavail * d.bsize)})`
    } catch {}
    const v = (PENGATURAN && PENGATURAN.v) || {}
    const conf = loadConf()
    const info =
      `🏓 *Pong!*\n` +
      `⏱️ Kirim balasan: ${rtt} ms\n` +
      `📥 Sampai ke bot: ${delivery === null ? '-' : delivery + ' ms'}\n` +
      `🔄 Lag event loop: rata-rata ${loopMs(loopMon.mean)} ms | p99 ${loopMs(loopMon.percentile(99))} ms | maks ${loopMs(loopMon.max)} ms\n` +
      `⌛ Uptime: ${fmtUptime(process.uptime())}\n` +
      `${iniRingkas(PENGATURAN, true)}\n` +
      `📋 Diproses: ${core.running}/${MAX_PARALLEL} | Menunggu: ${queue.length}/${MAX_QUEUE} | Pengguna aktif: ${activeUsers.size}\n` +
      `⏳ Batas waktu: tugas ${Math.round(TASK_TIMEOUT_MS / 60000)} mnt | unduh ${Math.round(DL_TIMEOUT_MS / 60000)} mnt | ffmpeg ${Math.round(FFMPEG_TIMEOUT_MS / 60000)} mnt | jeda antar tugas ${JOB_GAP_MS / 1000} dtk\n` +
      `💬 Jeda balas: ${REPLY_DELAY_MIN}-${REPLY_DELAY_MAX} ms\n` +
      `📥 Batas unduh: video ${MAX_VIDEO_MB} MB | audio ${MAX_AUDIO_MB} MB${v.foto_maks_mb ? ` | foto ${v.foto_maks_mb} MB` : ''}${v.galeri_maks_item ? ` | galeri ${v.galeri_maks_item} item` : ''}${v.lagu_maks_menit ? ` | .play ${v.lagu_maks_menit} mnt` : ''}\n` +
      (v.tinggi_maks_youtube ? `🎬 Resolusi maks: YouTube ${v.tinggi_maks_youtube}p | Niconico ${v.tinggi_maks_niconico}p | platform lain ${v.tinggi_maks_platform_lain}p\n` : '') +
      `🖥️ Prosesor: ${cpus[0]?.model.trim() || '-'} (${cpus.length} thread)\n` +
      `📊 Penggunaan CPU: ${cpu}%\n` +
      `🤖 CPU Node.js saja: ${botCpu.node.toFixed(1)}% dari total CPU\n` +
      `💾 RAM terpakai: ${fmtGB(os.totalmem() - os.freemem())} / ${fmtGB(os.totalmem())}\n` +
      `💽 Disk terpakai: ${disk}\n` +
      `🤖 RAM Node.js saja: ${(mem.rss / 1048576).toFixed(0)} MB\n` +
      `🧠 Heap V8: ${mb(mem.heapUsed)} / ${mb(mem.heapTotal)} MB | External: ${mb(mem.external)} MB | ArrayBuffers: ${mb(mem.arrayBuffers)} MB\n` +
      `📦 Penyimpanan bot: ${fmtGB(tmpBytes())} / ${fmtGB(BOT_DISK_LIMIT_BYTES)} (${Math.min(100, Math.round((tmpBytes() / BOT_DISK_LIMIT_BYTES) * 100))}%)\n` +
      cacheInfo() +
      `⏱️ Batas stiker suara: ${conf.limitSa} dtk | 🎞️ FPS stiker: ${conf.fps}\n` +
      `🧬 Runtime: Node ${process.version} | V8 ${process.versions.v8} | Baileys ${BAILEYS_VERSION}\n` +
      `🧱 Sistem: ${os.type()} ${os.release()} (${os.arch()}) | PID ${process.pid}\n` +
      ramLimit + `\n` +
      cpuLimitInfo(botCpu)
    try {
      const { kartu, keterangan } = await dataKartu({ rtt, delivery, loopMon, loopMs, cpu, cpus, botCpu, mem })
      await sock.sendMessage(jid, { image: await buatKartuPing(kartu), caption: keterangan }, { quoted: msg })
    } catch (e) {
      // Gambar gagal (mis. npm install belum dijalankan): tetap balas versi teks
      api.log(`⚠️ .ping: kartu gambar gagal, kirim teks: ${e.message}`)
      await sock.sendMessage(jid, { text: info }, { quoted: msg })
    }
    return
  }

  // Susun isi kartu gambar .ping (tata letak di ./kartu.js) dan teks pendampingnya
  async function dataKartu({ rtt, delivery, loopMon, loopMs, cpu, cpus, botCpu, mem }) {
    const { BAILEYS_VERSION, BOT_CPU_LIMIT_PERCENT, BOT_DISK_LIMIT_BYTES, BOT_NAME, BOT_VERSION, DL_TIMEOUT_MS, FFMPEG_TIMEOUT_MS, JOB_GAP_MS, MAX_PARALLEL, MAX_QUEUE, PENGATURAN, REPLY_DELAY_MAX, REPLY_DELAY_MIN, TASK_TIMEOUT_MS, ROOT_DIR, activeUsers, cacheData, fmtGB, queue, ramLimitData, tmpBytes } = core
    const persen = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0)
    const uptime = uptimeRingkas()
    const rata = loopMs(loopMon.mean)

    const ram = os.totalmem() - os.freemem()
    const beban = [
      { label: 'CPU', nilai: `${cpu}%`, persen: cpu, catatan: `${cpus.length} thread` },
      { label: 'RAM', nilai: `${fmtGB(ram)} / ${fmtGB(os.totalmem())}`, persen: persen(ram, os.totalmem()), catatan: `Node.js memakai ${(mem.rss / 1048576).toFixed(0)} MB` },
    ]
    try {
      const d = await fs.promises.statfs(ROOT_DIR)
      const pakai = (d.blocks - d.bfree) * d.bsize
      beban.push({ label: 'Disk', nilai: `${fmtGB(pakai)} / ${fmtGB(d.blocks * d.bsize)}`, persen: persen(pakai, d.blocks * d.bsize), catatan: `Kosong ${fmtGB(d.bavail * d.bsize)}` })
    } catch {
      beban.push({ label: 'Disk', nilai: 'tidak terbaca', persen: null })
    }
    const tmp = tmpBytes()
    beban.push({ label: 'Penyimpanan bot', nilai: `${fmtGB(tmp)} / ${fmtGB(BOT_DISK_LIMIT_BYTES)}`, persen: persen(tmp, BOT_DISK_LIMIT_BYTES) })

    // Info pendukung: dikirim sebagai teks bersama gambar
    const rl = await ramLimitData()
    const jatahRam = !rl ? 'tidak aktif' : rl.used ? `${fmtGB(rl.used)} / ${rl.limit} GB (${persen(rl.used, rl.limit * 1073741824)}%)` : `${rl.limit} GB (pemakaian tidak terbaca)`
    const jatahCpu = !BOT_CPU_LIMIT_PERCENT ? 'tidak aktif' : botCpu.tree == null ? `${BOT_CPU_LIMIT_PERCENT}% (pemakaian tidak terbaca)` : `${botCpu.tree.toFixed(1)}% / ${BOT_CPU_LIMIT_PERCENT}%`
    const k = cacheData()
    const P = PENGATURAN
    const ini = !P || !P.ada ? 'tidak terbaca (nilai bawaan)'
      : `${Number.isFinite(P.jumlah) ? P.jumlah : Object.keys(P.v).length} nilai, ${P.berubah.length} diubah`
    const keterangan = [
      `🏓 *Pong!* ${rtt} ms`,
      '',
      '*Proses*',
      `▸ Status: ${k.idle ? 'idle' : 'sedang memproses'} · pengguna aktif ${activeUsers.size}`,
      `▸ Lag loop: p99 ${loopMs(loopMon.percentile(99))} ms · maks ${loopMs(loopMon.max)} ms`,
      `▸ CPU Node.js: ${botCpu.node.toFixed(1)}%`,
      `▸ Heap ${(mem.heapUsed / 1048576).toFixed(0)}/${(mem.heapTotal / 1048576).toFixed(0)} MB · external ${(mem.external / 1048576).toFixed(0)} MB · buffer ${(mem.arrayBuffers / 1048576).toFixed(0)} MB`,
      `▸ Jatah RAM bot: ${jatahRam}`,
      `▸ Jatah CPU bot: ${jatahCpu}`,
      '',
      '*Cache*',
      `▸ ${k.item} item · ${k.mb}/${k.maksMb} MB (maks ${k.maksItemMb} MB per item, umur ${k.umurMenit} mnt)`,
      `▸ Dipakai ulang ${k.hit}x · luput ${k.miss}x · dilewati ${k.skip}x · tergusur ${k.evicted}x`,
      `▸ Bersih-bersih: ${k.berikutnya}`,
      '',
      '*Sistem*',
      `▸ ${cpus[0]?.model.trim() || 'Prosesor tidak terbaca'}`,
      `▸ ${os.type()} ${os.release()} (${os.arch()}) · PID ${process.pid}`,
      `▸ Node ${process.version} · V8 ${process.versions.v8} · Baileys ${BAILEYS_VERSION}`,
      `▸ pengaturan.ini: ${ini}`,
      `▸ Batas tugas/unduh/ffmpeg: ${Math.round(TASK_TIMEOUT_MS / 60000)}/${Math.round(DL_TIMEOUT_MS / 60000)}/${Math.round(FFMPEG_TIMEOUT_MS / 60000)} mnt`,
      `▸ Jeda tugas ${JOB_GAP_MS / 1000} dtk · balas ${REPLY_DELAY_MIN}-${REPLY_DELAY_MAX} ms`,
      '',
      '_Batas unduhan dan stiker: ketik .info_',
    ].join('\n')

    return {
      keterangan,
      kartu: {
        nama: BOT_NAME,
        versi: BOT_VERSION,
        latensi: rtt,
        waktu: waktuWib(),
        beban,
        ringkas: [
          ['Uptime', uptime],
          ['Antrean (jalan · tunggu)', `${core.running}/${MAX_PARALLEL} · ${queue.length}/${MAX_QUEUE}`],
          ['Sampai ke bot', delivery === null ? '-' : `${delivery} ms`],
          ['Lag event loop', rata === '-' ? '-' : `${rata} ms`],
        ],
      },
    }
  }

  // .info — identitas bot + semua batas aktif (pengaturan.ini) + pengaturan WhatsApp (config.json)
  async function cmd_info(mctx) {
    const { isGroup, jid, msg, reply, send } = mctx
    const { BAILEYS_VERSION, BOT_ASSISTANT, BOT_CREATOR, BOT_NAME, BOT_VERSION, CONF, FPS_DEFAULT, FPS_MAX, FPS_MIN, LIMIT_SA_DEFAULT, LIMIT_SA_MAX, LIMIT_SA_MIN, PENGATURAN, PIXIV_COOKIE, SAUCENAO_API_KEY, THIN, fmtUptime, getWelcome, loadConf } = core
    const c = loadConf()
    const v = (PENGATURAN && PENGATURAN.v) || {}
    // Status file config.json (ada / terbaca / ukuran / terakhir diubah)
    let confFile = '⚠️ config.json belum ada (memakai nilai bawaan, file dibuat saat pengaturan pertama diubah)'
    try {
      const st = fs.statSync(CONF)
      let ok = true
      try { JSON.parse(fs.readFileSync(CONF, 'utf8')) } catch { ok = false }
      confFile = `${ok ? '✅' : '❌ rusak, memakai nilai bawaan:'} config.json (${(st.size / 1024).toFixed(1)} KB, diubah ${st.mtime.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB)`
    } catch {}
    const onOff = (vl) => (vl ? 'aktif' : 'nonaktif')
    const sambut = Object.entries(c.sambutMember || {})
    const sambutAktif = sambut.filter(([, vl]) => vl && vl.status === 'aktif').length
    const antiLinkList = Array.isArray(c.antiLink) ? c.antiLink : []
    const isengList = Array.isArray(c.isengGroups) ? c.isengGroups : []
    const nsfwIni = core.nsfwAktif(jid)
    const grupIni = isGroup
      ? `\n📍 *Grup ini*\n` +
        `• Bot: ${onOff(c.groups.includes(jid))}\n` +
        `• Anti link: ${onOff(antiLinkList.includes(jid))}\n` +
        `• NSFW: ${onOff(nsfwIni)}${typeof c.nsfwGroups[jid] === 'boolean' ? '' : ' (mengikuti bawaan bot)'}\n` +
        `• Fitur iseng (.kiss/.pat/.colek): ${onOff(isengList.includes(jid))}\n` +
        `• Sambutan member: ${getWelcome(c, jid).status}${getWelcome(c, jid).pesanCustom ? ' (pesan custom diisi)' : ''}\n`
      : ''
    const info =
      `ℹ️ *INFO ${BOT_NAME.toUpperCase()}*\n${THIN}\n` +
      `🛠️ Versi bot: ${BOT_VERSION}\n` +
      `🏷️ Pack: ${c.pack}\n` +
      `✍️ Author: ${c.author}\n` +
      `👤 Pembuat bot: ${BOT_CREATOR}\n` +
      `🤖 Asisten AI utama: ${BOT_ASSISTANT}\n` +
      `🧬 Runtime: Node ${process.version} | V8 ${process.versions.v8} | Baileys ${BAILEYS_VERSION}\n` +
      `🧱 Sistem: ${os.type()} ${os.release()} (${os.arch()})\n` +
      `⌛ Aktif: ${fmtUptime(process.uptime())}\n` +
      `📦 Konten & kredensial\n` +
      `• NSFW bawaan bot (Pixiv, .sauce, booru, .kodenuklir): ${c.nsfwPixiv ? 'aktif' : 'nonaktif'}${isGroup ? ` · grup ini: ${nsfwIni ? 'aktif' : 'nonaktif'}` : ''}\n` +
      `• Cookie Pixiv: ${PIXIV_COOKIE ? 'terisi' : 'kosong'}${nsfwIni && !PIXIV_COOKIE ? ' (NSFW aktif tapi hasil R-18 tidak akan muncul)' : ''}\n` +
      `• API key SauceNAO: ${SAUCENAO_API_KEY ? 'terisi' : 'kosong'}\n` +
      `• API Danbooru (username + key): ${v.danbooru_username && v.danbooru_api_key ? 'terisi' : 'kosong'}\n` +
      `• API Gelbooru (user ID + key): ${v.gelbooru_user_id && v.gelbooru_api_key ? 'terisi' : 'kosong'}\n` +
      `• API key nhentai: ${v.nhentai_api_key ? 'terisi' : 'kosong'}\n\n` +
      `⚙️ *Batas aktif (pengaturan.ini)*\n${THIN}\n` +
      `${iniRingkas(PENGATURAN)}\n` +
      `📥 Unduh: video ${v.video_maks_mb} MB · audio ${v.audio_maks_mb} MB · foto ${v.foto_maks_mb} MB\n` +
      `🎵 .play: maks ${v.lagu_maks_menit} menit · galeri ${v.galeri_maks_item} item · timeout unduh ${v.unduh_timeout_menit} menit\n` +
      `🎬 Resolusi maks: YouTube ${v.tinggi_maks_youtube}p · Niconico ${v.tinggi_maks_niconico}p · platform lain ${v.tinggi_maks_platform_lain}p\n` +
      `⏲️ Tunggu pilihan: dl/play/nndsearch/sauce ${v.tunggu_pilihan_dl_detik}/${v.tunggu_pilihan_play_detik}/${v.tunggu_pilihan_nndsearch_detik}/${v.tunggu_pilihan_sauce_detik} dtk · audio .smix ${v.tunggu_audio_smix_detik} dtk · .sauce cooldown ${v.sauce_cooldown_menit} mnt · NND Shorts ≤ ${v.nnd_shorts_maks_detik} dtk\n` +
      `🚦 Antrean: ${v.proses_bersamaan_maks} bersamaan · ${v.antrean_maks} menunggu · jeda ${v.jeda_antar_tugas_detik} dtk · timeout tugas ${v.timeout_tugas_menit} mnt · ffmpeg ${v.timeout_ffmpeg_menit} mnt\n` +
      `💬 Jeda balas: ${v.jeda_balas_min_ms}-${v.jeda_balas_maks_ms} ms\n` +
      `💾 Penyimpanan: tmp ${v.tmp_maks_gb} GB · cache ${v.cache_umur_menit} mnt, ${v.cache_item_maks_mb} MB/item, sapu ${v.cache_sapu_detik} dtk · tmp ${v.tmp_umur_maks_menit} mnt\n` +
      `🎨 Media: stiker ${v.stiker_maks_detik} dtk · stiker fokus-fps ${v.stiker_sd_maks_detik} dtk · .pudin ${v.pudin_maks_detik} dtk · .burikin ${v.burikin_maks_detik} dtk\n` +
      `🎟️ Limit harian member: ${v.limit_harian_aktif
        ? `.ai ${v.limit_ai_harian} · .hd ${v.limit_hd_harian} · .rembg ${v.limit_rembg_harian} · .translate AI ${v.limit_translate_ai_harian} · .perbaiki ${v.limit_perbaiki_harian} (reset 00.00 jam komputer bot, owner tanpa batas)`
        : 'DIMATIKAN (limit_harian_aktif = tidak) — .ai .hd .rembg .translate AI .perbaiki bebas untuk semua orang'}\n` +
      `🤖 .ai: maks ${v.ai_maks_karakter} karakter per pertanyaan\n` +
      `💱 .fx: ${v.fx_harga === 'asli' ? `harga asli (${v.fx_api === 'twelvedata' && v.fx_api_key ? 'twelvedata' : 'yahoo'}, maks ${v.fx_api_maks_harian} request/hari)` : 'gameplay (pasar buatan)'}\n` +
      `🛡️ Peluncur: RAM ${v.ram_maks_gb} GB · CPU ${v.cpu_maks_persen}% (aktif bila dijalankan lewat start.bat/batas-ram.ps1)\n` +
      (PENGATURAN && PENGATURAN.berubah.length
        ? `✏️ Diubah dari bawaan: ${PENGATURAN.berubah.join(', ')}\n`
        : `✅ Tidak ada yang diubah dari nilai bawaan\n`) +
      `💡 Ubah angka di pengaturan.ini lalu restart bot.\n\n` +
      `🔧 *Pengaturan WhatsApp (config.json)*\n${THIN}\n` +
      `• Mode privat: ${onOff(c.privateBot)}\n` +
      `• Anti telepon: ${onOff(c.antiTelepon === true)}\n` +
      `• Download platform cepat: ${onOff(c.dlPlatformCepat === true)}\n` +
      `• Batas durasi stiker suara: ${c.limitSa} dtk (rentang ${LIMIT_SA_MIN}-${LIMIT_SA_MAX}, bawaan ${LIMIT_SA_DEFAULT})\n` +
      `• FPS stiker: ${c.fps} (rentang ${FPS_MIN}-${FPS_MAX}, bawaan ${FPS_DEFAULT})\n` +
      `• Blacklist: ${c.blacklist.length} nomor\n` +
      `• Grup dengan bot aktif: ${c.groups.length}\n` +
      `• Grup dengan anti link aktif: ${antiLinkList.length}\n` +
      `• Grup dengan fitur iseng aktif: ${isengList.length}\n` +
      `• Grup dengan sambutan aktif: ${sambutAktif} dari ${sambut.length} yang pernah diatur\n` +
      `📄 ${confFile}\n` +
      grupIni + `\n` +
      `💡 Bot ini dibuat dengan bantuan Claude, DeepSeek, ChatGPT, Grok, dan Gemini`

    // Gambar berisi ringkasan; rincian lengkap tetap ikut sebagai caption
    try {
      const sistem = { Windows_NT: 'Windows', Darwin: 'macOS' }[os.type()] || os.type()
      const gambar = await buatKartuInfo({
        nama: BOT_NAME,
        versi: BOT_VERSION,
        waktu: waktuWib(),
        privat: c.privateBot === true,
        runtime: [
          ['Aktif', uptimeRingkas()],
          ['Node.js', process.version],
          ['Baileys', BAILEYS_VERSION],
          ['Sistem', `${sistem} ${os.arch()}`],
        ],
        batas: [
          ['Unduh video', `${v.video_maks_mb} MB`],
          ['Unduh audio · foto', `${v.audio_maks_mb} · ${v.foto_maks_mb} MB`],
          ['Lagu .play', `${v.lagu_maks_menit} menit`],
          ['Resolusi YouTube', `${v.tinggi_maks_youtube}p`],
          ['Stiker video · suara', `${v.stiker_maks_detik} · ${c.limitSa} dtk`],
          ['Antrean jalan · tunggu', `${v.proses_bersamaan_maks} · ${v.antrean_maks}`],
        ],
      })
      return await send({ image: gambar, caption: info }, { quoted: msg })
    } catch (e) {
      // Gambar gagal (mis. npm install belum dijalankan): tetap balas versi teks
      api.log(`⚠️ .info: kartu gambar gagal, kirim teks: ${e.message}`)
      return reply(info)
    }
  }

  // .dlplatformcepat
  async function cmd_dlplatformcepat(mctx) {
    const { arg, isOwner, reply } = mctx
    const { loadConf, saveConf } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const c = loadConf()
    const v = arg.toLowerCase()
    if (v === 'on' || v === 'off') {
      c.dlPlatformCepat = v === 'on'; saveConf(c)
      return reply(`✅ .dlplatformcepat ${v === 'on' ? 'diaktifkan' : 'dinonaktifkan'}.`)
    }
    const status = `Status .dlplatformcepat: *${c.dlPlatformCepat === true ? 'aktif' : 'nonaktif'}*\n`
    return reply((arg ? '' : status) + 'Gunakan: *.dlplatformcepat on* atau *.dlplatformcepat off*')
  }

  // Potong gambar jadi persegi dari TENGAH. Baileys sendiri memotong dari pojok kiri atas (atau melarkan gambar),
  // jadi foto bukan persegi akan salah bingkai kalau diserahkan mentah. Gagal dibaca (mis. format WebP) = dikirim apa adanya.
  async function persegiTengah(buf) {
    try {
      const { Jimp } = require('jimp')
      const img = await Jimp.read(buf)
      const sisi = Math.min(img.width, img.height)
      img.crop({ x: Math.floor((img.width - sisi) / 2), y: Math.floor((img.height - sisi) / 2), w: sisi, h: sisi })
      return await img.getBuffer('image/jpeg', { quality: 92 })
    } catch { return buf }
  }

  // .setppbot (alias .setbotpp): ganti foto profil bot dengan gambar yang dikirim (caption) atau di-reply
  async function cmd_setppbot(mctx) {
    const { from, isOwner, m, msg, react, reply, sock, submit } = mctx
    const { log, resolveMedia } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const found = resolveMedia(msg, m)
    if (!found || found.isVideo) return reply(`Kirim gambar dengan caption *.setppbot*, atau balas gambar dengan *.setppbot*\nAlias: ${aliasTeks('.setppbot', { tebal: true, pemisah: ' / ' })}`)
    return submit(async () => {
      try {
        if (!sock.user?.id) throw new Error('bot belum terhubung')
        const buf = await downloadMediaMessage(found.target, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
        await sock.updateProfilePicture(sock.user.id, await persegiTengah(buf))
        log(`🖼️ .setppbot oleh ${from}`)
        await reply('✅ Foto profil bot diganti.')
      } catch (e) {
        log(`❌ .setppbot: ${String(e.message).split('\n')[0]}`)
        await reply('❌ Gagal mengganti foto profil bot: ' + String(e.message).split('\n')[0]).catch(() => {})
      } finally { await react('') }
    })
  }

  const HANDLERS = {
    '.ping': cmd_ping,
    '.info': cmd_info,
    '.dlplatformcepat': cmd_dlplatformcepat,
    '.setppbot': cmd_setppbot,
  }

  return {
    name: 'sistem',
    menuOrder: 5,
    menus: {
      lainnya: `▸ *.info* — identitas bot, batas aktif (pengaturan.ini), dan status pengaturan
▸ *.ping* — kesehatan, latensi, dan beban bot (semua orang)`,
      pengaturan: `▸ *.dlplatformcepat on/off* — opsi video/audio saat unduh (owner)
▸ *.setppbot* — ganti foto profil bot dengan gambar yang dikirim/di-reply (owner; alias ${aliasTeks('.setppbot')})`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
  }
}
