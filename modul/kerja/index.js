// modul/kerja/index.js — kerja serabutan: pilih pekerjaan & jam (maks 12), mulai hanya 04.00–07.59 jam lokal bot,
// upah = jam × tarif dan masuk otomatis saat waktu kerja selesai (harus benar-benar menunggu).
// Selama bekerja, .copet dan perjudian/taruhan diblokir lewat guard di virgobot.js + pengecekan di taruhanfc.js.
// Data di kerja.json: { "<key>": { id, nama, tarif, jam, upah, mulai, selesai, jid } }.
// tarif = upah per jam (rupiah), slot = jumlah maksimal orang yang bisa bekerja di chat/grup yang sama.
// Upah makin tinggi, slot makin sedikit.
const PEKERJAAN = [
  { id: 'cuci', nama: 'Tukang Cuci Piring', tarif: 25000, slot: 10, ket: 'restoran' },
  { id: 'parkir', nama: 'Tukang Parkir', tarif: 30000, slot: 8, ket: 'jaga parkiran' },
  { id: 'warung', nama: 'Penjaga Warung', tarif: 40000, slot: 6, ket: 'jaga warung' },
  { id: 'kuli', nama: 'Tukang Bangunan', tarif: 50000, slot: 5, ket: 'bantu renovasi' },
  { id: 'kurir', nama: 'Kurir Paket Express', tarif: 60000, slot: 4, ket: 'antar paket' },
  { id: 'ojek', nama: 'Driver Ojek Online', tarif: 75000, slot: 3, ket: 'antar penumpang' },
  { id: 'montir', nama: 'Montir Bengkel', tarif: 90000, slot: 2, ket: 'servis kendaraan' },
  { id: 'teknisi', nama: 'Teknisi Servis AC', tarif: 120000, slot: 2, ket: 'servis AC' },
]
const BLOKIR = ['.copet', '.slot', '.bj', '.suit', '.ttt', '.balap']
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const pad2 = (n) => String(n).padStart(2, '0')
const jamTeks = (ts) => { const d = new Date(ts); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}` }

function fmtSisa(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const j = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (j > 0) return `${j} jam ${m} menit`
  if (m > 0) return `${m} menit`
  return `${s} detik`
}

module.exports = (api) => {
  const store = api.makeJsonStore('./kerja.json', 'kerja.json')
  let data = null
  const timers = new Map() // key -> timeout
  const notif = [] // { jid, text } yang belum terkirim (mis. job selesai saat bot offline)
  let notifTimer = null

  const v = () => api.core.PENGATURAN.v
  const cfg = () => ({
    jamMulai: clamp(Math.floor(Number(v().kerja_jam_mulai) || 0), 0, 23),
    jamSelesai: clamp(Math.floor(Number(v().kerja_jam_selesai) || 0), 1, 24),
    maksJam: clamp(Math.floor(Number(v().kerja_maks_jam) || 12), 1, 24),
  })

  function load() {
    if (data) return data
    const raw = store.read()
    data = {}
    for (const [key, j] of Object.entries(raw)) {
      if (!j || typeof j !== 'object' || Array.isArray(j)) continue
      const p = PEKERJAAN.find((x) => x.id === j.id)
      if (!p) continue
      const jam = Math.floor(Number(j.jam))
      const mulai = Math.floor(Number(j.mulai))
      const selesai = Math.floor(Number(j.selesai))
      if (!Number.isFinite(jam) || jam < 1 || jam > 24 || !Number.isFinite(mulai) || !Number.isFinite(selesai) || selesai <= mulai) continue
      data[key] = { id: p.id, nama: p.nama, tarif: p.tarif, jam, upah: p.tarif * jam, mulai, selesai, jid: String(j.jid || '') }
    }
    return data
  }
  const persist = () => store.save(data)

  function bersihkanTimer(key) {
    const t = timers.get(key)
    if (t) { clearTimeout(t); timers.delete(key) }
  }

  function antriNotif(jid, text) {
    if (!jid) return
    notif.push({ jid, text })
    flushNotif()
    if (!notifTimer) {
      notifTimer = setInterval(flushNotif, 15000)
      if (notifTimer.unref) notifTimer.unref()
    }
  }

  function flushNotif() {
    if (!notif.length) return
    if (api.isShuttingDown?.()) return
    const sock = api.getSock?.()
    if (!sock) return
    while (notif.length) {
      const n = notif[0]
      try {
        Promise.resolve(sock.sendMessage(n.jid, { text: n.text })).catch((e) => {
          api.log(`⚠️ kerja: gagal kirim kabar selesai: ${String(e.message).split('\n')[0]}`)
        })
      } catch (e) {
        api.log(`⚠️ kerja: gagal kirim kabar selesai: ${String(e.message).split('\n')[0]}`)
      }
      notif.shift()
    }
  }

  // Selesaikan satu pekerjaan SEKARANG (hanya kalau waktunya sudah habis). Saldo diubah dulu, baru kabar dikirim.
  function selesaikan(key) {
    const d = load()
    const job = d[key]
    if (!job) return null
    const now = Date.now()
    if (now < job.selesai) { arm(key, job); return null }
    bersihkanTimer(key)
    const rec = api.userLoad()[key]
    let got = 0
    if (rec) {
      const before = Math.max(0, Math.floor(Number(rec.wallet) || 0))
      rec.wallet = Math.min(api.WALLET_MAX, before + job.upah)
      got = rec.wallet - before
      api.userSave()
    }
    delete d[key]
    persist()
    api.log(`🛠️ kerja ${key} selesai: ${job.nama} ${job.jam} jam, upah ${job.upah}${got < job.upah ? ` (masuk ${got}, wallet penuh)` : ''}`)
    const text = `🛠️ *KERJA SELESAI*\n${api.THIN}\nPekerjaan: *${job.nama}*\nDurasi: ${job.jam} jam\n${rec ? `💰 Upah *${api.rp(got)}* sudah masuk ke walletmu.` : 'ℹ️ Data pemain tidak ditemukan, upah tidak dapat dikirim.'}${got < job.upah ? `\n⚠️ Sebagian upah terpotong karena batas wallet ${api.rp(api.WALLET_MAX)}.` : ''}`
    antriNotif(job.jid, text)
    return job
  }

  function arm(key, job) {
    bersihkanTimer(key)
    const ms = Math.max(0, job.selesai - Date.now())
    const t = setTimeout(() => {
      timers.delete(key)
      try { selesaikan(key) } catch (e) { api.log(`⚠️ kerja: gagal menyelesaikan ${key}: ${String(e.message).split('\n')[0]}`) }
    }, ms)
    if (t.unref) t.unref()
    timers.set(key, t)
  }

  // Job yang masih berjalan; bila waktunya sudah lewat, langsung diselesaikan dan dianggap tidak bekerja lagi.
  function jobAktif(key) {
    const job = load()[key]
    if (!job) return null
    if (Date.now() >= job.selesai) { selesaikan(key); return null }
    return job
  }

  // Selesaikan semua job yang waktunya sudah lewat supaya slot ikut terbuka.
  function bersihkanSelesai(now = Date.now()) {
    const d = load()
    for (const key of Object.keys(d)) {
      if (d[key] && now >= d[key].selesai) selesaikan(key)
    }
  }

  // Jumlah pekerja aktif satu jenis pekerjaan di chat/grup yang sama.
  function terisiSlot(id, jid, now = Date.now()) {
    const sJid = String(jid || '')
    return Object.values(load()).filter((j) => j.id === id && j.jid === sJid && j.selesai > now).length
  }

  function pesanUntuk(key) {
    const job = jobAktif(key)
    if (!job) return ''
    return `❌ Kamu sedang bekerja sebagai *${job.nama}* (sisa ${fmtSisa(job.selesai - Date.now())}). Selesaikan pekerjaanmu dulu sebelum melakukan itu.`
  }

  function cariPekerjaan(tok) {
    const t = String(tok || '').toLowerCase()
    if (!t) return null
    if (/^\d+$/.test(t)) {
      const i = Number(t) - 1
      return PEKERJAAN[i] || null
    }
    const exact = PEKERJAAN.find((p) => p.id === t || p.nama.toLowerCase() === t)
    if (exact) return exact
    const cocok = PEKERJAAN.filter((p) => p.id.includes(t) || p.nama.toLowerCase().includes(t))
    return cocok.length === 1 ? cocok[0] : null
  }

  const dalamJamKerja = (now = Date.now()) => {
    const { jamMulai, jamSelesai } = cfg()
    const h = new Date(now).getHours()
    return jamMulai <= jamSelesai ? h >= jamMulai && h < jamSelesai : h >= jamMulai || h < jamSelesai
  }
  const jendelaTeks = () => {
    const { jamMulai, jamSelesai } = cfg()
    return `${pad2(jamMulai)}.00–${pad2((jamSelesai - 1 + 24) % 24)}.59`
  }

  function statusTeks(key, job) {
    return `🛠️ *SEDANG BEKERJA*\n${api.THIN}\nPekerjaan: *${job.nama}*\n⏱️ Durasi: ${job.jam} jam\n🕐 Mulai: ${jamTeks(job.mulai)} · Selesai: ${jamTeks(job.selesai)}\n⏳ Sisa: *${fmtSisa(job.selesai - Date.now())}*\n💰 Upah nanti: *${api.rp(job.upah)}* (masuk otomatis saat selesai)\n${api.THIN}\nSelama bekerja: tidak bisa *.copet* dan berjudi/bertaruh. Minigame lain tetap boleh.`
  }

  function daftarTeks(jid) {
    const { maksJam } = cfg()
    const now = Date.now()
    const list = PEKERJAAN.map((p, i) => {
      const terisi = terisiSlot(p.id, jid, now)
      const slotTeks = terisi >= p.slot ? `slot ${terisi}/${p.slot} PENUH` : `slot ${terisi}/${p.slot}`
      return `${i + 1}. *${p.nama}* (\`${p.id}\`) — ${api.rp(p.tarif)}/jam · ${slotTeks} · _${p.ket}_`
    }).join('\n')
    return `🛠️ *KERJA SERABUTAN*\n${api.THIN}\n${list}\n${api.THIN}\n▸ *.kerja <nomor|nama> <jam>* — mulai kerja (1-${maksJam} jam)\n▸ *.kerja* — status & daftar pekerjaan\n⏰ Mulai hanya pukul *${jendelaTeks()}* (jam lokal bot).\n💵 Upah = jam × tarif, masuk otomatis saat selesai. Kamu harus benar-benar menunggu.\n👥 Tiap pekerjaan punya slot terbatas di grup ini. Upah tinggi biasanya slotnya sedikit.\n🚫 Selama bekerja tidak bisa berjudi/bertaruh dan *.copet*.`
  }

  async function cmdKerja(c) {
    const { NEED_DAFTAR, THIN, log, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const job = jobAktif(me.key)
    if (!job && api.judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak perlu mencari kerja.')
    if (!toks.length) {
      return c.reply(job ? statusTeks(me.key, job) : daftarTeks(c.jid))
    }
    if (job) return c.reply(statusTeks(me.key, job) + `\n\n${THIN}\nSelesaikan dulu sebelum mengambil pekerjaan baru.`)
    const p = cariPekerjaan(toks[0])
    if (!p) return c.reply(`❌ Pekerjaan tidak ditemukan.\n\n${daftarTeks(c.jid)}`)
    const { maksJam } = cfg()
    const jamTok = toks[1] || ''
    const jam = /^\d{1,2}$/.test(jamTok) ? Number(jamTok) : 0
    if (!jam || jam < 1 || jam > maksJam) return c.reply(`❌ Durasi kerja harus angka 1-${maksJam} jam. Contoh: *.kerja ${p.id} 8*`)
    if (!dalamJamKerja()) {
      return c.reply(`⏰ Kerja serabutan hanya bisa dimulai pukul *${jendelaTeks()}* (jam lokal bot). Sekarang pukul ${jamTeks(Date.now())}.`)
    }
    const now = Date.now()
    bersihkanSelesai(now)
    const terisi = terisiSlot(p.id, c.jid, now)
    if (terisi >= p.slot) {
      return c.reply(`❌ Slot *${p.nama}* sudah penuh (${terisi}/${p.slot}) di grup ini.\nPilih pekerjaan lain atau tunggu ada yang selesai. Lihat daftar: *.kerja*`)
    }
    const upah = p.tarif * jam
    if (!Number.isSafeInteger(upah) || upah <= 0) return c.reply('❌ Upah tidak valid.')
    const d = load()
    d[me.key] = { id: p.id, nama: p.nama, tarif: p.tarif, jam, upah, mulai: now, selesai: now + jam * 3600000, jid: c.jid }
    persist()
    arm(me.key, d[me.key])
    log(`🛠️ .kerja ${me.key} ${p.id} ${jam} jam, upah ${upah}`)
    return c.reply(`✅ *MULAI KERJA*\n${THIN}\nPekerjaan: *${p.nama}* (\`${p.id}\`)\n👥 Slot terisi: ${terisi + 1}/${p.slot}\n⏱️ Total jam kerja: *${jam} jam*\n💵 Tarif: ${rp(p.tarif)}/jam\n💰 Total gaji: *${rp(upah)}*\n🕐 Mulai: ${jamTeks(now)} · Selesai: ${jamTeks(now + jam * 3600000)}\n${THIN}\nKamu harus menunggu sampai waktu selesai. Gaji masuk otomatis ke wallet saat selesai.\n🚫 Selama bekerja: tidak bisa *.copet* dan berjudi/bertaruh.`)
  }

  function blokirCmd(cmd) { return BLOKIR.includes(cmd) }

  async function pesanBlokir(c) {
    const me = await api.playerSelf(c)
    if (!me.key) return ''
    return pesanUntuk(me.key)
  }

  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    if (!d[key]) return null
    bersihkanTimer(key)
    delete d[key]
    persist()
    return 'kerja.json'
  })
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d).length
    for (const key of Object.keys(d)) bersihkanTimer(key)
    data = {}
    persist()
    return { label: 'kerja.json', count: n }
  })

  // Pulihkan pekerjaan yang tersimpan (setelah restart): yang sudah lewat waktunya langsung digaji.
  const d0 = load()
  for (const key of Object.keys(d0)) selesaikan(key)

  return {
    name: 'kerja',
    menuOrder: 32,
    menus: {
            ekonomi: `▸ *.kerja* — daftar pekerjaan serabutan (slot terbatas per grup) & status kerja\n   *.kerja <nomor|nama> <jam 1-${cfg().maksJam}>* — mulai kerja (hanya ${jendelaTeks()} jam lokal bot), upah = jam × tarif masuk otomatis saat selesai`,
    },
    cmds: ['.kerja'],
    run: cmdKerja,
    flush: () => { for (const key of [...timers.keys()]) bersihkanTimer(key) },
    expose: { sedangKerja: (key) => !!jobAktif(key), pesanUntuk, blokirCmd, pesanBlokir },
  }
}
