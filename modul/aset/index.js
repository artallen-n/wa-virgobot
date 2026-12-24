// modul/aset/index.js — beli/jual aset (tanah, rumah, mobil, dll.) dengan harga pasar yang bergerak.
// Non-direct: lewat playerCommand. Data di aset.json: { market: { t, items: { id: { price } } }, players: { key: { holdings: { id: { qty, avg } } } } }.
// Harga diperbarui malas (lazy) sesuai waktu yang lewat saat fitur dipakai; tidak butuh timer atau internet.
// Harga awal mengikuti harga dunia nyata (perkiraan dalam rupiah).
// pajakBeli/pajakJual dalam persen dari harga transaksi. Acuan realistis Indonesia:
// properti kena BPHTB 5% (pembeli) + PPh final 2,5% (penjual); barang lain memakai biaya administrasi/PPN ringkas 2% + PPh 1%.
const ASSETS = [
  { id: 'tanah', nama: 'Tanah 100 m²', base: 1500000000, tren: 0.004, vol: 0.006, pajakBeli: 5, pajakJual: 2.5, ket: 'kavling, cenderung naik pelan' },
  { id: 'rumah', nama: 'Rumah', base: 2500000000, tren: 0.0035, vol: 0.005, pajakBeli: 5, pajakJual: 2.5, ket: 'cenderung naik pelan' },
  { id: 'emas', nama: 'Emas 1 kg', base: 1800000000, tren: 0.0025, vol: 0.008, pajakBeli: 1, pajakJual: 1, ket: 'naik-turun, cenderung naik' },
  { id: 'perabot', nama: 'Perabot', base: 3000000, tren: 0.0001, vol: 0.005, pajakBeli: 2, pajakJual: 1, ket: 'naik-turun kecil' },
  { id: 'mobil', nama: 'Mobil', base: 250000000, tren: -0.003, vol: 0.01, pajakBeli: 2, pajakJual: 1, ket: 'cenderung turun (penyusutan)' },
  { id: 'motor', nama: 'Motor', base: 25000000, tren: -0.002, vol: 0.008, pajakBeli: 2, pajakJual: 1, ket: 'cenderung turun (penyusutan)' },
  { id: 'laptop', nama: 'Laptop', base: 15000000, tren: -0.004, vol: 0.015, pajakBeli: 2, pajakJual: 1, ket: 'cepat turun (teknologi)' },
  { id: 'sepeda', nama: 'Sepeda', base: 2000000, tren: -0.0005, vol: 0.008, pajakBeli: 2, pajakJual: 1, ket: 'naik-turun kecil' },
]
const ASSET_BY_ID = new Map(ASSETS.map((a) => [a.id, a]))
const QTY_MAKS = 100000

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const pctTeks = (p) => `${p >= 0 ? '+' : '-'}${Math.abs(p).toFixed(2).replace('.', ',')}%`
// Pajak dibulatkan ke rupiah penuh (ke atas), supaya tidak ada pecahan sen.
const pajakDari = (nominal, persen) => Math.ceil((nominal * persen) / 100)
const pajakTeks = (persen) => `${String(persen).replace('.', ',')}%`

