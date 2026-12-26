// modul/pancing/index.js — minigame mancing: lempar kail, tunggu gigitan, balas "tarik" dalam jendela waktu.
// Hasil ditentukan di awal lemparan, disimpan dulu, animasi hanya menampilkan hasil (satu pesan diedit beberapa kali, pola .slot).
// Non-direct: lewat playerCommand + hook onText (balasan "tarik"). Wajib .daftar.
// Data di pancing.json: market (harga per kg lazy), players (joran, umpan, tangkap, tangkapan, rekor, lokasi, kuota, cooldown),
// grup (rekor ikan terberat per pemain per grup untuk .topikan).
// Ikan bisa dijual (.jual ikan) atau dimakan (.makan ikan, lewat modul kebutuhan).
// Daftar lokasi, ikan, item non-ikan, joran, dan umpan ada di data.js (mudah ditambah).
const { LOCATIONS, IKAN, SAMPAH, JORAN, UMPAN, RARITY } = require('./data')

const SEMUA_ITEM = [...IKAN, ...SAMPAH]
const ITEM_BY_ID = new Map(SEMUA_ITEM.map((x) => [x.id, x]))
const IKAN_BY_ID = new Map(IKAN.map((x) => [x.id, x]))
const LOC_BY_ID = new Map(LOCATIONS.map((x) => [x.id, x]))
const JORAN_BY_ID = new Map(JORAN.map((x) => [x.id, x]))
const UMPAN_BY_ID = new Map(UMPAN.map((x) => [x.id, x]))
const TANGKAP_MAKS = 300
const BEBAN_MAKS = 999
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const kgTeks = (b) => `${Number(b).toFixed(2).replace('.', ',')} kg`

