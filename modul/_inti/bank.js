// modul/_inti/bank.js — mesin inti, di-require langsung oleh virgobot.js (bukan modul perintah).
// core.X = fungsi/variabel milik file lain, dibaca saat dipakai.

module.exports = (core) => {
// Bank: tabungan (bunga kecil per hari, batas 2 miliar), deposito berjangka (terkunci, bunga lebih besar),
// dan pinjaman bank (admin kecil, bunga rendah, tempo 7 hari, limit lebih kecil dari pinjol).
// Semua data di j.bank (dataplayerjudol.json). Tidak ada timer: bunga & jatuh tempo dihitung dari waktu saat dipakai.
const BANK_DAY_MS = 24 * 60 * 60 * 1000
const BANK_TABUNGAN_MAX = core.PENGATURAN.v.bank_tabungan_maks // batas tabungan (pengaturan.ini [bank])
const BANK_TABUNGAN_BUNGA = 0.0005 // 0,05% per hari (bunga kecil)
const BANK_TABUNGAN_MIN = 10000
const BANK_DEPOSITO_TENOR = [7, 30]
const BANK_DEPOSITO_BUNGA = { 7: 0.01, 30: 0.05 } // total selama tenor
const BANK_DEPOSITO_MIN = 50000
const BANK_DEPOSITO_MAX = core.PENGATURAN.v.bank_deposito_maks // batas satu deposito (pengaturan.ini [bank])
const BANK_DEPOSITO_DENDA = 0.05 // denda cair lebih awal, dari pokok (bunga hangus)
const BANK_DEPOSITO_BLOKIR_HARI = 7 // tidak bisa buka deposito baru setelah cair lebih awal
const BANK_PINJAMAN_ADMIN = 0.02 // biaya admin, dipotong di muka dari jumlah pinjaman
const BANK_PINJAMAN_BUNGA = 0.005 // per hari, flat dari pokok
const BANK_PINJAMAN_TEMPO_HARI = 7
const BANK_PINJAMAN_MAX_HARI = 30 // bunga berhenti naik di hari ke-30
const BANK_PINJAMAN_LIMITS = [100000, 250000, 500000, 1000000, 2000000] // limit per level
const BANK_PINJAMAN_MIN = 50000
const BANK_PINJAMAN_TOTAL_MAX = 2000000 // sama dengan limit tertinggi
const bankDepositoRate = (tenor) => (BANK_DEPOSITO_TENOR.includes(tenor) ? BANK_DEPOSITO_BUNGA[tenor] : 0)
const bankPersen = (x) => `${String(Math.round(x * 100000) / 1000).replace('.', ',')}%`
const bankDur = (ms) => {
  const totalMin = Math.max(1, Math.ceil(ms / 60000))
  const d = Math.floor(totalMin / 1440)
  const h = Math.floor((totalMin % 1440) / 60)
  const m = totalMin % 60
  const parts = []
  if (d) parts.push(`${d} hari`)
  if (h) parts.push(`${h} jam`)
  if (m && parts.length < 2) parts.push(`${m} menit`)
  return parts.length ? parts.slice(0, 2).join(' ') : 'kurang dari 1 menit'
}

// ----- Bank -----
// Satu catatan bank per pemain di j.bank. Semua fungsi logika di bawah sinkron (tanpa await).
function bankClean(v) {
  const n = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0)
  v = v && typeof v === 'object' ? v : {}
  // Dipagari WALLET_MAX, bukan batas tabungan: kalau batas diturunkan, saldo yang sudah disimpan tidak boleh terpotong
  const tabungan = Math.min(core.WALLET_MAX, n(v.tabungan))
  const dRaw = v.deposito && typeof v.deposito === 'object' ? v.deposito : null
  const dTenor = dRaw ? Math.floor(Number(dRaw.tenor)) : 0
  const dMulai = dRaw ? n(dRaw.mulai) : 0
  const deposito = dRaw && n(dRaw.jumlah) > 0 && bankDepositoRate(dTenor) > 0 && dMulai > 0
    ? { jumlah: n(dRaw.jumlah), tenor: dTenor, mulai: dMulai, jatuhTempo: dMulai + dTenor * BANK_DAY_MS }
    : null
  const pv = v.pinjaman && typeof v.pinjaman === 'object' ? v.pinjaman : {}
  const lv = Math.floor(Number(pv.level))
  const pokok = n(pv.pokok)
  const aktif = pv.aktif === true && pokok > 0 && n(pv.sejak) > 0
  return {
    tabungan,
    tabunganSejak: tabungan > 0 && n(v.tabunganSejak) > 0 ? n(v.tabunganSejak) : 0,
    deposito,
    depoBlokir: n(v.depoBlokir),
    pinjaman: {
      level: Number.isFinite(lv) && lv >= 1 ? Math.min(BANK_PINJAMAN_LIMITS.length, lv) : 1,
      aktif,
      pokok: aktif ? Math.min(BANK_PINJAMAN_TOTAL_MAX, pokok) : 0,
      dibayar: aktif ? n(pv.dibayar) : 0,
      sejak: aktif ? n(pv.sejak) : 0,
      sita: aktif && pv.sita === true,
    },
  }
}
function bankOf(j) {
  if (!j.bank || typeof j.bank !== 'object') j.bank = core.bankClean(null)
  return j.bank
}
// Bunga tabungan: 0,05% per hari (hari penuh) dari saldo tabungan, ditambahkan otomatis (maks batas tabungan).
function bankTabunganAccrue(b, now = Date.now()) {
  if (!b.tabungan || b.tabungan <= 0) { b.tabungan = 0; b.tabunganSejak = 0; return 0 }
  if (!b.tabunganSejak) { b.tabunganSejak = now; return 0 }
  const elapsed = now - b.tabunganSejak
  if (elapsed < BANK_DAY_MS) return 0
  const hari = Math.min(3650, Math.floor(elapsed / BANK_DAY_MS))
  const bunga = Math.floor(b.tabungan * BANK_TABUNGAN_BUNGA * hari)
  b.tabunganSejak += hari * BANK_DAY_MS
  if (bunga <= 0) return 0
  const before = b.tabungan
  b.tabungan = Math.max(before, Math.min(BANK_TABUNGAN_MAX, before + bunga))
  return b.tabungan - before
}
// Pinjaman bank: hari = hari berjalan (min 1, maks 30); bunga = 0,5% x pokok x hari; tagihan = pokok + bunga - dibayar.
// telat = lewat 7 hari; mentok = sudah masuk hari ke-30 (bunga berhenti naik).
function bankLoanState(pj, now = Date.now()) {
  if (!pj.aktif) return { aktif: false, pokok: 0, bunga: 0, tagihan: 0, hari: 0, jatuhTempo: 0, telat: false, mentok: false }
  const elapsed = Math.max(0, now - pj.sejak)
  const raw = Math.ceil(elapsed / BANK_DAY_MS)
  const hari = Math.min(BANK_PINJAMAN_MAX_HARI, Math.max(1, raw))
  const bunga = Math.round(pj.pokok * BANK_PINJAMAN_BUNGA * hari)
  return {
    aktif: true,
    pokok: pj.pokok,
    bunga,
    tagihan: Math.max(0, pj.pokok + bunga - pj.dibayar),
    hari,
    jatuhTempo: pj.sejak + BANK_PINJAMAN_TEMPO_HARI * BANK_DAY_MS,
    telat: elapsed > BANK_PINJAMAN_TEMPO_HARI * BANK_DAY_MS,
    mentok: raw >= BANK_PINJAMAN_MAX_HARI,
  }
}
// Pinjaman bank lunas: tepat waktu = level naik, telat = level turun (min 1). Tidak ada blacklist.
function bankLoanLunas(pj, telat) {
  const lama = pj.level
  pj.level = telat ? Math.max(1, pj.level - 1) : Math.min(BANK_PINJAMAN_LIMITS.length, pj.level + 1)
  pj.aktif = false; pj.pokok = 0; pj.dibayar = 0; pj.sejak = 0; pj.sita = false
  return { lama, baru: pj.level, telat }
}
const bankLevelText = (l) => l.baru > l.lama ? `Tepat waktu! Limit pinjaman bank naik ke ${core.rp(BANK_PINJAMAN_LIMITS[l.baru - 1])}.`
  : l.baru < l.lama ? `Telat bayar, limit pinjaman bank turun ke ${core.rp(BANK_PINJAMAN_LIMITS[l.baru - 1])}.`
  : `Limit pinjaman bank tetap ${core.rp(BANK_PINJAMAN_LIMITS[l.baru - 1])}.`
