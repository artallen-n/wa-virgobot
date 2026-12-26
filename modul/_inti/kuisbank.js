// modul/_inti/kuisbank.js — mesin kuis tebak dari bank soal untuk .tebakastronomi, .tebakanatomi, .tebakpribahasa (helper murni, bukan pola (core) =>).
// Cara main dan hadiah mengikuti .tebakunsur/.tebaktokoh: hanya grup, jawab tanpa perintah, petunjuk di detik ke-30,
// belum .daftar tetap boleh main (tanpa hadiah). State di memori saja.
// Beda dengan _inti/kuistebak.js: tampilan soal dan petunjuk disuplai pemanggil (callback), tidak terikat kawasan/ibu kota.
const TIME_MS = 60 * 1000
const HINT_AT_MS = 30 * 1000
const NEXT_DELAY_MS = 6 * 1000
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000
const MAX_GUESS_LEN = 60

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

// opsi: { name, label, icon, judul, menuOrder, wallet, xp, entries, soal(e), petunjuk(e), ungkap?(e), cara? }
//   entries : [{ name, names, ... }]  (name = names[0]; names = semua jawaban yang diterima)
//   soal(e) : teks soal (baris-baris di bawah judul), dipakai saat soal dimulai dan saat soal masih berjalan
//   petunjuk(e) : baris petunjuk tambahan di detik ke-30 (mesin menambah jumlah huruf + huruf pertama)
//   ungkap(e) : teks jawaban saat waktu habis/menyerah/benar (bawaan: *NAMA* huruf besar)
function buatKuisBank(api, { name, label, icon, judul, menuOrder, wallet, xp, entries, soal, petunjuk, ungkap, cara }) {
  const cmd = `.${name}`
  const games = new Map()
  const lastEnd = new Map()
  const bags = new Map()
  const lastName = new Map()
  const hourly = new Map()
  const show = ungkap || ((e) => `*${e.name.toUpperCase()}*`)
  const lagi = `Ketik *${cmd}* untuk soal baru.`

  function nextEntry(jid) {
    let bag = bags.get(jid)
    if (!bag || !bag.length) {
      bag = entries.slice()
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]] }
      if (bag.length > 1 && bag[bag.length - 1].name === lastName.get(jid)) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t }
      bags.set(jid, bag)
    }
    const e = bag.pop()
    lastName.set(jid, e.name)
    return e
  }

  const say = async (jid, content) => {
    const sock = api.getSock()
    if (!sock) return
    try { await sock.sendMessage(jid, content) } catch (e) { api.log(`⚠️ ${name}: gagal kirim ke ${jid} (${String(e.message).split('\n')[0]})`) }
  }

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.t1); clearTimeout(g.t2)
    games.delete(jid)
    lastEnd.set(jid, Date.now())
    if (api.quiz) api.quiz.end(jid, name)
    return g
  }

  function startGame(jid) {
    const entry = nextEntry(jid)
    const g = { entry, started: Date.now(), t1: null, t2: null }
    g.t1 = setTimeout(() => {
      if (games.get(jid) !== g) return
      say(jid, { text: `💡 *PETUNJUK TAMBAHAN*\n${api.THIN}\n${petunjuk(entry)}\n🔤 ${norm(entry.name).length} huruf, diawali huruf *${entry.name[0].toUpperCase()}*\n⏱️ Sisa waktu ${Math.round((TIME_MS - HINT_AT_MS) / 1000)} detik` })
    }, HINT_AT_MS)
    g.t2 = setTimeout(() => {
      if (games.get(jid) !== g) return
      clearGame(jid)
      say(jid, { text: `⌛ *WAKTU HABIS*\n${api.THIN}\nJawabannya: ${show(entry)}\n${lagi}` })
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
    rec.wallet = Math.min(api.WALLET_MAX, before + wallet)
    const r = api.level?.addXp(key, xp)
    api.userSave()
    return { wallet: rec.wallet - before, xp: r?.gained || 0, levelUp: r?.levelUp || null, rec }
  }

  async function run(c) {
    const { isGroup, jid, arg, reply } = c
    if (!isGroup) return reply(`❌ *${cmd}* hanya bisa dimainkan di grup.`)
    const sub = arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'menyerah' || sub === 'skip') {
      const g = clearGame(jid)
      if (!g) return reply(`ℹ️ Tidak ada soal ${label} yang sedang berjalan.`)
      return reply(`🏳️ *MENYERAH*\n${api.THIN}\nJawabannya: ${show(g.entry)}\n${lagi}`)
    }
    const cur = games.get(jid)
    if (cur) {
      const sisa = Math.max(1, Math.ceil((TIME_MS - (Date.now() - cur.started)) / 1000))
      return reply(`${icon} Masih ada soal berjalan!\n${soal(cur.entry)}\n⏱️ Sisa ${sisa} detik. Jawab langsung di chat, atau *${cmd} nyerah*.`)
    }
    const wait = NEXT_DELAY_MS - (Date.now() - (lastEnd.get(jid) || 0))
    if (wait > 0) return reply(`⏳ Tunggu ${Math.ceil(wait / 1000)} detik lagi untuk soal baru.`)
    if (api.quiz) {
      const q = api.quiz.tryStart(jid, name)
      if (!q.ok) return reply(`⏳ Grup ini masih bermain *${q.game}*. Selesaikan dulu sebelum *${cmd}*.`)
    }
    const g = startGame(jid)
    api.log(`${icon} ${name} dimulai di ${jid}: ${g.entry.name}`)
    return reply(`${icon} *${judul}*\n${api.THIN}\n${soal(g.entry)}\n\n⏱️ Waktu ${TIME_MS / 1000} detik. ${cara || 'Jawab langsung di chat, tanpa perintah!'}\n🎁 Hadiah: ${api.rp(wallet)} + ${xp} XP (perlu .daftar)`)
  }

  async function onText(c) {
    if (!c.isGroup) return false
    const g = games.get(c.jid)
    if (!g) return false
    if (c.text.length > MAX_GUESS_LEN) return false
    const guess = norm(c.text)
    if (!guess || !g.entry.names.some((n) => norm(n) === guess)) return false
    if (!clearGame(c.jid)) return false // sinkron sebelum await apa pun: hanya penjawab pertama yang menang
    let key = null
    try { const me = await api.playerSelf(c); key = me.key } catch (e) { api.log(`⚠️ ${name}: identitas pemenang gagal (${String(e.message).split('\n')[0]})`) }
    const rw = giveReward(key)
    const winner = c.msg.key.participant || c.msg.key.remoteJid
    let t = `🎉 *BENAR!*\n${api.THIN}\n@${api.num(winner)} menjawab ${show(g.entry)}`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += `\n${rw.note}`
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    t += `\n\n${lagi}`
    api.log(`${icon} ${name} dijawab ${key || winner}: ${g.entry.name}`)
    await c.send({ text: t, mentions: [winner] }, { quoted: c.msg })
    return true
  }

  return {
    name,
    menuOrder,
    menuGroup: '🧠 Kuis berhadiah (grup)',
    menus: {
      game: `▸ *${cmd}* — ${label}, 60 dtk, ${api.rp(wallet)} + ${xp} XP`,
    },
    cmds: [cmd],
    run,
    onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { ENTRIES: entries, norm, games, nextEntry },
  }
}

// Baca bank soal teks: satu baris `nama;alias1;alias2|kolom2|kolom3...`; baris kosong dan `#` diabaikan.
// Mengembalikan [{ name, names, f: [kolom2, kolom3, ...] }]. Baris tanpa nama atau tanpa kolom wajib dilewati.
function bacaBank(raw, kolom) {
  const out = []
  for (const l of raw.split('\n').map((s) => s.trim())) {
    if (!l || l.startsWith('#')) continue
    const [rawNames, ...f] = l.split('|')
    const names = rawNames.split(';').map((s) => s.trim()).filter(Boolean)
    if (!names.length || f.length < kolom || f.slice(0, kolom).some((x) => !x.trim())) continue
    out.push({ name: names[0], names, f: f.map((x) => x.trim()) })
  }
  return out
}

module.exports = { buatKuisBank, bacaBank, norm }