// Nomor hari menurut tanggal lokal bot.
function hariLokal(ts = Date.now()) {
  const d = new Date(ts)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

function cariLokasi(tok) {
  const t = String(tok || '').toLowerCase()
  if (!t) return null
  if (LOC_BY_ID.has(t)) return LOC_BY_ID.get(t)
  const exact = LOCATIONS.find((x) => x.nama.toLowerCase() === t)
  if (exact) return exact
  const cocok = LOCATIONS.filter((x) => x.id.includes(t) || x.nama.toLowerCase().includes(t))
  return cocok.length === 1 ? cocok[0] : null
}

function cariUmpan(tok) {
  const t = String(tok || '').toLowerCase()
  if (!t) return null
  if (UMPAN_BY_ID.has(t)) return UMPAN_BY_ID.get(t)
  const exact = UMPAN.find((x) => x.nama.toLowerCase() === t)
  if (exact) return exact
  const cocok = UMPAN.filter((x) => x.id.includes(t) || x.nama.toLowerCase().includes(t))
  return cocok.length === 1 ? cocok[0] : null
}

module.exports = (api) => {
  const store = api.makeJsonStore('./pancing.json', 'pancing.json')
  let data = null
  const busy = new Set() // pemain yang animasi lemparannya sedang berjalan
  const aktif = new Map() // key -> state gigitan yang menunggu balasan "tarik"

  const v = () => api.core.PENGATURAN.v
  const angka = (x, def) => (Number.isFinite(Number(x)) ? Number(x) : def)
  const cfg = () => ({
    gigitPeluang: clamp(angka(v().pancing_gigit_peluang, 65), 0, 100),
    jendelaDetik: clamp(angka(v().pancing_jendela_detik, 6), 1, 60),
    cooldownDetik: clamp(angka(v().pancing_cooldown_detik, 30), 0, 3600),
    kuotaHarian: Math.floor(clamp(angka(v().pancing_kuota_harian, 20), 0, 100000)),
    sampahPersen: clamp(angka(v().pancing_sampah_persen, 10), 0, 100),
    senarPersen: clamp(angka(v().pancing_senar_persen, 4), 0, 100),
    langkahMenit: Math.floor(clamp(angka(v().pancing_langkah_menit, 15), 1, 1440)),
    gejolak: clamp(angka(v().pancing_gejolak_persen, 100) / 100, 0.1, 5),
  })
  const hargaUmpan = (u) => {
    if (!u || !u.hargaKey) return 0
    const n = Math.floor(Number(v()[u.hargaKey]))
    return Number.isFinite(n) && n >= 0 ? n : u.hargaDef
  }

  function angkaPositif(x, def) {
    const n = Math.floor(Number(x))
    return Number.isFinite(n) && n > 0 ? n : def
  }

  function load() {
    if (data) return data
    const raw = store.read()
    const now = Date.now()
    const marketRaw = isObj(raw.market) ? raw.market : {}
    const itemsRaw = isObj(marketRaw.items) ? marketRaw.items : {}
    const items = {}
    for (const it of SEMUA_ITEM) {
      const p = itemsRaw[it.id]?.price
      items[it.id] = { price: clamp(angkaPositif(p, it.hargaKg), Math.round(it.hargaKg * 0.5), Math.round(it.hargaKg * 2)) }
    }
    const t = Number.isFinite(Number(marketRaw.t)) && Number(marketRaw.t) > 0 ? Math.min(Number(marketRaw.t), now) : now
    const players = {}
    const pRaw = isObj(raw.players) ? raw.players : {}
    for (const [key, p] of Object.entries(pRaw)) {
      if (!isObj(p)) continue
      const joran = JORAN_BY_ID.has(p.joran) ? p.joran : 'bambu'
      const umpan = {}
      if (isObj(p.umpan)) {
        for (const u of UMPAN) {
          if (u.id === 'tanpa') continue
          const q = Math.floor(Number(p.umpan[u.id]))
          if (Number.isFinite(q) && q > 0) umpan[u.id] = Math.min(BEBAN_MAKS, q)
        }
      }
      const tangkap = []
      if (Array.isArray(p.tangkap)) {
        for (const c of p.tangkap) {
          if (!isObj(c) || !ITEM_BY_ID.has(c.id)) continue
          const berat = Math.round(Number(c.berat) * 100) / 100
          if (!Number.isFinite(berat) || berat <= 0) continue
          tangkap.push({ id: c.id, berat })
          if (tangkap.length >= TANGKAP_MAKS) break
        }
      }
      let rekor = null
      if (isObj(p.rekor) && IKAN_BY_ID.has(p.rekor.id)) {
        const berat = Math.round(Number(p.rekor.berat) * 100) / 100
        if (Number.isFinite(berat) && berat > 0) rekor = { id: p.rekor.id, berat }
      }
      const kuotaRaw = isObj(p.kuota) ? p.kuota : {}
      const kuotaHari = Number.isFinite(Number(kuotaRaw.hari)) ? Math.floor(Number(kuotaRaw.hari)) : 0
      const kuotaPakai = Number.isFinite(Number(kuotaRaw.pakai)) && Number(kuotaRaw.pakai) > 0 ? Math.floor(Number(kuotaRaw.pakai)) : 0
      const cd = Number(p.cooldown)
      players[key] = {
        joran,
        umpan,
        tangkap,
        tangkapan: Math.max(0, Math.floor(Number(p.tangkapan) || 0)),
        rekor,
        lokasi: LOC_BY_ID.has(p.lokasi) ? p.lokasi : 'kolam',
        kuota: { hari: kuotaHari, pakai: kuotaPakai },
        cooldown: Number.isFinite(cd) && cd > 0 ? Math.floor(cd) : 0,
      }
    }
    const grup = {}
    if (isObj(raw.grup)) {
      for (const [jid, rec] of Object.entries(raw.grup)) {
        if (!isObj(rec)) continue
        const best = {}
        for (const [key, b] of Object.entries(rec)) {
          if (!isObj(b) || !IKAN_BY_ID.has(b.id)) continue
          const berat = Math.round(Number(b.berat) * 100) / 100
          if (!Number.isFinite(berat) || berat <= 0) continue
          const ts = Number(b.ts)
          best[key] = {
            nama: String(b.nama || '').slice(0, 40),
            id: b.id,
            berat,
            ts: Number.isFinite(ts) && ts > 0 ? Math.floor(ts) : 0,
          }
        }
        if (Object.keys(best).length) grup[jid] = best
      }
    }
    data = { market: { t, items }, players, grup }
    return data
  }
  const persist = () => store.save(data)

  function gaussian() {
    let u = 0; let w = 0
    while (u === 0) u = Math.random()
    while (w === 0) w = Math.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w)
  }

  // Harga per kg bergerak malas (lazy) sesuai waktu yang lewat, mirip pasar .aset.
  function updateMarket(now = Date.now()) {
    const d = load()
    if (now <= d.market.t) return false
    const c = cfg()
    const stepMs = c.langkahMenit * 60000
    let steps = Math.floor((now - d.market.t) / stepMs)
    if (steps <= 0) return false
    if (steps > 5000) steps = 5000
    const fracHari = stepMs / 86400000
    for (const it of SEMUA_ITEM) {
      const m = d.market.items[it.id]
      let price = m.price
      const drift = 0.0002 * fracHari
      const vol = 0.003 * Math.sqrt(fracHari) * c.gejolak
      const lo = it.hargaKg * 0.5
      const hi = it.hargaKg * 2
      for (let i = 0; i < steps; i++) {
        price *= Math.exp(drift + vol * gaussian())
        if (price < lo) price = lo
        if (price > hi) price = hi
      }
      m.price = Math.max(1, Math.round(price))
    }
    d.market.t = now
    persist()
    return true
  }
  const harga = (id) => load().market.items[id].price

  function playerOf(key, now = Date.now()) {
    const d = load()
    let p = d.players[key]
    if (!p) {
      p = d.players[key] = {
        joran: 'bambu', umpan: {}, tangkap: [], tangkapan: 0, rekor: null,
        lokasi: 'kolam', kuota: { hari: hariLokal(now), pakai: 0 }, cooldown: 0,
      }
    }
    return p
  }

  function kuotaHariIni(p, now = Date.now()) {
    const h = hariLokal(now)
    if (p.kuota.hari !== h) p.kuota = { hari: h, pakai: 0 }
    return p.kuota.pakai
  }

  function levelPemain(rec) {
    const xp = Number(rec?.xp) || 0
    if (api.level?.levelOf) return api.level.levelOf(xp)
    return Math.max(0, Math.floor(Number(rec?.level) || 0))
  }

  function bulatBerat(b) {
    return Math.max(0.01, Math.round(b * 100) / 100)
  }

  // Undi hasil satu lemparan SEKARANG (sebelum animasi): sepi, putus, sampah, atau ikan.
  function rollHasil(p, lokasiId, umpanId) {
    const c = cfg()
    const j = JORAN_BY_ID.get(p.joran) || JORAN[0]
    const u = UMPAN_BY_ID.get(umpanId) || UMPAN[0]
    const gigit = clamp(c.gigitPeluang + u.gigit, 0, 100)
    if (Math.random() * 100 >= gigit) return { outcome: 'sepi' }
    const putus = clamp(c.senarPersen * j.putus, 0, 100)
    if (Math.random() * 100 < putus) return { outcome: 'putus' }
    if (Math.random() * 100 < c.sampahPersen) {
      const it = SAMPAH[Math.floor(Math.random() * SAMPAH.length)]
      return { outcome: 'ikan', item: it, berat: bulatBerat(it.minKg + Math.random() * (it.maxKg - it.minKg)), sampah: true }
    }
    const kandidat = IKAN.filter((x) => x.lokasi === lokasiId)
    const bobot = {
      biasa: 100,
      langka: 18 * (j.langka || 1) * (u.langka || 1),
      legendaris: 1.2 * (j.legendaris || 1) * (u.legendaris || 1),
    }
    const total = kandidat.reduce((s, x) => s + (bobot[x.rarity] || 0), 0)
    let rarity = 'biasa'
    if (total > 0) {
      let r = Math.random() * total
      for (const k of ['biasa', 'langka', 'legendaris']) {
        r -= kandidat.filter((x) => x.rarity === k).length * bobot[k]
        if (r < 0) { rarity = k; break }
      }
    }
    let daftar = kandidat.filter((x) => x.rarity === rarity)
    if (!daftar.length) {
      rarity = 'biasa'
      daftar = kandidat.filter((x) => x.rarity === 'biasa')
    }
    if (!daftar.length) return { outcome: 'sepi' }
    const it = daftar[Math.floor(Math.random() * daftar.length)]
    return { outcome: 'ikan', item: it, berat: bulatBerat(it.minKg + Math.random() * (it.maxKg - it.minKg)), sampah: false }
  }

  // ===== Teks hasil =====
  const rarityTeks = (r) => {
    const x = RARITY[r] || RARITY.biasa
    return `${x.ikon} ${x.nama}`
  }

  function teksDapat(hasil, joran, umpan, lokasi, info) {
    const { THIN, rp } = api.core
    const it = hasil.item
    const price = harga(it.id)
    const nilai = Math.max(1, Math.round(price * hasil.berat))
    const head = `📍 ${lokasi.nama} · 🎣 ${joran.nama} · 🪱 ${umpan.nama}`
    if (hasil.sampah) {
      return `🎣 *DAPATAN?!*\n${THIN}\n${it.ikon} *${it.nama}* — bukan ikan, cuma sampah 😅\n⚖️ Berat: *${kgTeks(hasil.berat)}*\n💰 Harga pasar: ${rp(price)}/kg · nilai ${rp(nilai)}\n${head}\n📦 Keranjang: ${info.jumlah}/${TANGKAP_MAKS}`
    }
    return `🎣 *DAPATAN!*\n${THIN}\n${it.ikon} *${it.nama}* · ${rarityTeks(it.rarity)}\n⚖️ Berat: *${kgTeks(hasil.berat)}*\n💰 Harga pasar: ${rp(price)}/kg · nilai ${rp(nilai)}\n🍽️ Isi lapar: +${it.isi}% (bisa dimakan *.makan ikan ${it.id}*)\n${info.rekorBaru ? '🏆 *Rekor pribadi baru!*\n' : ''}${head}\n📦 Keranjang: ${info.jumlah}/${TANGKAP_MAKS}`
  }

  function teksLepas(hasil) {
    const { THIN } = api.core
    const it = hasil.item
    return `🎣 *IKAN LEPAS!*\n${THIN}\nKamu terlambat menarik kail!${it ? `\n${it.ikon} *${it.nama}* (${kgTeks(hasil.berat)}) berhasil lolos.` : ''}\n🪱 Umpan tetap terpakai. Coba lagi setelah jeda.`
  }

  function teksSepi(umpan) {
    const { THIN } = api.core
    return `🌊 *KAIL KOSONG*\n${THIN}\nTidak ada ikan yang menggigit umpannya.${umpan.id === 'tanpa' ? '\n💡 Pakai umpan dari *.tokopancing* supaya lebih mudah dapat gigitan.' : '\n🪱 Umpanmu tetap terpakai.'}`
  }

  function teksPutus(umpan) {
    const { THIN } = api.core
    return `💥 *SENAR PUTUS!*\n${THIN}\nTarikan ikan terlalu kuat sampai senarmu putus!${umpan.id === 'tanpa' ? '' : `\n🪱 Umpan *${umpan.nama}* ikut hilang.`}\n💡 Joran lebih bagus (fiber/karbon) mengurangi peluang senar putus.`
  }

  // ===== Kirim / edit pesan animasi =====
  async function editPesan(msgKey, jid, teks) {
    const sock = api.getSock?.()
    if (!sock) return false
    try {
      if (msgKey) { await sock.sendMessage(jid, { text: teks, edit: msgKey }); return true }
      await sock.sendMessage(jid, { text: teks })
      return true
    } catch (e) {
      api.core.log(`⚠️ .pancing gagal edit/send: ${String(e.message).split('\n')[0]}`)
      return false
    }
  }

  async function kirimFinal(jid, msgKey, teks) {
    const ok = await editPesan(msgKey, jid, teks)
    if (ok || !msgKey) return
    await editPesan(null, jid, teks) // cadangan: kirim pesan baru bila edit gagal
  }

  function catatTangkapan(key, jid, hasil, nama) {
    const now = Date.now()
    const d = load()
    const p = playerOf(key, now)
    const it = hasil.item
    p.tangkap.push({ id: it.id, berat: hasil.berat })
    let rekorBaru = false
    if (!hasil.sampah) {
      p.tangkapan += 1
      if (!p.rekor || hasil.berat > p.rekor.berat) { p.rekor = { id: it.id, berat: hasil.berat }; rekorBaru = true }
      if (jid && jid.endsWith('@g.us')) {
        const g = d.grup[jid] || (d.grup[jid] = {})
        const cur = g[key]
        if (!cur || hasil.berat > cur.berat) g[key] = { nama: String(nama || 'Pemancing').slice(0, 40), id: it.id, berat: hasil.berat, ts: now }
      }
      try { api.medali?.sync?.(key) } catch {}
    }
    persist()
    api.core.log(`🎣 .pancing ${key} dapat ${it.id} ${hasil.berat}kg${rekorBaru ? ' (rekor)' : ''}`)
    return { jumlah: p.tangkap.length, rekorBaru }
  }

  async function mainkan(c, key, p, hasil, joran, umpan, lokasi, ccfg, nama) {
    const { log, THIN } = api.core
    const head = `📍 ${lokasi.nama} · 🎣 ${joran.nama} · 🪱 ${umpan.nama}`
    let msgKey = null
    try {
      const sent = await c.send({ text: `🎣 Kail dilempar...\n${head}` }, { quoted: c.msg })
      msgKey = sent?.key || null
    } catch (e) {
      log(`⚠️ .pancing gagal kirim lemparan: ${String(e.message).split('\n')[0]}`)
      return
    }
    if (!msgKey || api.isShuttingDown?.()) return
    try {
      await api.sleep(api.rand(600, 1000))
      if (api.isShuttingDown()) return
      await editPesan(msgKey, c.jid, `⏳ Menunggu...\n${head}`)
      if (hasil.outcome === 'sepi') {
        await api.sleep(api.rand(1200, 1800))
        if (api.isShuttingDown()) return
        await editPesan(msgKey, c.jid, `🌊 Kail sepi... tidak ada yang menyentuh umpannya.\n${head}`)
        await api.sleep(api.rand(700, 1100))
        await kirimFinal(c.jid, msgKey, teksSepi(umpan))
        return
      }
      if (hasil.outcome === 'putus') {
        await api.sleep(api.rand(1200, 1800))
        if (api.isShuttingDown()) return
        await editPesan(msgKey, c.jid, `💥 Tarikan sangat kuat! Senarmu menegang...\n${head}`)
        await api.sleep(api.rand(700, 1100))
        await kirimFinal(c.jid, msgKey, teksPutus(umpan))
        return
      }
      // Ada gigitan: beri jendela waktu untuk balas "tarik".
      await api.sleep(api.rand(1000, 1600))
      if (api.isShuttingDown()) return
      const detik = ccfg.jendelaDetik + (joran.jendela || 0)
      const state = {
        key, jid: c.jid, msgKey, name: nama, hasil, joran, umpan, lokasi,
        selesai: false, expires: Date.now() + detik * 1000, timer: null,
      }
      const sudahAda = aktif.has(key)
      if (sudahAda) {
        await kirimFinal(c.jid, msgKey, teksLepas(hasil))
        return
      }
      aktif.set(key, state)
      state.timer = setTimeout(() => { selesaiLepas(state) }, detik * 1000)
      if (state.timer.unref) state.timer.unref()
      await editPesan(msgKey, c.jid, `❗ Ada gigitan! Balas *tarik* dalam *${detik} detik*.\n${head}`)
    } catch (e) {
      log(`⚠️ .pancing animasi: ${String(e.message).split('\n')[0]}`)
      const st = aktif.get(key)
      if (st && st.msgKey === msgKey && !st.selesai) {
        st.selesai = true
        aktif.delete(key)
        if (st.timer) clearTimeout(st.timer)
      }
    }
  }

  function selesaiLepas(state) {
    if (state.selesai) return
    state.selesai = true
    aktif.delete(state.key)
    kirimFinal(state.jid, state.msgKey, teksLepas(state.hasil)).catch(() => {})
  }

  async function onText(c) {
    if (!c || !c.text || c.msg?.key?.fromMe) return false
    if (!/^tarik\b/i.test(String(c.text).trim())) return false
    const key = api.userFind(api.senderNums(c.msg))
    if (!key) return false
    const state = aktif.get(key)
    if (!state || state.selesai) return false
    if (state.jid !== c.jid) return false
    if (Date.now() > state.expires) {
      state.selesai = true
      if (state.timer) clearTimeout(state.timer)
      aktif.delete(key)
      await kirimFinal(state.jid, state.msgKey, teksLepas(state.hasil))
      return true
    }
    state.selesai = true
    if (state.timer) clearTimeout(state.timer)
    aktif.delete(key)
    // Simpan hasil tangkapan dulu, baru tampilkan hasil akhir.
    const info = catatTangkapan(key, state.jid, state.hasil, state.name)
    await kirimFinal(state.jid, state.msgKey, teksDapat(state.hasil, state.joran, state.umpan, state.lokasi, info))
    return true
  }

  // ===== Teks bantuan / lokasi / toko =====
  function daftarLokasi(rec, p) {
    return LOCATIONS.map((l) => {
      const lv = levelPemain(rec)
      const buka = lv >= l.level
      return `${buka ? l.ikon : '🔒'} *${l.nama}* — ${buka ? `level ${l.level}${p.lokasi === l.id ? ' · lokasi terakhir' : ''}` : `perlu level ${l.level}`} · _${l.ket}_`
    }).join('\n')
  }

  function helpTeks(me) {
    const { THIN, rp } = api.core
    const p = playerOf(me.key)
    const c = cfg()
    const j = JORAN_BY_ID.get(p.joran) || JORAN[0]
    const pakai = kuotaHariIni(p)
    const stok = UMPAN.filter((u) => u.id !== 'tanpa').map((u) => `${u.nama} x${p.umpan[u.id] || 0}`).join(' · ')
    const rekor = p.rekor ? `${IKAN_BY_ID.get(p.rekor.id).nama} (${kgTeks(p.rekor.berat)})` : '-'
    const kuotaTeks = c.kuotaHarian > 0 ? `${pakai}/${c.kuotaHarian}` : `${pakai}/tanpa batas`
    return `🎣 *PANCING*\n${THIN}\n📍 *Lokasi* (terbuka sesuai level)\n${daftarLokasi(me.rec, p)}\n\n🎣 Joran: *${j.nama}* (${j.ket})\n🪱 Umpan: ${stok}\n🏆 Rekor pribadi: ${rekor}\n📦 Keranjang: ${p.tangkap.length}/${TANGKAP_MAKS} tangkapan\n📅 Kuota hari ini: ${kuotaTeks}\n${THIN}\n▸ *.pancing* — lempar kail di lokasi terakhir tanpa umpan\n▸ *.pancing <lokasi> [umpan]* — pilih lokasi & umpan (cacing/udang/premium), contoh: *.pancing sungai udang*\n▸ *.tokopancing* — beli joran & umpan\n▸ *.inventory mancing* — stok umpan, joran & hasil tangkapan\n▸ *.jual ikan [jenis|semua]* — jual hasil tangkapan (harga per kg bergerak)\n▸ *.makan ikan [nama]* — makan ikan, menambah bar lapar\n▸ *.topikan* — ikan terberat di grup\n\n❗ Saat muncul *Ada gigitan!*, balas *tarik* sebelum waktu habis (${c.jendelaDetik} dtk + bonus joran). Kalau terlambat, ikan lepas.\n💡 Penghasilan pancing di bawah kerja serabutan; pakai *.kerja* untuk upah tetap. Harga umpan & jual bisa berubah pelan.`
  }

  function tokoTeks(p) {
    const { THIN, rp } = api.core
    const idx = JORAN.findIndex((x) => x.id === p.joran)
    const now = JORAN[idx] || JORAN[0]
    const next = JORAN[idx + 1]
    const nextTeks = next
      ? `➡️ Upgrade berikutnya: *${next.nama}* — ${rp(next.harga)}\n   _${next.ket}_ · langka x${next.langka}, legendaris x${next.legendaris}, jendela tarik +${next.jendela} dtk`
      : '✨ Kamu sudah memakai joran terbaik.'
    const daftarUmpan = UMPAN.filter((u) => u.id !== 'tanpa').map((u) => {
      const tambah = u.gigit > 0 ? `+${u.gigit}%` : `${u.gigit}%`
      return `▸ *${u.nama}* (\`${u.id}\`) — ${rp(hargaUmpan(u))} · peluang gigit ${tambah}, langka x${u.langka}, legendaris x${u.legendaris} · _${u.ket}_`
    }).join('\n')
    return `🎣 *TOKO PANCING*\n${THIN}\n🎣 Joran: *${now.nama}*\n   _${now.ket}_ · langka x${now.langka}, legendaris x${now.legendaris}, jendela tarik +${now.jendela} dtk\n${nextTeks}\n\n🪱 *Umpan* (sekali pakai)\n${daftarUmpan}\n${THIN}\n▸ *.tokopancing beli <cacing|udang|premium> [jumlah]* — beli umpan\n▸ *.tokopancing joran <bambu|fiber|karbon>* — upgrade joran (bertahap, satu tingkat berikutnya)\n▸ *.inventory mancing* — cek stok umpan, joran & hasil tangkapan\n▸ *.pancing [lokasi] [umpan]* — lempar kail\n▸ *.jual ikan [jenis|semua]* — jual hasil tangkapan\n▸ *.makan ikan [nama]* — makan ikan\n▸ *.topikan* — ikan terberat di grup`
  }

  // ===== .pancing =====
  async function cmdPancing(c) {
    const { NEED_DAFTAR, judolGet, log, playerSelf } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(NEED_DAFTAR)
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak perlu memancing.')
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const sub = (toks[0] || '').toLowerCase()
    if (sub && ['bantuan', 'help', 'info'].includes(sub)) return c.reply(helpTeks(me))
    const now = Date.now()
    const p = playerOf(me.key, now)
    if (aktif.has(me.key)) return c.reply('❗ Ada ikan yang sedang menggigit! Balas *tarik* dulu sebelum memancing lagi.')
    if (busy.has(me.key)) return c.reply('⏳ Kamu masih memancing. Tunggu lemparan ini selesai.')
    if (p.tangkap.length >= TANGKAP_MAKS) return c.reply(`📦 Keranjang ikatanmu penuh (${p.tangkap.length}/${TANGKAP_MAKS}). Jual dulu dengan *.jual ikan* sebelum memancing lagi.`)

    let lokasi = null
    let umpanTok = ''
    if (!toks.length) {
      lokasi = LOC_BY_ID.get(p.lokasi) || LOCATIONS[0]
    } else {
      const lok = cariLokasi(toks[0])
      if (lok) {
        lokasi = lok
        umpanTok = toks[1] || ''
      } else {
        const um = cariUmpan(toks[0])
        if (um) {
          lokasi = LOC_BY_ID.get(p.lokasi) || LOCATIONS[0]
          umpanTok = toks[0]
        } else {
          return c.reply(`❌ Lokasi *${toks[0]}* tidak dikenal. Lokasi: ${LOCATIONS.map((l) => l.nama).join(', ')}.\nGunakan: *.pancing [lokasi] [umpan]* · bantuan: *.pancing bantuan*`)
        }
      }
    }
    const umpan = umpanTok ? cariUmpan(umpanTok) : UMPAN_BY_ID.get('tanpa')
    if (!umpan) return c.reply(`❌ Umpan *${umpanTok}* tidak dikenal. Pilihan: tanpa, cacing, udang, premium.`)
    const lv = levelPemain(me.rec)
    if (lv < lokasi.level) return c.reply(`🔒 *${lokasi.nama}* terkunci. Perlu level ${lokasi.level}, levelmu sekarang ${lv}. Lihat *.level*.`)

    const ccfg = cfg()
    if (p.cooldown > now) {
      const sisa = Math.ceil((p.cooldown - now) / 1000)
      return c.reply(`⏳ Kail masih kering. Tunggu *${sisa} detik* lagi sebelum memancing.`)
    }
    const pakai = kuotaHariIni(p, now)
    if (ccfg.kuotaHarian > 0 && pakai >= ccfg.kuotaHarian) {
      return c.reply(`📅 Kuota memancing hari ini sudah habis (${pakai}/${ccfg.kuotaHarian} lemparan). Kuota reset pukul 00.00 waktu bot.`)
    }
    if (umpan.id !== 'tanpa') {
      const punya = p.umpan[umpan.id] || 0
      if (punya < 1) return c.reply(`🪱 Umpan *${umpan.nama}* habis. Beli dulu di *.tokopancing beli ${umpan.id} 1* (${api.core.rp(hargaUmpan(umpan))}).`)
    }

    // Pakai umpan, kuota, dan jeda dulu; hasil diundi sekarang.
    if (umpan.id !== 'tanpa') {
      p.umpan[umpan.id] = (p.umpan[umpan.id] || 0) - 1
      if (p.umpan[umpan.id] <= 0) delete p.umpan[umpan.id]
    }
    p.kuota = { hari: hariLokal(now), pakai: pakai + 1 }
    p.cooldown = now + ccfg.cooldownDetik * 1000
    p.lokasi = lokasi.id
    const joran = JORAN_BY_ID.get(p.joran) || JORAN[0]
    const hasil = rollHasil(p, lokasi.id, umpan.id)
    persist()
    log(`🎣 .pancing ${me.key} ${lokasi.id}/${umpan.id}: ${hasil.outcome}${hasil.item ? ` ${hasil.item.id} ${hasil.berat}kg` : ''}`)
    // Langkah medali Financial Freedom...?: hanya dihitung bila memakai umpan (bukan tanpa umpan), hasil apa pun tetap dihitung.
    if (umpan.id !== 'tanpa') { try { api.medali?.catat?.(me.key, 'finansial', 'mancing', c) } catch {} }
    busy.add(me.key)
    try {
      await mainkan(c, me.key, p, hasil, joran, umpan, lokasi, ccfg, me.rec.nama || 'Pemancing')
    } finally {
      busy.delete(me.key)
    }
  }

  // ===== .tokopancing =====
  async function cmdTokoPancing(c) {
    const { NEED_DAFTAR, THIN, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp, userSave } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const sub = (toks[0] || '').toLowerCase()
    const p = playerOf(me.key)
    if (!sub) return c.reply((api.kebutuhan?.tukangParkir?.(me) || '') + tokoTeks(p))

    if (sub === 'beli') {
      if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa berbelanja.')
      const u = cariUmpan(toks[1])
      if (!u || u.id === 'tanpa') return c.reply('🛒 Gunakan: *.tokopancing beli <cacing|udang|premium> [jumlah]*')
      const qty = toks[2] ? api.parseAmount(toks[2]) : 1
      if (!qty || qty < 1 || qty > BEBAN_MAKS) return c.reply(`❌ Jumlah tidak valid (1-${BEBAN_MAKS}). Contoh: *.tokopancing beli cacing 5*`)
      const punya = p.umpan[u.id] || 0
      if (punya + qty > BEBAN_MAKS) return c.reply(`❌ Stok *${u.nama}* akan melebihi batas ${BEBAN_MAKS}. Stokmu sekarang ${punya}.`)
      const hargaSatuan = hargaUmpan(u)
      const total = hargaSatuan * qty
      if (!Number.isSafeInteger(total) || total < 0) return c.reply('❌ Total harga tidak valid.')
      const pr = pinjolSettle(me.key)
      if (me.rec.wallet < total) return c.reply(`❌ Saldo tidak cukup. ${qty} ${u.nama} = ${rp(total)}, saldo kamu ${rp(me.rec.wallet)}.` + pinjolTail(pr))
      me.rec.wallet -= total
      p.umpan[u.id] = punya + qty
      persist()
      userSave()
      log(`🎣 .tokopancing beli ${me.key} ${u.id} x${qty} = ${total}`)
      return c.reply(`✅ *BELI UMPAN*\n${THIN}\nKamu membeli *${qty} ${u.nama}*.\n💸 Total: ${rp(total)}\n💰 Saldo: ${rp(me.rec.wallet)}\n🪱 Stok ${u.nama}: ${p.umpan[u.id]}` + pinjolTail(pr))
    }

    if (sub === 'joran' || sub === 'upgrade') {
      if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa berbelanja.')
      const tok = (toks[1] || '').toLowerCase()
      const target = JORAN.find((x) => x.id === tok || x.nama.toLowerCase() === tok) || JORAN.find((x) => tok && (x.id.includes(tok) || x.nama.toLowerCase().includes(tok)))
      if (!target) return c.reply('🛒 Gunakan: *.tokopancing joran <bambu|fiber|karbon>*')
      const idxNow = JORAN.findIndex((x) => x.id === p.joran)
      const idxTarget = JORAN.findIndex((x) => x.id === target.id)
      const berikut = JORAN[idxNow + 1]
      if (idxTarget <= idxNow) return c.reply(`🎣 Kamu sudah memakai *${JORAN[idxNow].nama}*.${berikut ? ` Upgrade berikutnya: *.tokopancing joran ${berikut.id}* (${rp(berikut.harga)}).` : ' Itu sudah joran terbaik.'}`)
      if (idxTarget > idxNow + 1) return c.reply(`🔒 Upgrade joran harus bertahap. Kamu masih memakai *${JORAN[idxNow].nama}*, beli dulu *${berikut.nama}* (${rp(berikut.harga)}) sebelum *${target.nama}*.\nGunakan: *.tokopancing joran ${berikut.id}*`)
      const pr = pinjolSettle(me.key)
      if (me.rec.wallet < target.harga) return c.reply(`❌ Saldo tidak cukup. *${target.nama}* = ${rp(target.harga)}, saldo kamu ${rp(me.rec.wallet)}.` + pinjolTail(pr))
      me.rec.wallet -= target.harga
      p.joran = target.id
      persist()
      userSave()
      log(`🎣 .tokopancing joran ${me.key} -> ${target.id} (${target.harga})`)
      return c.reply(`✅ *UPGRADE JORAN*\n${THIN}\nSekarang kamu memakai *${target.nama}*!\n_${target.ket}_\n💰 Peluang langka x${target.langka} · legendaris x${target.legendaris} · jendela tarik +${target.jendela} dtk\n💸 Biaya: ${rp(target.harga)}\n💰 Saldo: ${rp(me.rec.wallet)}` + pinjolTail(pr))
    }

    return c.reply(tokoTeks(p))
  }

  // ===== .jual ikan [jenis|semua] =====
  async function cmdJual(c) {
    const { NEED_DAFTAR, THIN, WALLET_MAX, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp, userSave } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    if ((toks[0] || '').toLowerCase() !== 'ikan') return c.reply('🛒 Gunakan: *.jual ikan [jenis|semua]* — jual ikan hasil pancingan dengan harga pasar per kg saat ini.')
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa menjual ikan.')
    const now = Date.now()
    updateMarket(now)
    const p = playerOf(me.key, now)
    if (!p.tangkap.length) return c.reply(`🐟 Keranjangmu kosong. Mancing dulu dengan *.pancing*!`)
    const tok = (toks[1] || '').toLowerCase()
    const semua = !tok || tok === 'semua' || tok === 'all'
    let target = p.tangkap
    if (!semua) {
      const cocok = (it) => it.id === tok || it.nama.toLowerCase() === tok || it.nama.toLowerCase().includes(tok) || it.id.includes(tok)
      target = p.tangkap.filter((x) => cocok(ITEM_BY_ID.get(x.id)))
      if (!target.length) return c.reply(`❌ Kamu tidak punya *${toks[1]}* di keranjang. Lihat isinya dengan *.inventory ikan*.`)
    }
    const rincian = new Map()
    let total = 0
    for (const x of target) {
      const it = ITEM_BY_ID.get(x.id)
      const price = harga(it.id)
      const nilai = Math.max(1, Math.round(price * x.berat))
      total += nilai
      const r = rincian.get(it.id) || { it, jumlah: 0, berat: 0, price, nilai: 0 }
      r.jumlah += 1
      r.berat += x.berat
      r.nilai += nilai
      rincian.set(it.id, r)
    }
    if (!Number.isSafeInteger(total) || total <= 0) return c.reply('❌ Total harga jual tidak valid.')
    if (semua) p.tangkap = []
    else p.tangkap = p.tangkap.filter((x) => !target.includes(x))
    const pr = pinjolSettle(me.key)
    const before = me.rec.wallet
    me.rec.wallet = Math.min(WALLET_MAX, before + total)
    const got = me.rec.wallet - before
    persist()
    userSave()
    log(`🎣 .jual ikan ${me.key}: ${target.length} ekor, nilai ${total}, masuk ${got}`)
    const lines = [...rincian.values()].map((r) => `▸ *${r.it.nama}* x${r.jumlah} (${kgTeks(r.berat)}) @ ${rp(r.price)}/kg = ${rp(r.nilai)}`)
    return c.reply(`✅ *JUAL IKAN*\n${THIN}\n${lines.join('\n')}\n${THIN}\n💵 Total: ${rp(total)}\n💰 Masuk wallet: *${rp(got)}*${got < total ? ` (terpotong batas wallet ${rp(WALLET_MAX)})` : ''}\n💰 Saldo: ${rp(me.rec.wallet)}\n📦 Sisa keranjang: ${p.tangkap.length}/${TANGKAP_MAKS}` + pinjolTail(pr))
  }

  // ===== .topikan (ikan terberat di grup) =====
  async function cmdTopIkan(c) {
    const { THIN } = api.core
    if (!c.isGroup) return c.reply('🐟 *.topikan* hanya bisa dilihat di grup.')
    const rec = load().grup[c.jid] || {}
    const list = Object.entries(rec).map(([key, x]) => ({ ...x, key })).sort((a, b) => b.berat - a.berat || a.ts - b.ts).slice(0, 10)
    if (!list.length) return c.reply(`🐟 *TOP IKAN* 🌊\n${THIN}\nBelum ada ikan yang tercatat di grup ini. Jadi pemancing pertama dengan *.pancing*!`)
    const medal = ['🥇', '🥈', '🥉']
    const lines = list.map((x, i) => {
      const it = IKAN_BY_ID.get(x.id) || { nama: x.id, ikon: '🐟' }
      return `${medal[i] || `${i + 1}.`} ${it.ikon} *${it.nama}* — ${kgTeks(x.berat)} · ${x.nama || 'Pemancing'}`
    })
    return c.reply(`🐟 *TOP IKAN — TERBERAT DI GRUP* 🌊\n${THIN}\n${lines.join('\n')}\n${THIN}\nCatat rekor barumu dengan *.pancing*!`)
  }

  // ===== Dipakai modul lain =====
  // Makan satu ikan dari keranjang (dipanggil modul kebutuhan untuk .makan ikan [nama]).
  function makanIkan(key, tok = '') {
    const now = Date.now()
    const p = playerOf(key, now)
    if (!p.tangkap.length) return { error: '❌ Kamu tidak punya ikan. Mancing dulu dengan *.pancing*.' }
    const t = String(tok || '').toLowerCase()
    const cocok = (it) => !t || it.id === t || it.nama.toLowerCase() === t || it.nama.toLowerCase().includes(t) || it.id.includes(t)
    let pilihan = -1
    let pilihanBerat = Infinity
    let adaSampah = null
    p.tangkap.forEach((c, i) => {
      const it = ITEM_BY_ID.get(c.id)
      if (!it) return
      if (!cocok(it)) return
      if (it.isi > 0) {
        if (c.berat < pilihanBerat) { pilihan = i; pilihanBerat = c.berat }
      } else if (!adaSampah) adaSampah = it
    })
    if (pilihan < 0) {
      if (t && adaSampah) return { error: `❌ *${adaSampah.nama}* tidak bisa dimakan.` }
      if (t) return { error: `❌ Kamu tidak punya ikan *${tok}* di keranjang.` }
      return { error: '❌ Kamu tidak punya ikan yang bisa dimakan di keranjang.' }
    }
    const c = p.tangkap[pilihan]
    const it = IKAN_BY_ID.get(c.id)
    p.tangkap.splice(pilihan, 1)
    persist()
    return { nama: it.nama, isi: it.isi, berat: c.berat, beratTeks: kgTeks(c.berat) }
  }

  // Isi inventori mancing untuk .inventory (modul kebutuhan): joran, stok umpan, dan keranjang tangkapan
  // dikelompokkan per jenis (ikan dan sampah dipisah). Hanya baca; tidak membuat entri pemain baru.
  const RANK_RARITY = { biasa: 0, langka: 1, legendaris: 2 }
  function inventori(key) {
    const now = Date.now()
    updateMarket(now)
    const p = load().players[key]
    const j = JORAN_BY_ID.get(p?.joran) || JORAN[0]
    const umpan = UMPAN.filter((u) => u.id !== 'tanpa').map((u) => ({ id: u.id, nama: u.nama, ket: u.ket, jumlah: p?.umpan?.[u.id] || 0 }))
    const grup = new Map()
    for (const x of p?.tangkap || []) {
      const it = ITEM_BY_ID.get(x.id)
      if (!it) continue
      const price = harga(it.id)
      const g = grup.get(it.id) || {
        id: it.id, nama: it.nama, ikon: it.ikon, sampah: !IKAN_BY_ID.has(it.id), isi: it.isi || 0,
        rarityNama: it.rarity ? rarityTeks(it.rarity) : '', rank: it.rarity ? RANK_RARITY[it.rarity] || 0 : 0,
        hargaKg: price, jumlah: 0, totalKg: 0, maxKg: 0, nilai: 0,
      }
      g.jumlah += 1
      g.totalKg += x.berat
      g.maxKg = Math.max(g.maxKg, x.berat)
      g.nilai += Math.max(1, Math.round(price * x.berat))
      grup.set(it.id, g)
    }
    const semua = [...grup.values()].map((g) => ({ ...g, totalKg: Math.round(g.totalKg * 100) / 100 }))
    const rekor = p?.rekor && IKAN_BY_ID.has(p.rekor.id) ? { nama: IKAN_BY_ID.get(p.rekor.id).nama, berat: p.rekor.berat } : null
    return {
      joran: { id: j.id, nama: j.nama, ket: j.ket, langka: j.langka, legendaris: j.legendaris, jendela: j.jendela },
      umpan,
      ikan: semua.filter((g) => !g.sampah),
      sampah: semua.filter((g) => g.sampah),
      keranjang: p?.tangkap?.length || 0,
      keranjangMaks: TANGKAP_MAKS,
      rekor,
      totalTangkapan: p?.tangkapan || 0,
    }
  }

  // ===== .buang (dipakai modul kebutuhan) =====
  // Item mancing milik pemain yang bisa dibuang: stok umpan + ikan/sampah di keranjang (per jenis). Joran tidak bisa dibuang.
  function isiBuang(key) {
    const p = load().players[key]
    if (!p) return []
    const out = []
    for (const u of UMPAN) {
      if (u.id === 'tanpa') continue
      const n = p.umpan[u.id] || 0
      if (n > 0) out.push({ tipe: 'umpan', id: u.id, nama: u.nama, jumlah: n })
    }
    const hitung = new Map()
    for (const x of p.tangkap) hitung.set(x.id, (hitung.get(x.id) || 0) + 1)
    for (const [id, n] of hitung) {
      const it = ITEM_BY_ID.get(id)
      if (it) out.push({ tipe: IKAN_BY_ID.has(id) ? 'ikan' : 'sampah', id, nama: it.nama, jumlah: n })
    }
    return out
  }

  // Buang `qty` buah satu jenis. Ikan/sampah: yang paling ringan dibuang lebih dulu (sama seperti makanIkan).
  function buang(key, tipe, id, qty) {
    const p = load().players[key]
    const n = Math.floor(Number(qty))
    if (!p || !Number.isFinite(n) || n < 1) return { error: '❌ Jumlah tidak valid.' }
    if (tipe === 'umpan') {
      const punya = p.umpan[id] || 0
      if (punya < n) return { error: `❌ Stok umpan tidak cukup (punya ${punya}).` }
      p.umpan[id] = punya - n
      if (p.umpan[id] <= 0) delete p.umpan[id]
      persist()
      return { jumlah: n, sisa: p.umpan[id] || 0, kg: 0 }
    }
    const idx = []
    p.tangkap.forEach((x, i) => { if (x.id === id) idx.push(i) })
    if (idx.length < n) return { error: `❌ Kamu hanya punya ${idx.length} di keranjang.` }
    idx.sort((a, b) => p.tangkap[a].berat - p.tangkap[b].berat)
    const hapus = new Set(idx.slice(0, n))
    const kg = [...hapus].reduce((s, i) => s + p.tangkap[i].berat, 0)
    p.tangkap = p.tangkap.filter((_, i) => !hapus.has(i))
    persist()
    return { jumlah: n, sisa: idx.length - n, kg: Math.round(kg * 100) / 100 }
  }

  // Jumlah ikan (bukan sampah) yang pernah ditangkap, untuk medali Raja Pemancing.
  function jumlahTangkapan(key) {
    return load().players[key]?.tangkapan || 0
  }

  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    let ada = false
    if (d.players[key]) { delete d.players[key]; ada = true }
    for (const [jid, rec] of Object.entries(d.grup)) {
      if (rec && rec[key]) {
        delete rec[key]
        ada = true
        if (!Object.keys(rec).length) delete d.grup[jid]
      }
    }
    const st = aktif.get(key)
    if (st) {
      st.selesai = true
      if (st.timer) clearTimeout(st.timer)
      aktif.delete(key)
    }
    if (!ada) return null
    persist()
    return 'pancing.json'
  })
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d.players).length
    for (const st of aktif.values()) { st.selesai = true; if (st.timer) clearTimeout(st.timer) }
    aktif.clear()
    data = { market: d.market, players: {}, grup: {} }
    persist()
    return { label: 'pancing.json', count: n }
  })

  return {
    name: 'pancing',
    menuOrder: 33,
    menus: {
      ekonomi: `▸ *.pancing [lokasi] [umpan]* — minigame mancing: lempar kail, tunggu gigitan, balas *tarik* sebelum waktu habis (4 lokasi terbuka sesuai level: kolam → sungai → danau → laut, 30 ikan + sampah, joran bertingkat, umpan sekali pakai; kuota & jeda harian)\n   *.tokopancing* — beli joran (bambu/fiber/karbon) & umpan (cacing/udang/premium) · *.jual ikan [jenis|semua]* · *.makan ikan [nama]* · *.topikan* · *.inventory mancing* (stok umpan, joran & tangkapan) · *.buang* · *.pancing bantuan*`,
    },
    cmds: ['.pancing', '.tokopancing', '.jual', '.topikan'],
    run: (c) => {
      if (c.cmd === '.pancing') return cmdPancing(c)
      if (c.cmd === '.tokopancing') return cmdTokoPancing(c)
      if (c.cmd === '.jual') return cmdJual(c)
      if (c.cmd === '.topikan') return cmdTopIkan(c)
    },
    onText,
    flush: () => {
      for (const st of aktif.values()) { st.selesai = true; if (st.timer) clearTimeout(st.timer) }
      aktif.clear()
    },
    expose: { makanIkan, jumlahTangkapan, inventori, isiBuang, buang },
    _sim: {
      LOCATIONS, IKAN, SAMPAH, JORAN, UMPAN, TANGKAP_MAKS,
      load, cfg, harga, hargaUmpan, updateMarket, rollHasil, playerOf, kuotaHariIni,
      cmdPancing, cmdTokoPancing, cmdJual, cmdTopIkan, onText, makanIkan, jumlahTangkapan, inventori, isiBuang, buang,
      aktif: () => aktif, busy: () => busy, teksDapat, teksLepas,
    },
  }
}
