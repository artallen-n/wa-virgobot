// modul/kebutuhan/index.js — bar lapar & haus, toko makanan/minuman, inventori, peringatan saat chat di grup.
// Non-direct: lewat playerCommand + hook onAny + pemantau autowarn berkala. Data di kebutuhan.json:
// { "<key>": { lapar, haus, darah, ts, peringatan, autowarn, autowarnGrup, autowarnMention, autowarnTahap, inventori: { "<id>": jumlah }, jimat } }.
// Bar turun linear sesuai waktu nyata: lapar penuh dalam 168 jam, haus penuh dalam 72 jam (bisa diatur di [kebutuhan]).
// Darah (health) 0-100%: tetap 100% selama lapar & haus > 0; turun saat salah satu bar 0% (100%->0% dalam darah_habis_menit,
// 2x lebih cepat bila keduanya 0%); mati saat darah 0%. Makan/minum mengisi bar lapar/haus; darah yang turun pulih
// sendiri saat lapar & haus > 0, dibayar dengan lapar/haus yang turun lebih cepat sampai darah 100%.
// .kondisi hanya menampilkan kondisi tubuh; isi tas (makanan, minuman, joran, umpan, ikan, sampah) ada di .inventory; .buang membuang item.
const { aliasTeks } = require('../_inti/alias')
const ITEM = [
  { id: 'nasi', nama: 'Nasi', jenis: 'makanan', harga: 15000, isi: 35 },
  { id: 'mie', nama: 'Mie Instan', jenis: 'makanan', harga: 8000, isi: 20 },
  { id: 'roti', nama: 'Roti', jenis: 'makanan', harga: 12000, isi: 25 },
  { id: 'ayam', nama: 'Ayam Goreng', jenis: 'makanan', harga: 25000, isi: 45 },
  { id: 'buah', nama: 'Buah', jenis: 'makanan', harga: 10000, isi: 15 },
  { id: 'air', nama: 'Air Mineral', jenis: 'minuman', harga: 5000, isi: 30 },
  { id: 'teh', nama: 'Teh Manis', jenis: 'minuman', harga: 8000, isi: 25 },
  { id: 'kopi', nama: 'Kopi', jenis: 'minuman', harga: 12000, isi: 20 },
  { id: 'jus', nama: 'Jus Buah', jenis: 'minuman', harga: 15000, isi: 35 },
  { id: 'susu', nama: 'Susu', jenis: 'minuman', harga: 10000, isi: 25 },
  // Jimat: dibeli di .toko, diaktifkan dengan .pakai, habis setelah bekerja sekali (dipakai .copet di modul wallet).
  { id: 'jimat', nama: 'Jimat Anti Copet', jenis: 'jimat', tipe: 'anti', kunciHarga: 'jimat_harga_anti_copet' },
  { id: 'penjahat', nama: 'Jimat Penjahat', jenis: 'jimat', tipe: 'penjahat', kunciHarga: 'jimat_harga_penjahat' },
  // Giok: XP level 2x selama giok_durasi_menit, lalu jeda giok_jeda_jam. Tipe 'xp': XP langsung sekali pakai.
  { id: 'giok', nama: 'Kertas Giok Dwi-Napas', jenis: 'jimat', tipe: 'giok', kunciHarga: 'jimat_harga_giok', alias: ['kertas giok dwi-napas', 'kertas giok dwi napas', 'kertas giok', 'giok'] },
  { id: 'embun', nama: 'Embun Lingqi', jenis: 'jimat', tipe: 'xp', kunciHarga: 'harga_embun_lingqi', kunciXp: 'xp_embun_lingqi', alias: ['embun lingqi', 'embun'] },
  { id: 'inti', nama: 'Inti Qi Padat', jenis: 'jimat', tipe: 'xp', kunciHarga: 'harga_inti_qi', kunciXp: 'xp_inti_qi', alias: ['inti qi padat', 'inti qi', 'inti'] },
  { id: 'kristal', nama: 'Kristal Napas Langit', jenis: 'jimat', tipe: 'xp', kunciHarga: 'harga_kristal_napas', kunciXp: 'xp_kristal_napas', alias: ['kristal napas langit', 'kristal napas', 'kristal'] },
]
const ITEM_BY_ID = new Map(ITEM.map((x) => [x.id, x]))
const QTY_MAKS = 999

// Nama item toko jimat (boleh lebih dari satu kata) -> item + token sisanya (jumlah). Bukan item jimat = null.
function bacaJimat(toks) {
  const t = toks.map((x) => String(x).toLowerCase().replace(/\./g, ''))
  // Alias terpanjang dicek dulu (urutan di daftar alias), jadi "inti qi padat 2" tidak terpotong di "inti".
  for (const item of ITEM) {
    for (const a of item.alias || []) {
      const kata = a.split(' ')
      if (kata.every((k, n) => t[n] === k)) return { item, sisa: toks.slice(kata.length) }
    }
  }
  let i = t[0] === 'jimat' ? 1 : 0
  let id = i ? 'jimat' : null
  if (t[i] === 'penjahat') { id = 'penjahat'; i++ }
  else if (t[i] === 'anticopet') { id = 'jimat'; i++ }
  else if (t[i] === 'anti') { id = 'jimat'; i += t[i + 1] === 'copet' ? 2 : 1 }
  return id ? { item: ITEM_BY_ID.get(id), sisa: toks.slice(i) } : null
}
const kgTeks = (b) => `${Number(b).toFixed(2).replace('.', ',')} kg`

// .inventory [kategori] [urutan]: nama yang diketik -> kunci resmi.
const petaNama = (tabel) => {
  const m = new Map()
  for (const [kunci, daftar] of Object.entries(tabel)) for (const n of daftar) m.set(n, kunci)
  return m
}
const KAT_INV = petaNama({
  makanan: ['makanan', 'makan', 'food'],
  minuman: ['minuman', 'minum', 'drink'],
  joran: ['joran', 'alat', 'peralatan', 'rod'],
  umpan: ['umpan', 'bait'],
  ikan: ['ikan', 'fish', 'tangkapan', 'hasil'],
  sampah: ['sampah', 'rongsok', 'trash'],
  mancing: ['mancing', 'pancing', 'fishing'],
  jimat: ['jimat'],
  semua: ['semua', 'all'],
})
const URUT_INV = petaNama({
  nilai: ['nilai', 'harga', 'termahal'],
  berat: ['berat', 'kg', 'terberat'],
  nama: ['nama', 'abjad', 'az'],
  langka: ['langka', 'rarity'],
  jumlah: ['jumlah', 'banyak', 'terbanyak'],
})
const URUT_KUNCI = { nilai: 'nilai', berat: 'totalKg', jumlah: 'jumlah', langka: 'rank' } // 'nama' = abjad
const GRUP_INV = {
  semua: ['makanan', 'minuman', 'jimat', 'joran', 'umpan', 'ikan', 'sampah'],
  mancing: ['joran', 'umpan', 'ikan', 'sampah'],
}
const USAGE_INV = 'Gunakan: *.inventory [kategori] [urutan]*\nKategori: makanan, minuman, jimat, joran, umpan, ikan, sampah, mancing (semua item mancing), semua\nUrutan: nilai, berat, nama, langka, jumlah\nContoh: *.inventory ikan berat*'

