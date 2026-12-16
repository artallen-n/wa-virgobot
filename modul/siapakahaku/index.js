// modul/siapakahaku/index.js — kuis "Siapakah aku?" (300 soal di soal.js), hanya di grup aktif.
// Pola .tebakkata: jawab tanpa perintah, petunjuk di detik ke-30, belum .daftar tetap boleh main (tanpa hadiah). State di memori saja.
const RAW = require('./soal')

const TIME_MS = 60 * 1000
const HINT_AT_MS = 30 * 1000
const NEXT_DELAY_MS = 6 * 1000
const REWARD_WALLET = 2500
const REWARD_XP = 15
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000
const MAX_GUESS_LEN = 80

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

// "A (B)" -> A (B), A, B · "A atau B" -> A atau B, A, B
function accepted(names) {
  const out = []
  for (const n of names) {
    const inside = (n.match(/\(([^)]*)\)/) || [])[1]
    const outside = n.replace(/\s*\([^)]*\)/g, '')
    out.push(n, outside, ...outside.split(' atau '), inside)
  }
  return new Set(out.map(norm).filter(Boolean))
}

const ENTRIES = []
let category = 'Umum'
for (const line of RAW.split('\n').map((l) => l.trim()).filter(Boolean)) {
  if (line.startsWith('#')) { category = line.slice(1).trim(); continue }
  const [question, answers] = line.split('|')
  const names = String(answers || '').split(';').map((s) => s.trim()).filter(Boolean)
  if (!question || !names.length) continue
  ENTRIES.push({ no: ENTRIES.length + 1, category, question: `${question.trim()} Siapakah aku?`, name: names[0], accept: accepted(names) })
}

