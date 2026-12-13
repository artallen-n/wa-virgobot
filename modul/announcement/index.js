// modul/announcement/index.js — broadcast pengumuman ke grup aktif yang masuk list bc (khusus owner asli)
// Alias .bc / .broadcast / .pengumuman ada di modul/_inti/alias.js. Teks dikirim polos, persis tulisan owner.
// Target = conf.bcGroups (list bc) yang juga ada di conf.groups (grup aktif).
const daftar = require('../_inti/daftargrup')
const DELAY_MIN = 4000
const DELAY_MAX = 8000
const TEXT_MAX = 4000
const BUKAN_CHAT_OWNER = 'ℹ️ Daftar grup hanya bisa dibuka di chat pribadi owner dengan bot, atau di chat bot dengan dirinya sendiri.'

module.exports = (api) => {
  let active = null // { cancel, total, sent, failed:[], jid } selama broadcast berjalan
  let stopAll = false // diset saat shutdown

  const ownerJid = () => {
    const o = api.OWNER_IDS[0]
    if (!o) return null
    return o === api.OWNER_LID ? `${o}@lid` : `${o}@s.whatsapp.net`
  }

  const nap = async (ms) => {
    const end = Date.now() + ms
    while (Date.now() < end) {
      if (!active || active.cancel || stopAll) return
      await api.sleep(Math.min(500, end - Date.now()))
    }
  }

  async function groupName(sock, gid) {
    try {
      const meta = await Promise.race([sock.groupMetadata(gid), api.sleep(5000).then(() => null)])
      if (meta?.subject) return meta.subject
    } catch {}
    return null
  }

  const activeGroups = (conf) => [...new Set(conf.groups || [])]
  const bcList = (conf) => (Array.isArray(conf.bcGroups) ? conf.bcGroups : [])
  const bcTargets = (conf) => { const bc = new Set(bcList(conf)); return activeGroups(conf).filter((g) => bc.has(g)) }

  // Nama semua grup sekaligus (satu permintaan ke WhatsApp); gagal/lambat = tampil ID grup
  async function groupNames(sock) {
    try {
      const all = await Promise.race([sock.groupFetchAllParticipating(), api.sleep(8000).then(() => null)])
      return new Map(Object.entries(all || {}).map(([gid, meta]) => [gid, meta.subject]))
    } catch (e) {
      api.log(`⚠️ nama grup tidak bisa diambil: ${String(e.message || e).split('\n')[0]}`)
      return new Map()
    }
  }

  // .addbc / .delbc — di grup: grup itu sendiri; di chat pribadi: nomor dari daftar terakhir (.listbc / .listgrup) atau ID grup
  async function editList(c) {
    const { cmd, sock, msg, jid, isGroup, text, first, from, reply } = c
    if (!isGroup && !api.chatOwner(sock, msg)) return reply(BUKAN_CHAT_OWNER)
    const add = cmd === '.addbc'
    const tokens = api.rawArg(text, first).split(/[\s,;]+/).filter(Boolean)
    // nama/ID grup lain tidak ditampilkan di dalam grup, supaya tidak terbaca anggota
    if (isGroup && tokens.length) return reply(`ℹ️ Di grup cukup ketik *${cmd}* (untuk grup ini). Memilih grup lain lewat chat pribadi.`)
    if (!isGroup && !tokens.length) return reply(`Gunakan: *${cmd} <nomor>* (lihat nomornya di *.listbc* atau *.listgrup*), boleh beberapa: *${cmd} 1,3*\nAtau ketik *${cmd}* langsung di grupnya.`)

    const terlihat = isGroup ? null : daftar.ambil(jid)
    if (!isGroup && !terlihat && tokens.some((t) => /^\d+$/.test(t))) return reply(`ℹ️ Ketik *.listbc* atau *.listgrup* dulu untuk melihat nomornya, lalu ulangi *${cmd} <nomor>*.`)

    const conf = api.loadConf()
    const groups = activeGroups(conf)
    const list = new Set(bcList(conf))
    const done = []; const skipped = []
    for (const t of (isGroup ? [jid] : tokens)) {
      const gid = /^\d+$/.test(t) ? terlihat[Number(t) - 1]?.gid : t
      if (!gid || !(groups.includes(gid) || (!add && list.has(gid)))) { skipped.push({ t, why: 'bukan nomor/ID grup aktif' }); continue }
      if (add) {
        if (list.has(gid)) skipped.push({ t, gid, why: 'sudah ada di list' })
        else { list.add(gid); done.push(gid) }
      } else if (list.delete(gid)) done.push(gid)
      else skipped.push({ t, gid, why: 'tidak ada di list' })
    }
    if (done.length) {
      conf.bcGroups = [...list]
      api.core.saveConf(conf)
      api.log(`📢 ${cmd} oleh ${from}: ${done.join(', ')}`)
    }

    const head = add ? '✅ Masuk list bc' : '🗑️ Dikeluarkan dari list bc'
    if (isGroup) return reply(done.length ? `${head}: grup ini.` : `ℹ️ Grup ini ${skipped[0].why}.`)
    const names = await groupNames(sock)
    const label = (x) => (x.gid ? names.get(x.gid) || x.gid : x.t)
    let out = ''
    if (done.length) out += `${head}:\n${done.map((gid) => `• ${label({ gid })}`).join('\n')}`
    if (skipped.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${skipped.map((x) => `• ${label(x)} (${x.why})`).join('\n')}`
    return reply(out)
  }

  // .listbc — semua grup aktif, ditandai mana yang masuk list bc (chat pribadi saja)
  async function showList(c) {
    const { sock, msg, jid, isGroup, reply } = c
    if (isGroup) return reply('ℹ️ Pakai *.listbc* di chat pribadi, supaya daftar grup tidak terbaca anggota.')
    if (!api.chatOwner(sock, msg)) return reply(BUKAN_CHAT_OWNER)
    const conf = api.loadConf()
    const groups = activeGroups(conf)
    if (!groups.length) return reply('ℹ️ Belum ada grup aktif. Ketik *.aktif* di grupnya dulu.')
    const list = new Set(bcList(conf))
    const names = await groupNames(sock)
    daftar.simpan(jid, groups.map((gid) => ({ gid, nama: names.get(gid) || gid })))
    const rows = groups.map((gid, i) => `${i + 1}. ${list.has(gid) ? '✅' : '▫️'} ${names.get(gid) || gid}`)
    return reply(`📋 *LIST BC*\n${api.THIN}\n${rows.join('\n')}\n${api.THIN}\n✅ = dikirimi bc (${bcTargets(conf).length}/${groups.length} grup aktif)\n*.addbc <nomor>* · *.delbc <nomor>*`)
  }

  async function broadcast(state, groups, text, replyJid) {
    try {
      for (let i = 0; i < groups.length; i++) {
        if (state.cancel || stopAll) break
        if (api.privateMode()) { state.privat = true; break } // .privatebot on di tengah pengiriman
        const gid = groups[i]
        const sock = api.getSock() // socket terbaru tiap pengiriman (bisa berganti saat reconnect)
        try {
          if (!sock) throw new Error('bot sedang tidak tersambung')
          await sock.sendMessage(gid, { text })
          state.sent++
          api.log(`📢 pengumuman terkirim ke ${gid} (${state.sent}/${groups.length})`)
        } catch (e) {
          const why = String(e.message || e).split('\n')[0]
          const name = sock ? await groupName(sock, gid) : null
          state.failed.push({ gid, name, why })
          api.log(`⚠️ pengumuman gagal ke ${gid}: ${why}`) // grup TIDAK dihapus dari conf.groups
        }
        if (i < groups.length - 1) await nap(api.rand(DELAY_MIN, DELAY_MAX))
      }
    } catch (e) {
      api.log(`❌ pengumuman: ${String(e.message || e).split('\n')[0]}`)
    }
    const belum = groups.length - state.sent - state.failed.length
    const status = stopAll ? 'dihentikan (bot dimatikan)' : state.cancel ? 'dibatalkan' : state.privat ? 'dihentikan (mode privat aktif)' : 'selesai'
    let rep = `📢 *LAPORAN PENGUMUMAN* (${status})\n${api.THIN}\n✅ Berhasil: ${state.sent}\n❌ Gagal: ${state.failed.length}\n⏸️ Belum terkirim: ${belum}`
    if (state.failed.length) rep += `\n${api.THIN}\nGrup gagal:\n` + state.failed.map((f, i) => `${i + 1}. ${f.name ? `${f.name} (${f.gid})` : f.gid} — ${f.why}`).join('\n')
    active = null
    if (stopAll) return // proses sedang mati, tidak ada gunanya mengirim
    const target = replyJid || ownerJid()
    const sock = api.getSock()
    if (!target || !sock) { api.log(`ℹ️ ${rep.replace(/\n/g, ' | ')}`); return }
    try { await sock.sendMessage(target, { text: rep }) }
    catch (e) { api.log(`⚠️ laporan pengumuman gagal dikirim: ${String(e.message || e).split('\n')[0]}`) }
  }

  async function run(c) {
    const { cmd, realOwner, text, first, isGroup, jid, reply } = c
    if (!realOwner) return reply('❌ Khusus owner asli.')
    if (cmd === '.listbc') return showList(c)
    if (cmd === '.addbc' || cmd === '.delbc') return editList(c)
    const raw = api.rawArg(text, first) // teks mentah: baris baru tetap utuh
    if (raw.toLowerCase() === 'stop') {
      if (!active) return reply('ℹ️ Tidak ada pengumuman yang sedang berjalan.')
      active.cancel = true
      return reply('🛑 Pengumuman dibatalkan. Laporan akhir akan dikirim sebentar lagi.')
    }
    if (api.privateMode()) return reply('❌ Broadcast tidak bisa dilakukan selama *.privatebot* aktif. Matikan dulu dengan *.privatebot off*.')
    if (!raw) return reply('📢 Gunakan: *.bc <teks>* (boleh beberapa baris; juga *.broadcast* / *.pengumuman*)\n*.bc stop* — batalkan yang sedang berjalan\n*.addbc* · *.delbc* · *.listbc* — atur grup tujuan')
    if (active) return reply('❌ Masih ada pengumuman yang sedang dikirim. Tunggu selesai atau ketik *.bc stop*.')
    if (raw.length > TEXT_MAX) return reply(`❌ Teks terlalu panjang (maksimal ${TEXT_MAX} karakter).`)
    const groups = bcTargets(api.loadConf())
    if (!groups.length) return reply('ℹ️ Belum ada grup tujuan. Masukkan grup aktif ke list bc dengan *.addbc* (di grupnya) atau lihat *.listbc* di chat pribadi.')
    const state = { cancel: false, sent: 0, failed: [] }
    active = state
    const estMin = Math.max(1, Math.round((groups.length * (DELAY_MIN + DELAY_MAX) / 2) / 60000))
    api.log(`📢 pengumuman dimulai: ${groups.length} grup`)
    // Laporan ke DM owner utama; kalau perintah dijalankan dari DM, laporan dikirim di chat itu
    const chatLaporan = !isGroup && api.chatOwner(c.sock, c.msg) ? jid : null // laporan memuat nama grup
    broadcast(state, groups, raw, chatLaporan).catch((e) => { active = null; api.log(`❌ pengumuman: ${String(e.message || e).split('\n')[0]}`) })
    return reply(`✅ Pengumuman dikirim di background ke ${groups.length} grup (jeda 4-8 detik antar grup, perkiraan ±${estMin} menit).\nBot tetap bisa dipakai. *.bc stop* untuk membatalkan; laporan akhir dikirim ke ${chatLaporan ? 'chat ini' : 'DM owner'}.`)
  }

  return {
    name: 'announcement',
    menuOrder: 50,
    menus: {
      pengaturan: `▸ *.bc <teks>* — kirim teks polos ke grup di list bc (owner asli; juga *.broadcast* / *.pengumuman*)
▸ *.bc stop* — batalkan
▸ *.addbc* / *.delbc* — masukkan / keluarkan grup dari list bc
▸ *.listbc* — lihat list bc (chat pribadi)`,
    },
    cmds: ['.announcement', '.addbc', '.delbc', '.listbc'],
    run,
    flush: () => { stopAll = true; if (active) active.cancel = true },
    _sim: { active: () => active },
  }
}
