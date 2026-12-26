// modul/suit/index.js — suit PvP batu/gunting/kertas.
// Gratis: semua orang bisa main, termasuk yang belum .daftar. Tidak ada taruhan dan tidak ada hadiah.
// Taruhan: kedua pemain wajib terdaftar dan memakai api.wager (min Rp1.000).
// Pilihan batu/gunting/kertas dikirim lewat chat pribadi agar tidak terlihat lawan di grup.
const WAIT_MS = 60 * 1000
const PICK_MS = 45 * 1000
const MIN_BET = 1000
const GAME = 'suit'
const PICKS = { 1: 'batu', 2: 'gunting', 3: 'kertas' }
const isAll = (s) => String(s || '').toLowerCase() === 'all' // .suit @user all = taruhan seluruh wallet penantang

function beats(a, b) {
  if (a === b) return 0
  if ((a === 'batu' && b === 'gunting') || (a === 'gunting' && b === 'kertas') || (a === 'kertas' && b === 'batu')) return 1
  return -1
}

module.exports = (api) => {
  const sessions = new Map()
  const byUser = new Map()
  let seq = 1

  const pkeyOf = (me, c) => me.key || c.from
  const targetKey = (t) => t.key || api.num(t.jid) || api.num(t.mention) || ''
  const nameOf = (me, c) => String(me.rec?.nama || c.msg?.pushName || 'Pemain').trim().slice(0, 40) || 'Pemain'
  const targetName = (t, opp) => opp?.nama || (t.mention ? `@${api.num(t.mention)}` : `@${api.num(t.jid)}`)
  const whoText = (t, opp) => (t.mention ? `@${api.num(t.mention)}` : opp?.nama ? `*${opp.nama}*` : `@${api.num(t.jid)}`)
  // Pemain belum terdaftar tidak punya kunci tetap; cocokkan lewat semua ID yang dikenali playerSelf.
  const idsOf = (me, c) => (me.who?.ids?.length ? me.who.ids : [String(c.from || '')].filter(Boolean))
  const matchSession = (me, c) => {
    if (me.key) { const s = byUser.get(me.key); if (s) return s }
    for (const id of idsOf(me, c)) { const s = byUser.get(id); if (s) return s }
    return null
  }
  const sideOf = (s, me, c) => {
    if (me.key && me.key === s.a) return 'a'
    if (me.key && me.key === s.b) return 'b'
    const ids = idsOf(me, c)
    if (ids.includes(s.a)) return 'a'
    if (ids.includes(s.b)) return 'b'
    return null
  }
  const targetBusy = (t) => [t.key, api.num(t.jid), api.num(t.mention)].filter(Boolean).some((id) => byUser.has(id))

  function drop(s) {
    clearTimeout(s.timer)
    sessions.delete(s.id)
    if (byUser.get(s.a) === s) byUser.delete(s.a)
    if (byUser.get(s.b) === s) byUser.delete(s.b)
    api.wager.leave(s.a, GAME); api.wager.leave(s.b, GAME)
  }
  function refundAll(s) {
    if (s.holdA) { api.wager.refund(s.holdA); s.holdA = null }
    if (s.holdB) { api.wager.refund(s.holdB); s.holdB = null }
  }
  function cancel(s) { refundAll(s); drop(s) }

  // Mode privat mengabaikan semua pesan non-owner, termasuk pilihan lewat chat pribadi, jadi permainan
  // yang sedang berjalan tidak bisa diselesaikan. Batalkan + kembalikan taruhan (dipanggil virgobot.js).
  function abortPrivate() {
    let n = 0
    for (const s of [...sessions.values()]) {
      cancel(s)
      n++
      api.log(`✊ suit ${s.id} dibatalkan (mode privat)`)
      groupSend(s, '❎ Mode privat diaktifkan. Suit dibatalkan' + (s.bet ? ' dan taruhan dikembalikan.' : '.'))
    }
    return n
  }

  // Grup di-.nonaktif: batalkan + kembalikan taruhan.
  function batalGrup(s) {
    cancel(s)
    api.log(`✊ suit ${s.id} dibatalkan (grup nonaktif)`)
    groupSend(s, '❎ Bot dinonaktifkan di grup ini. Suit dibatalkan' + (s.bet ? ' dan taruhan dikembalikan.' : '.'))
  }
  function abortGroup(jid) {
    const list = [...sessions.values()].filter((s) => s.jid === jid)
    list.forEach(batalGrup)
    return list.length
  }

  // .deluser: batalkan sesi yang melibatkan pemain yang dihapus + kembalikan taruhan kedua pihak.
  function abortUser(key, ids = []) {
    const labels = new Set([key, ...(Array.isArray(ids) ? ids : [])].filter(Boolean).map(String))
    const list = [...sessions.values()].filter((s) => labels.has(String(s.a)) || labels.has(String(s.b)))
    for (const s of list) {
      cancel(s)
      api.log(`✊ suit ${s.id} dibatalkan (pemain dihapus)`)
      groupSend(s, '❎ Pemain dihapus. Suit dibatalkan' + (s.bet ? ' dan taruhan dikembalikan.' : '.'))
    }
    return list.length
  }
  // .resetall: hentikan semua sesi tanpa mengirim pesan grup.
  function abortAll() {
    let n = 0
    for (const s of [...sessions.values()]) { cancel(s); n++ }
    return n
  }

  function arm(s, ms, fn) {
    clearTimeout(s.timer)
    s.timer = setTimeout(fn, ms)
    if (s.timer.unref) s.timer.unref()
  }
  // Dipakai saat lawan harus menjawab peringatan bansos dulu. Timer menunggu diperpanjang
  // supaya sesi tidak menggantung kalau peringatan tidak pernah dijawab.
  function armWarnTimeout(s) {
    arm(s, WAIT_MS + 5000, () => {
      if (sessions.get(s.id) !== s || s.phase !== 'wait') return
      cancel(s)
      api.log(`✊ suit ${s.id} hangus (peringatan tidak dijawab)`)
      groupSend(s, '⌛ Tantangan suit hangus karena peringatan tidak dijawab. Taruhan dikembalikan.')
    })
  }

  // Mode gratis murni: tanpa taruhan dan tanpa hadiah. Mode taruhan memakai pot.
  function winTail(s) {
    if (s.bet) return `\n💰 Pot ${api.rp(s.bet * 2)} masuk ke pemenang.`
    return '\n🎮 Mode gratis: tanpa taruhan, tanpa hadiah.'
  }
  function drawTail(s) {
    return s.bet ? '\nTaruhan kembali ke masing-masing.' : '\nTidak ada hadiah.'
  }

  function settle(s) {
    clearTimeout(s.timer)
    const r = beats(s.picks.a, s.picks.b)
    if (s.bet) {
      if (r === 0) { api.wager.refund(s.holdA); api.wager.refund(s.holdB) }
      else if (r > 0) { api.wager.pay(s.holdA, s.bet * 2); api.wager.pay(s.holdB, 0) }
      else { api.wager.pay(s.holdB, s.bet * 2); api.wager.pay(s.holdA, 0) }
      s.holdA = null; s.holdB = null
    }
    drop(s)
    return r
  }
  // Kalah di tengah permainan (menyerah atau pilihan habis): lawan langsung membawa pot.
  function award(s, winnerKey) {
    clearTimeout(s.timer)
    if (s.bet) {
      const winHold = winnerKey === s.a ? s.holdA : s.holdB
      const loseHold = winnerKey === s.a ? s.holdB : s.holdA
      if (winHold) api.wager.pay(winHold, s.bet * 2)
      if (loseHold) api.wager.pay(loseHold, 0)
      s.holdA = null; s.holdB = null
    }
    drop(s)
    return winnerKey
  }

  // Kandidat JID untuk chat pribadi. Utamakan JID dari pesan (tipe LID/nomor sudah benar),
  // lalu nomor terdaftar sebagai cadangan.
  function dmCandidates(c, rec) {
    const out = []
    const add = (j) => {
      if (!j) return
      const v = String(j)
      if (!v.includes('@') || v.endsWith('@g.us') || v.endsWith('@broadcast') || v.endsWith('@newsletter')) return
      if (!out.includes(v)) out.push(v)
    }
    add(c.msg?.key?.participant)
    add(c.msg?.key?.participantAlt)
    add(c.msg?.key?.remoteJid)
    add(c.msg?.key?.remoteJidAlt)
    if (rec?.nomor) add(`${rec.nomor}@s.whatsapp.net`)
    return out
  }
  // Kandidat DM lawan dari data saat tantangan, dipakai kalau pesan terima tidak membawa JID lawan.
  function targetDmCandidates(t, opp) {
    const out = []
    const add = (j) => {
      if (!j) return
      const v = String(j)
      if (!v.includes('@') || v.endsWith('@g.us') || v.endsWith('@broadcast') || v.endsWith('@newsletter')) return
      if (!out.includes(v)) out.push(v)
    }
    add(t.mention); add(t.jid)
    if (opp?.nomor) add(`${opp.nomor}@s.whatsapp.net`)
    return out
  }

  async function sendDM(sock, jids, text) {
    for (const jid of jids || []) {
      try { await sock.sendMessage(jid, { text }); return true } catch (e) { /* coba kandidat berikutnya */ }
    }
    return false
  }

  function pickPrompt(s, otherName) {
    return `✊ *PILIHAN SUIT — RAHASIA*\n${api.THIN}\nLawan: *${otherName}*\n${s.bet ? `Taruhan: *${api.rp(s.bet)}*${s.allIn ? ' (ALL-IN penantang)' : ''}` : 'Gratis, tanpa taruhan.'}\n\nPilih dengan membalas pesan ini:\n1 — Batu ✊\n2 — Gunting ✌️\n3 — Kertas ✋\n\nAtau balas dengan kata *batu* / *gunting* / *kertas*, atau ketik *.suit batu* dan sejenisnya di chat pribadi ini.\n⏳ ${PICK_MS / 1000} detik. Pilihanmu tidak ditampilkan di grup.`
  }

  function groupSend(s, text) {
    const sock = api.getSock()
    if (!sock || !s.jid) return Promise.resolve()
    return sock.sendMessage(s.jid, { text }).catch((e) => api.log(`⚠️ suit kirim grup gagal: ${String(e.message).split('\n')[0]}`))
  }

  function onPickTimeout(s) {
    if (sessions.get(s.id) !== s || s.phase !== 'pick') return
    if (api.groupOff?.(s.jid)) return batalGrup(s)
    // Jaring pengaman: mode privat bisa menyala tanpa lewat .privatebot (mis. config.json diedit langsung).
    // Yang tidak memilih bukan berarti kalah — dia memang tidak bisa mengirim pilihan.
    if (api.privateMode?.()) {
      cancel(s)
      api.log(`✊ suit ${s.id} dibatalkan (mode privat)`)
      groupSend(s, '⌛ Mode privat aktif sehingga pilihan tidak bisa dikirim. Suit dibatalkan' + (s.bet ? ' dan taruhan dikembalikan.' : '.'))
      return
    }
    const missA = !s.picks.a
    const missB = !s.picks.b
    if (missA && missB) {
      cancel(s)
      api.log(`✊ suit ${s.id} hangus (kedua pemain tidak memilih)`)
      groupSend(s, s.bet ? '⌛ Kedua pemain tidak memilih. Suit dibatalkan dan taruhan dikembalikan.' : '⌛ Kedua pemain tidak memilih. Suit dibatalkan.')
      return
    }
    const winner = missA ? s.b : s.a
    const loser = winner === s.a ? s.b : s.a
    const winnerName = winner === s.a ? s.nameA : s.nameB
    const loserName = loser === s.a ? s.nameA : s.nameB
    award(s, winner)
    api.log(`✊ suit ${s.id} timeout, ${loserName} kalah`)
    groupSend(s, `⌛ ${loserName} tidak memilih. ${winnerName} menang.` + winTail(s))
  }

  async function startPlay(s, c, me) {
    if (sessions.get(s.id) !== s || s.phase !== 'wait') return
    // Yang sedang bekerja tidak bisa mengirim langkah/pilihan, jadi permainan tidak boleh dimulai.
    const aSibuk = api.kerja?.sedangKerja?.(s.a)
    if (aSibuk || (me.key && api.kerja?.sedangKerja?.(me.key))) {
      cancel(s)
      return c.reply(`🛠️ ${aSibuk ? 'Penantang' : 'Kamu'} sedang bekerja. Tantangan suit dibatalkan${s.bet ? ', taruhan dikembalikan' : ''}.`)
    }
    if (s.bet) {
      if (!me.key) { cancel(s); return c.reply('❌ Data pemain tidak ditemukan. Tantangan dibatalkan.') }
      const pr = api.pinjolSettle(me.key)
      if (api.pinjolAktif(me.key) || api.pinjolAktif(s.a)) {
        cancel(s)
        return c.reply('❌ Ada pemain dengan utang pinjol aktif. Tantangan dibatalkan, taruhan dikembalikan.' + api.pinjolTail(pr))
      }
      if (api.judolGet(me.key)?.sudahmati) { cancel(s); return c.reply(api.DEAD_TEXT.taruhan) }
      const rec = api.userData[me.key]
      if (!rec || rec.wallet < s.bet) { cancel(s); return c.reply('❌ Saldomu tidak cukup. Tantangan dibatalkan dan taruhan penantang dikembalikan.') }
      const lock = api.wager.lock(me.key, s.bet, GAME)
      if (!lock.ok) {
        cancel(s)
        return c.reply(lock.error === 'saldo' ? `❌ Saldo tidak cukup. Saldo kamu ${api.rp(lock.balance)}.` : '❌ Taruhan lawan tidak bisa dikunci. Suit dibatalkan.')
      }
      s.holdB = lock.id
    }
    s.phase = 'pick'
    s.nameB = nameOf(me, c)
    // Gabungkan JID dari pesan terima dengan kandidat saat tantangan, supaya DM tetap terkirim
    // walau pesan terima tidak membawa JID lawan (mis. LID/mention).
    s.dmB = [...new Set([...dmCandidates(c, me.rec), ...(s.dmB || [])])]
    arm(s, PICK_MS, () => onPickTimeout(s))
    api.log(`✊ suit diterima ${s.id}`)

    const sock = api.getSock()
    if (sock && s.jid) {
      groupSend(s, `✊ *SUIT DIMULAI*\n${api.THIN}\n${s.nameA} vs ${s.nameB}\n${s.bet ? `${s.allIn ? 'ALL-IN' : 'Taruhan'} ${api.rp(s.bet)} tiap orang${s.allIn ? ' (seluruh wallet penantang)' : ''}.` : 'Gratis, tanpa taruhan.'}\n\nKeduanya cek *chat pribadi bot* untuk memilih batu/gunting/kertas. Pilihan tidak ditampilkan di grup.\n⏳ ${PICK_MS / 1000} detik.`)
      const [okA, okB] = await Promise.all([
        sendDM(sock, s.dmA, pickPrompt(s, s.nameB)),
        sendDM(sock, s.dmB, pickPrompt(s, s.nameA)),
      ])
      if (!okA) groupSend(s, `⚠️ ${s.nameA}, buka chat pribadi bot dan ketik *.suit batu/gunting/kertas* untuk memilih.`)
      if (!okB) groupSend(s, `⚠️ ${s.nameB}, buka chat pribadi bot dan ketik *.suit batu/gunting/kertas* untuk memilih.`)
      if (!okA || !okB) api.log(`⚠️ suit ${s.id}: DM gagal (A=${okA}, B=${okB})`)
    }
    // Kalau perintah terima dikirim dari chat pribadi, balas juga di sana.
    if (c.jid !== s.jid) return c.reply(`✅ Suit dimulai. Cek chat pribadi bot untuk memilih (${PICK_MS / 1000} detik).`)
  }

  async function onPick(c, me, pick) {
    const s = matchSession(me, c)
    const side = s ? sideOf(s, me, c) : null
    if (!s || !side) return c.reply('ℹ️ Kamu tidak sedang suit. Tantang dengan *.suit @user* atau *.suit @user <taruhan>*.')
    if (s.phase !== 'pick') return c.reply('⏳ Menunggu lawan menerima tantangan dulu.')
    if (s.picks[side]) return c.reply('ℹ️ Kamu sudah memilih. Menunggu lawan.')
    s.picks[side] = pick
    api.log(`✊ suit pilih ${side === 'a' ? s.a : s.b} ${pick}`)
    if (!s.picks.a || !s.picks.b) return c.reply('✅ Pilihan diterima. Menunggu lawan. (Pilihanmu tidak ditampilkan dulu.)')
    const r = settle(s)
    const winnerName = r > 0 ? s.nameA : r < 0 ? s.nameB : ''
    const body = r === 0
      ? `🤝 *SERI*\n${api.THIN}\n${s.nameA}: ${s.picks.a}\n${s.nameB}: ${s.picks.b}` + drawTail(s)
      : `🏆 *${winnerName} MENANG*\n${api.THIN}\n${s.nameA}: ${s.picks.a}\n${s.nameB}: ${s.picks.b}` + winTail(s)
    // Hasil diumumkan di grup asal tantangan; pemilih tetap mendapat balasan di chat pribadinya.
    if (c.jid !== s.jid) groupSend(s, body)
    return c.reply(body)
  }

  async function onChallenge(c) {
    const me = await api.playerSelf(c)
    const myKey = pkeyOf(me, c)
    if (matchSession(me, c)) return c.reply('❌ Kamu masih punya suit yang belum selesai. *.suit batu/gunting/kertas*, atau *.suit batal*.')
    const toks = c.arg.split(/\s+/).filter(Boolean)
    const ctx = c.m?.extendedTextMessage?.contextInfo
    const hasMention = !!ctx?.mentionedJid?.length
    const hasReply = !!ctx?.participant
    if (!toks.length && !hasReply) {
      return c.reply(`✊ *SUIT*\n${api.THIN}\nPvP batu-gunting-kertas.\n*.suit @user* — gratis murni, tanpa taruhan dan tanpa hadiah (semua bisa main, tanpa .daftar)\n*.suit @user <taruhan>* — taruhan untuk pemain terdaftar (min ${api.rp(MIN_BET)})\n*.suit @user all* — all-in: taruhan = seluruh wallet penantang (lawan harus punya saldo minimal sebesar itu)\nLawan: *.suit terima* / *.suit tolak*\nSetelah diterima, bot mengirim pilihan batu/gunting/kertas ke *chat pribadi* masing-masing agar tidak terlihat di grup.\nSeri = tanpa hadiah (gratis) atau taruhan kembali (taruhan). Menyerah atau tidak memilih = kalah.`)
    }
    // Taruhan hanya dianggap ada kalau angkanya di posisi terakhir dan lawannya jelas (tag/reply),
    // supaya nomor HP target di mode gratis tidak salah dibaca sebagai taruhan.
    // "all" di posisi terakhir = all-in: taruhan sebesar SELURUH wallet penantang (nominalnya diisi di bawah, setelah lawan dikenali).
    let bet = 0
    let allIn = false
    let firstTok = ''
    if (toks.length >= 2) {
      allIn = isAll(toks[toks.length - 1])
      if (!allIn) bet = api.parseAmount(toks[toks.length - 1])
      if (!toks[0].startsWith('@')) firstTok = toks[0]
    } else if (toks.length === 1) {
      const only = toks[0]
      const amt = api.parseAmount(only)
      if (!only.startsWith('@') && isAll(only)) allIn = hasMention || hasReply // "all" saja tanpa lawan = jatuh ke petunjuk "Tag lawan"
      else if (!only.startsWith('@') && (hasMention || hasReply) && amt) bet = amt
      else if (!only.startsWith('@')) firstTok = only
    }
    if (bet && bet < MIN_BET) return c.reply(`❌ Taruhan minimal ${api.rp(MIN_BET)}. Contoh: .suit @user ${MIN_BET}`)
    if (!firstTok && !hasMention && !hasReply) return c.reply('❌ Tag lawan, reply pesannya, atau tulis nomernya.\nContoh: .suit @user atau .suit @user 5000')
    const t = await api.findPlayerTarget(c, firstTok)
    if (t.error) return c.reply(t.error)
    if (t.none) return c.reply('❌ Tag lawan, reply pesannya, atau tulis nomernya.\nContoh: .suit @user atau .suit @user 5000')
    const oppKey = targetKey(t)
    if (!oppKey) return c.reply('❌ Lawan tidak dikenali.')
    if (oppKey === myKey || idsOf(me, c).includes(oppKey)) return c.reply('❌ Tidak bisa suit lawan diri sendiri.')
    if (targetBusy(t)) return c.reply('❌ Lawanmu masih ada permainan suit yang belum selesai.')
    // Dicek di sini juga: konfirmasi peringatan bansos memanggil onChallenge lagi tanpa lewat guard di virgobot.js.
    const blkKerja = me.key ? api.kerja?.pesanUntuk?.(me.key) : ''
    if (blkKerja) return c.reply(blkKerja)
    if (t.key && api.kerja?.sedangKerja?.(t.key)) return c.reply('🛠️ Lawanmu sedang bekerja. Tunggu sampai pekerjaannya selesai.')

    if (allIn) {
      if (!me.key) return c.reply(api.NEED_DAFTAR + '\nMode taruhan hanya untuk pemain terdaftar. Untuk main gratis: *.suit @user*.')
      // Auto-debet pinjol jalan lebih dulu supaya "seluruh wallet" = saldo yang benar-benar tersisa; pemain berutang tetap ditolak (sama seperti taruhan biasa).
      const prAll = api.pinjolSettle(me.key)
      if (api.pinjolAktif(me.key)) return c.reply('❌ Kamu masih punya utang pinjol aktif. Lunasi dulu dengan *.bayarpinjol* sebelum bertaruh.' + api.pinjolTail(prAll))
      if (api.judolGet(me.key)?.sudahmati) return c.reply(api.DEAD_TEXT.taruhan)
      bet = Math.floor(Number(api.userData[me.key]?.wallet))
      if (!Number.isFinite(bet) || bet <= 0) return c.reply('❌ Walletmu kosong, tidak ada yang bisa dipertaruhkan.')
      if (bet < MIN_BET) return c.reply(`❌ Walletmu ${api.rp(bet)}, kurang dari taruhan minimal ${api.rp(MIN_BET)}.`)
    }

    let holdA = null
    if (bet) {
      if (!me.key) return c.reply(api.NEED_DAFTAR + '\nMode taruhan hanya untuk pemain terdaftar. Untuk main gratis: *.suit @user*.')
      if (!t.key) return c.reply('❌ Lawan belum terdaftar. Mode taruhan hanya untuk pemain terdaftar.\nUntuk main gratis: *.suit @user*.')
      const prMe = api.pinjolSettle(me.key)
      if (api.pinjolAktif(me.key)) return c.reply('❌ Kamu masih punya utang pinjol aktif. Lunasi dulu dengan *.bayarpinjol* sebelum bertaruh.' + api.pinjolTail(prMe))
      const prOpp = api.pinjolSettle(t.key)
      if (api.pinjolAktif(t.key)) return c.reply('❌ Lawanmu masih punya utang pinjol aktif. Tantangan tidak bisa dimulai.' + api.pinjolTail(prOpp))
      if (api.judolGet(me.key)?.sudahmati) return c.reply(api.DEAD_TEXT.taruhan)
      if (api.judolGet(t.key)?.sudahmati) return c.reply('💀 Lawanmu sudah meninggal. Arwah tidak bisa diajak bertaruh.')
      const opp = api.userData[t.key]
      if (!opp || opp.wallet < bet) return c.reply(allIn ? `❌ Saldo lawan tidak cukup untuk menyamai ${api.rp(bet)} (seluruh wallet penantang).` : '❌ Saldo lawan tidak cukup untuk taruhan itu.')
      if (me.rec.wallet < bet) return c.reply(`❌ Saldo tidak cukup. Saldo kamu ${api.rp(me.rec.wallet)}.`)
      if (!(await api.warnJudi(c, me.key, (ok) => {
        if (!ok) return c.reply('❎ Tantangan suit dibatalkan.')
        return onChallenge(c) // lanjutkan tantangan otomatis setelah peringatan disetujui
      }))) return
      if (allIn && Math.floor(Number(api.userData[me.key]?.wallet)) !== bet) return c.reply('⚠️ Walletmu berubah saat peringatan tadi. Ulangi perintahnya supaya all-in memakai saldo terbaru.')
      if (me.rec.wallet < bet) return c.reply(`❌ Saldo tidak cukup. Saldo kamu ${api.rp(me.rec.wallet)}.`)
      if (api.userData[t.key].wallet < bet) return c.reply(allIn ? `❌ Saldo lawan tidak cukup untuk menyamai ${api.rp(bet)} (seluruh wallet penantang).` : '❌ Saldo lawan tidak cukup untuk taruhan itu.')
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
      holdA = lock.id
    }

    const opp = t.key ? api.userData[t.key] : null
    const s = { id: `suit:${seq++}`, a: myKey, b: oppKey, bet, allIn, holdA, holdB: null, phase: 'wait', picks: {}, jid: c.jid, mention: t.mention, nameA: nameOf(me, c), nameB: targetName(t, opp), timer: null, dmA: dmCandidates(c, me.rec), dmB: targetDmCandidates(t, opp), warnPending: false }
    sessions.set(s.id, s); byUser.set(s.a, s); byUser.set(s.b, s)
    arm(s, WAIT_MS, () => { if (sessions.get(s.id) === s && s.phase === 'wait') { cancel(s); api.log(`✊ suit ${s.id} hangus (tidak diterima)`) } })
    api.log(`✊ suit tantang ${s.a} -> ${s.b}${bet ? ` ${bet}${allIn ? ' (all-in)' : ''}` : ' gratis'}`)
    const mode = bet ? (allIn ? `ALL-IN ${api.rp(bet)}, seluruh wallet penantang` : `taruhan ${api.rp(bet)}`) : 'gratis, tanpa taruhan'
    return c.send({ text: `✊ *TANTANGAN SUIT*\n${api.THIN}\n${s.nameA} menantang ${whoText(t, opp)} (${mode}).\nLawan ketik *.suit terima* atau *.suit tolak* (60 detik).\nPilihan batu/gunting/kertas nanti dikirim lewat chat pribadi.`, mentions: t.mention ? [t.mention] : [] }, { quoted: c.msg })
  }

  async function onVerb(c, sub) {
    const me = await api.playerSelf(c)
    const s = matchSession(me, c)
    const side = s ? sideOf(s, me, c) : null
    if (!s || !side) return c.reply('ℹ️ Kamu tidak sedang suit. Tantang dengan *.suit @user* atau *.suit @user <taruhan>*.')
    if (sub === 'nyerah') {
      if (s.phase === 'pick') {
        const winner = side === 'a' ? s.b : s.a
        const winnerName = winner === s.a ? s.nameA : s.nameB
        const loserName = side === 'a' ? s.nameA : s.nameB
        award(s, winner)
        api.log(`✊ suit ${s.id} ${side === 'a' ? s.a : s.b} menyerah`)
        const body = `🏳️ ${loserName} menyerah. ${winnerName} menang.` + winTail(s)
        if (c.jid !== s.jid) groupSend(s, body)
        return c.reply(body)
      }
      cancel(s)
      api.log(`✊ suit ${s.id} dibatalkan`)
      const body = s.bet ? '❎ Suit dibatalkan. Taruhan dikembalikan.' : '❎ Suit dibatalkan.'
      if (c.jid !== s.jid) groupSend(s, body)
      return c.reply(body)
    }
    if (sub === 'tolak' || sub === 'batal') {
      if (s.phase !== 'wait') return c.reply('❌ Suit sudah berjalan. Pilih *.suit batu/gunting/kertas*, atau *.suit nyerah* untuk mengalah.')
      cancel(s)
      api.log(`✊ suit ${s.id} dibatalkan`)
      const body = s.bet ? '❎ Suit dibatalkan. Taruhan dikembalikan.' : '❎ Suit dibatalkan.'
      if (c.jid !== s.jid) groupSend(s, body)
      return c.reply(body)
    }
    if (sub === 'terima') {
      if (side !== 'b') return c.reply('❌ Hanya yang ditantang yang bisa menerima.')
      if (s.phase !== 'wait') return c.reply('ℹ️ Suit ini sudah lewat tahap menerima.')
      if (s.bet) {
        if (!me.key) { cancel(s); return c.reply('❌ Data pemain tidak ditemukan. Tantangan dibatalkan, taruhan dikembalikan.') }
        const pr = api.pinjolSettle(me.key)
        if (api.pinjolAktif(me.key) || api.pinjolAktif(s.a)) {
          cancel(s)
          return c.reply('❌ Ada pemain dengan utang pinjol aktif. Tantangan dibatalkan, taruhan dikembalikan.' + api.pinjolTail(pr))
        }
        if (api.judolGet(me.key)?.sudahmati) { cancel(s); return c.reply(api.DEAD_TEXT.taruhan) }
        if (!(await api.warnJudi(c, me.key, (ok) => {
          if (!ok) {
            if (sessions.get(s.id) === s) {
              cancel(s)
              return c.reply('❎ Suit dibatalkan. Taruhan dikembalikan.')
            }
            return
          }
          return startPlay(s, c, me)
        }))) {
          s.warnPending = true
          armWarnTimeout(s)
          return
        }
      }
      return startPlay(s, c, me)
    }
    if (!['batu', 'gunting', 'kertas'].includes(sub)) return c.reply('❌ Pilihan: *.suit batu*, *.suit gunting*, atau *.suit kertas*.')
    return onPick(c, me, sub)
  }

  // Balasan angka 1/2/3 di chat pribadi saat fase memilih.
  async function onText(c) {
    if (c.isGroup || !c.text || (c.cmd || '').startsWith('.')) return false
    const raw = c.text.trim().toLowerCase()
    const pick = PICKS[raw] || (['batu', 'gunting', 'kertas'].includes(raw) ? raw : null)
    if (!pick) return false
    const me = await api.playerSelf(c)
    const s = matchSession(me, c)
    if (!s || s.phase !== 'pick') return false
    await onPick(c, me, pick)
    return true
  }

  // Dipakai virgobot.js saat .whitelist aktif: pemain dari grup yang tidak di-whitelist hanya boleh
  // mengirim pilihan / menyerah untuk suit grup yang sedang berjalan. Selain itu false (tetap diabaikan).
  async function dmPick(c) {
    if (c.isGroup) return false
    let pick = c.text.trim().toLowerCase()
    if (c.cmd === '.suit') pick = c.arg.toLowerCase()
    else if (Object.prototype.hasOwnProperty.call(PICKS, pick)) pick = PICKS[pick]
    const nyerah = c.cmd === '.suit' && pick === 'nyerah'
    if (!nyerah && !Object.values(PICKS).includes(pick)) return false
    const me = await api.playerSelf(c)
    const s = matchSession(me, c)
    if (!s || s.phase !== 'pick' || !String(s.jid).endsWith('@g.us')) return false
    if (nyerah) await onVerb(c, 'nyerah')
    else await onPick(c, me, pick)
    return true
  }

  async function run(c) {
    const sub = c.arg.split(/\s+/)[0].toLowerCase()
    if (['terima', 'tolak', 'batal', 'nyerah', 'batu', 'gunting', 'kertas'].includes(sub)) return onVerb(c, sub)
    return onChallenge(c)
  }

  return {
    name: 'suit',
    menuOrder: 11,
    menuGroup: '⚔️ Duel & taruhan',
    menus: {
      game: `▸ *.suit @user [taruhan/all]* — batu gunting kertas, lawan menerima dengan *.suit terima* · gratis, taruhan min Rp1.000 (perlu .daftar), *all* = seluruh wallet lawan`,
    },
    cmds: ['.suit'],
    run,
    onText,
    abortPrivate,
    abortGroup,
    abortUser,
    abortAll,
    expose: { dmPick },
    flush: () => { for (const s of [...sessions.values()]) cancel(s) },
    _sim: { beats, sessions, byUser, settle, cancel, startPlay, PICKS },
  }
}
