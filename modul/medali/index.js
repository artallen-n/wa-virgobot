// modul/medali/index.js — medali/achievement pemain. Tampil di .profile (kalau aktif) dan diatur lewat .medali on/off.
// Data di medali.json: { "<pemain>": { pakai, urutan: [id...], milik: { <id>: { lv, waktu } }, hitung: { redeem, tobat, revive, daget }, admin: [jid...], grup: [jid...] } }.
// `urutan` = id keluarga medali yang dipajang paling depan di .profile (diatur .medali urutan); sisanya mengikuti urutan bawaan MEDALI.
// Medali dinamis dicek ulang lewat sync(key) dari data pemain; medali event dicatat modul lain lewat api.medali.catat(key, event).
// Daftar medali yang belum didapat bersifat rahasia: hanya owner yang melihatnya di .medali.
const ROMAN = ['I', 'II', 'III', 'IV', 'V']
const ADMIN_CHECK_MS = 5 * 60 * 1000
const REDEEM_MIN = 10
const REDEEM_MAX_HITUNG = 100
const TOBAT_MAX_HITUNG = 1000
const REVIVE_MAX_HITUNG = 1000 // hitungan ritual .revive berhasil (milik pembayar) untuk Necromancer
const DAGET_MAX_HITUNG = 1000000000000 // total uang (jumlah × kuota) daget yang dibuat pemain, untuk Bos Daget
const DAILY_STREAK_WINDOW_MS = 48 * 60 * 60 * 1000
const FINF_LANGKAH = ['mancing', 'tontonkdm', 'slot', 'kopi'] // urutan medali Financial Freedom...?

