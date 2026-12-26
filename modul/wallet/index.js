// modul/wallet/index.js — dipindahkan dari virgobot.js. Data & mesin permainan tetap di file utama (api.core).
const fs = require('fs')
const path = require('path')
const { aliasTeks } = require('../_inti/alias')
// Easter egg: transfer tepat Rp5.000 bisa dibalas video ini (peluang: transfer_limaribu_persen di pengaturan.ini).
// Sengaja tidak disebut di menu atau teks bot mana pun.
const LIMARIBU_AMOUNT = 5000
const LIMARIBU_FILE = path.join(__dirname, '..', '..', 'limaribu.mp4')
module.exports = (api) => {
const core = api.core

async function cmdWallet(c) {
  const { NEED_DAFTAR, THIN, bankSettle, bankWalletBlock, findPlayerTarget, pinjolSettle, pinjolWalletBlock, playerMention, playerSelf, rp, userData } = core
  const { arg, m, msg, send, reply } = c
  const me = await playerSelf(c)
  // .wallet [nomor/@tag] atau reply pesan orang: lihat wallet orang lain (tanpa auto-debet).
  const firstTok = String(arg || '').split(/\s+/).filter(Boolean)[0] || ''
  const t = await findPlayerTarget(c, firstTok.startsWith('@') ? '' : firstTok)
  if (t.error) return reply(t.error)
  if (!t.none && (!me.key || t.key !== me.key)) {
    if (!t.key) return reply('❌ Pengguna itu belum terdaftar.')
    const rec = userData[t.key]
    return send({ text: `💰 *WALLET*\n${THIN}\n👤 ${playerMention(rec, t.mention)}\nSaldo: *${rp(rec.wallet)}*\n${THIN}\n⚠️ Uang di minigame ini hanya angka dalam game dan tidak bernilai di dunia nyata.`, mentions: t.mention ? [t.mention] : [] }, { quoted: msg })
  }
  if (!me.key) return reply(NEED_DAFTAR)
  const pr = pinjolSettle(me.key)
  const prBank = bankSettle(me.key)
  return c.reply(`💰 *WALLET*\n${THIN}\nSaldo: *${rp(me.rec.wallet)}*\n${THIN}\n🏛️ Pemerintah bisa mengirim bansos ke walletmu kapan saja tanpa pemberitahuan.\n⚠️ Uang di minigame ini hanya angka dalam game dan tidak bernilai di dunia nyata. Dilarang keras menjual-belikan uang game dengan uang asli.` + pinjolWalletBlock(me.key, pr) + bankWalletBlock(me.key, prBank))
}

async function cmdTransfer(c) {
  const { DEAD_TAX, NEED_DAFTAR, THIN, TRANSFER_MIN, WALLET_MAX, findPlayerTarget, judolGet, log, parseTargetAmount, pinjolOf, pinjolSettle, pinjolState, pinjolTail, playerMention, playerSelf, rp, userData, userSave } = core
  const { m, arg, msg, send, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  const prT = pinjolSettle(me.key)
  const jT = judolGet(me.key)
  if (jT && pinjolState(pinjolOf(jT)).aktif) {
    if (jT.sudahmati) return reply('☠️ Utang pinjolmu ikut terbawa ke alam baka. Transfer diblokir, arwah pun tidak bisa kabur dari penagih.')
    return reply(`🚫 Transfer diblokir: kamu masih punya utang pinjol ${rp(pinjolState(pinjolOf(jT)).tagihan)}. Lunasi dulu dengan *.bayarpinjol*.` + pinjolTail(prT))
  }
  const usage = '💸 Gunakan: *.transferwallet <nomor> <jumlah|all>*\nAtau tag/reply orangnya: *.transferwallet @user <jumlah|all>*\nContoh: .transferwallet 628123456789 10000 atau .transferwallet 628123456789 all (kirim seluruh saldo)'
  const p = parseTargetAmount(arg, m.extendedTextMessage?.contextInfo, true)
  if (!p) return reply(usage)
  const t = await findPlayerTarget(c, p.firstTok)
  if (t.error) return reply(t.error)
  if (t.none) return reply(usage)
  if (!t.key) return reply('❌ Penerima belum terdaftar. Suruh dia ketik *.daftar* dulu.')
  if (t.key === me.key) return reply('❌ Tidak bisa transfer ke diri sendiri.')
  const src = userData[me.key]; const dst = userData[t.key]
  const amount = p.all ? Math.floor(src.wallet) : p.amount // "all" = seluruh saldo saat perintah diproses
  if (amount < TRANSFER_MIN) return reply(p.all ? `❌ Saldo tidak cukup untuk transfer all. Transfer minimal ${rp(TRANSFER_MIN)}, saldo kamu ${rp(src.wallet)}.` : `❌ Transfer minimal ${rp(TRANSFER_MIN)}.`)
  if (src.wallet < amount) return reply(`❌ Saldo tidak cukup. Saldo kamu ${rp(src.wallet)}.`)
  const dead = !!judolGet(me.key)?.sudahmati
  const tax = dead ? Math.floor(amount * DEAD_TAX) : 0
  const got = amount - tax
  src.wallet -= amount
  dst.wallet = Math.min(WALLET_MAX, dst.wallet + got)
  userSave()
  api.medali?.catat?.(me.key, 'transfer', 1, c)
  log(`💸 transfer ${me.key} -> ${t.key}: ${amount}${p.all ? ' (all)' : ''}${tax ? ` (pajak ${tax})` : ''}`)
  const who = playerMention(dst, t.mention)
  const body = `💸 *TRANSFER BERHASIL*\n${THIN}\nKe: ${who}\nDikirim: ${rp(amount)}\n` +
    (tax ? `☠️ Pajak beda alam ${Math.round(DEAD_TAX * 100)}%: -${rp(tax)}\n` : '') +
    `Diterima: ${rp(got)}\n💰 Saldo kamu: ${rp(src.wallet)}`
  const mentions = t.mention ? [t.mention] : []
  // Easter egg limaribu: saldo sudah dipindah di atas, jadi video hanya mengubah tampilan info transfer
  if (amount === LIMARIBU_AMOUNT && Math.random() * 100 < core.PENGATURAN.v.transfer_limaribu_persen) {
    try {
      return await send({ video: fs.readFileSync(LIMARIBU_FILE), mimetype: 'video/mp4', caption: body, mentions }, { quoted: msg })
    } catch (e) {
      log(`⚠️ limaribu.mp4 tidak terkirim: ${String(e.message).split('\n')[0]}`) // jatuh ke teks biasa
    }
  }
  return send({ text: body, mentions }, { quoted: msg })
}

// Total uang pemain = wallet + tabungan + deposito (pokok). Pinjaman tidak mengurangi; uang di .inves/.fx tidak dihitung.
function totalUang(key, rec) {
  const b = core.judolGet(key)?.bank
  return rec.wallet + (b ? (b.tabungan || 0) + (b.deposito?.jumlah || 0) : 0)
}
const daftarTotal = () => Object.entries(core.userLoad()).map(([key, r]) => ({ r, total: totalUang(key, r) }))

async function cmdTopSultan(c) {
  const { THIN, rp } = core
  const list = daftarTotal().sort((a, b) => b.total - a.total || a.r.daftar - b.r.daftar).slice(0, 10)
  if (!list.length) return c.reply('👑 Belum ada pemain terdaftar.')
  const medal = ['🥇', '🥈', '🥉']
  return c.reply(`👑 *TOP SULTAN*\n${THIN}\nTotal uang = wallet + bank:\n` + list.map((x, i) => `${medal[i] || `${i + 1}.`} ${x.r.nama || 'Pengguna'} — ${rp(x.total)}`).join('\n'))
}

async function cmdTopBottom(c) {
  const { THIN, rp } = core
  const list = daftarTotal().filter((x) => x.total > 0).sort((a, b) => a.total - b.total || a.r.daftar - b.r.daftar).slice(0, 10)
  if (!list.length) return c.reply('🪙 Belum ada pemain dengan uang di atas Rp0.')
  return c.reply(`🪙 *TOP GEMBEL*\n${THIN}\n10 pemain dengan total uang (wallet + bank) terendah (Rp0 tidak dihitung):\n` + list.map((x, i) => `${i + 1}. ${x.r.nama || 'Pengguna'} — ${rp(x.total)}`).join('\n'))
}

// 20 variasi kalimat hasil .copet (dipilih acak). who = tag/nama korban, jumlah = uang curian yang sudah diformat (rp).
const COPET_BERHASIL = [
  (who, jumlah) => `Dompet ${who} kamu rogoh diam-diam dan kabur membawa *${jumlah}*.`,
  (who, jumlah) => `Di tengah keramaian, tanganmu lincah menyelip ke saku ${who}. Hasil rampasan: *${jumlah}*.`,
  (who, jumlah) => `${who} sibuk main HP, kamu sikat *${jumlah}* tanpa ketahuan.`,
  (who, jumlah) => `Sekali sentuh, dompet ${who} pindah tangan. Kamu dapat *${jumlah}*.`,
  (who, jumlah) => `Kamu pura-pura menyenggol ${who}, lalu kabur membawa *${jumlah}*.`,
  (who, jumlah) => `${who} baru sadar kehilangan uang setelah kamu menghilang di tikungan. Curian: *${jumlah}*.`,
  (who, jumlah) => `Bak ninja pasar malam, kamu menyambar *${jumlah}* dari ${who}.`,
  (who, jumlah) => `Resleting tas ${who} terbuka sendiri, katanya. Isinya *${jumlah}* sekarang milikmu.`,
  (who, jumlah) => `Kamu menyamar jadi tukang parkir dan diam-diam memalak ${who}: *${jumlah}* masuk kantong.`,
  (who, jumlah) => `Aksi mulus tanpa suara, *${jumlah}* milik ${who} berpindah ke sakumu.`,
  (who, jumlah) => `${who} lengah sedetik, dan sedetik itu cukup untuk membawa kabur *${jumlah}*.`,
  (who, jumlah) => `Kamu berbaur di antara kerumunan, lalu keluar membawa *${jumlah}* dari ${who}.`,
  (who, jumlah) => `CCTV mati, satpam tidur, ${who} lengah. Kamu panen *${jumlah}*.`,
  (who, jumlah) => `Kamu menawarkan jabat tangan, ${who} membalas, dan dompetnya ikut berjabat: *${jumlah}* hilang.`,
  (who, jumlah) => `Jarimu secepat kilat. ${who} cuma merasakan angin lewat, *${jumlah}* sudah raib.`,
  (who, jumlah) => `Pura-pura menanyakan arah, kamu menyikat *${jumlah}* dari ${who}.`,
  (who, jumlah) => `${who} lagi asyik ngobrol, kamu asyik mengambil *${jumlah}*.`,
  (who, jumlah) => `Operasi senyap berhasil. Target: ${who}. Hasil: *${jumlah}*.`,
  (who, jumlah) => `Kamu menyelinap dari belakang ${who} dan pergi membawa *${jumlah}* tanpa jejak.`,
  (who, jumlah) => `Copet profesional tidak meninggalkan bukti. ${who} kehilangan *${jumlah}*, kamu kebagian rezeki.`,
]
const COPET_GAGAL = [
  (who) => `Kamu mencoba mencopet ${who}, tapi ketahuan dan dikejar massa. Tidak dapat apa-apa.`,
  (who) => `Tanganmu baru masuk saku ${who}, langsung ditangkap. Kamu kabur dengan tangan kosong.`,
  (who) => `${who} ternyata awas dan memegang dompetnya erat. Kamu mundur teratur.`,
  (who) => `Kamu terpeleset kulit pisang saat mendekati ${who}. Aksi batal, harga diri ikut jatuh.`,
  (who) => `Ada polisi lewat tepat saat kamu mengincar ${who}. Kamu pura-pura jadi turis.`,
  (who) => `Dompet ${who} ternyata diikat rantai. Kamu menyerah.`,
  (who) => `${who} menoleh tepat saat tanganmu terulur. Kamu pura-pura mengajak salaman, tidak dapat apa-apa.`,
  (who) => `Anjing penjaga menggonggong keras, kamu lari terbirit-birit dari ${who}.`,
  (who) => `Kamu merogoh saku ${who} yang salah, isinya cuma bungkus permen. Gagal.`,
  (who) => `Warga sekitar berteriak "copet!" dan kamu kabur sebelum menyentuh uang ${who}.`,
  (who) => `Aksimu terlalu mencolok, ${who} langsung curiga dan menjauh. Gagal.`,
  (who) => `Tanganmu gemetar sampai ${who} sadar. Kamu pura-pura membetulkan kancing lalu pergi.`,
  (who) => `Satpam mall menatapmu tajam. Kamu batalkan niat mencopet ${who}.`,
  (who) => `${who} ternyata sabuk hitam. Tanganmu hampir patah, kamu mundur.`,
  (who) => `Kamu salah ambil: yang tersentuh cuma kunci motor ${who}. Aksi gagal.`,
  (who) => `Rekan kerja ${who} memergokimu. Kamu kabur sambil pura-pura tersesat.`,
  (who) => `Lampu tiba-tiba menyala terang, aksi mencopet ${who} gagal total.`,
  (who) => `Kamu kalah cepat dari refleks ${who}. Tamparan mendarat, uang tidak.`,
  (who) => `Ibu-ibu pasar memergokimu mengincar ${who} dan menceramahimu panjang lebar. Kamu menyerah.`,
  (who) => `Rencana sempurna, eksekusi berantakan. ${who} lolos dan kamu pulang tanpa hasil.`,
]
const acakDari = (a) => a[Math.floor(Math.random() * a.length)]

// .copet @user/reply/nomor — curi persen tertentu dari WALLET orang lain (tabungan & deposito di .bank aman).
// Peluang, persen yang diambil, dan jeda diatur di pengaturan.ini [copet]. Jeda berlaku setelah setiap aksi (berhasil maupun gagal).
async function cmdCopet(c) {
  const { NEED_DAFTAR, THIN, WALLET_MAX, bankDur, findPlayerTarget, judolEnsure, judolGet, judolSave, log, pinjolSettle, pinjolTail, playerMention, playerSelf, rp, userData, userSave } = core
  const { arg, msg, send, reply } = c
  const v = core.PENGATURAN.v
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return reply('💀 Kamu sudah meninggal dunia. Tangan arwah tembus dompet, tidak ada yang bisa dicopet.')
  const usage = '🥷 Gunakan: *.copet @user* atau *.copet <nomor>*\nAtau reply pesan orangnya lalu ketik *.copet*\n🏦 Uang di tabungan/deposito *.bank* aman dari copet.'
  const firstTok = String(arg || '').split(/\s+/).filter(Boolean)[0] || ''
  const t = await findPlayerTarget(c, firstTok.startsWith('@') ? '' : firstTok)
  if (t.error) return reply(t.error)
  if (t.none) return reply(usage)
  if (!t.key) return reply('❌ Target belum terdaftar.')
  if (t.key === me.key) return reply('❌ Mencopet diri sendiri? Dompetmu aman, tenang saja.')
  const dst = userData[t.key]
  if (judolGet(t.key)?.sudahmati) return reply('☠️ Dompet arwah tidak bisa dicopet. Biarkan dia tenang.')
  const pr = pinjolSettle(me.key) // auto-debet pinjol dulu, seperti perintah ekonomi lain
  const j = judolEnsure(me.key)
  const now = Date.now()
  const cdMs = Math.round(v.copet_cooldown_jam * 3600000)
  const last = j.copetTerakhir > 0 ? Math.min(j.copetTerakhir, now) : 0 // waktu di masa depan dianggap baru saja
  if (cdMs > 0 && last && now - last < cdMs) {
    return reply(`⏳ *COPET*\n${THIN}\nKamu baru saja beraksi, polisi masih berpatroli.\n⏰ Copet lagi: ${bankDur(last + cdMs - now)} lagi.` + pinjolTail(pr))
  }
  const who = playerMention(dst, t.mention)
  const mentions = t.mention ? [t.mention] : []
  const ruang = WALLET_MAX - me.rec.wallet
  if (ruang <= 0) return reply(`❌ Walletmu sudah penuh (maksimal ${rp(WALLET_MAX)}), tidak ada tempat untuk uang curian.` + pinjolTail(pr))
  const ambil = Math.floor(dst.wallet * v.copet_persen / 100)
  if (dst.wallet <= 0) return send({ text: `🕳️ Dompet ${who} kosong melompong, tidak ada yang bisa dicopet.` + pinjolTail(pr), mentions }, { quoted: msg })
  if (ambil < 1) return send({ text: `🪙 Isi dompet ${who} cuma receh, tidak layak dicopet.` + pinjolTail(pr), mentions }, { quoted: msg })
  const amount = Math.min(ambil, ruang) // korban tidak kehilangan lebih dari yang bisa masuk ke wallet pencopet
  // Jimat (modul kebutuhan): anti copet milik korban selalu menang; jimat penjahat milik pencopet menambah peluang.
  const jimat = api.kebutuhan
  const penjahat = jimat?.jimatAktif?.(me.key, 'penjahat') === true
  const ditangkal = jimat?.jimatAktif?.(t.key, 'anti') === true
  const peluang = v.copet_peluang + (penjahat ? v.jimat_penjahat_bonus : 0)
  const ok = !ditangkal && Math.random() * 100 < peluang
  if (penjahat) jimat.jimatHabis(me.key, 'penjahat')
  if (ditangkal) jimat.jimatHabis(t.key, 'anti')
  j.copetTerakhir = now
  if (ok) {
    dst.wallet -= amount
    me.rec.wallet += amount
    userSave()
  }
  judolSave()
  log(`🥷 .copet ${me.key} -> ${t.key}: ${ok ? `+${amount}` : ditangkal ? 'gagal (jimat anti copet)' : 'gagal'}${penjahat ? ' [jimat penjahat]' : ''}`)
  const jeda = cdMs > 0 ? `\n⏰ Copet lagi: ${bankDur(cdMs)} lagi.` : ''
  const hangus = penjahat ? '\n🧿 Jimat Penjahat kamu sudah terpakai.' : ''
  if (ditangkal) return send({ text: `🧿 *COPET GAGAL*\n${THIN}\nTanganmu terpental! ${who} dilindungi *Jimat Anti Copet*. Jimatnya sekarang hangus.` + hangus + jeda + pinjolTail(pr), mentions }, { quoted: msg })
  if (!ok) return send({ text: `🚨 *COPET GAGAL*\n${THIN}\n${acakDari(COPET_GAGAL)(who)}` + hangus + jeda + pinjolTail(pr), mentions }, { quoted: msg })
  return send({ text: `🥷 *COPET BERHASIL*\n${THIN}\n${acakDari(COPET_BERHASIL)(who, rp(amount))}\n💰 Saldo kamu: ${rp(me.rec.wallet)}` + hangus + jeda + pinjolTail(pr), mentions }, { quoted: msg })
}

async function cmdWalletAdmin(c) {
  const { WALLET_MAX, findPlayerTarget, log, parseTargetAmount, rp, userData, userSave } = core
  const { cmd, m, arg, isOwner, reply } = c
  if (!isOwner) return reply('❌ Khusus owner.')
  const add = cmd === '.tambahwallet'
  // "all" hanya untuk .kurangiwallet (kosongkan saldo); menambah "all" tidak ada artinya
  const usage = `Gunakan: *${cmd} <nomor> <jumlah${add ? '' : '|all'}>*\nAtau tag/reply orangnya: *${cmd} @user <jumlah${add ? '' : '|all'}>*`
  const p = parseTargetAmount(arg, m.extendedTextMessage?.contextInfo, !add)
  if (!p) return reply(usage)
  const t = await findPlayerTarget(c, p.firstTok)
  if (t.error) return reply(t.error)
  if (t.none) return reply(usage)
  if (!t.key) return reply('❌ Pengguna itu belum terdaftar.')
  const rec = userData[t.key]
  const before = rec.wallet
  const amount = p.all ? before : p.amount
  if (!amount) return reply('ℹ️ Wallet pengguna itu sudah Rp0.')
  rec.wallet = add ? Math.min(WALLET_MAX, before + amount) : Math.max(0, before - amount)
  userSave()
  log(`🧪 ${cmd} ${t.key}: ${before} -> ${rec.wallet}`)
  return reply(`✅ Wallet *${rec.nama}* ${add ? 'ditambah' : 'dikurangi'} ${rp(amount)}\n${rp(before)} → ${rp(rec.wallet)}`)
}

// Sisa waktu .bansos dalam format "X hari Y jam" (di bawah 1 jam: "Z menit").
function fmtBansosWait(ms) {
  const totalMin = Math.max(1, Math.ceil(ms / 60000))
  const hari = Math.floor(totalMin / 1440)
  const jam = Math.floor((totalMin % 1440) / 60)
  if (hari || jam) return `${hari} hari ${jam} jam`
  return `${totalMin} menit`
}

// .bansos — klaim bansos mingguan (sekali tiap bansos_cooldown_hari hari dunia nyata).
// Nominal yang masuk wallet (bansos_klaim_nominal) bisa beda dengan yang diumumkan (bansos_diumumkan).
async function cmdBansos(c) {
  const { NEED_DAFTAR, THIN, PENGATURAN, judolEnsure, judolGet, judolSave, log, pinjolSettle, pinjolTail, playerSelf, rp, userSave } = core
  const v = PENGATURAN.v
  const me = await playerSelf(c)
  if (!me.key) return c.reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Bansos tidak cair untuk arwah.')
  const pr = pinjolSettle(me.key) // auto-debet pinjol dulu, seperti perintah ekonomi lain
  const j = judolEnsure(me.key)
  if (j.bansos) return c.reply('❌ Kamu tercatat pernah main slot. Bansos tidak akan cair untukmu.' + pinjolTail(pr))
  const now = Date.now()
  const cooldownMs = v.bansos_cooldown_hari * 24 * 60 * 60 * 1000
  const last = j.bansosKlaim > 0 ? Math.min(j.bansosKlaim, now) : 0 // waktu di masa depan dianggap baru saja
  if (last && now - last < cooldownMs) {
    return c.reply(`⏳ *BANSOS*\n${THIN}\nKamu sudah mengklaim bansos.\n⏰ Bansos berikutnya: ${fmtBansosWait(last + cooldownMs - now)} lagi.` + pinjolTail(pr))
  }
  const nominal = Math.floor(v.bansos_klaim_nominal)
  const diumumkan = Math.floor(v.bansos_diumumkan)
  const before = me.rec.wallet
  me.rec.wallet = Math.min(core.WALLET_MAX, before + nominal)
  const masuk = me.rec.wallet - before
  j.bansosKlaim = now
  userSave(); judolSave()
  log(`🏛️ .bansos ${me.key} +${masuk} (diumumkan ${diumumkan})`)
  return c.reply(
    `🏛️ *BANSOS CAIR!*\n${THIN}\n` +
    `Pemerintah mengumumkan bansos *${rp(diumumkan)}* untukmu.\n` +
    `💸 Entah bagaimana, dana yang sampai ke wallet: *${rp(masuk)}*\n` +
    `💰 Saldo: ${rp(me.rec.wallet)}\n` +
    `⏰ Bansos berikutnya: ${v.bansos_cooldown_hari} hari lagi.` + pinjolTail(pr)
  )
}

const DAILY_AMOUNT = 60000

const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000
// Streak lanjut bila klaim berikutnya dilakukan < 48 jam sejak klaim terakhir (24 jam setelah cooldown habis)
const DAILY_STREAK_WINDOW_MS = 48 * 60 * 60 * 1000
// XP .daily: hari ke-1 = 50, +10 per hari streak, mentok di hari ke-7 (110)
const DAILY_XP_BASE = 50
const DAILY_XP_STEP = 10
const DAILY_XP_MAX_DAY = 7
const dailyXp = (streak) => DAILY_XP_BASE + (Math.min(streak, DAILY_XP_MAX_DAY) - 1) * DAILY_XP_STEP

function dailyClaim(key, now = Date.now()) {
  const { WALLET_MAX, judolEnsure, judolSave, userData, userSave } = core
  const rec = userData[key]
  if (!rec) return { error: 'none' }
  const j = judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  const last = j.daily > 0 ? Math.min(j.daily, now) : 0 // waktu klaim di masa depan (jam bot dimundurkan) dianggap baru saja
  const wait = last ? DAILY_COOLDOWN_MS - (now - last) : 0
  const alive = last && now - last < DAILY_STREAK_WINDOW_MS // streak dari klaim terakhir masih berlaku
  const prevStreak = j.dailyStreak || 0
  if (wait > 0) return { error: 'tunggu', wait, streak: prevStreak, hangus: last + DAILY_STREAK_WINDOW_MS - now }
  const streak = alive ? prevStreak + 1 : 1
  rec.wallet = Math.min(WALLET_MAX, rec.wallet + DAILY_AMOUNT)
  j.daily = now
  j.dailyStreak = streak
  // addXp dipanggil sebelum userSave supaya XP, level, dan hadiah level-up ikut tersimpan sekaligus
  const xp = api.level?.addXp(key, dailyXp(streak)) || null
  userSave(); judolSave()
  return { amount: DAILY_AMOUNT, balance: rec.wallet, streak, putus: !alive && prevStreak > 1 ? prevStreak : 0, xp, rec }
}

async function cmdDaily(c) {
  const { DEAD_TEXT, NEED_DAFTAR, THIN, fmtAfkDur, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp } = core
  const me = await playerSelf(c)
  if (!me.key) return c.reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return c.reply(DEAD_TEXT.daily)
  const pr = pinjolSettle(me.key) // auto-debet pinjol dulu, seperti perintah game lain
  const r = dailyClaim(me.key)
  if (r.error === 'dead') return c.reply(DEAD_TEXT.daily)
  if (r.error === 'none') return c.reply(NEED_DAFTAR)
  if (r.error === 'tunggu') {
    const info = r.streak ? `\n🔥 Streak: ${r.streak} hari (hangus kalau tidak diklaim dalam ${fmtAfkDur(r.hangus)})` : ''
    return c.reply(`⏳ *DAILY*\n${THIN}\nKamu sudah mengambil hadiah harian.\n⏰ Klaim berikutnya: ${fmtAfkDur(Math.min(r.wait + 59999, DAILY_COOLDOWN_MS - 1))} lagi` + info + pinjolTail(pr))
  }
  log(`🎁 .daily ${me.key} +${r.amount} streak ${r.streak}${r.xp ? ` +${r.xp.gained} XP` : ''}`)
  let t = `🎁 *DAILY*\n${THIN}\n✅ Hadiah harian ${rp(r.amount)} masuk ke walletmu.`
  if (r.xp) t += `\n✨ +${r.xp.gained} XP`
  t += `\n🔥 Streak: *${r.streak} hari*`
  if (r.putus) t += ` (streak ${r.putus} hari sebelumnya terputus)`
  if (r.xp) t += r.streak < DAILY_XP_MAX_DAY ? `\n📈 Besok: +${dailyXp(r.streak + 1)} XP` : `\n📈 Bonus XP streak sudah maksimal`
  t += `\n💰 Saldo: ${rp(r.balance)}\n⏰ Klaim berikutnya: ${DAILY_COOLDOWN_MS / 3600000} jam lagi (maksimal ${DAILY_STREAK_WINDOW_MS / 3600000} jam agar streak lanjut)`
  if (r.xp?.levelUp) {
    log(`⭐ level up ${me.key}: ${r.xp.levelUp.dari} -> ${r.xp.levelUp.ke} (+${r.xp.levelUp.hadiah})`)
    t += `\n\n${api.level.levelUpText(r.rec, r.xp.levelUp)}`
  }
  return c.reply(t + pinjolTail(pr))
}

// Satu baris untuk .profile. Streak yang sudah lewat jendela 48 jam tampil 0 (hanya membaca, tidak mengubah data).
function profileLine(key, now = Date.now()) {
  const j = core.judolGet(key)
  const aktif = j && j.daily > 0 && now - j.daily < DAILY_STREAK_WINDOW_MS
  return `🔥 Streak Daily: ${aktif ? j.dailyStreak || 0 : 0} hari`
}

const REDEEM_QUOTA_MAX = 1000000

const REDEEM_FAIL_MAX = 5

const REDEEM_FAIL_WINDOW_MS = 10 * 60 * 1000

// Kode redeem/daget disimpan permanen di data_redeem.json (kunci = kode huruf kecil):
// { "<kode>": { code, amount, quota, used: ["<key>", ...], pembuat } }. used = pemain yang sudah mengklaim.
const redeemStore = api.makeJsonStore('./data_redeem.json', 'data_redeem.json')

let redeemData = null

function redeemLoad() {
  if (redeemData) return redeemData
  const raw = redeemStore.read()
  redeemData = {}
  for (const [k, v] of Object.entries(raw)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue
    const code = typeof v.code === 'string' ? v.code : ''
    const key = k.toLowerCase()
    const amount = Number(v.amount)
    const quota = Math.floor(Number(v.quota))
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(code) || key !== code.toLowerCase()) continue
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > core.WALLET_MAX) continue
    if (!Number.isFinite(quota) || quota <= 0 || quota > REDEEM_QUOTA_MAX) continue
    const used = new Set((Array.isArray(v.used) ? v.used : []).filter((x) => typeof x === 'string' && x))
    const pembuat = typeof v.pembuat === 'string' ? v.pembuat : ''
    // jenis: 'redeem' (.setredeem owner) atau 'daget' (.buatdaget pemain). Data lama tanpa jenis ditebak dari pembuat.
    const jenis = v.jenis === 'redeem' || v.jenis === 'daget'
      ? v.jenis
      : ((core.OWNER_IDS || []).includes(pembuat) ? 'redeem' : 'daget')
    redeemData[key] = { code, amount, quota, used, pembuat, jenis }
  }
  api.log(`🎟️ data_redeem.json dimuat: ${Object.keys(redeemData).length} kode`)
  return redeemData
}

