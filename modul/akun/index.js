// modul/akun/index.js — dipindahkan dari virgobot.js. Data & mesin permainan tetap di file utama (api.core).
const { aliasTeks } = require('../_inti/alias')
const limit = require('../_inti/limitharian')
const { buatKartuProfil } = require('./kartu')
const { nomorKartu } = require('./skin')
const postingan = require('./postingan')
module.exports = (api) => {
const core = api.core

const RESET_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000 // .resetakun: sekali per 7 hari per akun

const profileText = (rec, dead, isOwnerRole, key) =>
  {
  const { THIN, bankLoanState, pinjolState, rp } = core
  const j = key ? core.judolGet(key) : null
  const totalSpin = Math.max(0, Math.floor(Number(j?.totalSpin) || 0))
  // Utang gabungan bank + pinjol (hanya baca keadaan saat ini, tanpa auto-debet).
  const utangBank = j?.bank?.pinjaman?.aktif ? Math.max(0, bankLoanState(j.bank.pinjaman).tagihan) : 0
  const utangPinjol = j?.pinjol?.aktif ? Math.max(0, pinjolState(j.pinjol).tagihan) : 0
  const utang = utangBank + utangPinjol
  const utangLine = utang > 0
    ? `💳 Utang: ${rp(utang)}${utangBank && utangPinjol ? ` (bank ${rp(utangBank)} + pinjol ${rp(utangPinjol)})` : utangBank ? ' (bank)' : ' (pinjol)'}\n`
    : ''
  return `👤 *PROFIL*\n${THIN}\n📛 Username: ${rec.nama || 'Pengguna'}\n⚧️ Gender: ${rec.gender}\n🎖️ Role: ${isOwnerRole ? 'Owner' : 'Anggota'}\n💰 Wallet: ${rp(rec.wallet)}\n📈 Level: ${rec.level | 0} (${Math.floor(Number(rec.xp) || 0)} XP)\n` +
  utangLine +
  (totalSpin > 0 ? `🎰 Main slot: ${totalSpin} kali\n` : '') +
  (j?.sudahvasektomi ? '🩺 Vasektomi: Sudah\n' : '') +
  ((key && !dead && api.wallet?.profileLine(key)) ? `${api.wallet.profileLine(key)}\n` : '') + // streak .daily (modul wallet)
  ((key && api.gacha?.profileLine(key)) ? `${api.gacha.profileLine(key)}\n` : '') + // baris pajangan fumo (modul gacha)
  ((key && api.rpg?.profileLine(key)) ? `${api.rpg.profileLine(key)}\n` : '') + // baris Fumo RPG (modul rpg)
  ((key && api.medali?.profileLine(key)) ? `${api.medali.profileLine(key)}\n` : '') + // baris medali (modul medali)
  (dead ? '☠️ Status: *Almarhum*\n' : '') +
  `${THIN}\n📝 Bio:\n${rec.bio || 'Belum ada bio.'}`
}

// '6281234567890' -> '+62 812-3456-7890' (nomor negara lain: '+<nomor>')
function formatHp(n) {
  const d = String(n || '').replace(/\D/g, '')
  if (!d) return ''
  const m = d.match(/^62(\d{3})(\d{4})(\d+)$/)
  return m ? `+62 ${m[1]}-${m[2]}-${m[3]}` : `+${d}`
}

// Pemain yang daftar hanya dengan LID belum punya rec.nomor: tanya pemetaan LID -> nomor milik Baileys.
async function cariNomor(sock, rec) {
  if (rec.nomor) return rec.nomor
  for (const id of rec.ids) {
    try {
      const pn = await core.withTimeout(sock.signalRepository?.lidMapping?.getPNForLID(`${id}@lid`), 5000, 'Cari nomor')
      if (pn) return String(pn).split('@')[0].split(':')[0]
    } catch {}
  }
  return ''
}

// Isi kartu gambar .profile (tata letak di ./kartu.js). Sumber datanya sama dengan profileText.
function profileCardData(rec, dead, isOwnerRole, key, foto) {
  const { BOT_NAME, bankLoanState, pinjolState, rp } = core
  const j = key ? core.judolGet(key) : null
  const totalSpin = Math.max(0, Math.floor(Number(j?.totalSpin) || 0))
  const utangBank = j?.bank?.pinjaman?.aktif ? Math.max(0, bankLoanState(j.bank.pinjaman).tagihan) : 0
  const utangPinjol = j?.pinjol?.aktif ? Math.max(0, pinjolState(j.pinjol).tagihan) : 0
  // Baris modul lain berbentuk "emoji Label: isi" -> ambil isinya saja
  const nilaiBaris = (s) => (s ? String(s).slice(String(s).indexOf(': ') + 2) : '')
  const gender = String(rec.gender || '-')
  const info = [
    { ikon: gender === 'Cowok' ? 'gender-male' : gender === 'Cewek' ? 'gender-female' : 'gender-bigender', label: 'Gender', nilai: gender },
    { ikon: 'award', label: 'Role', nilai: isOwnerRole ? 'Owner' : 'Anggota' },
    { ikon: 'wallet', label: 'Wallet', nilai: rp(rec.wallet) },
  ]
  const streak = !dead && key ? nilaiBaris(api.wallet?.profileLine(key)) : ''
  if (streak) info.push({ ikon: 'flame', label: 'Streak Daily', nilai: streak })
  if (totalSpin > 0) info.push({ ikon: 'device-gamepad-2', label: 'Main slot', nilai: `${totalSpin} kali` })
  if (utangBank + utangPinjol > 0) {
    const asal = utangBank && utangPinjol ? 'bank + pinjol' : utangBank ? 'bank' : 'pinjol'
    info.push({ ikon: 'credit-card', label: `Utang (${asal})`, nilai: rp(utangBank + utangPinjol) })
  }
  const rpg = nilaiBaris(key && api.rpg?.profileLine(key)).replace(/🪙 (\d+)/, '$1 koin').replace(/ · Tim .*$/, '')
  if (rpg) info.push({ ikon: 'sword', label: 'Fumo RPG', nilai: rpg })
  if (j?.sudahvasektomi) info.push({ ikon: 'heartbeat', label: 'Vasektomi', nilai: 'Sudah' })
  const level = rec.level | 0
  const medali = nilaiBaris(key && api.medali?.profileLine(key))
  return {
    bot: BOT_NAME,
    nama: rec.nama || 'Pengguna',
    foto,
    mati: dead,
    skin: rec.skin || 'default',
    nomorKartu: nomorKartu(key),
    nomorHp: formatHp(rec.nomor), // hanya digambar skin cv
    level,
    xp: Math.floor(Number(rec.xp) || 0), // bukan `| 0`: XP di atas 2,1 miliar akan jadi minus
    xpAwal: api.level?.xpFor(level) ?? null,
    xpNaik: api.level?.xpFor(level + 1) ?? null,
    info,
    medali: medali ? medali.split(', ') : [],
    pajangan: nilaiBaris(key && api.gacha?.profileLine(key)).split(' | ').join(', '),
    bio: rec.bio || '',
    postingan: rec.skin === 'medsos' && key ? postingan.baca(key) : null,
  }
}

// Caption hanya melengkapi yang tidak tampil utuh di gambar (dipotong, atau berisi emoji/huruf yang tidak ada di font)
function profileCaption(data, terpotong) {
  const baris = [`👤 *Profil ${data.nama}*`]
  for (const { label, nilai } of terpotong.info) baris.push(`▸ ${label}: ${nilai}`)
  if (terpotong.medali) baris.push(`🎖️ Medali: ${data.medali.join(', ')}`)
  if (terpotong.pajangan) baris.push(`🧸 Plushie: ${data.pajangan}`)
  if (terpotong.bio) baris.push(`📝 Bio:\n${data.bio}`)
  return baris.join('\n')
}

async function fetchProfilePic(sock, jids) {
  const { fetchImageBuffer, withTimeout } = core
  for (const j of [...new Set(jids.filter(Boolean))].slice(0, 4)) {
    try {
      const url = await withTimeout(sock.profilePictureUrl(j, 'image'), 8000, 'Ambil foto profil')
      if (!url) continue
      return await withTimeout(fetchImageBuffer(url), 15000, 'Unduh foto profil')
    } catch {}
  }
  return null
}

function cleanBio(raw) {
  const lines = String(raw).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim())
  while (lines.length && !lines[0]) lines.shift()
  while (lines.length && !lines[lines.length - 1]) lines.pop()
  return lines.join('\n')
}