// Urutkan baris daftar. Tanpa `urut` = urutan asli. Angka terbesar dulu; seri atau 'nama' = abjad.
function urutkan(rows, urut) {
  if (!urut) return rows
  const f = URUT_KUNCI[urut]
  return [...rows].sort((a, b) => {
    if (f) {
      const d = (Number(b[f]) || 0) - (Number(a[f]) || 0)
      if (d) return d
    }
    return String(a.nama).localeCompare(String(b.nama), 'id')
  })
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

module.exports = (api) => {
  const store = api.makeJsonStore('./kebutuhan.json', 'kebutuhan.json')
  let data = null

  function load() {
    if (data) return data
    const raw = store.read()
    data = {}
    for (const [key, v] of Object.entries(raw)) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue
      const num = (x, def) => (Number.isFinite(Number(x)) ? clamp(Number(x), 0, 100) : def)
      const inv = {}
      if (v.inventori && typeof v.inventori === 'object' && !Array.isArray(v.inventori)) {
        for (const [id, n] of Object.entries(v.inventori)) {
          const q = Math.floor(Number(n))
          if (ITEM_BY_ID.has(id) && Number.isFinite(q) && q > 0) inv[id] = q
        }
      }
      data[key] = {
        lapar: num(v.lapar, 100),
        haus: num(v.haus, 100),
        darah: num(v.darah, 100),
        ts: Number.isFinite(Number(v.ts)) && Number(v.ts) > 0 ? Math.min(Number(v.ts), Date.now()) : Date.now(),
        peringatan: Number.isFinite(Number(v.peringatan)) && Number(v.peringatan) > 0 ? Number(v.peringatan) : 0,
        autowarn: v.autowarn === true,
        autowarnGrup: typeof v.autowarnGrup === 'string' && v.autowarnGrup.endsWith('@g.us') ? v.autowarnGrup : '',
        autowarnMention: typeof v.autowarnMention === 'string' ? v.autowarnMention : '',
        autowarnTahap: Number.isFinite(Number(v.autowarnTahap)) ? clamp(Math.floor(Number(v.autowarnTahap)), 0, 2) : 0,
        inventori: inv,
        jimat: {
          anti: v.jimat?.anti === true,
          penjahat: v.jimat?.penjahat === true,
          antiTerakhir: Number(v.jimat?.antiTerakhir) > 0 ? Math.min(Number(v.jimat.antiTerakhir), Date.now()) : 0,
          giokSampai: Number(v.jimat?.giokSampai) > 0 ? Math.min(Number(v.jimat.giokSampai), Date.now() + 86400000) : 0, // waktu Giok hangus
        },
      }
    }
    return data
  }
  const persist = () => store.save(data)

  const v = () => api.core.PENGATURAN.v
  const durasiLaparMs = () => clamp(Number(v().lapar_durasi_jam) || 168, 0.1, 100000) * 3600000
  const durasiHausMs = () => clamp(Number(v().haus_durasi_jam) || 72, 0.1, 100000) * 3600000
  const darahHabisMs = () => clamp(Number(v().darah_habis_menit) || 60, 0.1, 100000) * 60000
  const darahPulihMs = () => clamp(Number(v().darah_pulih_menit) || 60, 0.1, 100000) * 60000
  const darahPercepat = () => clamp(Number(v().darah_pulih_percepat) || 2, 1, 100)

  const entriBaru = (now) => ({ lapar: 100, haus: 100, darah: 100, ts: now, peringatan: 0, autowarn: false, autowarnGrup: '', autowarnMention: '', autowarnTahap: 0, inventori: {} })
  function entri(key, now = Date.now()) {
    const d = load()
    if (!d[key]) d[key] = entriBaru(now)
    return d[key]
  }

  // Majukan kondisi pemain sebanyak `dt` ms. `x` = { lapar, haus, darah } diubah langsung.
  // Aturan: darah tetap 100% selama lapar & haus > 0; darah turun saat salah satu bar 0%
  // (2x lebih cepat bila keduanya 0%); bila darah < 100% saat lapar & haus > 0, darah pulih dan
  // lapar/haus turun `darah_pulih_percepat` kali lebih cepat sampai darah 100%.
  // Mengembalikan waktu (ms) sejak awal saat darah pertama kali 0, atau null bila belum mati.
  function majukan(x, dt) {
    const lajuL = 100 / durasiLaparMs()
    const lajuH = 100 / durasiHausMs()
    const lajuD = 100 / darahHabisMs()
    const lajuP = 100 / darahPulihMs()
    const kali = darahPercepat()
    const EPS = 1e-9
    let sisa = Math.max(0, Number(dt) || 0)
    let jalan = 0
    let tMati = null
    for (let i = 0; i < 32 && sisa > EPS; i++) {
      x.darah = clamp(x.darah, 0, 100)
      x.lapar = clamp(x.lapar, 0, 100)
      x.haus = clamp(x.haus, 0, 100)
      if (x.darah <= EPS) {
        x.darah = 0
        x.lapar = clamp(x.lapar - sisa * lajuL, 0, 100)
        x.haus = clamp(x.haus - sisa * lajuH, 0, 100)
        break
      }
      const lapar0 = x.lapar <= EPS
      const haus0 = x.haus <= EPS
      if (lapar0 || haus0) {
        const lajuDarah = lajuD * (lapar0 && haus0 ? 2 : 1)
        let langkah = sisa
        let mati = false
        const tD = x.darah / lajuDarah
        if (tD <= langkah) { langkah = tD; mati = true }
        if (!lapar0) {
          const tL = x.lapar / lajuL
          if (tL < langkah) { langkah = tL; mati = false }
        }
        if (!haus0) {
          const tH = x.haus / lajuH
          if (tH < langkah) { langkah = tH; mati = false }
        }
        if (!(langkah > 0)) langkah = sisa
        x.darah = Math.max(0, x.darah - langkah * lajuDarah)
        if (!lapar0) x.lapar = Math.max(0, x.lapar - langkah * lajuL)
        if (!haus0) x.haus = Math.max(0, x.haus - langkah * lajuH)
        if (mati || x.darah <= EPS) { x.darah = 0; if (tMati === null) tMati = jalan + langkah }
        sisa -= langkah
        jalan += langkah
      } else if (x.darah < 100 - EPS) {
        const kL = lajuL * kali
        const kH = lajuH * kali
        let langkah = sisa
        let penuh = false
        const tP = (100 - x.darah) / lajuP
        if (tP <= langkah) { langkah = tP; penuh = true }
        const tL = x.lapar / kL
        if (tL < langkah) { langkah = tL; penuh = false }
        const tH = x.haus / kH
        if (tH < langkah) { langkah = tH; penuh = false }
        if (!(langkah > 0)) langkah = sisa
        x.darah = Math.min(100, x.darah + langkah * lajuP)
        if (penuh) x.darah = 100
        x.lapar = Math.max(0, x.lapar - langkah * kL)
        x.haus = Math.max(0, x.haus - langkah * kH)
        sisa -= langkah
        jalan += langkah
      } else {
        x.darah = 100
        const langkah = Math.max(EPS, Math.min(sisa, x.lapar / lajuL, x.haus / lajuH))
        x.lapar = Math.max(0, x.lapar - langkah * lajuL)
        x.haus = Math.max(0, x.haus - langkah * lajuH)
        sisa -= langkah
        jalan += langkah
      }
    }
    x.darah = clamp(x.darah, 0, 100)
    x.lapar = clamp(x.lapar, 0, 100)
    x.haus = clamp(x.haus, 0, 100)
    return tMati
  }

  // Perkiraan sisa waktu (ms) sampai mati bila tidak makan/minum (null bila tak terbatas).
  function perkiraanMatiMs(s) {
    if (s.darah <= 0) return 0
    const x = { lapar: s.lapar, haus: s.haus, darah: s.darah ?? 100 }
    return majukan(x, 1000 * 3600 * 24 * 366 * 100)
  }

  function fmtSisa(ms) {
    const menit = Math.max(1, Math.ceil((Number(ms) || 0) / 60000))
    const jam = Math.floor(menit / 60)
    const sisaMenit = menit % 60
    if (jam > 0) return sisaMenit ? `${jam} jam ${sisaMenit} menit` : `${jam} jam`
    return `${menit} menit`
  }

  // Perkiraan waktu meninggal (darah 0) (0 bila pemain belum punya data).
  const waktuHabis = (s) => {
    const t = perkiraanMatiMs({ lapar: s.lapar, haus: s.haus, darah: s.darah ?? 100 })
    return Number.isFinite(t) ? Math.ceil(s.ts + t) + 1 : 0
  }
  const matiPada = (key) => { const s = load()[key]; return s ? waktuHabis(s) : 0 }
  const periksaMati = (key) => { periksa(key); persist() }

  // Kurangi bar & darah sesuai waktu yang lewat. Mengembalikan entri + apakah baru saja meninggal.
  function periksa(key, now = Date.now()) {
    const s = entri(key, now)
    const t0 = Math.min(s.ts, now)
    const dt = Math.max(0, now - t0)
    let waktuMati = null
    if (dt > 0) {
      const tMati = majukan(s, dt)
      if (tMati !== null) waktuMati = t0 + tMati
      s.ts = now
    }
    let matiBaru = false
    let sebab = ''
    if (s.darah <= 0) {
      const j = api.core.judolGet(key) || api.core.judolEnsure(key)
      if (!j.sudahmati) {
        sebab = s.lapar <= 0 && s.haus <= 0 ? 'kelaparan dan kehausan' : s.lapar <= 0 ? 'kelaparan' : 'kehausan'
        j.sudahmati = true
        api.core.judolSave()
        jimatHilang(key)
        api.log(`💀 ${key} meninggal karena ${sebab}`)
        matiBaru = true
        api.kerja?.batalMati?.(key, Math.min(now, waktuMati ?? now)) // meninggal saat bekerja = kerja batal
      }
    }
    return { s, matiBaru, sebab }
  }

  const hargaItem = (x) => (x.kunciHarga ? Math.floor(Number(v()[x.kunciHarga])) : x.harga)
  const bonusPenjahat = () => String(Number(v().jimat_penjahat_bonus)).replace('.', ',')
  const jedaJimatMs = () => Math.round(Number(v().jimat_cooldown_jam) * 3600000)
  const durasiGiokMs = () => Math.round(clamp(angka(v().giok_durasi_menit, 60), 1, 1440) * 60000)
  const jedaGiokMs = () => Math.round(clamp(angka(v().giok_jeda_jam, 5), 0, 720) * 3600000)
  const xpJimat = (x) => Math.floor(clamp(angka(v()[x.kunciXp], 0), 0, 1000000))
  const giokSisa = (s) => Math.max(0, (s?.jimat?.giokSampai || 0) - Date.now())
  const giokJeda = (s) => (s?.jimat?.giokSampai ? Math.max(0, s.jimat.giokSampai + jedaGiokMs() - Date.now()) : 0)
  // Dipakai level.addXp: 2 selama Giok aktif.
  const pengaliXp = (key) => (giokSisa(load()[key]) > 0 ? 2 : 1)
  const ketJimat = (x) => {
    if (x.tipe === 'anti') return 'menggagalkan 1x copet ke kamu'
    if (x.tipe === 'giok') return `XP level 2x lipat selama ${fmtSisa(durasiGiokMs())}`
    if (x.tipe === 'xp') return `+${xpJimat(x)} XP`
    return `+${bonusPenjahat()}% peluang pada 1x .copet kamu`
  }
  const sisaJeda = (s) => (s?.jimat?.antiTerakhir ? Math.max(0, s.jimat.antiTerakhir + jedaJimatMs() - Date.now()) : 0)

  // Dipakai .copet: cek jimat aktif, dan hanguskan setelah bekerja.
  const jimatAktif = (key, tipe) => load()[key]?.jimat?.[tipe] === true
  function jimatHabis(key, tipe) {
    if (!jimatAktif(key, tipe)) return
    const j = load()[key].jimat
    j[tipe] = false
    if (tipe === 'anti') j.antiTerakhir = Date.now() // jeda jimat anti copet dihitung sejak hangus
    persist()
  }
  // Pemain meninggal: semua jimat yang sedang aktif hangus (stok di inventori tetap).
  function jimatHilang(key) {
    const s = load()[key]
    if (giokSisa(s) > 0) { s.jimat.giokSampai = Date.now(); persist() } // jeda dihitung sejak hangus
    jimatHabis(key, 'anti')
    jimatHabis(key, 'penjahat')
  }

  // .pakai jimat / .pakai jimat penjahat
  async function cmdPakai(c) {
    const { THIN, bankDur, judolGet, log, playerSelf } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const j = bacaJimat(String(c.arg || '').split(/\s+/).filter(Boolean))
    if (!j || j.sisa.length) return c.reply('🧿 Gunakan: *.pakai jimat* (anti copet), *.pakai jimat penjahat*, *.pakai giok*, *.pakai embun*, *.pakai inti*, atau *.pakai kristal*\nBeli dulu di *.toko jimat*.')
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa memakai jimat.')
    const r = periksa(me.key)
    if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat memakai jimat.`) }
    const s = r.s
    const { id, nama, tipe } = j.item
    s.jimat = s.jimat || { anti: false, penjahat: false, antiTerakhir: 0 }
    if (s.jimat[tipe]) return c.reply(`🧿 *${nama}* masih aktif, belum terpakai.`)
    if (tipe === 'giok' && giokSisa(s) > 0) return c.reply(`🧿 *${nama}* masih aktif, sisa ${fmtSisa(giokSisa(s))}.`)
    if (!(s.inventori[id] > 0)) return c.reply(`❌ Kamu tidak punya *${nama}*. Beli dengan *.beli ${tipe === 'anti' ? 'jimat' : tipe === 'penjahat' ? 'jimat penjahat' : id}*.`)
    if (tipe === 'giok' && giokJeda(s) > 0) return c.reply(`⏳ *${nama}* baru bisa dipakai lagi ${fmtSisa(giokJeda(s))} lagi.`)
    if (tipe === 'xp' && (!api.level || xpJimat(j.item) <= 0)) return c.reply(`❌ *${nama}* sedang tidak bisa dipakai.`)
    if (tipe === 'anti' && sisaJeda(s) > 0) return c.reply(`⏳ *${nama}* baru bisa dipakai lagi ${bankDur(sisaJeda(s))} lagi.`)
    s.inventori[id] -= 1
    if (s.inventori[id] <= 0) delete s.inventori[id]
    if (tipe === 'xp') {
      persist()
      log(`🧿 .pakai ${me.key} ${id}`)
      return c.reply(`🧿 *${nama.toUpperCase()}*\n${THIN}\nKamu memakai *${nama}*.\n${beriXp(me.key, xpJimat(j.item))}`)
    }
    if (tipe === 'giok') {
      s.jimat.giokSampai = Date.now() + durasiGiokMs()
      persist()
      log(`🧿 .pakai ${me.key} ${id}`)
      const jedaGiok = jedaGiokMs() > 0 ? `\n⏰ Setelah hangus, baru bisa dipakai lagi ${fmtSisa(jedaGiokMs())} kemudian.` : ''
      return c.reply(`🧿 *GIOK AKTIF*\n${THIN}\n*${nama}*: ${ketJimat(j.item)}.${jedaGiok}`)
    }
    s.jimat[tipe] = true
    persist()
    log(`🧿 .pakai ${me.key} ${id}`)
    const jeda = tipe === 'anti' && jedaJimatMs() > 0 ? `\n⏰ Setelah jimat ini hangus, baru bisa pakai lagi ${bankDur(jedaJimatMs())} kemudian.` : ''
    return c.reply(`🧿 *JIMAT AKTIF*\n${THIN}\n*${nama}*: ${ketJimat(j.item)}.\nAktif sampai terpakai sekali.${jeda}`)
  }

  function secJimat(key) {
    const s = load()[key]
    const rows = ITEM.filter((x) => x.jenis === 'jimat' && (s?.inventori[x.id] > 0 || s?.jimat?.[x.tipe] || (x.tipe === 'giok' && giokSisa(s) > 0)))
    if (!rows.length) return '🧿 *Jimat*: kosong — beli di *.toko jimat*'
    return `🧿 *Jimat*\n${rows.map((x) => `▸ *${x.nama}* x${s.inventori[x.id] || 0}${s.jimat?.[x.tipe] ? ' · ✅ aktif' : ''}${x.tipe === 'giok' && giokSisa(s) > 0 ? ` · ✅ aktif (sisa ${fmtSisa(giokSisa(s))})` : ''} (\`${x.id}\`)`).join('\n')}`
  }

  function cariItem(tok) {
    const t = String(tok || '').toLowerCase()
    if (!t) return null
    if (ITEM_BY_ID.has(t)) return ITEM_BY_ID.get(t)
    const exact = ITEM.find((x) => x.nama.toLowerCase() === t)
    if (exact) return exact
    const cocok = ITEM.filter((x) => x.id.includes(t) || x.nama.toLowerCase().includes(t))
    return cocok.length === 1 ? cocok[0] : null
  }

  const BAR_ISI = 6
  const persenBulat = (p) => (p > 0 ? Math.max(1, Math.floor(p)) : 0)
  function bar(persen) {
    const p = clamp(persen, 0, 100)
    let isi = Math.round((p / 100) * BAR_ISI)
    if (p > 0 && isi === 0) isi = 1
    return `${'▰'.repeat(isi)}${'▱'.repeat(BAR_ISI - isi)} ${persenBulat(p)}%`
  }

  function sisaJam(persen, durasiMs) {
    const ms = (persen / 100) * durasiMs
    const jam = Math.floor(ms / 3600000)
    const menit = Math.floor((ms % 3600000) / 60000)
    if (jam > 0) return `${jam} jam ${menit} menit`
    return `${Math.max(1, menit)} menit`
  }

  const batasPeringatan = () => clamp(Number(v().kondisi_peringatan_persen) || 40, 1, 99)
  // 0 = normal, 1 = lapar/haus rendah atau darah sedang pulih, 2 = salah satu bar 0% (darah turun) / mati.
  const tahapKondisi = (s) => (s.lapar <= 0 || s.haus <= 0 || s.darah <= 0 ? 2 : (s.lapar <= batasPeringatan() || s.haus <= batasPeringatan() || s.darah < 100 ? 1 : 0))

  function teksPeringatan(s, mentionJid) {
    const tag = mentionJid ? `@${api.num(mentionJid)}` : ''
    const a = ['⚠️ *PERINGATAN KONDISI*']
    if (tag) a.push(tag)
    a.push(api.THIN)
    a.push(`❤️ Darah: ${bar(s.darah)}`)
    a.push(`🍽️ Lapar: ${bar(s.lapar)}`)
    a.push(`💧 Haus: ${bar(s.haus)}`)
    if (s.lapar <= 0 || s.haus <= 0) {
      const sebab = s.lapar <= 0 && s.haus <= 0 ? 'Lapar dan hausmu 0%, darahmu turun 2x lebih cepat.' : s.lapar <= 0 ? 'Laparmu 0%, darahmu sedang turun.' : 'Hausmu 0%, darahmu sedang turun.'
      a.push(sebab)
      a.push(`☠️ Kalau tidak makan/minum, kamu mati dalam ${fmtSisa(perkiraanMatiMs(s))}.`)
      a.push('Makan/minum mengisi bar; setelah lapar & haus di atas 0%, darahmu pulih sendiri.')
    } else if (s.darah < 100) {
      a.push('Darahmu sedang pulih ke 100%; lapar dan hausmu turun lebih cepat sampai darah penuh.')
    } else {
      a.push('Segera beli di *.toko makanan* lalu *.makan <item>* / *.minum <item>*. Kalau salah satu bar sampai 0%, darahmu mulai turun.')
    }
    return a.join('\n')
  }

  function teksKondisi(key, s) {
    const a = ['🩺 *KONDISI TUBUH*', api.THIN, `❤️ Darah: ${bar(s.darah)}`]
    if (s.lapar <= 0 || s.haus <= 0) {
      a.push(`☠️ Kalau tidak makan/minum, mati dalam ${fmtSisa(perkiraanMatiMs(s))}`)
      a.push('💊 Makan/minum mengisi bar; darah pulih sendiri setelah lapar & haus di atas 0%')
    } else if (s.darah < 100) a.push('💊 Darah sedang pulih ke 100% (lapar & haus turun lebih cepat)')
    a.push(`🍽️ Lapar: ${bar(s.lapar)}`)
    a.push(`   Sisa waktu sebelum 0%: ${s.lapar > 0 ? sisaJam(s.lapar, durasiLaparMs()) : '-'}`)
    a.push(`💧 Haus: ${bar(s.haus)}`)
    a.push(`   Sisa waktu sebelum 0%: ${s.haus > 0 ? sisaJam(s.haus, durasiHausMs()) : '-'}`)
    a.push(api.THIN)
    a.push('🛒 Beli di *.toko makanan* · makan *.makan <item>* · minum *.minum <item>*')
    a.push('🎒 Isi tasmu ada di *.inventory*')
    a.push(`🔔 Peringatan otomatis: ${s.autowarn && s.autowarnGrup ? 'aktif' : 'nonaktif'} · *.kondisi autowarn on/off*`)
    return a.join('\n')
  }

  // Isi makanan/minuman masuk ke bar lapar (makanan) atau haus (minuman).
  // Darah yang turun pulih sendiri saat lapar & haus > 0, dibayar dengan bar yang turun lebih cepat (lihat majukan).
  function terapkanIsi(s, jenis, isi) {
    const nilai = Math.max(0, Number(isi) || 0)
    const kunci = jenis === 'makanan' ? 'lapar' : 'haus'
    const sebelum = s[kunci]
    s[kunci] = clamp(sebelum + nilai, 0, 100)
    return { keBar: s[kunci] - sebelum }
  }

  // Muntah: makan/minum saat bar yang diisi sudah penuh bisa membuat lapar DAN haus sama-sama turun.
  // "Penuh" memakai ambang karena bar turun terus, jadi tepat 100% hanya sesaat.
  function cekMuntah(s, sebelum) {
    const batas = clamp(angka(v().muntah_batas_persen, 99), 1, 100)
    const peluang = clamp(angka(v().muntah_peluang, 50), 0, 100)
    const turun = clamp(angka(v().muntah_turun_persen, 25), 0, 100)
    if (turun <= 0 || sebelum < batas || Math.random() * 100 >= peluang) return ''
    s.lapar = clamp(s.lapar - turun, 0, 100)
    s.haus = clamp(s.haus - turun, 0, 100)
    return `🤮 *MUNTAH!* Perutmu sudah penuh. Lapar dan haus masing-masing turun ${String(turun).replace('.', ',')}%.`
  }

  // XP level pemain dari makan/minum. Muntah tidak membatalkan XP.
  function beriXp(key, jumlah) {
    const r = api.level?.addXp(key, jumlah)
    if (!r) return ''
    api.core.userSave()
    const teks = `+${r.gained} XP`
    return r.levelUp ? `${teks}\n\n${api.level.levelUpText(api.userData[key], r.levelUp)}` : teks
  }
  const xpItem = (item) => Math.round((item.harga / 1000) * clamp(angka(v().xp_konsumsi_per_seribu, 1), 0, 100))

  // Hook semua pesan: bar, darah, dan peringatan (di grup saja) diperbarui karena pesan pengguna.
  async function onAny(c) {
    if (!c || c.msg?.key?.fromMe) return
    const key = api.userFind(api.senderNums(c.msg))
    if (!key) return
    const now = Date.now()
    const r = periksa(key, now)
    if (r.matiBaru) {
      persist()
      await c.reply(`💀 *KAMU MENINGGAL*\n${api.THIN}\nKondisi tubuhmu habis: kamu meninggal karena ${r.sebab}.`).catch(() => {})
      return
    }
    if (api.judolGet(key)?.sudahmati) return // arwah tidak perlu peringatan
    const s = r.s
    const tahap = tahapKondisi(s)
    if (tahap > 0) {
      if (!c.isGroup) return // peringatan hanya di grup, dan hanya saat pengguna sendiri mengirim pesan
      const jeda = clamp(Number(v().kondisi_peringatan_jeda_menit) || 0, 0, 100000) * 60000
      if (jeda > 0 && s.peringatan > 0 && now - s.peringatan < jeda) return
      s.peringatan = now
      if (s.autowarn) s.autowarnTahap = tahap // tingkat ini sudah diperingatkan; autowarn tidak perlu mengulang
      persist()
      await c.reply(teksPeringatan(s)).catch(() => {})
    }
  }

  // ===== Peringatan otomatis (autowarn): bot men-tag pemain di satu grup pilihan tanpa menunggu chat =====
  // Diperiksa tiap menit. Tag dikirim hanya saat kondisi memburuk ke tingkat baru (rendah -> kritis), jadi tidak spam.
  // Saat kondisi membaik, tingkat terakhir diturunkan lagi supaya peringatan berikutnya tetap terkirim.
  const JEDA_AUTOWARN_MS = 60 * 1000
  let timerAuto = null

  async function kirimTag(gid, mentionJid, teks) {
    const sock = api.getSock?.()
    if (!sock) return false
    try {
      await sock.sendMessage(gid, { text: teks, mentions: mentionJid ? [mentionJid] : [] })
      return true
    } catch (e) {
      api.log(`⚠️ kebutuhan: peringatan otomatis ke ${gid} gagal: ${String(e.message || e).split('\n')[0]}`)
      return false
    }
  }

  async function pindaiAutowarn(now = Date.now()) {
    if (api.isShuttingDown?.() || api.privateMode?.()) return
    const d = load()
    const keys = Object.keys(d)
    if (!keys.length) return
    const aktifGrup = new Set(api.loadConf?.().groups || [])
    let berubah = false
    for (const key of keys) {
      const s0 = d[key]
      if (!s0 || s0.autowarn !== true || !s0.autowarnGrup) continue
      if (api.judolGet(key)?.sudahmati) {
        if (s0.autowarnTahap !== 0) { s0.autowarnTahap = 0; berubah = true }
        continue
      }
      const r = periksa(key, now)
      const s = r.s
      if (r.matiBaru) {
        if (aktifGrup.has(s.autowarnGrup)) {
          const tag = s.autowarnMention ? `@${api.num(s.autowarnMention)}` : ''
          await kirimTag(s.autowarnGrup, s.autowarnMention, ['💀 *KAMU MENINGGAL*', tag, api.THIN, `Kondisi tubuhmu habis: kamu meninggal karena ${r.sebab}.`].filter(Boolean).join('\n'))
        }
        s.autowarnTahap = 0
        berubah = true
        continue
      }
      const tahap = tahapKondisi(s)
      if (tahap > s.autowarnTahap) {
        if (!aktifGrup.has(s.autowarnGrup)) continue
        const ok = await kirimTag(s.autowarnGrup, s.autowarnMention, teksPeringatan(s, s.autowarnMention))
        if (ok) { s.autowarnTahap = tahap; berubah = true }
      } else if (tahap < s.autowarnTahap) {
        s.autowarnTahap = tahap
        berubah = true
      }
    }
    if (berubah) persist()
  }

  function mulaiAutowarn() {
    if (timerAuto) return
    timerAuto = setInterval(() => {
      pindaiAutowarn().catch((e) => api.log(`⚠️ kebutuhan autowarn: ${String(e.message || e).split('\n')[0]}`))
    }, JEDA_AUTOWARN_MS)
    if (timerAuto.unref) timerAuto.unref()
  }
  mulaiAutowarn()

  // Tukang parkir: tiap .toko ada peluang `toko_parkir_peluang`% tukang parkir menghampiri.
  // Wallet >= `toko_parkir_biaya` -> dipotong sebesar biaya; wallet lebih kecil -> hanya info, tidak ada yang dipotong.
  // Arwah tidak dikenai (mereka tidak bisa belanja). Hasil lotre ditentukan dan wallet diubah dulu, baru balasan dikirim.
  const angka = (x, def) => (Number.isFinite(Number(x)) ? Number(x) : def)
  function tukangParkir(me) {
    const { THIN, judolGet, log, pinjolSettle, pinjolTail, rp, userSave } = api.core
    const peluang = clamp(angka(v().toko_parkir_peluang, 10), 0, 100)
    const biaya = Math.floor(clamp(angka(v().toko_parkir_biaya, 2000), 0, 100000000))
    if (peluang <= 0 || biaya <= 0) return ''
    if (judolGet(me.key)?.sudahmati) return ''
    if (Math.random() * 100 >= peluang) return ''
    const pr = pinjolSettle(me.key)
    if (me.rec.wallet < biaya) {
      log(`🅿️ .toko ${me.key}: tukang parkir membiarkan (saldo ${me.rec.wallet} < ${biaya})`)
      return `🅿️ *TUKANG PARKIR*\n${THIN}\nAda tukang parkir menghampirimu, tapi melihat kamu terlihat bokek (saldo ${rp(me.rec.wallet)}), kamu dibiarkan lewat. Tidak ada yang dipotong.` + pinjolTail(pr) + `\n\n`
    }
    me.rec.wallet -= biaya
    userSave()
    log(`🅿️ .toko ${me.key}: tukang parkir memotong ${biaya}`)
    return `🅿️ *TUKANG PARKIR*\n${THIN}\nTukang parkir menghampirimu dan minta uang parkir.\n💸 Dipotong: ${rp(biaya)}\n💰 Saldo: ${rp(me.rec.wallet)}` + pinjolTail(pr) + `\n\n`
  }

  // .toko = daftar semua toko. Makanan & jimat punya halaman sendiri; toko lain memakai perintah modulnya.
  async function cmdToko(c) {
    const { THIN, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const sub = String(c.arg || '').trim().toLowerCase()
    if (sub === 'makanan' || sub === 'minuman') {
      const parkir = tukangParkir(me)
      const fmt = (jenis) => ITEM.filter((x) => x.jenis === jenis).map((x) => `▸ *${x.nama}* (\`${x.id}\`) — ${rp(x.harga)} · +${x.isi}% ${jenis === 'makanan' ? 'lapar' : 'haus'}${xpItem(x) > 0 ? ` · +${xpItem(x)} XP` : ''}`).join('\n')
      return c.reply(parkir + `🍽️ *TOKO MAKANAN & MINUMAN*\n${THIN}\n🍽️ *Makanan*\n${fmt('makanan')}\n\n💧 *Minuman*\n${fmt('minuman')}\n${THIN}\n▸ *.beli <nama> [jumlah]* — beli, masuk inventori\n▸ *.makan <item>* · *.minum <item>*\n▸ *.kondisi* — cek darah, lapar & haus\n▸ *.inventory* (*.inv*) — cek isi tas\n▸ *.buang <item> [jumlah|semua]* — buang item`)
    }
    if (sub === 'jimat') {
      const parkir = tukangParkir(me)
      const daftar = ITEM.filter((x) => x.jenis === 'jimat').map((x) => `▸ *${x.nama}* (\`${x.id}\`) — ${rp(hargaItem(x))} · ${ketJimat(x)}`).join('\n')
      return c.reply(parkir + `🧿 *TOKO JIMAT*\n${THIN}\n${daftar}\n${THIN}\n▸ *.beli <nama> [jumlah]* — beli, masuk inventori\n▸ *.pakai jimat* / *.pakai jimat penjahat* — aktifkan jimat\n▸ *.pakai giok* — XP ganda\n▸ *.pakai embun* / *inti* / *kristal* — XP langsung`)
    }
    return c.reply(`🛒 *DAFTAR TOKO*\n${THIN}\n🍽️ *.toko makanan* — makanan & minuman\n🧿 *.toko jimat* — jimat sekali pakai\n🎣 *.tokopancing* — joran & umpan\n🎨 *.tokoskin* — skin kartu profil\n⚔️ *.rpg store* — item Fumo RPG\n🏠 *.aset* — pasar aset (tanah, rumah, kendaraan, dll.)`)
  }

  async function cmdBeli(c) {
    const { THIN, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const j = bacaJimat(toks)
    if (j) toks.splice(0, toks.length, j.item.id, ...j.sisa)
    const item = j ? j.item : cariItem(toks[0])
    if (!item) return c.reply(`🛒 Gunakan: *.beli <nama> [jumlah]*\nLihat daftar di *.toko*`)
    const qty = toks[1] ? api.parseAmount(toks[1]) : 1
    if (!qty || qty < 1 || qty > QTY_MAKS) return c.reply(`❌ Jumlah tidak valid (1-${QTY_MAKS}). Contoh: *.beli nasi 2*`)
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak perlu makan dan minum.')
    const pr = pinjolSettle(me.key)
    const total = hargaItem(item) * qty
    if (me.rec.wallet < total) return c.reply(`❌ Saldo tidak cukup. ${qty} ${item.nama} = ${rp(total)}, saldo kamu ${rp(me.rec.wallet)}.` + pinjolTail(pr))
    const now = Date.now()
    const r = periksa(me.key, now)
    if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat membeli.`) }
    me.rec.wallet -= total
    r.s.inventori[item.id] = (r.s.inventori[item.id] || 0) + qty
    api.core.userSave()
    persist()
    log(`🛒 .beli ${me.key} ${item.id} x${qty} = ${total}`)
    return c.reply(`✅ *BELI BERHASIL*\n${THIN}\nKamu membeli *${qty} ${item.nama}*.\n💸 Total: ${rp(total)}\n💰 Saldo: ${rp(me.rec.wallet)}\n🎒 Inventori ${item.nama}: ${r.s.inventori[item.id]}` + pinjolTail(pr))
  }

  async function cmdKonsumsi(c, jenis) {
    const { THIN, judolGet, log, playerSelf } = api.core
    const cmd = jenis === 'makanan' ? '.makan' : '.minum'
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const item = cariItem(toks[0])
    if (!item) {
      if (jenis === 'makanan' && /^ikan$/i.test(String(toks[0] || ''))) return cmdMakanIkan(c, me, toks)
      return c.reply(`Gunakan: *${cmd} <item>* (lihat *.toko* dan isi tasmu di *.inventory*)${jenis === 'makanan' ? ' atau *.makan ikan [nama]* untuk ikan hasil pancingan' : ''}`)
    }
    if (item.jenis === 'jimat') return c.reply(`🧿 *${item.nama}* bukan ${jenis}. Pakai *.pakai ${item.tipe === 'anti' ? 'jimat' : item.tipe === 'penjahat' ? 'jimat penjahat' : item.id}*.`)
    if (item.jenis !== jenis) return c.reply(`❌ *${item.nama}* itu ${item.jenis}, pakai *.${item.jenis === 'makanan' ? 'makan' : 'minum'} ${item.id}*.`)
    return (async () => {
      if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa makan atau minum.')
      const now = Date.now()
      const r = periksa(me.key, now)
      if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat ${jenis === 'makanan' ? 'makan' : 'minum'}.`) }
      const punya = r.s.inventori[item.id] || 0
      if (punya < 1) return c.reply(`❌ Kamu tidak punya *${item.nama}*. Beli dulu di *.toko makanan* dengan *.beli ${item.id} 1*.`)
      r.s.inventori[item.id] = punya - 1
      if (r.s.inventori[item.id] <= 0) delete r.s.inventori[item.id]
      const sebelum = jenis === 'makanan' ? r.s.lapar : r.s.haus
      terapkanIsi(r.s, jenis, item.isi)
      const muntah = cekMuntah(r.s, sebelum)
      r.s.ts = now
      persist()
      const xp = beriXp(me.key, xpItem(item))
      log(`🍽️ ${cmd} ${me.key} ${item.id}${muntah ? ' (muntah)' : ''}`)
      if (item.id === 'kopi') { try { api.medali?.catat?.(me.key, 'finansial', 'kopi', c) } catch {} } // kopi sudah dipotong dari inventori di atas
      return c.reply(`✅ *${jenis === 'makanan' ? 'MAKAN' : 'MINUM'}*\n${THIN}\nKamu ${jenis === 'makanan' ? 'makan' : 'minum'} *${item.nama}* (+${item.isi}% ${jenis === 'makanan' ? 'lapar' : 'haus'}).\n${[muntah, xp].filter(Boolean).join('\n')}\n\n${teksKondisi(me.key, r.s)}`)
    })()
  }

  // .makan ikan [nama]: makan ikan hasil pancingan (modul pancing); isi lapar tergantung ikannya.
  async function cmdMakanIkan(c, me, toks) {
    const { THIN, judolGet, log } = api.core
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa makan atau minum.')
    const pancing = api.pancing
    if (!pancing || typeof pancing.makanIkan !== 'function') return c.reply('❌ Modul pancing tidak tersedia. Beli makanan di *.toko makanan*.')
    const now = Date.now()
    const r = periksa(me.key, now)
    if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat makan.`) }
    const res = pancing.makanIkan(me.key, toks[1])
    if (res.error) return c.reply(res.error)
    const sebelum = r.s.lapar
    terapkanIsi(r.s, 'makanan', res.isi)
    const muntah = cekMuntah(r.s, sebelum)
    r.s.ts = now
    persist()
    const xp = beriXp(me.key, Math.floor(clamp(angka(v().xp_makan_ikan, 8), 0, 10000)))
    log(`🍽️ .makan ikan ${me.key} ${res.nama} ${res.berat}kg${muntah ? ' (muntah)' : ''}`)
    return c.reply(`✅ *MAKAN IKAN*\n${THIN}\nKamu makan *${res.nama}* (${res.beratTeks}) (+${res.isi}% lapar).\n${[muntah, xp].filter(Boolean).join('\n')}\n\n${teksKondisi(me.key, r.s)}`)
  }

  // .kondisi autowarn on/off: atur peringatan otomatis (tag di satu grup tempat opsi dinyalakan).
  const AKSI_ON = ['on', 'aktif', 'nyala', 'ya']
  const AKSI_OFF = ['off', 'nonaktif', 'mati', 'tidak']
  async function cmdAutowarn(c, me, s, toks) {
    const { THIN, log } = api.core
    const aksi = toks[0] || ''
    const usage = `🔔 *PERINGATAN OTOMATIS* (autowarn)\n${THIN}\nBot men-tag kamu di satu grup saat lapar/haus ≤ ${batasPeringatan()}% atau salah satunya 0% (darah mulai turun), tanpa perlu kamu chat dulu.\n▸ *.kondisi autowarn on* — nyalakan di grup ini\n▸ *.kondisi autowarn off* — matikan\n▸ *.kondisi autowarn* — lihat status`
    if (AKSI_OFF.includes(aksi)) {
      if (!s.autowarn) return c.reply('🔕 Peringatan otomatis memang sedang nonaktif.')
      s.autowarn = false; s.autowarnGrup = ''; s.autowarnMention = ''; s.autowarnTahap = 0
      persist()
      log(`🔕 autowarn ${me.key} off`)
      return c.reply('🔕 Peringatan otomatis dimatikan.')
    }
    if (!AKSI_ON.includes(aksi)) {
      const status = s.autowarn && s.autowarnGrup ? `✅ Aktif — bot men-tag kamu di grup ${s.autowarnGrup}.` : '▫️ Nonaktif (bawaan).'
      return c.reply(`${usage}\n${THIN}\nStatus: ${status}`)
    }
    if (!c.isGroup || !String(c.jid || '').endsWith('@g.us')) return c.reply('❌ Peringatan otomatis hanya bisa dinyalakan di grup. Ketik *.kondisi autowarn on* di grup yang kamu mau.')
    const mention = c.msg?.key?.participant || c.msg?.key?.participantAlt || ''
    if (!mention) return c.reply('❌ Gagal mengenali akunmu di grup ini. Coba kirim ulang perintahnya.')
    const pindah = !!(s.autowarn && s.autowarnGrup && s.autowarnGrup !== c.jid)
    s.autowarn = true
    s.autowarnGrup = c.jid
    s.autowarnMention = mention
    s.autowarnTahap = 0
    persist()
    log(`🔔 autowarn ${me.key} on di ${c.jid}`)
    return c.reply(`🔔 *PERINGATAN OTOMATIS AKTIF*\n${THIN}\nBot akan men-tag kamu di grup ini saat lapar/haus ≤ ${batasPeringatan()}% atau salah satunya 0% (darah mulai turun), tanpa perlu kamu chat dulu.\n${pindah ? 'Grup tag dipindah ke grup ini.\n' : ''}Matikan: *.kondisi autowarn off*`)
  }

  async function cmdKondisi(c) {
    const me = await api.playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const now = Date.now()
    const r = periksa(me.key, now)
    if (r.matiBaru) persist()
    // Almarhum: bar lapar & haus tidak ditampilkan lagi.
    if (api.judolGet(me.key)?.sudahmati) return c.reply(`🩺 *KONDISI TUBUH*\n${api.THIN}\n☠️ Status: *Almarhum*`)
    const toks = String(c.arg || '').toLowerCase().split(/\s+/).filter(Boolean)
    if (toks[0] === 'autowarn') return cmdAutowarn(c, me, r.s, toks.slice(1))
    return c.reply(teksKondisi(me.key, r.s))
  }

  // ===== .inventory: isi tas per kategori + urutan =====
  // Makanan/minuman dari kebutuhan.json; joran, umpan, dan tangkapan dari modul pancing (api.pancing.inventori, hanya baca).
  const labelUrut = (urut) => (urut ? ` _(urut: ${urut})_` : '')

  function secKonsumsi(jenis, inv, urut) {
    const ikon = jenis === 'makanan' ? '🍽️' : '💧'
    const judul = jenis === 'makanan' ? 'Makanan' : 'Minuman'
    const efek = jenis === 'makanan' ? 'lapar' : 'haus'
    const rows = ITEM.filter((x) => x.jenis === jenis && inv[x.id] > 0).map((x) => ({ id: x.id, nama: x.nama, jumlah: inv[x.id], isi: x.isi }))
    if (!rows.length) return `${ikon} *${judul}*: kosong — beli di *.toko makanan*`
    const baris = urutkan(rows, urut).map((r) => `▸ *${r.nama}* x${r.jumlah} · +${r.isi}% ${efek} (\`${r.id}\`)`)
    return `${ikon} *${judul}*${labelUrut(urut)}\n${baris.join('\n')}`
  }

  function secJoran(m) {
    const j = m.joran
    return `🎣 *Joran*\n▸ *${j.nama}* — _${j.ket}_\n   langka x${j.langka} · legendaris x${j.legendaris} · jendela tarik +${j.jendela} dtk`
  }

  function secUmpan(m, urut) {
    const rows = m.umpan.filter((u) => u.jumlah > 0)
    if (!rows.length) return '🪱 *Umpan*: kosong — beli di *.tokopancing*'
    const baris = urutkan(rows, urut).map((u) => `▸ *${u.nama}* x${u.jumlah} · _${u.ket}_`)
    return `🪱 *Umpan*${labelUrut(urut)}\n${baris.join('\n')}`
  }

  // Ikan dan sampah hasil pancingan dikelompokkan per jenis; urutan bawaan = nilai jual tertinggi.
  function secTangkapan(rows, urut, tipe) {
    const { rp } = api.core
    const ikan = tipe === 'ikan'
    const judul = ikan ? '🐟 *Ikan*' : '🗑️ *Sampah*'
    if (!rows.length) return ikan ? '🐟 *Ikan*: belum ada tangkapan — coba *.pancing*' : '🗑️ *Sampah*: kosong'
    const pakai = urut || 'nilai'
    const baris = urutkan(rows, pakai).map((g) => {
      const berat = `${kgTeks(g.totalKg)}${g.jumlah > 1 ? ` (terberat ${kgTeks(g.maxKg)})` : ''}`
      const langka = ikan && g.rarityNama ? ` · ${g.rarityNama}` : ''
      const isi = ikan && g.isi > 0 ? ` · 🍽️ +${g.isi}% lapar` : ''
      return `▸ ${g.ikon} *${g.nama}* x${g.jumlah}${langka} · ${berat} · ≈ ${rp(g.nilai)}${isi}`
    })
    const jml = rows.reduce((s, g) => s + g.jumlah, 0)
    const kgTotal = rows.reduce((s, g) => s + g.totalKg, 0)
    const nilai = rows.reduce((s, g) => s + g.nilai, 0)
    return `${judul}${labelUrut(pakai)}\n${baris.join('\n')}\n   Total: ${jml} ${ikan ? 'ekor' : 'item'} · ${kgTeks(kgTotal)} · ≈ ${rp(nilai)} (harga pasar sekarang)`
  }

  function footerPancing(m) {
    const t = [`📦 Keranjang: ${m.keranjang}/${m.keranjangMaks} (ikan + sampah)`]
    if (m.rekor) t.push(`🏆 Rekor pribadi: ${m.rekor.nama} (${kgTeks(m.rekor.berat)})`)
    t.push(`🎣 Total ikan pernah ditangkap: ${m.totalTangkapan}`)
    t.push('💡 Jual: *.jual ikan [jenis|semua]* · makan: *.makan ikan [nama]*')
    return t.join('\n')
  }

  async function cmdInventory(c) {
    const me = await api.core.playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const toks = String(c.arg || '').toLowerCase().split(/[\s,]+/).filter(Boolean)
    let kat = null
    let urut = null
    for (const t of toks) {
      if (!kat && KAT_INV.has(t)) kat = KAT_INV.get(t)
      else if (!urut && URUT_INV.has(t)) urut = URUT_INV.get(t)
      else return c.reply(`❌ Pilihan *${t}* tidak dikenal atau dobel.\n${USAGE_INV}`)
    }
    kat = kat || 'semua'
    const inv = load()[me.key]?.inventori || {}
    const m = typeof api.pancing?.inventori === 'function' ? api.pancing.inventori(me.key) : null
    const tutup = '🎣 Data mancing belum tersedia (modul pancing tidak aktif).'
    const BAGIAN = {
      makanan: () => secKonsumsi('makanan', inv, urut),
      minuman: () => secKonsumsi('minuman', inv, urut),
      jimat: () => secJimat(me.key),
      joran: () => (m ? secJoran(m) : tutup),
      umpan: () => (m ? secUmpan(m, urut) : tutup),
      ikan: () => (m ? secTangkapan(m.ikan, urut, 'ikan') : tutup),
      sampah: () => (m ? secTangkapan(m.sampah, urut, 'sampah') : tutup),
    }
    const daftar = GRUP_INV[kat] || [kat]
    const isi = daftar.map((k) => BAGIAN[k]())
    const footer = m && daftar.some((k) => k === 'ikan' || k === 'sampah') ? `\n${api.THIN}\n${footerPancing(m)}` : ''
    const judul = kat === 'semua' ? '' : ` — ${kat.toUpperCase()}`
    return c.reply(`🎒 *INVENTORY*${judul}\n${api.THIN}\n${isi.join('\n\n')}${footer}\n${api.THIN}\n💡 Filter: *.inventory <makanan|minuman|jimat|joran|umpan|ikan|sampah|mancing>*\n💡 Urutkan: *.inventory ikan <nilai|berat|nama|langka|jumlah>*\n🗑️ Buang item: *.buang <item> [jumlah|semua]*`)
  }

  // ===== .buang <item> [jumlah|semua]: buang item dari inventory =====
  // Makanan/minuman dari kebutuhan.json; umpan, ikan, sampah lewat api.pancing.isiBuang/buang. Joran tidak bisa dibuang.
  async function cmdBuang(c) {
    const { THIN, playerSelf } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const usage = '🗑️ Gunakan: *.buang <item> [jumlah|semua]*\nContoh: *.buang nasi 2* · *.buang teri semua* · *.buang cacing*\nLihat isi tasmu di *.inventory*.'
    const toks = String(c.arg || '').toLowerCase().split(/\s+/).filter(Boolean)
    if (!toks.length) return c.reply(usage)
    let qtyTok = null
    const akhir = toks[toks.length - 1]
    if (toks.length > 1 && (/^\d+$/.test(akhir) || ['semua', 'all', 'habis'].includes(akhir))) qtyTok = toks.pop()
    const nama = toks.join(' ')

    const s = load()[me.key]
    const inv = s?.inventori || {}
    const kandidat = []
    for (const x of ITEM) if (inv[x.id] > 0) kandidat.push({ tipe: x.jenis, id: x.id, nama: x.nama, jumlah: inv[x.id] })
    if (typeof api.pancing?.isiBuang === 'function') kandidat.push(...api.pancing.isiBuang(me.key))
    const persis = kandidat.filter((k) => k.id === nama || k.nama.toLowerCase() === nama)
    const cocok = persis.length ? persis : kandidat.filter((k) => k.id.includes(nama) || k.nama.toLowerCase().includes(nama))
    if (!cocok.length) {
      if (/\b(joran|bambu|fiber|karbon)\b/.test(nama)) return c.reply('🎣 Joran tidak bisa dibuang. Kamu hanya bisa menaikkan tingkatnya lewat *.tokopancing joran*.')
      return c.reply(`❌ Kamu tidak punya *${nama}* di inventory. Lihat isi tasmu di *.inventory*.`)
    }
    if (cocok.length > 1) {
      const daftar = cocok.slice(0, 12).map((k) => `▸ ${k.nama} (\`${k.id}\`) x${k.jumlah}`).join('\n')
      return c.reply(`❓ Ada beberapa item yang cocok dengan *${nama}*:\n${daftar}${cocok.length > 12 ? `\n… dan ${cocok.length - 12} lainnya` : ''}\nTulis nama lengkap atau kodenya, contoh: *.buang ${cocok[0].id} 1*`)
    }
    const item = cocok[0]
    let qty = 1
    if (qtyTok === 'semua' || qtyTok === 'all' || qtyTok === 'habis') qty = item.jumlah
    else if (qtyTok) qty = Number(qtyTok)
    if (!Number.isSafeInteger(qty) || qty < 1) return c.reply(`❌ Jumlah tidak valid. ${usage}`)
    if (qty > item.jumlah) return c.reply(`❌ Kamu hanya punya ${item.jumlah} *${item.nama}*, tidak bisa membuang ${qty}.`)

    let sisa = 0
    let beratTeks = ''
    if (['makanan', 'minuman', 'jimat'].includes(item.tipe)) {
      s.inventori[item.id] = item.jumlah - qty
      if (s.inventori[item.id] <= 0) delete s.inventori[item.id]
      sisa = s.inventori[item.id] || 0
      persist()
    } else {
      const res = typeof api.pancing?.buang === 'function' ? api.pancing.buang(me.key, item.tipe, item.id, qty) : { error: '❌ Modul pancing tidak tersedia.' }
      if (res.error) return c.reply(res.error)
      sisa = res.sisa
      if (res.kg > 0) beratTeks = `\n⚖️ Berat terbuang: ${kgTeks(res.kg)}${item.jumlah > 1 ? ' (yang paling ringan dibuang lebih dulu)' : ''}`
    }
    api.log(`🗑️ .buang ${me.key} ${item.id} x${qty}`)
    return c.reply(`🗑️ *BUANG*\n${THIN}\nKamu membuang *${qty} ${item.nama}*.${beratTeks}\n📦 Sisa ${item.nama}: ${sisa}\n💡 Barang yang dibuang tidak bisa dikembalikan dan tidak menghasilkan uang.`)
  }

  // Dipanggil setelah .revive berhasil: bar & darah diisi penuh kembali (inventori & autowarn tetap).
  function reset(key) {
    jimatHilang(key) // jaga-jaga untuk pemain yang mati sebelum aturan ini ada
    const d = load()
    const s = d[key] || (d[key] = entriBaru(Date.now()))
    s.lapar = 100; s.haus = 100; s.darah = 100; s.ts = Date.now(); s.peringatan = 0; s.autowarnTahap = 0
    persist()
  }

  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    if (!d[key]) return null
    delete d[key]
    persist()
    return 'kebutuhan.json'
  })
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d).length
    data = {}
    persist()
    return { label: 'kebutuhan.json', count: n }
  })

  const HANDLERS = {
    '.toko': cmdToko,
    '.beli': cmdBeli,
    '.makan': (c) => cmdKonsumsi(c, 'makanan'),
    '.minum': (c) => cmdKonsumsi(c, 'minuman'),
    '.kondisi': cmdKondisi,
    '.inventory': cmdInventory,
    '.buang': cmdBuang,
    '.pakai': cmdPakai,
  }

  return {
    name: 'kebutuhan',
    menuOrder: 31,
    menus: {
      ekonomi: `▸ *.kondisi* (${aliasTeks('.kondisi')}) — cek darah, lapar & haus (lapar habis ${Math.round((durasiLaparMs() / 3600000) * 100) / 100} jam, haus ${Math.round((durasiHausMs() / 3600000) * 100) / 100} jam; darah habis ${Math.round((darahHabisMs() / 60000) * 100) / 100} menit saat lapar/haus 0%, 2x lebih cepat bila keduanya 0%) · *.kondisi autowarn on/off* — peringatan otomatis men-tag kamu di satu grup\n▸ *.inventory [kategori] [urutan]* (${aliasTeks('.inventory')}) — isi tasmu: makanan, minuman, joran, umpan, ikan & sampah hasil pancing (contoh: *.inventory ikan berat*)\n▸ *.buang <item> [jumlah|semua]* — buang item dari inventory (makanan, minuman, umpan, ikan, sampah)\n▸ *.toko* — daftar semua toko · *.toko makanan* · *.toko jimat* · *.beli <nama> [jumlah]* · *.makan <item>* · *.makan ikan [nama]* (ikan hasil .pancing) · *.minum <item>*\n   Makan/minum menambah XP level\n▸ *.pakai jimat [penjahat]* — aktifkan jimat anti copet / penjahat (beli di .toko jimat, sekali pakai)\n▸ *.pakai giok* — XP ganda · *.pakai embun/inti/kristal* — XP langsung (beli di .toko jimat)\n   Peringatan: bar ≤ ${batasPeringatan()}% atau salah satu bar 0% (darah mulai turun) — muncul saat kamu chat di grup, atau otomatis lewat *.kondisi autowarn on*`,
    },
    cmds: Object.keys(HANDLERS),
    run: (c) => HANDLERS[c.cmd](c),
    onAny,
    flush: () => { if (timerAuto) { clearInterval(timerAuto); timerAuto = null } },
    _sim: { pindai: pindaiAutowarn },
    expose: { tukangParkir, reset, matiPada, periksaMati, jimatAktif, jimatHabis, jimatHilang, pengaliXp },
  }
}