function redeemPersist() {
  const out = {}
  for (const [k, r] of Object.entries(redeemLoad())) {
    out[k] = { code: r.code, amount: r.amount, quota: r.quota, used: [...r.used], pembuat: r.pembuat, jenis: r.jenis }
  }
  return redeemStore.save(out)
}

const redeemFails = new Map()

function redeemUsage(cmd, extra = '') {
  return `🎟️ Gunakan: *.${cmd} <jumlah>|<kode>|<kuota>*\nContoh: .${cmd} 50000|PROMO123|10\n• jumlah: wallet per klaim (boleh 50k / 1jt)\n• kode: 3-30 karakter huruf/angka/-/_ tanpa spasi\n• kuota: berapa pemain yang boleh klaim\n${extra}Kode disimpan permanen di data_redeem.json (tetap ada walau bot restart).`
}

function parseRedeemArgs(cmd, arg) {
  const { parseAmount } = core
  const usage = redeemUsage(cmd)
  const parts = String(arg || '').split('|').map((x) => x.trim())
  if (parts.length !== 3) return { error: usage }
  const amount = parseAmount(parts[0])
  const code = parts[1]
  const quota = /^\d{1,7}$/.test(parts[2]) ? Number(parts[2]) : 0
  if (!amount) return { error: '❌ Jumlah wallet tidak valid.\n\n' + usage }
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(code)) return { error: '❌ Kode harus 3-30 karakter huruf/angka/-/_ tanpa spasi.\n\n' + usage }
  if (!quota || quota > REDEEM_QUOTA_MAX) return { error: `❌ Kuota harus angka 1-${REDEEM_QUOTA_MAX}.\n\n` + usage }
  const old = redeemLoad()[code.toLowerCase()]
  if (old) return { error: `❌ Kode *${old.code}* masih aktif (sisa kuota ${old.quota}). Pakai kode lain.` }
  return { amount, code, quota }
}

