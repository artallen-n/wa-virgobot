// modul/cpns/index.js — kuis pilihan ganda ala CPNS (TWK, TIU, TKP), hanya di grup aktif. State di memori saja.
// Bank soal ada di soal-twk.js / soal-tiu.js / soal-tkp.js (format: lihat kepala file itu).
const BANK_TWK = require('./soal-twk')
const BANK_TIU = require('./soal-tiu')
const BANK_TKP = require('./soal-tkp')

const NEXT_DELAY_MS = 6 * 1000
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000
const LETTERS = ['A', 'B', 'C', 'D', 'E']

// waktu dalam detik; wallet/xp = hadiah jawaban benar pertama
const KAT = {
  twk: { label: 'TWK', judul: 'Tes Wawasan Kebangsaan', ikon: '🇮🇩', waktu: 75, wallet: 3000, xp: 20 },
  tiu: { label: 'TIU', judul: 'Tes Intelegensia Umum', ikon: '🧠', waktu: 120, wallet: 4000, xp: 25 },
  tkp: { label: 'TKP', judul: 'Tes Karakteristik Pribadi', ikon: '🤝', waktu: 90, wallet: 3000, xp: 20 },
}
const KAT_IDS = Object.keys(KAT)

// Pilihan yang berurutan secara alami (angka, pasal, sila) dibiarkan urut; sisanya diacak saat ditampilkan.
const ORDERED_RE = /^(?:Rp\s?|Pasal\s)?\d|^(?:Pertama|Kedua|Ketiga|Keempat|Kelima)$/
const PIN_RE = /^Tidak dapat/i // "Tidak dapat ditentukan/dipastikan" tetap di posisi terakhir

// Satu soal = teks soal + 5 pilihan + baris "=<huruf kunci>"; antar soal dipisah baris "###".
function parseBank(raw, kat, warn) {
  const out = []
  raw.split(/^###\s*$/m).map((b) => b.trim()).filter(Boolean).forEach((blok, i) => {
    const lines = blok.split('\n').map((l) => l.trimEnd())
    const km = /^=([A-E])$/.exec((lines.pop() || '').trim())
    const opsLines = lines.slice(-5)
    const opts = opsLines.map((l, n) => {
      const m = new RegExp(`^${LETTERS[n]}\\.\\s+(\\S.*)$`).exec(l)
      return m ? m[1].trim() : null
    })
    const tanya = lines.slice(0, -5).join('\n').trim()
    if (!km || opts.length !== 5 || opts.some((o) => !o) || !tanya) { warn(`${kat.toUpperCase()} soal ke-${i + 1} dilewati (format salah)`); return }
    out.push({ kat, no: i + 1, tanya, opts, key: LETTERS.indexOf(km[1]) })
  })
  return out
}

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

// Susunan pilihan yang ditampilkan: [{ t: teks, ok: benar? }]. TKP selalu diacak (kunci aslinya hampir selalu B).
function layout(q) {
  const items = q.opts.map((t, i) => ({ t, ok: i === q.key }))
  if (q.kat !== 'tkp' && items.every((x) => ORDERED_RE.test(x.t))) return items
  let pinned = null
  if (q.kat !== 'tkp' && PIN_RE.test(items[items.length - 1].t)) pinned = items.pop()
  shuffle(items)
  if (pinned) items.push(pinned)
  return items
}

