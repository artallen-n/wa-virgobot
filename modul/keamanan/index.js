// modul/keamanan/index.js — Keamanan & akses: anti telepon, anti link, anti spam, bungkam, mode privat, blacklist, whitelist, testowner
// Dipindahkan dari virgobot.js tanpa perubahan perilaku. Modul ini dimuat otomatis oleh loader (folder modul/).
// "direct": perintah dijalankan langsung dengan konteks lengkap (sock, msg, m, jid, isGroup, isOwner, realOwner, from, text, first, arg, cmd,
// send, reply, react, submit, cutNotice) dan galatnya ditangani sama seperti perintah inti. Fungsi/variabel inti diambil lewat api.core.

module.exports = (api) => {
  const core = api.core

  // .antitlp
  async function cmd_antitlp(mctx) {
    const { arg, from, isOwner, reply } = mctx
    const { loadConf, log, saveConf } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const c = loadConf()
    const v = arg.toLowerCase()
    if (v !== 'on' && v !== 'off') return reply(`Status .antitlp: *${c.antiTelepon === true ? 'aktif' : 'nonaktif'}*\nGunakan: *.antitlp on* atau *.antitlp off*`)
    c.antiTelepon = v === 'on'; saveConf(c)
    log(`📵 .antitlp ${v} oleh ${from}`)
    return reply(v === 'on' ? '✅ Anti telepon aktif. Telepon dan video call yang masuk akan ditolak otomatis.' : '✅ Anti telepon dinonaktifkan.')
  }

  // .antilink
  async function cmd_antilink(mctx) {
    const { arg, cmd, from, isGroup, isOwner, jid, msg, reply, sock } = mctx
    const { GROUP_ONLY_TEXT, botIds, findParticipant, getMeta, isAdminP, loadConf, log, saveConf, senderIds } = core
    if (!isGroup) return reply(GROUP_ONLY_TEXT)
    let meta = null
    try { meta = await getMeta(sock, jid) } catch (e) { log(`⚠️ ${cmd}: ${e.message}`) }
    if (!isOwner) {
      if (!meta) return reply('❌ Data grup tidak bisa diambil, coba lagi.')
      if (!isAdminP(findParticipant(meta, senderIds(msg)))) return reply('❌ Khusus admin grup/owner.')
    }
    const v = arg.toLowerCase() === 'of' ? 'off' : arg.toLowerCase()
    const c = loadConf()
    const list = c.antiLink || []
    if (v !== 'on' && v !== 'off') return reply(`Status .antilink: *${list.includes(jid) ? 'aktif' : 'nonaktif'}*\nGunakan: *.antilink on* atau *.antilink off*`)
    c.antiLink = list.filter((g) => g !== jid)
    if (v === 'on') c.antiLink.push(jid)
    saveConf(c)
    log(`🔗 .antilink ${v} di ${jid} oleh ${from}`)
    if (v === 'off') return reply('✅ Anti link dinonaktifkan.')
    const botAdmin = meta && isAdminP(findParticipant(meta, botIds(sock)))
    return reply('✅ Anti link aktif. Pesan berisi link dari member akan dihapus.' + (meta && !botAdmin ? '\nℹ️ Jadikan bot sebagai admin grup agar dapat menghapus pesan.' : ''))
  }

  // Gerbang perintah grup khusus admin: hanya di grup; pengirim harus admin grup atau owner. Mengembalikan data grup, atau null
  // (balasan penolakan sudah dikirim). meta bisa null bila pengirimnya owner dan data grup gagal diambil.
  async function gerbangAdminGrup(mctx) {
    const { cmd, isGroup, isOwner, jid, msg, reply, sock } = mctx
    const { GROUP_ONLY_TEXT, findParticipant, getMeta, isAdminP, log, senderIds } = core
    if (!isGroup) { await reply(GROUP_ONLY_TEXT); return null }
    let meta = null
    try { meta = await getMeta(sock, jid) } catch (e) { log(`⚠️ ${cmd}: ${e.message}`) }
    if (!isOwner) {
      if (!meta) { await reply('❌ Data grup tidak bisa diambil, coba lagi.'); return null }
      if (!isAdminP(findParticipant(meta, senderIds(msg)))) { await reply('❌ Khusus admin grup/owner.'); return null }
    }
    return { meta }
  }

  // .antispam on/off — di grup: per grup (admin grup/owner), hukuman kick. Di chat pribadi: satu sakelar
  // global untuk semua chat pribadi (khusus owner), hukumannya blokir kontak (bukan kick).
  async function cmd_antispam(mctx) {
    const { arg, from, isGroup, isOwner, jid, reply, sock } = mctx
    const { PENGATURAN, botIds, findParticipant, isAdminP, loadConf, log, saveConf } = core
    const v = arg.toLowerCase() === 'of' ? 'off' : arg.toLowerCase()
    const P = PENGATURAN.v
    const aturanGrup = `Pesan yang sama lebih dari *${P.antispam_batas_sama}x* dalam *${P.antispam_jendela_detik} detik* dianggap spam. ` +
      (P.antispam_warn_kali > 0 && P.antispam_kick_pesan > 1
        ? `Pelaku diperingatkan sampai ${Math.min(P.antispam_warn_kali, P.antispam_kick_pesan - 1)}x, lalu dikeluarkan pada pesan spam ke-${P.antispam_kick_pesan}.`
        : `Pelaku langsung dikeluarkan pada pesan spam ke-${P.antispam_kick_pesan}.`) +
      ' Admin grup tidak dihitung.'

    // Chat pribadi: setelan global, hanya owner. Tidak memakai gerbangAdminGrup (tidak ada admin di chat pribadi).
    if (!isGroup) {
      if (!isOwner) return reply('❌ Khusus owner.')
      const c = loadConf()
      const aktif = c.antiSpamPribadi === true
      const aturan = `Pesan yang sama lebih dari *${P.antispam_batas_sama}x* dalam *${P.antispam_jendela_detik} detik* dianggap spam. ` +
        (P.antispam_warn_kali > 0 && P.antispam_kick_pesan > 1
          ? `Pelaku diperingatkan sampai ${Math.min(P.antispam_warn_kali, P.antispam_kick_pesan - 1)}x, lalu kontaknya *diblokir* pada pesan spam ke-${P.antispam_kick_pesan}.`
          : `Pelaku langsung *diblokir* pada pesan spam ke-${P.antispam_kick_pesan}.`) +
        '\nBerlaku untuk semua chat pribadi dengan bot. Owner tidak dihitung.'
      if (v !== 'on' && v !== 'off') return reply(`Status .antispam chat pribadi: *${aktif ? 'aktif' : 'nonaktif'}*\nGunakan: *.antispam on* atau *.antispam off*\n\n${aturan}`)
      if (aktif === (v === 'on')) return reply(`ℹ️ Anti spam chat pribadi memang sudah ${v === 'on' ? 'aktif' : 'nonaktif'}. Tidak ada yang diubah.`)
      c.antiSpamPribadi = v === 'on'
      saveConf(c)
      log(`🚨 .antispam chat pribadi ${v} oleh ${from}`)
      return reply(v === 'on'
        ? `✅ Anti spam chat pribadi aktif.\n${aturan}\n\nℹ️ Kontak yang sudah terlanjur diblokir dibuka manual dari WhatsApp.`
        : '✅ Anti spam chat pribadi dinonaktifkan. Kontak yang sudah terlanjur diblokir tetap diblokir.')
    }

    const g = await gerbangAdminGrup(mctx)
    if (!g) return
    const { meta } = g
    const c = loadConf()
    const list = c.antiSpam || []
    if (v !== 'on' && v !== 'off') return reply(`Status .antispam: *${list.includes(jid) ? 'aktif' : 'nonaktif'}*\nGunakan: *.antispam on* atau *.antispam off*\n\n${aturanGrup}`)
    c.antiSpam = list.filter((x) => x !== jid)
    if (v === 'on') c.antiSpam.push(jid)
    saveConf(c)
    log(`🚨 .antispam ${v} di ${jid} oleh ${from}`)
    if (v === 'off') return reply('✅ Anti spam dinonaktifkan.')
    const botAdmin = meta && isAdminP(findParticipant(meta, botIds(sock)))
    return reply(`✅ Anti spam aktif.\n${aturanGrup}` + (meta && !botAdmin ? '\nℹ️ Jadikan bot sebagai admin grup agar dapat mengeluarkan pelaku spam.' : ''))
  }

  // .bungkam / .unbungkam / .listbungkam — data di config.json: bungkam = { "<id grup>": [{ nomor, ids }] }
  async function cmd_bungkam(mctx) {
    const { arg, cmd, from, jid, m, msg, reply, send, sock } = mctx
    const { botIds, collectTargets, findParticipant, isAdminP, loadConf, log, num, participantNums, protectedReason, saveConf, THIN } = core
    const g = await gerbangAdminGrup(mctx)
    if (!g) return
    const { meta } = g
    const bctx = m.extendedTextMessage?.contextInfo
    const c = loadConf()
    const semua = (c.bungkam && typeof c.bungkam === 'object' && !Array.isArray(c.bungkam)) ? c.bungkam : {}
    const list = Array.isArray(semua[jid]) ? semua[jid] : []

    if (cmd === '.listbungkam') {
      if (!list.length) return reply('📃 Tidak ada yang dibungkam di grup ini.')
      return reply(`🤐 *DIBUNGKAM DI GRUP INI* (${list.length})\n${THIN}\n${list.map((e, i) => `${i + 1}. ${e.nomor}`).join('\n')}\n${THIN}\nCabut dengan *.unbungkam @user*`)
    }

    const targets = collectTargets(arg, bctx).slice(0, 10)
    if (!targets.length) {
      return reply(cmd === '.bungkam'
        ? 'Gunakan: *.bungkam @user*, atau balas pesan orangnya dengan *.bungkam*\nSemua pesan orang itu akan dihapus bot sampai dicabut dengan *.unbungkam*.'
        : 'Gunakan: *.unbungkam @user*, atau balas pesan orangnya dengan *.unbungkam*\nLihat daftar dengan *.listbungkam*.')
    }

    const done = []; const skipped = []; const mentions = []
    for (const n of targets) {
      const p = meta ? findParticipant(meta, [n]) : null
      const nums = [...new Set([n, ...participantNums(p)])]
      const pn = p && [p.phoneNumber, p.jid, p.id].filter(Boolean).find((j) => String(j).endsWith('@s.whatsapp.net'))
      const nomor = pn ? num(pn) : n
      const idx = list.findIndex((e) => (e.ids || [e.nomor]).some((x) => nums.includes(String(x))))
      if (cmd === '.unbungkam') {
        // orang yang sudah keluar dari grup pun tetap bisa dicabut (dicocokkan lewat nomor yang diketik)
        if (idx < 0) { skipped.push(`${nomor} (tidak sedang dibungkam)`); continue }
        list.splice(idx, 1); done.push(p ? `@${num(p.id)}` : nomor); if (p) mentions.push(p.id)
        continue
      }
      if (!meta) { skipped.push(`${nomor} (data grup tidak bisa diambil)`); continue }
      if (!p) { skipped.push(`${nomor} (tidak ada di grup ini)`); continue }
      const why = nums.map((x) => protectedReason(sock, x)).find(Boolean)
      if (why) { skipped.push(`${nomor} (${why} tidak bisa dibungkam)`); continue }
      if (isAdminP(p)) { skipped.push(`${nomor} (admin grup tidak bisa dibungkam)`); continue }
      if (idx >= 0) { skipped.push(`${nomor} (sudah dibungkam)`); continue }
      list.push({ nomor, ids: nums }); done.push(`@${num(p.id)}`); mentions.push(p.id)
    }
    if (done.length) {
      if (list.length) semua[jid] = list; else delete semua[jid]
      c.bungkam = semua
      saveConf(c)
    }
    log(`🤐 ${cmd} di ${jid} oleh ${from}: berhasil [${done.join(', ')}] dilewati [${skipped.join(', ')}]`)

    let out = ''
    if (done.length) out += cmd === '.bungkam'
      ? `🤐 Dibungkam (semua pesannya akan dihapus):\n${done.map((n) => `• ${n}`).join('\n')}`
      : `🔊 Bungkam dicabut:\n${done.map((n) => `• ${n}`).join('\n')}`
    if (skipped.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${skipped.map((n) => `• ${n}`).join('\n')}`
    if (cmd === '.bungkam' && done.length && meta && !isAdminP(findParticipant(meta, botIds(sock)))) {
      out += '\n\nℹ️ Jadikan bot sebagai admin grup agar dapat menghapus pesan.'
    }
    return send({ text: out, mentions }, { quoted: msg })
  }

  // .privatebot
  async function cmd_privatebot(mctx) {
    const { arg, from, realOwner, reply } = mctx
    const { loadConf, log, saveConf } = core
    if (!realOwner) return reply('❌ Khusus owner asli.')
    const c = loadConf()
    const v = arg.toLowerCase()
    if (v === 'on' || v === 'off') {
      const want = v === 'on'
      if (c.privateBot === want) {
        return reply(want
          ? 'ℹ️ Bot sudah dalam mode privat (aktif). Tidak ada yang diubah.'
          : 'ℹ️ Mode privat sudah nonaktif. Tidak ada yang diubah.')
      }
      c.privateBot = want
      saveConf(c)
      // Taruhan yang sedang berjalan dibatalkan & dikembalikan: selama mode privat, pemain tidak bisa
      // mengirim pilihan/giliran sehingga permainan akan hangus dan salah satu pihak kalah tanpa main.
      const dibatalkan = want ? (api.abortPrivateGames?.('mode privat diaktifkan') || 0) : 0
      log(`🔒 .privatebot ${v} oleh ${from}`)
      return reply((v === 'on'
        ? '✅ Mode privat aktif. Selain owner (termasuk owner sementara), semua chat diabaikan.'
        : '✅ Mode privat dimatikan. Bot membalas seperti biasa.') +
        (dibatalkan ? `\n❎ ${dibatalkan} permainan berjalan dibatalkan dan taruhannya dikembalikan.` : ''))
    }
    return reply(`Status .privatebot: *${c.privateBot ? 'aktif' : 'nonaktif'}*\nGunakan: *.privatebot on* atau *.privatebot off*`)
  }

  // .testowner
  async function cmd_testowner(mctx) {
    const { arg, from, m, realOwner, reply } = mctx
    const { addTestOwners, collectTestOwnerIds, log } = core
    if (!realOwner) return reply('❌ Khusus owner asli. Owner sementara tidak bisa mengangkat owner lain.')
    const bctx = m.extendedTextMessage?.contextInfo
    const targets = collectTestOwnerIds(arg, bctx)
    if (!targets.length) {
      return reply('Gunakan: *.testowner <nomor>*\nContoh: .testowner 6281234567890\n\nBoleh tag atau balas pesannya. Di grup, tag orangnya supaya ID grupnya ikut tersimpan.\nHak ini hilang saat bot dimatikan, dan tidak mencakup *.testowner* serta *.privatebot*.')
    }
    addTestOwners(targets)
    log(`🧪 .testowner oleh ${from}: ${targets.join(', ')}`)
    return reply(
      `✅ Owner sementara (${targets.length}):\n${targets.map((n) => `• ${n}`).join('\n')}\n\n` +
      `ℹ️ Hilang saat bot dimatikan. Tidak bisa memakai *.testowner* dan *.privatebot*.`
    )
  }

  // .blacklist .unblacklist
  async function cmd_blacklist(mctx) {
    const { arg, cmd, isOwner, m, reply, sock } = mctx
    const { collectTargets, loadConf, log, protectedReason, saveConf, setBlacklist, whitelist } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const bctx = m.extendedTextMessage?.contextInfo
    const targets = collectTargets(arg, bctx)
    if (!targets.length) {
      return reply(
        `Gunakan: *${cmd} <nomor>*\n` +
        `Contoh: ${cmd} 6281234567890\n\n` +
        `• Tulis nomor tanpa spasi (08xxx otomatis jadi 628xxx)\n` +
        `• Boleh banyak nomor, pisahkan dengan koma\n` +
        `• Atau tag orangnya / balas pesannya dengan ${cmd}`
      )
    }
    // ID lain (nomor <-> LID) dicari dulu. Harus selesai sebelum loadConf, supaya perubahan config lain tidak tertimpa.
    const idsOf = new Map()
    if (cmd === '.blacklist') {
      const lids = [...(bctx?.mentionedJid || []), bctx?.participant].filter((j) => String(j || '').endsWith('@lid')).map((j) => j.split('@')[0].split(':')[0])
      for (const n of targets) idsOf.set(n, (await whitelist.resolve(sock, n, lids.includes(n))).ids)
    }
    const c = loadConf()
    const bl = new Set(c.blacklist.map((x) => String(x).replace(/\D/g, '')).filter(Boolean))
    const done = []; const skipped = []; let protectedHit = false
    for (const n of targets) {
      if (cmd === '.blacklist') {
        const why = protectedReason(sock, n)
        if (why) { skipped.push(`${n} (${why} tidak bisa di-blacklist)`); protectedHit = true; continue }
        if (bl.has(n)) { skipped.push(`${n} (sudah diblokir)`); continue }
        if (whitelist.has(idsOf.get(n))) { skipped.push(`${n} (ada di whitelist, hapus dulu dengan .unwhitelist)`); continue }
        bl.add(n); done.push(n)
      } else {
        if (!bl.has(n)) { skipped.push(`${n} (tidak ada di daftar)`); continue }
        bl.delete(n); done.push(n)
      }
    }
    c.blacklist = [...bl]
    saveConf(c)
    setBlacklist(c.blacklist)
    log(`🚫 ${cmd}: berhasil [${done.join(', ')}] dilewati [${skipped.join(', ')}]`)

    let out = ''
    if (done.length) out += `${cmd === '.blacklist' ? '🚫 Diblokir' : '♻️ Dibuka blokirnya'}:\n${done.map((n) => `• ${n}`).join('\n')}`
    if (skipped.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${skipped.map((n) => `• ${n}`).join('\n')}`
    if (protectedHit) out += `${out ? '\n\n' : ''}🛡️ Owner, owner sementara, dan bot sendiri tidak bisa di-blacklist.`
    if (cmd === '.blacklist' && done.length) {
      out += `\n\nℹ️ Blacklist juga dapat dilakukan dengan reply pesan target.`
    }
    return reply(out)
  }

  // .listblacklist
  async function cmd_listblacklist(mctx) {
    const { isOwner, reply } = mctx
    const { THIN, loadConf } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const list = loadConf().blacklist
    if (!list.length) return reply('📃 Daftar blacklist kosong.')
    return reply(`📃 *DAFTAR BLACKLIST* (${list.length})\n${THIN}\n` + list.map((n, i) => `${i + 1}. ${n}`).join('\n'))
  }

  // Target .whitelist / .unwhitelist: angka yang diketik, atau tag, atau pesan yang di-reply
  async function wlTargets(mctx) {
    const { arg, m, sock } = mctx
    const { collectTargets, normNum, whitelist } = core
    const bctx = m.extendedTextMessage?.contextInfo
    // "+62 812-3456-7890" (hasil salin kontak) dibaca sebagai satu nomor, bukan dipecah per spasi
    const salinan = arg.split(/[,;]+/).map((x) => x.trim()).filter(Boolean)
    const nums = salinan.length && salinan.every((x) => /^\+[\d\s().-]+$/.test(x))
      ? [...new Set(salinan.map(normNum).filter(Boolean))]
      : collectTargets(arg, bctx)
    const lids = [...(bctx?.mentionedJid || []), bctx?.participant].filter((j) => String(j || '').endsWith('@lid')).map((j) => j.split('@')[0].split(':')[0])
    const out = []
    for (const n of nums) out.push(await whitelist.resolve(sock, n, lids.includes(n)))
    return out
  }

  // .whitelist on/off | .whitelist <nomor> | .unwhitelist <nomor>
  async function cmd_whitelist(mctx) {
    const { arg, cmd, from, isOwner, reply, sock } = mctx
    const { loadConf, log, protectedReason, whitelist } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const v = arg.toLowerCase() === 'of' ? 'off' : arg.toLowerCase()
    const catatanPrivat = () => (loadConf().privateBot ? '\nℹ️ *.privatebot* sedang aktif, jadi saat ini hanya owner yang dibalas (termasuk di grup).' : '')

    if (cmd === '.whitelist' && (v === 'on' || v === 'off')) {
      const want = v === 'on'
      if (whitelist.on === want) return reply(`ℹ️ Whitelist memang sudah ${want ? 'aktif' : 'nonaktif'}.`)
      whitelist.setOn(want)
      log(`🔐 .whitelist ${v} oleh ${from}`)
      return reply((want
        ? `✅ Whitelist aktif. Chat pribadi hanya dibalas untuk owner dan ${whitelist.list().length} nomor terdaftar. Grup yang sudah *.aktif* tidak terpengaruh.`
        : '✅ Whitelist dimatikan. Semua nomor bisa chat pribadi lagi (kecuali yang di-blacklist).') + catatanPrivat())
    }

    const targets = await wlTargets(mctx)
    if (!targets.length) {
      return reply(
        (cmd === '.whitelist' ? `Status .whitelist: *${whitelist.on ? 'aktif' : 'nonaktif'}* (${whitelist.list().length} nomor)${catatanPrivat()}\n\n*.whitelist on/off*\n` : '') +
        `*${cmd} <nomor>* (contoh: ${cmd} 6281234567890)\n` +
        'Boleh banyak nomor (pisahkan dengan koma), tag orangnya, atau balas pesannya.'
      )
    }
    const blocked = new Set(loadConf().blacklist.map((x) => String(x).replace(/\D/g, '')))
    const done = []; const skipped = []
    for (const t of targets) {
      if (cmd === '.unwhitelist') {
        if (whitelist.remove(t.ids)) done.push(t.nomor)
        else skipped.push(`${t.nomor} (tidak ada di daftar)`)
        continue
      }
      // owner sementara tetap boleh didaftarkan, karena haknya hilang saat bot mati
      const why = t.ids.map((n) => protectedReason(sock, n)).find((w) => w && w !== 'owner sementara')
      if (why) skipped.push(`${t.nomor} (${why}, tidak perlu di-whitelist)`)
      else if (t.ids.some((n) => blocked.has(n))) skipped.push(`${t.nomor} (masih di-blacklist, buka dulu dengan .unblacklist)`)
      else if (whitelist.add(t)) done.push(t.nomor)
      else skipped.push(`${t.nomor} (sudah terdaftar)`)
    }
    log(`🔐 ${cmd} oleh ${from}: berhasil [${done.join(', ')}] dilewati [${skipped.join(', ')}]`)
    let out = ''
    if (done.length) out += `${cmd === '.whitelist' ? '✅ Ditambahkan ke whitelist' : '🗑️ Dihapus dari whitelist'}:\n${done.map((n) => `• ${n}`).join('\n')}`
    if (skipped.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${skipped.map((n) => `• ${n}`).join('\n')}`
    if (cmd === '.whitelist' && done.length && !whitelist.on) out += '\n\nℹ️ Whitelist belum aktif. Nyalakan dengan *.whitelist on*.'
    return reply(out)
  }

  // .listwhitelist
  async function cmd_listwhitelist(mctx) {
    const { isOwner, reply } = mctx
    const { THIN, whitelist } = core
    if (!isOwner) return reply('❌ Khusus owner.')
    const list = whitelist.list()
    const status = `Status: *${whitelist.on ? 'aktif' : 'nonaktif'}*`
    if (!list.length) return reply(`📃 Daftar whitelist kosong.\n${status}`)
    return reply(`📃 *DAFTAR WHITELIST* (${list.length})\n${THIN}\n${list.map((e, i) => `${i + 1}. ${e.nomor}`).join('\n')}\n${THIN}\n${status}`)
  }

  const HANDLERS = {
    '.whitelist': cmd_whitelist,
    '.unwhitelist': cmd_whitelist,
    '.listwhitelist': cmd_listwhitelist,
    '.antitlp': cmd_antitlp,
    '.antilink': cmd_antilink,
    '.antispam': cmd_antispam,
    '.bungkam': cmd_bungkam,
    '.unbungkam': cmd_bungkam,
    '.listbungkam': cmd_bungkam,
    '.privatebot': cmd_privatebot,
    '.testowner': cmd_testowner,
    '.blacklist': cmd_blacklist,
    '.unblacklist': cmd_blacklist,
    '.listblacklist': cmd_listblacklist,
  }

  return {
    name: 'keamanan',
    menuOrder: 20,
    menus: {
      grup: `▸ *.antilink on/off* — hapus otomatis pesan berisi link (admin)
▸ *.antispam on/off* — spam: peringatan lalu kick di grup (admin) atau blokir kontak di chat pribadi (owner)
▸ *.bungkam @user* — hapus otomatis semua pesan orang itu, bisa juga dengan reply (admin)
▸ *.unbungkam @user* — cabut bungkam (admin)
▸ *.listbungkam* — daftar yang dibungkam di grup ini (admin)`,
      pengaturan: `▸ *.blacklist <nomor>* — blokir pengguna (owner)
▸ *.unblacklist <nomor>* — buka blokir (owner)
▸ *.listblacklist* — daftar blokir (owner)
▸ *.whitelist on/off* — chat pribadi hanya untuk nomor terdaftar (owner)
▸ *.whitelist <nomor>* — izinkan pengguna (owner)
▸ *.unwhitelist <nomor>* — cabut izin (owner)
▸ *.listwhitelist* — daftar whitelist (owner)
▸ *.antitlp on/off* — tolak telepon & video call (owner)
▸ *.privatebot on/off* — hanya balas owner (owner asli)
▸ *.testowner <nomor>* — owner sementara sampai bot mati (owner asli)`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
  }
}
