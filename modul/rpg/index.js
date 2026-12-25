// modul/rpg/index.js — Fumo RPG (Batch 1-3: fondasi, ekonomi, petualangan/PvE, PvP).
// Semua perintah di bawah .rpg: .rpg, .rpg bantuan, .rpg stat/fumo, .rpg tim, .rpg petualangan, .rpg adu/terima/tolak,
// .rpg tukar, .rpg jual, .rpg store, .rpg item, .rpg pasang, .rpg lepas, .rpg upgradeitem, .rpg upgrade, .rpg bintang.
// Data di rpg.json (kunci = kunci pemain di user.json):
// { "<pemain>": { rpgLevel, rpgXp, koin, fumo: { "<nama>": { level, xp, bintang, stamina, staminaAt, hp, hpAt, pakai: { slot: id|null }, pakaiSalinan: { slot: 1.. } } },
//   item: { "<id>": { jumlah, level, levels: [level tiap salinan] } untuk alat; { jumlah } untuk item lain },
//   tim: [nama x maks], timItem: [id], adu: { terakhir, tanggal, menang }, materialHarian: { tanggal, jumlah } } }
// Koleksi fumo tetap di fumo.json (modul gacha); modul ini memakai api.gacha.koleksi/pakaiDupe.
// Batas yang bisa disetel (harga coin, maks level, maks tim, stamina, PvP) ada di pengaturan.ini [rpg].
const { FUMO, seranganFumo, SKILL_KOMBO, skillAktif, biayaUpgrade, biayaMaterialLevel, BINTANG_MAKS, biayaBintang, statDasar, staminaMaksFumo, xpButuh, xpRpgButuh, xpPetualangan, hadiahLevelRpg, totalHadiahLevelRpg, XP_PVP } = require('./data-fumo')
const { SLOTS, ITEMS, ITEM_BY_ID, SLOT_BY_ID, MATERIAL_ID, KRISTAL_ID, jenisItem, efekTotal, teksEfek, teksPakai, biayaUpgradeItem, biayaMaterialUpgradeItem } = require('./data-item')
const { MAPS, cariMap } = require('./data-map')
const { yokaiMap } = require('./data-yokai')
const { buatKartuRpg } = require('./kartu')