module.exports = (api) => {
const core = api.core
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const bankMax = () => 2000000000 // Old Money V tetap Rp2 miliar, tidak mengikuti bank_tabungan_maks

const MEDALI = [
  {
    id: 'pure_jabar', nama: 'Pure Jabar Bloodline', ikon: '🎰',
    tiers: [100, 250, 500, 1000, 2000],
    cara: (t) => `Main slot ${t.toLocaleString('id-ID')} kali`,
    caraSemua: 'Main slot 100 / 250 / 500 / 1.000 / 2.000 kali',
  },
  {
    id: 'king_of_galbay', nama: 'King of Galbay', ikon: '👑',
    cara: () => 'Gagal bayar pinjol dan diblacklist (hilang kalau lunas)',
  },
  {
    id: 'tukang_redeem', nama: 'Tukang Redeem', ikon: '🎟️',
    cara: () => `Redeem ${REDEEM_MIN} kali (hitungan sampai ${REDEEM_MAX_HITUNG} kali)`,
  },
  {
    id: 'lucky_fate', nama: 'The Lucky Fate Gambler', ikon: '🍀',
    tiers: [1, 2, 3, 4, 5],
    cara: (t) => `Jual organ dan selamat (${t} kali)`,
    caraSemua: 'Jual organ dan selamat 1–5 kali',
  },
  {
    id: 'necromancer', nama: 'Necromancer', ikon: '🔮',
    tiers: [1, 3, 5, 10, 20],
    cara: (t) => `Berhasil menghidupkan orang lain lewat .revive ${t} kali`,
    caraSemua: 'Berhasil menghidupkan orang lain lewat .revive 1 / 3 / 5 / 10 / 20 kali',
  },
  {
    id: 'the_zombie', nama: 'The Zombie', ikon: '🧟',
    cara: () => 'Pernah dibangkitkan lewat .revive (ritual berhasil dari orang lain)',
  },
  {
    id: 'elite_global', nama: 'Elite Global', ikon: '🌍',
    cara: () => 'Medali khusus owner bot',
  },
  {
    id: 'administrator', nama: 'Administrator', ikon: '🛡️',
    cara: () => 'Admin grup (hilang kalau diunadmin)',
  },
  {
    id: 'old_money', nama: 'Old Money', ikon: '🏦',
    tiers: [1000000, 10000000, 100000000, 500000000, bankMax()],
    cara: (t) => `Tabungan bank sampai ${api.rp(t)}`,
    caraSemua: `Tabungan bank sampai ${[1000000, 10000000, 100000000, 500000000, bankMax()].map((t) => api.rp(t)).join(' / ')}`,
  },
  {
    id: 'fx_warrior', nama: 'FX Warrior', ikon: '💱',
    cara: () => 'Buka posisi forex pertama kali',
  },
  {
    id: 'gambler', nama: 'Gambler', ikon: '🃏',
    cara: () => 'Main judi pertama kali',
  },
  {
    id: 'childfree', nama: 'ChildFree', ikon: '✂️',
    cara: () => 'Lakukan vasektomi',
  },
  {
    id: 'investor', nama: 'Investor', ikon: '📈',
    cara: () => 'Investasi koin pertama kali',
  },
  {
    id: 'touhou_fans', nama: 'Touhou Fans', ikon: '🧸',
    cara: () => 'Gacha fumo pertama kali',
  },
  {
    id: 'raja_pemancing', nama: 'Raja Pemancing', ikon: '🎣',
    tiers: [10, 50, 150, 400, 1000],
    cara: (t) => `Tangkap ${t.toLocaleString('id-ID')} ikan`,
    caraSemua: 'Tangkap 10 / 50 / 150 / 400 / 1.000 ikan',
  },
  {
    id: 'streak_warrior', nama: 'Streak Warrior', ikon: '🔥',
    tiers: [7, 14, 30, 45, 60],
    cara: (t) => `Daily streak ${t} hari tanpa putus`,
    caraSemua: 'Daily streak 7 / 14 / 30 / 45 / 60 hari tanpa putus',
  },
  {
    id: 'pendaki_level', nama: 'Pendaki Level', ikon: '🏅',
    tiers: [5, 10, 25, 50, 100],
    cara: (t) => `Capai level ${t}`,
    caraSemua: 'Capai level 5 / 10 / 25 / 50 / 100',
  },
  {
    id: 'tukang_tobat', nama: 'Tukang Tobat', ikon: '🙏',
    tiers: [1, 3, 5, 10],
    cara: (t) => `Lakukan .tobat ${t} kali`,
    caraSemua: 'Lakukan .tobat 1 / 3 / 5 / 10 kali',
  },
  {
    id: 'sultan', nama: 'Sultan', ikon: '🤑',
    tiers: [1000000, 10000000, 100000000, 500000000, 1000000000],
    cara: (t) => `Wallet mencapai ${api.rp(t)}`,
    caraSemua: `Wallet mencapai ${[1000000, 10000000, 100000000, 500000000, 1000000000].map((t) => api.rp(t)).join(' / ')}`,
  },
  {
    id: 'dermawan', nama: 'Dermawan', ikon: '💝',
    cara: () => 'Transfer wallet pertama kali',
  },
  {
    id: 'bos_daget', nama: 'Bos Daget', ikon: '🧧',
    tiers: [100000, 1000000, 10000000, 100000000, 1000000000],
    cara: (t) => `Total uang daget yang kamu buat mencapai ${api.rp(t)}`,
    caraSemua: `Total uang daget yang dibuat mencapai ${[100000, 1000000, 10000000, 100000000, 1000000000].map((t) => api.rp(t)).join(' / ')}`,
  },
  {
    id: 'traveler', nama: 'Traveler', ikon: '✈️',
    cara: () => 'Pakai bot ini di grup lain (minimal 2 grup)',
  },
  {
    id: 'luck_catcher', nama: 'Luck Catcher', ikon: '🍃',
    cara: () => 'Bet Cahaya Musim Semi di .balap',
  },
  {
    id: 'saksi_keajaiban', nama: 'Saksi Keajaiban', ikon: '✨',
    cara: () => 'Cahaya Musim Semi menang di .balap (peluang 1%)',
  },
  {
    id: 'financial_freedom', nama: 'Financial Freedom...?', ikon: '💸',
    cara: () => 'Punya utang bank & pinjol, sudah .vasektomi, lalu .mancing (pakai umpan) → .tontonkdm → .slot all → .minum kopi secara berurutan',
    keterangan: 'Kamu merasakan nikmat kehidupan yang seorang CEO pun barangkali tidak pernah merasakannya. Mungkin lebih baik seperti ini selamanya, meski kamu tahu ini akan selalu berakhir buruk.',
  },
]
const MEDAL_BY_ID = Object.fromEntries(MEDALI.map((m) => [m.id, m]))

const store = api.makeJsonStore('./medali.json', 'medali.json')
let data = null
let saves = 0

const emptyEntry = () => ({ pakai: true, urutan: [], milik: {}, hitung: { redeem: 0, tobat: 0, revive: 0, daget: 0, finf: 0 }, admin: [], grup: [], tertunda: [], diumumkan: {} })
const uniqStr = (v) => [...new Set((Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && x))]
const normEntry = (raw) => {
  const e = emptyEntry()
  if (!isObj(raw)) return e
  e.pakai = raw.pakai !== false
  if (isObj(raw.milik)) {
    for (const [id, m] of Object.entries(raw.milik)) {
      const def = MEDAL_BY_ID[id]
      if (!def || !isObj(m)) continue
      const lv = def.tiers ? Math.max(1, Math.min(def.tiers.length, Math.floor(Number(m.lv) || 1))) : 1
      e.milik[id] = { lv, waktu: Math.max(0, Math.floor(Number(m.waktu) || 0)) }
    }
  }
  e.hitung.redeem = Math.max(0, Math.min(REDEEM_MAX_HITUNG, Math.floor(Number(raw.hitung?.redeem) || 0)))
  e.hitung.tobat = Math.max(0, Math.min(TOBAT_MAX_HITUNG, Math.floor(Number(raw.hitung?.tobat) || 0)))
  e.hitung.revive = Math.max(0, Math.min(REVIVE_MAX_HITUNG, Math.floor(Number(raw.hitung?.revive) || 0)))
  e.hitung.daget = Math.max(0, Math.min(DAGET_MAX_HITUNG, Math.floor(Number(raw.hitung?.daget) || 0)))
  e.hitung.finf = Math.max(0, Math.min(FINF_LANGKAH.length - 1, Math.floor(Number(raw.hitung?.finf) || 0)))
  e.admin = uniqStr(raw.admin)
  e.grup = uniqStr(raw.grup)
  e.urutan = uniqStr(raw.urutan).filter((id) => MEDAL_BY_ID[id]) // id yang tidak dikenal dibuang
  e.tertunda = (Array.isArray(raw.tertunda) ? raw.tertunda : []).filter((t) => isObj(t) && MEDAL_BY_ID[t.id])
  // diumumkan = tingkat tertinggi tiap medali yang notifikasinya sudah dikirim.
  // Data lama: medali yang sudah dimiliki (dan tidak menunggu dikirim) dianggap sudah diumumkan.
  if (isObj(raw.diumumkan)) {
    for (const [id, lv] of Object.entries(raw.diumumkan)) if (MEDAL_BY_ID[id]) e.diumumkan[id] = Math.max(0, Math.floor(Number(lv) || 0))
  }
  for (const [id, m] of Object.entries(e.milik)) {
    if (!e.tertunda.some((t) => t.id === id)) e.diumumkan[id] = Math.max(e.diumumkan[id] || 0, m.lv)
  }
  return e
}
const load = () => {
  if (data) return data
  const raw = store.read()
  data = {}
  for (const [key, v] of Object.entries(isObj(raw) ? raw : {})) if (isObj(v)) data[key] = normEntry(v)
  api.log(`🎖️ medali.json dimuat: ${Object.keys(data).length} pemain`)
  return data
}
const persist = () => { saves++; store.save(data) }

const tierDari = (tiers, nilai) => {
  let lv = 0
  for (let i = 0; i < tiers.length; i++) if (nilai >= tiers[i]) lv = i + 1
  return lv
}
const namaLengkap = (def, lv) => (def.tiers ? `${def.nama} ${ROMAN[Math.max(1, lv) - 1] || lv}` : def.nama)
const caraMilik = (def, lv) => (def.tiers ? def.cara(def.tiers[Math.max(1, lv) - 1]) : def.cara())
const tanggal = (ms) => {
  if (!ms) return ''
  const d = new Date(ms)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

// Notifikasi medali baru/naik dikirim sebagai balasan di chat (grup) tempat medali didapat, setelah data tersimpan.
const notifQueue = new Map()
function antreNotif(key, def, lv, naik, ctx) {
  if (!def) return
  const jid = ctx && typeof ctx.jid === 'string' ? ctx.jid : ''
  if (!jid) return // tanpa konteks chat (mis. sync dari .profile) tidak dikirim
  const list = notifQueue.get(key) || []
  list.push({ id: def.id, lv, naik: naik === true, jid, msg: ctx.msg || null })
  notifQueue.set(key, list)
}
function flushNotif(key) {
  const list = notifQueue.get(key)
  if (!list || !list.length) return
  notifQueue.delete(key)
  const sock = api.getSock?.()
  if (!sock) return
  for (const n of list) {
    const def = MEDAL_BY_ID[n.id]
    if (!def) continue
    const judul = n.naik ? '🎖️ *MEDALI NAIK!*' : '🎖️ *MEDALI BARU!*'
    const teks = `${judul}\n${api.THIN}\n${def.ikon} *${namaLengkap(def, n.lv)}*\n${def.keterangan || caraMilik(def, n.lv)}\n\nLihat semua medali: *.medali*`
    const opts = n.msg ? { quoted: n.msg } : undefined
    sock.sendMessage(n.jid, { text: teks }, opts).catch((e) => api.log(`⚠️ medali notif ${key} gagal: ${String(e.message).split('\n')[0]}`))
  }
}

// Satu pintu perubahan entri: semua mutasi lewat tandai() supaya data disimpan hanya kalau ada perubahan.
function bukaAksi(key, sekarang = Date.now(), ctx = null) {
  const d = load()
  let e = d[key]
  if (!e) e = emptyEntry()
  let berubah = false
  const tandai = () => {
    berubah = true
    if (!d[key]) d[key] = e
  }
  // Tanpa konteks chat (mis. sync dari .profile) notifikasinya disimpan, dikirim saat pemain terlihat lagi.
  // Tiap medali/tingkat cuma diumumkan sekali, walau sempat hilang lalu didapat lagi (mis. wallet <-> bank).
  const kabari = (def, lv, naik) => {
    if (lv <= (e.diumumkan[def.id] || 0)) return
    if (ctx?.jid) {
      e.diumumkan[def.id] = lv
      tandai()
      return antreNotif(key, def, lv, naik, ctx)
    }
    e.tertunda = [...(e.tertunda || []).filter((t) => t.id !== def.id), { id: def.id, lv, naik }]
    tandai()
  }
  const pasang = (id, lv = 1) => {
    const def = MEDAL_BY_ID[id]
    if (!def) return
    if (def.tiers && !(Math.floor(Number(lv)) >= 1)) return // tier 0 = belum layak, jangan dipasang sebagai tingkat I
    const target = def.tiers ? Math.max(1, Math.min(def.tiers.length, Math.floor(Number(lv) || 1))) : 1
    const cur = e.milik[id]
    if (cur) {
      if (!def.tiers || cur.lv >= target) return
      cur.lv = target
      cur.waktu = sekarang
      tandai()
      api.log(`🎖️ Medali naik ${key}: ${namaLengkap(def, target)}`)
      kabari(def, target, true)
      return
    }
    e.milik[id] = { lv: target, waktu: sekarang }
    tandai()
    api.log(`🎖️ Medali baru ${key}: ${namaLengkap(def, target)}`)
    kabari(def, target, false)
  }
  const cabut = (id) => {
    if (!e.milik[id]) return
    delete e.milik[id]
    tandai()
    api.log(`🎖️ Medali dicabut ${key}: ${MEDAL_BY_ID[id]?.nama || id}`)
  }
  const pasangPersis = (id, lv) => {
    if (!lv || lv < 1) return cabut(id)
    const def = MEDAL_BY_ID[id]
    if (!def) return
    const target = Math.max(1, Math.min(def.tiers ? def.tiers.length : 1, lv))
    const cur = e.milik[id]
    if (!cur) return pasang(id, target)
    if (cur.lv === target) return
    const naik = target > cur.lv
    cur.lv = target
    cur.waktu = sekarang
    tandai()
    api.log(`🎖️ Medali berubah ${key}: ${namaLengkap(def, target)}`)
    if (naik) kabari(def, target, true)
  }
  const simpan = () => {
    if (berubah) persist()
    return berubah
  }
  return { e, tandai, pasang, cabut, pasangPersis, simpan }
}

// Cek medali dinamis dari data pemain. Semua medali berbasis data memakai pasangPersis:
// tingkat dihitung ulang dari data terkini, jadi bisa naik, turun, atau hilang bila syaratnya tidak lagi terpenuhi.
// Medali event (pernah melakukan sesuatu) hanya bertambah dan tetap dimiliki.
function sync(key, ctx = null) {
  const rec = api.userData[key]
  if (!rec) return null
  const now = Date.now()
  const a = bukaAksi(key, now, ctx)
  const e = a.e
  const level = Math.max(0, Math.floor(Number(rec.level) || 0))
  a.pasangPersis('pendaki_level', tierDari(MEDAL_BY_ID.pendaki_level.tiers, level))
  const wallet = Math.max(0, Math.floor(Number(rec.wallet) || 0))
  a.pasangPersis('sultan', tierDari(MEDAL_BY_ID.sultan.tiers, wallet))
  const hitungTobat = Math.max(0, Math.floor(Number(e.hitung.tobat) || 0))
  a.pasangPersis('tukang_tobat', tierDari(MEDAL_BY_ID.tukang_tobat.tiers, hitungTobat))
  const hitungRevive = Math.max(0, Math.floor(Number(e.hitung.revive) || 0))
  a.pasangPersis('necromancer', tierDari(MEDAL_BY_ID.necromancer.tiers, hitungRevive))
  const hitungDaget = Math.max(0, Math.floor(Number(e.hitung.daget) || 0))
  a.pasangPersis('bos_daget', tierDari(MEDAL_BY_ID.bos_daget.tiers, hitungDaget))
  const hitungRedeem = Math.max(0, Math.floor(Number(e.hitung.redeem) || 0))
  a.pasangPersis('tukang_redeem', hitungRedeem >= REDEEM_MIN ? 1 : 0)
  const j = api.judolGet(key) || null
  const spin = Math.max(0, Math.floor(Number(j?.totalSpin) || 0))
  a.pasangPersis('pure_jabar', tierDari(MEDAL_BY_ID.pure_jabar.tiers, spin))
  const organ = Math.max(0, Math.floor(Number(j?.organSelamat) || 0))
  a.pasangPersis('lucky_fate', tierDari(MEDAL_BY_ID.lucky_fate.tiers, organ))
  const revive = Math.max(0, Math.floor(Number(j?.revive) || 0))
  a.pasangPersis('the_zombie', revive > 0 ? 1 : 0)
  a.pasangPersis('gambler', spin > 0 || j?.bansos === true ? 1 : 0)
  a.pasangPersis('childfree', j?.sudahvasektomi === true ? 1 : 0)
  a.pasangPersis('king_of_galbay', j?.pinjol?.blacklist === true ? 1 : 0)
  const tabungan = Math.max(0, Math.floor(Number(j?.bank?.tabungan) || 0))
  a.pasangPersis('old_money', tierDari(MEDAL_BY_ID.old_money.tiers, tabungan))
  const aktif = !!j && j.daily > 0 && now - j.daily < DAILY_STREAK_WINDOW_MS
  const streak = aktif ? Math.max(0, Math.floor(Number(j.dailyStreak) || 0)) : 0
  a.pasangPersis('streak_warrior', tierDari(MEDAL_BY_ID.streak_warrior.tiers, streak))
  a.pasangPersis('elite_global', Array.isArray(rec.ids) && core.playerIsOwner(rec) ? 1 : 0)
  a.pasangPersis('administrator', e.admin.length > 0 ? 1 : 0)
  a.pasangPersis('traveler', e.grup.length >= 2 ? 1 : 0)
  const tangkapan = Math.max(0, Math.floor(Number(api.pancing?.jumlahTangkapan?.(key)) || 0))
  a.pasangPersis('raja_pemancing', tierDari(MEDAL_BY_ID.raja_pemancing.tiers, tangkapan))
  if (ctx?.jid && e.tertunda?.length) {
    for (const t of e.tertunda) {
      const lv = e.milik[t.id]?.lv || 0
      if (lv <= (e.diumumkan[t.id] || 0)) continue
      e.diumumkan[t.id] = lv
      antreNotif(key, MEDAL_BY_ID[t.id], lv, t.naik, ctx)
    }
    e.tertunda = []
    a.tandai()
  }
  a.simpan()
  flushNotif(key)
  return e
}

// Catat medali event dari modul lain: redeem, tobat, revive, daget, transfer, fx, inves, gacha, balap_haru, balap_haru_menang, finansial.
// ctx (konteks perintah, opsional) dipakai untuk membalas notifikasi medali di chat tempat kejadian.
function catat(key, event, nilai = 1, ctx = null) {
  if (!api.userData[key]) return false
  sync(key, ctx)
  const a = bukaAksi(key, undefined, ctx)
  const e = a.e
  switch (event) {
    case 'redeem': {
      const add = Math.max(1, Math.floor(Number(nilai) || 1))
      const next = Math.min(REDEEM_MAX_HITUNG, (e.hitung.redeem || 0) + add)
      if (next !== e.hitung.redeem) { e.hitung.redeem = next; a.tandai() }
      a.pasangPersis('tukang_redeem', e.hitung.redeem >= REDEEM_MIN ? 1 : 0)
      break
    }
    case 'tobat': {
      const add = Math.max(1, Math.floor(Number(nilai) || 1))
      const next = Math.min(TOBAT_MAX_HITUNG, (e.hitung.tobat || 0) + add)
      if (next !== e.hitung.tobat) { e.hitung.tobat = next; a.tandai() }
      a.pasangPersis('tukang_tobat', tierDari(MEDAL_BY_ID.tukang_tobat.tiers, e.hitung.tobat))
      break
    }
    case 'revive': {
      const add = Math.max(1, Math.floor(Number(nilai) || 1))
      const next = Math.min(REVIVE_MAX_HITUNG, (e.hitung.revive || 0) + add)
      if (next !== e.hitung.revive) { e.hitung.revive = next; a.tandai() }
      a.pasangPersis('necromancer', tierDari(MEDAL_BY_ID.necromancer.tiers, e.hitung.revive))
      break
    }
    case 'daget': {
      const add = Math.max(0, Math.floor(Number(nilai) || 0)) // nilai = total uang daget (jumlah × kuota)
      const next = Math.min(DAGET_MAX_HITUNG, (e.hitung.daget || 0) + add)
      if (next !== e.hitung.daget) { e.hitung.daget = next; a.tandai() }
      a.pasangPersis('bos_daget', tierDari(MEDAL_BY_ID.bos_daget.tiers, e.hitung.daget))
      break
    }
    case 'transfer': a.pasang('dermawan'); break
    case 'fx': a.pasang('fx_warrior'); break
    case 'inves': a.pasang('investor'); break
    case 'gacha': a.pasang('touhou_fans'); break
    case 'balap_haru': if (!e.milik.saksi_keajaiban) a.pasang('luck_catcher'); break
    case 'balap_haru_menang': a.cabut('luck_catcher'); a.pasang('saksi_keajaiban'); break
    case 'finansial': {
      // Financial Freedom...?: wajib utang bank & pinjol aktif + sudah .vasektomi, lalu 4 langkah berurutan (FINF_LANGKAH).
      if (e.milik.financial_freedom) break
      const j = api.judolGet(key) || null
      const pjPinjol = j?.pinjol || null
      const pjBank = j?.bank?.pinjaman || null
      // bankLoanState menerima objek pinjaman (j.bank.pinjaman), bukan seluruh j.bank.
      const utangPinjol = pjPinjol ? (core.pinjolOf && core.pinjolState ? core.pinjolState(core.pinjolOf(j)).aktif === true : pjPinjol.aktif === true) : false
      const utangBank = pjBank ? (core.bankLoanState ? core.bankLoanState(pjBank).aktif === true : pjBank.aktif === true) : false
      const sudahVasektomi = j?.sudahvasektomi === true
      const cur = Math.max(0, Math.min(FINF_LANGKAH.length - 1, Math.floor(Number(e.hitung.finf) || 0)))
      if (!utangPinjol || !utangBank || !sudahVasektomi) {
        if (cur !== 0) { e.hitung.finf = 0; a.tandai() }
        break
      }
      if (String(nilai || '') !== FINF_LANGKAH[cur]) break
      if (cur + 1 >= FINF_LANGKAH.length) {
        e.hitung.finf = 0
        a.tandai()
        a.pasangPersis('financial_freedom', 1)
      } else {
        e.hitung.finf = cur + 1
        a.tandai()
      }
      break
    }
    default: break
  }
  const berubah = a.simpan()
  flushNotif(key)
  return berubah
}

// Satu baris untuk .profile; '' kalau medali nonaktif atau belum punya medali.
// Dipakai .tokoskin: cek dari data terkini apakah pemain punya medali (tidak terpengaruh .medali off).
function punya(key, id, ctx = null) {
  sync(key, ctx)
  return !!load()[key]?.milik[id]
}

// Medali yang dimiliki, yang dipilih pemain (e.urutan) di depan sesuai urutan pilihannya, sisanya urutan bawaan MEDALI.
// id di e.urutan yang sedang tidak dimiliki dilewati (tetap tersimpan, muncul lagi kalau medalinya didapat kembali).
function urutkanMilik(e) {
  const milik = MEDALI.filter((m) => e.milik[m.id])
  const pin = Array.isArray(e.urutan) ? e.urutan : []
  const depan = pin.map((id) => milik.find((m) => m.id === id)).filter(Boolean)
  return [...depan, ...milik.filter((m) => !pin.includes(m.id))]
}

function profileLine(key) {
  const e = sync(key)
  if (!e || e.pakai === false) return ''
  const milik = urutkanMilik(e)
  if (!milik.length) return ''
  return `🎖️ Medali: ${milik.map((m) => namaLengkap(m, e.milik[m.id].lv)).join(', ')}`
}

// ----- .medali urutan: cocokkan nama ketikan pemain dengan medali yang dimilikinya -----
const normNama = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const rapat = (s) => s.replace(/ /g, '')
const TOKEN_TINGKAT = /^(i|ii|iii|iv|v|[1-5])$/
const bentukNama = (def) => {
  const n = normNama(def.nama)
  return [...new Set([n, normNama(def.id), n.startsWith('the ') ? n.slice(4) : n])].map(rapat).filter(Boolean)
}
// Hasil: { def } bila cocok satu medali, { kosong: true } bila tidak ada, { ganda: [nama...] } bila lebih dari satu.
// Tahap: sama persis -> awalan -> mengandung (min. 3 huruf). Tingkat di belakang nama ("necromancer III") diabaikan.
function cariMedali(teks, pool, { longgar = true } = {}) {
  const q1 = normNama(teks)
  if (!q1) return { kosong: true }
  const kata = q1.split(' ')
  const qs = [rapat(q1)]
  if (kata.length > 1 && TOKEN_TINGKAT.test(kata[kata.length - 1])) qs.push(rapat(kata.slice(0, -1).join(' ')))
  const tahap = [(f, q) => f === q]
  if (longgar) tahap.push((f, q) => f.startsWith(q), (f, q) => q.length >= 3 && f.includes(q))
  for (const cocok of tahap) {
    const hit = pool.filter((m) => bentukNama(m).some((f) => qs.some((q) => cocok(f, q))))
    if (hit.length === 1) return { def: hit[0] }
    if (hit.length > 1) return { ganda: hit.map((m) => m.nama) }
  }
  return { kosong: true }
}

// Potong daftar menurut koma/titik koma/garis tegak/baris baru. Tanpa pemisah ("necromancer fx warrior"),
// kata disusun otomatis dari nama medali terpanjang yang cocok persis.
function uraiUrutan(teks, pool) {
  const potong = String(teks || '').split(/[,;|\n]+/).map((x) => x.trim()).filter(Boolean)
  const hasil = []
  const tambah = (def) => { if (!hasil.some((m) => m.id === def.id)) hasil.push(def) }
  for (const bagian of potong) {
    const r = cariMedali(bagian, pool)
    if (r.def) { tambah(r.def); continue }
    if (r.ganda) return { galat: `❓ "${bagian}" cocok dengan lebih dari satu medalimu (${r.ganda.join(', ')}). Tulis namanya lebih lengkap.` }
    const kata = bagian.split(/\s+/)
    if (kata.length > 1) {
      let i = 0
      const sementara = []
      while (i < kata.length) {
        let ketemu = null
        for (let j = kata.length; j > i && !ketemu; j--) {
          const rr = cariMedali(kata.slice(i, j).join(' '), pool, { longgar: false })
          if (rr.def) { ketemu = rr.def; i = j }
        }
        if (!ketemu) return { galat: `❓ "${kata.slice(i).join(' ')}" tidak ada di medali yang kamu miliki. Kalau menulis lebih dari satu medali, pisahkan dengan koma.` }
        sementara.push(ketemu)
      }
      sementara.forEach(tambah)
      continue
    }
    return { galat: `❓ "${bagian}" tidak ada di medali yang kamu miliki. Cek daftar medalimu di *.medali*.` }
  }
  return { hasil }
}

// .deluser / .resetall
if (api.onUserDelete) api.onUserDelete((key) => {
  const d = load()
  if (!d[key]) return null
  delete d[key]
  persist()
  return 'medali.json'
})
if (api.onUserReset) api.onUserReset(() => {
  const d = load()
  const n = Object.keys(d).length
  if (!n) return { label: 'medali.json', count: 0 }
  data = {}
  persist()
  return { label: 'medali.json', count: n }
})

// ----- Deteksi otomatis: Traveler (grup berbeda) & Administrator (admin grup) -----
const missCache = new Map()
const adminCache = new Map()

async function identify(c) {
  if (!c.msg?.key?.fromMe) {
    const k = api.userFind(api.senderNums(c.msg))
    if (k) return k
  }
  if (!String(c.cmd || '').startsWith('.')) return null
  const now = Date.now()
  const miss = missCache.get(c.from)
  if (miss && now - miss < 5 * 60 * 1000) return null
  const me = await api.playerSelf(c)
  if (!me.key) {
    missCache.set(c.from, now)
    if (missCache.size > 2000) missCache.clear()
  }
  return me.key
}

const konteks = new WeakMap() // pesan -> pemain, dipakai selesai()
async function cekAdmin(c, key) {
  if (!c.isGroup) return
  const meta = await core.getMeta(c.sock, c.jid)
  const p = core.findParticipant(meta, api.senderNums(c.msg))
  const adm = core.isAdminP(p)
  const d = load()
  if (!d[key] && !adm) return
  const a = bukaAksi(key)
  const i = a.e.admin.indexOf(c.jid)
  if (adm && i < 0) { a.e.admin.push(c.jid); a.tandai() }
  else if (!adm && i >= 0) { a.e.admin.splice(i, 1); a.tandai() }
  if (a.simpan()) sync(key, c)
}

async function onAny(c) {
  if (c.msg?.key?.fromMe) return
  const key = await identify(c)
  if (!key || !api.userData[key]) return
  konteks.set(c.msg, { key, ctx: { jid: c.jid, msg: c.msg } })
  sync(key, c)
  if (!c.isGroup) return
  // Catat grup aktif untuk Traveler (grup berbeda).
  const d = load()
  if (!d[key] || !d[key].grup.includes(c.jid)) {
    const a = bukaAksi(key)
    if (!a.e.grup.includes(c.jid)) { a.e.grup.push(c.jid); a.tandai() }
    if (a.simpan()) sync(key, c)
  }
  // Cek admin grup (dibatasi tiap 5 menit per pemain+grup; perintah ditunggu supaya .medali akurat).
  const now = Date.now()
  const ck = `${key}|${c.jid}`
  const last = adminCache.get(ck) || 0
  if (now - last >= ADMIN_CHECK_MS || c.cmd === '.medali') {
    adminCache.set(ck, now)
    if (adminCache.size > 5000) for (const [k, t] of adminCache) if (now - t >= ADMIN_CHECK_MS) adminCache.delete(k)
    const p = cekAdmin(c, key).catch((e) => {
      adminCache.delete(ck)
      api.log(`⚠️ medali cek admin: ${String(e.message).split('\n')[0]}`)
    })
    if (String(c.cmd || '').startsWith('.') || c.cmd === '.medali') await p
  }
}

// Dipanggil virgobot.js setelah pesan selesai diproses, supaya medali dari perintah itu langsung dikabari.
function selesai(msg) {
  const k = konteks.get(msg)
  if (k) sync(k.key, k.ctx)
}

// .medali urutan [nama, nama, ... | reset]: pilih medali yang tampil paling depan di .profile.
async function cmdUrutan(c, me, key) {
  const { THIN } = core
  const sisa = String(c.arg || '').trim().replace(/^\S+\s*/, '')
  const e0 = sync(key) || emptyEntry()
  const milik = MEDALI.filter((m) => e0.milik[m.id])
  const caraPakai = `Cara pakai: *.medali urutan Necromancer, FX Warrior, The Zombie*\nHapus pilihan: *.medali urutan reset*`
  if (!sisa) {
    const depan = urutkanMilik(e0).filter((m) => (e0.urutan || []).includes(m.id))
    const lines = ['📌 *URUTAN MEDALI DI PROFIL*', THIN]
    if (depan.length) {
      depan.forEach((m, i) => lines.push(`${i + 1}. ${m.ikon} ${namaLengkap(m, e0.milik[m.id].lv)}`))
      lines.push('_Medali lainnya mengikuti urutan biasa._')
    } else {
      lines.push('Belum ada pilihan, urutan medali mengikuti bawaan.')
    }
    if (milik.length) lines.push('', `Medalimu: ${milik.map((m) => m.nama).join(', ')}`)
    lines.push(THIN, caraPakai)
    return c.reply(lines.join('\n'))
  }
  if (['reset', 'hapus', 'default', 'bawaan', 'kosong'].includes(normNama(sisa))) {
    const a = bukaAksi(key)
    if (!a.e.urutan.length) return c.reply('ℹ️ Urutan medali memang sudah bawaan.')
    a.e.urutan = []
    a.tandai()
    a.simpan()
    return c.reply('✅ Urutan medali dikembalikan ke bawaan.')
  }
  if (!milik.length) return c.reply('🎖️ Kamu belum punya medali untuk diurutkan. Lihat caranya di *.medali*.')
  const u = uraiUrutan(sisa, milik)
  if (u.galat) return c.reply(`${u.galat}\n\n${caraPakai}`)
  const a = bukaAksi(key)
  a.e.urutan = u.hasil.map((m) => m.id)
  a.tandai()
  a.simpan()
  const lines = ['✅ *Urutan medali di profil diatur*', THIN]
  u.hasil.forEach((m, i) => lines.push(`${i + 1}. ${m.ikon} ${namaLengkap(m, e0.milik[m.id].lv)}`))
  if (milik.length > u.hasil.length) lines.push('_Medali lainnya mengikuti urutan biasa._')
  if (a.e.pakai === false) lines.push('', 'ℹ️ Medali sedang nonaktif di profil. Aktifkan dengan *.medali on*.')
  lines.push(THIN, 'Lihat hasilnya di *.profile*')
  return c.reply(lines.join('\n'))
}

async function cmdMedali(c) {
  const { NEED_DAFTAR, THIN } = core
  const me = await core.playerSelf(c)
  if (!me.key) return c.reply(NEED_DAFTAR)
  const key = me.key
  const toks = String(c.arg || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const sub = toks[0] || ''
  if (['on', 'aktif', 'nyala'].includes(sub)) {
    const a = bukaAksi(key)
    if (a.e.pakai === true) return c.reply('ℹ️ Medali sudah aktif di profil.')
    a.e.pakai = true
    a.tandai()
    a.simpan()
    return c.reply('✅ Medali diaktifkan dan akan tampil di *.profile*.')
  }
  if (['off', 'nonaktif', 'mati'].includes(sub)) {
    const a = bukaAksi(key)
    if (a.e.pakai === false) return c.reply('ℹ️ Medali sudah nonaktif di profil.')
    a.e.pakai = false
    a.tandai()
    a.simpan()
    return c.reply('✅ Medali dinonaktifkan dan tidak tampil di *.profile*.')
  }
  if (['urutan', 'susun', 'pin', 'atur'].includes(sub)) return cmdUrutan(c, me, key)
  if (sub && !['daftar', 'list', 'lihat'].includes(sub)) {
    return c.reply('🎖️ Gunakan: *.medali* untuk melihat medali, *.medali on* / *.medali off* untuk mengatur tampil di profil, atau *.medali urutan <nama, nama>* untuk memilih medali yang tampil paling depan.')
  }
  if (c.isGroup) {
    try { await cekAdmin(c, key) } catch (e) { api.log(`⚠️ medali cek admin: ${String(e.message).split('\n')[0]}`) }
  }
  const e = sync(key) || emptyEntry()
  const isOwner = !!(c.isOwner || (Array.isArray(me.rec.ids) && core.playerIsOwner(me.rec)))
  const milik = urutkanMilik(e)
  const lines = ['🎖️ *MEDALI*', THIN, `👤 ${me.rec.nama || 'Pemain'}`, `Tampil di profil: ${e.pakai ? 'Aktif' : 'Nonaktif'}`, THIN]
  if (milik.length) {
    lines.push(isOwner ? `🏆 *Medali dimiliki (${milik.length}/${MEDALI.length})*` : `🏆 *Medali dimiliki (${milik.length})*`)
    for (const m of milik) {
      const info = e.milik[m.id]
      const tgl = tanggal(info.waktu)
      lines.push(`• ${m.ikon} *${namaLengkap(m, info.lv)}* — ${caraMilik(m, info.lv)}${tgl ? ` _(${tgl})_` : ''}`)
    }
  } else {
    lines.push('🎖️ Belum ada medali.')
  }
  if (isOwner) {
    const belum = MEDALI.filter((m) => !e.milik[m.id])
    lines.push('', `🔒 *Belum didapat (${belum.length})* — khusus owner`)
    if (belum.length) for (const m of belum) lines.push(`• ${m.ikon} *${m.nama}* — ${m.caraSemua || m.cara()}`)
    else lines.push('_Semua medali sudah didapat._')
  }
  lines.push('', THIN, 'Atur tampil di profil: *.medali on* / *.medali off*', 'Pilih yang paling depan: *.medali urutan <nama, nama>*')
  return c.reply(lines.join('\n'))
}

return {
  name: 'medali',
  menuOrder: 5,
  menus: {
    akun: '▸ *.medali* — lihat medali · *.medali on/off* — tampil/tidak di profil\n▸ *.medali urutan <nama, nama>* — pilih medali yang tampil paling depan di profil (*reset* untuk bawaan)',
  },
  cmds: ['.medali'],
  run: (c) => cmdMedali(c),
  onAny,
  expose: { profileLine, catat, sync, punya, selesai },
  _sim: { MEDALI, MEDAL_BY_ID, ROMAN, sync, catat, profileLine, load, get: () => data, cekAdmin, urutkanMilik, cariMedali, uraiUrutan },
}
}