async function cmdSetRedeem(c) {
  const { THIN, log, rp } = core
  const { arg, isOwner, from, reply } = c
  if (!isOwner) return reply('❌ Khusus owner.')
  const v = parseRedeemArgs('setredeem', arg)
  if (v.error) return reply(v.error)
  const { amount, code, quota } = v
  const key = code.toLowerCase()
  const codes = redeemLoad()
  const baru = { code, amount, quota, used: new Set(), pembuat: from, jenis: 'redeem' }
  codes[key] = baru
  if (!redeemPersist()) {
    delete codes[key]
    return reply('❌ Gagal menyimpan kode ke data_redeem.json. Coba lagi sebentar lagi.')
  }
  log(`🎟️ .setredeem ${code} ${amount} x${quota} oleh ${from}`)
  return reply(`✅ *KODE REDEEM DIBUAT*\n${THIN}\n🎟️ Kode: *${code}* (tidak peka huruf besar/kecil)\n💰 Hadiah: ${rp(amount)} per pemain\n👥 Kuota: ${quota} pemain\nPemain klaim dengan: *.redeem ${code}*`)
}

// .buatdaget <jumlah>|<kode>|<kuota> — pemain terdaftar membuat kode daget dari walletnya sendiri.
// Total biaya = jumlah × kuota dipotong di muka dari wallet pembuat; kode disimpan di data_redeem.json.
// Sebelum dipotong, pemain diberi pesan konfirmasi (balas angka 1 = buat, 2 = batal) lewat gameAsk tipe 'daget'.
async function cmdBuatDaget(c) {
  const { NEED_DAFTAR, THIN, judolGet, pinjolSettle, pinjolTail, playerSelf, rp } = core
  const { arg, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa membuat kode daget.')
  const usage = redeemUsage('buatdaget', '💰 Total dipotong dari walletmu: jumlah × kuota.\n')
  const v = parseRedeemArgs('buatdaget', arg)
  if (v.error) return reply(v.error)
  const { amount, code, quota } = v
  const total = amount * quota
  if (!Number.isSafeInteger(total) || total <= 0) return reply('❌ Total biaya tidak valid.\n\n' + usage)
  const pr = pinjolSettle(me.key) // auto-debet pinjol dulu, seperti perintah game lain
  const before = me.rec.wallet
  if (before < total) return reply(`❌ Saldo tidak cukup. Total biaya ${rp(total)} (${rp(amount)} × ${quota}), saldo kamu ${rp(before)}.` + pinjolTail(pr))
  const teks = `🎟️ *KONFIRMASI BUAT DAGET*\n${THIN}\n🎟️ Kode: *${code}* (tidak peka huruf besar/kecil)\n💰 Hadiah: ${rp(amount)} per pemain\n👥 Kuota: ${quota} pemain\n💸 Total dipotong dari walletmu: ${rp(total)}\n💰 Saldo sekarang: ${rp(before)}\n\nBalas pesan ini dengan angka:\n1 — Ya, buat kode daget\n2 — Batal\n(berlaku 1 menit)` + pinjolTail(pr)
  return core.gameAsk(c, 'daget', { userKey: me.key, amount, code, quota }, teks)
}

// Dipanggil balasan.js setelah pemain menjawab 1 pada konfirmasi .buatdaget.
async function dagetGo(c, d) {
  const { THIN, WALLET_MAX, judolGet, log, pinjolSettle, pinjolTail, rp, userSave } = core
  const { reply } = c
  const userKey = d?.userKey
  const rec = core.userData?.[userKey]
  if (!rec) return reply('❌ Data pemain tidak ditemukan.')
  if (judolGet(userKey)?.sudahmati) return reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa membuat kode daget.')
  const amount = Math.floor(Number(d?.amount))
  const quota = Math.floor(Number(d?.quota))
  const code = String(d?.code || '')
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > WALLET_MAX || !Number.isFinite(quota) || quota <= 0 || quota > REDEEM_QUOTA_MAX || !/^[A-Za-z0-9_-]{3,30}$/.test(code)) {
    return reply('❌ Data daget tidak valid. Ulangi perintah *.buatdaget*.')
  }
  const total = amount * quota
  if (!Number.isSafeInteger(total) || total <= 0) return reply('❌ Total biaya tidak valid. Ulangi perintah *.buatdaget*.')
  const key = code.toLowerCase()
  const codes = redeemLoad()
  if (codes[key]) return reply(`❌ Kode *${codes[key].code}* masih aktif. Ulangi dengan kode lain.`)
  const pr = pinjolSettle(userKey)
  const before = rec.wallet
  if (before < total) return reply(`❌ Saldo tidak cukup. Total biaya ${rp(total)} (${rp(amount)} × ${quota}), saldo kamu ${rp(before)}.` + pinjolTail(pr))
  rec.wallet = before - total
  codes[key] = { code, amount, quota, used: new Set(), pembuat: userKey, jenis: 'daget' }
  if (!redeemPersist()) {
    delete codes[key]
    rec.wallet = before
    return reply('❌ Gagal menyimpan kode ke data_redeem.json. Wallet tidak dipotong, coba lagi sebentar lagi.')
  }
  userSave()
  api.medali?.catat?.(userKey, 'daget', total, c)
  log(`🎟️ .buatdaget ${code} ${amount} x${quota} oleh ${userKey} (-${total})`)
  return reply(`✅ *KODE DAGET DIBUAT*\n${THIN}\n🎟️ Kode: *${code}* (tidak peka huruf besar/kecil)\n💰 Hadiah: ${rp(amount)} per pemain\n👥 Kuota: ${quota} pemain\n💸 Dipotong dari walletmu: ${rp(total)}\n💰 Saldo: ${rp(rec.wallet)}\nPemain klaim dengan: *.daget ${code}*` + pinjolTail(pr))
}