module.exports = (api) => {
  const core = api.core
  const THIN = api.THIN
  const store = api.makeJsonStore('./rpg.json', 'rpg.json')
  const SLOT_IDS = SLOTS.map((s) => s.id)
  const MAX_XP = Number.MAX_SAFE_INTEGER // cukup untuk rpgLevel maks 1e6 (kumulatif ~4,3e15 XP)
  const MAX_KOIN = 1e12
  const DEAD = '💀 Kamu sudah meninggal dunia. Arwah tidak bisa bermain Fumo RPG.'
  const TIER_FUMO = { biasa: 'Biasa', rare: 'Rare', legend: 'Legendaris' }
  const BATTLE_EDIT_MAKS = 8 // maksimal edit pesan pertarungan (termasuk hasil akhir); lawan mudah bisa lebih sedikit
  const BATTLE_LOG_MAKS = 8 // maksimal aksi yang ditampilkan per ronde; tiap aksi 1-3 baris pendek
  const BATTLE_EDIT_DELAY_MIN = 900
  const BATTLE_EDIT_DELAY_MAX = 1300
  const BATTLE_RONDE_MAKS = 80
  const ITEM_SALINAN_MAKS = 999 // batas salinan satu item alat di tas (array levels tidak membengkak)
  const bertarung = new Set() // pemain yang petualangannya/adu-nya masih berjalan
  const ADU_WAIT_MS = 60 * 1000
  const pendingAdu = new Map() // jid -> tantangan .rpg adu yang menunggu .rpg terima/.tolak
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
  const intOf = (v, min, max, def = min) => {
    const n = Math.floor(Number(v))
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def
  }
  const V = () => core.PENGATURAN.v
  const cfg = () => {
    const v = V()
    return {
      hargaCoin: v.rpg_harga_coin,
      hargaJualCoin: v.rpg_harga_jual_coin,
      timMaks: v.rpg_tim_maks,
      fumoLevelMaks: v.rpg_fumo_level_maks,
      itemLevelMaks: v.rpg_item_level_maks,
      staminaMaks: v.rpg_stamina_maks,
      staminaBattle: v.rpg_stamina_battle,
      staminaPulihMenit: v.rpg_stamina_pulih_menit,
      pvpJedaMenit: v.rpg_pvp_jeda_menit,
      pvpHadiahHarian: v.rpg_pvp_hadiah_harian,
      timItemMaks: v.rpg_tim_item_maks,
      materialHarian: v.rpg_material_harian,
    }
  }

  const pakaiKosong = () => {
    const p = {}
    for (const sid of SLOT_IDS) p[sid] = null
    return p
  }
  const salinanKosong = () => {
    const p = {}
    for (const sid of SLOT_IDS) p[sid] = 1
    return p
  }
  const recBaru = () => ({
    rpgLevel: 1,
    rpgXp: 0,
    koin: 0,
    fumo: {},
    item: {},
    tim: [],
    timItem: [],
    adu: { terakhir: 0, tanggal: '', menang: 0 },
    materialHarian: { tanggal: '', jumlah: 0 },
  })

  // ----- Tas item: salinan alat punya level masing-masing -----
  // Bentuk tas alat: { jumlah, level (level tertinggi, kompatibilitas), levels: [level salinan #1..#N] }.
  // Item non-alat: { jumlah } saja (level lama diabaikan). Data lama tanpa levels: semua salinan pakai level lama.
  function normalItem(it, raw) {
    if (!it || !isObj(raw)) return null
    const alat = jenisItem(it) === 'alat'
    const jumlah = intOf(raw.jumlah, 0, alat ? ITEM_SALINAN_MAKS : 1e9, 0)
    if (jumlah <= 0) return null
    if (!alat) return { jumlah }
    const levels = []
    if (Array.isArray(raw.levels)) {
      for (let i = 0; i < jumlah; i++) levels.push(intOf(raw.levels[i], 1, 100, 1))
    } else {
      const lv = intOf(raw.level, 1, 100, 1)
      for (let i = 0; i < jumlah; i++) levels.push(lv)
    }
    return { jumlah, level: Math.max(...levels), levels }
  }
  function levelsOf(rec, id) {
    const it = ITEM_BY_ID[id]
    const inv = it && rec?.item?.[id]
    if (!it || !inv) return []
    if (jenisItem(it) !== 'alat') return [1]
    const jumlah = intOf(inv.jumlah, 0, ITEM_SALINAN_MAKS, 0)
    inv.jumlah = jumlah
    if (jumlah <= 0) {
      inv.levels = []
      inv.level = 1
      return inv.levels
    }
    if (!Array.isArray(inv.levels) || inv.levels.length === 0) {
      const lv = intOf(inv.level, 1, 100, 1)
      inv.levels = Array.from({ length: jumlah }, () => lv)
    } else if (inv.levels.length > jumlah) {
      inv.levels = inv.levels.slice(0, jumlah).map((lv) => intOf(lv, 1, 100, 1))
    } else if (inv.levels.length < jumlah) {
      inv.levels = inv.levels.map((lv) => intOf(lv, 1, 100, 1))
      while (inv.levels.length < jumlah) inv.levels.push(1)
    } else {
      inv.levels = inv.levels.map((lv) => intOf(lv, 1, 100, 1))
    }
    inv.level = Math.max(...inv.levels)
    return inv.levels
  }
  // Level satu salinan item (0 bila item tidak dimiliki).
  function levelSalinan(rec, id, idx) {
    const inv = rec?.item?.[id]
    if (!inv || inv.jumlah < 1) return 0
    const levels = levelsOf(rec, id)
    if (!levels.length) return 0
    const n = Math.floor(Number(idx) || 1)
    return levels[n >= 1 && n <= levels.length ? n - 1 : 0] || 1
  }
  const jumlahItem = (rec, id) => rec?.item?.[id]?.jumlah || 0
  // Tambah stok item ke tas; item alat menambah salinan baru Lv 1.
  function tambahItemKeTas(rec, id, jumlah) {
    const it = ITEM_BY_ID[id]
    const n = Math.max(0, Math.floor(Number(jumlah) || 0))
    if (!rec || !it || !n) return jumlahItem(rec, id)
    if (jenisItem(it) === 'alat') {
      const levels = rec.item[id] ? levelsOf(rec, id) : []
      const tambah = Math.min(n, Math.max(0, ITEM_SALINAN_MAKS - levels.length))
      for (let i = 0; i < tambah; i++) levels.push(1)
      rec.item[id] = { jumlah: levels.length, level: levels.length ? Math.max(...levels) : 1, levels }
      return rec.item[id].jumlah
    }
    if (!rec.item[id]) rec.item[id] = { jumlah: 0 }
    rec.item[id].jumlah = Math.min(1e9, Math.max(0, intOf(rec.item[id].jumlah, 0, 1e9, 0)) + n)
    return rec.item[id].jumlah
  }
  // Salinan item alat yang belum dipakai fumo mana pun (nomor salinan 1..N).
  function salinanTidakTerpakai(rec, id) {
    const levels = levelsOf(rec, id)
    const out = []
    for (let i = 1; i <= levels.length; i++) if (!salinanDipakai(rec, id, i)) out.push(i)
    return out
  }
  function pakaiItemStok(rec, id, jumlah) {
    const inv = rec?.item?.[id]
    const n = Math.max(0, Math.floor(Number(jumlah) || 0))
    if (!inv || inv.jumlah < n) return false
    const it = ITEM_BY_ID[id]
    if (it && jenisItem(it) === 'alat') {
      const levels = levelsOf(rec, id)
      // Hanya salinan yang tidak sedang dipakai yang boleh dikonsumsi; pilih level terendah lebih dulu.
      const bebas = salinanTidakTerpakai(rec, id)
      if (bebas.length < n) return false
      bebas.sort((a, b) => levels[a - 1] - levels[b - 1] || b - a)
      const dibuang = new Set(bebas.slice(0, n))
      const mapIdx = new Map()
      const sisa = []
      for (let i = 1; i <= levels.length; i++) {
        if (dibuang.has(i)) continue
        mapIdx.set(i, sisa.length + 1)
        sisa.push(levels[i - 1])
      }
      // Geser nomor salinan yang terpasang di fumo karena indeks sesudah salinan terbuang berubah.
      for (const st of Object.values(rec.fumo || {})) {
        if (!isObj(st?.pakai)) continue
        for (const sid of SLOT_IDS) {
          if (st.pakai[sid] !== id) continue
          const lama = intOf(st.pakaiSalinan?.[sid], 1, ITEM_SALINAN_MAKS, 1)
          if (!isObj(st.pakaiSalinan)) st.pakaiSalinan = salinanKosong()
          st.pakaiSalinan[sid] = mapIdx.get(lama) || 1
        }
      }
      inv.levels = sisa
      inv.jumlah = sisa.length
      inv.level = sisa.length ? Math.max(...sisa) : 1
      if (inv.jumlah <= 0) delete rec.item[id]
      return true
    }
    inv.jumlah -= n
    if (inv.jumlah <= 0) delete rec.item[id]
    return true
  }
  // Salinan item alat ke-idx sedang dipakai fumo lain? kecuali = { nama, sid } yang boleh diabaikan.
  function salinanDipakai(rec, id, idx, kecuali = null) {
    for (const [nama, st] of Object.entries(rec?.fumo || {})) {
      if (!isObj(st?.pakai)) continue
      for (const sid of SLOT_IDS) {
        if (st.pakai[sid] !== id) continue
        if (kecuali && kecuali.nama === nama && kecuali.sid === sid) continue
        if (intOf(st.pakaiSalinan?.[sid], 1, ITEM_SALINAN_MAKS, 1) === idx) return true
      }
    }
    return false
  }
  // Salinan terbaik (level tertinggi) yang belum dipakai fumo lain.
  function salinanTerbaik(it, rec, kecuali = null) {
    const levels = levelsOf(rec, it.id)
    let best = null
    for (let i = 1; i <= levels.length; i++) {
      if (salinanDipakai(rec, it.id, i, kecuali)) continue
      const lv = levels[i - 1]
      if (!best || lv > best.level) best = { idx: i, level: lv }
    }
    return best
  }

  let data = null
  const load = () => {
    if (data) return data
    const raw = store.read()
    data = {}
    for (const [k, v] of Object.entries(raw)) {
      if (!isObj(v)) continue
      const fumo = {}
      if (isObj(v.fumo)) {
        for (const [nama, f] of Object.entries(v.fumo)) {
          if (!FUMO[nama] || !isObj(f)) continue
          const pakai = pakaiKosong()
          const pakaiSalinan = salinanKosong()
          if (isObj(f.pakai)) {
            for (const sid of SLOT_IDS) {
              const id = f.pakai[sid]
              if (id && ITEM_BY_ID[id] && ITEM_BY_ID[id].slot === sid) {
                pakai[sid] = id
                pakaiSalinan[sid] = intOf(f.pakaiSalinan?.[sid], 1, ITEM_SALINAN_MAKS, 1)
              }
            }
          }
          const level = intOf(f.level, 1, 9999, 1)
          const bintang = intOf(f.bintang, 1, BINTANG_MAKS, 1)
          const stamMaks = staminaMaksFumo(V().rpg_stamina_maks, level, bintang)
          fumo[nama] = {
            level,
            xp: intOf(f.xp, 0, MAX_XP, 0),
            bintang,
            stamina: intOf(f.stamina, 0, stamMaks, stamMaks),
            staminaAt: intOf(f.staminaAt, 0, 1e15, 0),
            hp: intOf(f.hp, 0, 100, 100),
            hpAt: intOf(f.hpAt, 0, 1e15, 0),
            pakai,
            pakaiSalinan,
          }
        }
      }
      const item = {}
      if (isObj(v.item)) {
        for (const [id, it] of Object.entries(v.item)) {
          if (!ITEM_BY_ID[id] || !isObj(it)) continue
          const inv = normalItem(ITEM_BY_ID[id], it)
          if (inv) item[id] = inv
        }
      }
      const tim = []
      if (Array.isArray(v.tim)) {
        for (const nama of v.tim) {
          if (FUMO[nama] && !tim.includes(nama) && tim.length < 12) tim.push(nama)
        }
      }
      const timItem = []
      if (Array.isArray(v.timItem)) {
        const jenisTerpakai = new Set()
        const batasItemTim = Math.max(0, intOf(V().rpg_tim_item_maks, 0, 4, 2))
        for (const id of v.timItem) {
          const it = ITEM_BY_ID[id]
          if (!it || jenisItem(it) !== 'tim' || !it.jenisTim) continue
          if (timItem.includes(id) || jenisTerpakai.has(it.jenisTim) || timItem.length >= batasItemTim) continue
          timItem.push(id)
          jenisTerpakai.add(it.jenisTim)
        }
      }
      const adu = isObj(v.adu) ? v.adu : {}
      const tanggal = typeof adu.tanggal === 'string' ? adu.tanggal.slice(0, 10) : ''
      const mh = isObj(v.materialHarian) ? v.materialHarian : {}
      const tanggalMh = typeof mh.tanggal === 'string' ? mh.tanggal.slice(0, 10) : ''
      data[k] = {
        rpgLevel: intOf(v.rpgLevel, 1, 1e6, 1),
        rpgXp: intOf(v.rpgXp, 0, MAX_XP, 0),
        koin: intOf(v.koin, 0, MAX_KOIN, 0),
        fumo,
        item,
        tim,
        timItem,
        adu: { terakhir: intOf(adu.terakhir, 0, 1e15, 0), tanggal, menang: intOf(adu.menang, 0, 1e6, 0) },
        materialHarian: { tanggal: tanggalMh, jumlah: intOf(mh.jumlah, 0, 1e9, 0) },
      }
    }
    return data
  }
  const persist = () => store.save(data)
  const recOf = (key) => {
    const d = load()
    if (!d[key]) {
      d[key] = recBaru()
      return { rec: d[key], baru: true }
    }
    return { rec: d[key], baru: false }
  }
  // Batas stamina satu fumo mengikuti level & bintang (naik +2% per level, +5% per bintang).
  const staminaMaksFumoOf = (st) => staminaMaksFumo(V().rpg_stamina_maks, st?.level || 1, st?.bintang || 1)
  const ensureFumo = (rec, nama) => {
    if (!rec.fumo[nama]) {
      const now = Date.now()
      rec.fumo[nama] = { level: 1, xp: 0, bintang: 1, stamina: staminaMaksFumo(V().rpg_stamina_maks, 1, 1), staminaAt: now, hp: 100, hpAt: now, pakai: pakaiKosong(), pakaiSalinan: salinanKosong() }
    }
    return rec.fumo[nama]
  }

  // ----- Stamina fumo (pulih bertahap sesuai rpg_stamina_pulih_menit) -----
  // Pulih penuh dalam rpg_stamina_pulih_menit; batasnya staminaMaksFumoOf(st).
  function staminaSekarang(st, now = Date.now()) {
    const v = V()
    const maks = staminaMaksFumoOf(st)
    let cur = intOf(st.stamina, 0, maks, maks)
    if (cur >= maks) { st.stamina = maks; return maks }
    const perPoin = (Math.max(1, v.rpg_stamina_pulih_menit) * 60000) / maks
    const sejak = st.staminaAt || now
    if (now > sejak) {
      const tambah = Math.floor((now - sejak) / perPoin)
      if (tambah > 0) {
        cur = Math.min(maks, cur + tambah)
        st.stamina = cur
        st.staminaAt = cur >= maks ? now : sejak + tambah * perPoin
      }
    }
    return cur
  }
  function setStamina(st, nilai, now = Date.now()) {
    st.stamina = Math.max(0, Math.min(staminaMaksFumoOf(st), Math.floor(Number(nilai) || 0)))
    st.staminaAt = now
  }

  // ----- Health (HP) fumo: persen 0-100, pulih bertahap dengan durasi sama seperti stamina -----
  function hpSekarang(st, now = Date.now()) {
    const v = V()
    let cur = intOf(st.hp, 0, 100, 100)
    if (cur >= 100) { st.hp = 100; return 100 }
    const perPoin = (Math.max(1, v.rpg_stamina_pulih_menit) * 60000) / 100
    const sejak = st.hpAt || now
    if (now > sejak) {
      const tambah = Math.floor((now - sejak) / perPoin)
      if (tambah > 0) {
        cur = Math.min(100, cur + tambah)
        st.hp = cur
        st.hpAt = cur >= 100 ? now : sejak + tambah * perPoin
      }
    }
    return cur
  }
  function setHp(st, nilai, now = Date.now()) {
    st.hp = Math.max(0, Math.min(100, Math.round(Number(nilai) || 0)))
    st.hpAt = now
  }

  // ----- Stat tempur & XP fumo -----
  function statFumo(rec, nama) {
    const st = rec.fumo[nama] || { level: 1, bintang: 1, pakai: pakaiKosong() }
    const lv = st.level || 1
    const bintang = Math.max(1, Math.min(BINTANG_MAKS, st.bintang || 1))
    const dasar = statDasar(nama, lv, bintang) || { hp: 1, atk: 1, def: 0, spd: 1 }
    const s = { nama, level: lv, bintang, hp: dasar.hp, atk: dasar.atk, def: dasar.def, spd: dasar.spd }
    for (const sid of SLOT_IDS) {
      const id = st.pakai?.[sid]
      const it = id && ITEM_BY_ID[id]
      const inv = id && rec.item[id]
      if (!it || !inv || inv.jumlah < 1) continue
      const lv = levelSalinan(rec, id, st.pakaiSalinan?.[sid])
      if (!lv) continue
      const ef = efekTotal(it, lv)
      for (const k of ['hp', 'atk', 'def', 'spd']) if (ef[k]) s[k] += ef[k]
    }
    return s
  }
  // nama = nama fumo (menentukan pengali XP sesuai rarity); kosong = Biasa (kompatibilitas _sim lama).
  function tambahXpFumo(st, jumlah, maksLevel, now = Date.now(), nama = null) {
    st.xp = Math.min(MAX_XP, st.xp + Math.max(0, Math.floor(jumlah)))
    let naik = 0
    while (st.level < maksLevel && st.xp >= xpButuh(st.level, nama)) {
      st.xp -= xpButuh(st.level, nama)
      st.level += 1
      naik += 1
    }
    // Naik level fumo: health & stamina fumo itu penuh kembali (batas stamina ikut naik).
    if (naik > 0) {
      st.stamina = staminaMaksFumoOf(st)
      st.staminaAt = now
      st.hp = 100
      st.hpAt = now
    }
    return naik
  }
  // Tambah XP RPG pemain; tiap level naik: bonus RPG Coin + reset stamina semua fumo ke penuh. Mengembalikan jumlah level yang naik.
  function tambahXpRpg(rec, jumlah, now = Date.now()) {
    rec.rpgXp = Math.min(MAX_XP, rec.rpgXp + Math.max(0, Math.floor(jumlah)))
    let naik = 0
    while (rec.rpgLevel < 1e6 && rec.rpgXp >= xpRpgButuh(rec.rpgLevel)) {
      rec.rpgXp -= xpRpgButuh(rec.rpgLevel)
      rec.rpgLevel += 1
      naik += 1
      const hadiah = hadiahLevelRpg(rec.rpgLevel)
      rec.koin = Math.min(MAX_KOIN, rec.koin + hadiah.koin)
      for (const st of Object.values(rec.fumo)) {
        st.stamina = staminaMaksFumoOf(st)
        st.staminaAt = now
        st.hp = 100
        st.hpAt = now
      }
    }
    return naik
  }

  // ----- Kekuatan tim, auto tim, auto item, PvP -----
  const BOBOT_STAT = { hp: 1, atk: 3, def: 2, spd: 2 }
  // Kekuatan dasar fumo dari data-fumo (level TIDAK dihitung) untuk urutan auto tim.
  function kekuatanDasar(nama) {
    const f = FUMO[nama]
    if (!f) return 0
    return BOBOT_STAT.hp * f.hp + BOBOT_STAT.atk * f.atk + BOBOT_STAT.def * f.def + BOBOT_STAT.spd * f.spd
  }
  function totalTim(rec, tim) {
    const tot = { hp: 0, atk: 0, def: 0, spd: 0 }
    for (const n of tim || []) {
      if (!FUMO[n]) continue
      const s = statFumo(rec, n)
      for (const k of ['hp', 'atk', 'def', 'spd']) tot[k] += s[k]
    }
    return tot
  }
  const skorKekuatan = (list) => list.reduce((s, n) => s + kekuatanDasar(n), 0)
  const skorTim = (list) => skorKekuatan(list) + 60 * skillAktif(list).reduce((s, k) => s + (k.nilai || 0), 0)
  // Tim auto: fumo milik yang terkuat (level tidak dihitung) + bentuk yang memuat skill kombinasi kalau bisa.
  function timAuto(owned) {
    const maks = Math.max(1, cfg().timMaks)
    const kandidat = Object.keys(owned || {})
      .filter((n) => FUMO[n] && (owned[n] || 0) > 0)
      .sort((a, b) => kekuatanDasar(b) - kekuatanDasar(a) || a.localeCompare(b))
    if (!kandidat.length) return null
    let terbaik = kandidat.slice(0, maks)
    let skor = skorTim(terbaik)
    for (const sk of SKILL_KOMBO) {
      if (sk.fumo.length > maks) continue
      if (!sk.fumo.every((n) => kandidat.includes(n))) continue
      const t = [...sk.fumo]
      for (const n of kandidat) {
        if (t.length >= maks) break
        if (!t.includes(n)) t.push(n)
      }
      const s = skorTim(t)
      if (s > skor) { terbaik = t; skor = s }
    }
    return terbaik
  }
  // Auto item: pasang item terbaik yang dimiliki ke tiap fumo tim (slot per slot), salinan dihitung.
  // Tiap salinan punya level sendiri; dipilih salinan dengan efek terbaik yang belum dipakai fumo lain.
  function autoItem(rec, tim) {
    for (const n of tim) {
      const st = ensureFumo(rec, n)
      st.pakai = pakaiKosong()
      st.pakaiSalinan = salinanKosong()
    }
    const ids = Object.keys(rec.item).filter((id) => ITEM_BY_ID[id] && rec.item[id].jumlah > 0)
    const dipakai = new Set()
    for (const [nama, st] of Object.entries(rec.fumo)) {
      if (tim.includes(nama) || !isObj(st?.pakai)) continue
      for (const sid of SLOT_IDS) {
        const id = st.pakai[sid]
        if (!id || !ITEM_BY_ID[id]) continue
        dipakai.add(`${id}#${intOf(st.pakaiSalinan?.[sid], 1, ITEM_SALINAN_MAKS, 1)}`)
      }
    }
    const dipilih = []
    for (const n of tim) {
      const st = ensureFumo(rec, n)
      for (const sl of SLOTS) {
        let best = null
        let bestSkor = 0
        for (const id of ids) {
          const it = ITEM_BY_ID[id]
          if (it.slot !== sl.id) continue
          const levels = levelsOf(rec, id)
          for (let i = 1; i <= levels.length; i++) {
            if (dipakai.has(`${id}#${i}`)) continue
            const ef = efekTotal(it, levels[i - 1])
            const s = (ef.hp || 0) * BOBOT_STAT.hp + (ef.atk || 0) * BOBOT_STAT.atk + (ef.def || 0) * BOBOT_STAT.def + (ef.spd || 0) * BOBOT_STAT.spd
            if (s > bestSkor) { bestSkor = s; best = { id, idx: i } }
          }
        }
        if (best) {
          st.pakai[sl.id] = best.id
          st.pakaiSalinan[sl.id] = best.idx
          dipakai.add(`${best.id}#${best.idx}`)
          dipilih.push(best.id)
        }
      }
    }
    return [...new Set(dipilih)]
  }
  // Tim yang siap untuk adu: fumo tim yang masih ada di koleksi dan staminanya cukup.
  function timSiap(key, rec) {
    const owned = koleksiOf(key) || {}
    const tim = (rec?.tim || []).filter((n) => FUMO[n] && (owned[n] || 0) > 0)
    return tim.length ? tim : null
  }
  const hariIni = () => {
    const d = new Date()
    const p = (x) => String(x).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  }
  function sisaJeda(rec) {
    const jedaMs = Math.max(0, cfg().pvpJedaMenit) * 60000
    if (!jedaMs) return 0
    const sisa = (rec?.adu?.terakhir || 0) + jedaMs - Date.now()
    return sisa > 0 ? Math.ceil(sisa / 60000) : 0
  }
  const idsDari = (me, c) => [...new Set([me.key, ...(me.who?.ids || []), api.num(c.from)].filter(Boolean))]
  const aduUser = (s) => [...new Set([...(s.idsA || []), ...(s.idsB || [])])]
  function hapusAdu(s) {
    clearTimeout(s.timer)
    if (pendingAdu.get(s.jid) === s) pendingAdu.delete(s.jid)
  }
  function abortAduList(list, why, text) {
    for (const s of list) {
      hapusAdu(s)
      api.log(`⚔️ rpg adu ${s.a} vs ${s.b} dibatalkan (${why})`)
      const sock = api.getSock()
      if (sock) sock.sendMessage(s.jid, { text }).catch(() => {})
    }
    return list.length
  }
  const abortPrivate = () => abortAduList([...pendingAdu.values()], 'mode privat', '❎ Mode privat diaktifkan. Tantangan adu dibatalkan.')
  const abortGroup = (jid) => abortAduList([...pendingAdu.values()].filter((s) => s.jid === jid), 'grup nonaktif', '❎ Bot dinonaktifkan di grup ini. Tantangan adu dibatalkan.')
  function abortUser(key, ids = []) {
    const label = new Set([key, ...(Array.isArray(ids) ? ids : [])].filter(Boolean).map(String))
    const list = [...pendingAdu.values()].filter((s) => aduUser(s).some((id) => label.has(String(id))))
    return abortAduList(list, 'pemain dihapus', '❎ Pemain dihapus. Tantangan adu dibatalkan.')
  }
  const abortAll = () => { let n = 0; for (const s of [...pendingAdu.values()]) { hapusAdu(s); n++ } return n }
  const flush = () => { for (const s of [...pendingAdu.values()]) hapusAdu(s) }

  // .deluser: data Fumo RPG pemain ikut dibuang
  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    if (!d[key]) return null
    delete d[key]
    persist()
    return 'rpg.json'
  })
  // .resetall: kosongkan semua data Fumo RPG
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d).length
    if (!n) return { label: 'rpg.json', count: 0 }
    data = {}
    persist()
    return { label: 'rpg.json', count: n }
  })

  // ----- Pencocokan nama -----
  function cariFumo(owned, q) {
    const s = String(q || '').trim().toLowerCase()
    if (!s) return { error: 'kosong' }
    const names = Object.keys(owned).filter((n) => FUMO[n])
    const exact = names.find((n) => n.toLowerCase() === s)
    if (exact) return { name: exact }
    const pre = names.filter((n) => n.toLowerCase().startsWith(s))
    if (pre.length === 1) return { name: pre[0] }
    if (pre.length > 1) return { error: 'ambigu', list: pre }
    const known = Object.keys(FUMO).find((n) => n.toLowerCase() === s || n.toLowerCase().startsWith(s))
    if (known) return { error: 'belum', name: known }
    return { error: 'asing' }
  }

  function cocokItem(q, daftar) {
    const s = String(q || '').trim().toLowerCase().replace(/\s+/g, ' ')
    if (!s) return { error: 'kosong' }
    const sid = s.replace(/\s+/g, '_')
    const exact = daftar.find((it) => it.id === sid || it.nama.toLowerCase() === s)
    if (exact) return { item: exact }
    const pre = daftar.filter((it) => it.id.startsWith(sid) || it.nama.toLowerCase().startsWith(s))
    if (pre.length === 1) return { item: pre[0] }
    if (pre.length > 1) return { error: 'ambigu', list: pre.map((it) => it.nama) }
    return { error: 'asing' }
  }

  function cariSlot(q) {
    const s = String(q || '').trim().toLowerCase()
    if (!s) return null
    const exact = SLOTS.find((sl) => sl.id === s || sl.nama.toLowerCase() === s)
    if (exact) return exact
    const pre = SLOTS.filter((sl) => sl.id.startsWith(s) || sl.nama.toLowerCase().startsWith(s))
    return pre.length === 1 ? pre[0] : null
  }

  const koleksiOf = (key) => (api.gacha?.koleksi ? api.gacha.koleksi(key) : null)
  // Material upgrade fumo (Serpihan Yokai) di tas: jumlah & pemakaian.
  const jumlahMaterial = (rec) => rec.item[MATERIAL_ID]?.jumlah || 0
  function pakaiMaterial(rec, jumlah) {
    const inv = rec.item[MATERIAL_ID]
    const n = Math.max(0, Math.floor(Number(jumlah) || 0))
    if (!inv || inv.jumlah < n) return false
    inv.jumlah -= n
    if (inv.jumlah <= 0) delete rec.item[MATERIAL_ID]
    return true
  }
  function tambahMaterial(rec, jumlah) {
    return tambahItemKeTas(rec, MATERIAL_ID, jumlah)
  }
  // Sisa batas material harian dari petualangan (0 di pengaturan = tanpa batas). Tanggal beda = reset.
  function materialHarianSisa(rec) {
    const batas = Math.max(0, Math.floor(Number(cfg().materialHarian) || 0))
    const hari = hariIni()
    if (!isObj(rec.materialHarian) || rec.materialHarian.tanggal !== hari) rec.materialHarian = { tanggal: hari, jumlah: 0 }
    if (!batas) return Infinity
    return Math.max(0, batas - rec.materialHarian.jumlah)
  }

  async function pemain(c) {
    const me = await api.playerSelf(c)
    if (!me.key) return { err: api.NEED_DAFTAR }
    if (api.judolGet(me.key)?.sudahmati) return { err: DEAD }
    return { me }
  }

  const fumoErr = (f) => {
    if (f.error === 'ambigu') return `❓ Nama fumo kurang jelas: ${f.list.join(', ')}?`
    if (f.error === 'belum') return `❌ Kamu belum punya fumo *${f.name}*.`
    return '❌ Fumo itu tidak dikenal. Cek koleksi di *.koleksi*.'
  }
  const itemErr = (hit, slotNama) => {
    if (hit.error === 'ambigu') return `❓ Nama item kurang jelas: ${hit.list.join(', ')}?`
    return `❌ Item tidak dikenal${slotNama ? ` untuk slot ${slotNama}` : ''}. Cek *.rpg store*.`
  }

  // ----- Teks -----
  function bantuanText() {
    const v = cfg()
    return [
      '⚔️ *FUMO RPG — BANTUAN*',
      THIN,
      '🧸 *Fumo & tim*',
      `▸ *.rpg* — status RPG kamu`,
      `▸ *.rpg stat <fumo>* — stat satu fumo (alias *.rpg fumo*)`,
      `▸ *.rpg tim* — lihat tim (maks ${v.timMaks} fumo)`,
      `▸ *.rpg tim <nama...>* — tambah fumo ke tim`,
      `▸ *.rpg tim keluar <nama...>* — keluarkan fumo`,
      `▸ *.rpg tim kosong* — kosongkan tim`,
      `▸ *.rpg tim auto* — susun tim otomatis`,
      `▸ *.rpg tim pasang <item>* — pasang item tim`,
      `▸ *.rpg tim lepas <item>* — lepas item tim`,
      '',
      '⚔️ *Petualangan & adu*',
      `▸ *.rpg petualangan <map>* — lawan yokai, cari hadiah`,
      `▸ *.rpg adu @user* — tantang pemain (grup)`,
      `▸ *.rpg terima* / *.rpg tolak* — jawab tantangan`,
      `▸ *.toprpg* — 10 power tim tertinggi · *.toprpg wallet* — 10 RPG Coin terbanyak`,
      '',
      '🛒 *Item*',
      `▸ *.rpg store* — katalog item bernomor`,
      `▸ *.rpg store beli <nomor|nama> [jumlah]* — beli item (alias *.rpg store buy*)`,
      `▸ *.rpg beli <nomor|nama> [jumlah]* — cara singkat beli (mis. *.rpg beli 1 2*)`,
      `▸ *.rpg item* — tas & item terpasang`,
      `▸ *.rpg item auto* — pasang item otomatis`,
      `▸ *.rpg pasang <slot> <item> <fumo>* — pasang item`,
      `▸ *.rpg lepas <slot> <fumo>* — lepas item`,
      `▸ *.rpg pakai <item> <fumo...>* — pulihkan HP/stamina (bisa banyak fumo, atau *all* = fumo di tim)`,
      `▸ *.rpg upgradeitem <item> [salinan]* — naikkan level 1 salinan item`,
      '',
      '📈 *Upgrade fumo*',
      `▸ *.rpg upgrade <fumo>* — naikkan level fumo`,
      `▸ *.rpg bintang <fumo>* — naikkan bintang (maks ⭐${BINTANG_MAKS})`,
      '',
      '💱 *RPG Coin*',
      `Beli coin: 1 🪙 = ${api.rp(V().rpg_harga_coin)}`,
      `  *.rpg tukar <jumlah>* (wallet → coin)`,
      `Jual coin: 1 🪙 = ${api.rp(V().rpg_harga_jual_coin)}`,
      `  *.rpg jual <jumlah>* (coin → wallet)`,
      '',
      'ℹ️ *Catatan*',
      `• Level fumo: material + 🪙 (maks Lv ${v.fumoLevelMaks})`,
      `• Bintang fumo: dupe + material + 🪙`,
      `• Tiap level +8% & tiap bintang +10% stat dasar fumo`,
      `• Batas stamina +2% per level & +5% per bintang; HP maks ikut stat`,
      `• Biaya & XP naik sesuai rarity: Biasa < Rare < Legendaris`,
      `• Hadiah XP petualangan = XP per musuh × jumlah musuh × level fumo (XP fumo) / level RPG (XP RPG)`,
      `• Naik level RPG: bonus 🪙 & XP fumo tim (naik sesuai level) + pulihkan semua fumo`,
      `• Material *Serpihan Yokai*: dari *.rpg petualangan*`,
      `  Maks ${v.materialHarian > 0 ? `${v.materialHarian}/hari` : 'tanpa batas'}`,
      `• Material *${ITEM_BY_ID[KRISTAL_ID].nama}*: drop langka petualangan`,
      `  untuk *.rpg upgradeitem* (peluang naik di map sulit)`,
      `• Item alat: ${SLOTS.length} slot (${SLOTS.map((s) => s.nama).join(', ')})`,
      `  Tiap salinan punya level sendiri, maks ${v.itemLevelMaks}`,
      `  Upgrade 1 salinan: ${ITEM_BY_ID[KRISTAL_ID].nama} + 🪙 (pilih nomor salinan)`,
      `• Item tim: sekali pakai, maks ${v.timItemMaks}, beda jenis`,
      `• Item pakai: 1 item per fumo, bisa ke beberapa fumo sekaligus`,
      `  (pisah dengan spasi/koma, atau *all* untuk semua fumo di tim)`,
      `• Naik level/bintang fumo memulihkan HP & stamina fumo itu`,
      `• Health fumo (0-100%) tersimpan setelah battle`,
      `• Kombinasi fumo tertentu memberi skill otomatis`,
    ].join('\n')
  }

  function statusText(me, rec) {
    const v = cfg()
    const hadiahNext = hadiahLevelRpg(rec.rpgLevel + 1)
    const lines = [
      `⚔️ *FUMO RPG — ${me.rec.nama || 'Pemain'}*`,
      THIN,
      `🎖️ Level RPG: ${rec.rpgLevel}`,
      `   XP ${rec.rpgXp}/${xpRpgButuh(rec.rpgLevel)}`,
      `   🎁 Naik Lv: +${hadiahNext.koin} 🪙 · +${hadiahNext.xpFumo} XP fumo tim`,
      `🪙 RPG Coin: ${rec.koin}`,
    ]
    if (rec.tim.length) {
      lines.push('', `🧸 *Tim (${rec.tim.length}/${v.timMaks})*`)
      rec.tim.forEach((n, i) => {
        const st = rec.fumo[n]
        const lv = st?.level || 1
        const bintang = Math.max(1, Math.min(BINTANG_MAKS, st?.bintang || 1))
        const stMaks = st ? staminaMaksFumoOf(st) : v.staminaMaks
        const stm = st ? staminaSekarang(st) : v.staminaMaks
        const hp = st ? hpSekarang(st) : 100
        lines.push(`${i + 1}. *${n}* · Lv ${lv} ⭐${bintang}`)
        lines.push(`   ⚡ ${stm}/${stMaks} · ❤️ ${hp}%`)
      })
      const tot = totalTim(rec, rec.tim)
      lines.push('', '💪 *Power tim*')
      lines.push(`⚔️ ${tot.atk} ATK · 🛡️ ${tot.def} DEF`)
      lines.push(`❤️ ${tot.hp} HP · 💨 ${tot.spd} SPD`)
    } else {
      lines.push('', '🧸 Tim: _belum diatur_')
    }
    const sk = skillAktif(rec.tim)
    if (sk.length) {
      lines.push('', '✨ *Skill kombinasi*')
      for (const s of sk) lines.push(`• ${s.nama}`)
    }
    const itemTim = (rec.timItem || []).map((id) => ITEM_BY_ID[id]).filter(Boolean)
    if (itemTim.length) {
      lines.push('', `🎒 *Item tim (${itemTim.length}/${v.timItemMaks})*`)
      for (const it of itemTim) lines.push(`• ${it.nama}`)
    }
    lines.push('', 'Detail satu fumo: *.rpg stat <nama>*')
    lines.push('Daftar perintah: *.rpg bantuan*')
    return lines.join('\n')
  }

  // Item alat yang terpasang di satu fumo (siap ditampilkan per baris).
  // Memakai level salinan yang terpasang (pakaiSalinan), bukan level semua salinan.
  function itemPasangFumo(st, rec) {
    return SLOTS.map((sl) => {
      const id = st?.pakai?.[sl.id]
      const it = id && ITEM_BY_ID[id]
      if (!it) return null
      const salinan = intOf(st?.pakaiSalinan?.[sl.id], 1, ITEM_SALINAN_MAKS, 1)
      const level = Math.max(1, levelSalinan(rec, id, salinan))
      return { emoji: sl.emoji, id, nama: it.nama, level, salinan, banyak: rec.item[id]?.jumlah || 0, efek: efekTotal(it, level) }
    }).filter(Boolean)
  }
  const labelItemPasang = (it) => `${it.emoji} ${it.nama}${it.banyak > 1 ? ` #${it.salinan}` : ''} Lv ${it.level}`

  function statListText(rec, owned) {
    const v = cfg()
    const now = Date.now()
    const names = Object.keys(owned).filter((n) => FUMO[n] && (owned[n] || 0) > 0)
      .sort((a, b) => kekuatanDasar(b) - kekuatanDasar(a) || a.localeCompare(b))
    const lines = ['🧸 *FUMO MILIKMU*', THIN]
    if (!names.length) {
      lines.push('_Belum punya fumo. Tarik *.gacha* dulu._')
      return lines.join('\n')
    }
    for (const n of names) {
      const st = rec.fumo[n]
      const lv = st?.level || 1
      const b = Math.max(1, Math.min(BINTANG_MAKS, st?.bintang || 1))
      const stMaks = st ? staminaMaksFumoOf(st) : v.staminaMaks
      const stm = st ? staminaSekarang(st, now) : v.staminaMaks
      const hp = st ? hpSekarang(st, now) : 100
      lines.push(`• *${n}* ×${owned[n]} · Lv ${lv} ⭐${b}`)
      lines.push(`   ⚡ ${stm}/${stMaks} · ❤️ ${hp}%`)
    }
    lines.push('', 'Lihat detail: *.rpg stat <nama fumo>*')
    return lines.join('\n')
  }

  function statText(rec, owned, nama) {
    const v = cfg()
    const f = FUMO[nama]
    const st = rec.fumo[nama]
    const lv = st?.level || 1
    const b = Math.max(1, Math.min(BINTANG_MAKS, st?.bintang || 1))
    const total = statFumo(rec, nama)
    const dasar = statDasar(nama, lv, b) || total
    const bonus = {
      hp: Math.max(0, total.hp - dasar.hp),
      atk: Math.max(0, total.atk - dasar.atk),
      def: Math.max(0, total.def - dasar.def),
      spd: Math.max(0, total.spd - dasar.spd),
    }
    const now = Date.now()
    const stMaks = st ? staminaMaksFumoOf(st) : v.staminaMaks
    const stm = st ? staminaSekarang(st, now) : v.staminaMaks
    const hpPersen = st ? hpSekarang(st, now) : 100
    const lines = [
      `🧸 *${nama.toUpperCase()}* _· ${TIER_FUMO[f.tier] || f.tier}_`,
      THIN,
      `⭐ Bintang ${b} · Lv ${lv}`,
      lv < v.fumoLevelMaks ? `✨ XP ${st?.xp || 0}/${xpButuh(lv, nama)}` : '✨ Level maksimal',
      `⚔️ Serangan: ${seranganFumo(nama)}`,
      '',
      '📊 *Stat tempur*',
      `❤️ HP ${total.hp} · ⚔️ ATK ${total.atk}`,
      `🛡️ DEF ${total.def} · 💨 SPD ${total.spd}`,
    ]
    const bonusParts = ['hp', 'atk', 'def', 'spd'].filter((k) => bonus[k] > 0)
      .map((k) => `${k.toUpperCase()} +${bonus[k]}`)
    if (bonusParts.length) {
      lines.push(`_Dasar: ❤️${dasar.hp} ⚔️${dasar.atk} 🛡️${dasar.def} 💨${dasar.spd}_`)
      lines.push(`_Item: ${bonusParts.join(' · ')}_`)
    }
    lines.push('', `📦 Koleksi: ${owned[nama] || 0} salinan`)
    lines.push(`⚡ Stamina ${stm}/${stMaks} · ❤️ HP ${hpPersen}%`)
    const pasang = itemPasangFumo(st, rec)
    if (pasang.length) {
      lines.push('', '🎒 *Item terpasang*')
      for (const it of pasang) {
        lines.push(`• ${it.emoji} ${it.nama}${it.banyak > 1 ? ` #${it.salinan}` : ''} Lv ${it.level}`)
        lines.push(`   ${teksEfek(it.efek)}`)
      }
    } else {
      lines.push('', '🎒 _Tanpa item terpasang._')
    }
    const kombo = SKILL_KOMBO.filter((s) => s.fumo.includes(nama))
    if (kombo.length) {
      lines.push('', '🔗 *Bisa kombinasi*')
      for (const s of kombo) lines.push(`• ${s.nama}`)
    }
    lines.push('', '📈 *Biaya berikutnya*')
    if (lv < v.fumoLevelMaks) {
      lines.push(`Level ${lv} → ${lv + 1}`)
      lines.push(`   ${biayaMaterialLevel(lv, nama)} ⛏️ · ${biayaUpgrade(lv, nama)} 🪙`)
    } else {
      lines.push(`Level: maksimal (${v.fumoLevelMaks})`)
    }
    if (b < BINTANG_MAKS) {
      const bb = biayaBintang(b, nama)
      if (bb) {
        lines.push(`Bintang ⭐${b} → ⭐${b + 1}`)
        lines.push(`   ${bb.dupe} dupe · ${bb.material} ⛏️ · ${bb.koin} 🪙`)
      }
    } else {
      lines.push(`Bintang: maksimal (⭐${BINTANG_MAKS})`)
    }
    return lines.join('\n')
  }

  function timText(rec, owned) {
    const v = cfg()
    const lines = [`🧸 *TIM FUMO (${rec.tim.length}/${v.timMaks})*`, THIN]
    if (rec.tim.length) {
      rec.tim.forEach((n, i) => {
        const st = rec.fumo[n]
        const stMaks = st ? staminaMaksFumoOf(st) : v.staminaMaks
        const cur = st ? staminaSekarang(st) : v.staminaMaks
        const hp = st ? hpSekarang(st) : 100
        const siap = cur >= v.staminaBattle
        const bintang = Math.max(1, Math.min(BINTANG_MAKS, st?.bintang || 1))
        lines.push(`${i + 1}. *${n}* · Lv ${st?.level || 1} ⭐${bintang}`)
        lines.push(`   ⚡ ${cur}/${stMaks} · ❤️ ${hp}%`)
        if (!siap) lines.push(`   ⚠️ _Stamina < ${v.staminaBattle}, tidak ikut tempur_`)
        const pasang = itemPasangFumo(st, rec)
        lines.push(`   🎒 ${pasang.length ? `${pasang.length} item terpasang` : '_tanpa item_'}`)
      })
    } else {
      lines.push('', '_Tim belum diatur._')
    }
    const itemTim = (rec.timItem || []).map((id) => ITEM_BY_ID[id]).filter(Boolean)
    lines.push('', `🎒 *Item tim (${itemTim.length}/${v.timItemMaks})*`)
    if (itemTim.length) {
      for (const it of itemTim) lines.push(`• ${it.nama} _(${it.jenisTim})_`)
      lines.push('_Sekali pakai: habis setelah 1 battle._')
    } else {
      lines.push('_Belum ada._')
    }
    if (rec.tim.length) {
      const tot = totalTim(rec, rec.tim)
      lines.push('', '💪 *Power tim*')
      lines.push(`⚔️ ${tot.atk} ATK · 🛡️ ${tot.def} DEF`)
      lines.push(`❤️ ${tot.hp} HP · 💨 ${tot.spd} SPD`)
    }
    const sk = skillAktif(rec.tim)
    if (sk.length) {
      lines.push('', '✨ *Skill kombinasi aktif*')
      for (const s of sk) {
        lines.push(`• *${s.nama}*`)
        lines.push(`   _${s.fumo.join(' + ')}_ — ${s.deskripsi}`)
      }
    }
    const punya = Object.keys(owned).filter((n) => FUMO[n])
    lines.push('')
    if (punya.length) {
      lines.push('📦 *Fumo milikmu*')
      for (const n of punya) lines.push(`• ${n} ×${owned[n]}`)
    } else {
      lines.push('📦 Belum punya fumo. Tarik *.gacha* dulu.')
    }
    lines.push('', '🛠️ *Perintah tim*')
    lines.push(`• *.rpg tim <nama>* — tambah fumo (maks ${v.timMaks})`)
    lines.push('• *.rpg tim keluar <nama...>* — keluarkan fumo')
    lines.push('• *.rpg tim kosong* — kosongkan tim')
    lines.push('• *.rpg tim auto* — susun tim otomatis')
    lines.push('• *.rpg tim pasang <item>* — pasang item tim')
    lines.push('• *.rpg tim lepas <item>* — lepas item tim')
    lines.push('• *.rpg pakai <item> <fumo...>* — pakai item (bisa banyak fumo / all = fumo tim)')
    lines.push('• *.rpg stat <fumo>* — lihat stat satu fumo')
    return lines.join('\n')
  }

  function daftarToko() {
    const out = []
    for (const sl of SLOTS) for (const it of ITEMS.filter((x) => x.slot === sl.id)) out.push(it)
    for (const it of ITEMS.filter((x) => jenisItem(x) === 'pakai')) out.push(it)
    for (const it of ITEMS.filter((x) => jenisItem(x) === 'tim')) out.push(it)
    return out
  }

  function storeText() {
    const lines = ['🛒 *TOKO ITEM FUMO RPG*', THIN]
    const v = cfg()
    const toko = daftarToko()
    const no = new Map(toko.map((it, i) => [it.id, i + 1]))
    for (const sl of SLOTS) {
      const list = ITEMS.filter((x) => x.slot === sl.id)
      if (!list.length) continue
      lines.push('', `${sl.emoji} *${sl.nama}*`)
      for (const it of list) {
        lines.push(`${no.get(it.id)}. *${it.nama}* — ${it.harga} 🪙`)
        lines.push(`   Tiap Lv: ${teksEfek(it.efek)}`)
        lines.push(`   _${it.deskripsi}_`)
      }
    }
    lines.push('', '🍌 *Item Pakai (habis dipakai)*')
    for (const it of ITEMS.filter((x) => jenisItem(x) === 'pakai')) {
      lines.push(`${no.get(it.id)}. *${it.nama}* — ${it.harga} 🪙`)
      lines.push(`   ${teksPakai(it)}`)
      lines.push(`   _${it.deskripsi}_`)
    }
    lines.push('', `🎒 *Item Tim (sekali pakai, maks ${v.timItemMaks}, beda jenis)*`)
    for (const it of ITEMS.filter((x) => jenisItem(x) === 'tim')) {
      lines.push(`${no.get(it.id)}. *${it.nama}* — ${it.harga} 🪙 · ${it.jenisTim}`)
      lines.push(`   _${it.deskripsi}_`)
    }
    lines.push('')
    lines.push(`Tiap salinan item alat punya level sendiri, maks ${v.itemLevelMaks}.`)
    lines.push(`Upgrade 1 salinan: *${ITEM_BY_ID[KRISTAL_ID].nama}* + RPG Coin.`)
    lines.push(`⛏️ *${ITEM_BY_ID[MATERIAL_ID].nama}* (material) tidak dijual di toko.`)
    lines.push(`   Didapat dari *.rpg petualangan* (maks ${v.materialHarian > 0 ? `${v.materialHarian}/hari` : 'tanpa batas'}).`)
    lines.push('   Dipakai untuk *.rpg upgrade* & *.rpg bintang* fumo.')
    lines.push(`💎 *${ITEM_BY_ID[KRISTAL_ID].nama}* (material) tidak dijual di toko.`)
    lines.push(`   Drop langka *.rpg petualangan* (${MAPS.map((m) => `${m.id} ${Math.round((m.dropKristal || 0) * 1000) / 10}%`).join(' · ')}).`)
    lines.push('   Dipakai untuk *.rpg upgradeitem* (satu salinan item alat).')
    lines.push('')
    lines.push('Beli: *.rpg store beli <nomor|nama> [jumlah]* (alias *.rpg store buy*)')
    lines.push('atau *.rpg beli <nomor|nama> [jumlah]* — contoh: .rpg beli 1 2')
    lines.push('Pakai item: *.rpg pakai <item> <fumo...>* (bisa banyak fumo / all = fumo tim)')
    lines.push('Pasang item tim: *.rpg tim pasang <item>*')
    return lines.join('\n')
  }

  function itemText(rec) {
    const ids = Object.keys(rec.item).filter((id) => ITEM_BY_ID[id] && rec.item[id].jumlah > 0)
    const lines = ['🎒 *ITEM FUMO RPG*', THIN]
    if (!ids.length) {
      lines.push('', '_Belum punya item._')
    } else {
      for (const sl of SLOTS) {
        const list = ids.filter((id) => jenisItem(ITEM_BY_ID[id]) === 'alat' && ITEM_BY_ID[id].slot === sl.id)
        if (!list.length) continue
        lines.push('', `${sl.emoji} *${sl.nama}*`)
        for (const id of list) {
          const it = ITEM_BY_ID[id]
          const levels = levelsOf(rec, id)
          const maksLv = levels.length ? Math.max(...levels) : 1
          const semuaSama = levels.every((lv) => lv === maksLv)
          if (levels.length > 1) {
            lines.push(`• *${it.nama}* ×${levels.length}`)
            if (semuaSama) {
              lines.push(`   Semua Lv ${maksLv} · ${teksEfek(efekTotal(it, maksLv))}`)
            } else {
              lines.push(`   Salinan: ${levels.map((lv, i) => `#${i + 1} Lv ${lv}`).join(' · ')}`)
              lines.push(`   Efek tertinggi (Lv ${maksLv}): ${teksEfek(efekTotal(it, maksLv))}`)
            }
          } else {
            lines.push(`• *${it.nama}* ×1 · Lv ${maksLv}`)
            lines.push(`   ${teksEfek(efekTotal(it, maksLv))}`)
          }
        }
      }
      const listPakai = ids.filter((id) => jenisItem(ITEM_BY_ID[id]) === 'pakai')
      if (listPakai.length) {
        lines.push('', '🍌 *Item Pakai*')
        for (const id of listPakai) {
          lines.push(`• *${ITEM_BY_ID[id].nama}* ×${rec.item[id].jumlah}`)
          lines.push(`   ${teksPakai(ITEM_BY_ID[id])}`)
        }
      }
      const listTim = ids.filter((id) => jenisItem(ITEM_BY_ID[id]) === 'tim')
      if (listTim.length) {
        lines.push('', '🎒 *Item Tim (sekali pakai)*')
        for (const id of listTim) {
          lines.push(`• *${ITEM_BY_ID[id].nama}* ×${rec.item[id].jumlah} · ${ITEM_BY_ID[id].jenisTim}`)
        }
      }
      const listMaterial = ids.filter((id) => jenisItem(ITEM_BY_ID[id]) === 'material')
      if (listMaterial.length) {
        lines.push('', '⛏️ *Material*')
        for (const id of listMaterial) {
          const it = ITEM_BY_ID[id]
          lines.push(`• *${it.nama}* ×${rec.item[id].jumlah}`)
          if (id === KRISTAL_ID) lines.push('   Untuk upgrade item alat (*.rpg upgradeitem*)')
          else if (id === MATERIAL_ID) lines.push('   Untuk upgrade level & bintang fumo')
        }
        const batasMaterial = cfg().materialHarian
        if (batasMaterial > 0) {
          const mh = rec.materialHarian && rec.materialHarian.tanggal === hariIni() ? rec.materialHarian.jumlah : 0
          lines.push(`_${ITEM_BY_ID[MATERIAL_ID].nama} hari ini: ${mh}/${batasMaterial} (reset besok)._`)
        }
      }
    }
    const terpasangTim = (rec.timItem || []).map((id) => ITEM_BY_ID[id]).filter(Boolean)
    lines.push('', `🎒 *Item tim terpasang (${terpasangTim.length}/${cfg().timItemMaks})*`)
    if (terpasangTim.length) {
      for (const it of terpasangTim) lines.push(`• ${it.nama}`)
    } else {
      lines.push('_Belum ada._')
    }
    const pakai = []
    for (const [nama, st] of Object.entries(rec.fumo)) {
      const list = itemPasangFumo(st, rec)
      if (!list.length) continue
      pakai.push(`• *${nama}*`)
      for (const it of list) pakai.push(`   ${labelItemPasang(it)}`)
    }
    if (pakai.length) lines.push('', '🧸 *Item terpasang*', ...pakai)
    lines.push('', '🛠️ *Perintah item*')
    lines.push('• *.rpg pasang <slot> <item> <fumo>* — pasang item')
    lines.push('• *.rpg lepas <slot> <fumo>* — lepas item')
    lines.push('• *.rpg item auto* — pasang item otomatis ke fumo tim')
    lines.push('• *.rpg pakai <item> <fumo...>* — pakai item (bisa banyak fumo / all = fumo tim)')
    lines.push('• *.rpg upgradeitem <item> [salinan]* — naikkan level satu salinan')
    lines.push('• *.rpg tim pasang <item>* — pasang item tim')
    lines.push('• *.rpg tim lepas <item>* — lepas item tim')
    lines.push('• *.rpg stat <fumo>* — lihat stat satu fumo')
    return lines.join('\n')
  }

  // ----- Perintah -----
  async function cmdUtama(c) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const { rec, baru } = recOf(p.me.key)
    if (baru) persist()
    try {
      const data = dataKartu(p.me, rec)
      data.foto = await fotoProfil(c, p.me)
      const { png, terpotong } = await buatKartuRpg(data)
      return await c.send({ image: png, caption: captionKartu(data, terpotong) }, { quoted: c.msg })
    } catch (e) {
      // Gambar gagal dibuat/dikirim: tetap balas status versi teks seperti biasa
      api.log(`⚠️ .rpg: kartu gambar gagal, kirim teks: ${e.message}`)
      return c.reply(statusText(p.me, rec))
    }
  }

  // ----- Kartu gambar .rpg (tata letak di ./kartu.js; sumber data sama dengan statusText) -----
  function dataKartu(me, rec) {
    const v = cfg()
    const tim = rec.tim.map((n) => {
      const st = rec.fumo[n]
      const staminaMaks = st ? staminaMaksFumoOf(st) : v.staminaMaks
      return {
        nama: n,
        tier: FUMO[n]?.tier,
        level: st?.level || 1,
        bintang: Math.max(1, Math.min(BINTANG_MAKS, st?.bintang || 1)),
        bintangMaks: BINTANG_MAKS,
        hp: st ? hpSekarang(st) : 100,
        stamina: st ? staminaSekarang(st) : v.staminaMaks,
        staminaMaks,
      }
    })
    return {
      bot: core.BOT_NAME,
      nama: me.rec.nama || 'Pemain',
      level: rec.rpgLevel,
      xp: rec.rpgXp,
      xpButuh: xpRpgButuh(rec.rpgLevel),
      koin: rec.koin,
      timMaks: v.timMaks,
      tim,
      power: tim.length ? totalTim(rec, rec.tim) : null,
      skill: skillAktif(rec.tim).map((s) => s.nama),
      item: (rec.timItem || []).map((id) => ITEM_BY_ID[id]).filter(Boolean).map((it) => it.nama),
      itemMaks: v.timItemMaks,
      hadiah: hadiahLevelRpg(rec.rpgLevel + 1),
    }
  }

  // Caption melengkapi yang tidak tampil utuh di gambar
  function captionKartu(data, terpotong) {
    const baris = [`⚔️ *Fumo RPG — ${data.nama}*`]
    if (terpotong.tim) for (const f of data.tim.slice(6)) baris.push(`▸ ${f.nama} · Lv ${f.level} ⭐${f.bintang} · ⚡ ${f.stamina}/${f.staminaMaks} · ❤️ ${f.hp}%`)
    if (terpotong.skill) baris.push(`✨ Skill: ${data.skill.join(', ')}`)
    if (terpotong.item) baris.push(`🎒 Item tim: ${data.item.join(', ')}`)
    baris.push('Detail satu fumo: *.rpg stat <nama>*', 'Daftar perintah: *.rpg bantuan*')
    return baris.join('\n')
  }

  // Foto profil WhatsApp pemain (null = tidak ada/tidak bisa diambil, kartu memakai siluet)
  async function fotoProfil(c, me) {
    const { fetchImageBuffer, withTimeout } = core
    const k = c.msg?.key || {}
    let jids = k.fromMe ? [c.sock?.user?.id, c.sock?.user?.lid] : [k.participant, k.participantAlt, ...(c.isGroup ? [] : [k.remoteJid, k.remoteJidAlt])]
    jids = jids.filter(Boolean).map((j) => String(j).replace(/:\d+@/, '@'))
    if (me.rec.nomor) jids.push(`${me.rec.nomor}@s.whatsapp.net`)
    jids.push(...(me.rec.ids || []).filter((id) => id !== me.rec.nomor).map((id) => `${id}@lid`))
    for (const j of [...new Set(jids)].slice(0, 4)) {
      try {
        const url = await withTimeout(c.sock.profilePictureUrl(j, 'image'), 8000, 'Ambil foto profil')
        if (url) return await withTimeout(fetchImageBuffer(url), 15000, 'Unduh foto profil')
      } catch {}
    }
    return null
  }

  async function cmdBantuan(c) {
    return c.reply(bantuanText())
  }

  async function cmdStat(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const { rec, baru } = recOf(me.key)
    if (baru) persist()
    const q = String(rest || '').trim()
    if (!q) return c.reply(statListText(rec, owned))
    const f = cariFumo(owned, q)
    if (f.error) return c.reply(fumoErr(f))
    return c.reply(statText(rec, owned, f.name))
  }

  async function cmdTim(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const raw = String(rest || '').replace(/,/g, ' ').trim()
    const { rec, baru } = recOf(me.key)
    if (baru) persist()
    if (!raw) return c.reply(timText(rec, owned))
    const maks = cfg().timMaks
    const toks = raw.split(/\s+/).filter(Boolean)
    const sub = toks[0].toLowerCase()
    if (sub === 'kosong' && toks.length === 1) {
      rec.tim = []
      persist()
      return c.reply(`✅ Tim dikosongkan.\n\n${timText(rec, owned)}`)
    }
    if (sub === 'auto' && toks.length === 1) {
      const tim = timAuto(owned)
      if (!tim) return c.reply('❌ Belum punya fumo. Tarik *.gacha* dulu.')
      rec.tim = tim
      persist()
      const sk = skillAktif(tim)
      return c.reply(`✅ Tim otomatis disusun (fumo terkuat, level tidak dihitung)${sk.length ? ` + kombinasi: ${sk.map((s) => s.nama).join(', ')}` : ''}.\n\n${timText(rec, owned)}`)
    }
    if (sub === 'pasang') {
      const q = toks.slice(1).join(' ').trim()
      if (!q) return c.reply('🎒 Gunakan: *.rpg tim pasang <nama item>*\nContoh: .rpg tim pasang Hourai Elixir')
      const hit = cocokItem(q, ITEMS.filter((it) => jenisItem(it) === 'tim'))
      if (hit.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${hit.list.join(', ')}?`)
      if (hit.error) return c.reply('❌ Item tim tidak dikenal. Cek *.rpg store*.')
      const it = hit.item
      if (!rec.item[it.id] || rec.item[it.id].jumlah < 1) return c.reply(`❌ Kamu belum punya *${it.nama}*. Beli di *.rpg store*.`)
      rec.timItem = rec.timItem || []
      if (rec.timItem.includes(it.id)) return c.reply(`ℹ️ *${it.nama}* sudah terpasang di tim.`)
      const batas = Math.max(0, cfg().timItemMaks)
      if (rec.timItem.length >= batas) return c.reply(`❌ Item tim sudah penuh (maks ${batas}). Lepas dulu: *.rpg tim lepas <item>*.`)
      const bentrok = rec.timItem.map((id) => ITEM_BY_ID[id]).find((x) => x && x.jenisTim === it.jenisTim)
      if (bentrok) return c.reply(`❌ Tidak bisa: *${it.nama}* sejenis _(${it.jenisTim})_ dengan *${bentrok.nama}* yang sudah terpasang. Item tim harus beda jenis.`)
      rec.timItem.push(it.id)
      persist()
      return c.reply(`✅ *${it.nama}* dipasang sebagai item tim.\n_${it.deskripsi}_\n⚠️ Sekali pakai: habis setelah 1 battle.\n\n${timText(rec, owned)}`)
    }
    if (sub === 'lepas') {
      const q = toks.slice(1).join(' ').trim()
      if (!q) return c.reply('🎒 Gunakan: *.rpg tim lepas <nama item>*\nContoh: .rpg tim lepas Hourai Elixir')
      const terpasang = (rec.timItem || []).map((id) => ITEM_BY_ID[id]).filter(Boolean)
      const hit = cocokItem(q, terpasang)
      if (hit.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${hit.list.join(', ')}?`)
      if (hit.error) return c.reply('❌ Item itu tidak terpasang di tim. Lihat *.rpg tim*.')
      const it = hit.item
      rec.timItem = (rec.timItem || []).filter((id) => id !== it.id)
      persist()
      return c.reply(`✅ *${it.nama}* dilepas dari item tim.\n\n${timText(rec, owned)}`)
    }
    if (sub === 'keluar') {
      const q = toks.slice(1)
      if (!q.length) return c.reply('🧸 Gunakan: *.rpg tim keluar <nama...>*\nContoh: .rpg tim keluar Reimu Marisa')
      const keluar = []
      for (const tok of q) {
        const f = cariFumo(owned, tok)
        if (f.error) return c.reply(fumoErr(f))
        if (!rec.tim.includes(f.name)) return c.reply(`ℹ️ *${f.name}* tidak ada di tim.`)
        if (keluar.includes(f.name)) return c.reply(`❌ *${f.name}* ditulis dua kali.`)
        keluar.push(f.name)
      }
      rec.tim = rec.tim.filter((n) => !keluar.includes(n))
      persist()
      return c.reply(`✅ ${keluar.map((n) => `*${n}*`).join(', ')} dikeluarkan dari tim.\n\n${timText(rec, owned)}`)
    }
    // Tambah fumo ke tim tanpa mereset tim lama.
    const baruMasuk = []
    for (const tok of toks) {
      const f = cariFumo(owned, tok)
      if (f.error) return c.reply(fumoErr(f))
      if (rec.tim.includes(f.name) || baruMasuk.includes(f.name)) continue
      baruMasuk.push(f.name)
    }
    if (!baruMasuk.length) return c.reply(`ℹ️ Semua fumo itu sudah ada di tim.\n\n${timText(rec, owned)}`)
    if (rec.tim.length + baruMasuk.length > maks) {
      return c.reply(`❌ Tim penuh (maks ${maks} fumo, sekarang ${rec.tim.length}).\nKeluarkan dulu: *.rpg tim keluar <nama>* atau kosongkan: *.rpg tim kosong*.`)
    }
    rec.tim = [...rec.tim, ...baruMasuk]
    persist()
    return c.reply(`✅ ${baruMasuk.map((n) => `*${n}*`).join(', ')} masuk tim.\n\n${timText(rec, owned)}`)
  }

  async function cmdTukar(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const v = cfg()
    const tok = String(rest || '').split(/\s+/).filter(Boolean)[0] || ''
    if (!tok) return c.reply(`💱 Gunakan: *.rpg tukar <jumlah>* (beli RPG Coin dengan wallet)\nHarga beli: 1 RPG Coin = ${api.rp(v.hargaCoin)}\nContoh: .rpg tukar 10\n\nJual coin: *.rpg jual <jumlah>* (1 🪙 = ${api.rp(v.hargaJualCoin)})`)
    if (!/^\d+$/.test(tok)) return c.reply('❌ Jumlah RPG Coin harus angka bulat positif.')
    const jumlah = Number(tok)
    if (!Number.isSafeInteger(jumlah) || jumlah < 1 || jumlah > 1e7) return c.reply('❌ Jumlah RPG Coin tidak valid.')
    const biaya = jumlah * v.hargaCoin
    if (!Number.isSafeInteger(biaya)) return c.reply('❌ Jumlah terlalu besar.')
    if (me.rec.wallet < biaya) return c.reply(`❌ Saldo tidak cukup. ${jumlah} RPG Coin butuh ${api.rp(biaya)}, saldo kamu ${api.rp(me.rec.wallet)}.`)
    const teks = `💱 *TUKAR RPG COIN*\n${THIN}\nTukar *${jumlah} RPG Coin* dengan *${api.rp(biaya)}* dari walletmu?\n\nBalas pesan ini dengan angka:\n1 — Lanjut tukar\n2 — Batal\n(berlaku 1 menit)`
    return core.gameAsk(c, 'rpg', { userKey: me.key, jumlah }, teks)
  }

  // .rpg jual <jumlah> — jual RPG Coin balik ke wallet (konfirmasi balas angka lewat gameAsk tipe rpg).
  async function cmdJual(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const v = cfg()
    const tok = String(rest || '').split(/\s+/).filter(Boolean)[0] || ''
    if (!tok) return c.reply(`💱 Gunakan: *.rpg jual <jumlah>*\nHarga jual: 1 RPG Coin = ${api.rp(v.hargaJualCoin)}\nContoh: .rpg jual 10`)
    if (!/^\d+$/.test(tok)) return c.reply('❌ Jumlah RPG Coin harus angka bulat positif.')
    const jumlah = Number(tok)
    if (!Number.isSafeInteger(jumlah) || jumlah < 1 || jumlah > 1e7) return c.reply('❌ Jumlah RPG Coin tidak valid.')
    const total = jumlah * v.hargaJualCoin
    if (!Number.isSafeInteger(total) || total <= 0) return c.reply('❌ Jumlah terlalu besar.')
    const { rec } = recOf(me.key)
    if (rec.koin < jumlah) return c.reply(`❌ RPG Coin tidak cukup. Kamu punya ${rec.koin} 🪙, ingin menjual ${jumlah} 🪙.`)
    const teks = `💱 *JUAL RPG COIN*\n${THIN}\nJual *${jumlah} RPG Coin* jadi *${api.rp(total)}* ke walletmu?\n\nBalas pesan ini dengan angka:\n1 — Lanjut jual\n2 — Batal\n(berlaku 1 menit)`
    return core.gameAsk(c, 'rpg', { userKey: me.key, jumlah, arah: 'jual' }, teks)
  }

  // Dipanggil dari modul/_inti/balasan.js setelah pemain memilih 1 (lanjut).
  async function rpgGo(c, d, jumlahArg) {
    const key = d && d.userKey
    if (!key) return c.reply('❌ Data pemain tidak ditemukan.')
    const recUser = api.userData[key]
    if (!recUser) return c.reply('❌ Data pemain tidak ditemukan.')
    if (api.judolGet(key)?.sudahmati) return c.reply(DEAD)
    const v = cfg()
    const jumlah = Math.floor(Number(jumlahArg ?? d.jumlah))
    if (!Number.isSafeInteger(jumlah) || jumlah < 1 || jumlah > 1e7) return c.reply('❌ Jumlah RPG Coin tidak valid.')
    if (d?.arah === 'jual') {
      const total = jumlah * v.hargaJualCoin
      if (!Number.isSafeInteger(total) || total <= 0) return c.reply('❌ Jumlah terlalu besar.')
      const { rec } = recOf(key)
      if (rec.koin < jumlah) return c.reply(`❌ RPG Coin tidak cukup. Kamu punya ${rec.koin} 🪙, ingin menjual ${jumlah} 🪙.`)
      const batas = Number(api.WALLET_MAX) || Number.MAX_SAFE_INTEGER
      if (recUser.wallet + total > batas) return c.reply('❌ Wallet penuh. Jual lebih sedikit atau kosongkan dulu.')
      rec.koin -= jumlah
      recUser.wallet += total
      api.userSave()
      persist()
      api.log(`⚔️ .rpg jual ${key} -${jumlah} coin (+${total} wallet)`)
      return c.reply(`✅ *JUAL BERHASIL*\n${THIN}\n🪙 -${jumlah} RPG Coin\n💸 Diterima: ${api.rp(total)}\n💰 Saldo: ${api.rp(recUser.wallet)}\n🪙 RPG Coin: ${rec.koin}`)
    }
    const biaya = jumlah * v.hargaCoin
    if (!Number.isSafeInteger(biaya)) return c.reply('❌ Jumlah terlalu besar.')
    if (recUser.wallet < biaya) return c.reply(`❌ Saldo tidak cukup. ${jumlah} RPG Coin butuh ${api.rp(biaya)}, saldo kamu ${api.rp(recUser.wallet)}.`)
    // Tidak ada await dari cek saldo sampai data diubah, jadi dua konfirmasi bersamaan tidak bisa lolos keduanya.
    const { rec } = recOf(key)
    recUser.wallet -= biaya
    rec.koin = Math.min(MAX_KOIN, rec.koin + jumlah)
    api.userSave()
    persist()
    api.log(`⚔️ .rpg tukar ${key} +${jumlah} coin (-${biaya} wallet)`)
    return c.reply(`✅ *TUKAR BERHASIL*\n${THIN}\n🪙 +${jumlah} RPG Coin\n💸 Biaya: ${api.rp(biaya)}\n💰 Saldo: ${api.rp(recUser.wallet)}\n🪙 RPG Coin: ${rec.koin}`)
  }

  // Inti pembelian toko: <nomor|nama> [jumlah]; dipakai .rpg store beli/buy dan .rpg beli.
  async function beliItem(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const toks = String(rest || '').trim().split(/\s+/).filter(Boolean)
    const toko = daftarToko()
    if (!toks.length) {
      return c.reply(`🛒 Gunakan: *.rpg store beli <nomor|nama> [jumlah]* (alias *.rpg store buy*) atau *.rpg beli <nomor|nama> [jumlah]*\nContoh: .rpg beli 1 2\nLihat katalog bernomor: *.rpg store*`)
    }
    let qty = 1
    if (toks.length > 1 && /^\d+$/.test(toks[toks.length - 1])) qty = Number(toks.pop())
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return c.reply('❌ Jumlah item harus 1-99.')
    const q = toks.join(' ')
    let it = null
    const nomorTok = /^#?(\d+)$/.exec(q)
    if (nomorTok) {
      it = toko[Number(nomorTok[1]) - 1] || null
      if (!it) return c.reply(`❌ Nomor item tidak ada. Pilih 1-${toko.length} (lihat *.rpg store*).`)
    } else {
      const hit = cocokItem(q, toko)
      if (hit.error) return c.reply(itemErr(hit))
      it = hit.item
    }
    const biaya = it.harga * qty
    const { rec, baru } = recOf(me.key)
    if (jenisItem(it) === 'alat' && jumlahItem(rec, it.id) + qty > ITEM_SALINAN_MAKS) {
      return c.reply(`❌ Tas *${it.nama}* penuh (maks ${ITEM_SALINAN_MAKS} salinan).`)
    }
    if (rec.koin < biaya) return c.reply(`❌ RPG Coin tidak cukup. *${it.nama}* ×${qty} butuh ${biaya} 🪙, kamu punya ${rec.koin} 🪙.`)
    rec.koin -= biaya
    tambahItemKeTas(rec, it.id, qty)
    persist()
    api.log(`⚔️ .rpg beli ${me.key} ${it.id} x${qty} (-${biaya} coin)${baru ? ' (pemain baru)' : ''}`)
    const nomor = toko.indexOf(it) + 1
    const infoSalinan = jenisItem(it) === 'alat' ? '\n   Salinan baru Lv 1.' : ''
    return c.reply(`✅ *PEMBELIAN BERHASIL*\n${THIN}\n🎒 *${it.nama}* (#${nomor}) ×${qty} masuk tas.${infoSalinan}\n💸 Biaya: ${biaya} 🪙\n🪙 Sisa RPG Coin: ${rec.koin}\nLihat tas: *.rpg item*`)
  }

  async function cmdStore(c, rest) {
    const toks = String(rest || '').trim().split(/\s+/).filter(Boolean)
    if (!toks.length) return c.reply(storeText())
    const sub = toks[0].toLowerCase()
    if (sub !== 'beli' && sub !== 'buy') {
      return c.reply('🛒 Gunakan: *.rpg store* untuk katalog bernomor, atau *.rpg store beli <nomor|nama> [jumlah]* (alias *.rpg store buy*, bisa juga *.rpg beli ...*).')
    }
    return beliItem(c, toks.slice(1).join(' '))
  }

  async function cmdBeli(c, rest) {
    return beliItem(c, rest)
  }

  async function cmdItem(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const { rec, baru } = recOf(me.key)
    if (baru) persist()
    if (String(rest || '').trim().toLowerCase() === 'auto') {
      const owned = koleksiOf(me.key)
      if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
      const tim = timSiap(me.key, rec)
      if (!tim) return c.reply('🧸 Tim belum diatur atau fumo tim tidak ada di koleksimu. Atur dulu: *.rpg tim <nama>*')
      const ids = autoItem(rec, tim)
      persist()
      if (!ids.length) return c.reply('🎒 Belum punya item untuk dipasang. Beli di *.rpg store*.')
      const lines = ['✅ *ITEM OTOMATIS DIPASANG*', THIN]
      for (const n of tim) {
        const st = rec.fumo[n]
        const pasang = itemPasangFumo(st, rec)
        lines.push(`• *${n}*`)
        if (pasang.length) {
          for (const it of pasang) lines.push(`   ${labelItemPasang(it)}`)
        } else {
          lines.push('   _tidak ada item_')
        }
      }
      lines.push('', 'Item terbaik yang dimiliki dipasang ke tiap fumo tim.')
      lines.push('Lihat: *.rpg tim*')
      return c.reply(lines.join('\n'))
    }
    return c.reply(itemText(rec))
  }

  async function cmdPasang(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const toks = String(rest || '').split(/\s+/).filter(Boolean)
    if (toks.length < 3) return c.reply(`🎒 Gunakan: *.rpg pasang <slot> <item> <fumo>*\nContoh: .rpg pasang senjata Ofuda Kayu Reimu\nSlot: ${SLOTS.map((s) => s.id).join(', ')}`)
    const slot = cariSlot(toks[0])
    if (!slot) return c.reply(`❌ Slot tidak dikenal. Slot: ${SLOTS.map((s) => s.id).join(', ')}.`)
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const f = cariFumo(owned, toks[toks.length - 1])
    if (f.error) return c.reply(fumoErr(f))
    const itemQ = toks.slice(1, -1).join(' ')
    const hit = cocokItem(itemQ, ITEMS.filter((it) => it.slot === slot.id))
    if (hit.error) return c.reply(itemErr(hit, slot.nama))
    const it = hit.item
    const { rec } = recOf(me.key)
    const inv = rec.item[it.id]
    if (!inv || inv.jumlah < 1) return c.reply(`❌ Kamu belum punya *${it.nama}*. Beli di *.rpg store*.`)
    const st = ensureFumo(rec, f.name)
    if (!isObj(st.pakai)) st.pakai = pakaiKosong()
    if (!isObj(st.pakaiSalinan)) st.pakaiSalinan = salinanKosong()
    const prev = st.pakai[slot.id]
    const prevIdx = intOf(st.pakaiSalinan[slot.id], 1, ITEM_SALINAN_MAKS, 1)
    const pilih = salinanTerbaik(it, rec, { nama: f.name, sid: slot.id })
    if (!pilih) {
      return c.reply(`❌ Semua salinan *${it.nama}* (${levelsOf(rec, it.id).length}) sedang dipakai fumo lain. Lepas dulu atau beli lagi.`)
    }
    if (prev === it.id && prevIdx === pilih.idx) {
      return c.reply(`ℹ️ *${f.name}* sudah memakai *${it.nama}* salinan #${pilih.idx} (Lv ${pilih.level}) di slot ${slot.nama}.`)
    }
    st.pakai[slot.id] = it.id
    st.pakaiSalinan[slot.id] = pilih.idx
    persist()
    const infoPrev = prev === it.id && prevIdx !== pilih.idx
      ? ` (ganti dari salinan #${prevIdx})`
      : (prev && prev !== it.id ? ` (menggantikan ${ITEM_BY_ID[prev]?.nama || prev})` : '')
    return c.reply(`✅ *${f.name}* memasang *${it.nama}* salinan #${pilih.idx} (Lv ${pilih.level}) di slot ${slot.nama}${infoPrev}.\n✨ Efek item: ${teksEfek(efekTotal(it, pilih.level))}`)
  }

  async function cmdLepas(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const toks = String(rest || '').split(/\s+/).filter(Boolean)
    if (toks.length < 2) return c.reply(`🎒 Gunakan: *.rpg lepas <slot> <fumo>*\nContoh: .rpg lepas senjata Reimu`)
    const slot = cariSlot(toks[0])
    if (!slot) return c.reply(`❌ Slot tidak dikenal. Slot: ${SLOTS.map((s) => s.id).join(', ')}.`)
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const f = cariFumo(owned, toks.slice(1).join(' '))
    if (f.error) return c.reply(fumoErr(f))
    const { rec } = recOf(me.key)
    const st = rec.fumo[f.name]
    const cur = st?.pakai?.[slot.id]
    if (!cur || !ITEM_BY_ID[cur]) return c.reply(`ℹ️ *${f.name}* tidak memakai item di slot ${slot.nama}.`)
    st.pakai[slot.id] = null
    if (st.pakaiSalinan) st.pakaiSalinan[slot.id] = 1
    persist()
    return c.reply(`✅ *${ITEM_BY_ID[cur].nama}* dilepas dari *${f.name}* (slot ${slot.nama}). Item tetap ada di tas.`)
  }

  async function cmdPakai(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const { rec } = recOf(me.key)
    const itemPakai = ITEMS.filter((it) => jenisItem(it) === 'pakai')
    const usagePakai = `🍌 Gunakan: *.rpg pakai <item> <fumo...>*\nContoh: .rpg pakai Nazrin's Cheese Banana Reimu Marisa\nBisa beberapa fumo sekaligus (pisah spasi/koma) atau *all* untuk semua fumo di tim.\nSatu item dipakai per fumo (maks HP 100%, stamina maks).`
    const raw = String(rest || '').replace(/,/g, ' ').trim()
    if (!raw) return c.reply(usagePakai)
    if (cocokItem(raw, itemPakai).item) return c.reply(usagePakai)
    // Cari batas nama item: coba awalan terpanjang lalu makin pendek sampai cocok sebagian/satu item.
    const kata = raw.split(/\s+/).filter(Boolean)
    let it = null
    let sisaKata = null
    for (let i = kata.length - 1; i >= 1; i--) {
      const hit = cocokItem(kata.slice(0, i).join(' '), itemPakai)
      if (hit.item) { it = hit.item; sisaKata = kata.slice(i); break }
      if (hit.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${hit.list.join(', ')}?`)
    }
    if (!it) {
      if (kata.length < 2) return c.reply(usagePakai)
      const hit = cocokItem(kata.slice(0, -1).join(' '), itemPakai)
      if (hit.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${hit.list.join(', ')}?`)
      return c.reply('❌ Item pakai tidak dikenal. Cek *.rpg store*.')
    }
    const q = sisaKata.join(' ').replace(/,/g, ' ').trim()
    if (!q) return c.reply(usagePakai)
    const inv = rec.item[it.id]
    if (!inv || inv.jumlah < 1) return c.reply(`❌ Kamu belum punya *${it.nama}*. Beli di *.rpg store*.`)
    let target = []
    if (q.toLowerCase() === 'all') {
      // all = hanya fumo yang sedang ada di tim & masih dimiliki.
      const tim = (rec.tim || []).filter((n) => FUMO[n] && (owned[n] || 0) > 0)
      if (!tim.length) {
        if ((rec.tim || []).length) return c.reply('❌ Fumo di tim sudah tidak dimiliki. Susun ulang tim: *.rpg tim auto*.')
        return c.reply('❌ Tim masih kosong. Susun tim dulu: *.rpg tim <nama>* atau *.rpg tim auto*.')
      }
      target = tim
    } else {
      for (const tok of q.split(/\s+/).filter(Boolean)) {
        const f = cariFumo(owned, tok)
        if (f.error) return c.reply(fumoErr(f))
        if (target.includes(f.name)) return c.reply(`❌ *${f.name}* ditulis dua kali.`)
        target.push(f.name)
      }
    }
    const now = Date.now()
    const rencana = []
    const penuh = []
    for (const nama of target) {
      const ada = rec.fumo[nama]
      const st = ada || { level: 1, bintang: 1, pakai: pakaiKosong() }
      const stMaks = staminaMaksFumoOf(st)
      const sebelumHp = ada ? hpSekarang(st, now) : 100
      const sebelumStam = ada ? staminaSekarang(st, now) : stMaks
      const hpKurang = it.pulihHp > 0 && sebelumHp < 100
      const stamKurang = it.pulihStamina > 0 && sebelumStam < stMaks
      if (!hpKurang && !stamKurang) { penuh.push(nama); continue }
      rencana.push({ nama, st, ada, sebelumHp, sebelumStam, hpKurang, stamKurang })
    }
    if (!rencana.length) {
      if (target.length === 1) {
        const nama = target[0]
        const st = rec.fumo[nama]
        const hp = st ? hpSekarang(st, now) : 100
        const stMaks = st ? staminaMaksFumoOf(st) : V().rpg_stamina_maks
        const stm = st ? staminaSekarang(st, now) : stMaks
        if (it.pulihHp > 0 && it.pulihStamina > 0) return c.reply(`❤️ HP & ⚡ stamina *${nama}* sudah penuh (❤️${hp}% · ⚡${stm}/${stMaks}).`)
        if (it.pulihStamina > 0) return c.reply(`⚡ Stamina *${nama}* sudah penuh (${stm}/${stMaks}).`)
        return c.reply(`❤️ HP *${nama}* sudah penuh (100%).`)
      }
      const label = it.pulihStamina > 0 && !(it.pulihHp > 0) ? '⚡ Stamina' : (it.pulihHp > 0 && it.pulihStamina > 0 ? '❤️ HP & ⚡ stamina' : '❤️ HP')
      return c.reply(`ℹ️ ${label} semua fumo target sudah penuh${penuh.length ? ` (*${penuh.join('*, *')}*)` : ''}.`)
    }
    if (inv.jumlah < rencana.length) {
      return c.reply(`❌ *${it.nama}* kurang: butuh ${rencana.length} untuk ${rencana.map((r) => `*${r.nama}*`).join(', ')}, kamu punya ${inv.jumlah}.\nTarget yang perlu dipulihkan: ${rencana.map((r) => r.nama).join(', ')}`)
    }
    const hasil = []
    for (const r of rencana) {
      const st = r.ada ? r.st : ensureFumo(rec, r.nama)
      const baris = { nama: r.nama, hp0: r.sebelumHp, hp1: r.sebelumHp, stam0: r.sebelumStam, stam1: r.sebelumStam }
      if (r.ada) {
        // Waktu pulih bertahap tidak boleh melompati waktu sekarang saat nilai diubah.
        hpSekarang(st, now)
        staminaSekarang(st, now)
      }
      if (r.hpKurang) {
        baris.hp1 = Math.min(100, r.sebelumHp + it.pulihHp)
        setHp(st, baris.hp1, now)
      }
      if (r.stamKurang) {
        baris.stam1 = Math.min(staminaMaksFumoOf(st), r.sebelumStam + it.pulihStamina)
        setStamina(st, baris.stam1, now)
      }
      hasil.push(baris)
    }
    inv.jumlah -= hasil.length
    if (inv.jumlah <= 0) delete rec.item[it.id]
    persist()
    const sisa = Math.max(0, inv.jumlah)
    api.log(`⚔️ .rpg pakai ${me.key} ${it.id} x${hasil.length} -> ${hasil.map((h) => `${h.nama} hp ${h.hp0}%->${h.hp1}% stam ${h.stam0}->${h.stam1}`).join(', ')}`)
    const lines = hasil.length === 1
      ? [`🍌 *${hasil[0].nama}* memakai *${it.nama}*.`]
      : [`🍌 *${it.nama}* dipakai ke ${hasil.length} fumo.`]
    for (const h of hasil) {
      const ef = []
      if (it.pulihHp > 0) ef.push(`❤️ HP: ${h.hp0}% → ${h.hp1}%${h.hp1 > h.hp0 ? ` (+${h.hp1 - h.hp0}%)` : ''}`)
      if (it.pulihStamina > 0) ef.push(`⚡ Stamina: ${h.stam0} → ${h.stam1}${h.stam1 > h.stam0 ? ` (+${h.stam1 - h.stam0})` : ''}`)
      if (hasil.length === 1) lines.push(...ef)
      else lines.push(`• *${h.nama}* — ${ef.join(' · ')}`)
    }
    if (penuh.length) lines.push(`ℹ️ Dilewati (sudah penuh): ${penuh.map((n) => `*${n}*`).join(', ')}`)
    lines.push(`🎒 Sisa *${it.nama}*: ${sisa}`)
    return c.reply(lines.join('\n'))
  }

  // Upgrade satu salinan item alat: butuh Kristal Youkai + RPG Coin, naik tajam tiap level.
  // Salinan dipilih lewat nomor (1..jumlah); tanpa nomor = salinan terkuat yang belum maksimal.
  async function cmdUpgradeItem(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const raw = String(rest || '').trim()
    if (!raw) {
      return c.reply(`🎒 Gunakan: *.rpg upgradeitem <nama item> [nomor salinan]*\nContoh: .rpg upgradeitem Ofuda Kayu\nAtau pilih salinan: .rpg upgradeitem Bulu Phoenix 2\nButuh *${ITEM_BY_ID[KRISTAL_ID].nama}* + RPG Coin.`)
    }
    const parts = raw.split(/\s+/).filter(Boolean)
    let pilih = null
    if (parts.length > 1 && /^\d+$/.test(parts[parts.length - 1])) pilih = Number(parts.pop())
    const q = parts.join(' ')
    const { rec, baru } = recOf(me.key)
    if (baru) persist()
    const alat = ITEMS.filter((it) => jenisItem(it) === 'alat')
    const milik = alat.filter((it) => rec.item[it.id]?.jumlah > 0)
    const hit = cocokItem(q, milik)
    if (hit.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${hit.list.join(', ')}?`)
    if (hit.error) {
      const known = cocokItem(q, ITEMS)
      if (known.item && jenisItem(known.item) !== 'alat') return c.reply(`❌ *${known.item.nama}* tidak bisa diupgrade (hanya item alat fumo).`)
      if (known.item) return c.reply(`❌ Kamu belum punya *${known.item.nama}*. Beli di *.rpg store*.`)
      if (known.error === 'ambigu') return c.reply(`❓ Nama item kurang jelas: ${known.list.join(', ')}?`)
      return c.reply('❌ Item tidak dikenal. Cek tas di *.rpg item* atau katalog *.rpg store*.')
    }
    const it = hit.item
    const inv = rec.item[it.id]
    const levels = levelsOf(rec, it.id)
    const maks = cfg().itemLevelMaks
    if (!levels.length) return c.reply(`❌ Kamu belum punya *${it.nama}*. Beli di *.rpg store*.`)
    if (levels.every((lv) => lv >= maks)) return c.reply(`✨ Semua salinan *${it.nama}* sudah level maksimal (${maks}).`)
    let idx = 0
    if (pilih !== null) {
      if (!Number.isInteger(pilih) || pilih < 1 || pilih > levels.length) {
        return c.reply(`❌ Nomor salinan tidak ada. *${it.nama}* punya ${levels.length} salinan (pilih 1-${levels.length}).`)
      }
      if (levels[pilih - 1] >= maks) return c.reply(`✨ Salinan #${pilih} *${it.nama}* sudah level maksimal (${maks}).`)
      idx = pilih
    } else {
      let lvTerbaik = -1
      for (let i = 0; i < levels.length; i++) {
        if (levels[i] >= maks) continue
        if (levels[i] > lvTerbaik) { lvTerbaik = levels[i]; idx = i + 1 }
      }
      if (!idx) return c.reply(`✨ Semua salinan *${it.nama}* sudah level maksimal (${maks}).`)
    }
    const lv = levels[idx - 1]
    const biaya = biayaUpgradeItem(it, lv)
    const butuhKristal = biayaMaterialUpgradeItem(lv)
    const namaKristal = ITEM_BY_ID[KRISTAL_ID].nama
    const punyaKristal = jumlahItem(rec, KRISTAL_ID)
    if (punyaKristal < butuhKristal) {
      return c.reply(`❌ Material kurang. Upgrade *${it.nama}* salinan #${idx} Lv ${lv} → ${lv + 1} butuh ${butuhKristal} 💎 *${namaKristal}*, kamu punya ${punyaKristal}.\nDapatkan dari *.rpg petualangan* (drop langka).`)
    }
    if (rec.koin < biaya) {
      return c.reply(`❌ RPG Coin tidak cukup. Upgrade *${it.nama}* salinan #${idx} Lv ${lv} → ${lv + 1} butuh ${biaya} 🪙, kamu punya ${rec.koin} 🪙.`)
    }
    if (!pakaiItemStok(rec, KRISTAL_ID, butuhKristal)) {
      return c.reply(`❌ Gagal memakai material *${namaKristal}*. Coba lagi.`)
    }
    rec.koin -= biaya
    levels[idx - 1] = lv + 1
    inv.level = Math.max(...levels)
    persist()
    api.log(`⚔️ .rpg upgradeitem ${me.key} ${it.id} #${idx} -> Lv ${lv + 1} (-${biaya} coin, -${butuhKristal} kristal)`)
    return c.reply(`✅ *${it.nama}* salinan #${idx} naik ke *Lv ${lv + 1}*!\n💎 ${namaKristal}: -${butuhKristal}\n   Sisa material: ${jumlahItem(rec, KRISTAL_ID)}\n💸 Biaya: ${biaya} 🪙\n   Sisa RPG Coin: ${rec.koin}\n✨ Efek salinan ini: ${teksEfek(efekTotal(it, lv + 1))}\n📦 Salinan: ${levels.map((x, i) => `#${i + 1} Lv ${x}`).join(' · ')}`)
  }

  async function cmdUpgrade(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const q = String(rest || '').trim()
    if (!q) return c.reply(`🧸 Gunakan: *.rpg upgrade <nama fumo>*\nContoh: .rpg upgrade Reimu\nButuh material *${ITEM_BY_ID[MATERIAL_ID].nama}* + RPG Coin.`)
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const f = cariFumo(owned, q)
    if (f.error) {
      if (f.error === 'belum') return c.reply(`❌ Kamu belum punya fumo *${f.name}*.`)
      return c.reply(fumoErr(f))
    }
    const { rec } = recOf(me.key)
    const st = ensureFumo(rec, f.name)
    const maks = cfg().fumoLevelMaks
    if (st.level >= maks) return c.reply(`✨ *${f.name}* sudah level maksimal (${maks}).`)
    const biaya = biayaUpgrade(st.level, f.name)
    const butuhMaterial = biayaMaterialLevel(st.level, f.name)
    const punyaMaterial = jumlahMaterial(rec)
    if (punyaMaterial < butuhMaterial) return c.reply(`❌ Material kurang. Upgrade *${f.name}* Lv ${st.level} → ${st.level + 1} butuh ${butuhMaterial} ⛏️ *${ITEM_BY_ID[MATERIAL_ID].nama}*, kamu punya ${punyaMaterial}.\nDapatkan material dari *.rpg petualangan*.`)
    if (rec.koin < biaya) return c.reply(`❌ RPG Coin tidak cukup. Upgrade *${f.name}* Lv ${st.level} → ${st.level + 1} butuh ${biaya} 🪙, kamu punya ${rec.koin} 🪙.`)
    if (!pakaiMaterial(rec, butuhMaterial)) return c.reply(`❌ Gagal memakai material *${ITEM_BY_ID[MATERIAL_ID].nama}*. Coba lagi.`)
    rec.koin -= biaya
    st.level += 1
    // Naik level fumo memulihkan health & stamina fumo itu (batas stamina ikut naik).
    const now = Date.now()
    st.stamina = staminaMaksFumoOf(st)
    st.staminaAt = now
    st.hp = 100
    st.hpAt = now
    persist()
    api.log(`⚔️ .rpg upgrade ${me.key} ${f.name} -> Lv ${st.level} (-${biaya} coin, -${butuhMaterial} material)`)
    return c.reply(`✅ *${f.name}* naik ke *Lv ${st.level}*!\n⛏️ ${ITEM_BY_ID[MATERIAL_ID].nama}: -${butuhMaterial}\n   Sisa material: ${jumlahMaterial(rec)}\n💸 Biaya: ${biaya} 🪙\n   Sisa RPG Coin: ${rec.koin}\n❤️ Health & stamina penuh.`)
  }

  async function cmdBintang(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const q = String(rest || '').trim()
    if (!q) return c.reply(`🌟 Gunakan: *.rpg bintang <nama fumo>*\nContoh: .rpg bintang Reimu\nButuh dupe fumo bernama sama + material + RPG Coin (maks ⭐${BINTANG_MAKS}).`)
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const f = cariFumo(owned, q)
    if (f.error) {
      if (f.error === 'belum') return c.reply(`❌ Kamu belum punya fumo *${f.name}*.`)
      return c.reply(fumoErr(f))
    }
    const punya = owned[f.name] || 0
    const { rec } = recOf(me.key)
    const st = ensureFumo(rec, f.name)
    const b = Math.max(1, Math.min(BINTANG_MAKS, st.bintang || 1))
    if (b >= BINTANG_MAKS) return c.reply(`✨ *${f.name}* sudah bintang maksimal (⭐${BINTANG_MAKS}).`)
    const biaya = biayaBintang(b, f.name)
    if (!biaya) return c.reply(`✨ *${f.name}* sudah bintang maksimal (⭐${BINTANG_MAKS}).`)
    if (punya - biaya.dupe < 1) {
      return c.reply(`❌ Upgrade bintang *${f.name}* ⭐${b} → ⭐${b + 1} butuh ${biaya.dupe} dupe *${f.name}*. Kamu punya ${punya} (perlu minimal ${biaya.dupe + 1}: 1 dipakai, ${biaya.dupe} dikorbankan).`)
    }
    const punyaMaterial = jumlahMaterial(rec)
    if (punyaMaterial < biaya.material) {
      return c.reply(`❌ Material kurang. Upgrade bintang *${f.name}* ⭐${b} → ⭐${b + 1} butuh ${biaya.material} ⛏️ *${ITEM_BY_ID[MATERIAL_ID].nama}*, kamu punya ${punyaMaterial}.\nDapatkan material dari *.rpg petualangan*.`)
    }
    if (rec.koin < biaya.koin) {
      return c.reply(`❌ RPG Coin tidak cukup. Upgrade bintang *${f.name}* ⭐${b} → ⭐${b + 1} butuh ${biaya.koin} 🪙, kamu punya ${rec.koin} 🪙.`)
    }
    if (!api.gacha?.pakaiDupe || !api.gacha.pakaiDupe(me.key, f.name, biaya.dupe)) return c.reply(`❌ Gagal memakai ${biaya.dupe} dupe fumo. Coba lagi.`)
    pakaiMaterial(rec, biaya.material)
    rec.koin -= biaya.koin
    st.bintang = b + 1
    // Naik bintang memulihkan health & stamina fumo itu (batas stamina ikut naik).
    const now = Date.now()
    st.stamina = staminaMaksFumoOf(st)
    st.staminaAt = now
    st.hp = 100
    st.hpAt = now
    persist()
    api.log(`⚔️ .rpg bintang ${me.key} ${f.name} -> ⭐${st.bintang} (-${biaya.dupe} dupe, -${biaya.material} material, -${biaya.koin} coin)`)
    return c.reply(`🌟 *${f.name}* naik ke *Bintang ${st.bintang}*!\n🧸 ${biaya.dupe} dupe ${f.name} dikorbankan\n   Sisa ${Math.max(0, punya - biaya.dupe)} salinan di koleksi\n⛏️ ${ITEM_BY_ID[MATERIAL_ID].nama}: -${biaya.material}\n   Sisa material: ${jumlahMaterial(rec)}\n💸 RPG Coin: -${biaya.koin}\n   Sisa RPG Coin: ${rec.koin}\n📈 Stat dasar +10% per bintang.\n❤️ Health & stamina penuh.`)
  }

  // ----- Petualangan (PvE) -----
  function petaText() {
    const v = cfg()
    const lines = ['🗺️ *PETA PETUALANGAN*', THIN]
    MAPS.forEach((m, i) => {
      lines.push('', `${i + 1}. *${m.nama}*`)
      lines.push(`   _${m.kesulitan} · ${m.yokaiMin}–${m.yokaiMax} yokai_`)
      lines.push(`   🎁 ${xpPetualangan(m.hadiah.xpFumo, 1, m.yokaiMin)}–${xpPetualangan(m.hadiah.xpFumo, 1, m.yokaiMax)} XP fumo × level fumo (${m.hadiah.xpFumo}/musuh)`)
      lines.push(`   ⭐ ${xpPetualangan(m.hadiah.xpRpg, 1, m.yokaiMin)}–${xpPetualangan(m.hadiah.xpRpg, 1, m.yokaiMax)} XP RPG × level RPG (${m.hadiah.xpRpg}/musuh)`)
      lines.push(`   🪙 ${m.hadiah.koin} · ⛏️ ${m.hadiah.material || 0} material`)
      const drops = []
      if (m.dropItem > 0) drops.push(`🎁 ${Math.round(m.dropItem * 1000) / 10}% item`)
      if (m.dropKristal > 0) drops.push(`💎 ${Math.round(m.dropKristal * 1000) / 10}% ${ITEM_BY_ID[KRISTAL_ID].nama}`)
      if (drops.length) lines.push(`   ${drops.join(' · ')}`)
    })
    lines.push('', THIN, 'Gunakan: *.rpg petualangan <nama map>*', 'Contoh: .rpg petualangan hutan', '')
    lines.push('⚔️ *Aturan*')
    lines.push(`• Fumo perlu stamina minimal ${v.staminaBattle} untuk ikut`)
    lines.push(`• Menang: stamina tiap fumo -${v.staminaBattle}`)
    lines.push(`• Kalah: stamina tiap fumo -${v.staminaBattle}, tanpa hadiah`)
    lines.push(`• Material harian: ${v.materialHarian > 0 ? `maks ${v.materialHarian}/hari` : 'tanpa batas'}`)
    if (v.materialHarian > 0) lines.push('  _Reset tiap ganti tanggal_')
    lines.push('• Hadiah XP = XP per musuh × jumlah musuh dikalahkan × level pelaku')
    lines.push('• Map lebih sulit: XP per musuh & hadiah lebih besar')
    lines.push(`• Drop *${ITEM_BY_ID[KRISTAL_ID].nama}* (upgrade item alat) tidak kena batas material harian`)
    lines.push('• Batas stamina naik +2% per level & +5% per bintang')
    lines.push('• HP maks tempur ikut stat dasar (+8% per level, +10% per bintang)')
    lines.push(`• Stamina pulih penuh dalam ${v.staminaPulihMenit} menit`)
    lines.push('• Health fumo (0-100%) tersimpan setelah battle')
    lines.push('• Pulih health sama lambatnya dengan stamina')
    lines.push('• Naik level/bintang fumo memulihkan fumo itu')
    lines.push('• Naik level RPG memulihkan semua fumo')
    return lines.join('\n')
  }

  const bar = (cur, maks) => {
    const n = 10
    const isi = maks > 0 ? Math.max(0, Math.min(n, Math.round((Math.max(0, cur) / maks) * n))) : 0
    return `[${'█'.repeat(isi)}${'░'.repeat(n - isi)}]`
  }
  // Satu fumo 2 baris: nama + level/bintang, lalu HP bar + angka + perisai.
  const framePasukan = (list, emoji) => list.map((x, i) => {
    const hp = Math.max(0, x.hp)
    const label = `${i + 1}. ${emoji} *${x.nama}*${x.level ? ` Lv ${x.level}` : ''}${x.bintang ? ` ⭐${x.bintang}` : ''}`
    const shield = x.shield > 0 ? ` · 🛡️ ${x.shield}` : ''
    return `${label}\n   ${bar(hp, x.maks)} ${hp}/${x.maks}${shield}`
  }).join('\n')
  const logTampil = (log) => (log.length > BATTLE_LOG_MAKS
    ? [...log.slice(0, BATTLE_LOG_MAKS - 1), `… +${log.length - (BATTLE_LOG_MAKS - 1)} aksi lain`]
    : log)
  function battleFrame(map, state, judul) {
    const lines = ['⚔️ *PETUALANGAN*', `📍 ${map.nama} _· ${map.kesulitan}_`, THIN, judul]
    if (state) {
      lines.push('', '🧸 *Tim*', framePasukan(state.tim, '🧸'), '', '👹 *Musuh*', framePasukan(state.musuh, '👹'))
      const log = state.log || []
      if (log.length) {
        lines.push('', `📜 *Ronde ${state.round}*`, ...logTampil(log))
      }
    }
    return lines.join('\n')
  }
  function teksHasil(map, sim, rewardLines) {
    const akhir = sim.ronde[sim.ronde.length - 1] || sim.awal
    const lines = [
      '⚔️ *PETUALANGAN*',
      `📍 ${map.nama} _· ${map.kesulitan}_`,
      THIN,
      sim.menang ? `🎉 *MENANG!* · ${sim.ronde.length} ronde` : `💀 *KALAH* · ${sim.ronde.length} ronde`,
      '',
      '🧸 *Tim*',
      framePasukan(akhir.tim, '🧸'),
      '',
      '👹 *Musuh*',
      framePasukan(akhir.musuh, '👹'),
      THIN,
      '🎁 *HASIL & HADIAH*',
      ...rewardLines,
    ]
    return lines.join('\n')
  }

  // Mesin pertarungan otomatis untuk dua sisi: fighters (side 'tim') vs musuh (side 'musuh').
  // opsi = { tim: [item tim], musuh: [item tim] } untuk efek item tim (perisai/kebangkitan).
  function mesinTempur(fighters, musuh, skillsTim, skillsMusuh, rnd = Math.random, opsi = {}) {
    const ikonMusuh = opsi.ikonMusuh || '👹'
    const ikonSide = (side) => (side === 'tim' ? '🧸' : ikonMusuh)
    const salin = (arr) => arr.map((x) => ({ ...x }))
    const itemSisi = {
      tim: (opsi.tim || []).filter((it) => it && it.jenisTim),
      musuh: (opsi.musuh || []).filter((it) => it && it.jenisTim),
    }
    // Item tim perisai: pasang perisai ke seluruh tim di awal battle.
    const logItemAwal = { tim: [], musuh: [] }
    for (const side of ['tim', 'musuh']) {
      const arr = side === 'tim' ? fighters : musuh
      const ic = ikonSide(side)
      for (const it of itemSisi[side]) {
        if (it.jenisTim !== 'perisai') continue
        const persen = Math.max(1, Number(it.perisaiPersen) || 20)
        for (const a of arr) if (a.hp > 0) a.shield = (a.shield || 0) + Math.max(1, Math.floor((a.maks * persen) / 100))
        logItemAwal[side].push(`${ic} 🛡️ *${it.nama}*\n   Perisai +${persen}% HP maks seluruh tim`)
      }
    }
    const awal = { tim: salin(fighters), musuh: salin(musuh) }
    const ronde = []
    const masihHidup = (arr) => arr.some((x) => x.hp > 0)
    const revive = {
      tim: itemSisi.tim.find((it) => it.jenisTim === 'kebangkitan') || null,
      musuh: itemSisi.musuh.find((it) => it.jenisTim === 'kebangkitan') || null,
    }
    const reviveDipakai = { tim: false, musuh: false }
    const semuaSkill = [
      ...(skillsTim || []).map((sk) => ({ sk, side: 'tim' })),
      ...(skillsMusuh || []).map((sk) => ({ sk, side: 'musuh' })),
    ]
    let skillJalan = false
    while (ronde.length < BATTLE_RONDE_MAKS && masihHidup(fighters) && masihHidup(musuh)) {
      const log = []
      const nomor = ronde.length + 1
      if (nomor === 1) {
        for (const ln of logItemAwal.tim) log.push(ln)
        for (const ln of logItemAwal.musuh) log.push(ln)
      }
      if (!skillJalan && semuaSkill.length) {
        skillJalan = true
        for (const { sk, side } of semuaSkill) {
          const kawan = side === 'tim' ? fighters : musuh
          const lawan = side === 'tim' ? musuh : fighters
          const pelaku = kawan.filter((x) => x.hp > 0).sort((a, b) => b.atk - a.atk)[0]
          if (!pelaku) continue
          const ic = ikonSide(side)
          if (sk.tipe === 'serangan') {
            const hidup = lawan.filter((x) => x.hp > 0)
            const target = sk.target === 'semua' ? hidup : hidup.slice(0, 1)
            const dmg = Math.max(1, Math.floor(pelaku.atk * sk.nilai))
            const baris = []
            for (const t of target) {
              let sisa = dmg
              if (t.shield > 0) { const serap = Math.min(t.shield, sisa); t.shield -= serap; sisa -= serap }
              t.hp = Math.max(0, t.hp - sisa)
              baris.push(`   💥 ${t.nama}: -${sisa}${t.hp <= 0 ? ' 💀' : ''}`)
            }
            log.push(`${ic} ✨ ${pelaku.nama} — *${sk.nama}*\n${baris.join('\n')}`)
          } else if (sk.tipe === 'pelindung') {
            const sh = Math.max(1, Math.floor(pelaku.maks * sk.nilai))
            for (const a of kawan) if (a.hp > 0) a.shield += sh
            log.push(`${ic} ✨ ${pelaku.nama} — *${sk.nama}*\n   🛡️ Perisai tim +${sh}`)
          } else if (sk.tipe === 'penyembuhan') {
            const heal = Math.max(1, Math.floor(pelaku.maks * sk.nilai))
            for (const a of kawan) if (a.hp > 0) a.hp = Math.min(a.maks, a.hp + heal)
            log.push(`${ic} ✨ ${pelaku.nama} — *${sk.nama}*\n   💚 Tim pulih +${heal}`)
          }
        }
      }
      const urutan = [...fighters, ...musuh].filter((a) => a.hp > 0).sort((a, b) => b.spd - a.spd || rnd() - 0.5)
      for (const a of urutan) {
        if (a.hp <= 0 || !masihHidup(musuh) || !masihHidup(fighters)) continue
        const lawan = a.side === 'tim' ? musuh : fighters
        const calon = lawan.filter((x) => x.hp > 0)
        if (!calon.length) break
        const t = calon[Math.floor(rnd() * calon.length)]
        let dmg = Math.max(1, Math.floor(((a.atk * 100) / (100 + t.def)) * (0.85 + rnd() * 0.3)))
        let serap = 0
        if (t.shield > 0) { serap = Math.min(t.shield, dmg); t.shield -= serap; dmg -= serap }
        t.hp = Math.max(0, t.hp - dmg)
        let info = `   💥 ${dmg} dmg · ${seranganFumo(a.nama)}`
        if (serap) info += `\n   🛡️ ${serap} ditahan perisai`
        if (t.hp <= 0) info += `\n   💀 ${t.nama} tumbang`
        log.push(`${ikonSide(a.side)} ${a.nama} → ${t.nama}\n${info}`)
      }
      // Item tim kebangkitan: sekali per battle, saat seluruh tim tumbang.
      for (const side of ['tim', 'musuh']) {
        const arr = side === 'tim' ? fighters : musuh
        const lawan = side === 'tim' ? musuh : fighters
        if (!revive[side] || reviveDipakai[side] || masihHidup(arr) || !masihHidup(lawan)) continue
        reviveDipakai[side] = true
        const persen = Math.max(1, Number(revive[side].revivePersen) || 20)
        for (const a of arr) a.hp = Math.max(1, Math.floor((a.maks * persen) / 100))
        log.push(`${ikonSide(side)} ✨ *${revive[side].nama}* aktif!\n   Semua fumo bangkit dengan ${persen}% HP`)
      }
      ronde.push({ round: nomor, log, tim: salin(fighters), musuh: salin(musuh) })
    }
    return { menang: !masihHidup(musuh) && masihHidup(fighters), awal, ronde }
  }
  const itemTimList = (rec) => (rec?.timItem || []).map((id) => ITEM_BY_ID[id]).filter((it) => it && jenisItem(it) === 'tim')
  // Item tim sekali pakai: tiap item terpasang berkurang 1 dan dilepas setelah battle. Mengembalikan nama item yang terpakai.
  function pakaiItemTim(rec) {
    const terpakai = []
    for (const id of rec?.timItem || []) {
      const it = ITEM_BY_ID[id]
      if (!it || jenisItem(it) !== 'tim') continue
      const inv = rec.item[id]
      if (inv && inv.jumlah > 0) {
        inv.jumlah -= 1
        if (inv.jumlah <= 0) delete rec.item[id]
      }
      terpakai.push(it.nama)
    }
    if (rec) rec.timItem = []
    return terpakai
  }
  const pasukanFumo = (rec, tim, now = Date.now()) => tim.map((n) => {
    const s = statFumo(rec, n)
    const st = rec.fumo[n] || ensureFumo(rec, n)
    const persen = hpSekarang(st, now)
    const hp = Math.max(1, Math.ceil((s.hp * Math.max(0, persen)) / 100))
    return { side: 'tim', nama: n, level: s.level, bintang: s.bintang, hp, maks: s.hp, atk: s.atk, def: s.def, spd: s.spd, shield: 0 }
  })
  // Simpan sisa HP pasukan setelah battle ke data fumo (persen 0-100 dari HP maks).
  function simpanHpPasukan(rec, tim, pasukan, now = Date.now()) {
    for (let i = 0; i < tim.length; i++) {
      const fg = pasukan?.[i]
      const st = ensureFumo(rec, tim[i])
      const persen = fg && fg.maks > 0 ? Math.round((Math.max(0, fg.hp) / fg.maks) * 100) : 0
      setHp(st, persen, now)
    }
  }
  // Simulasi PvE. Hasil (menang/kalah) sudah pasti sebelum animasi (AGENTS.md §1 butir 12).
  function simulasi(rec, map, timPakai, rnd = Math.random) {
    const tim = (timPakai || rec.tim).filter((n) => FUMO[n])
    const fighters = pasukanFumo(rec, tim)
    const pool = yokaiMap(map.id)
    const jumlah = map.yokaiMin + Math.floor(rnd() * (map.yokaiMax - map.yokaiMin + 1))
    const musuh = []
    const dipakai = {}
    for (let i = 0; i < jumlah; i++) {
      const base = pool[Math.floor(rnd() * pool.length)]
      dipakai[base.nama] = (dipakai[base.nama] || 0) + 1
      const acak = (r) => r[0] + Math.floor(rnd() * (r[1] - r[0] + 1))
      const hp = acak(base.hp)
      musuh.push({
        side: 'musuh',
        nama: dipakai[base.nama] > 1 ? `${base.nama} ${dipakai[base.nama]}` : base.nama,
        hp, maks: hp, atk: acak(base.atk), def: acak(base.def), spd: acak(base.spd), shield: 0,
      })
    }
    const skills = skillAktif(tim)
    return { ...mesinTempur(fighters, musuh, skills, [], rnd, { tim: itemTimList(rec), musuh: [] }), jumlahMusuh: musuh.length, skill: skills.map((s) => s.nama), tim: tim.slice() }
  }
  // Simulasi PvP: tim A vs tim B.
  function simulasiAdu(recA, timA, recB, timB, rnd = Math.random) {
    const fighters = pasukanFumo(recA, timA)
    const musuh = pasukanFumo(recB, timB).map((x) => ({ ...x, side: 'musuh' }))
    const skA = skillAktif(timA)
    const skB = skillAktif(timB)
    return {
      ...mesinTempur(fighters, musuh, skA, skB, rnd, { tim: itemTimList(recA), musuh: itemTimList(recB), ikonMusuh: '🧸' }),
      skill: [...skA.map((s) => s.nama), ...skB.map((s) => s.nama)],
      tim: timA.slice(),
    }
  }

  // Satu pesan, diedit pelan maksimal BATTLE_EDIT_MAKS kali (termasuk edit hasil akhir).
  async function animasiTempur(c, awalText, buatFrame, sim, finalText) {
    const sockNow = () => api.getSock() || c.sock
    const edit = (key, text) => sockNow().sendMessage(c.jid, { text, edit: key })
    let key = null
    try {
      const sent = await c.send({ text: awalText }, { quoted: c.msg })
      key = sent?.key || null
    } catch (e) {
      api.log(`⚠️ .rpg gagal kirim animasi: ${String(e.message).split('\n')[0]}`)
      return c.reply(finalText)
    }
    if (!key) return c.reply(finalText)
    const maksProgres = BATTLE_EDIT_MAKS - 1 // sisakan 1 edit untuk hasil akhir
    const total = sim.ronde.length
    let pilih = []
    if (total <= maksProgres) pilih = sim.ronde.map((_, i) => i)
    else {
      for (let i = 0; i < maksProgres; i++) pilih.push(Math.min(total - 1, Math.floor(((i + 1) * total) / maksProgres) - 1))
      pilih = [...new Set(pilih)]
    }
    let gagal = false
    for (const idx of pilih) {
      if (api.isShuttingDown()) { gagal = true; break }
      await api.sleep(api.rand(BATTLE_EDIT_DELAY_MIN, BATTLE_EDIT_DELAY_MAX))
      const s = sim.ronde[idx]
      try {
        await edit(key, buatFrame(s))
      } catch (e) {
        api.log(`⚠️ .rpg gagal edit animasi: ${String(e.message).split('\n')[0]}`)
        gagal = true
        break
      }
    }
    if (!gagal) {
      await api.sleep(api.rand(400, 700))
      try { await edit(key, finalText) } catch (e) {
        api.log(`⚠️ .rpg gagal edit hasil akhir: ${String(e.message).split('\n')[0]}`)
        gagal = true
      }
    }
    if (gagal) return c.reply(finalText).catch(() => {})
  }
  function animasiPertarungan(c, map, sim, finalText) {
    const awalText = battleFrame(map, { ...sim.awal, round: 0, log: [] }, '🏁 Pertarungan dimulai!')
    const buatFrame = (s) => battleFrame(map, s, `⚔️ Ronde ${s.round}/${sim.ronde.length}`)
    return animasiTempur(c, awalText, buatFrame, sim, finalText)
  }
  function aduFrame(namaA, namaB, state, judul) {
    const lines = ['⚔️ *ADU FUMO*', `🧸 *${namaA}*`, `   vs 🧸 *${namaB}*`, THIN, judul]
    if (state) {
      lines.push('', `🧸 *${namaA}*`, framePasukan(state.tim, '🧸'), '', `🧸 *${namaB}*`, framePasukan(state.musuh, '🧸'))
      const log = state.log || []
      if (log.length) {
        lines.push('', `📜 *Ronde ${state.round}*`, ...logTampil(log))
      }
    }
    return lines.join('\n')
  }
  function teksHasilAdu(namaA, namaB, sim, rewardLines) {
    const akhir = sim.ronde[sim.ronde.length - 1] || sim.awal
    const pemenang = sim.menang ? namaA : namaB
    const lines = [
      '⚔️ *ADU FUMO*',
      `🧸 *${namaA}*`,
      `   vs 🧸 *${namaB}*`,
      THIN,
      `🏆 *${pemenang}* menang!`,
      `   ${sim.ronde.length} ronde`,
      '',
      `🧸 *Tim ${namaA}*`,
      framePasukan(akhir.tim, '🧸'),
      '',
      `🧸 *Tim ${namaB}*`,
      framePasukan(akhir.musuh, '🧸'),
      THIN,
      '🎁 *HASIL ADU*',
      ...rewardLines,
    ]
    return lines.join('\n')
  }
  function animasiAdu(c, namaA, namaB, sim, finalText) {
    const awalText = aduFrame(namaA, namaB, { ...sim.awal, round: 0, log: [] }, '🏁 Adu dimulai!')
    const buatFrame = (s) => aduFrame(namaA, namaB, s, `⚔️ Ronde ${s.round}/${sim.ronde.length}`)
    return animasiTempur(c, awalText, buatFrame, sim, finalText)
  }

  async function cmdPetualangan(c, rest) {
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const v = cfg()
    const q = String(rest || '').trim()
    if (!q) return c.reply(petaText())
    const map = /^\d+$/.test(q) ? (MAPS[Number(q) - 1] || null) : cariMap(q)
    if (!map) return c.reply(`❌ Map tidak dikenal.\n\n${petaText()}`)
    if (bertarung.has(me.key)) return c.reply('⏳ Petualangan sebelumnya masih berjalan. Tunggu sampai selesai.')
    const owned = koleksiOf(me.key)
    if (!owned) return c.reply('❌ Koleksi fumo tidak tersedia. Coba lagi nanti.')
    const { rec } = recOf(me.key)
    const timSemua = rec.tim.filter((n) => FUMO[n] && owned[n])
    if (!timSemua.length) return c.reply('🧸 Tim belum diatur atau fumo tim tidak ada di koleksimu.\nAtur dulu: *.rpg tim <nama...>*')
    const now = Date.now()
    // Fumo yang staminanya kurang dari rpg_stamina_battle tidak ikut bertarung.
    const tim = timSemua.filter((n) => staminaSekarang(ensureFumo(rec, n), now) >= v.staminaBattle)
    const lewat = timSemua.filter((n) => !tim.includes(n))
    if (!tim.length) {
      const kurang = ['⚡ *STAMINA TIM BELUM CUKUP*', THIN, `Minimal ${v.staminaBattle} stamina per fumo.`]
      for (const n of timSemua) {
        const st = ensureFumo(rec, n)
        kurang.push(`• ${n}: ⚡ ${staminaSekarang(st, now)}/${staminaMaksFumoOf(st)}`)
      }
      kurang.push('', `Stamina pulih penuh dalam ${v.staminaPulihMenit} menit.`)
      return c.reply(kurang.join('\n'))
    }
    const sim = simulasi(rec, map, tim)
    const akhir = sim.ronde[sim.ronde.length - 1] || sim.awal
    const jumlahMusuh = sim.jumlahMusuh || (akhir.musuh || []).length
    // Terapkan hasil & hadiah DULU, animasi hanya menampilkan hasil final (AGENTS.md §1 butir 12).
    const rewardLines = []
    if (lewat.length) {
      rewardLines.push(`⚡ Tidak ikut bertarung (stamina < ${v.staminaBattle})`)
      for (const n of lewat) {
        const st = ensureFumo(rec, n)
        rewardLines.push(`   • ${n}: ⚡ ${staminaSekarang(st, now)}/${staminaMaksFumoOf(st)}`)
      }
    }
    // Health fumo setelah battle disimpan (persen 0-100 dari HP maks).
    simpanHpPasukan(rec, tim, akhir.tim, now)
    const itemTimTerpakai = pakaiItemTim(rec)
    let naikRpg = 0
    let dropItem = null
    let dropKristal = false
    if (sim.menang) {
      for (const n of tim) {
        const st = ensureFumo(rec, n)
        setStamina(st, staminaSekarang(st, now) - v.staminaBattle, now)
      }
      for (const n of tim) {
        const st = ensureFumo(rec, n)
        const xpFumoDapat = xpPetualangan(map.hadiah.xpFumo, st.level, jumlahMusuh)
        const naik = tambahXpFumo(st, xpFumoDapat, v.fumoLevelMaks, now, n)
        rewardLines.push(`🧸 ${n}: +${xpFumoDapat} XP`)
        rewardLines.push(naik ? `   → Lv ${st.level}! HP & stamina penuh` : `   ${st.xp}/${xpButuh(st.level, n)} XP`)
      }
      const xpRpgDapat = xpPetualangan(map.hadiah.xpRpg, rec.rpgLevel, jumlahMusuh)
      const levelRpgAwal = rec.rpgLevel
      naikRpg = tambahXpRpg(rec, xpRpgDapat, now)
      rec.koin = Math.min(MAX_KOIN, rec.koin + map.hadiah.koin)
      rewardLines.unshift(`🎖️ +${xpRpgDapat} XP RPG · 🪙 +${map.hadiah.koin}`)
      rewardLines.splice(1, 0, naikRpg ? `🎉 Level RPG → Lv ${rec.rpgLevel}!` : `   XP RPG ${rec.rpgXp}/${xpRpgButuh(rec.rpgLevel)}`)
      rewardLines.splice(0, 0, `👹 ${jumlahMusuh} musuh dikalahkan`)
      const materialDidapat = map.hadiah.material || 0
      if (materialDidapat > 0) {
        const sisaHarian = materialHarianSisa(rec)
        const dapatMaterial = Number.isFinite(sisaHarian) ? Math.min(materialDidapat, sisaHarian) : materialDidapat
        if (dapatMaterial > 0) {
          rec.materialHarian.jumlah += dapatMaterial
          const totalMaterial = tambahMaterial(rec, dapatMaterial)
          rewardLines.push(`⛏️ Material: +${dapatMaterial} *${ITEM_BY_ID[MATERIAL_ID].nama}*`)
          rewardLines.push(`   Total ${totalMaterial}${v.materialHarian > 0 ? ` · harian ${rec.materialHarian.jumlah}/${v.materialHarian}` : ''}`)
        }
        if (dapatMaterial < materialDidapat) {
          rewardLines.push(`⛏️ Batas material harian tercapai (${v.materialHarian}/hari)`)
          rewardLines.push(`   ${materialDidapat - dapatMaterial} material map ini hangus; reset besok`)
        }
      }
      if (naikRpg) {
        const hadiahNaik = totalHadiahLevelRpg(levelRpgAwal + 1, rec.rpgLevel)
        const bonus = hadiahNaik.xpFumo
        rewardLines.push(`🎉 Level RPG naik ${naikRpg}× → Lv ${rec.rpgLevel}!`)
        rewardLines.push(`   Bonus +${bonus} XP fumo tim · +${hadiahNaik.koin} 🪙`)
        rewardLines.push('   Stamina & HP semua fumo penuh')
        for (const n of tim) {
          const st = ensureFumo(rec, n)
          const naik = tambahXpFumo(st, bonus, v.fumoLevelMaks, now, n)
          if (naik) rewardLines.push(`🧸 ${n}: bonus naik ke Lv ${st.level}!`)
        }
      }
      if (map.dropKristal > 0 && Math.random() < map.dropKristal) {
        const it = ITEM_BY_ID[KRISTAL_ID]
        const totalKristal = tambahItemKeTas(rec, KRISTAL_ID, 1)
        dropKristal = true
        rewardLines.push(`💎 Drop material langka: +1 *${it.nama}*`)
        rewardLines.push(`   Total ${totalKristal} · untuk *.rpg upgradeitem*`)
      }
      if (map.dropItem > 0 && Math.random() < map.dropItem) {
        const daftarDrop = ITEMS.filter((it) => jenisItem(it) !== 'material')
        const it = daftarDrop[Math.floor(Math.random() * daftarDrop.length)]
        tambahItemKeTas(rec, it.id, 1)
        dropItem = it
        rewardLines.push(`🎁 Drop langka: *${it.nama}* ×1 masuk tas!`)
      }
      rewardLines.push(`⚡ Stamina tim -${v.staminaBattle} tiap fumo.`)
    } else {
      for (const n of tim) {
        const st = ensureFumo(rec, n)
        setStamina(st, staminaSekarang(st, now) - v.staminaBattle, now)
      }
      rewardLines.push(`⚡ Stamina tim -${v.staminaBattle} tiap fumo. Tidak ada hadiah.`)
    }
    if (itemTimTerpakai.length) {
      rewardLines.push('🎒 Item tim habis (sekali pakai):')
      for (const nm of itemTimTerpakai) rewardLines.push(`   • ${nm}`)
    }
    rewardLines.push('❤️ *HP tim setelah battle*')
    for (const n of tim) rewardLines.push(`• ${n}: ${hpSekarang(ensureFumo(rec, n), now)}%`)
    persist()
    api.log(`⚔️ .rpg petualangan ${me.key} ${map.id}: ${sim.menang ? 'menang' : 'kalah'} ronde=${sim.ronde.length} tim=${tim.join(',')}${dropKristal ? ' kristal=1' : ''}${dropItem ? ` drop=${dropItem.id}` : ''}`)
    bertarung.add(me.key)
    try {
      return await animasiPertarungan(c, map, sim, teksHasil(map, sim, rewardLines))
    } finally {
      bertarung.delete(me.key)
    }
  }

  // ----- Adu PvP (hanya grup) -----
  function aduUsage() {
    return '⚔️ Gunakan: *.rpg adu @user* (di grup) untuk menantang pemain lain.\nLawan menjawab *.rpg terima* atau *.rpg tolak* (60 detik).'
  }
  async function cmdAdu(c, rest) {
    if (!c.isGroup) return c.reply('❌ Adu Fumo hanya bisa di grup.')
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const toks = String(rest || '').split(/\s+/).filter(Boolean)
    const ctx = c.m?.extendedTextMessage?.contextInfo
    const firstTok = ctx?.mentionedJid?.length ? '' : (toks.find((t) => !t.startsWith('@')) || '')
    if (!firstTok && !ctx?.mentionedJid?.length && !ctx?.participant) return c.reply(aduUsage())
    const t = await api.findPlayerTarget(c, firstTok)
    if (t.error) return c.reply(t.error)
    if (t.none) return c.reply(aduUsage())
    if (!t.key) return c.reply('❌ Lawan belum terdaftar di bot. Ajak dia *.daftar* dulu.')
    const idsA = idsDari(me, c)
    const idsB = [...new Set([t.key, api.num(t.jid), api.num(t.mention || '')].filter(Boolean))]
    if (idsB.some((id) => idsA.includes(id))) return c.reply('❌ Tidak bisa melawan diri sendiri.')
    if (api.judolGet(t.key)?.sudahmati) return c.reply('💀 Lawanmu sudah meninggal. Arwah tidak bisa diajak adu.')
    if (api.kerja?.sedangKerja?.(t.key)) return c.reply('🛠️ Lawanmu sedang bekerja. Tunggu sampai pekerjaannya selesai.')
    if (pendingAdu.has(c.jid)) return c.reply('⏳ Masih ada tantangan adu yang belum dijawab di grup ini. Tunggu selesai atau *.rpg tolak*.')
    const { rec } = recOf(me.key)
    const { rec: recB } = recOf(t.key)
    if (!timSiap(me.key, rec)) return c.reply('🧸 Tim kamu belum siap. Atur dulu: *.rpg tim <nama>*')
    if (!timSiap(t.key, recB)) return c.reply('🧸 Tim lawan belum siap untuk adu.')
    const jedaA = sisaJeda(rec)
    if (jedaA) return c.reply(`⏳ Kamu masih jeda adu. Tunggu ${jedaA} menit lagi.`)
    const jedaB = sisaJeda(recB)
    if (jedaB) return c.reply(`⏳ Lawan masih jeda adu (${jedaB} menit lagi).`)
    const namaA = me.rec?.nama || c.msg?.pushName || 'Pemain'
    const oppNama = api.userData[t.key]?.nama || 'Lawan'
    const s = { jid: c.jid, a: me.key, b: t.key, idsA, idsB, nameA: namaA, nameB: oppNama, mention: t.mention || null, timer: null }
    pendingAdu.set(c.jid, s)
    s.timer = setTimeout(() => {
      if (pendingAdu.get(c.jid) !== s) return
      pendingAdu.delete(c.jid)
      api.log(`⚔️ rpg adu ${s.a} vs ${s.b} hangus (tidak dijawab)`)
      const sock = api.getSock()
      if (sock) sock.sendMessage(s.jid, { text: '⌛ Tantangan adu hangus.' }).catch(() => {})
    }, ADU_WAIT_MS)
    if (s.timer.unref) s.timer.unref()
    api.log(`⚔️ rpg adu tantang ${s.a} vs ${s.b}`)
    const lawan = t.mention ? `@${api.num(t.mention)}` : `*${oppNama}*`
    return c.send({
      text: `⚔️ *TANTANGAN ADU FUMO*\n${THIN}\n*${namaA}* menantang ${lawan}.\n\nLawan ketik:\n• *.rpg terima* — terima\n• *.rpg tolak* — tolak\n\n⏳ ${ADU_WAIT_MS / 1000} detik\n🕒 Jeda adu ${cfg().pvpJedaMenit} menit setelah bertarung.`,
      mentions: t.mention ? [t.mention] : [],
    }, { quoted: c.msg })
  }
  function aduPendingUntuk(c, ids) {
    const s = pendingAdu.get(c.jid)
    if (!s) return null
    return ids.some((id) => s.idsB.includes(id)) ? s : null
  }
  async function cmdTolak(c) {
    if (!c.isGroup) return c.reply('❌ Adu Fumo hanya bisa di grup.')
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const s = aduPendingUntuk(c, idsDari(p.me, c))
    if (!s) return c.reply('ℹ️ Tidak ada tantangan adu untukmu di grup ini.')
    hapusAdu(s)
    api.log(`⚔️ rpg adu ${s.a} vs ${s.b} ditolak`)
    return c.reply('❎ Tantangan adu ditolak.')
  }
  async function cmdTerima(c) {
    if (!c.isGroup) return c.reply('❌ Adu Fumo hanya bisa di grup.')
    const p = await pemain(c)
    if (p.err) return c.reply(p.err)
    const me = p.me
    const s = aduPendingUntuk(c, idsDari(me, c))
    if (!s) return c.reply('ℹ️ Tidak ada tantangan adu untukmu di grup ini.')
    // Ambil tantangan lebih dulu supaya *.rpg terima* ganda tidak memproses dua kali.
    hapusAdu(s)
    const { rec: recA } = recOf(s.a)
    const { rec: recB } = recOf(s.b)
    if (api.judolGet(s.a)?.sudahmati || api.judolGet(s.b)?.sudahmati) return c.reply('💀 Ada pemain yang sudah meninggal. Tantangan adu dibatalkan.')
    if (api.kerja?.sedangKerja?.(s.a) || api.kerja?.sedangKerja?.(s.b)) return c.reply('🛠️ Ada pemain yang sedang bekerja. Tantangan adu dibatalkan.')
    const timA = timSiap(s.a, recA)
    const timB = timSiap(s.b, recB)
    if (!timA || !timB) return c.reply('🧸 Tim salah satu pemain belum siap. Tantangan adu dibatalkan.')
    const jedaA = sisaJeda(recA)
    const jedaB = sisaJeda(recB)
    if (jedaA || jedaB) return c.reply(`⏳ Masih jeda adu (${jedaA || jedaB} menit lagi). Tantangan adu dibatalkan.`)
    if (bertarung.has(s.a) || bertarung.has(s.b)) return c.reply('⏳ Salah satu pemain masih bertarung. Tantangan adu dibatalkan.')
    for (const n of timA) ensureFumo(recA, n)
    for (const n of timB) ensureFumo(recB, n)
    const v = cfg()
    const now = Date.now()
    const sim = simulasiAdu(recA, timA, recB, timB)
    const akhir = sim.ronde[sim.ronde.length - 1] || sim.awal
    // Health fumo kedua tim setelah adu disimpan (persen 0-100 dari HP maks).
    simpanHpPasukan(recA, timA, akhir.tim, now)
    simpanHpPasukan(recB, timB, akhir.musuh, now)
    const itemTimA = pakaiItemTim(recA)
    const itemTimB = pakaiItemTim(recB)
    const namaA = api.userData[s.a]?.nama || s.nameA || 'Pemain'
    const namaB = api.userData[s.b]?.nama || s.nameB || 'Lawan'
    const menangA = sim.menang
    const winKey = menangA ? s.a : s.b
    const loseKey = menangA ? s.b : s.a
    const winName = menangA ? namaA : namaB
    const loseName = menangA ? namaB : namaA
    const winRec = menangA ? recA : recB
    const loseRec = menangA ? recB : recA
    const winTim = menangA ? timA : timB
    const rewardLines = []
    // Hadiah harian pemenang (batas rpg_pvp_hadiah_harian menang per hari)
    if (winRec.adu.tanggal !== hariIni()) { winRec.adu.tanggal = hariIni(); winRec.adu.menang = 0 }
    if (winRec.adu.menang < v.pvpHadiahHarian) {
      winRec.adu.menang += 1
      rewardLines.push(`🏆 *${winName}* menang!`)
      rewardLines.push(`   Fumo tim pemenang +${XP_PVP} XP`)
      for (const n of winTim) {
        const st = ensureFumo(winRec, n)
        const naik = tambahXpFumo(st, XP_PVP, v.fumoLevelMaks, now, n)
        rewardLines.push(`🧸 ${n}: +${XP_PVP} XP`)
        rewardLines.push(naik ? `   → Lv ${st.level}! HP & stamina penuh` : `   ${st.xp}/${xpButuh(st.level, n)} XP`)
      }
    } else {
      rewardLines.push(`🏆 *${winName}* menang!`)
      rewardLines.push(`   Hadiah adu harian (${v.pvpHadiahHarian} menang) habis; tanpa XP`)
    }
    // Fumo level tertinggi pihak kalah kehilangan XP_PVP (xp minimal 0, level tetap >= 1)
    const fumoKalah = Object.entries(loseRec.fumo)
      .filter(([n]) => FUMO[n])
      .sort((a, b) => (b[1].level || 1) - (a[1].level || 1) || (b[1].xp || 0) - (a[1].xp || 0) || a[0].localeCompare(b[0]))
    if (fumoKalah.length) {
      const [namaKalah, stKalah] = fumoKalah[0]
      const hilang = Math.min(XP_PVP, stKalah.xp || 0)
      stKalah.xp = Math.max(0, (stKalah.xp || 0) - XP_PVP)
      if (stKalah.level < 1) stKalah.level = 1
      rewardLines.push(`💔 ${namaKalah} kehilangan ${hilang} XP`)
      rewardLines.push(`   Fumo level tertinggi *${loseName}*`)
    }
    winRec.adu.terakhir = now
    loseRec.adu.terakhir = now
    if (itemTimA.length || itemTimB.length) {
      rewardLines.push('🎒 Item tim habis (sekali pakai):')
      if (itemTimA.length) rewardLines.push(`   • ${namaA}: ${itemTimA.join(', ')}`)
      if (itemTimB.length) rewardLines.push(`   • ${namaB}: ${itemTimB.join(', ')}`)
    }
    rewardLines.push(`❤️ *HP tim ${namaA} setelah adu*`)
    for (const n of timA) rewardLines.push(`• ${n}: ${hpSekarang(ensureFumo(recA, n), now)}%`)
    rewardLines.push(`❤️ *HP tim ${namaB} setelah adu*`)
    for (const n of timB) rewardLines.push(`• ${n}: ${hpSekarang(ensureFumo(recB, n), now)}%`)
    persist()
    api.log(`⚔️ .rpg adu ${winKey} menang vs ${loseKey} ronde=${sim.ronde.length} menangHarian=${winRec.adu.menang}`)
    bertarung.add(s.a); bertarung.add(s.b)
    try {
      return await animasiAdu(c, namaA, namaB, sim, teksHasilAdu(namaA, namaB, sim, rewardLines))
    } finally {
      bertarung.delete(s.a); bertarung.delete(s.b)
    }
  }

  // ----- Top RPG: power tim (semua fumo) & wallet RPG Coin -----
  const powerRpg = (rec) => {
    const tim = (rec?.tim || []).filter((n) => FUMO[n])
    const tot = totalTim(rec, tim)
    return BOBOT_STAT.hp * tot.hp + BOBOT_STAT.atk * tot.atk + BOBOT_STAT.def * tot.def + BOBOT_STAT.spd * tot.spd
  }
  async function cmdTopRpg(c, rest) {
    const mode = String(rest || '').trim().toLowerCase().split(/\s+/)[0] || ''
    if (mode && mode !== 'wallet' && mode !== 'koin') {
      return c.reply('⚔️ Gunakan: *.toprpg* untuk top power atau *.toprpg wallet* untuk top RPG Coin.')
    }
    const d = load()
    const users = api.userData
    const me = await api.playerSelf(c)
    const myKey = me.key || null
    const medal = ['🥇', '🥈', '🥉']
    if (mode === 'wallet' || mode === 'koin') {
      const semua = Object.entries(d)
        .map(([key, rec]) => ({ key, rec, u: users[key] }))
        .filter((x) => x.u)
        .sort((a, b) => (b.rec.koin || 0) - (a.rec.koin || 0) || String(a.u.nama || '').localeCompare(String(b.u.nama || '')))
      if (!semua.length) return c.reply('🪙 Belum ada pemain Fumo RPG.')
      const list = semua.slice(0, 10)
      const lines = ['🪙 *TOP WALLET FUMO RPG*', THIN, '_RPG Coin (🪙) terbanyak_', '']
      lines.push(...list.map((x, i) => `${medal[i] || `${i + 1}.`} ${x.u.nama || 'Pemain'} — 🪙 ${(x.rec.koin || 0).toLocaleString('id-ID')} RPG Coin · Lv ${x.rec.rpgLevel || 1}`))
      if (myKey && d[myKey]) {
        const pos = semua.findIndex((x) => x.key === myKey) + 1
        lines.push('', THIN, `Kamu: ${pos ? `#${pos} · ` : ''}🪙 ${(d[myKey].koin || 0).toLocaleString('id-ID')} RPG Coin`)
      }
      return c.reply(lines.join('\n'))
    }
    const semua = Object.entries(d)
      .map(([key, rec]) => ({ key, rec, u: users[key], power: powerRpg(rec) }))
      .filter((x) => x.u)
      .sort((a, b) => b.power - a.power || (b.rec.rpgLevel || 1) - (a.rec.rpgLevel || 1) || String(a.u.nama || '').localeCompare(String(b.u.nama || '')))
    if (!semua.length) return c.reply('⚔️ Belum ada pemain Fumo RPG.')
    const list = semua.slice(0, 10)
    const lines = ['⚔️ *TOP POWER FUMO RPG*', THIN, '_Kekuatan total tim fumo_', '']
    lines.push(...list.map((x, i) => `${medal[i] || `${i + 1}.`} ${x.u.nama || 'Pemain'} — ⚡ ${x.power.toLocaleString('id-ID')} power · Lv ${x.rec.rpgLevel || 1}`))
    if (myKey && d[myKey]) {
      const pos = semua.findIndex((x) => x.key === myKey) + 1
      lines.push('', THIN, `Kamu: ${pos ? `#${pos} · ` : ''}⚡ ${powerRpg(d[myKey]).toLocaleString('id-ID')} power`)
    }
    return c.reply(lines.join('\n'))
  }

  const SUBS = {
    bantuan: cmdBantuan,
    stat: cmdStat,
    fumo: cmdStat,
    tim: cmdTim,
    petualangan: cmdPetualangan,
    adu: cmdAdu,
    terima: cmdTerima,
    tolak: cmdTolak,
    tukar: cmdTukar,
    jual: cmdJual,
    store: cmdStore,
    beli: cmdBeli,
    item: cmdItem,
    pakai: cmdPakai,
    pasang: cmdPasang,
    lepas: cmdLepas,
    upgradeitem: cmdUpgradeItem,
    upgrade: cmdUpgrade,
    bintang: cmdBintang,
  }

  async function run(c) {
    if (c.cmd === '.toprpg') return cmdTopRpg(c, String(c.arg || ''))
    const raw = String(c.arg || '').trim()
    const toks = raw.split(/\s+/).filter(Boolean)
    const sub = (toks[0] || '').toLowerCase()
    const rest = toks.length ? raw.slice(toks[0].length).trim() : ''
    if (!sub) return cmdUtama(c)
    const fn = SUBS[sub]
    if (!fn) return c.reply(`❌ Subperintah *.rpg ${sub}* tidak dikenal. Ketik *.rpg bantuan* untuk daftar perintah.`)
    return fn(c, rest)
  }

  // Satu baris untuk .profile ('' kalau pemain belum punya data RPG).
  function profileLine(key) {
    const rec = load()[key]
    if (!rec) return ''
    return `⚔️ Fumo RPG: Lv ${rec.rpgLevel} · 🪙 ${rec.koin} · Tim ${rec.tim.length}/${cfg().timMaks}`
  }

  return {
    name: 'rpg',
    menuOrder: 21,
    menuGroup: '⚔️ Fumo RPG',
    menus: {
      game: `▸ *.rpg* — status RPG & daftar perintah (*.rpg bantuan*)
▸ *.rpg stat <fumo>* — lihat stat satu fumo (alias *.rpg fumo*)
▸ *.rpg tim [nama...]* — lihat/tambah tim (keluar/kosong/auto) (maks ${V().rpg_tim_maks})
▸ *.rpg petualangan <map>* — bertarung lawan yokai, cari hadiah & drop item
▸ *.rpg adu @user* · *.rpg terima* / *.rpg tolak* — adu PvP antar pemain (grup)
▸ *.toprpg* — 10 power tim Fumo RPG tertinggi
▸ *.toprpg wallet* — 10 RPG Coin terbanyak
▸ *.rpg store* — katalog item bernomor · *.rpg beli <nomor|nama> [jumlah]* — beli item
▸ *.rpg item* — tas item · *.rpg item auto* — pasang item otomatis
▸ *.rpg pakai <item> <fumo...>* — pakai item (HP/stamina, bisa banyak fumo / all = fumo tim)
▸ *.rpg pasang <slot> <item> <fumo>* · *.rpg lepas <slot> <fumo>*
▸ *.rpg tim pasang <item>* · *.rpg tim lepas <item>* — item tim sekali pakai (maks ${V().rpg_tim_item_maks})
▸ *.rpg upgrade <fumo>* — naikkan level fumo (material + RPG Coin)
▸ *.rpg bintang <fumo>* — naikkan bintang fumo (dupe + material + RPG Coin, maks ⭐${BINTANG_MAKS})
▸ *.rpg upgradeitem <item> [salinan]* — naikkan level 1 salinan item (Kristal Youkai + RPG Coin)
▸ *.rpg tukar <jumlah>* — beli RPG Coin dengan wallet (1 🪙 = ${api.rp(V().rpg_harga_coin)})
▸ *.rpg jual <jumlah>* — jual RPG Coin ke wallet (1 🪙 = ${api.rp(V().rpg_harga_jual_coin)})`,
    },
    cmds: ['.rpg', '.toprpg'],
    run,
    flush,
    abortPrivate,
    abortGroup,
    abortUser,
    abortAll,
    expose: { profileLine, go: rpgGo },
    _sim: { load, recOf, bantuanText, statusText, timText, storeText, itemText, rpgGo, skillAktif, biayaUpgrade, biayaMaterialLevel, biayaBintang, biayaUpgradeItem, biayaMaterialUpgradeItem, xpPetualangan, staminaMaksFumo, staminaMaksFumoOf, hadiahLevelRpg, totalHadiahLevelRpg, MAX_XP, MATERIAL_ID, KRISTAL_ID, ITEM_SALINAN_MAKS, BINTANG_MAKS, jumlahMaterial, pakaiMaterial, tambahMaterial, jumlahItem, tambahItemKeTas, pakaiItemStok, levelsOf, levelSalinan, salinanDipakai, salinanTidakTerpakai, salinanTerbaik, daftarToko, materialHarianSisa, MAPS, simulasi, simulasiAdu, mesinTempur, itemTimList, pakaiItemTim, simpanHpPasukan, staminaSekarang, setStamina, hpSekarang, setHp, statFumo, tambahXpFumo, tambahXpRpg, totalTim, timAuto, autoItem, kekuatanDasar, cmdTim, cmdItem, cmdPakai, cmdUpgrade, cmdBintang, cmdJual, cmdPetualangan, cmdAdu, cmdTerima, cmdTolak, cmdTopRpg, cmdStore, cmdBeli, cmdUpgradeItem, petaText, battleFrame, teksHasil, aduFrame, teksHasilAdu, animasiPertarungan, animasiAdu, BATTLE_EDIT_MAKS, BATTLE_LOG_MAKS, XP_PVP, pendingAdu, cmdStat, statText, statListText, itemPasangFumo, logTampil },
  }
}
