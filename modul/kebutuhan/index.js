// modul/kebutuhan/index.js — bar lapar & haus, toko makanan/minuman, inventori, peringatan saat chat di grup.
// Non-direct: lewat playerCommand + hook onAny. Data di kebutuhan.json:
// { "<key>": { lapar, haus, ts, peringatan, inventori: { "<id>": jumlah } } }.
// Bar turun linear sesuai waktu nyata: lapar penuh dalam 168 jam, haus penuh dalam 72 jam (bisa diatur di [kebutuhan]).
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
]
const ITEM_BY_ID = new Map(ITEM.map((x) => [x.id, x]))
const QTY_MAKS = 999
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
        ts: Number.isFinite(Number(v.ts)) && Number(v.ts) > 0 ? Math.min(Number(v.ts), Date.now()) : Date.now(),
        peringatan: Number.isFinite(Number(v.peringatan)) && Number(v.peringatan) > 0 ? Number(v.peringatan) : 0,
        inventori: inv,
      }
    }
    return data
  }
  const persist = () => store.save(data)

  const v = () => api.core.PENGATURAN.v
  const durasiLaparMs = () => clamp(Number(v().lapar_durasi_jam) || 168, 0.1, 100000) * 3600000
  const durasiHausMs = () => clamp(Number(v().haus_durasi_jam) || 72, 0.1, 100000) * 3600000

  function entri(key, now = Date.now()) {
    const d = load()
    if (!d[key]) d[key] = { lapar: 100, haus: 100, ts: now, peringatan: 0, inventori: {} }
    return d[key]
  }

  // Kurangi bar sesuai waktu yang lewat. Mengembalikan entri + apakah baru saja meninggal.
  function periksa(key, now = Date.now()) {
    const s = entri(key, now)
    const dt = Math.max(0, now - Math.min(s.ts, now))
    if (dt > 0) {
      s.lapar = clamp(s.lapar - (dt / durasiLaparMs()) * 100, 0, 100)
      s.haus = clamp(s.haus - (dt / durasiHausMs()) * 100, 0, 100)
      s.ts = now
    }
    let matiBaru = false
    let sebab = ''
    if (s.lapar <= 0 || s.haus <= 0) {
      const j = api.core.judolGet(key) || api.core.judolEnsure(key)
      if (!j.sudahmati) {
        sebab = s.lapar <= 0 && s.haus <= 0 ? 'kelaparan dan kehausan' : s.lapar <= 0 ? 'kelaparan' : 'kehausan'
        j.sudahmati = true
        api.core.judolSave()
        api.log(`💀 ${key} meninggal karena ${sebab}`)
        matiBaru = true
      }
    }
    return { s, matiBaru, sebab }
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

  function teksPeringatan(s) {
    const a = []
    if (s.lapar <= batasPeringatan()) a.push(`🍽️ Lapar: ${persenBulat(s.lapar)}%`)
    if (s.haus <= batasPeringatan()) a.push(`💧 Haus: ${persenBulat(s.haus)}%`)
    return `⚠️ *PERINGATAN KONDISI*\n${api.THIN}\n${a.join('\n')}\nSegera beli di *.toko* lalu *.makan <item>* / *.minum <item>*. Kalau salah satu bar sampai 0%, kamu meninggal.`
  }
  const batasPeringatan = () => clamp(Number(v().kondisi_peringatan_persen) || 40, 1, 99)

  function teksKondisi(key, s) {
    const inv = Object.entries(s.inventori).map(([id, n]) => `${ITEM_BY_ID.get(id).nama} x${n}`)
    return `🩺 *KONDISI TUBUH*\n${api.THIN}\n🍽️ Lapar: ${bar(s.lapar)}\n   Sisa waktu sebelum 0%: ${s.lapar > 0 ? sisaJam(s.lapar, durasiLaparMs()) : '-'}\n💧 Haus: ${bar(s.haus)}\n   Sisa waktu sebelum 0%: ${s.haus > 0 ? sisaJam(s.haus, durasiHausMs()) : '-'}\n${api.THIN}\n🎒 Inventori: ${inv.length ? inv.join(', ') : 'kosong'}\n🛒 Beli di *.toko* · makan *.makan <item>* · minum *.minum <item>*`
  }

  // Hook semua pesan: bar tetap diperbarui dan (di grup saja) peringatan muncul karena pesan pengguna.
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
    if (s.lapar <= batasPeringatan() || s.haus <= batasPeringatan()) {
      if (!c.isGroup) return // peringatan hanya di grup, dan hanya saat pengguna sendiri mengirim pesan
      const jeda = clamp(Number(v().kondisi_peringatan_jeda_menit) || 0, 0, 100000) * 60000
      if (jeda > 0 && s.peringatan > 0 && now - s.peringatan < jeda) return
      s.peringatan = now
      persist()
      await c.reply(teksPeringatan(s)).catch(() => {})
    }
  }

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

  async function cmdToko(c) {
    const { THIN, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const parkir = tukangParkir(me)
    const fmt = (list) => list.map((x) => `▸ *${x.nama}* (\`${x.id}\`) — ${rp(x.harga)} · +${x.isi}% ${x.jenis === 'makanan' ? 'lapar' : 'haus'}`).join('\n')
    return c.reply(parkir + `🛒 *TOKO MAKANAN & MINUMAN*\n${THIN}\n🍽️ *Makanan*\n${fmt(ITEM.filter((x) => x.jenis === 'makanan'))}\n\n💧 *Minuman*\n${fmt(ITEM.filter((x) => x.jenis === 'minuman'))}\n${THIN}\n▸ *.beli <nama> [jumlah]* — beli, masuk inventori\n▸ *.makan <item>* — makan dari inventori\n▸ *.minum <item>* — minum dari inventori\n▸ *.kondisi* — cek bar lapar/haus & inventori`)
  }

  async function cmdBeli(c) {
    const { THIN, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp } = api.core
    const me = await playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const item = cariItem(toks[0])
    if (!item) return c.reply(`🛒 Gunakan: *.beli <nama> [jumlah>*\nLihat daftar di *.toko*`)
    const qty = toks[1] ? api.parseAmount(toks[1]) : 1
    if (!qty || qty < 1 || qty > QTY_MAKS) return c.reply(`❌ Jumlah tidak valid (1-${QTY_MAKS}). Contoh: *.beli nasi 2*`)
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak perlu makan dan minum.')
    const pr = pinjolSettle(me.key)
    const total = item.harga * qty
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
      return c.reply(`Gunakan: *${cmd} <item>* (lihat *.toko* dan inventori di *.kondisi*)${jenis === 'makanan' ? ' atau *.makan ikan [nama]* untuk ikan hasil pancingan' : ''}`)
    }
    if (item.jenis !== jenis) return c.reply(`❌ *${item.nama}* itu ${item.jenis}, pakai *.${item.jenis === 'makanan' ? 'makan' : 'minum'} ${item.id}*.`)
    return (async () => {
      if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa makan atau minum.')
      const now = Date.now()
      const r = periksa(me.key, now)
      if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat ${jenis === 'makanan' ? 'makan' : 'minum'}.`) }
      const punya = r.s.inventori[item.id] || 0
      if (punya < 1) return c.reply(`❌ Kamu tidak punya *${item.nama}*. Beli dulu di *.toko* dengan *.beli ${item.id} 1*.`)
      r.s.inventori[item.id] = punya - 1
      if (r.s.inventori[item.id] <= 0) delete r.s.inventori[item.id]
      if (jenis === 'makanan') r.s.lapar = clamp(r.s.lapar + item.isi, 0, 100)
      else r.s.haus = clamp(r.s.haus + item.isi, 0, 100)
      r.s.ts = now
      persist()
      log(`🍽️ ${cmd} ${me.key} ${item.id}`)
      if (item.id === 'kopi') { try { api.medali?.catat?.(me.key, 'finansial', 'kopi', c) } catch {} } // kopi sudah dipotong dari inventori di atas
      return c.reply(`✅ *${jenis === 'makanan' ? 'MAKAN' : 'MINUM'}*\n${THIN}\nKamu ${jenis === 'makanan' ? 'makan' : 'minum'} *${item.nama}* (+${item.isi}% ${jenis === 'makanan' ? 'lapar' : 'haus'}).\n\n${teksKondisi(me.key, r.s)}`)
    })()
  }

  // .makan ikan [nama]: makan ikan hasil pancingan (modul pancing); isi lapar tergantung ikannya.
  async function cmdMakanIkan(c, me, toks) {
    const { THIN, judolGet, log } = api.core
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa makan atau minum.')
    const pancing = api.pancing
    if (!pancing || typeof pancing.makanIkan !== 'function') return c.reply('❌ Modul pancing tidak tersedia. Beli makanan di *.toko*.')
    const now = Date.now()
    const r = periksa(me.key, now)
    if (r.matiBaru) { persist(); return c.reply(`💀 Kamu meninggal karena ${r.sebab} sebelum sempat makan.`) }
    const res = pancing.makanIkan(me.key, toks[1])
    if (res.error) return c.reply(res.error)
    r.s.lapar = clamp(r.s.lapar + res.isi, 0, 100)
    r.s.ts = now
    persist()
    log(`🍽️ .makan ikan ${me.key} ${res.nama} ${res.berat}kg`)
    return c.reply(`✅ *MAKAN IKAN*\n${THIN}\nKamu makan *${res.nama}* (${res.beratTeks}) (+${res.isi}% lapar).\n\n${teksKondisi(me.key, r.s)}`)
  }

  async function cmdKondisi(c) {
    const me = await api.playerSelf(c)
    if (!me.key) return c.reply(api.NEED_DAFTAR)
    const now = Date.now()
    const r = periksa(me.key, now)
    if (r.matiBaru) persist()
    const dead = !!api.judolGet(me.key)?.sudahmati
    return c.reply(teksKondisi(me.key, r.s) + (dead ? `\n${api.THIN}\n☠️ Status: *Almarhum*` : ''))
  }

  // Dipanggil setelah .revive berhasil: bar diisi penuh kembali (inventori tetap).
  function reset(key) {
    const d = load()
    const s = d[key] || (d[key] = { lapar: 100, haus: 100, ts: Date.now(), peringatan: 0, inventori: {} })
    s.lapar = 100; s.haus = 100; s.ts = Date.now(); s.peringatan = 0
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
  }

  return {
    name: 'kebutuhan',
    menuOrder: 31,
    menus: {
      ekonomi: `▸ *.kondisi* — cek bar lapar & haus serta inventori (lapar habis ${Math.round((durasiLaparMs() / 3600000) * 100) / 100} jam, haus ${Math.round((durasiHausMs() / 3600000) * 100) / 100} jam)\n▸ *.toko* — toko makanan & minuman · *.beli <nama> [jumlah]* · *.makan <item>* · *.makan ikan [nama]* (ikan hasil .pancing) · *.minum <item>*\n   Bar ≤ ${batasPeringatan()}% memicu peringatan saat kamu chat di grup`,
    },
    cmds: Object.keys(HANDLERS),
    run: (c) => HANDLERS[c.cmd](c),
    onAny,
    expose: { reset },
  }
}
