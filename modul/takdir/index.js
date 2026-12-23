// modul/takdir/index.js — dipindahkan dari virgobot.js. Data & mesin permainan tetap di file utama (api.core).
const { aliasTeks } = require('../_inti/alias')
module.exports = (api) => {
const core = api.core

async function cmdVasektomi(c) {
  const { DEAD_TEXT, VASEKTOMI_SUDAH_TEXT, VASEKTOMI_TEXT, gameAsk, judolEnsure, playerSelf } = core
  const me = await playerSelf(c)
  if (!me.key) return // perintah rahasia: pengguna yang belum daftar tidak ditanggapi
  const j = judolEnsure(me.key)
  if (j.sudahmati) return c.reply(DEAD_TEXT.vasektomi)
  if (j.sudahvasektomi) return c.reply(VASEKTOMI_SUDAH_TEXT)
  return gameAsk(c, 'vasektomi', { userKey: me.key }, VASEKTOMI_TEXT)
}

async function cmdJualOrgan(c) {
  const { DEAD_TEXT, ORGAN_MAX, ORGAN_TEXT_1, ORGAN_TUTUP_TEXT, PENGATURAN, gameAsk, judolEnsure, playerSelf } = core
  const me = await playerSelf(c)
  if (!me.key) return // perintah rahasia: pengguna yang belum daftar tidak ditanggapi
  if (PENGATURAN?.v?.jualorgan_aktif === false) return c.reply(ORGAN_TUTUP_TEXT)
  const j = judolEnsure(me.key)
  if (j.sudahmati) return c.reply(DEAD_TEXT.jualorgan)
  if (j.jualorgan >= ORGAN_MAX) return c.reply('🏥 Tidak ada lagi organ yang tersisa untuk dijual. Pasar gelap sudah menutup bukumu.')
  return gameAsk(c, 'organ1', { userKey: me.key }, ORGAN_TEXT_1)
}

// .revive <nomor|@tag|reply> [dana]  — orang LAIN membayar ritual untuk menghidupkan pemain yang sudah meninggal.
// dana: "70jt", "50.000.000", "0"/"nol"/"tanpa" (tanpa persembahan = peluang 0%); tanpa angka dana = 0. Dana penuh = setelan revive_biaya (bawaan 70 juta).
const DANA_NOL = /^(0|nol|tanpa)$/i
async function cmdRevive(c) {
  const { reviveBiaya, REVIVE_HABIS_TEXT, REVIVE_USAGE, findPlayerTarget, gameAsk, judolGet, parseAmount, playerMention, playerSelf, reviveCek, reviveDanaEfektif, revivePeluang, revivePersenTeks, rp, userData } = core
  const me = await playerSelf(c)
  if (!me.key) return // perintah rahasia: pengguna yang belum daftar tidak ditanggapi
  const ctx = c.m.extendedTextMessage?.contextInfo
  const hasCtx = !!(ctx?.mentionedJid?.length || ctx?.participant)
  const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
  const phoneLike = (t) => /^\+?\d{10,}$/.test(t)
  const isDana = (t) => DANA_NOL.test(t) || parseAmount(t) > 0
  let firstTok = ''; let danaTok = null
  if (toks.length >= 2) {
    danaTok = toks[toks.length - 1]
    if (!isDana(danaTok)) return c.reply(REVIVE_USAGE)
    firstTok = toks[0].startsWith('@') ? '' : toks[0]
  } else if (toks.length === 1) {
    const t0 = toks[0]
    if (phoneLike(t0)) firstTok = t0
    else if (hasCtx && isDana(t0)) danaTok = t0
    else if (hasCtx && t0.startsWith('@')) firstTok = ''
    else return c.reply(REVIVE_USAGE)
  }
  const BIAYA = reviveBiaya()
  let dana = 0 // tanpa angka dana = tanpa persembahan (peluang 0%)
  if (danaTok !== null) dana = DANA_NOL.test(danaTok) ? 0 : parseAmount(danaTok)
  const lebih = dana > BIAYA ? dana : 0
  dana = reviveDanaEfektif(dana)
  const t = await findPlayerTarget(c, firstTok)
  if (t.error) return c.reply(t.error)
  if (t.none) return c.reply(REVIVE_USAGE)
  if (!t.key) return c.reply('❌ Orang itu belum terdaftar. Suruh dia ketik *.daftar* dulu.')
  if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa memimpin ritual untuk menghidupkan orang lain.')
  if (t.key === me.key) return c.reply('🕯️ Arwah tidak bisa menghidupkan dirinya sendiri. Harus orang lain yang memimpin ritual.')
  const jt = judolGet(t.key)
  if (!jt || !jt.sudahmati) return // masih hidup: tidak ada balasan (perintah rahasia)
  const cek = reviveCek(me.key, t.key, dana)
  if (cek.error === 'pembayarmati') return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa memimpin ritual untuk menghidupkan orang lain.')
  if (cek.error === 'habis') return c.reply(REVIVE_HABIS_TEXT)
  if (cek.error === 'saldo') return c.reply(`❌ Saldo tidak cukup untuk persembahan ${rp(dana)}. Saldo kamu ${rp(cek.saldo)}.\nKurangi dananya: *.revive <nomor/@tag> <dana>* (peluang berhasil mengikuti besar dana).`)
  if (cek.error) return
  const who = playerMention(userData[t.key], t.mention)
  const persen = revivePersenTeks(revivePeluang(dana))
  const peringatan = dana >= BIAYA
    ? `✅ Persembahan penuh: peluang ritual berhasil *100%*.`
    : dana <= 0
      ? `⚠️ *PERINGATAN:* tanpa persembahan, peluang ritual berhasil *0%*. Ritual pasti gagal.`
      : `⚠️ *PERINGATAN:* dana kurang dari ${rp(BIAYA)}. Peluang ritual berhasil hanya *${persen}%*. Kalau gagal, dana hangus dan ${who} tetap di alam baka.`
  const text = `🕯️ *RITUAL PEMBANGKITAN*\nKamu akan menghidupkan kembali ${who} dari alam baka.\n\n` +
    `💰 Persembahan: *${rp(dana)}* (dipotong dari wallet-mu)${lebih ? `\nℹ️ Persembahan maksimal ${rp(BIAYA)}, kelebihannya tidak diambil.` : ''}\n\n` +
    `Apa kamu yakin membayarkan ritual dengan persembahan dana ${rp(dana)}?\n${peringatan}\n\n` +
    `Balas pesan ini dengan angka:\n1 — Yakin, lakukan ritual\n2 — Batal\n(berlaku 1 menit)`
  return gameAsk(c, 'revive', { payerKey: me.key, targetKey: t.key, dana, mention: t.mention }, text, t.mention ? [t.mention] : [])
}

const HANDLERS = {
  '.vasektomi': cmdVasektomi,
  '.jualorgan': cmdJualOrgan,
  '.revive': cmdRevive,
}

return {
  name: 'takdir',
  menuOrder: 4,
  menus: {
    rahasia: (cf) => `🩺 *.vasektomi* — program KB gubernur: bonus ${core.rp(core.VASEKTOMI_BONUS)} sekali seumur hidup, konfirmasi dengan balasan angka. Pemain yang belum daftar tidak dibalas.
🏥 *.jualorgan* (alias ${aliasTeks('.jualorgan', { tebal: true, pemisah: ' / ' })}) — jual organ maksimal ${core.ORGAN_MAX} kali, peluang bertahan hidup ${core.revivePersenTeks((core.organPeluang ? core.organPeluang() : 1 - core.ORGAN_DEATH) / 100)}% tiap jual, hadiah ${core.rp(core.organHadiah ? core.organHadiah() : core.ORGAN_PRIZE)} kalau selamat (atur di pengaturan.ini: jualorgan_peluang, jualorgan_hadiah). Saat ini pasar gelap ${core.PENGATURAN?.v?.jualorgan_aktif === false ? 'ditutup (jualorgan_aktif = tidak)' : 'buka'}. Pemain yang meninggal tidak bisa .slot, .vasektomi, .jualorgan, .pinjol, dan .bayarpinjol. Pemain yang belum daftar tidak dibalas.
✨ *.revive <nomor/@tag> [dana]* (alias ${aliasTeks('.revive', { tebal: true, pemisah: ' / ' })}) — orang LAIN menghidupkan pemain yang sudah meninggal lewat ritual berbayar. Persembahan penuh ${core.rp(core.reviveBiaya())} (setelan revive_biaya) dari wallet pembayar = berhasil 100%; dana lebih kecil boleh tapi peluang turun sebanding sampai 0% (tanpa dana), dana selalu hangus. Ada konfirmasi balasan angka dan peringatan peluang. Tanpa angka dana = 0 (peluang 0%). Pembayar yang sudah meninggal tidak bisa. Satu pemain hanya bisa dihidupkan sampai batas 3 kali (angka tidak ditampilkan). Pemain yang masih hidup atau pembayar yang belum daftar tidak dibalas.`,
  },
  cmds: Object.keys(HANDLERS),
  run: (c) => HANDLERS[c.cmd](c),
}
}
