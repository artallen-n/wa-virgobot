// modul/daftargrup/index.js — .listgrup: semua grup yang diikuti bot + status aktif/nonaktif (chat pribadi, owner asli),
// dan .aktif <nomor> / .nonaktif <nomor> dari chat pribadi (tanpa owner harus masuk grupnya).
// .keluardarigrup <nomor>: bot keluar dari grup di daftar terakhir; status aktif tetap ada di daftar sampai .nonaktif.
// .aktif/.nonaktif tetap ditangani virgobot.js (AGENTS.md §1); versi chat pribadi diteruskan ke sini lewat expose.ubah.
const daftar = require('../_inti/daftargrup')
const FETCH_TIMEOUT_MS = 10000
const BUKAN_CHAT_OWNER = 'ℹ️ Daftar grup hanya bisa dibuka di chat pribadi owner dengan bot, atau di chat bot dengan dirinya sendiri.'

module.exports = (api) => {
  // Nama grup terakhir yang pernah terlihat, untuk grup aktif yang sudah ditinggalkan bot (tidak ikut groupFetchAllParticipating).
  const namaGrup = new Map()

  // null = gagal diambil (beda dengan [] = bot tidak ikut grup mana pun)
  async function ambilGrup(sock) {
    try {
      const all = await Promise.race([sock.groupFetchAllParticipating(), api.sleep(FETCH_TIMEOUT_MS).then(() => null)])
      if (!all) throw new Error('waktu habis')
      const grup = Object.entries(all)
        .filter(([, meta]) => !meta.isCommunity) // induk komunitas bukan tempat chat
        .map(([gid, meta]) => ({ gid, nama: String(meta.subject || gid).replace(/\s+/g, ' ').trim() }))
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id') || a.gid.localeCompare(b.gid))
      for (const g of grup) namaGrup.set(g.gid, g.nama)
      return grup
    } catch (e) {
      api.log(`⚠️ .listgrup: daftar grup tidak bisa diambil: ${String(e.message || e).split('\n')[0]}`)
      return null
    }
  }

  async function tampilkan({ sock, jid, reply }) {
    const grup = await ambilGrup(sock)
    if (!grup) return reply('❌ Daftar grup tidak bisa diambil, coba lagi sebentar lagi.')
    const conf = api.loadConf()
    const aktif = new Set(conf.groups)
    const ikut = new Set(grup.map((g) => g.gid))
    const lama = daftar.ambil(jid) || []
    const namaLama = new Map(lama.map((g) => [g.gid, g.nama]))
    // Grup yang masih aktif tetap di daftar walau bot sudah keluar; baru hilang setelah dinonaktifkan.
    for (const gid of aktif) {
      if (ikut.has(gid)) continue
      const nama = namaGrup.get(gid) || namaLama.get(gid) || gid
      grup.push({ gid, nama, keluar: true })
    }
    if (!grup.length) return reply('ℹ️ Bot belum bergabung ke grup mana pun.')
    grup.sort((a, b) => a.nama.localeCompare(b.nama, 'id') || a.gid.localeCompare(b.gid))
    daftar.simpan(jid, grup) // nomor berikutnya merujuk ke daftar ini
    const baris = grup.map((g, i) => `${i + 1}. ${aktif.has(g.gid) ? '✅' : '▫️'} ${g.nama}${g.keluar ? ' (bot sudah keluar)' : ''}`)
    const jumlah = grup.filter((g) => aktif.has(g.gid)).length
    return reply(`📋 *DAFTAR GRUP*\n${api.THIN}\n${baris.join('\n')}\n${api.THIN}\n✅ aktif: ${jumlah} · ▫️ belum aktif: ${grup.length - jumlah}\n*.aktif <nomor>* · *.nonaktif <nomor>* · *.keluardarigrup <nomor>* (boleh *1,3*)`)
  }

  // .aktif / .nonaktif dari chat pribadi. Pemanggil (virgobot.js) sudah memastikan owner asli.
  async function ubah(c) {
    const { cmd, sock, msg, jid, from, text, first, reply } = c
    if (!api.chatOwner(sock, msg)) return reply(BUKAN_CHAT_OWNER)
    const nomor = [...new Set(api.rawArg(text, first).split(/[\s,;]+/).filter(Boolean))]
    if (!nomor.length) return tampilkan(c)
    const grup = daftar.ambil(jid)
    if (!grup) return reply(`ℹ️ Ketik *.listgrup* atau *.aktif* dulu untuk melihat nomor grupnya, lalu ulangi *${cmd} <nomor>*.`)

    const nyalakan = cmd === '.aktif'
    // Sebelum mengaktifkan, pastikan bot masih ada di grupnya (daftar yang dilihat owner bisa sudah basi).
    // Diambil sebelum loadConf(), supaya tidak ada await antara baca dan tulis config.
    let diikuti = null
    if (nyalakan) {
      const kini = await ambilGrup(sock)
      if (!kini) return reply('❌ Keanggotaan bot tidak bisa dicek, tidak ada yang diubah. Coba lagi sebentar lagi.')
      diikuti = new Set(kini.map((g) => g.gid))
    }
    const conf = api.loadConf()
    const aktif = new Set(conf.groups)
    const diubah = []; const dilewati = []
    for (const t of nomor) {
      const g = /^\d+$/.test(t) ? grup[Number(t) - 1] : null
      if (!g) dilewati.push(`${t} (nomor tidak ada di daftar)`)
      else if (aktif.has(g.gid) === nyalakan) {
        const why = nyalakan ? 'sudah aktif' : 'memang belum aktif'
        if (!dilewati.includes(`${g.nama} (${why})`)) dilewati.push(`${g.nama} (${why})`)
      } else if (nyalakan && !diikuti.has(g.gid)) dilewati.push(`${g.nama} (bot sudah tidak ada di grup ini)`)
      else {
        if (nyalakan) aktif.add(g.gid); else aktif.delete(g.gid)
        diubah.push(g)
      }
    }
    if (diubah.length) {
      conf.groups = [...aktif]
      api.core.saveConf(conf)
      api.log(`${nyalakan ? '✅ Grup diaktifkan' : '🛑 Grup dinonaktifkan'} lewat chat pribadi oleh ${from}: ${diubah.map((g) => g.gid).join(', ')}`)
    }

    let batal = 0
    if (!nyalakan) for (const g of diubah) batal += api.abortGroupGames(g.gid)

    let out = ''
    if (diubah.length) out += `${nyalakan ? '✅ Bot diaktifkan di' : '🛑 Bot dinonaktifkan di'}:\n${diubah.map((g) => `• ${g.nama}`).join('\n')}`
    if (dilewati.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${dilewati.map((x) => `• ${x}`).join('\n')}`
    if (batal) out += `\n\n🎮 ${batal} permainan dibatalkan, taruhan dikembalikan.`
    return reply(out)
  }

  // .keluardarigrup <nomor> dari chat pribadi owner. Grup yang masih aktif tetap tercatat di config.json
  // (dan tetap tampil di daftar) sampai owner menonaktifkannya dengan .nonaktif <nomor>.
  async function keluar(c) {
    const { sock, msg, jid, from, text, first, reply } = c
    if (!api.chatOwner(sock, msg)) return reply(BUKAN_CHAT_OWNER)
    const nomor = [...new Set(api.rawArg(text, first).split(/[\s,;]+/).filter(Boolean))]
    if (!nomor.length) return tampilkan(c)
    const grup = daftar.ambil(jid)
    if (!grup) return reply('ℹ️ Ketik *.listgrup* atau *.aktif* dulu untuk melihat nomor grupnya, lalu ulangi *.keluardarigrup <nomor>*.')

    const kini = await ambilGrup(sock)
    if (!kini) return reply('❌ Keanggotaan bot tidak bisa dicek, tidak ada yang diubah. Coba lagi sebentar lagi.')
    const diikuti = new Set(kini.map((g) => g.gid))
    const keluar = []; const dilewati = []
    for (const t of nomor) {
      const g = /^\d+$/.test(t) ? grup[Number(t) - 1] : null
      if (!g) { dilewati.push(`${t} (nomor tidak ada di daftar)`); continue }
      if (!diikuti.has(g.gid)) {
        const why = `${g.nama} (bot sudah tidak ada di grup ini)`
        if (!dilewati.includes(why)) dilewati.push(why)
        continue
      }
      try {
        await sock.groupLeave(g.gid)
        keluar.push(g)
        namaGrup.set(g.gid, g.nama)
        api.log(`🚪 Bot keluar dari grup ${g.gid} (${g.nama}) lewat chat pribadi oleh ${from}`)
      } catch (e) {
        const alasan = String(e.message || e).split('\n')[0]
        dilewati.push(`${g.nama} (gagal: ${alasan})`)
        api.log(`❌ .keluardarigrup ${g.gid} gagal: ${alasan}`)
      }
    }

    let batal = 0
    for (const g of keluar) batal += api.abortGroupGames(g.gid, 'bot keluar dari grup')

    let out = ''
    if (keluar.length) out += `🚪 Bot keluar dari:\n${keluar.map((g) => `• ${g.nama}`).join('\n')}\nℹ️ Grup yang masih aktif tetap ada di daftar (✅) sampai dinonaktifkan dengan *.nonaktif <nomor>*.`
    if (dilewati.length) out += `${out ? '\n\n' : ''}⚠️ Dilewati:\n${dilewati.map((x) => `• ${x}`).join('\n')}`
    if (batal) out += `\n\n🎮 ${batal} permainan dibatalkan, taruhan dikembalikan.`
    return reply(out)
  }

  async function run(c) {
    if (!c.realOwner) return c.reply('❌ Khusus owner asli.')
    if (c.isGroup) {
      return c.reply(c.cmd === '.keluardarigrup'
        ? 'ℹ️ Pakai *.keluardarigrup <nomor>* di chat pribadi owner (nomornya ada di *.listgrup* / *.aktif*).'
        : 'ℹ️ Pakai *.listgrup* di chat pribadi, supaya daftar grup tidak terbaca anggota.')
    }
    if (!api.chatOwner(c.sock, c.msg)) return c.reply(BUKAN_CHAT_OWNER)
    if (c.cmd === '.keluardarigrup') return keluar(c)
    return tampilkan(c)
  }

  return {
    name: 'daftargrup',
    direct: true,
    menuOrder: 5,
    menus: {
      pengaturan: `▸ *.listgrup* — semua grup bot + status aktif (chat pribadi, owner asli)
▸ *.aktif <nomor>* / *.nonaktif <nomor>* — atur grup dari chat pribadi
▸ *.keluardarigrup <nomor>* — bot keluar dari grup di daftar (tetap aktif sampai *.nonaktif*)`,
    },
    cmds: ['.listgrup', '.keluardarigrup'],
    run,
    expose: { ubah },
  }
}
