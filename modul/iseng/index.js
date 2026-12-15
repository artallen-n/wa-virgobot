// modul/iseng/index.js — .kiss .pat .colek (hanya grup aktif; harus dinyalakan dulu dengan .iseng on oleh admin/owner).
// GIF diambil dari layanan pihak ketiga (nekos.best -> waifu.pics) atau folder lokal aset/gif/<aksi>/ sesuai
// pengaturan.ini [iseng] iseng_gif_sumber (api = pihak ketiga dulu, lokal = folder lokal dulu; sumber lain jadi cadangan).
// Target bisa membalas dengan me-reply (reply) pesan bot: ".pat back" atau ".pat balik" (aksi harus sama), peran ditukar sekali.
// Tanpa .daftar, tanpa wallet. State balasan "back" hanya di memori (hilang saat restart).
const fs = require('fs')
const path = require('path')

const AKSI = {
  '.kiss': { api: 'kiss', emoji: '(⁄ ⁄>⁄ω⁄<⁄ ⁄)♡', kata: 'mencium', balik: 'mencium balik' },
  '.pat': { api: 'pat', emoji: '(,,>﹏<,,)', kata: 'mengelus kepala', balik: 'mengelus balik kepala' },
  '.colek': { api: 'poke', emoji: '(๑°ㅁ°๑)‼', kata: 'mencolek', balik: 'mencolek balik' },
}
const KATA_BALIK = ['back', 'balik']
const GIF_TIMEOUT_MS = 8000
const GIF_MAX_BYTES = 8 * 1024 * 1024
// Layanan pihak ketiga tanpa API key. Format yang diharapkan: { results: [{ url }] } atau { url }.
const API_SOURCES = [
  { nama: 'nekos.best', url: (a) => `https://nekos.best/api/v2/${a}`, ambil: (j) => j?.results?.[0]?.url || j?.results?.[0]?.gif || '' },
  { nama: 'waifu.pics', url: (a) => `https://api.waifu.pics/sfw/${a}`, ambil: (j) => j?.url || '' },
]