module.exports = (api) => {
  const games = new Map() // jid grup -> { entry, t1, t2, started }
  const lastEnd = new Map() // jid grup -> waktu soal terakhir selesai
  const bags = new Map() // jid grup -> sisa shuffle bag
  const lastNo = new Map() // jid grup -> nomor soal terakhir (hindari ulang di batas putaran)
  const hourly = new Map() // kunci pemain -> [waktu hadiah]

  function nextEntry(jid) {
    let bag = bags.get(jid)
    if (!bag || !bag.length) {
      bag = ENTRIES.slice()
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]] }
      if (bag.length > 1 && bag[bag.length - 1].no === lastNo.get(jid)) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t } // pop() mengambil dari belakang
      bags.set(jid, bag)
    }
    const e = bag.pop()
    lastNo.set(jid, e.no)
    return e
  }

  const say = async (jid, content) => {
    const sock = api.getSock()
    if (!sock) return
    try { await sock.sendMessage(jid, content) } catch (e) { api.log(`⚠️ siapakahaku: gagal kirim ke ${jid} (${String(e.message).split('\n')[0]})`) }
  }

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.t1); clearTimeout(g.t2)
    games.delete(jid)
    lastEnd.set(jid, Date.now())
    if (api.quiz) api.quiz.end(jid, 'siapakahaku')
    return g
  }

  const soal = (e) => `🗂️ Kategori: ${e.category}\n📖 ${e.question}`
  const lagi = 'Ketik *.siapakahaku* untuk soal baru.'

  // Petunjuk: jumlah kata + huruf, dihitung dari jawaban utama (tanpa kurung, pilihan pertama bila ada "atau")
  function hint(e) {
    const main = e.name.replace(/\s*\([^)]*\)/g, '').split(' atau ')[0]
    const words = main.split(/\s+/).filter(Boolean).length
    return `🔤 ${words} kata, ${norm(main).length} huruf, diawali huruf *${main[0].toUpperCase()}*`
  }

  function startGame(jid) {
    const entry = nextEntry(jid)
    const g = { entry, started: Date.now(), t1: null, t2: null }
    g.t1 = setTimeout(() => {
      if (games.get(jid) !== g) return
      say(jid, { text: `💡 *PETUNJUK TAMBAHAN*\n${api.THIN}\n${hint(entry)}\n⏱️ Sisa waktu ${Math.round((TIME_MS - HINT_AT_MS) / 1000)} detik` })
    }, HINT_AT_MS)
    g.t2 = setTimeout(() => {
      if (games.get(jid) !== g) return
      clearGame(jid)
      say(jid, { text: `⌛ *WAKTU HABIS*\n${api.THIN}\nJawabannya: *${entry.name.toUpperCase()}*\n${lagi}` })
    }, TIME_MS)
    if (g.t1.unref) { g.t1.unref(); g.t2.unref() }
    games.set(jid, g)
    return g
  }

  function giveReward(key) {
    const belum = { note: '📝 Belum terdaftar, jadi tanpa hadiah. Ketik *.daftar* untuk ikut dapat hadiah.' }
    if (!key) return belum
    const rec = api.userData[key]
    if (!rec) return belum
    if (api.judolGet(key)?.sudahmati) return { note: '👻 Arwah tidak menerima hadiah.' }
    const now = Date.now()
    const list = (hourly.get(key) || []).filter((t) => now - t < HOUR_MS)
    if (list.length >= REWARD_PER_HOUR) { hourly.set(key, list); return { note: `⏳ Batas hadiah ${REWARD_PER_HOUR}x per jam tercapai, kali ini tanpa hadiah.` } }
    list.push(now); hourly.set(key, list)
    const before = rec.wallet
    rec.wallet = Math.min(api.WALLET_MAX, before + REWARD_WALLET)
    const r = api.level?.addXp(key, REWARD_XP) // tanpa cooldown XP chat
    api.userSave()
    return { wallet: rec.wallet - before, xp: r ? REWARD_XP : 0, levelUp: r?.levelUp || null, rec }
  }

  async function run(c) {
    const { isGroup, jid, arg, reply } = c
    if (!isGroup) return reply('❌ *.siapakahaku* hanya bisa dimainkan di grup.')
    const sub = arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'menyerah' || sub === 'skip') {
      const g = clearGame(jid)
      if (!g) return reply('ℹ️ Tidak ada soal siapakah aku yang sedang berjalan.')
      return reply(`🏳️ *MENYERAH*\n${api.THIN}\nJawabannya: *${g.entry.name.toUpperCase()}*\n${lagi}`)
    }
    const cur = games.get(jid)
    if (cur) {
      const sisa = Math.max(1, Math.ceil((TIME_MS - (Date.now() - cur.started)) / 1000))
      return reply(`🕵️ Masih ada soal berjalan!\n${soal(cur.entry)}\n⏱️ Sisa ${sisa} detik. Jawab langsung di chat, atau *.siapakahaku nyerah*.`)
    }
    const wait = NEXT_DELAY_MS - (Date.now() - (lastEnd.get(jid) || 0))
    if (wait > 0) return reply(`⏳ Tunggu ${Math.ceil(wait / 1000)} detik lagi untuk soal baru.`)
    if (api.quiz) {
      const q = api.quiz.tryStart(jid, 'siapakahaku')
      if (!q.ok) return reply(`⏳ Grup ini masih bermain *${q.game}*. Selesaikan dulu sebelum *.siapakahaku*.`)
    }
    const g = startGame(jid)
    api.log(`🕵️ siapakahaku dimulai di ${jid}: #${g.entry.no} ${g.entry.name}`)
    return reply(`🕵️ *SIAPAKAH AKU?*\n${api.THIN}\n${soal(g.entry)}\n\n⏱️ Waktu ${TIME_MS / 1000} detik. Jawab langsung di chat, tanpa perintah!\n🎁 Hadiah: ${api.rp(REWARD_WALLET)} + ${REWARD_XP} XP (perlu .daftar)`)
  }

  // Jawaban: teks bebas dari siapa saja. Salah = tidak dibalas. true = pesan terpakai sebagai jawaban benar.
  async function onText(c) {
    if (!c.isGroup) return false
    const g = games.get(c.jid)
    if (!g) return false
    if (c.text.length > MAX_GUESS_LEN) return false
    if (!g.entry.accept.has(norm(c.text))) return false
    // ----- sinkron: akhiri soal sebelum await apa pun supaya hanya satu pemenang -----
    if (!clearGame(c.jid)) return false
    let key = null
    try { const me = await api.playerSelf(c); key = me.key } catch (e) { api.log(`⚠️ siapakahaku: identitas pemenang gagal (${String(e.message).split('\n')[0]})`) }
    const rw = giveReward(key)
    const winner = c.msg.key.participant || c.msg.key.remoteJid
    let t = `🎉 *BENAR!*\n${api.THIN}\n@${api.num(winner)} menebak *${g.entry.name.toUpperCase()}*`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += `\n${rw.note}`
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    t += `\n\n${lagi}`
    api.log(`🕵️ siapakahaku dijawab ${key || winner}: ${g.entry.name}`)
    await c.send({ text: t, mentions: [winner] }, { quoted: c.msg })
    return true
  }

  return {
    name: 'siapakahaku',
    menuOrder: 51,
    menuGroup: '🧠 Kuis berhadiah (grup)',
    menus: {
      game: `▸ *.siapakahaku* — tebak "Siapakah aku?", 60 dtk, ${api.rp(REWARD_WALLET)} + ${REWARD_XP} XP`,
    },
    cmds: ['.siapakahaku'],
    run,
    onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { ENTRIES, norm, games, nextEntry },
  }
}