async function cmdDaftar(c) {
  const { DAFTAR_USAGE, GENDER_TEXT, gameAsk, normNum, playerWho, userData, userFind, userIndex } = core
  const { arg, msg, from, reply } = c
  const who = await playerWho(c)
  const have = userFind(who.ids)
  if (have) return reply(`ℹ️ Kamu sudah terdaftar sebagai *${userData[have].nama}*. Ketik *.profile* untuk melihat profilmu.`)
  const raw = String(arg || '').trim()
  let nomor = ''
  let namaCustom = ''
  if (raw) {
    // Argumen yang hanya berisi angka/simbol tetap diperlakukan sebagai nomor (perilaku lama).
    // Selain itu dianggap nickname custom, jadi .daftar <nomor> yang lama tidak berubah.
    if (/^[\d+()\s.-]+$/.test(raw)) {
      nomor = normNum(raw)
      if (!nomor) return reply(`❌ Nomor tidak valid.\n\n${DAFTAR_USAGE}`)
      if (who.phones.length && !who.phones.includes(nomor)) return reply('❌ Nomor yang kamu tulis tidak cocok dengan nomor WhatsApp kamu.\nTulis nomormu sendiri, atau ketik *.daftar* saja tanpa nomor.')
    } else {
      // karakter format WhatsApp (* ~ `) dibuang supaya nickname tidak merusak tampilan pesan bot
      namaCustom = raw.replace(/[\u0000-\u001f\u007f*~`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)
      if (!namaCustom) return reply(`❌ Nama tidak valid.\n\n${DAFTAR_USAGE}`)
    }
  }
  if (!nomor && who.phones.length) nomor = who.phones[0]
  if (nomor && userIndex.has(nomor)) return reply('❌ Nomor itu sudah terdaftar atas akun lain.')
  const nama = namaCustom || String(msg.pushName || '').trim().slice(0, 40) || `Pengguna ${(nomor || from).slice(-4)}`
  const ids = [...new Set([...who.ids, nomor].filter(Boolean))]
  return gameAsk(c, 'gender', { ids, nomor, nama, custom: !!namaCustom }, GENDER_TEXT)
}

async function cmdProfile(c) {
  const { NEED_DAFTAR, canNotify, findPlayerTarget, judolGet, log, pinjolSettle, pinjolTail, playerIsOwner, playerSelf, userData } = core
  const { sock, msg, m, arg, isOwner, from, send, reply } = c
  if (!isOwner && !canNotify(`profile:${from}`, 10000)) return
  const ctx = m.extendedTextMessage?.contextInfo
  const me = await playerSelf(c)
  const firstTok = arg.split(/\s+/).filter(Boolean)[0] || ''
  const t = await findPlayerTarget(c, firstTok.startsWith('@') ? '' : firstTok)
  let key, rec, jids = []
  if (t.error) return reply(t.error)
  if (t.none) {
    if (!me.key) return reply(NEED_DAFTAR)
    key = me.key; rec = me.rec
    jids = msg.key.fromMe ? [sock.user?.id, sock.user?.lid] : [msg.key.participant, msg.key.participantAlt, ...(c.isGroup ? [] : [msg.key.remoteJid, msg.key.remoteJidAlt])]
  } else {
    if (!t.key) return reply('❌ Pengguna itu belum terdaftar.')
    key = t.key; rec = userData[key]
    jids = [t.jid]
  }
  jids = jids.filter(Boolean).map((j) => String(j).replace(/:\d+@/, '@'))
  jids.push(...(rec.nomor ? [`${rec.nomor}@s.whatsapp.net`] : []), ...rec.ids.filter((id) => id !== rec.nomor).map((id) => `${id}@lid`))
  const own = !!me.key && key === me.key
  const pr = own ? pinjolSettle(key) : null // sebelum profileText supaya saldo yang tampil sudah setelah auto-debet
  const dead = !!judolGet(key)?.sudahmati
  const isOwnerRole = playerIsOwner(rec) || (!!t.none && isOwner)
  const tail = own ? pinjolTail(pr) : ''
  const pic = await fetchProfilePic(sock, jids)
  log(`👤 .profile ${rec.nama} (${key})${pic ? '' : ' tanpa foto'}`)
  try {
    const data = profileCardData(rec, dead, isOwnerRole, key, pic)
    if (rec.skin === 'cv') data.nomorHp = formatHp(await cariNomor(sock, rec) || (own ? me.who.phones[0] : ''))
    const { png, terpotong } = await buatKartuProfil(data)
    return await send({ image: png, caption: profileCaption(data, terpotong) + tail }, { quoted: msg })
  } catch (e) {
    // Gambar gagal (mis. npm install belum dijalankan): tetap balas versi teks
    log(`⚠️ .profile: kartu gambar gagal, kirim teks: ${e.message}`)
    const caption = profileText(rec, dead, isOwnerRole, key) + tail
    return send(pic ? { image: pic, caption } : { text: caption }, { quoted: msg })
  }
}

async function cmdSetbio(c) {
  const { BIO_MAX, BIO_MAX_LINES, NEED_DAFTAR, playerSelf, rawArg, userSave } = core
  const { text, first, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  const raw = rawArg(text, first)
  if (!raw) return reply(`✏️ Gunakan: *.setbio <teks>*\nMaksimal ${BIO_MAX} karakter dan ${BIO_MAX_LINES} baris.\nKetik *.setbio hapus* untuk mengosongkan bio.`)
  if (raw.toLowerCase() === 'hapus') {
    me.rec.bio = ''
    userSave()
    return reply('✅ Bio dihapus.')
  }
  const bio = cleanBio(raw)
  if (!bio) return reply('❌ Bio tidak boleh kosong.')
  if (bio.length > BIO_MAX) return reply(`❌ Bio terlalu panjang (${bio.length} karakter). Maksimal ${BIO_MAX}.`)
  if (bio.split('\n').length > BIO_MAX_LINES) return reply(`❌ Bio terlalu banyak baris. Maksimal ${BIO_MAX_LINES} baris.`)
  me.rec.bio = bio
  userSave()
  return reply('✅ Bio disimpan. Ketik *.profile* untuk melihatnya.')
}

async function cmdSetnama(c) {
  const { NEED_DAFTAR, playerSelf, rawArg, userSave } = core
  const { text, first, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  const raw = rawArg(text, first)
  if (!raw) return reply('📛 Gunakan: *.setnama <nama>*\nContoh: .setnama Budi Santoso\nMaksimal 40 karakter dalam satu baris.')
  const nama = raw.replace(/[\u0000-\u001f\u007f*~`]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!nama) return reply('❌ Nama tidak valid.')
  if (nama.length > 40) return reply(`❌ Nama terlalu panjang (${nama.length} karakter). Maksimal 40.`)
  if (nama === me.rec.nama) return reply(`ℹ️ Nama kamu sudah *${nama}*.`)
  const lama = me.rec.nama || 'Pengguna'
  me.rec.nama = nama
  me.rec.namaCustom = true // supaya tidak ditimpa nama WhatsApp di playerSelf
  userSave()
  return reply(`✅ Nama diganti dari *${lama}* menjadi *${nama}*.\nKetik *.profile* untuk melihatnya.`)
}

async function cmdSetgender(c) {
  const { GENDER_UBAH_TEXT, NEED_DAFTAR, gameAsk, playerSelf } = core
  const { reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  return gameAsk(c, 'gender', { ubah: true, key: me.key }, GENDER_UBAH_TEXT)
}

// ----- .resetakun: pemain mereset akunnya sendiri ke kondisi awal -----
// Alur: nama baru -> gender -> reset. Belum ada data yang diubah sebelum gender dipilih.
// Yang DIPERTAHANKAN: kunci/ID/nomor/tanggal daftar, jatah harian (limit_harian.json), AFK.
const resetSisa = (rec, now = Date.now()) => {
  const last = Math.min(Number(rec.resetAkun) || 0, now) // waktu di masa depan dianggap baru saja
  return last > 0 ? Math.max(0, last + RESET_COOLDOWN_MS - now) : 0
}
const resetTunggu = (ms) => {
  const menit = Math.max(1, Math.ceil(ms / 60000))
  const hari = Math.floor(menit / 1440)
  const jam = Math.floor((menit % 1440) / 60)
  return hari || jam ? `${hari} hari ${jam} jam` : `${menit} menit`
}

// Pesan penolakan, atau '' kalau boleh reset. Dicek di awal dan sekali lagi tepat sebelum reset dijalankan.
function resetDitolak(key) {
  const rec = core.userData[key]
  if (!rec) return '❌ Data pemain tidak ditemukan.'
  const sisa = resetSisa(rec)
  if (sisa) return `⏳ Akun hanya bisa direset seminggu sekali. Coba lagi ${resetTunggu(sisa)} lagi.`
  // taruhan berjalan harus selesai dulu, supaya reset tidak dipakai untuk kabur dari kekalahan
  if (api.wager?.status?.(key)) return '❌ Kamu masih punya permainan bertaruh yang berjalan. Selesaikan dulu, baru reset akun.'
  return ''
}

function resetAkun(key, nama, gender) {
  const { START_WALLET, judolLoad, judolSave, log, userData, userDeleteHooks, userSave } = core
  const rec = userData[key]
  const ids = [...new Set([key, rec.nomor, ...(Array.isArray(rec.ids) ? rec.ids : [])].filter(Boolean).map(String))]
  try { api.abortUserGames?.(key, ids) } catch (e) { log(`⚠️ .resetakun batalkan game: ${String(e.message).split('\n')[0]}`) }
  // data minigame di modul (inves, fx, gacha, rpg, medali): pakai hook yang sama dengan .deluser
  for (const f of userDeleteHooks) {
    try { f(key, ids) } catch (e) { log(`⚠️ .resetakun hook modul: ${String(e.message).split('\n')[0]}`) }
  }
  try { api.wager?.forget?.(key) } catch (e) { log(`⚠️ .resetakun wager: ${String(e.message).split('\n')[0]}`) }
  // data judol (mati, revive, slot, utang, bank, jeda .daily & .bansos, dll.) dihapus seluruhnya
  delete judolLoad()[key]
  judolSave()
  if (nama !== rec.nama) { rec.nama = nama; rec.namaCustom = true }
  Object.assign(rec, { gender, bio: '', wallet: START_WALLET, xp: 0, level: 0, skin: 'default', skins: [], resetAkun: Date.now() })
  userSave()
  log(`🔄 .resetakun ${key} (${rec.nama})`)
  return rec
}

const RESET_GENDER_TEXT = '⚧️ *RESET AKUN (2/2)*\nPilih gender dengan membalas pesan ini dengan angka:\n1 — Cowok\n2 — Cewek\n3 — Custom (kamu ketik sendiri)\n\nAkun langsung direset setelah gender dipilih.\nBalas *batal* untuk membatalkan.\n(berlaku 1 menit)'

// Tiap langkah dipanggil balasan.js saat pesan pilihan dibalas. finish(note) menutup pesan pilihan itu.
const resetTanya = (c, key, langkah, nama, text) => core.gameAsk(c, 'resetakun', {
  balas: async (cb, pick, finish) => {
    if (pick.toLowerCase() === 'batal') {
      finish('❎ Dibatalkan')
      return cb.reply('❎ Reset akun dibatalkan. Datamu tidak berubah.')
    }
    return langkah(cb, pick, finish, key, nama)
  },
}, text)

async function resetPilihNama(c, pick, finish, key) {
  const rec = core.userData[key]
  if (!rec) { finish('❎ Dibatalkan'); return c.reply('❌ Data pemain tidak ditemukan.') }
  const nama = pick === '-' ? rec.nama : pick.replace(/[\u0000-\u001f\u007f*~`]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!nama || nama.length > 40) return c.reply('❌ Nama harus 1–40 karakter. Balas pesan tadi lagi, atau balas *batal*.')
  finish(`✅ Nama: ${nama}`)
  return resetTanya(c, key, resetPilihGender, nama, RESET_GENDER_TEXT)
}

async function resetPilihGender(c, pick, finish, key, nama) {
  if (pick === '1' || pick === '2') return resetJalankan(c, finish, key, nama, pick === '1' ? 'Cowok' : 'Cewek')
  if (pick === '3') {
    finish('✅ Dipilih: custom')
    return resetTanya(c, key, resetPilihCustom, nama, `✍️ Balas pesan ini dengan gender custom kamu (maksimal ${core.GENDER_CUSTOM_MAX} karakter, satu baris).\nBalas *batal* untuk membatalkan.\n\n(berlaku 1 menit)`)
  }
  return c.reply('Balas *pesan pilihan tadi* dengan angka 1, 2, 3, atau *batal*.')
}

async function resetPilihCustom(c, pick, finish, key, nama) {
  const gender = pick.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim()
  if (!gender || pick.includes('\n') || gender.length > core.GENDER_CUSTOM_MAX) return c.reply(`❌ Gender custom harus 1–${core.GENDER_CUSTOM_MAX} karakter dalam satu baris. Balas pesan tadi lagi.`)
  return resetJalankan(c, finish, key, nama, gender)
}

async function resetJalankan(c, finish, key, nama, gender) {
  const tolak = resetDitolak(key)
  if (tolak) { finish('❎ Dibatalkan'); return c.reply(tolak) }
  finish(`✅ Dipilih: ${gender}`)
  const rec = resetAkun(key, nama, gender)
  return c.reply(`🔄 *AKUN DIRESET*\n${core.THIN}\n📛 Username: ${rec.nama}\n⚧️ Gender: ${rec.gender}\n💰 Saldo: ${core.rp(rec.wallet)}\n${core.THIN}\nSemua progres minigame kembali ke awal. Reset berikutnya bisa dilakukan 7 hari lagi.`)
}

async function cmdResetAkun(c) {
  const me = await core.playerSelf(c)
  if (!me.key) return c.reply(core.NEED_DAFTAR)
  const tolak = resetDitolak(me.key)
  if (tolak) return c.reply(tolak)
  return resetTanya(c, me.key, resetPilihNama, me.rec.nama, `⚠️ *RESET AKUN (1/2)*\n${core.THIN}\nSemua progresmu akan *hilang permanen*: wallet, level/XP, bio, skin profil, bank, utang, status meninggal, slot, jeda .daily/.bansos, investasi, forex, koleksi gacha, Fumo RPG, dan medali.\nHanya bisa dilakukan *seminggu sekali*.\n${core.THIN}\nBalas pesan ini dengan *nama baru* (maks. 40 karakter).\nBalas *-* untuk tetap memakai nama *${me.rec.nama || 'Pengguna'}*, atau *batal*.\n(berlaku 1 menit)`)
}

async function cmdDelUser(c) {
  const { afkHapus, findPlayerTarget, judolLoad, judolSave, log, playerIsOwner, playerWho, userData, userDeleteHooks, userFind, userIndex, userSave } = core
  const { m, arg, isOwner, realOwner, from, reply } = c
  if (!isOwner) return reply('❌ Khusus owner.')
  const firstTok = arg.split(/\s+/).filter(Boolean)[0] || ''
  const t = await findPlayerTarget(c, firstTok.startsWith('@') ? '' : firstTok)
  const usage = `Gunakan: *.deluser <nomor>* atau tag/reply orangnya.\nAlias: ${aliasTeks('.deluser', { tebal: true, pemisah: ' / ' })}`
  if (t.error) return reply(t.error)
  if (t.none) return reply(usage)
  if (!t.key) return reply('❌ Pengguna itu belum terdaftar.')
  const key = t.key
  const rec = userData[key]
  const who = await playerWho(c)
  const myKey = userFind(who.ids)
  const isSelf = !!myKey && key === myKey
  if (playerIsOwner(rec) && !isSelf && !realOwner) return reply('❌ Tidak bisa menghapus data owner.')
  const label = `${rec.nama || 'Pengguna'} (${rec.nomor || key})`
  const ids = [...new Set([key, rec.nomor, ...(Array.isArray(rec.ids) ? rec.ids : [])].filter(Boolean).map(String))]

  // 1) Batalkan permainan/taruhan aktif target dulu (refund lawan & target; data target dihapus setelahnya).
  let gameCount = 0
  try { gameCount = Number(api.abortUserGames?.(key, ids)) || 0 } catch (e) { log(`⚠️ .deluser batalkan game: ${String(e.message).split('\n')[0]}`) }
  // 2) Hook modul (inves, fx, fumo): kembalikan label file yang benar-benar punya data target.
  const modLabels = []
  for (const f of userDeleteHooks) {
    try {
      const r = f(key, ids)
      if (typeof r === 'string' && r) modLabels.push(r)
    } catch (e) { log(`⚠️ .deluser hook modul: ${String(e.message).split('\n')[0]}`) }
  }
  // 3) Hapus akun & data judol.
  for (const [id, k] of [...userIndex]) if (k === key) userIndex.delete(id)
  delete userData[key]
  userSave()
  const jd = judolLoad()
  const judolRemoved = !!jd[key]
  if (judolRemoved) { delete jd[key]; judolSave() }
  // 4) Hapus jatah harian & status AFK.
  let limitRemoved = 0
  try { limitRemoved = limit.hapus({ makeStore: api.makeJsonStore, log, key, ids }) } catch (e) { log(`⚠️ .deluser limit_harian: ${String(e.message).split('\n')[0]}`) }
  let afkRemoved = 0
  try { afkRemoved = afkHapus(ids) } catch (e) { log(`⚠️ .deluser afk: ${String(e.message).split('\n')[0]}`) }
  // 5) Buang sisa hold/busy milik target (kalau ada yang tidak terikat sesi).
  try { api.wager?.forget?.(key) } catch (e) { log(`⚠️ .deluser wager: ${String(e.message).split('\n')[0]}`) }

  const modLine = (file, desc) => (modLabels.includes(file) ? `• ${file} — ${desc} dihapus` : `• ${file} — tidak ada data`)
  const lines = [
    `• user.json — akun, wallet, XP/level, bio dihapus`,
    judolRemoved ? `• dataplayerjudol.json — data judol, pinjol, daily dihapus` : `• dataplayerjudol.json — tidak ada data`,
    modLine('inves.json', 'posisi investasi & koin'),
    modLine('fx.json', 'posisi forex'),
    modLine('fumo.json', 'koleksi gacha'),
    modLine('rpg.json', 'data Fumo RPG'),
    modLine('medali.json', 'medali'),
    modLine('aset.json', 'aset & portofolio'),
    modLine('kebutuhan.json', 'darah, lapar, haus & inventori'),
    modLine('kerja.json', 'pekerjaan & sesi kerja'),
    modLine('pancing.json', 'data pancing'),
    modLine('postingan/', 'gambar postingan'),
    limitRemoved ? `• limit_harian.json — jatah harian dihapus` : `• limit_harian.json — tidak ada data`,
    afkRemoved ? `• afk.json — status AFK dihapus` : `• afk.json — tidak ada data`,
    gameCount ? `• Permainan aktif — ${gameCount} dibatalkan & taruhan dikembalikan` : `• Permainan aktif — tidak ada`,
  ]
  log(`🗑️ .deluser ${key} (${rec.nama || '-'}) oleh ${from}${judolRemoved ? ' + data judol' : ''}${modLabels.length ? ` + ${modLabels.join(', ')}` : ''}${gameCount ? ` + ${gameCount} game` : ''}`)
  return reply(`✅ Data pemain *${label}* dihapus seluruhnya:\n${lines.join('\n')}\n\nKetik *.daftar* untuk mendaftar ulang.`)
}

async function cmdResetAll(c) {
  const { afkReset, judolLoad, judolSave, log, userData, userIndex, userResetHooks, userSave } = core
  const { realOwner, from, reply } = c
  if (!realOwner) return reply('❌ Khusus owner.')
  const nUser = Object.keys(userData).length
  const jd = judolLoad()
  const nJudol = Object.keys(jd).length

  // 1) Hentikan semua permainan berjalan (modul game membatalkan timer/hold) lalu kosongkan wager.
  const holdCount = Number(api.wager?.holdCount?.()) || 0
  let gameCount = 0
  try { gameCount = Number(api.abortAllGames?.('reset semua data')) || 0 } catch (e) { log(`⚠️ .resetall batalkan game: ${String(e.message).split('\n')[0]}`) }
  try { api.wager?.clearAll?.() } catch (e) { log(`⚠️ .resetall wager: ${String(e.message).split('\n')[0]}`) }
  // 2) Hook reset modul (inves, fx, fumo).
  const modRes = new Map()
  for (const f of userResetHooks || []) {
    try {
      const r = f()
      if (r && typeof r === 'object' && r.label) modRes.set(String(r.label), Number(r.count) || 0)
    } catch (e) { log(`⚠️ .resetall hook modul: ${String(e.message).split('\n')[0]}`) }
  }
  // 3) Kosongkan akun & data judol.
  for (const k of Object.keys(userData)) delete userData[k]
  userIndex.clear()
  userSave()
  for (const k of Object.keys(jd)) delete jd[k]
  judolSave()
  // 4) Kosongkan jatah harian & status AFK.
  let nLimit = 0
  try { nLimit = limit.hapusSemua({ makeStore: api.makeJsonStore, log }) } catch (e) { log(`⚠️ .resetall limit_harian: ${String(e.message).split('\n')[0]}`) }
  let nAfk = 0
  try { nAfk = afkReset() } catch (e) { log(`⚠️ .resetall afk: ${String(e.message).split('\n')[0]}`) }

  const modLine = (file) => {
    if (!modRes.has(file)) return `• ${file} — tidak ada data`
    const n = modRes.get(file)
    return n ? `• ${file} — ${n} pemain dihapus` : `• ${file} — sudah kosong`
  }
  const lines = [
    `• user.json — ${nUser} pemain dihapus`,
    `• dataplayerjudol.json — ${nJudol} entri dihapus`,
    modLine('inves.json'),
    modLine('fx.json'),
    modLine('fumo.json'),
    modLine('rpg.json'),
    modLine('medali.json'),
    modLine('aset.json'),
    modLine('kebutuhan.json'),
    modLine('kerja.json'),
    modLine('pancing.json'),
    modLine('postingan/'),
    `• limit_harian.json — ${nLimit} entri dihapus`,
    `• afk.json — ${nAfk} status AFK dihapus`,
    `• taruhan.json — ${holdCount} hold dihapus${gameCount ? `, ${gameCount} permainan dibatalkan` : ''}`,
  ]
  log(`♻️ .resetall oleh ${from}: ${nUser} pemain, ${nJudol} data judol dihapus`)
  return reply(`♻️ *SEMUA DATA PEMAIN DIHAPUS*\n${lines.join('\n')}\n\nFile global tidak disentuh: config.json, ai_config.json, status.json.`)
}

const HANDLERS = {
  '.daftar': cmdDaftar,
  '.profile': cmdProfile,
  '.setbio': cmdSetbio,
  '.setnama': cmdSetnama,
  '.setgender': cmdSetgender,
  '.resetakun': cmdResetAkun,
  '.deluser': cmdDelUser,
  '.resetall': cmdResetAll,
}

return {
  name: 'akun',
  menuOrder: 1,
  menus: {
    akun: (cf) => `▸ *.daftar [nomor/nama]* — daftar akun bot
▸ *.profile [nomor/@tag]* — lihat profil (alias ${aliasTeks('.profile', { tebal: true, pemisah: ' / ' })})
▸ *.setbio <teks>* — atur bio (maks. 250 karakter)
▸ *.setnama <nama>* — ganti nama profil (alias ${aliasTeks('.setnama', { tebal: true, pemisah: ' / ' })})
▸ *.setgender* — ganti gender profil (alias ${aliasTeks('.setgender', { tebal: true, pemisah: ' / ' })})
▸ *.resetakun* — ulang akun dari awal (hapus semua progres minigame, aset, kondisi tubuh, dan pekerjaan; seminggu sekali)`,
    rahasia: (cf) => `🗑️ *.deluser <nomor/@tag>* (alias ${aliasTeks('.deluser', { tebal: true, pemisah: ' / ' })}) — hapus SEMUA data satu pemain: user.json, dataplayerjudol.json, inves.json, fx.json, fumo.json, rpg.json, medali.json, aset.json, kebutuhan.json, kerja.json, kerja_sesi.json, pancing.json, limit_harian.json, afk.json, taruhan (owner).
♻️ *.resetall* — hapus SEMUA data pemain seperti bot baru (khusus owner asli).`,
  },
  cmds: Object.keys(HANDLERS),
  run: (c) => HANDLERS[c.cmd](c),
}
}