module.exports = (api) => {
  const core = api.core
  const backMap = new Map() // id pesan bot -> { aksi, jid, dari, ke, exp }
  const lastUse = new Map() // nomor pengirim -> waktu terakhir pakai (cooldown)

  const teksAksi = (aksi, dari, ke, balik = false) => `${AKSI[aksi].emoji} *${dari}* ${balik ? AKSI[aksi].balik : AKSI[aksi].kata} *${ke}*!`
  const senderIdsOf = (c) => [...new Set([...core.senderIds(c.msg).map((j) => core.num(j)), c.from].filter(Boolean))]
  const cooldownOf = () => Math.max(0, Number(core.PENGATURAN.v.iseng_cooldown_detik) || 0) * 1000
  const lewatCooldown = (c) => {
    const cd = cooldownOf()
    const now = Date.now()
    if (cd > 0 && lastUse.has(c.from) && now - lastUse.get(c.from) < cd) return true
    lastUse.set(c.from, now)
    return false
  }

  async function fetchBuf(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(GIF_TIMEOUT_MS), headers: { 'User-Agent': core.BOT_NAME, Accept: '*/*' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const len = Number(res.headers.get('content-length') || 0)
    if (len > GIF_MAX_BYTES) throw new Error('berkas terlalu besar')
    const buf = Buffer.from(await res.arrayBuffer())
    if (!buf.length || buf.length > GIF_MAX_BYTES) throw new Error('ukuran tidak sah')
    return buf
  }

  // Folder lokal: aset/gif/kiss, aset/gif/pat, aset/gif/colek (.gif atau .mp4). Dipilih acak.
  function gifLokal(aksi) {
    const dir = path.join(core.ROOT_DIR, 'aset', 'gif', aksi.slice(1))
    try {
      const files = fs.readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isFile() && /\.(gif|mp4)$/i.test(e.name))
        .map((e) => e.name)
      if (!files.length) return null
      const nama = files[Math.floor(Math.random() * files.length)]
      const buf = fs.readFileSync(path.join(dir, nama))
      if (!buf.length || buf.length > GIF_MAX_BYTES) return null
      return { buf, src: `lokal ${nama}` }
    } catch { return null }
  }

  async function gifApi(aksi) {
    for (const s of API_SOURCES) {
      try {
        const res = await fetch(s.url(AKSI[aksi].api), { signal: AbortSignal.timeout(GIF_TIMEOUT_MS), headers: { 'User-Agent': core.BOT_NAME, Accept: 'application/json' } })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const url = s.ambil(await res.json())
        if (!url) throw new Error('URL GIF kosong')
        return { buf: await fetchBuf(url), src: s.nama }
      } catch (e) { core.log(`⚠️ iseng: GIF ${s.nama} gagal: ${String(e.message).split('\n')[0]}`) }
    }
    return null
  }

  // api (bawaan): pihak ketiga dulu, cadangan lokal. lokal: folder lokal dulu, cadangan pihak ketiga.
  async function ambilGif(aksi) {
    if (core.PENGATURAN.v.iseng_gif_sumber === 'lokal') return gifLokal(aksi) || (await gifApi(aksi))
    return (await gifApi(aksi)) || gifLokal(aksi)
  }

  // WhatsApp hanya menampilkan GIF sebagai video MP4 (video/mp4 + gifPlayback). GIF mentah ber-mimetype image/gif
  // diterima Baileys tanpa galat tetapi tidak muncul di chat. GIF dikonversi singkat lewat ffmpeg (seperti .togif).
  const isMp4 = (b) => b.slice(4, 8).toString('ascii') === 'ftyp'
  async function keMp4(buf) {
    if (isMp4(buf)) return buf
    const prefix = `iseng_${core.uid()}_`
    const inF = `tmp/${prefix}in`, outF = `tmp/${prefix}out.mp4`
    try {
      fs.writeFileSync(inF, buf)
      await core.execFileP('ffmpeg', [
        '-v', 'error', '-y', '-i', inF, '-t', '10',
        '-vf', "scale='min(480,iw)':-2,pad=ceil(iw/2)*2:ceil(ih/2)*2:color=white",
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', outF,
      ])
      const out = fs.readFileSync(outF)
      return out.length ? out : null
    } catch (e) {
      core.log(`⚠️ iseng: konversi GIF ke MP4 gagal: ${String(e.message).split('\n')[0]}`)
      return null
    } finally { core.cleanTmp(prefix) }
  }

  async function kirimGif(c, buf, caption, mentions) {
    if (buf) {
      const video = await keMp4(buf)
      if (video) {
        try {
          return await core.withTimeout(
            c.send({ video, gifPlayback: true, mimetype: 'video/mp4', caption, mentions }, { quoted: c.msg }),
            30000, 'Kirim GIF iseng'
          )
        } catch (e) { core.log(`⚠️ iseng: kirim GIF gagal: ${String(e.message).split('\n')[0]}`) }
      }
    }
    try {
      return await core.withTimeout(
        c.send({ text: caption + (buf ? '\n\n⚠️ GIF sedang tidak tersedia.' : ''), mentions }, { quoted: c.msg }),
        30000, 'Kirim teks iseng'
      )
    } catch (e) {
      core.log(`⚠️ iseng: kirim balasan gagal: ${String(e.message).split('\n')[0]}`)
    }
  }

  const namaOrang = (ids, jid) => {
    for (const id of ids) { const n = core.pushNames?.get(String(id)); if (n) return n }
    return `@${core.num(jid)}`
  }

  // Target dari nomor (kata pertama), tag, atau reply. null = tidak ada target; { bot: true } = target bot.
  function targetDari(c) {
    const { m, arg, sock } = c
    const ctx = m.extendedTextMessage?.contextInfo
    const toks = String(arg || '').split(/\s+/).filter(Boolean)
    const botNums = core.botIds(sock).filter(Boolean).map((j) => core.num(j))
    let ids = []
    let jid = ''
    let mention = null
    const first = toks[0] || ''
    const nomor = first && !first.startsWith('@') ? core.normNum(first) : ''
    if (nomor) { ids = [nomor]; jid = `${nomor}@s.whatsapp.net` }
    else if (ctx?.mentionedJid?.length) { mention = ctx.mentionedJid[0]; jid = mention; ids = [core.num(mention)] }
    else if (ctx?.participant && !botNums.includes(core.num(ctx.participant))) {
      jid = ctx.participant; mention = ctx.participant
      ids = [...new Set([core.num(ctx.participant), core.num(ctx.participantAlt || '')].filter(Boolean))]
    }
    if (!ids.length) return null
    if (ids.some((n) => botNums.includes(n))) return { bot: true }
    return { ids, jid, mention }
  }

  async function jalankan(c, aksi) {
    const t = targetDari(c)
    if (t?.bot) return c.reply('❌ Tidak bisa mengisengi bot sendiri.')
    if (!t) return c.reply(`Gunakan: *${aksi} @user* atau reply pesannya. Contoh: ${aksi} @user\nHanya di grup yang sudah *.iseng on*.`)
    const senderIds = senderIdsOf(c)
    if (t.ids.some((n) => senderIds.includes(n))) return c.reply('❌ Tidak bisa mengisengi diri sendiri.')
    if (lewatCooldown(c)) return
    const namaDari = String(c.msg.pushName || '').trim() || namaOrang(senderIds, c.msg.key.participant || `${c.from}@s.whatsapp.net`)
    const namaKe = namaOrang(t.ids, t.jid)
    const mentions = t.mention ? [t.mention] : []
    const gif = await ambilGif(aksi)
    core.log(`${AKSI[aksi].emoji} iseng ${aksi} dari ${c.from} ke ${t.ids[0]}${gif ? ` (${gif.src})` : ' (tanpa GIF)'}`)
    const caption = `${teksAksi(aksi, namaDari, namaKe)}\n\n↩️ ${namaKe} bisa membalas dengan me-reply pesan ini: *${aksi} back* (atau *${aksi} balik*)`
    const sent = await kirimGif(c, gif?.buf, caption, mentions)
    if (sent?.key?.id) {
      const ttl = Math.max(1, Number(core.PENGATURAN.v.iseng_back_menit) || 10) * 60 * 1000
      backMap.set(sent.key.id, {
        aksi, jid: c.jid, exp: Date.now() + ttl,
        dari: { ids: senderIds, label: namaDari, mention: c.msg.key.participant || null },
        ke: { ids: t.ids, label: namaKe, mention: t.mention || null },
      })
      if (backMap.size > 500) backMap.delete(backMap.keys().next().value)
    }
  }

  // Target membalas dengan me-reply pesan bot: ".pat back" (peran ditukar, sekali pakai).
  async function balasBack(c, aksi) {
    const ctx = c.m.extendedTextMessage?.contextInfo
    const sid = ctx?.stanzaId
    if (!sid) return c.reply(`Balas (reply) pesan bot lalu ketik *${aksi} back* atau *${aksi} balik*.`)
    const rec = backMap.get(sid)
    if (!rec || rec.exp <= Date.now()) { if (rec) backMap.delete(sid); return c.reply('ℹ️ Pesan itu sudah tidak bisa dibalas lagi.') }
    if (rec.jid !== c.jid) return c.reply('ℹ️ Pesan itu dari chat lain.')
    if (rec.aksi !== aksi) return c.reply(`ℹ️ Balasan untuk pesan itu memakai *${rec.aksi} back* atau *${rec.aksi} balik*.`)
    const senderIds = senderIdsOf(c)
    if (!senderIds.some((n) => rec.ke.ids.includes(n))) return c.reply(`❌ Hanya ${rec.ke.label} yang bisa membalas.`)
    if (lewatCooldown(c)) return
    backMap.delete(sid)
    const gif = await ambilGif(aksi)
    const mentions = rec.dari.mention ? [rec.dari.mention] : []
    const namaBalas = String(c.msg.pushName || '').trim() || rec.ke.label
    const caption = teksAksi(aksi, namaBalas, rec.dari.label, true)
    core.log(`${AKSI[aksi].emoji} iseng ${aksi} back dari ${c.from} ke ${rec.dari.ids[0]}${gif ? ` (${gif.src})` : ' (tanpa GIF)'}`)
    return kirimGif(c, gif?.buf, caption, mentions)
  }

  // .iseng on/off (admin grup / owner). Disimpan di config.json: isengGroups (daftar id grup).
  async function cmd_iseng(c) {
    const { arg, cmd, from, isGroup, isOwner, jid, msg, reply, sock } = c
    if (!isGroup) return reply('ℹ️ Perintah ini hanya dapat digunakan di dalam grup.')
    let meta = null
    try { meta = await core.getMeta(sock, jid) } catch (e) { core.log(`⚠️ ${cmd}: ${e.message}`) }
    if (!isOwner) {
      if (!meta) return reply('❌ Data grup tidak bisa diambil, coba lagi.')
      if (!core.isAdminP(core.findParticipant(meta, core.senderIds(msg)))) return reply('❌ Khusus admin grup/owner.')
    }
    const v = arg.toLowerCase() === 'of' ? 'off' : arg.toLowerCase()
    const conf = core.loadConf()
    const list = Array.isArray(conf.isengGroups) ? conf.isengGroups : []
    const aktif = list.includes(jid)
    if (v !== 'on' && v !== 'off') {
      return reply(`Status .iseng: *${aktif ? 'aktif' : 'nonaktif'}*\nGunakan: *.iseng on* atau *.iseng off*\n\nSaat aktif: *.kiss @user*, *.pat @user*, *.colek @user* (hanya grup).`)
    }
    conf.isengGroups = list.filter((g) => g !== jid)
    if (v === 'on') conf.isengGroups.push(jid)
    core.saveConf(conf)
    core.log(`(⁄ ⁄>⁄ω⁄<⁄ ⁄)♡ .iseng ${v} di ${jid} oleh ${from}`)
    return reply(v === 'off'
      ? '✅ Fitur iseng dinonaktifkan di grup ini.'
      : '✅ Fitur iseng aktif di grup ini. Coba *.kiss* / *.pat* / *.colek* sambil tag atau reply orangnya.')
  }

  async function run(c) {
    if (c.cmd === '.iseng') return cmd_iseng(c)
    if (!c.isGroup) return c.reply(core.GROUP_ONLY_TEXT)
    const conf = core.loadConf()
    if (!Array.isArray(conf.isengGroups) || !conf.isengGroups.includes(c.jid)) {
      return c.reply('❌ Fitur iseng belum aktif di grup ini. Admin grup atau owner bisa menyalakan dengan *.iseng on*.')
    }
    const toks = String(c.arg || '').split(/\s+/).filter(Boolean)
    if (toks.some((t) => KATA_BALIK.includes(t.toLowerCase()))) return balasBack(c, c.cmd)
    return jalankan(c, c.cmd)
  }

  return {
    name: 'iseng',
    menuOrder: 30,
    menus: {
      hiburan: `▸ *.kiss @user* — cium orang (GIF iseng, grup yang sudah *.iseng on*)\n▸ *.pat @user* — elus kepala orang (GIF iseng)\n▸ *.colek @user* — colek orang (GIF iseng)\n   Bisa tag, reply, atau tulis nomor. Target bisa membalas dengan me-reply pesan bot: *.pat back* / *.kiss back* / *.colek back* (kata *back* bisa diganti *balik*).`,
      grup: `▸ *.iseng on/off* — aktifkan fitur .kiss .pat .colek di grup ini (admin grup/owner)`,
    },
    direct: true,
    cmds: ['.kiss', '.pat', '.colek', '.iseng'],
    run,
    flush: () => { backMap.clear(); lastUse.clear() },
    _sim: { AKSI, API_SOURCES },
  }
}
