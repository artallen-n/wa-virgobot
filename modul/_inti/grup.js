// modul/_inti/grup.js — helper admin grup dan sambutan member baru.
// Di-require langsung oleh virgobot.js (bukan modul perintah). core.X = fungsi/variabel milik file lain, dibaca saat dipakai.

const { buatKartuSambut } = require('./kartusambut')

module.exports = (core) => {
const { REPLY_DELAY_MAX, REPLY_DELAY_MIN, fs, loadConf, log, num, rand, sleep } = core
// ===== Helper admin grup =====
const GROUP_ONLY_TEXT = 'ℹ️ Perintah ini hanya untuk grup.'
const GROUP_CMDS = ['.infogc', '.getppgc', '.hidetag', '.kick', '.setppgc', '.setnamagc', '.setdeskripsigc', '.sambutmember']

// ID peserta bisa berupa nomor (PN) atau LID, jadi semua variasinya dicocokkan
const participantNums = (p) => [p?.id, p?.phoneNumber, p?.lid, p?.jid].filter(Boolean).map((j) => num(j))
const findParticipant = (meta, ids) => {
  const want = ids.filter(Boolean).map((j) => num(j)).filter(Boolean)
  return (meta.participants || []).find((p) => participantNums(p).some((n) => want.includes(n)))
}
const isAdminP = (p) => !!(p && (p.admin === 'admin' || p.admin === 'superadmin'))
const senderIds = (msg) => [msg.key.participant, msg.key.participantAlt]
const botIds = (sock) => [sock.user?.id, sock.user?.lid]
// Cache data grup 5 menit supaya tidak kena rate-overlimit. Permintaan yang bersamaan memakai satu query,
// yang gagal tidak disimpan. Dibuang saat grup/anggota berubah dan saat tersambung ulang (virgobot.js).
const META_TTL_MS = 5 * 60 * 1000
const metaCache = new Map()
const getMeta = (sock, jid) => {
  const c = metaCache.get(jid)
  if (c && Date.now() < c.exp) return c.p
  const p = core.withTimeout(sock.groupMetadata(jid), 10000, 'Ambil data grup')
  metaCache.set(jid, { p, exp: Date.now() + META_TTL_MS })
  p.catch(() => { if (metaCache.get(jid)?.p === p) metaCache.delete(jid) })
  return p
}
const lupakanMeta = (jid) => { if (jid) metaCache.delete(jid); else metaCache.clear() }
const rawArg = (text, first) => text.trim().slice(first.length).trim() // baris baru tetap utuh

// ===== Sambutan member baru =====
const WELCOME_IMAGE_CANDIDATES = ['./sambutmember.jpg', './sambutmember.png']
const WELCOME_MAX_PER_EVENT = 5
const getWelcome = (conf, jid) => ({ status: 'nonaktif', pesanCustom: '', ...(conf.sambutMember || {})[jid] })

// Foto profil member baru (null kalau disembunyikan / tidak ada / gagal)
async function getMemberPp(sock, p) {
  const ids = [...new Set([p?.id, p?.phoneNumber, p?.lid, p?.jid].filter(Boolean))]
  for (const id of ids) {
    try {
      const url = await core.withTimeout(sock.profilePictureUrl(id, 'image'), 8000, 'Ambil foto profil')
      if (!url) continue
      const buf = await core.withTimeout(core.fetchImageBuffer(url), 10000, 'Unduh foto profil')
      if (buf && buf.length > 1000) return buf
    } catch (e) { log(`⚠️ Foto profil ${num(id)} tidak bisa diambil: ${String(e.message).split('\n')[0]}`) }
  }
  return null
}

// Kandidat nama member baru, urut prioritas. Event "member masuk" sering tidak membawa nama,
// jadi dicari juga dari pesan yang pernah terlihat dan akun .daftar; terakhir nomor HP (LID bukan nomor).
function namaMember(p) {
  const nums = participantNums(p)
  let akun = ''
  try { akun = core.userData[core.userFind(nums)]?.nama } catch (e) { log(`⚠️ Sambutan: ${e.message}`) }
  const pn = [p.phoneNumber, p.id, p.jid].find((j) => String(j || '').endsWith('@s.whatsapp.net'))
  return [p.notify, p.name, p.verifiedName, ...nums.map((n) => core.pushNames.get(n)), akun, pn && `+${num(pn)}`]
}

async function welcomeMembers(sock, update) {
  const { id: jid, action, participants } = update || {}
  if (action !== 'add' || !jid) return
  const conf = loadConf()
  if (conf.privateBot) return
  if (!conf.groups.includes(jid)) return
  const set = getWelcome(conf, jid)
  if (set.status !== 'aktif') return
  const bots = botIds(sock).filter(Boolean).map((j) => num(j))
  // Baileys versi lama mengirim string, versi baru mengirim objek
  const joined = (participants || [])
    .map((p) => (typeof p === 'string' ? { id: p } : p))
    .filter((p) => p?.id && !participantNums(p).some((n) => bots.includes(n)))
    .slice(0, WELCOME_MAX_PER_EVENT)
  if (!joined.length) return
  let groupName = 'grup ini'
  try { groupName = (await getMeta(sock, jid)).subject || groupName } catch (e) { log(`⚠️ Sambutan: ${e.message}`) }
  for (const p of joined) {
    try {
      const body = `🌠 Selamat datang di ${groupName}, @${num(p.id)}! 🌠\n${core.LINE}` +
        (set.pesanCustom ? `\n${set.pesanCustom}` : '')
      await sleep(rand(REPLY_DELAY_MIN, REPLY_DELAY_MAX))
      let image = null
      const imgPath = WELCOME_IMAGE_CANDIDATES.find((f) => fs.existsSync(f))
      if (imgPath) try { image = fs.readFileSync(imgPath) } catch {}
      const pp = await getMemberPp(sock, p)
      if (set.gambar === 'pp' && pp) image = pp
      else {
        // Gagal menggambar (mis. npm install belum dijalankan): gambar polos / teks tetap terkirim
        try { image = await buatKartuSambut({ latar: image, foto: pp, nama: namaMember(p), bot: core.BOT_NAME }) }
        catch (e) { log(`⚠️ Sambutan: kartu gambar gagal: ${e.message.split('\n')[0]}`) }
      }
      await sock.sendMessage(jid, image ? { image, caption: body, mentions: [p.id] } : { text: body, mentions: [p.id] })
      log(`👋 Sambutan terkirim di ${jid}`)
    } catch (e) { log(`❌ Sambutan gagal: ${e.message.split('\n')[0]}`) }
  }
}

return { GROUP_ONLY_TEXT, GROUP_CMDS, participantNums, findParticipant, isAdminP, senderIds, botIds, getMeta, lupakanMeta, rawArg, getWelcome, welcomeMembers }
}