module.exports = (api) => {
  const BANK = {}
  const warn = (m) => api.log(`⚠️ cpns: ${m}`)
  BANK.twk = parseBank(BANK_TWK, 'twk', warn)
  BANK.tiu = parseBank(BANK_TIU, 'tiu', warn)
  BANK.tkp = parseBank(BANK_TKP, 'tkp', warn)

  const games = new Map() // jid grup -> { q, shown, started, t, tried:Set }
  const lastEnd = new Map() // jid grup -> waktu soal terakhir selesai
  const bags = new Map() // `${jid}|${kat}` -> sisa shuffle bag
  const lastQ = new Map() // `${jid}|${kat}` -> soal terakhir (hindari ulang di batas putaran)
  const hourly = new Map() // kunci pemain -> [waktu hadiah]

  function nextQuestion(jid, kat) {
    const bk = `${jid}|${kat}`
    let bag = bags.get(bk)
    if (!bag || !bag.length) {
      bag = shuffle(BANK[kat].slice())
      const lq = lastQ.get(bk)
      if (bag.length > 1 && bag[bag.length - 1] === lq) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t } // pop() mengambil dari belakang
      bags.set(bk, bag)
    }
    const q = bag.pop()
    lastQ.set(bk, q)
    return q
  }

  const say = async (jid, content) => {
    const sock = api.getSock()
    if (!sock) return
    try { await sock.sendMessage(jid, content) } catch (e) { api.log(`⚠️ cpns: gagal kirim ke ${jid} (${String(e.message).split('\n')[0]})`) }
  }

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.t)
    games.delete(jid)
    lastEnd.set(jid, Date.now())
    if (api.quiz) api.quiz.end(jid, 'cpns')
    return g
  }

  const kunciHuruf = (g) => LETTERS[g.shown.findIndex((x) => x.ok)]
  const kunciTeks = (g) => { const i = g.shown.findIndex((x) => x.ok); return `${LETTERS[i]}. ${g.shown[i].t}` }
  const labelJawab = (g) => (g.q.kat === 'tkp' ? 'Jawaban terbaik' : 'Jawaban')

  function soalText(g, sisaDetik) {
    const k = KAT[g.q.kat]
    const opsi = g.shown.map((x, i) => `${LETTERS[i]}. ${x.t}`).join('\n')
    return `${k.ikon} *CPNS — ${k.label}* _(${k.judul})_\n${api.THIN}\n${g.q.tanya}\n\n${opsi}\n${api.THIN}\n⏱️ ${sisaDetik} detik. Jawab dengan huruf *A–E* langsung di chat, tanpa perintah! Satu kesempatan per orang.\n🎁 Hadiah: ${api.rp(k.wallet)} + ${k.xp} XP (perlu .daftar, maks ${REWARD_PER_HOUR}x/jam)${g.q.kat === 'tkp' ? '\n📌 TKP: pilih jawaban yang paling baik.' : ''}`
  }

  function startGame(jid, kat) {
    const q = nextQuestion(jid, kat)
    const g = { q, shown: layout(q), started: Date.now(), t: null, tried: new Set() }
    g.t = setTimeout(() => {
      if (games.get(jid) !== g) return
      clearGame(jid)
      say(jid, { text: `⌛ *WAKTU HABIS*\n${api.THIN}\n${labelJawab(g)}: *${kunciTeks(g)}*\nKetik *.cpns* untuk soal baru.` })
    }, KAT[kat].waktu * 1000)
    if (g.t.unref) g.t.unref()
    games.set(jid, g)
    return g
  }

  function giveReward(key, kat) {
    // hasil: { wallet, xp, levelUp, note, rec }
    const NOTE_DAFTAR = '📝 Belum terdaftar, jadi tanpa hadiah. Ketik *.daftar* untuk ikut dapat hadiah.'
    if (!key) return { note: NOTE_DAFTAR }
    const rec = api.userData[key]
    if (!rec) return { note: NOTE_DAFTAR }
    if (api.judolGet(key)?.sudahmati) return { note: '👻 Arwah tidak menerima hadiah.' }
    const now = Date.now()
    const list = (hourly.get(key) || []).filter((t) => now - t < HOUR_MS)
    if (list.length >= REWARD_PER_HOUR) { hourly.set(key, list); return { note: `⏳ Batas hadiah ${REWARD_PER_HOUR}x per jam tercapai, kali ini tanpa hadiah.` } }
    list.push(now); hourly.set(key, list)
    const before = rec.wallet
    rec.wallet = Math.min(api.WALLET_MAX, before + KAT[kat].wallet)
    const r = api.level?.addXp(key, KAT[kat].xp) // tanpa cooldown XP chat
    api.userSave()
    return { wallet: rec.wallet - before, xp: r ? KAT[kat].xp : 0, levelUp: r?.levelUp || null, rec }
  }

  const USAGE = `🧾 *CPNS — latihan soal*\n${api.THIN}\n▸ *.cpns* — soal campuran (TWK, TIU, TKP)\n▸ *.cpns twk* — Tes Wawasan Kebangsaan\n▸ *.cpns tiu* — Tes Intelegensia Umum\n▸ *.cpns tkp* — Tes Karakteristik Pribadi\n▸ *.cpns nyerah* — akhiri soal yang sedang berjalan\n\nJawab dengan huruf *A–E* langsung di chat. Yang belum .daftar tetap bisa main, tapi tanpa hadiah.`

  async function run(c) {
    const { isGroup, jid, arg, reply } = c
    if (!isGroup) return reply('❌ *.cpns* hanya bisa dimainkan di grup.')
    const sub = arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'menyerah' || sub === 'skip') {
      const g = clearGame(jid)
      if (!g) return reply('ℹ️ Tidak ada soal CPNS yang sedang berjalan.')
      return reply(`🏳️ *MENYERAH*\n${api.THIN}\n${labelJawab(g)}: *${kunciTeks(g)}*\nKetik *.cpns* untuk soal baru.`)
    }
    let mode
    if (!sub || ['campur', 'campuran', 'semua', 'all'].includes(sub)) mode = 'campur'
    else if (KAT[sub]) mode = sub
    else return reply(USAGE)

    const cur = games.get(jid)
    if (cur) {
      const sisa = Math.max(1, Math.ceil((KAT[cur.q.kat].waktu * 1000 - (Date.now() - cur.started)) / 1000))
      return reply(`🧩 Masih ada soal berjalan!\n\n${soalText(cur, sisa)}\n\n_Atau ketik *.cpns nyerah*._`)
    }
    const wait = NEXT_DELAY_MS - (Date.now() - (lastEnd.get(jid) || 0))
    if (wait > 0) return reply(`⏳ Tunggu ${Math.ceil(wait / 1000)} detik lagi untuk soal baru.`)

    const pool = mode === 'campur' ? KAT_IDS.filter((k) => BANK[k].length) : (BANK[mode].length ? [mode] : [])
    if (!pool.length) return reply('❌ Bank soal belum tersedia. Hubungi owner.')
    if (api.quiz) {
      const q = api.quiz.tryStart(jid, 'cpns')
      if (!q.ok) return reply(`⏳ Grup ini masih bermain *${q.game}*. Selesaikan dulu sebelum *.cpns*.`)
    }
    const kat = pool[Math.floor(Math.random() * pool.length)]
    const g = startGame(jid, kat)
    api.log(`🧾 cpns dimulai di ${jid}: ${kat} #${g.q.no} -> ${kunciHuruf(g)}`)
    return reply(soalText(g, KAT[kat].waktu))
  }

  // Jawaban: satu huruf A–E dari siapa saja (boleh "a", "A.", "b)"). Salah = reaksi ❌ dan orang itu tidak bisa menjawab lagi di soal ini.
  async function onText(c) {
    if (!c.isGroup) return false
    const g = games.get(c.jid)
    if (!g) return false
    const m = /^\s*([a-eA-E])\s*[.)]?\s*$/.exec(c.text || '')
    if (!m) return false
    const who = c.from || c.msg.key.participant || c.jid
    if (g.tried.has(who)) return false
    const benar = g.shown[LETTERS.indexOf(m[1].toUpperCase())].ok
    if (!benar) {
      g.tried.add(who)
      const sock = api.getSock()
      if (sock) { try { await sock.sendMessage(c.jid, { react: { text: '❌', key: c.msg.key } }) } catch {} }
      return true
    }
    // ----- sinkron: akhiri soal sebelum await apa pun supaya hanya satu pemenang -----
    if (!clearGame(c.jid)) return false
    // -----
    let key = null
    try { key = (await api.playerSelf(c)).key } catch (e) { api.log(`⚠️ cpns: identitas pemenang gagal (${String(e.message).split('\n')[0]})`) }
    const rw = giveReward(key, g.q.kat)
    const winner = c.msg.key.participant || c.msg.key.remoteJid
    let t = `✅ *BENAR!*\n${api.THIN}\n@${api.num(winner)} menjawab *${kunciTeks(g)}*`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += `\n${rw.note}`
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    t += '\n\nKetik *.cpns* untuk soal baru.'
    api.log(`🧾 cpns dijawab ${key || winner}: ${g.q.kat} #${g.q.no}`)
    await c.send({ text: t, mentions: [winner] }, { quoted: c.msg })
    return true
  }

  return {
    name: 'cpns',
    menuOrder: 75,
    menus: {
      game: `_Soal latihan CPNS, hanya grup_ (jawab huruf A–E; tambahkan *nyerah* untuk mengakhiri)
▸ *.cpns* — soal campuran TWK/TIU/TKP, hadiah Rp3.000–4.000 + XP
▸ *.cpns twk* / *.cpns tiu* / *.cpns tkp* — pilih jenis soal`,
    },
    cmds: ['.cpns'],
    run,
    onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { BANK, KAT, parseBank, layout, games, nextQuestion },
  }
}