// .batalkandaget [kode|semua] — batalkan daget buatan sendiri. Dana kembali = jumlah × sisa kuota
// (klaim yang sudah diambil orang lain tidak ditarik). Kode yang sudah habis klaim sudah terhapus dari data.
async function cmdBatalkanDaget(c) {
  const { NEED_DAFTAR, THIN, WALLET_MAX, log, playerSelf, rp, userSave } = core
  const { arg, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  const tok = String(arg || '').trim().split(/\s+/)[0] || ''
  const usage = '🧾 Gunakan: *.batalkandaget <kode>* atau *.batalkandaget semua*\nDana kembali = jumlah × sisa kuota yang belum diklaim. Klaim yang sudah diambil orang lain tidak ditarik.'
  if (!tok) return reply(usage)
  const codes = redeemLoad()
  const semua = /^(semua|all)$/i.test(tok)
  const punyaku = (k, r) => r.jenis === 'daget' && r.pembuat === me.key && k
  if (!semua) {
    const id = tok.toLowerCase()
    const r = codes[id]
    if (!r || r.jenis !== 'daget' || r.pembuat !== me.key) {
      return reply('❌ Kode daget tidak valid, sudah dibatalkan, atau sudah diklaim semua.')
    }
    const refund = r.amount * r.quota
    const sisaKuota = r.quota
    const diklaim = r.used.size
    delete codes[id]
    if (!redeemPersist()) {
      codes[id] = r
      return reply('❌ Gagal menyimpan data daget. Coba lagi sebentar lagi.')
    }
    const before = me.rec.wallet
    me.rec.wallet = Math.min(WALLET_MAX, before + refund)
    const kembali = me.rec.wallet - before
    userSave()
    log(`🧾 .batalkandaget ${r.code} oleh ${me.key}: kembali ${kembali} (sisa kuota ${sisaKuota}, diklaim ${diklaim})`)
    return reply(`✅ *DAGET DIBATALKAN*\n${THIN}\n🎟️ Kode: *${r.code}*\n👥 Sisa kuota belum diklaim: ${sisaKuota}\n🙋 Sudah diklaim: ${diklaim} pemain\n💸 Dana kembali: ${rp(kembali)}${kembali < refund ? ` (terpotong batas wallet ${rp(WALLET_MAX)})` : ''}\n💰 Saldo: ${rp(me.rec.wallet)}`)
  }
  const target = Object.entries(codes).filter(([k, r]) => punyaku(k, r))
  if (!target.length) return reply('❌ Tidak ada daget aktif milikmu untuk dibatalkan. Semua dagetmu mungkin sudah diklaim habis atau sudah dibatalkan.')
  const refund = target.reduce((s, [, r]) => s + r.amount * r.quota, 0)
  const sisaKuota = target.reduce((s, [, r]) => s + r.quota, 0)
  const simpanan = new Map(target.map(([k, r]) => [k, r]))
  for (const [k] of target) delete codes[k]
  if (!redeemPersist()) {
    for (const [k, r] of simpanan) codes[k] = r
    return reply('❌ Gagal menyimpan data daget. Coba lagi sebentar lagi.')
  }
  const before = me.rec.wallet
  me.rec.wallet = Math.min(WALLET_MAX, before + refund)
  const kembali = me.rec.wallet - before
  userSave()
  log(`🧾 .batalkandaget semua oleh ${me.key}: ${target.length} kode, kembali ${kembali}`)
  return reply(`✅ *SEMUA DAGET DIBATALKAN*\n${THIN}\n🎟️ Jumlah kode: ${target.length}\n👥 Sisa kuota belum diklaim: ${sisaKuota}\n💸 Dana kembali: ${rp(kembali)}${kembali < refund ? ` (terpotong batas wallet ${rp(WALLET_MAX)})` : ''}\n💰 Saldo: ${rp(me.rec.wallet)}\nKlaim yang sudah diambil orang lain tidak ditarik.`)
}

// .batalkanredeem [kode|semua] — owner menghapus kode .setredeem. Wallet pemain yang sudah klaim tidak diubah.
async function cmdBatalkanRedeem(c) {
  const { THIN, log } = core
  const { arg, isOwner, reply } = c
  if (!isOwner) return reply('❌ Khusus owner.')
  const tok = String(arg || '').trim().split(/\s+/)[0] || ''
  const usage = '🧾 Gunakan: *.batalkanredeem <kode>* atau *.batalkanredeem semua* (khusus owner)\nDana yang sudah diklaim pemain tidak ditarik dari wallet mereka.'
  if (!tok) return reply(usage)
  const codes = redeemLoad()
  const semua = /^(semua|all)$/i.test(tok)
  if (!semua) {
    const id = tok.toLowerCase()
    const r = codes[id]
    if (!r || r.jenis !== 'redeem') return reply('❌ Kode redeem tidak valid atau sudah dihapus.')
    delete codes[id]
    if (!redeemPersist()) {
      codes[id] = r
      return reply('❌ Gagal menyimpan data redeem. Coba lagi sebentar lagi.')
    }
    log(`🧾 .batalkanredeem ${r.code} oleh owner (sisa kuota ${r.quota}, diklaim ${r.used.size})`)
    return reply(`🗑️ *REDEEM DIHAPUS*\n${THIN}\n🎟️ Kode: *${r.code}*\n👥 Sisa kuota: ${r.quota}\n🙋 Sudah diklaim: ${r.used.size} pemain\nℹ️ Wallet pemain yang sudah klaim tidak diubah.`)
  }
  const target = Object.entries(codes).filter(([, r]) => r.jenis === 'redeem')
  if (!target.length) return reply('❌ Tidak ada kode redeem untuk dihapus.')
  const simpanan = new Map(target.map(([k, r]) => [k, r]))
  for (const [k] of target) delete codes[k]
  if (!redeemPersist()) {
    for (const [k, r] of simpanan) codes[k] = r
    return reply('❌ Gagal menyimpan data redeem. Coba lagi sebentar lagi.')
  }
  log(`🧾 .batalkanredeem semua oleh owner: ${target.length} kode`)
  return reply(`🗑️ *SEMUA REDEEM DIHAPUS*\n${THIN}\n🎟️ Jumlah kode: ${target.length}\nℹ️ Wallet pemain yang sudah klaim tidak diubah.`)
}

async function cmdRedeem(c) {
  const { DEAD_TEXT, NEED_DAFTAR, THIN, WALLET_MAX, fmtAfkDur, judolGet, log, pinjolSettle, pinjolTail, playerSelf, rp, userSave } = core
  const { arg, cmd = '.redeem', reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return reply(DEAD_TEXT.redeem)
  const code = String(arg || '').split(/\s+/)[0].toLowerCase()
  if (!code) return reply(`🎟️ Gunakan: *${cmd} <kode>*`)
  const pr = pinjolSettle(me.key) // auto-debet pinjol dulu, seperti perintah game lain
  const now = Date.now()
  let f = redeemFails.get(me.key)
  if (f && now - f.first > REDEEM_FAIL_WINDOW_MS) { redeemFails.delete(me.key); f = null }
  if (f && f.n >= REDEEM_FAIL_MAX) return reply(`⏳ Terlalu banyak salah kode. Coba lagi ${fmtAfkDur(Math.min(f.first + REDEEM_FAIL_WINDOW_MS - now + 59999, REDEEM_FAIL_WINDOW_MS))} lagi.` + pinjolTail(pr))
  const codes = redeemLoad()
  const r = codes[code]
  if (!r) {
    if (!f) { f = { n: 0, first: now }; redeemFails.set(me.key, f) }
    f.n += 1
    return reply('❌ Kode tidak valid atau sudah habis.' + pinjolTail(pr))
  }
  if (r.used.has(me.key)) return reply('❌ Kamu sudah pernah memakai kode ini.' + pinjolTail(pr))
  const before = me.rec.wallet
  const quotaLama = r.quota
  const habis = quotaLama - 1 <= 0
  me.rec.wallet = Math.min(WALLET_MAX, before + r.amount)
  r.used.add(me.key)
  r.quota = quotaLama - 1
  if (habis) delete codes[code]
  if (!redeemPersist()) {
    me.rec.wallet = before
    r.used.delete(me.key)
    r.quota = quotaLama
    if (habis) codes[code] = r
    return reply('❌ Gagal menyimpan data kode. Coba lagi sebentar lagi.' + pinjolTail(pr))
  }
  redeemFails.delete(me.key)
  userSave()
  api.medali?.catat?.(me.key, 'redeem', 1, c)
  log(`🎟️ ${cmd} ${r.code} ${me.key} +${me.rec.wallet - before} (sisa kuota ${Math.max(0, r.quota)})`)
  return reply(`🎟️ *${cmd === '.daget' ? 'DAGET' : 'REDEEM'} BERHASIL*\n${THIN}\nKode: ${r.code}\n💰 +${rp(me.rec.wallet - before)} masuk ke walletmu.\nSaldo: ${rp(me.rec.wallet)}` + pinjolTail(pr))
}

const HANDLERS = {
  '.wallet': cmdWallet,
  '.daily': cmdDaily,
  '.transferwallet': cmdTransfer,
  '.bansos': cmdBansos,
  '.redeem': cmdRedeem,
  // .daget berisi '|' = buat daget (jumlah|kode|kuota); tanpa '|' = klaim (kode tidak boleh memuat '|')
  '.daget': (c) => (String(c.arg || '').includes('|') ? cmdBuatDaget(c) : cmdRedeem(c)),
  '.buatdaget': cmdBuatDaget,
  '.batalkandaget': cmdBatalkanDaget,
  '.batalkanredeem': cmdBatalkanRedeem,
  '.topsultan': cmdTopSultan,
  '.topbottom': cmdTopBottom,
  '.copet': cmdCopet,
  '.tambahwallet': cmdWalletAdmin,
  '.kurangiwallet': cmdWalletAdmin,
  '.setredeem': cmdSetRedeem,
}

return {
  name: 'wallet',
  menuOrder: 1,
  menus: {
    ekonomi: (cf) => `_Wallet_
▸ *.wallet [nomor/@tag]* — cek saldo sendiri atau orang lain lewat nomor/tag/reply (perlu .daftar)
▸ *.daily* — Rp60.000 + XP tiap 24 jam, XP naik mengikuti streak (perlu .daftar)
▸ *.bansos* — klaim bansos mingguan (perlu .daftar; sekali tiap ${core.PENGATURAN.v.bansos_cooldown_hari} hari)
▸ *.transferwallet <nomor/@tag> <jumlah/all>* — kirim saldo (perlu .daftar)
▸ *.redeem <kode>* — tukar kode, sekali per pemain (perlu .daftar)
▸ *.daget <kode>* — tukar kode daget buatan pemain, sekali per pemain (perlu .daftar)
▸ *.buatdaget <jumlah>|<kode>|<kuota>* — buat kode daget dari walletmu, total jumlah × kuota dipotong setelah konfirmasi (perlu .daftar; alias ${aliasTeks('.buatdaget', { tebal: true, pemisah: ' / ' })} / *.daget <jumlah>|<kode>|<kuota>*)
▸ *.batalkandaget <kode|semua>* — batalkan daget buatanmu, dana sisa kuota yang belum diklaim kembali ke walletmu
▸ *.copet <@tag/nomor>* — curi ${String(core.PENGATURAN.v.copet_persen).replace('.', ',')}% wallet orang lain (peluang ${String(core.PENGATURAN.v.copet_peluang).replace('.', ',')}%, jeda ${String(core.PENGATURAN.v.copet_cooldown_jam).replace('.', ',')} jam; perlu .daftar; uang di .bank aman)
▸ *.topsultan* — 10 total uang tertinggi, wallet + bank (alias ${aliasTeks('.topsultan', { tebal: true, pemisah: ' / ' })})
▸ *.topbottom* — 10 total uang terendah di atas Rp0, wallet + bank (alias ${aliasTeks('.topbottom', { tebal: true, pemisah: ' / ' })})`,
    pengaturan: (cf) => `▸ *.tambahwallet <nomor/@tag> <jumlah>* — tambah saldo uji (owner; alias ${aliasTeks('.tambahwallet', { tebal: true, pemisah: ' / ' })})
▸ *.kurangiwallet <nomor/@tag> <jumlah/all>* — kurangi saldo uji (owner; alias ${aliasTeks('.kurangiwallet', { tebal: true, pemisah: ' / ' })})
▸ *.setredeem <jumlah>|<kode>|<kuota>* — buat kode redeem, tersimpan permanen di data_redeem.json (owner)
▸ *.batalkanredeem <kode|semua>* — hapus kode redeem buatan owner; wallet pemain yang sudah klaim tidak diubah (owner)`,
  },
  cmds: Object.keys(HANDLERS),
  run: (c) => HANDLERS[c.cmd](c),
  expose: { profileLine, dagetGo },
}
}
