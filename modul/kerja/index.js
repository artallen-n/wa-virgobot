// modul/kerja/index.js — kerja serabutan dua sesi: pagi (04.00–09.59) dan sore (15.00–21.59) jam lokal bot.
// Sesi sore memakai pekerjaan khusus sore dan wajib selesai paling lambat pukul 04.00 (jam kerja dipotong bila tidak cukup).
// Setelah kerja pagi, sesi sore hari itu ditutup; setelah kerja sore, sesi pagi besoknya ditutup (istirahat 1 sesi).
// Selama bekerja, .copet, .pancing, .rpg, dan perjudian/taruhan diblokir lewat guard di virgobot.js
// + pengecekan di taruhanfc.js (.fc) dan rpg/ (adu PvP).
// Pemain yang meninggal saat bekerja: pekerjaan dibatalkan tanpa upah (batalMati).
// Data di kerja.json: { "<key>": { id, nama, tarif, jam, upah, mulai, selesai, jid, sesi } }.
// Riwayat sesi terakhir di kerja_sesi.json: { "<key>": { sesi: "pagi"|"sore", hari: <nomor hari lokal> } }.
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
// Pekerjaan khusus sesi sore (namanya baru, tidak ada di sesi pagi).
const PEKERJAAN_SORE = [
  { id: 'satpam', nama: 'Satpam Malam', tarif: 35000, slot: 10, ket: 'jaga keamanan' },
  { id: 'bersih', nama: 'Petugas Kebersihan Malam', tarif: 45000, slot: 8, ket: 'bersihkan gedung' },
  { id: 'gudang', nama: 'Pekerja Gudang Malam', tarif: 55000, slot: 6, ket: 'atur barang gudang' },
  { id: 'kasir', nama: 'Kasir Minimarket Malam', tarif: 65000, slot: 5, ket: 'layani pembeli' },
  { id: 'kurirmalam', nama: 'Kurir Malam', tarif: 80000, slot: 3, ket: 'antar paket malam' },
  { id: 'resepsionis', nama: 'Resepsionis Hotel Malam', tarif: 100000, slot: 2, ket: 'layani tamu hotel' },
]
const BLOKIR = ['.copet', '.slot', '.bj', '.suit', '.ttt', '.balap', '.pancing', '.rpg']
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

// Nomor hari menurut tanggal lokal bot (0 = 1 Januari 1970 waktu lokal).
function hariNomor(ts = Date.now()) {
  const d = new Date(ts)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}
// Satu sesi = satu slot waktu: pagi = 2×hari, sore = 2×hari + 1.
const indeksSesi = (sesi, hari) => hari * 2 + (sesi === 'sore' ? 1 : 0)