// Dipanggil di awal perintah bank. Menambah bunga tabungan, lalu auto-debet pinjaman bank SATU kali setelah jatuh tempo.
// Pemain yang sudah meninggal dilewati (tabungan & pinjaman dibekukan). Hasil: null | { sita, baruTelat, lunas, st, ... }.
function bankSettle(key, now = Date.now()) {
  const rec = core.userData[key]; const j = core.judolGet(key)
  if (!rec || !j || j.sudahmati) return null
  const b = bankOf(j)
  let changed = false
  if (b.depoBlokir && b.depoBlokir <= now) { b.depoBlokir = 0; changed = true }
  const bungaTabungan = bankTabunganAccrue(b, now)
  if (bungaTabungan > 0) changed = true
  const pj = b.pinjaman
  let sita = 0; let baruTelat = false; let lunas = null
  if (pj.aktif) {
    let st = bankLoanState(pj, now)
    if (st.tagihan <= 0) { lunas = bankLoanLunas(pj, false); changed = true }
    else if (st.telat && !pj.sita) {
      sita = Math.min(rec.wallet, st.tagihan)
      rec.wallet -= sita; pj.dibayar += sita; pj.sita = true; baruTelat = true; changed = true
      st = bankLoanState(pj, now)
      if (st.tagihan <= 0) lunas = bankLoanLunas(pj, true)
    }
  }
  if (changed) {
    core.userSave(); core.judolSave()
    if (sita || baruTelat || lunas) core.log(`🏦 bank ${key}: auto-debet ${sita}${lunas ? ' (lunas)' : ''}`)
  }
  return { sita, baruTelat, lunas, st: bankLoanState(pj, now), bungaTabungan, tabungan: b.tabungan, deposito: b.deposito, depoBlokir: b.depoBlokir }
}
// Ekor balasan: kabar bunga tabungan dan auto-debet/penagihan pinjaman bank. Kosong kalau tidak ada urusan bank.
function bankTail(pr) {
  if (!pr) return ''
  let t = ''
  if (pr.bungaTabungan > 0) t += `\n\n🏦 Bunga tabungan +${core.rp(pr.bungaTabungan)} masuk (saldo tabungan ${core.rp(pr.tabungan)}).`
  if (pr.lunas && pr.baruTelat) t += `\n\n🏦 *AUTO-DEBET BANK*\nLewat jatuh tempo, ${core.rp(pr.sita)} didebet dari walletmu dan pinjaman bank lunas. ${bankLevelText(pr.lunas)}`
  else if (pr.baruTelat) t += `\n\n🏦 *AUTO-DEBET BANK*\n${pr.sita > 0 ? `Lewat jatuh tempo, ${core.rp(pr.sita)} didebet dari walletmu.` : 'Lewat jatuh tempo, tapi walletmu kosong: belum ada yang bisa didebet.'}`
  if (pr.st.aktif && pr.st.telat) t += `\n\n💳 Tagihan pinjaman bank: ${core.rp(pr.st.tagihan)} (lewat jatuh tempo, bunga berjalan sampai hari ke-${BANK_PINJAMAN_MAX_HARI}).`
  return t
}
function bankLoanStatusText(st, now = Date.now()) {
  return `Pokok: ${core.rp(st.pokok)}\nTagihan sekarang: *${core.rp(st.tagihan)}*\n` +
    (st.mentok ? `⚠️ Bunga sudah mentok (${BANK_PINJAMAN_MAX_HARI} hari). Segera lunasi.`
      : st.telat ? `⏰ Sudah lewat jatuh tempo. Bunga hari ke-${st.hari} dari ${BANK_PINJAMAN_MAX_HARI}.`
      : `⏰ Jatuh tempo: ${bankDur(st.jatuhTempo - now)} lagi`)
}
function bankSimpan(key, amount, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  const pr = bankSettle(key, now)
  const b = bankOf(j)
  if (amount < BANK_TABUNGAN_MIN) return { error: 'min', pr }
  if (amount > rec.wallet) return { error: 'saldo', balance: rec.wallet, tabungan: b.tabungan, pr }
  const ruang = BANK_TABUNGAN_MAX - b.tabungan
  if (ruang <= 0) return { error: 'penuh', tabungan: b.tabungan, pr }
  if (amount > ruang) return { error: 'batas', sisa: ruang, tabungan: b.tabungan, pr }
  if (b.tabungan <= 0) b.tabunganSejak = now
  rec.wallet -= amount
  b.tabungan += amount
  core.userSave(); core.judolSave()
  return { amount, tabungan: b.tabungan, balance: rec.wallet, pr }
}
// req = jumlah atau 'all'.
function bankTarik(key, req, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  const pr = bankSettle(key, now)
  const b = bankOf(j)
  if (b.tabungan <= 0) return { error: 'kosong', pr }
  const amount = req === 'all' ? b.tabungan : req
  if (amount > b.tabungan) return { error: 'lebih', tabungan: b.tabungan, balance: rec.wallet, pr }
  if (amount <= 0) return { error: 'min', pr }
  if (rec.wallet + amount > core.WALLET_MAX) return { error: 'wallet', amount, tabungan: b.tabungan, balance: rec.wallet, pr }
  b.tabungan -= amount
  if (b.tabungan <= 0) { b.tabungan = 0; b.tabunganSejak = 0 }
  rec.wallet += amount
  core.userSave(); core.judolSave()
  return { amount, tabungan: b.tabungan, balance: rec.wallet, pr }
}
function bankDepositoBuka(key, amount, tenor, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  const pr = bankSettle(key, now)
  const b = bankOf(j)
  if (b.depoBlokir > now) return { error: 'blokir', sisa: b.depoBlokir - now, pr }
  if (!BANK_DEPOSITO_TENOR.includes(tenor)) return { error: 'tenor', pr }
  if (b.deposito) return { error: 'ada', deposito: b.deposito, pr }
  if (amount < BANK_DEPOSITO_MIN) return { error: 'min', pr }
  if (amount > BANK_DEPOSITO_MAX) return { error: 'maks', maks: BANK_DEPOSITO_MAX, pr }
  if (amount > rec.wallet) return { error: 'saldo', balance: rec.wallet, pr }
  rec.wallet -= amount
  b.deposito = { jumlah: amount, tenor, mulai: now, jatuhTempo: now + tenor * BANK_DAY_MS }
  const bunga = Math.floor(amount * bankDepositoRate(tenor))
  core.userSave(); core.judolSave()
  return { amount, tenor, bunga, total: amount + bunga, jatuhTempo: b.deposito.jatuhTempo, balance: rec.wallet, pr }
}
// Cair normal (setelah jatuh tempo) atau cair paksa lebih awal: bunga hangus, denda dari pokok, deposito diblokir beberapa hari.
function bankDepositoCair(key, paksa = false, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  const pr = bankSettle(key, now)
  const b = bankOf(j)
  const d = b.deposito
  if (!d) return { error: 'kosong', pr }
  const dini = now < d.jatuhTempo
  if (dini && !paksa) return { error: 'kunci', sisa: d.jatuhTempo - now, deposito: d, denda: Math.floor(d.jumlah * BANK_DEPOSITO_DENDA), pr }
  const bunga = dini ? 0 : Math.floor(d.jumlah * bankDepositoRate(d.tenor))
  const denda = dini ? Math.floor(d.jumlah * BANK_DEPOSITO_DENDA) : 0
  const total = d.jumlah + bunga - denda
  if (rec.wallet + total > core.WALLET_MAX) return { error: 'wallet', total, balance: rec.wallet, pr }
  const before = rec.wallet
  rec.wallet = before + total
  const masuk = rec.wallet - before
  b.deposito = null
  if (dini) b.depoBlokir = now + BANK_DEPOSITO_BLOKIR_HARI * BANK_DAY_MS
  core.userSave(); core.judolSave()
  return { dini, jumlah: d.jumlah, bunga, denda, total: masuk, tenor: d.tenor, blokirSampai: b.depoBlokir || 0, balance: rec.wallet, pr }
}
// Simulasi pinjaman bank tanpa mengubah data. Hanya boleh saat tidak ada pinjaman aktif (harus lunas dulu).
function bankLoanQuote(key, amount, now = Date.now()) {
  const pj = bankOf(core.judolEnsure(key)).pinjaman
  const st = bankLoanState(pj, now)
  if (st.aktif) return { error: 'aktif', st }
  const limit = BANK_PINJAMAN_LIMITS[pj.level - 1]
  if (amount < BANK_PINJAMAN_MIN) return { error: 'min', limit, st }
  if (amount > limit || amount > BANK_PINJAMAN_TOTAL_MAX) return { error: 'limit', limit, st }
  const admin = Math.floor(amount * BANK_PINJAMAN_ADMIN)
  const cair = amount - admin
  const tagihanJatuhTempo = amount + Math.round(amount * BANK_PINJAMAN_BUNGA * BANK_PINJAMAN_TEMPO_HARI)
  return { limit, admin, cair, tagihanJatuhTempo, tempoHari: BANK_PINJAMAN_TEMPO_HARI, st }
}
function bankLoanAmbil(key, amount, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  const pr = bankSettle(key, now)
  const q = bankLoanQuote(key, amount, now)
  if (q.error) return { error: q.error, q, pr }
  if (rec.wallet + q.cair > core.WALLET_MAX) return { error: 'wallet', q, pr, balance: rec.wallet }
  const pj = bankOf(j).pinjaman
  rec.wallet += q.cair
  pj.aktif = true; pj.pokok = amount; pj.dibayar = 0; pj.sejak = now; pj.sita = false
  core.userSave(); core.judolSave()
  return { ...q, pr, balance: rec.wallet }
}
// req = jumlah atau 'all'. Jumlah melebihi tagihan dibayar sebesar tagihan saja.
function bankLoanBayar(key, req, now = Date.now()) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  const pr = bankSettle(key, now)
  const pj = bankOf(j).pinjaman
  const st = bankLoanState(pj, now)
  if (!st.aktif) return { error: 'kosong', pr }
  const pay = Math.min(req === 'all' ? rec.wallet : req, st.tagihan)
  if (pay <= 0) return { error: 'saldo0', st, pr }
  if (pay > rec.wallet) return { error: 'saldo', balance: rec.wallet, st, pr }
  rec.wallet -= pay; pj.dibayar += pay
  const sisa = bankLoanState(pj, now)
  const lunas = sisa.tagihan <= 0 ? bankLoanLunas(pj, st.telat) : null
  if (pr) pr.st = bankLoanState(pj, now) // ekor balasan memakai keadaan sesudah pembayaran
  core.userSave(); core.judolSave()
  return { pay, sisa: lunas ? 0 : sisa.tagihan, st: lunas ? st : sisa, lunas, balance: rec.wallet, pr }
}
// Blok tambahan di bawah .wallet: hanya muncul kalau pemain punya tabungan/deposito/utang bank.
function bankWalletBlock(key, pr, now = Date.now()) {
  const j = core.judolGet(key)
  if (!j || j.sudahmati) return ''
  const b = bankOf(j)
  const st = bankLoanState(b.pinjaman, now)
  const d = b.deposito
  const lines = []
  if (b.tabungan > 0) lines.push(`🏦 Tabungan: ${core.rp(b.tabungan)}`)
  if (d) lines.push(`📜 Deposito: ${core.rp(d.jumlah)} (${d.tenor} hari, ${now >= d.jatuhTempo ? 'siap dicairkan' : `terkunci ${bankDur(d.jatuhTempo - now)}`})`)
  if (b.depoBlokir > now) lines.push(`⛔ Deposito diblokir: ${bankDur(b.depoBlokir - now)} lagi`)
  if (st.aktif) lines.push(`💳 Pinjaman bank: tagihan ${core.rp(st.tagihan)}`)
  if (!lines.length) return bankTail(pr)
  return `\n${core.THIN}\n🏦 *BANK*\n${lines.join('\n')}` + bankTail(pr)
}
function bankInfoText(key, now = Date.now()) {
  const b = bankOf(core.judolEnsure(key))
  const pj = b.pinjaman
  const st = bankLoanState(pj, now)
  const d = b.deposito
  let t = `🏦 *BANK VIRGO*\n${core.THIN}\n` +
    `💰 Tabungan: *${core.rp(b.tabungan)}* / ${core.rp(BANK_TABUNGAN_MAX)}\n` +
    `   Bunga ${bankPersen(BANK_TABUNGAN_BUNGA)}/hari, bisa ditarik kapan saja.\n` +
    `🛡️ Tabungan & deposito aman dari *.copet* (yang bisa dicopet hanya wallet).\n`
  if (d) {
    const bunga = Math.floor(d.jumlah * bankDepositoRate(d.tenor))
    t += `📜 Deposito: ${core.rp(d.jumlah)} (${d.tenor} hari, bunga ${core.rp(bunga)})\n` +
      (now >= d.jatuhTempo ? '   ✅ Sudah jatuh tempo, cairkan dengan *.bank cair*.\n' : `   🔒 Terkunci, cair dalam ${bankDur(d.jatuhTempo - now)}. Bisa cair lebih awal dengan *.bank cair paksa* (denda ${bankPersen(BANK_DEPOSITO_DENDA)}).\n`)
  } else {
    t += `📜 Deposito: tidak ada (tenor ${BANK_DEPOSITO_TENOR.join('/')} hari, min ${core.rp(BANK_DEPOSITO_MIN)}, maks ${core.rp(BANK_DEPOSITO_MAX)}, bunga ${bankPersen(BANK_DEPOSITO_BUNGA[7])} / ${bankPersen(BANK_DEPOSITO_BUNGA[30])}).\n`
  }
  if (b.depoBlokir > now) t += `⛔ Deposito diblokir: ${bankDur(b.depoBlokir - now)} lagi (efek cair lebih awal).\n`
  t += `💳 Pinjaman bank: limit *${core.rp(BANK_PINJAMAN_LIMITS[pj.level - 1])}* (level ${pj.level}/${BANK_PINJAMAN_LIMITS.length})\n`
  if (st.aktif) t += bankLoanStatusText(st, now) + '\n'
  t += `${core.THIN}\n` +
    `• *.bank simpan <jumlah|all>* — setor ke tabungan (min ${core.rp(BANK_TABUNGAN_MIN)}, maks ${core.rp(BANK_TABUNGAN_MAX)})\n` +
    `• *.bank tarik <jumlah|all>* — tarik tabungan\n` +
    `• *.bank deposito <jumlah> [7|30]* — buka deposito terkunci (min ${core.rp(BANK_DEPOSITO_MIN)}, maks ${core.rp(BANK_DEPOSITO_MAX)})\n` +
    `• *.bank cair* — cairkan deposito yang sudah jatuh tempo\n` +
    `• *.bank cair paksa* — cairkan lebih awal: bunga hangus, denda ${bankPersen(BANK_DEPOSITO_DENDA)} dari pokok, deposito diblokir ${BANK_DEPOSITO_BLOKIR_HARI} hari\n` +
    `• *.bank pinjam <jumlah|all>* — pinjaman bank (min ${core.rp(BANK_PINJAMAN_MIN)}, admin ${bankPersen(BANK_PINJAMAN_ADMIN)}, bunga ${bankPersen(BANK_PINJAMAN_BUNGA)}/hari, tempo ${BANK_PINJAMAN_TEMPO_HARI} hari)\n` +
    `• *.bank bayar <jumlah|all>* — bayar pinjaman bank`
  return t
}

return { BANK_DAY_MS, BANK_TABUNGAN_MAX, BANK_TABUNGAN_BUNGA, BANK_TABUNGAN_MIN, BANK_DEPOSITO_TENOR, BANK_DEPOSITO_BUNGA, BANK_DEPOSITO_MIN, BANK_DEPOSITO_MAX, BANK_DEPOSITO_DENDA, BANK_DEPOSITO_BLOKIR_HARI, BANK_PINJAMAN_ADMIN, BANK_PINJAMAN_BUNGA, BANK_PINJAMAN_TEMPO_HARI, BANK_PINJAMAN_MAX_HARI, BANK_PINJAMAN_LIMITS, BANK_PINJAMAN_MIN, BANK_PINJAMAN_TOTAL_MAX, bankClean, bankOf, bankTabunganAccrue, bankLoanState, bankLoanLunas, bankSettle, bankTail, bankLoanStatusText, bankLevelText, bankSimpan, bankTarik, bankDepositoBuka, bankDepositoCair, bankLoanQuote, bankLoanAmbil, bankLoanBayar, bankWalletBlock, bankInfoText, bankDur, bankPersen }
}
