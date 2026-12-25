// modul/judi/index.js — dipindahkan dari virgobot.js. Data & mesin permainan tetap di file utama (api.core).
module.exports = (api) => {
const core = api.core

// ===== Animasi putar (edit pesan WA) + pengaman race =====
// Hasil spin SELALU ditentukan & disimpan lebih dulu oleh slotExecute (sinkron), animasi hanya menampilkan hasil yang sudah final.
// Animasi sama untuk semua mode/RTP/hasil (jumlah frame dan jeda tidak bergantung hasil), jadi tidak membocorkan setelan.
const SLOT_SPIN_SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣', '💎']
const SLOT_HIGH = ['⭐', '7️⃣', '💎']
const SLOT_START_DELAY_MIN = 400 // jeda awal sebelum bot mulai membalas (di luar jeda "mengetik" milik send(): 1-2 dtk)
const SLOT_START_DELAY_MAX = 1000
// Rencana animasi: JUMLAH frame selalu sama (7 keadaan pesan = 1 kirim + 6 edit termasuk hasil akhir), jeda makin lambat menuju gulungan terakhir.
// Gulungan berhenti satu per satu dari kiri; yang belum berhenti masih berputar acak. Bagian kepala pesan (judul, garis, baris gulungan, garis)
// sama persis dengan hasil akhir (slotText di _inti/slot.js), jadi tata letaknya tidak melompat saat hasil muncul.
// Satu-satunya variasi: jeda sebelum hasil akhir diperpanjang (suspense) bila dua gulungan pertama kembar atau sama-sama simbol tinggi.
// Itu hanya bergantung pada simbol yang SUDAH terlihat pemain, tidak pada mode/RTP/hasil, jadi tidak membocorkan setelan.
const SLOT_PLAN = [
  { locked: 0, note: 'MEMUTAR', wait: [0, 0] }, // frame 0 = pesan pertama
  { locked: 0, note: 'MEMUTAR', wait: [600, 900] },
  { locked: 1, note: 'REEL 1 TERKUNCI', wait: [700, 1000] },
  { locked: 1, note: 'MELAMBAT', wait: [900, 1200] },
  { locked: 2, note: 'REEL 2 TERKUNCI', wait: [1000, 1400] },
  { locked: 2, note: null, wait: [900, 1200] }, // catatan diisi saat jalan (tegang / biasa)
]
const SLOT_WAIT_FINAL = [1100, 1500]
const SLOT_WAIT_FINAL_TEGANG = [2000, 2600]
const SLOT_ANIM_MAX_PARALLEL = 4 // animasi serentak maksimum; selebihnya langsung hasil akhir (identik) supaya WA tidak kebanjiran edit
const slotBusy = new Set() // pemain yang .slot-nya sedang berjalan: .slot kedua dari pemain yang sama diabaikan sampai selesai
let slotAnimating = 0
const spinSym = () => SLOT_SPIN_SYMBOLS[Math.floor(Math.random() * SLOT_SPIN_SYMBOLS.length)]
const slotTegang = (reels) => reels[0] === reels[1] || (SLOT_HIGH.includes(reels[0]) && SLOT_HIGH.includes(reels[1]))
const SLOT_LINE = '━━━━━━━━━━━━━━━━' // sama dengan slotText
// locked = jumlah gulungan (dari kiri) yang sudah berhenti di simbol aslinya; sisanya masih berputar acak.
function slotFrame(reels, locked, idx, note) {
  let cells
  do { cells = reels.map((s, i) => (i < locked ? s : spinSym())) } while (cells[0] === cells[1] && cells[1] === cells[2]) // baris putaran tidak boleh kebetulan tampak seperti kemenangan palsu
  const bar = '▰'.repeat(idx + 1) + '▱'.repeat(SLOT_PLAN.length - idx - 1)
  return `🎰 *SLOT MACHINE*\n${SLOT_LINE}\n▸ ${cells.join(' ┃ ')} ◂\n${SLOT_LINE}\n⚙️ ${note} ${bar}`
}
async function slotPlay(c, res, finalText) {
  const sockNow = () => api.getSock() || c.sock // soket bisa berganti saat reconnect
  const edit = (key, text) => sockNow().sendMessage(c.jid, { text, edit: key })
  const finish = async (key) => {
    if (key) {
      try { await edit(key, finalText); return } catch (e) { core.log(`⚠️ .slot gagal edit hasil akhir: ${String(e.message).split('\n')[0]}`) }
    }
    await c.reply(finalText) // cadangan: hasil akhir tetap sampai walau edit gagal
  }
  if (slotAnimating >= SLOT_ANIM_MAX_PARALLEL || api.isShuttingDown()) return c.reply(finalText)
  slotAnimating++
  const tegang = slotTegang(res.reels)
  const noteOf = (i) => SLOT_PLAN[i].note || (tegang ? 'TEGANG...' : 'REEL 3 BERHENTI...')
  const frameAt = (i) => slotFrame(res.reels, SLOT_PLAN[i].locked, i, noteOf(i))
  let key = null
  try {
    const sent = await c.send({ text: frameAt(0) }, { quoted: c.msg })
    key = sent?.key || null
    for (let i = 1; i < SLOT_PLAN.length && key; i++) {
      await api.sleep(api.rand(SLOT_PLAN[i].wait[0], SLOT_PLAN[i].wait[1]))
      if (api.isShuttingDown()) break
      try { await edit(key, frameAt(i)) } catch (e) { core.log(`⚠️ .slot gagal edit animasi: ${String(e.message).split('\n')[0]}`); break }
    }
    const w = tegang ? SLOT_WAIT_FINAL_TEGANG : SLOT_WAIT_FINAL
    if (key && !api.isShuttingDown()) await api.sleep(api.rand(w[0], w[1])) // jangan tunda shutdown demi frame terakhir
    await finish(key)
  } finally { slotAnimating-- }
}

async function cmdSlot(c) {
  const { BANSOS_TEXT, DEAD_TEXT, NEED_DAFTAR, SLOT_COOLDOWN_MS, SLOT_MIN_BET, canNotify, gameAsk, judolGet, log, parseAmount, pinjolSettle, pinjolTail, playerSelf, rp, slotExecute, slotReplyError, slotSecretHint, slotText } = core
  const { arg, isOwner } = c
  let reply = c.reply
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  if (judolGet(me.key)?.sudahmati) return reply(DEAD_TEXT.slot)
  if (slotBusy.has(me.key)) return // spin sebelumnya masih berjalan: abaikan diam-diam (tidak memakai jeda, tidak memotong saldo)
  const pjTail = pinjolTail(pinjolSettle(me.key)) // auto-debet pinjol sebelum taruhan dihitung; kabar dan penagih ikut di balasan
  if (pjTail) reply = (t) => c.reply(t + pjTail)
  const tok = arg.split(/\s+/)[0]
  const all = tok.toLowerCase() === 'all'
  const bet = all ? me.rec.wallet : parseAmount(tok)
  if (all && bet < SLOT_MIN_BET) return reply(`❌ Saldo tidak cukup untuk all in. Taruhan minimal ${rp(SLOT_MIN_BET)}, saldo kamu ${rp(me.rec.wallet)}.`)
  if (!bet) return reply(`🎰 Gunakan: *.slot <taruhan>* atau *.slot all* (all in seluruh saldo)\nContoh: .slot 5000\nTaruhan minimal ${rp(SLOT_MIN_BET)}.`)
  if (bet < SLOT_MIN_BET) return reply(`❌ Taruhan minimal ${rp(SLOT_MIN_BET)}.`)
  if (me.rec.wallet < bet) return reply(`❌ Saldo tidak cukup. Saldo kamu ${rp(me.rec.wallet)}.`)
  if (!isOwner && !canNotify(`slot:${me.key}`, SLOT_COOLDOWN_MS)) return // jeda hanya dihitung untuk taruhan yang valid
  if (!judolGet(me.key)?.bansos) return gameAsk(c, 'bansos', { userKey: me.key, bet, all }, BANSOS_TEXT)
  // Dari sini sampai slotBusy.add TIDAK ada await, jadi dua pesan .slot bersamaan dari pemain yang sama tidak bisa lolos keduanya.
  slotBusy.add(me.key)
  try {
    await api.sleep(api.rand(SLOT_START_DELAY_MIN, SLOT_START_DELAY_MAX)) // delay balasan awal anti-spam
    const res = slotExecute(me.key, bet) // sinkron: saldo dicek ulang, dipotong, dan hasil disimpan sekaligus
    if (res.error) return await reply(slotReplyError(res))
    log(`🎰 .slot ${me.key} taruhan ${bet} -> ${res.outcome}`)
    if (all) { try { api.medali?.catat?.(me.key, 'finansial', 'slot', c) } catch {} } // langkah Financial Freedom...? wajib .slot all
    return await slotPlay(c, res, slotText(res) + slotSecretHint(me.key) + (pjTail || ''))
  } finally { slotBusy.delete(me.key) }
}

// Statistik pribadi .slot (data: judol.slotStat, dicatat di slotExecute). Hanya baca; tidak ada auto-debet.
function slotStatBlock(j) {
  const { rp } = core
  const st = j?.slotStat || {}
  const total = Math.max(0, Math.floor(Number(j?.totalSpin) || 0))
  const catat = (st.menang || 0) + (st.seri || 0) + (st.kalah || 0)
  if (!total) return null
  let t = `🎰 Total spin: *${total}*\n`
  if (catat > 0) {
    const pct = (n) => `${Math.round((n / catat) * 100)}%`
    t += `✅ Menang: ${st.menang} (${pct(st.menang)})  🤝 Seri: ${st.seri}  ❌ Kalah: ${st.kalah}\n`
    t += `💎 Jackpot: ${st.jackpot}  🌟 Menang besar: ${st.besar}\n`
    t += `🏆 Untung terbesar: ${st.untungMaks > 0 ? '+' + rp(st.untungMaks) : '-'}\n`
    t += `🔥 Rekor combo: ${st.comboMaks > 0 ? st.comboMaks + 'x' : '-'}\n`
    t += `💸 Taruhan terbesar: ${st.taruhanMaks > 0 ? rp(st.taruhanMaks) : '-'}\n`
    if (catat < total) t += `_Rincian dihitung sejak fitur statistik aktif (${catat} dari ${total} spin)._\n`
  } else t += `_Rincian menang/kalah mulai dihitung dari spin berikutnya._\n`
  return t
}

async function cmdSlotStat(c) {
  const { NEED_DAFTAR, THIN, findPlayerTarget, judolGet, playerMention, playerSelf, userData } = core
  const { arg, msg, send, reply } = c
  const me = await playerSelf(c)
  const firstTok = String(arg || '').split(/\s+/).filter(Boolean)[0] || ''
  const t = await findPlayerTarget(c, firstTok.startsWith('@') ? '' : firstTok)
  if (t.error) return reply(t.error)
  const other = !t.none && (!me.key || t.key !== me.key)
  if (other && !t.key) return reply('❌ Pengguna itu belum terdaftar.')
  if (!other && !me.key) return reply(NEED_DAFTAR)
  const key = other ? t.key : me.key
  const body = slotStatBlock(judolGet(key))
  const nama = userData[key]?.nama || 'Pengguna'
  if (!body) return reply(other ? `📊 *STATISTIK SLOT*\n${THIN}\n${nama} belum pernah main slot.` : `📊 *STATISTIK SLOT*\n${THIN}\nKamu belum pernah main slot. Coba *.slot 1000*`)
  const who = other ? playerMention(userData[key], t.mention) : nama
  return send({ text: `📊 *STATISTIK SLOT*\n${THIN}\n👤 ${who}\n${body}${THIN}\nPapan peringkat: *.topslot*`, mentions: other && t.mention ? [t.mention] : [] }, { quoted: msg })
}

// Papan peringkat: .topslot [untung|spin|combo]
const TOPSLOT_MODE = {
  untung: { judul: 'UNTUNG TERBESAR', ambil: (j) => j.slotStat?.untungMaks || 0, tampil: (n) => '+' + core.rp(n) },
  spin: { judul: 'PALING RAJIN MAIN', ambil: (j) => j.totalSpin || 0, tampil: (n) => `${n} spin` },
  combo: { judul: 'REKOR COMBO', ambil: (j) => j.slotStat?.comboMaks || 0, tampil: (n) => `${n}x berturut-turut` },
}
const TOPSLOT_ALIAS = { profit: 'untung', jackpot: 'untung', main: 'spin', total: 'spin', streak: 'combo' }
async function cmdTopSlot(c) {
  const { THIN, judolLoad, userLoad } = core
  const tok = String(c.arg || '').trim().toLowerCase().split(/\s+/)[0] || 'untung'
  const modeKey = TOPSLOT_MODE[tok] ? tok : TOPSLOT_ALIAS[tok]
  if (!modeKey) return c.reply('🎰 Gunakan: *.topslot* (untung terbesar), *.topslot spin*, atau *.topslot combo*')
  const mode = TOPSLOT_MODE[modeKey]
  const users = userLoad()
  const list = Object.entries(judolLoad())
    .map(([k, j]) => ({ nama: users[k]?.nama, n: mode.ambil(j), daftar: users[k]?.daftar || 0 }))
    .filter((x) => x.nama && x.n > 0)
    .sort((a, b) => b.n - a.n || a.daftar - b.daftar)
    .slice(0, 10)
  if (!list.length) return c.reply('🎰 Belum ada data slot untuk papan peringkat ini.')
  const medal = ['🥇', '🥈', '🥉']
  return c.reply(`🎰 *TOP SLOT — ${mode.judul}*\n${THIN}\n` + list.map((x, i) => `${medal[i] || `${i + 1}.`} ${x.nama} — ${mode.tampil(x.n)}`).join('\n') + `\n${THIN}\nPilihan: *.topslot* · *.topslot spin* · *.topslot combo*`)
}

async function cmdKirimBansos(c) {
  const { WALLET_MAX, judolGet, judolLoad, log, parseAmount, rp, userData, userLoad, userSave } = core
  const { arg, isOwner, reply } = c
  if (!isOwner) return
  const amount = parseAmount(arg.split(/\s+/)[0])
  if (!amount) return reply('Gunakan: *.kirimbansos <jumlah>*\nContoh: .kirimbansos 10000')
  userLoad(); judolLoad()
  let sent = 0; let skipped = 0; let dead = 0
  for (const [k, rec] of Object.entries(userData)) {
    const j = judolGet(k)
    if (j?.sudahmati) { dead++; continue }
    if (j?.bansos) { skipped++; continue }
    rec.wallet = Math.min(WALLET_MAX, rec.wallet + amount)
    sent++
  }
  if (sent) userSave()
  log(`🏛️ .kirimbansos ${amount}: ${sent} penerima, ${skipped} dilewati${dead ? `, ${dead} almarhum` : ''}`)
  return reply(`✅ Bansos ${rp(amount)} terkirim ke ${sent} pemain tanpa pemberitahuan.\n⏭️ ${skipped} pemain dilewati (tercatat main slot).` + (dead ? `\n☠️ ${dead} pemain almarhum dilewati.` : ''))
}

// Pengaturan mesin slot (owner) lewat satu perintah: .settingslot <adaptif|normal|gacor|rtp <angka/preset>>
// Disimpan di config.json (conf.slotMode + conf.slotRtp); hanya satu mode aktif dalam satu waktu:
//  adaptif (slotMode 'off')   = mode adaptif lama (umpan lalu jerat, pity, dll.)
//  normal  (slotMode 'on')    = tabel tetap RTP 95 (di config.json tetap disimpan sebagai 'on'; kata 'on' masih diterima sebagai alias)
//  gacor   (slotMode 'gacor') = tabel tetap RTP 120
//  rtp     (slotMode 'rtp')   = RTP bebas 0-321 sesuai conf.slotRtp (>= 320,6 = semua spin menang) (nilainya tetap tersimpan saat pindah ke mode lain)
const SLOT_RTP_PRESETS = { pelit: 70, normal: 95, adil: 100, gacor: 120, maks: 321 }
const SLOT_RTP_FULLWIN = 320.6 // di atas ini semua spin menang (tabel dijepit di slot.js)
const slotModeLabel = (cf) => (core.slotModeOf(cf) === 'rtp' ? `RTP bebas ${cf.slotRtp}%${cf.slotRtp >= SLOT_RTP_FULLWIN ? ' (semua spin menang)' : ''}` : core.SLOT_MODE_LABEL[core.slotModeOf(cf)])

async function cmdSettingSlot(c) {
  const { loadConf, log, saveConf } = core
  const { arg, isOwner, from, reply } = c
  if (!isOwner) return
  const [v = '', v2 = ''] = arg.trim().toLowerCase().split(/\s+/)
  const conf = loadConf()
  const usage = `🎰 *SETTING SLOT*\nMode sekarang: *${slotModeLabel(conf)}* (RTP tersimpan: ${conf.slotRtp}%)\n`
    + `Gunakan:\n`
    + `▸ *.settingslot adaptif* — mode adaptif lama\n`
    + `▸ *.settingslot normal* — normal (RTP 95)\n`
    + `▸ *.settingslot gacor* — condong untung (RTP 120)\n`
    + `▸ *.settingslot rtp <0-321>* — RTP bebas (321/maks = semua spin menang). Preset: ${Object.entries(SLOT_RTP_PRESETS).map(([k, n]) => `${k}=${n}`).join(', ')}\n`
    + `RTP 100 = adil. Di bawah 100 condong merugikan pemain, di atas 100 condong menguntungkan.`
  if (v === 'adaptif' || v === 'adaptive' || v === 'off') conf.slotMode = 'off'
  else if (v === 'normal' || v === 'on') conf.slotMode = 'on'
  else if (v === 'gacor') conf.slotMode = 'gacor'
  else if (v === 'rtp') {
    const t = v2.replace('%', '').replace(',', '.')
    let rtp
    if (Object.prototype.hasOwnProperty.call(SLOT_RTP_PRESETS, t)) rtp = SLOT_RTP_PRESETS[t]
    else if (/^\d{1,3}(\.\d+)?$/.test(t)) rtp = Math.round(Number(t) * 10) / 10
    if (rtp === undefined || rtp < 0 || rtp > 321) return reply(usage)
    conf.slotRtp = rtp
    conf.slotMode = 'rtp'
  } else return reply(usage)
  conf.slotNormal = conf.slotMode !== 'off'
  saveConf(conf)
  log(`🎰 .settingslot ${conf.slotMode}${conf.slotMode === 'rtp' ? ` ${conf.slotRtp}` : ''} oleh ${from}`)
  return reply(`✅ Mode slot sekarang: *${slotModeLabel(conf)}*.`)
}

async function cmdTobat(c) {
  const { NEED_DAFTAR, THIN, TOBAT_COOLDOWN_MS, fmtAfkDur, judolGet, judolSave, log, playerSelf, tobatApply } = core
  const me = await playerSelf(c)
  if (!me.key) return c.reply(NEED_DAFTAR)
  const r = tobatApply(judolGet(me.key), Date.now())
  if (r.error === 'tunggu') return c.reply(`⏳ *TOBAT*\n${THIN}\nPintunya tetap ada, tapi belum 24 jam sejak tobat terakhir.\n⏰ Bisa lagi ${fmtAfkDur(Math.min(r.wait + 59999, TOBAT_COOLDOWN_MS - 1))} lagi.`)
  if (!r.ok) return c.reply('🙏 Kamu tidak tercatat di database judol. Bansosmu aman, tidak ada yang perlu dihapus.')
  judolSave()
  api.medali?.catat?.(me.key, 'tobat', 1, c)
  log(`🙏 .tobat ${me.key}`)
  return c.reply(`🙏 *TOBAT*\n${THIN}\nStatus judolmu dihapus dari database. Kamu bisa menerima bansos lagi.\n⚠️ Kalau main judi lagi, peringatan *akan masuk database* muncul kembali.\n⏳ Tobat berikutnya baru bisa 24 jam lagi.`)
}

const HANDLERS = {
  '.slot': cmdSlot,
  '.slotstat': cmdSlotStat,
  '.topslot': cmdTopSlot,
  '.tobat': cmdTobat,
  '.settingslot': cmdSettingSlot,
  '.kirimbansos': cmdKirimBansos,
}

return {
  name: 'judi',
  menuOrder: 2,
  menus: {
    ekonomi: (cf) => `_Judi_ (perlu .daftar)
▸ *.slot <taruhan/all>* — min Rp1.000, animasi putar + combo + rekor
▸ *.slotstat* — statistik slotmu (atau *.slotstat @user*)
▸ *.topslot* — papan peringkat slot (untung / spin / combo)
▸ *.tobat* — hapus status judol agar bisa terima bansos (jeda 24 jam)`,
    rahasia: (cf) => `🎰 *.settingslot adaptif/normal/gacor/rtp <0-321>* — atur mesin slot (owner): adaptif = mode adaptif lama, normal = RTP 95, gacor = RTP 120, rtp = RTP bebas (preset: pelit=70, normal=95, adil=100, gacor=120, maks=321 = semua spin menang). Status sekarang: *${slotModeLabel(cf)}*. Tanpa argumen menampilkan status. Non-owner tidak dibalas.
🏛️ *.kirimbansos <jumlah>* — kirim saldo ke semua pemain terdaftar tanpa pemberitahuan, pemain yang tercatat main slot dilewati (owner). Non-owner tidak dibalas.`,
  },
  cmds: Object.keys(HANDLERS),
  run: (c) => HANDLERS[c.cmd](c),
}
}