module.exports = (api) => {
  const store = api.makeJsonStore('./kerja.json', 'kerja.json')
  const sesiStore = api.makeJsonStore('./kerja_sesi.json', 'kerja_sesi.json')
  let data = null
  let sesiData = null
  const timers = new Map() // key -> timeout
  const notif = [] // { jid, text } yang belum terkirim (mis. job selesai saat bot offline)
  let notifTimer = null

  const v = () => api.core.PENGATURAN.v
  const cfg = () => ({
    jamMulai: clamp(Math.floor(Number(v().kerja_jam_mulai) || 0), 0, 23),
    jamSelesai: clamp(Math.floor(Number(v().kerja_jam_selesai) || 0), 1, 24),
    soreMulai: clamp(Math.floor(Number(v().kerja_sore_jam_mulai) || 0), 0, 23),
    soreSelesai: clamp(Math.floor(Number(v().kerja_sore_jam_selesai) || 0), 1, 24),
    soreBatas: clamp(Math.floor(Number(v().kerja_sore_batas_jam) || 0), 0, 23),
    maksJam: clamp(Math.floor(Number(v().kerja_maks_jam) || 12), 1, 24),
  })

  function load() {
    if (data) return data
    const raw = store.read()
    data = {}
    for (const [key, j] of Object.entries(raw)) {
      if (!j || typeof j !== 'object' || Array.isArray(j)) continue
      const p = PEKERJAAN.find((x) => x.id === j.id) || PEKERJAAN_SORE.find((x) => x.id === j.id)
      if (!p) continue
      const jam = Math.floor(Number(j.jam))
      const mulai = Math.floor(Number(j.mulai))
      const selesai = Math.floor(Number(j.selesai))
      if (!Number.isFinite(jam) || jam < 1 || jam > 24 || !Number.isFinite(mulai) || !Number.isFinite(selesai) || selesai <= mulai) continue
      const sesi = PEKERJAAN_SORE.includes(p) ? 'sore' : 'pagi'
      data[key] = { id: p.id, nama: p.nama, tarif: p.tarif, jam, upah: p.tarif * jam, mulai, selesai, jid: String(j.jid || ''), sesi }
    }
    return data
  }
  const persist = () => store.save(data)

  function loadSesi() {
    if (sesiData) return sesiData
    const raw = sesiStore.read()
    sesiData = {}
    for (const [key, s] of Object.entries(raw)) {
      if (!s || typeof s !== 'object' || Array.isArray(s)) continue
      if (s.sesi !== 'pagi' && s.sesi !== 'sore') continue
      const hari = Math.floor(Number(s.hari))
      if (!Number.isFinite(hari)) continue
      sesiData[key] = { sesi: s.sesi, hari }
    }
    return sesiData
  }
  const persistSesi = () => sesiStore.save(sesiData)

  function tandaiSesi(key, sesi, now = Date.now()) {
    const s = loadSesi()
    s[key] = { sesi, hari: hariNomor(now) }
    persistSesi()
  }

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

  // Selesaikan satu pekerjaan SEKARANG (kalau waktunya habis atau pekerjanya meninggal). Saldo diubah dulu, baru kabar dikirim.
  function selesaikan(key) {
    const d = load()
    const job = d[key]
    if (!job) return null
    const now = Date.now()
    // Sudah meninggal (atau bar lapar/haus habis sebelum jam selesai, termasuk saat bot offline): batalkan.
    if (api.judolGet(key)?.sudahmati) { batal(key, job); return null }
    const tMati = api.kebutuhan?.matiPada?.(key)
    if (tMati && tMati <= Math.min(now, job.selesai)) {
      api.kebutuhan.periksaMati(key)
      if (api.judolGet(key)?.sudahmati) { if (load()[key]) batal(key, job); return null }
    }
    if (now < job.selesai) { arm(key, job); return null }
    return bayar(key, job)
  }

  function bayar(key, job) {
    const d = load()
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
    const text = `🛠️ *KERJA SELESAI*\n${api.THIN}\nPekerjaan: *${job.nama}*\nSesi: *${job.sesi}*\nDurasi: ${job.jam} jam\n${rec ? `💰 Upah *${api.rp(got)}* sudah masuk ke walletmu.` : 'ℹ️ Data pemain tidak ditemukan, upah tidak dapat dikirim.'}${got < job.upah ? `\n⚠️ Sebagian upah terpotong karena batas wallet ${api.rp(api.WALLET_MAX)}.` : ''}`
    antriNotif(job.jid, text)
    return job
  }

  // Batalkan pekerjaan karena pekerjanya meninggal: tanpa upah, slot langsung terbuka.
  function batal(key, job) {
    bersihkanTimer(key)
    delete load()[key]
    persist()
    api.log(`🛠️ kerja ${key} dibatalkan (meninggal): ${job.nama} ${job.jam} jam`)
    antriNotif(job.jid, `🛠️ *KERJA DIBATALKAN*\n${api.THIN}\n💀 *${api.userLoad()[key]?.nama || 'Pemain'}* meninggal saat bekerja sebagai *${job.nama}*.\nPekerjaan dibatalkan dan upah tidak dibayarkan.`)
  }

  // Dipanggil saat pemain meninggal. Pekerjaan yang sudah selesai sebelum waktu kematian tetap digaji.
  function batalMati(key, waktuMati = Date.now()) {
    const job = load()[key]
    if (!job) return
    if (job.selesai <= waktuMati) bayar(key, job)
    else batal(key, job)
  }

  // Timer bangun saat pekerjaan selesai, atau lebih cepat bila bar lapar/haus habis duluan.
  function arm(key, job) {
    bersihkanTimer(key)
    const tMati = api.kebutuhan?.matiPada?.(key)
    const target = tMati ? Math.min(job.selesai, tMati) : job.selesai
    const ms = Math.max(1000, target - Date.now())
    const t = setTimeout(() => {
      timers.delete(key)
      try { selesaikan(key) } catch (e) { api.log(`⚠️ kerja: gagal menyelesaikan ${key}: ${String(e.message).split('\n')[0]}`) }
    }, ms)
    if (t.unref) t.unref()
    timers.set(key, t)
  }

  // Job yang masih berjalan; bila waktunya sudah lewat atau pekerjanya meninggal, langsung dibereskan.
  function jobAktif(key) {
    if (!load()[key]) return null
    selesaikan(key)
    return load()[key] || null
  }

  // Bereskan semua job yang sudah selesai / pekerjanya meninggal supaya slot ikut terbuka.
  function bersihkanSelesai() {
    for (const key of Object.keys(load())) selesaikan(key)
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

  function cariPekerjaan(tok, daftar) {
    const t = String(tok || '').toLowerCase()
    if (!t) return null
    if (/^\d+$/.test(t)) {
      const i = Number(t) - 1
      return daftar[i] || null
    }
    const exact = daftar.find((p) => p.id === t || p.nama.toLowerCase() === t)
    if (exact) return exact
    const cocok = daftar.filter((p) => p.id.includes(t) || p.nama.toLowerCase().includes(t))
    return cocok.length === 1 ? cocok[0] : null
  }

  const dalamJendela = (mulai, selesai, h) => (mulai <= selesai ? h >= mulai && h < selesai : h >= mulai || h < selesai)

  function sesiPada(now = Date.now()) {
    const c = cfg()
    const h = new Date(now).getHours()
    if (dalamJendela(c.jamMulai, c.jamSelesai, h)) return 'pagi'
    if (dalamJendela(c.soreMulai, c.soreSelesai, h)) return 'sore'
    return ''
  }

  // Teks jendela jam mulai: 4–10 -> "04.00–09.59"; 15–22 -> "15.00–21.59".
  function jendelaTeks(mulai, selesai) {
    return `${pad2(mulai)}.00–${pad2((selesai - 1 + 24) % 24)}.59`
  }

  // Batas selesai sesi sore: pukul kerja_sore_batas_jam berikutnya (bawaan 04.00 besok).
  function batasSore(now = Date.now()) {
    const { soreBatas } = cfg()
    const d = new Date(now)
    const cap = new Date(d.getFullYear(), d.getMonth(), d.getDate(), soreBatas, 0, 0, 0)
    if (cap.getTime() <= now) cap.setDate(cap.getDate() + 1)
    return cap.getTime()
  }

  // Setelah satu sesi kerja, sesi berikutnya (slot waktu tepat setelahnya) ditutup.
  // Kerja pagi hari D -> sore hari D ditolak, pagi hari D+1 boleh (bila tidak kerja sore).
  // Kerja sore hari D -> pagi hari D+1 ditolak, sore hari D+1 boleh (bila tidak kerja pagi).
  function pesanLelah(sesi, now = Date.now()) {
    const c = cfg()
    const nextSesi = sesi === 'pagi' ? 'sore' : 'pagi'
    const d = new Date(now)
    const tambahHari = nextSesi === 'pagi' ? 1 : 0
    const jamMulaiNext = nextSesi === 'pagi' ? c.jamMulai : c.soreMulai
    const nextTs = new Date(d.getFullYear(), d.getMonth(), d.getDate() + tambahHari, jamMulaiNext, 0, 0, 0).getTime()
    const beda = hariNomor(nextTs) - hariNomor(now)
    const hari = beda === 0 ? 'hari ini' : beda === 1 ? 'besok' : `tanggal ${new Date(nextTs).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
    return `😴 Kamu terlalu lelah untuk bekerja lagi. Kamu bisa bekerja lagi ${hari} pukul ${pad2(jamMulaiNext)}.00 (sesi ${nextSesi}).`
  }

  function lelahTeks(key, sesi, now = Date.now()) {
    const last = loadSesi()[key]
    if (!last) return ''
    const sekarang = indeksSesi(sesi, hariNomor(now))
    const terakhir = indeksSesi(last.sesi, last.hari)
    if (sekarang !== terakhir + 1) return ''
    return pesanLelah(sesi, now)
  }

  function statusTeks(key, job) {
    return `🛠️ *SEDANG BEKERJA*\n${api.THIN}\nPekerjaan: *${job.nama}*\nSesi: *${job.sesi}*\n⏱️ Durasi: ${job.jam} jam\n🕐 Mulai: ${jamTeks(job.mulai)} · Selesai: ${jamTeks(job.selesai)}\n⏳ Sisa: *${fmtSisa(job.selesai - Date.now())}*\n💰 Upah nanti: *${api.rp(job.upah)}* (masuk otomatis saat selesai)\n${api.THIN}\nSelama bekerja: tidak bisa *.copet*, *.pancing*, *.rpg*, dan berjudi/bertaruh. Minigame lain tetap boleh.\n🚪 *.kerja keluar* — berhenti sekarang (upah hangus)`
  }

  // Hanya daftar pekerjaan sesi yang sedang aktif; di luar jendela jam hanya info jadwal.
  function daftarTeks(jid) {
    const c = cfg()
    const { maksJam } = c
    const now = Date.now()
    const sesiNow = sesiPada(now)
    const baris = (p, i) => {
      const terisi = terisiSlot(p.id, jid, now)
      const slotTeks = terisi >= p.slot ? `slot ${terisi}/${p.slot} PENUH` : `slot ${terisi}/${p.slot}`
      return `${i + 1}. *${p.nama}* (\`${p.id}\`) — ${api.rp(p.tarif)}/jam · ${slotTeks} · _${p.ket}_`
    }
    const jendelaPagi = jendelaTeks(c.jamMulai, c.jamSelesai)
    const jendelaSore = jendelaTeks(c.soreMulai, c.soreSelesai)
    const judul = `🛠️ *KERJA SERABUTAN*\n${api.THIN}\n`
    if (!sesiNow) {
      return `${judul}⏰ Lowongan sedang *tutup* (sekarang pukul ${jamTeks(now)}).\n\n☀️ Sesi pagi: ${jendelaPagi}\n🌙 Sesi sore: ${jendelaSore}\n${api.THIN}\nDaftar pekerjaan muncul di *.kerja* saat sesi dibuka (jam lokal bot).`
    }
    const pagi = sesiNow === 'pagi'
    const kepala = pagi
      ? `☀️ *SESI PAGI* (${jendelaPagi})`
      : `🌙 *SESI SORE* (${jendelaSore}, selesai maks pukul ${pad2(c.soreBatas)}.00)`
    const list = (pagi ? PEKERJAAN : PEKERJAAN_SORE).map(baris).join('\n')
    const istirahat = pagi ? 'setelah kerja pagi, sesi sore hari ini ditutup.' : 'setelah kerja sore, sesi pagi besok ditutup.'
    return `${judul}${kepala}\n${list}\n${api.THIN}\n▸ *.kerja <nomor|nama> <jam>* — mulai kerja (1-${maksJam} jam)\n▸ *.kerja* — status & daftar pekerjaan\n▸ *.kerja keluar* — berhenti kerja (upah hangus, tetap dihitung sudah kerja)\n💵 Upah = jam × tarif, masuk otomatis saat selesai. Kamu harus benar-benar menunggu.\n👥 Tiap pekerjaan punya slot terbatas di grup ini. Upah tinggi biasanya slotnya sedikit.\n😴 Istirahat 1 sesi: ${istirahat}\n🚫 Selama bekerja tidak bisa *.copet*, *.pancing*, *.rpg*, dan berjudi/bertaruh. Kalau meninggal, pekerjaan batal tanpa upah.`
  }

  async function cmdKerja(c) {
    const { NEED_DAFTAR, THIN, log, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const job = jobAktif(me.key)
    if (!job && api.judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak perlu mencari kerja.')
    // .kerja keluar [ya]: berhenti sebelum waktunya, tanpa upah. Riwayat sesi (kerja_sesi.json) sudah dicatat
    // saat mulai kerja dan sengaja tidak dihapus, jadi sesi berikutnya tetap ditutup.
    if (['keluar', 'berhenti', 'resign'].includes((toks[0] || '').toLowerCase())) {
      if (!job) return c.reply('ℹ️ Kamu sedang tidak bekerja.')
      if ((toks[1] || '').toLowerCase() !== 'ya') {
        return c.reply(`⚠️ *KELUAR KERJA?*\n${THIN}\nPekerjaan: *${job.nama}* (sisa ${fmtSisa(job.selesai - Date.now())})\n💸 Upah *${rp(job.upah)}* hangus.\n😴 Kamu tetap dihitung sudah kerja di sesi ${job.sesi}.\n${THIN}\nKetik *.kerja keluar ya* untuk keluar.`)
      }
      bersihkanTimer(me.key)
      delete load()[me.key]
      persist()
      log(`🛠️ .kerja ${me.key} keluar: ${job.nama} ${job.jam} jam, upah ${job.upah} hangus`)
      const aturan = job.sesi === 'sore' ? 'Sesi pagi setelahnya tetap ditutup.' : 'Sesi sore di hari yang sama tetap ditutup.'
      return c.reply(`🚪 Kamu keluar dari pekerjaan *${job.nama}*. Upah tidak dibayarkan.\n😴 ${aturan}`)
    }
    if (!toks.length) {
      return c.reply(job ? statusTeks(me.key, job) : daftarTeks(c.jid))
    }
    if (job) return c.reply(statusTeks(me.key, job) + `\n\n${THIN}\nSelesaikan dulu sebelum mengambil pekerjaan baru.`)
    const now = Date.now()
    const sesi = sesiPada(now)
    const cc = cfg()
    if (!sesi) {
      return c.reply(`⏰ Kerja serabutan hanya bisa dimulai pukul *${jendelaTeks(cc.jamMulai, cc.jamSelesai)}* (sesi pagi) atau *${jendelaTeks(cc.soreMulai, cc.soreSelesai)}* (sesi sore), jam lokal bot. Sekarang pukul ${jamTeks(now)}.`)
    }
    const lelah = lelahTeks(me.key, sesi, now)
    if (lelah) return c.reply(lelah)
    // Taruhan yang masih jalan butuh perintah lanjutan (.bj hit, .ttt <1-9>, .suit batu) yang diblokir selama bekerja,
    // jadi tolak dulu supaya taruhan tidak hangus. Balap dikecualikan karena selesai sendiri.
    const taruhan = api.wager.status(me.key)
    if (taruhan && taruhan.game !== 'balapkuda') {
      const nama = { blackjack: 'blackjack', tictactoe: 'tic-tac-toe', suit: 'suit', fc: 'lempar koin' }[taruhan.game] || taruhan.game
      return c.reply(`❌ Kamu masih punya taruhan *${nama}* yang belum selesai. Selesaikan atau batalkan dulu sebelum mulai kerja.`)
    }
    const daftar = sesi === 'pagi' ? PEKERJAAN : PEKERJAAN_SORE
    const lawan = sesi === 'pagi' ? PEKERJAAN_SORE : PEKERJAAN
    const p = cariPekerjaan(toks[0], daftar)
    if (!p) {
      const pl = /^\d+$/.test(String(toks[0])) ? null : cariPekerjaan(toks[0], lawan)
      if (pl) {
        const sesiLawan = sesi === 'pagi' ? 'sore' : 'pagi'
        const jl = sesi === 'pagi' ? jendelaTeks(cc.soreMulai, cc.soreSelesai) : jendelaTeks(cc.jamMulai, cc.jamSelesai)
        return c.reply(`❌ *${pl.nama}* hanya untuk sesi ${sesiLawan} (${jl}). Sekarang sesi *${sesi}*. Lihat daftar: *.kerja*`)
      }
      return c.reply(`❌ Pekerjaan tidak ditemukan untuk sesi *${sesi}*.\n\n${daftarTeks(c.jid)}`)
    }
    const { maksJam } = cc
    const jamTok = toks[1] || ''
    const jamDiminta = /^\d{1,2}$/.test(jamTok) ? Number(jamTok) : 0
    if (!jamDiminta || jamDiminta < 1 || jamDiminta > maksJam) return c.reply(`❌ Durasi kerja harus angka 1-${maksJam} jam. Contoh: *.kerja ${p.id} 8*`)
    let jam = jamDiminta
    let selesai = now + jam * 3600000
    let dipotong = false
    if (sesi === 'sore') {
      const batas = batasSore(now)
      if (selesai > batas) {
        jam = Math.floor((batas - now) / 3600000)
        dipotong = true
        if (jam < 1) return c.reply(`❌ Waktu di sesi sore tidak cukup untuk 1 jam kerja (pekerjaan harus selesai pukul ${pad2(cc.soreBatas)}.00).`)
        selesai = now + jam * 3600000
      }
    }
    bersihkanSelesai()
    const terisi = terisiSlot(p.id, c.jid, now)
    if (terisi >= p.slot) {
      return c.reply(`❌ Slot *${p.nama}* sudah penuh (${terisi}/${p.slot}) di grup ini.\nPilih pekerjaan lain atau tunggu ada yang selesai. Lihat daftar: *.kerja*`)
    }
    const upah = p.tarif * jam
    if (!Number.isSafeInteger(upah) || upah <= 0) return c.reply('❌ Upah tidak valid.')
    const d = load()
    d[me.key] = { id: p.id, nama: p.nama, tarif: p.tarif, jam, upah, mulai: now, selesai, jid: c.jid, sesi }
    persist()
    tandaiSesi(me.key, sesi, now)
    arm(me.key, d[me.key])
    log(`🛠️ .kerja ${me.key} ${sesi} ${p.id} ${jam} jam${dipotong ? ` (diminta ${jamDiminta})` : ''}, upah ${upah}`)
    const potongTeks = dipotong ? `\n⚠️ Waktu di sesi sore tidak cukup untuk ${jamDiminta} jam. Jam kerjamu dipotong menjadi *${jam} jam* karena pekerjaan harus selesai paling lambat pukul ${pad2(cc.soreBatas)}.00.` : ''
    const aturanTeks = sesi === 'sore' ? 'Setelah kerja sore, sesi pagi besoknya ditutup.' : 'Setelah kerja pagi, sesi sore hari ini ditutup.'
    return c.reply(`✅ *MULAI KERJA* (sesi ${sesi})\n${THIN}\nPekerjaan: *${p.nama}* (\`${p.id}\`)\n👥 Slot terisi: ${terisi + 1}/${p.slot}\n⏱️ Total jam kerja: *${jam} jam*${dipotong ? ` (diminta ${jamDiminta} jam)` : ''}\n💵 Tarif: ${rp(p.tarif)}/jam\n💰 Total gaji: *${rp(upah)}*\n🕐 Mulai: ${jamTeks(now)} · Selesai: ${jamTeks(selesai)}${potongTeks}\n${THIN}\nKamu harus menunggu sampai waktu selesai. Gaji masuk otomatis ke wallet saat selesai.\n🚫 Selama bekerja: tidak bisa *.copet*, *.pancing*, *.rpg*, dan berjudi/bertaruh.\n😴 ${aturanTeks}`)
  }

  function blokirCmd(cmd) { return BLOKIR.includes(cmd) }

  async function pesanBlokir(c) {
    const me = await api.playerSelf(c)
    if (!me.key) return ''
    return pesanUntuk(me.key)
  }

  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    const s = loadSesi()
    const adaJob = !!d[key]
    const adaSesi = !!s[key]
    if (!adaJob && !adaSesi) return null
    if (adaJob) { bersihkanTimer(key); delete d[key]; persist() }
    if (adaSesi) { delete s[key]; persistSesi() }
    return 'kerja.json'
  })
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d).length
    for (const key of Object.keys(d)) bersihkanTimer(key)
    data = {}
    sesiData = {}
    persist()
    persistSesi()
    return { label: 'kerja.json', count: n }
  })

  // Pulihkan pekerjaan yang tersimpan (setelah restart): yang sudah lewat waktunya langsung digaji.
  const d0 = load()
  for (const key of Object.keys(d0)) selesaikan(key)

  return {
    name: 'kerja',
    menuOrder: 32,
    menus: {
            ekonomi: `▸ *.kerja* — daftar pekerjaan serabutan sesi pagi & sore (slot terbatas per grup) & status kerja\n   *.kerja <nomor|nama> <jam 1-${cfg().maksJam}>* — mulai kerja (sesi pagi ${jendelaTeks(cfg().jamMulai, cfg().jamSelesai)} · sesi sore ${jendelaTeks(cfg().soreMulai, cfg().soreSelesai)}, selesai maks ${pad2(cfg().soreBatas)}.00), upah = jam × tarif masuk otomatis saat selesai\n   *.kerja keluar* — berhenti sebelum selesai (upah hangus, sesi berikutnya tetap ditutup)`,
    },
    cmds: ['.kerja'],
    run: cmdKerja,
    flush: () => { for (const key of [...timers.keys()]) bersihkanTimer(key) },
    expose: { sedangKerja: (key) => !!jobAktif(key), pesanUntuk, blokirCmd, pesanBlokir, batalMati },
  }
}