module.exports = (api) => {
  const store = api.makeJsonStore('./aset.json', 'aset.json')
  let data = null

  function angkaPositif(v, def) {
    const n = Math.floor(Number(v))
    return Number.isFinite(n) && n > 0 ? n : def
  }

  function load() {
    if (data) return data
    const raw = store.read()
    const now = Date.now()
    const marketRaw = raw.market && typeof raw.market === 'object' && !Array.isArray(raw.market) ? raw.market : {}
    const itemsRaw = marketRaw.items && typeof marketRaw.items === 'object' && !Array.isArray(marketRaw.items) ? marketRaw.items : {}
    const items = {}
    for (const a of ASSETS) {
      const p = itemsRaw[a.id]?.price
      // Jaga harga lama tetap dalam batas wajar bila harga awal berubah.
      items[a.id] = { price: clamp(angkaPositif(p, a.base), Math.round(a.base * 0.2), Math.round(a.base * 6)) }
    }
    const t = Number.isFinite(Number(marketRaw.t)) && Number(marketRaw.t) > 0 ? Math.min(Number(marketRaw.t), now) : now
    const players = {}
    const pRaw = raw.players && typeof raw.players === 'object' && !Array.isArray(raw.players) ? raw.players : {}
    for (const [key, bag] of Object.entries(pRaw)) {
      if (!bag || typeof bag !== 'object' || Array.isArray(bag)) continue
      const holdings = {}
      const hRaw = bag.holdings && typeof bag.holdings === 'object' && !Array.isArray(bag.holdings) ? bag.holdings : {}
      for (const [id, h] of Object.entries(hRaw)) {
        if (!ASSET_BY_ID.has(id) || !h || typeof h !== 'object') continue
        const qty = Math.floor(Number(h.qty))
        if (!Number.isFinite(qty) || qty <= 0) continue
        const avg = Math.floor(Number(h.avg))
        holdings[id] = { qty, avg: Number.isFinite(avg) && avg > 0 ? avg : items[id].price }
      }
      if (Object.keys(holdings).length) players[key] = { holdings }
    }
    data = { market: { t, items }, players }
    return data
  }

  const persist = () => store.save(data)

  function gaussian() {
    let u = 0; let v = 0
    while (u === 0) u = Math.random()
    while (v === 0) v = Math.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }

  // Perbarui harga sesuai waktu yang lewat sejak pembaruan terakhir.
  function updateMarket(now) {
    const d = load()
    if (now <= d.market.t) return false
    const v = api.core.PENGATURAN.v
    const langkahMenit = clamp(Number(v.aset_langkah_menit) || 10, 1, 1440)
    const stepMs = langkahMenit * 60000
    let steps = Math.floor((now - d.market.t) / stepMs)
    if (steps <= 0) return false
    if (steps > 5000) steps = 5000 // batas aman bila bot lama mati
    const gejolak = clamp((Number(v.aset_gejolak_persen) || 100) / 100, 0.1, 5)
    const fracHari = stepMs / 86400000
    for (const a of ASSETS) {
      const it = d.market.items[a.id]
      let price = it.price
      const driftStep = a.tren * fracHari
      const volStep = a.vol * Math.sqrt(fracHari) * gejolak
      for (let i = 0; i < steps; i++) {
        let r = Math.exp(driftStep + volStep * gaussian())
        // Sesekali ada "berita" pasar: lonjakan kecil naik/turun (simetris).
        if (Math.random() < 0.002) r *= Math.random() < 0.5 ? 0.97 : 1.03
        price *= r
        const lo = a.base * 0.2; const hi = a.base * 6
        if (price < lo) price = lo
        if (price > hi) price = hi
      }
      it.price = Math.max(1, Math.round(price))
    }
    d.market.t = now
    persist()
    return true
  }

  function harga(id) {
    return load().market.items[id].price
  }

  function cariAset(tok) {
    const t = String(tok || '').toLowerCase()
    if (!t) return null
    if (ASSET_BY_ID.has(t)) return ASSET_BY_ID.get(t)
    const exact = ASSETS.find((a) => a.nama.toLowerCase() === t)
    if (exact) return exact
    const cocok = ASSETS.filter((a) => a.id.includes(t) || a.nama.toLowerCase().includes(t))
    return cocok.length === 1 ? cocok[0] : null
  }

  function daftarPasar() {
    return ASSETS.map((a, i) => {
      const p = harga(a.id)
      const ch = ((p - a.base) / a.base) * 100
      const panah = ch > 0.05 ? '▲' : ch < -0.05 ? '▼' : '▬'
      return `${i + 1}. *${a.nama}* (\`${a.id}\`) — ${api.rp(p)}/unit · ${panah} ${pctTeks(ch)} dari harga awal · pajak beli ${pajakTeks(a.pajakBeli)} / jual ${pajakTeks(a.pajakJual)} · _${a.ket}_`
    }).join('\n')
  }

  function usage() {
    return `🏠 *PASAR ASET*\n${api.THIN}\n${daftarPasar()}\n${api.THIN}\n` +
      `▸ *.aset* — lihat harga pasar\n` +
      `▸ *.aset beli <nama> [jumlah]* — beli aset (contoh: .aset beli sepeda 1)\n` +
      `▸ *.aset jual <nama|semua> [jumlah|semua]* — jual aset di harga pasar saat ini\n` +
      `▸ *.aset milik* — portofolio, modal, nilai, untung/rugi\n` +
      `Harga bergerak sendiri mengikuti tren tiap jenis aset.\n` +
      `Pajak: beli 5% & jual 2,5% untuk tanah/rumah (BPHTB & PPh final); aset lain beli 2% & jual 1% (emas 1% & 1%). Pajak masuk ke modal saat membeli.`
  }

  async function cmdAset(c) {
    const { PENGATURAN, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp, THIN, userSave, WALLET_MAX } = api.core
    const { arg, reply } = c
    // Semua penggunaan .aset (termasuk melihat pasar) khusus pemain yang sudah .daftar.
    const me = await playerSelf(c)
    if (!me.key) return reply(api.NEED_DAFTAR)
    const toks = String(arg || '').split(/\s+/).filter(Boolean)
    const sub = (toks[0] || '').toLowerCase()
    const now = Date.now()
    updateMarket(now)

    if (!sub) return reply(usage())

    if (sub === 'milik' || sub === 'saya' || sub === 'portofolio') {
      const bag = load().players[me.key]?.holdings || {}
      const ids = Object.keys(bag)
      if (!ids.length) return reply(`🏠 *PORTOFOLIO ASET*\n${THIN}\nKamu belum punya aset. Lihat pasar dengan *.aset* lalu beli, contoh *.aset beli tanah 1*.`)
      let totalNilai = 0; let totalModal = 0
      const lines = ids.map((id) => {
        const a = ASSET_BY_ID.get(id)
        const h = bag[id]
        const p = harga(id)
        const nilai = p * h.qty
        const modal = h.avg * h.qty
        const pl = nilai - modal
        totalNilai += nilai; totalModal += modal
        return `▸ *${a.nama}* — ${h.qty} unit · harga ${rp(p)} · modal rata-rata ${rp(h.avg)}\n   Nilai: ${rp(nilai)} · ${pl >= 0 ? '📈 Untung' : '📉 Rugi'} ${rp(Math.abs(pl))} (${pctTeks(modal ? (pl / modal) * 100 : 0)})`
      })
      const plTotal = totalNilai - totalModal
      return reply(`🏠 *PORTOFOLIO ASET*\n${THIN}\n${lines.join('\n')}\n${THIN}\n💰 Nilai pasar: *${rp(totalNilai)}*\n🧾 Total modal: ${rp(totalModal)}\n${plTotal >= 0 ? '📈' : '📉'} Untung/Rugi: *${plTotal >= 0 ? '+' : '-'}${rp(Math.abs(plTotal))}* (${pctTeks(totalModal ? (plTotal / totalModal) * 100 : 0)})\n💵 Wallet: ${rp(me.rec.wallet)}`)
    }

    if (sub === 'beli') {
      if (judolGet(me.key)?.sudahmati) return reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa membeli aset.')
      const a = cariAset(toks[1])
      if (!a) return reply(`❌ Nama aset tidak ditemukan.\n\n${usage()}`)
      const qty = toks[2] ? api.parseAmount(toks[2]) : 1
      if (!qty || qty < 1 || qty > QTY_MAKS) return reply(`❌ Jumlah tidak valid (1-${QTY_MAKS}). Contoh: *.aset beli tanah 2*`)
      const pr = pinjolSettle(me.key)
      const price = harga(a.id)
      const cost = price * qty
      if (!Number.isSafeInteger(cost) || cost <= 0) return reply('❌ Total harga tidak valid.')
      const pajak = pajakDari(cost, a.pajakBeli)
      const total = cost + pajak
      if (!Number.isSafeInteger(total) || total <= 0) return reply('❌ Total harga tidak valid.')
      if (me.rec.wallet < total) {
        return reply(`❌ Saldo tidak cukup. ${qty} ${a.nama} = ${rp(cost)} + pajak ${pajakTeks(a.pajakBeli)} ${rp(pajak)} = ${rp(total)}, saldo kamu ${rp(me.rec.wallet)}.` + pinjolTail(pr))
      }
      me.rec.wallet -= total
      const d = load()
      const bag = (d.players[me.key] ||= { holdings: {} }).holdings
      const h = bag[a.id] || { qty: 0, avg: price }
      const lamaNilai = h.avg * h.qty
      h.qty += qty
      // Modal menyertakan pajak beli supaya untung/rugi di portofolio tidak menipu.
      h.avg = Math.round((lamaNilai + total) / h.qty)
      bag[a.id] = h
      persist()
      userSave()
      log(`🏠 .aset beli ${me.key} ${a.id} x${qty} @${price} = ${cost} + pajak ${pajak}`)
      return reply(`✅ *BELI ASET*\n${THIN}\nKamu membeli *${qty} ${a.nama}* seharga ${rp(price)}/unit.\n💸 Harga: ${rp(cost)}\n🧾 Pajak beli ${pajakTeks(a.pajakBeli)}: ${rp(pajak)}\n💳 Total bayar: ${rp(total)}\n💰 Saldo: ${rp(me.rec.wallet)}\n📦 Kepemilikan ${a.nama}: ${h.qty} unit (modal rata-rata ${rp(h.avg)})` + pinjolTail(pr))
    }

    if (sub === 'jual') {
      const targetTok = (toks[1] || '').toLowerCase()
      if (!targetTok) return reply(usage())
      const d = load()
      const bag = d.players[me.key]?.holdings || {}
      const jualSatu = (a, qty) => {
        const h = bag[a.id]
        if (!h || h.qty < qty) return { err: `❌ Kamu hanya punya ${h?.qty || 0} ${a.nama}.` }
        const price = harga(a.id)
        const gross = price * qty
        const pajak = pajakDari(gross, a.pajakJual)
        const net = gross - pajak
        const before = me.rec.wallet
        me.rec.wallet = Math.min(WALLET_MAX, before + net)
        const got = me.rec.wallet - before
        h.qty -= qty
        if (h.qty <= 0) delete bag[a.id]
        if (!Object.keys(bag).length) delete d.players[me.key]
        const modal = h.avg * qty
        return { a, qty, price, gross, pajak, net, got, modal, pl: got - modal }
      }

      if (targetTok === 'semua' || targetTok === 'all') {
        const ids = Object.keys(bag)
        if (!ids.length) return reply('ℹ️ Kamu tidak punya aset untuk dijual.')
        let gross = 0; let pajak = 0; let net = 0; let modal = 0; let qtyTotal = 0
        for (const id of ids) {
          const a = ASSET_BY_ID.get(id)
          const h = bag[id]
          const nilai = harga(id) * h.qty
          gross += nilai
          pajak += pajakDari(nilai, a.pajakJual)
          modal += h.avg * h.qty
          qtyTotal += h.qty
        }
        net = gross - pajak
        const before = me.rec.wallet
        me.rec.wallet = Math.min(WALLET_MAX, before + net)
        const got = me.rec.wallet - before
        delete d.players[me.key]
        persist(); userSave()
        log(`🏠 .aset jual semua ${me.key}: ${qtyTotal} unit, harga ${gross}, pajak ${pajak}, diterima ${got}`)
        return reply(`✅ *JUAL SEMUA ASET*\n${THIN}\nTerjual: ${qtyTotal} unit dari ${ids.length} jenis aset.\n💵 Harga jual: ${rp(gross)}\n🧾 Pajak jual: ${rp(pajak)}\n💳 Diterima bersih: ${rp(got)}${got < net ? ` (terpotong batas wallet ${rp(WALLET_MAX)})` : ''}\n🧾 Modal: ${rp(modal)}\n${got - modal >= 0 ? '📈 Untung' : '📉 Rugi'}: ${rp(Math.abs(got - modal))}\n💰 Saldo: ${rp(me.rec.wallet)}`)
      }

      const a = cariAset(toks[1])
      if (!a) return reply(`❌ Nama aset tidak ditemukan.\n\n${usage()}`)
      if (!bag[a.id]) return reply(`❌ Kamu tidak punya ${a.nama}.`)
      const qtyTok = (toks[2] || '1').toLowerCase()
      const qty = qtyTok === 'semua' || qtyTok === 'all' ? bag[a.id].qty : api.parseAmount(qtyTok)
      if (!qty || qty < 1) return reply('❌ Jumlah tidak valid. Contoh: *.aset jual tanah 1* atau *.aset jual tanah semua*')
      const r = jualSatu(a, qty)
      if (r.err) return reply(r.err)
      persist(); userSave()
              log(`🏠 .aset jual ${me.key} ${a.id} x${r.qty} @${r.price} = ${r.gross} - pajak ${r.pajak}`)
      return reply(`✅ *JUAL ASET*\n${THIN}\nKamu menjual *${r.qty} ${a.nama}* seharga ${r.price ? rp(r.price) : '-'}/unit.\n💵 Harga: ${rp(r.gross)}\n🧾 Pajak jual ${pajakTeks(a.pajakJual)}: ${rp(r.pajak)}\n💳 Diterima bersih: ${rp(r.got)}${r.got < r.net ? ` (terpotong batas wallet ${rp(WALLET_MAX)})` : ''}\n🧾 Modal: ${rp(r.modal)}\n${r.pl >= 0 ? '📈 Untung' : '📉 Rugi'}: ${rp(Math.abs(r.pl))}\n💰 Saldo: ${rp(me.rec.wallet)}`)
    }

    return reply(usage())
  }

  if (api.onUserDelete) api.onUserDelete((key) => {
    const d = load()
    if (!d.players[key]) return null
    delete d.players[key]
    persist()
    return 'aset.json'
  })
  if (api.onUserReset) api.onUserReset(() => {
    const d = load()
    const n = Object.keys(d.players).length
    d.players = {}
    persist()
    return { label: 'aset.json', count: n }
  })

  return {
    name: 'aset',
    menuOrder: 30,
    menus: {
      ekonomi: `▸ *.aset* — pasar aset (tanah, rumah, mobil, perabot, dll.) dengan harga naik-turun realistis & pajak jual-beli\n   *.aset beli <nama> [jumlah]* · *.aset jual <nama|semua> [jumlah|semua]* · *.aset milik*`,
    },
    cmds: ['.aset'],
    run: cmdAset,
  }
}
