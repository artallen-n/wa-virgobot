// modul/_inti/keamanan.js — blacklist, whitelist chat pribadi, dan penjaga antilink/antitelepon.
// Di-require langsung oleh virgobot.js (bukan modul perintah). core.X = fungsi/variabel milik file lain, dibaca saat dipakai.

module.exports = (core) => {
const { loadConf, num } = core
// ===== Blacklist =====
// Disimpan di config.json (field "blacklist"), di-cache di memori supaya
// tidak membaca file setiap ada pesan masuk.
let blSet = new Set()
const setBlacklist = (arr) => {
  blSet = new Set((arr || []).map((x) => String(x).replace(/\D/g, '')).filter(Boolean))
}
setBlacklist(loadConf().blacklist)

const isBlacklisted = (jids) =>
  jids.some((j) => j && !j.endsWith('@g.us') && blSet.has(num(j)))

// ===== Whitelist chat pribadi (.whitelist) =====
// Disimpan di config.json: "whitelistOn" (true/false) dan "whitelist" ([{ nomor, ids }]).
// ids = semua ID orang itu (nomor telepon dan LID), karena WhatsApp bisa mengirim salah satunya saja.
// Di-cache di memori (seperti blacklist), jadi config.json yang rusak di tengah jalan tidak membuka kunci.
// Hanya berlaku di chat pribadi; grup tetap diatur .aktif. Blacklist dicek lebih dulu (di virgobot.js), jadi tetap menang.
const wlDigits = (x) => String(x || '').replace(/\D/g, '')
let wlOn = false
let wlList = []
{
  const c = core.loadConf()
  wlOn = c.whitelistOn === true
  wlList = (Array.isArray(c.whitelist) ? c.whitelist : [])
    .map((e) => ({ nomor: wlDigits(e?.nomor), ids: [...new Set([e?.nomor, ...(Array.isArray(e?.ids) ? e.ids : [])].map(wlDigits).filter(Boolean))] }))
    .filter((e) => e.nomor)
}
function wlSave() {
  const c = core.loadConf()
  c.whitelistOn = wlOn
  c.whitelist = wlList
  core.saveConf(c)
}
const wlFind = (ids = []) => wlList.find((e) => e.ids.some((n) => ids.includes(n)))
const wlIsOwner = (ids) => ids.some((n) => core.OWNER_IDS.includes(n) || core.ownerAliasSet.has(n) || core.testAliasSet.has(n))

// Cari pasangan nomor <-> LID lewat Baileys. Gagal/tidak ketemu = '' (tidak pernah melempar galat).
async function wlLookup(sock, fn, jid) {
  try {
    const lm = sock?.signalRepository?.lidMapping
    if (!lm || typeof lm[fn] !== 'function') return ''
    const found = await core.withTimeout(lm[fn](jid), 5000, 'Cari LID')
    return found ? num(found) : ''
  } catch { return '' }
}

// Lengkapi ID seseorang dari satu angka (nomor telepon atau LID). Dipakai .whitelist / .unwhitelist.
async function wlResolve(sock, n, isLid) {
  const pn = await wlLookup(sock, 'getPNForLID', `${n}@lid`)
  if (pn) return { nomor: pn, ids: [...new Set([pn, n])] }
  const lid = isLid ? '' : await wlLookup(sock, 'getLIDForPN', `${n}@s.whatsapp.net`)
  return { nomor: n, ids: [...new Set([n, lid].filter(Boolean))] }
}

// true = chat pribadi ini boleh diproses. Kalau ada galat tak terduga, pemanggil menganggapnya TIDAK boleh.
async function wlAllowed(sock, msg) {
  if (!wlOn) return true
  const k = msg.key
  const jids = [k.participant, k.participantAlt, k.remoteJid, k.remoteJidAlt]
    .filter((j) => j && /@(s\.whatsapp\.net|lid|hosted|hosted\.lid)$/.test(j))
  const ids = [...new Set(jids.map(num).filter(Boolean))]
  if (wlIsOwner(ids)) return true
  let entry = wlFind(ids)
  if (!entry) {
    for (const j of jids) {
      let other = ''
      if (j.endsWith('@lid')) other = await wlLookup(sock, 'getPNForLID', j)
      // nomor -> LID hanya perlu kalau ada entri yang belum diketahui nomornya (ditambahkan sebagai LID saja)
      else if (wlList.some((e) => e.ids.length === 1)) other = await wlLookup(sock, 'getLIDForPN', j)
      if (other && !ids.includes(other)) ids.push(other)
    }
    if (wlIsOwner(ids)) return true
    entry = wlFind(ids)
  }
  if (!entry) return false
  const baru = ids.filter((n) => !entry.ids.includes(n))
  if (baru.length) {
    entry.ids.push(...baru)
    try { wlSave() } catch (e) { core.log(`⚠️ .whitelist: ID baru belum tersimpan: ${e.message}`) }
  }
  return true
}

const whitelist = {
  get on() { return wlOn },
  list: () => wlList.map((e) => ({ nomor: e.nomor, ids: [...e.ids] })),
  has: (ids) => !!wlFind(ids), // dipakai .blacklist: yang terdaftar harus di-unwhitelist dulu
  setOn(v) { wlOn = !!v; wlSave() },
  // false = sudah ada di daftar (ID-nya tetap digabung)
  add({ nomor, ids }) {
    const lama = wlFind(ids)
    if (lama) lama.ids = [...new Set([...lama.ids, ...ids])]
    else wlList.push({ nomor, ids: [...ids] })
    wlSave()
    return !lama
  },
  // false = tidak ada di daftar
  remove(ids) {
    const n = wlList.length
    wlList = wlList.filter((e) => !e.ids.some((x) => ids.includes(x)))
    if (wlList.length === n) return false
    wlSave()
    return true
  },
  resolve: wlResolve,
  allowed: wlAllowed,
}

// Rapikan input nomor: buang simbol, 08xxx jadi 628xxx, panjang 8-20 digit.
function normNum(x) {
  let d = String(x).replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  return d.length >= 8 && d.length <= 20 ? d : ''
}

// Ambil target dari teks perintah, lalu dari tag (@), lalu dari pesan yang di-reply.
function collectTargets(arg, ctx) {
  const out = []
  const add = (x) => { const n = normNum(x); if (n && !out.includes(n)) out.push(n) }
  for (const tok of arg.split(/[\s,;]+/)) if (tok) add(tok)
  if (!out.length) for (const j of ctx?.mentionedJid || []) add(num(j))
  if (!out.length && ctx?.participant) add(num(ctx.participant))
  return out
}

// Salinan stiker masuk yang punya audio, disimpan per ID pesan.
// Dipakai saat stiker itu di-reply, karena quote WhatsApp bisa tidak membawa audio.
const incomingStickers = new Map()
function rememberIncomingSticker(msg) {
  const im = msg.message?.ephemeralMessage?.message || msg.message
  if (!im?.stickerMessage?.audioMessage) return
  incomingStickers.set(msg.key.id, { key: msg.key, message: { stickerMessage: im.stickerMessage } })
  if (incomingStickers.size > 400) incomingStickers.delete(incomingStickers.keys().next().value)
}

// ===== Helper .antilink =====
// Deteksi tautan ketat: skema apa pun (http/https/ftp/wa/...), "www.", dan domain polos
// termasuk TLD pendek seperti j.co, bit.ly, serta subdomain seperti teio.my.id.
// Nama file yang berdiri sendiri (data.json, sticker.webp) dikecualikan agar tidak salah hapus.
const SCHEME_RE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s<>"'`]+/i
const WWW_RE = /\bwww\.[^\s<>"'`]+/i
// Titik/strip/garis bawah di depan domain (.situs.com) tidak meloloskan link; yang menempel setelah huruf, angka, atau @ (email) tetap dilewati.
const DOMAIN_RE = /(?<![a-z0-9@][._-]{0,8})(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?![a-z0-9_-])(?::\d{1,5})?(?:\/[^\s<>"'`]*)?/gi

// Ekstensi file yang sering muncul di chat; jangan dianggap domain bila berdiri sendiri.
const FILE_EXT = new Set([
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'json5', 'txt', 'md', 'markdown',
  'html', 'htm', 'css', 'scss', 'sass', 'less', 'xml', 'yml', 'yaml', 'toml',
  'ini', 'cfg', 'conf', 'log', 'csv', 'tsv', 'pdf', 'doc', 'docx', 'xls', 'xlsx',
  'ppt', 'pptx', 'zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz',
  'exe', 'msi', 'apk', 'ipa', 'dmg', 'iso', 'bat', 'cmd', 'ps1', 'sh',
  'py', 'rb', 'php', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'rs', 'swift', 'kt', 'sql',
  'db', 'sqlite', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico',
  'tif', 'tiff', 'heic', 'avif', 'mp3', 'mp4', 'm4a', 'wav', 'ogg', 'opus',
  'flac', 'aac', 'webm', 'mkv', 'avi', 'mov', 'wmv', 'flv', '3gp',
  'ttf', 'otf', 'woff', 'woff2', 'eot', 'wasm', 'map', 'lock', 'env',
  'gitignore', 'npmrc', 'editorconfig', 'tmp', 'bak', 'old',
])

// Rapikan teks sebelum dicek: buang karakter tak terlihat dan kenali penyamaran link sederhana.
const normalizeLinkText = (t) => String(t || '')
  .replace(/[\u200B-\u200D\uFEFF]/g, '')
  .replace(/\s*[\[(]\s*(?:dot|titik)\s*[\])]\s*/gi, '.')
  .replace(/\s*[\[(]\s*\.\s*[\])]\s*/g, '.')

const cleanUrlToken = (s) => String(s).replace(/^[('"`<\[]+/, '').replace(/[.,!?;:'")\]}>]+$/, '')

function hasLink(t) {
  const text = normalizeLinkText(t)
  if (SCHEME_RE.test(text) || WWW_RE.test(text)) return true
  DOMAIN_RE.lastIndex = 0
  let m
  while ((m = DOMAIN_RE.exec(text))) {
    const token = cleanUrlToken(m[0])
    if (!token) continue
    // Ada path/query/fragmen = tautan, apa pun TLD-nya.
    if (/[/?#]/.test(token)) return true
    const host = token.split(':', 1)[0].toLowerCase()
    const labels = host.split('.')
    const tld = labels[labels.length - 1]
    // Subdomain (teio.my.id, chat.whatsapp.com) dianggap tautan,
    // kecuali semuanya ekstensi file (file.tar.gz).
    if (labels.length > 2) {
      if (!labels.slice(1).every((x) => FILE_EXT.has(x))) return true
      continue
    }
    // Satu label + ekstensi file umum (data.json, sticker.webp) bukan tautan.
    if (FILE_EXT.has(tld)) continue
    return true
  }
  return false
}

// Perintah sah yang memang memakai tautan (mis. .dl <link YouTube>) tidak dihapus antilink.
// Hanya perintah asli (alias sudah diterjemahkan handle()) dan tautan yang benar-benar dipakai perintah itu;
// pesan seperti ".situs.com" tetap terdeteksi karena bukan perintah.
const LINK_CMDS = new Set(['.dl', '.dla', '.play', '.spotify', '.ig', '.yt', '.tt', '.fb', '.x', '.nnd', '.pin', '.pixiv', '.danbooru', '.gelbooru', '.tg', '.tgzip', '.tambahkegrup'])
function commandWithAllowedLink(cmd, text) {
  if (!LINK_CMDS.has(cmd)) return false
  const t = String(text || '')
  if (cmd === '.tambahkegrup') return /(?:https?:\/\/)?chat\.whatsapp\.com\/(?:invite\/)?[0-9A-Za-z_-]{10,}/i.test(t)
  return /https?:\/\/\S+/i.test(t)
}

// .antilink: pesan berisi link dari member biasa dihapus tanpa balasan (owner, admin, dan bot dikecualikan).
// Mengembalikan true kalau pesan dihapus, supaya handle() berhenti memprosesnya.
async function antilinkGuard(sock, msg, { jid, from, text, isOwner, conf, cmd }) {
  if (isOwner || msg.key.fromMe || !(conf.antiLink || []).includes(jid)) return false
  if (commandWithAllowedLink(cmd, text) || !hasLink(text)) return false
  try {
    if (!core.isAdminP(core.findParticipant(await core.getMeta(sock, jid), core.senderIds(msg)))) {
      await sock.sendMessage(jid, { delete: msg.key })
      core.log(`🔗 .antilink: pesan dari ${from} dihapus`)
      return true
    }
  } catch (e) { core.log(`⚠️ .antilink: ${e.message.split('\n')[0]}`) }
  return false
}

// Tipe pesan yang bukan "pesan chat" (reaksi, protokol, dst.): tidak dihapus .bungkam dan tidak dihitung .antispam
const BUKAN_CHAT = new Set(['messageContextInfo', 'reactionMessage', 'encReactionMessage', 'protocolMessage', 'senderKeyDistributionMessage', 'pollUpdateMessage', 'keepInChatMessage', 'editedMessage'])
const tipePesan = (m) => Object.keys(m || {}).find((k) => !BUKAN_CHAT.has(k) && k !== 'messageContextInfo') || ''

// .bungkam: pesan dari orang yang dibungkam di grup ini dihapus otomatis (hukuman, tanpa balasan).
// Data di config.json: "bungkam" = { "<id grup>": [{ nomor, ids }] }, ids = nomor telepon + LID orang itu.
// Owner, bot sendiri, dan admin grup tidak pernah dihapus pesannya (admin = orang yang dipromosikan setelah dibungkam).
// Mengembalikan true kalau pesan dihapus, supaya handle() berhenti memprosesnya (perintahnya pun tidak jalan).
async function bungkamGuard(sock, msg, { jid, from, isOwner, conf, m }) {
  const daftar = conf.bungkam?.[jid]
  if (isOwner || msg.key.fromMe || !Array.isArray(daftar) || !daftar.length || !tipePesan(m)) return false
  const ids = core.senderIds(msg).filter(Boolean).map((j) => num(j))
  if (!daftar.some((e) => (Array.isArray(e?.ids) && e.ids.length ? e.ids : [e?.nomor]).some((n) => ids.includes(String(n))))) return false
  try {
    if (core.isAdminP(core.findParticipant(await core.getMeta(sock, jid), core.senderIds(msg)))) return false
    await sock.sendMessage(jid, { delete: msg.key })
    core.log(`🤐 .bungkam: pesan dari ${from} dihapus`)
    return true
  } catch (e) { core.log(`⚠️ .bungkam: ${String(e.message).split('\n')[0]}`) }
  return false
}

// .antispam: pesan yang sama berulang -> peringatan -> kick (grup) atau blokir kontak (chat pribadi).
// Grup diaktifkan per grup (config.json: "antiSpam" = [id grup]); chat pribadi memakai satu sakelar global
// (config.json: "antiSpamPribadi" = true, hanya owner yang bisa menyalakan) karena chat pribadi hanya berisi
// bot dan satu orang, jadi setelan per chat tidak ada gunanya.
// Batas dari pengaturan.ini bagian [antispam]. State hanya di memori (hilang saat bot restart).
// Admin grup dan owner tidak dihitung. Admin baru dicek (getMeta, jaringan) SETELAH ambang terlewati, jadi pesan biasa murah.
const spamState = new Map() // "<chat>|<pengirim>" -> { items: [{ k, t }], v, last, seen, kickedAt, adminAt, admin }
let spamSweepAt = 0

// Kunci "pesan yang sama": teks (huruf besar/kecil + spasi berlebih diabaikan) atau hash file untuk stiker/gambar/video/audio.
function kunciPesan(m, text) {
  const tipe = tipePesan(m)
  if (!tipe) return ''
  const media = m[tipe]
  if (['stickerMessage', 'imageMessage', 'videoMessage', 'audioMessage'].includes(tipe)) {
    const sha = media?.fileSha256 ? Buffer.from(media.fileSha256).toString('base64') : ''
    if (!sha) return ''
    return `${tipe}:${sha}:${String(text || '').trim().toLowerCase().replace(/\s+/g, ' ')}`
  }
  const t = String(text || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return t ? `teks:${t}` : ''
}

// ID pengirim untuk .antispam. Di grup: participant/participantAlt. Di chat pribadi keduanya kosong,
// jadi remoteJid/remoteJidAlt yang dipakai (bisa nomor telepon atau LID).
function pengirimIds(msg, grup) {
  const ids = core.senderIds(msg).filter(Boolean)
  if (!grup) ids.push(...[msg.key.remoteJid, msg.key.remoteJidAlt].filter(Boolean))
  return [...new Set(ids)]
}

// JID yang diblokir di chat pribadi. Blokir WhatsApp memakai nomor telepon, jadi utamakan @s.whatsapp.net;
// kalau pesan hanya membawa LID, nomornya dicari lewat pemetaan Baileys (sama seperti .whitelist).
// Gagal mencari = blokir jid apa adanya.
async function idBlokir(sock, msg, jid) {
  const kandidat = [msg.key.remoteJid, msg.key.remoteJidAlt, msg.key.participant, msg.key.participantAlt, jid].filter(Boolean)
  const pn = kandidat.find((j) => String(j).endsWith('@s.whatsapp.net'))
  if (pn) return pn
  try {
    const r = await wlResolve(sock, num(jid), String(jid).endsWith('@lid'))
    if (r?.nomor && r.nomor !== num(jid)) return `${r.nomor}@s.whatsapp.net`
  } catch {}
  return jid
}

async function antispamGuard(sock, msg, { jid, from, isOwner, conf, m, text, isGroup }) {
  if (isOwner || msg.key.fromMe) return false
  const grup = typeof isGroup === 'boolean' ? isGroup : String(jid).endsWith('@g.us')
  if (grup ? !(conf.antiSpam || []).includes(jid) : conf.antiSpamPribadi !== true) return false
  const key = kunciPesan(m, text)
  if (!key) return false
  const v = core.PENGATURAN.v
  const now = Date.now()
  const jendela = v.antispam_jendela_detik * 1000
  const lupa = v.antispam_reset_menit * 60000

  // Sapu state yang sudah lama tidak dipakai (tanpa timer)
  if (now - spamSweepAt > 60000) {
    spamSweepAt = now
    for (const [k, s] of spamState) if (now - s.seen > Math.max(lupa, 60000)) spamState.delete(k)
  }

  const pengirim = pengirimIds(msg, grup)[0]
  if (!pengirim) return false
  const uk = `${jid}|${num(pengirim)}`
  let s = spamState.get(uk)
  if (!s) { s = { items: [], v: 0, last: 0, seen: now, kickedAt: 0, adminAt: 0, admin: false }; spamState.set(uk, s) }
  s.seen = now
  // Baru saja dikeluarkan/diblokir: pesan susulan yang masih dalam perjalanan ditelan tanpa peringatan baru
  if (s.kickedAt && now - s.kickedAt < 60000) return true
  if (s.v > 0 && now - s.last > lupa) s.v = 0
  s.items = s.items.filter((i) => now - i.t <= jendela)
  s.items.push({ k: key, t: now })
  if (s.items.filter((i) => i.k === key).length <= v.antispam_batas_sama) return false

  // Terdeteksi spam. Di grup, admin grup dibebaskan (hasil cek disimpan 30 dtk supaya tidak memanggil jaringan tiap pesan).
  // Chat pribadi tidak punya admin, jadi tidak ada panggilan jaringan di sini.
  if (grup) {
    if (now - s.adminAt > 30000) {
      try {
        s.admin = core.isAdminP(core.findParticipant(await core.getMeta(sock, jid), core.senderIds(msg)))
        s.adminAt = Date.now()
      } catch (e) { core.log(`⚠️ .antispam: ${String(e.message).split('\n')[0]}`); return false }
    }
    if (s.admin) { s.items = []; return false }
    // Selama menunggu cek admin, pesan lain dari orang ini bisa sudah memicu kick: jangan beri peringatan/kick ganda
    if (s.kickedAt && Date.now() - s.kickedAt < 60000) return true
  }

  // Hitung pelanggaran dan putuskan tindakan secara sinkron (tanpa await di antaranya)
  s.v++
  s.last = Date.now()
  const ke = s.v
  const warnMaks = Math.min(v.antispam_warn_kali, v.antispam_kick_pesan - 1)
  const kick = ke >= v.antispam_kick_pesan
  const warn = !kick && ke <= warnMaks
  const label = `@${num(pengirim)}`
  const kirim = (t) => sock.sendMessage(jid, grup ? { text: t, mentions: [pengirim] } : { text: t }, { quoted: msg }).catch((e) => core.log(`⚠️ .antispam: kirim gagal: ${String(e.message).split('\n')[0]}`))

  if (warn) {
    core.log(`🚨 .antispam: peringatan ${ke}/${warnMaks} untuk ${from}${grup ? '' : ' (pribadi)'}`)
    await kirim(grup
      ? `⚠️ ${label}, terdeteksi *spam* (pesan yang sama dikirim berulang).\nPeringatan *${ke}/${warnMaks}*. Kalau diteruskan kamu akan dikeluarkan dari grup.`
      : `⚠️ Terdeteksi *spam* (pesan yang sama dikirim berulang).\nPeringatan *${ke}/${warnMaks}*. Kalau diteruskan kontakmu akan diblokir bot.`)
    return true
  }
  if (!kick) return true // antara peringatan terakhir dan kick: pesan spam didiamkan

  // Tindakan. Hitungan direset dulu supaya pesan susulan tidak memicu tindakan ganda.
  s.v = 0; s.items = []; s.kickedAt = Date.now()

  // Chat pribadi: bukan kick, tetapi kontaknya diblokir supaya pesannya berhenti masuk.
  if (!grup) {
    await kirim('🚫 Kamu *diblokir* oleh bot karena spam (pesan yang sama dikirim berulang).')
    try {
      const target = await idBlokir(sock, msg, jid)
      await sock.updateBlockStatus(target, 'block')
      core.log(`🚫 .antispam: ${from} diblokir karena spam di chat pribadi`)
    } catch (e) {
      s.kickedAt = 0
      core.log(`❌ .antispam: gagal memblokir ${from}: ${String(e.message).split('\n')[0]}`)
      const owner = (core.OWNER_IDS || [])[0]
      if (owner && core.canNotify(`antispam-blokir:${jid}`, 300000)) {
        await sock.sendMessage(`${owner}@s.whatsapp.net`, { text: `⚠️ .antispam gagal memblokir ${from} yang spam di chat pribadi. Blokir manual dari WhatsApp.` })
          .catch(() => {})
      }
    }
    return true
  }

  // Kick (grup).
  try {
    const meta = await core.getMeta(sock, jid)
    const p = core.findParticipant(meta, core.senderIds(msg))
    if (!core.isAdminP(core.findParticipant(meta, core.botIds(sock)))) {
      s.kickedAt = 0
      core.log(`⚠️ .antispam: ${from} seharusnya dikeluarkan, tetapi bot bukan admin grup`)
      if (core.canNotify(`antispam-bukanadmin:${jid}`, 300000)) await kirim(`🚨 ${label} terus spam, tetapi bot belum jadi admin grup sehingga tidak bisa mengeluarkannya.`)
      return true
    }
    const target = p?.id || pengirim
    const res = await sock.groupParticipantsUpdate(jid, [target], 'remove')
    const status = res?.[0]?.status
    if (status && String(status) !== '200') throw new Error(`ditolak WhatsApp (kode ${status})`)
    core.log(`🚪 .antispam: ${from} dikeluarkan karena spam`)
    await sock.sendMessage(jid, { text: `🚪 ${label} dikeluarkan dari grup karena spam.`, mentions: [target] })
      .catch((e) => core.log(`⚠️ .antispam: kirim gagal: ${String(e.message).split('\n')[0]}`))
  } catch (e) {
    s.kickedAt = 0
    core.log(`❌ .antispam: gagal mengeluarkan ${from}: ${String(e.message).split('\n')[0]}`)
  }
  return true
}

// .antitlp: tolak telepon dan video call masuk
async function antiTeleponOnCall(sock, calls) {
  if (core.loadConf().antiTelepon !== true) return
  for (const call of calls) {
    if (call.status !== 'offer') continue
    try {
      await sock.rejectCall(call.id, call.from)
      core.log(`📵 ${call.isVideo ? 'Video call' : 'Telepon'} dari ${num(call.from)} ditolak`)
    } catch (e) { core.log(`⚠️ .antitlp: ${e.message}`) }
  }
}

return { antilinkGuard, bungkamGuard, antispamGuard, antiTeleponOnCall, setBlacklist, isBlacklisted, normNum, collectTargets, incomingStickers, rememberIncomingSticker, hasLink, whitelist }
}
