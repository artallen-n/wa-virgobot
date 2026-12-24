// modul/hiburan/taruhanfc.js — mode PvP .fc: lempar koin lawan pemain lain. Bukan modul perintah (dipakai index.js).
// Biasa:   *.fc*                  -> bukan urusan berkas ini (handle() mengembalikan false); lempar koin sendiri, tanpa .daftar.
// Gratis:  *.fc @user*            -> lawan *.fc terima* -> koin dilempar. Semua bisa main (tanpa .daftar), tanpa hadiah.
// Taruhan: *.fc @user <taruhan>*  -> saldo penantang dikunci -> lawan *.fc terima* -> saldo lawan dikunci,
//          koin dilempar, pemenang membawa pot (api.wager).
// Penantang selalu Kepala, lawan selalu Ekor. Lawan wajib menyetujui di kedua mode.
const WAIT_MS = 60 * 1000
const MIN_BET = 1000
const GAME = 'fc'
const VERBS = ['terima', 'tolak', 'batal']

module.exports = (api, anim = null) => {
  const playAnim = (c, text) => (anim ? anim.play(c, text) : c.reply(text)) // animasi koin (koinanim.js); hasil & saldo sudah final
  const sessions = new Set()
  const byUser = new Map() // ID pemain apa pun (kunci, nomor, LID; penantang maupun lawan) -> sesi

  // Pemain belum terdaftar tidak punya kunci tetap, jadi sesi dicocokkan lewat semua ID yang dikenali playerSelf.
  const idsOf = (me, c) => [...new Set([me.key, ...(me.who?.ids || []), api.num(c.from)].filter(Boolean))]
  const sessionOf = (ids) => ids.map((id) => byUser.get(id)).find(Boolean) || null

  function usage() {
    return `🪙 *LEMPAR KOIN*\n${api.THIN}\n*.fc* — lempar koin biasa (tidak perlu .daftar)\n*.fc @user* — tantang pemain, gratis: tanpa taruhan, tanpa hadiah, tidak perlu .daftar\n*.fc @user <taruhan>* — tantang pemain bertaruh, min ${api.rp(MIN_BET)}, kedua pemain wajib .daftar. Contoh: .fc @user 5000\n*.fc @user all* (atau *.fc all* sebagai reply / *.fc <nomor> all*) — all-in: taruhan = seluruh wallet penantang, lawan wajib punya saldo ≥ itu\nLawan menjawab *.fc terima* / *.fc tolak* (${WAIT_MS / 1000} detik), penantang bisa *.fc batal*.\nPenantang = Kepala, lawan = Ekor.`
  }

  // null = bukan urusan taruhan (lempar koin biasa).
  function parse(c) {
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    const ctx = c.m?.extendedTextMessage?.contextInfo
    if (toks.length === 1 && VERBS.includes(toks[0].toLowerCase())) return { verb: toks[0].toLowerCase() }
    const isAll = (t) => String(t || '').toLowerCase() === 'all'
    // Ada tag: tanpa nominal = gratis; satu nominal (urutan bebas) = taruhan; "all" = all-in seluruh wallet penantang.
    if (ctx?.mentionedJid?.length) {
      const rest = toks.filter((t) => !t.startsWith('@'))
      if (rest.length === 1 && isAll(rest[0])) return { firstTok: '', bet: 0, allIn: true }
      const bet = rest.length === 1 ? api.parseAmount(rest[0]) : 0
      if (bet) return { firstTok: '', bet }
      // Ada angka/"all" yang tidak sah: niatnya bertaruh, jangan diam-diam dijadikan main gratis.
      if (rest.some((t) => /\d/.test(t) || isAll(t))) return { firstTok: '', bet: 0 }
      return { firstTok: '', bet: 0, free: true }
    }
    // Tanpa tag: "<taruhan>" (lawan dari reply) atau "<nomor> <taruhan>".
    if (toks.length === 1 && isAll(toks[0])) return ctx?.participant ? { firstTok: '', bet: 0, allIn: true } : { firstTok: '', bet: 0 }
    if (toks.length === 1 && api.parseAmount(toks[0])) return { firstTok: '', bet: api.parseAmount(toks[0]) }
    if (toks.length === 2 && /^\+?\d{8,}$/.test(toks[0]) && isAll(toks[1])) return { firstTok: toks[0], bet: 0, allIn: true }
    if (toks.length === 2 && /^\+?\d{8,}$/.test(toks[0]) && api.parseAmount(toks[1])) return { firstTok: toks[0], bet: api.parseAmount(toks[1]) }
    return null
  }

  function drop(s) {
    clearTimeout(s.timer)
    sessions.delete(s)
    for (const id of [...s.idsA, ...s.idsB]) if (byUser.get(id) === s) byUser.delete(id)
    if (s.bet) { api.wager.leave(s.a, GAME); api.wager.leave(s.b, GAME) }
  }
  function cancel(s) {
    if (s.holdA) { api.wager.refund(s.holdA); s.holdA = null }
    drop(s)
  }

  function store(s) {
    sessions.add(s)
    for (const id of [...s.idsA, ...s.idsB]) byUser.set(id, s)
  }
  const label = (s) => `${s.idsA[0]} vs ${s.idsB[0]}`
  const refundTail = (s) => (s.bet ? ' Taruhan dikembalikan.' : '')

  function announce(s, text) {
    const sock = api.getSock()
    if (!sock) return
    sock.sendMessage(s.jid, { text }).catch((e) => api.log(`⚠️ fc kirim grup gagal: ${String(e.message).split('\n')[0]}`))
  }

  // Sebelum diterima, taruhan selalu dikembalikan (waktu habis tidak pernah dihitung kalah).
  function arm(s, ms) {
    clearTimeout(s.timer)
    s.timer = setTimeout(() => {
      if (!sessions.has(s)) return
      cancel(s)
      api.log(`🪙 fc ${label(s)} hangus (tidak diterima)`)
      announce(s, '⌛ Tantangan lempar koin hangus.' + refundTail(s))
    }, ms)
    if (s.timer.unref) s.timer.unref()
  }

  function abortList(list, why, text) {
    for (const s of list) {
      cancel(s)
      api.log(`🪙 fc ${label(s)} dibatalkan (${why})`)
      announce(s, text + refundTail(s))
    }
    return list.length
  }
  const abortPrivate = () => abortList([...sessions], 'mode privat', '❎ Mode privat diaktifkan. Lempar koin dibatalkan.')
  const abortGroup = (jid) => abortList([...sessions].filter((s) => s.jid === jid), 'grup nonaktif', '❎ Bot dinonaktifkan di grup ini. Lempar koin dibatalkan.')
  // .deluser: batalkan sesi yang melibatkan pemain yang dihapus + kembalikan taruhan.
  function abortUser(key, ids = []) {
    const labels = new Set([key, ...(Array.isArray(ids) ? ids : [])].filter(Boolean).map(String))
    const list = [...sessions].filter((s) => [...s.idsA, ...s.idsB].some((id) => labels.has(String(id))))
    return abortList(list, 'pemain dihapus', '❎ Pemain dihapus. Lempar koin dibatalkan.')
  }
  const abortAll = () => { let n = 0; for (const s of [...sessions]) { cancel(s); n++ } return n }
  const flush = () => { for (const s of [...sessions]) cancel(s) }

  async function challenge(c, req) {
    if (!c.isGroup) return c.reply('❌ Tantangan lempar koin hanya bisa di grup. *.fc* saja untuk lempar koin biasa.')
    const allIn = !!req.allIn
    if (!req.free && !req.bet && !allIn) return c.reply(usage())
    if (req.bet && req.bet < MIN_BET) return c.reply(`❌ Taruhan minimal ${api.rp(MIN_BET)}.`)
    const me = await api.playerSelf(c)
    if ((req.bet || allIn) && !me.key) return c.reply(api.NEED_DAFTAR + '\nUntuk main gratis: *.fc @user*.')
    let bet = req.bet || 0
    if (allIn) {
      // All-in: taruhan = seluruh wallet penantang setelah auto-debet pinjol.
      const prAll = api.pinjolSettle(me.key)
      if (api.pinjolAktif(me.key)) return c.reply('❌ Kamu masih punya utang pinjol aktif. Lunasi dulu dengan *.bayarpinjol* sebelum bertaruh.' + api.pinjolTail(prAll))
      if (api.judolGet(me.key)?.sudahmati) return c.reply(api.DEAD_TEXT.taruhan)
      const blk = api.kerja?.pesanUntuk?.(me.key)
      if (blk) return c.reply(blk)
      bet = Math.floor(Number(api.userData[me.key]?.wallet) || 0)
      if (bet <= 0) return c.reply('❌ Walletmu kosong, tidak ada yang bisa dipertaruhkan.')
      if (bet < MIN_BET) return c.reply(`❌ Walletmu ${api.rp(bet)}, kurang dari taruhan minimal ${api.rp(MIN_BET)}.`)
    }
    const t = await api.findPlayerTarget(c, req.firstTok)
    if (t.error) return c.reply(t.error)
    if (t.none) return c.reply(usage())
    const idsA = idsOf(me, c)
    const idsB = [...new Set([t.key, api.num(t.jid), api.num(t.mention || '')].filter(Boolean))]
    if (!idsB.length) return c.reply('❌ Lawan tidak dikenali.')
    if (idsB.some((id) => idsA.includes(id))) return c.reply('❌ Tidak bisa melawan diri sendiri.')
    if (bet && !t.key) return c.reply('❌ Lawan belum terdaftar. Taruhan hanya untuk pemain terdaftar (*.daftar*).\nUntuk main gratis: *.fc @user*.')
    const sedangMain = () => {
      if (sessionOf(idsA)) return '❌ Kamu masih punya tantangan lempar koin. *.fc terima*, *.fc tolak*, atau *.fc batal*.'
      if (sessionOf(idsB)) return '❌ Lawanmu masih punya tantangan lempar koin yang belum selesai.'
      return ''
    }
    if (sedangMain()) return c.reply(sedangMain())

    const opp = t.key ? api.userData[t.key] : null
    const nameA = me.rec?.nama || c.msg?.pushName || 'Pemain'
    const lawan = t.mention ? `@${api.num(t.mention)}` : opp?.nama ? `*${opp.nama}*` : `@${api.num(t.jid)}`
    const s = { a: me.key, b: t.key, idsA, idsB, bet, holdA: null, jid: c.jid, nameA, nameB: opp?.nama || lawan, timer: null }
    const kirim = () => {
      store(s)
      arm(s, WAIT_MS)
      api.log(`🪙 fc tantang ${label(s)} ${s.bet || 'gratis'}`)
      const info = s.bet ? `Taruhan ${api.rp(s.bet)} tiap orang.` : 'Gratis: tanpa taruhan, tanpa hadiah, tidak perlu .daftar.'
      return c.send({ text: `🪙 *TANTANGAN LEMPAR KOIN*\n${api.THIN}\n*${nameA}* (Kepala) menantang ${lawan} (Ekor).\n${info}\nLawan ketik *.fc terima* atau *.fc tolak* (${WAIT_MS / 1000} detik).`, mentions: t.mention ? [t.mention] : [] }, { quoted: c.msg })
    }
    if (!bet) return kirim()

    const prMe = api.pinjolSettle(me.key)
    if (api.pinjolAktif(me.key)) return c.reply('❌ Kamu masih punya utang pinjol aktif. Lunasi dulu dengan *.bayarpinjol* sebelum bertaruh.' + api.pinjolTail(prMe))
    const prOpp = api.pinjolSettle(t.key)
    if (api.pinjolAktif(t.key)) return c.reply('❌ Lawanmu masih punya utang pinjol aktif. Tantangan tidak bisa dimulai.' + api.pinjolTail(prOpp))
    const blkMe = api.kerja?.pesanUntuk?.(me.key)
    if (blkMe) return c.reply(blkMe)
    if (api.kerja?.pesanUntuk?.(t.key)) return c.reply('❌ Lawanmu sedang bekerja sehingga tidak bisa diajak bertaruh.')
    if (api.judolGet(me.key)?.sudahmati) return c.reply(api.DEAD_TEXT.taruhan)
    if (api.judolGet(t.key)?.sudahmati) return c.reply('💀 Lawanmu sudah meninggal. Arwah tidak bisa diajak bertaruh.')
    if (me.rec.wallet < bet) return c.reply(`❌ Saldo tidak cukup. Saldo kamu ${api.rp(me.rec.wallet)}.`)
    if (!(api.userData[t.key]?.wallet >= bet)) return c.reply(allIn ? `❌ Saldo lawan tidak cukup untuk menyamai ${api.rp(bet)} (seluruh wallet penantang).` : '❌ Saldo lawan tidak cukup untuk taruhan itu.')
    if (!(await api.warnJudi(c, me.key, (ok) => {
      if (!ok) return c.reply('❎ Tantangan lempar koin dibatalkan.')
      return challenge(c, req) // ulang semua pengecekan setelah peringatan disetujui
    }))) return

    if (allIn) {
      const bal = Math.floor(Number(api.userData[me.key]?.wallet) || 0)
      if (bal !== bet) return c.reply('⚠️ Walletmu berubah saat peringatan tadi. Ulangi perintahnya supaya all-in memakai saldo terbaru.')
      if (api.userData[t.key]?.wallet < bet) return c.reply(`❌ Saldo lawan tidak cukup untuk menyamai ${api.rp(bet)} (seluruh wallet penantang).`)
      if (me.rec.wallet < bet) return c.reply(`❌ Saldo tidak cukup. Saldo kamu ${api.rp(me.rec.wallet)}.`)
    }

    // Dari sini sampai sesi tersimpan tidak boleh ada await (cek saldo, kunci, simpan harus sekaligus).
    if (sedangMain()) return c.reply(sedangMain())
    const ea = api.wager.enter(me.key, GAME)
    if (!ea.ok) return c.reply(ea.error === 'dead' ? api.DEAD_TEXT.taruhan : `❌ Kamu masih ada taruhan *${ea.game}* yang belum selesai.`)
    const eb = api.wager.enter(t.key, GAME)
    if (!eb.ok) {
      api.wager.leave(me.key, GAME)
      return c.reply(eb.error === 'dead' ? '💀 Lawanmu sudah meninggal. Arwah tidak bisa diajak bertaruh.' : `❌ Lawanmu masih ada taruhan *${eb.game}*.`)
    }
    const lock = api.wager.lock(me.key, bet, GAME)
    if (!lock.ok) {
      api.wager.leave(me.key, GAME); api.wager.leave(t.key, GAME)
      return c.reply(lock.error === 'saldo' ? `❌ Saldo tidak cukup. Saldo kamu ${api.rp(lock.balance)}.` : '❌ Taruhan tidak bisa dikunci.')
    }
    s.holdA = lock.id
    return kirim()
  }

  const lempar = () => (Math.random() < 0.5 ? 'Kepala' : 'Ekor')
  const hasilTeks = (s, hasil, ekor) => `🪙 *${hasil}!*\n${api.THIN}\n${s.nameA}: Kepala\n${s.nameB}: Ekor\n🏆 *${hasil === 'Kepala' ? s.nameA : s.nameB}* menang.\n${ekor}`

  async function accept(c) {
    const me = await api.playerSelf(c)
    const ids = idsOf(me, c)
    const s = sessionOf(ids)
    if (!s || s.jid !== c.jid) return c.reply('ℹ️ Tidak ada tantangan lempar koin untukmu di grup ini.')
    if (!ids.some((id) => s.idsB.includes(id))) return c.reply('❌ Hanya yang ditantang yang bisa menerima.')
    // Gratis: tanpa await sejak sesi diambil, jadi *.fc terima* ganda tidak melempar koin dua kali.
    if (!s.bet) {
      s.nameB = me.rec?.nama || c.msg?.pushName || s.nameB
      const hasil = lempar()
      drop(s)
      api.log(`🪙 fc ${label(s)} gratis: ${hasil}`)
      return playAnim(c, hasilTeks(s, hasil, '🎮 Tanpa taruhan, tanpa hadiah.'))
    }
    const gagal = (text) => { cancel(s); return c.reply(text) }
    if (api.kerja?.pesanUntuk?.(s.b)) return gagal('❌ Kamu sedang bekerja. Tantangan dibatalkan, taruhan dikembalikan.')
    if (api.kerja?.pesanUntuk?.(s.a)) return gagal('❌ Penantang sedang bekerja. Tantangan dibatalkan, taruhan dikembalikan.')
    const prMe = api.pinjolSettle(s.b)
    const prA = api.pinjolSettle(s.a)
    if (api.pinjolAktif(s.b) || api.pinjolAktif(s.a)) return gagal('❌ Ada pemain dengan utang pinjol aktif. Tantangan dibatalkan, taruhan dikembalikan.' + api.pinjolTail(prMe) + api.pinjolTail(prA))
    if (api.judolGet(s.b)?.sudahmati) return gagal(api.DEAD_TEXT.taruhan)
    if (api.judolGet(s.a)?.sudahmati) return gagal('💀 Penantang sudah meninggal. Tantangan dibatalkan, taruhan dikembalikan.')
    if (!(api.userData[s.b]?.wallet >= s.bet)) return gagal('❌ Saldomu tidak cukup. Tantangan dibatalkan, taruhan penantang dikembalikan.')
    if (!(await api.warnJudi(c, s.b, (ok) => {
      if (!sessions.has(s)) return c.reply('ℹ️ Tantangan lempar koin sudah berakhir.')
      if (!ok) return gagal('❎ Lempar koin dibatalkan. Taruhan dikembalikan.')
      return accept(c)
    }))) {
      // Beri waktu menjawab peringatan bansos, tetapi HANYA SEKALI: kalau tiap *.fc terima* memperpanjang lagi,
      // lawan bisa mengetik berulang dan mengunci taruhan penantang tanpa batas waktu.
      if (sessions.has(s) && !s.diperpanjang) { s.diperpanjang = true; arm(s, WAIT_MS + 5000) }
      return
    }
    // Sesi bisa sudah selesai/batal selama await di atas.
    if (!sessions.has(s)) return
    const lock = api.wager.lock(s.b, s.bet, GAME)
    if (!lock.ok) return gagal(lock.error === 'saldo' ? `❌ Saldo tidak cukup. Saldo kamu ${api.rp(lock.balance)}.` : '❌ Taruhan tidak bisa dikunci. Tantangan dibatalkan.')

    // Hasil ditentukan dan saldo diubah lebih dulu, baru diumumkan.
    const hasil = lempar()
    const winHold = hasil === 'Kepala' ? s.holdA : lock.id
    const loseHold = hasil === 'Kepala' ? lock.id : s.holdA
    api.wager.pay(winHold, s.bet * 2)
    api.wager.pay(loseHold, 0)
    s.holdA = null
    drop(s)
    api.log(`🪙 fc ${label(s)} ${s.bet}: ${hasil}`)
    return playAnim(c, hasilTeks(s, hasil, `💰 Pot ${api.rp(s.bet * 2)} masuk ke wallet pemenang.`))
  }

  async function refuse(c) {
    const me = await api.playerSelf(c)
    const s = sessionOf(idsOf(me, c))
    if (!s || s.jid !== c.jid) return c.reply('ℹ️ Tidak ada tantangan lempar koin untukmu di grup ini.')
    cancel(s)
    api.log(`🪙 fc ${label(s)} dibatalkan`)
    return c.reply('❎ Lempar koin dibatalkan.' + refundTail(s))
  }

  // true/promise = pesan sudah ditangani; false = lanjut lempar koin biasa.
  function handle(c) {
    const req = parse(c)
    if (!req) return false
    if (req.verb === 'terima') return accept(c).then(() => true)
    if (req.verb) return refuse(c).then(() => true)
    return challenge(c, req).then(() => true)
  }

  return { handle, abortPrivate, abortGroup, abortUser, abortAll, flush }
}
