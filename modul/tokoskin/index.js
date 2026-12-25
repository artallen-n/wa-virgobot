// modul/tokoskin/index.js — .tokoskin, .skinpreview, .beliskin, .setskin. Non-direct (lewat playerCommand).
// Kepemilikan disimpan di user.json: skins (yang dibeli) & skin (yang dipakai). Daftar skin: ../akun/skin.js.
const { aliasTeks } = require('../_inti/alias')
const { SKIN_PROFIL, cariSkin, pisahBahasa, musimBuka, nomorKartu } = require('../akun/skin')

module.exports = (api) => {
  const harga = (s) => Math.floor(Number(api.core.PENGATURAN.v[s.kunciHarga]) || s.hargaBawaan)
  const punya = (rec) => (Array.isArray(rec.skins) ? rec.skins : [])
  // user.json: skin = id skin, atau 'id:en' untuk versi Inggris
  const dipakai = (rec) => SKIN_PROFIL.find((s) => s.id === String(rec.skin).split(':')[0] && punya(rec).includes(s.id))
  const namaDipakai = (rec) => {
    const s = dipakai(rec)
    return s ? s.nama + (String(rec.skin).endsWith(':en') ? ' (English)' : '') : 'Default'
  }
  const tanpaInggris = (s) => `❌ Skin *${s.nama}* tidak punya versi Inggris. Versi Inggris ada untuk: ${SKIN_PROFIL.filter((x) => x.inggris).map((x) => `\`${x.id}\``).join(', ')}.`
  const infoInggris = (s) => (s.inggris ? `\n   🌐 Termasuk versi Inggris: *.setskin ${s.id} eng*` : '')

  // Skin bersyarat medali: syarat dicek hanya saat membeli. Modul medali tidak ada = syarat dianggap belum terpenuhi.
  const bolehBeli = (s, c, me) => !s.medali || !!api.medali?.punya?.(me.key, s.medali.id, c)
  const syarat = (s, c, me) => (s.medali && !punya(me.rec).includes(s.id) ? `\n   ${bolehBeli(s, c, me) ? '🔓' : '🔒'} Syarat: medali *${s.medali.nama}*` : '')

  const labelHarga = (s) => (harga(s) > 0 ? api.core.rp(harga(s)) : `${api.core.rp(0)} (gratis)`)
  const musim = (s, me) => (s.bulan && !punya(me.rec).includes(s.id) ? `\n   ${musimBuka(s) ? '🎁 Bisa diambil sekarang' : '⏳ Belum dibuka'}, hanya di bulan *${s.namaBulan}*` : '')

  async function cmdTokoSkin(c, me) {
    const { THIN, rp } = api.core
    const pilihan = String(c.arg || '').trim().toLowerCase()
    if (pilihan === 'rpg') return c.reply(`⚔️ *SKIN RPG*\n${THIN}\n🚧 _Coming soon!_ Skin untuk kartu Fumo RPG masih disiapkan.`)
    if (pilihan !== 'profil' && pilihan !== 'profile') {
      return c.reply(`🎨 *TOKO SKIN*\n${THIN}\n▸ *.tokoskin profil* — skin kartu profil\n▸ *.tokoskin rpg* — skin Fumo RPG _(coming soon)_\n${THIN}\n🖼️ Skin profil yang dipakai: *${namaDipakai(me.rec)}*`)
    }
    const daftar = [...SKIN_PROFIL].sort((a, b) => harga(a) - harga(b)).map((s) => `${s.ikon} *${s.nama}* (\`${s.id}\`)\n   ${s.ket}\n   ${punya(me.rec).includes(s.id) ? '✅ Sudah dimiliki' : `💰 ${labelHarga(s)}`}${musim(s, me)}${syarat(s, c, me)}${infoInggris(s)}`).join('\n\n')
    return c.reply(`🎨 *TOKO SKIN PROFIL*\n${THIN}\n${daftar}\n${THIN}\n▸ *.skinpreview <nama>* — lihat contoh tampilannya\n▸ *.beliskin <nama>* — beli (sekali bayar, permanen)\n▸ *.setskin <nama>* — pakai skin\n▸ *.setskin default* — kembali ke tampilan bawaan\n💰 Saldo: ${rp(me.rec.wallet)}`)
  }

  // Foto profil bot untuk kartu contoh (null = disembunyikan / gagal, kartu memakai siluet)
  async function fotoBot(sock) {
    const { fetchImageBuffer, withTimeout } = api.core
    for (const id of [sock.user?.id, sock.user?.lid].filter(Boolean)) {
      try {
        const url = await withTimeout(sock.profilePictureUrl(String(id).replace(/:\d+@/, '@'), 'image'), 8000, 'Ambil foto profil')
        if (url) return await withTimeout(fetchImageBuffer(url), 15000, 'Unduh foto profil')
      } catch {}
    }
    return null
  }

  // Kartu contoh: foto & nama bot + isian template. Tidak membaca atau mengubah data pemain.
  async function cmdSkinPreview(c, me) {
    const { BOT_NAME, canNotify, log, rp } = api.core
    const { nama, inggris } = pisahBahasa(c.arg)
    const skin = cariSkin(nama)
    if (!skin) return c.reply(`👀 Gunakan: *.skinpreview <nama>*\nContoh: *.skinpreview natal*\nPilihan: ${SKIN_PROFIL.map((s) => `\`${s.id}\``).join(', ')}`)
    if (inggris && !skin.inggris) return c.reply(tanpaInggris(skin))
    if (!c.isOwner && !canNotify(`skinpreview:${c.from}`, 10000)) return
    const data = {
      bot: BOT_NAME,
      nama: BOT_NAME,
      foto: await fotoBot(c.sock),
      mati: false,
      skin: inggris ? `${skin.id}:en` : skin.id,
      nomorKartu: nomorKartu('preview'),
      level: 10,
      xp: (api.level?.xpFor(10) ?? 1000) + 50,
      xpAwal: api.level?.xpFor(10) ?? null,
      xpNaik: api.level?.xpFor(11) ?? null,
      info: [
        { ikon: 'gender-bigender', label: 'Gender', nilai: 'Bot' },
        { ikon: 'award', label: 'Role', nilai: 'Contoh' },
        { ikon: 'wallet', label: 'Wallet', nilai: rp(1000000) },
        { ikon: 'flame', label: 'Streak Daily', nilai: '7 hari' },
        { ikon: 'device-gamepad-2', label: 'Main slot', nilai: '25 kali' },
        { ikon: 'sword', label: 'Fumo RPG', nilai: 'Lv 5 · 100 koin' },
      ],
      medali: [...new Set([skin.medali?.nama, 'Pendaki Level II', 'Sultan I'].filter(Boolean))],
      pajangan: 'Reimu Hakurei',
      bio: inggris ? `This is a sample of the ${skin.nama} skin. Your bio will appear here.` : `Ini contoh tampilan skin ${skin.nama}. Bio kamu akan muncul di sini.`,
    }
    const info = [
      `👀 *PREVIEW SKIN ${skin.nama.toUpperCase()}${inggris ? ' (ENGLISH)' : ''}*`,
      `${skin.ikon} ${skin.ket}`,
      `💰 Harga: ${labelHarga(skin)}`,
      skin.medali && `🎖️ Syarat: medali *${skin.medali.nama}*`,
      skin.bulan && `📅 Hanya bisa didapat di bulan *${skin.namaBulan}*`,
      punya(me.rec).includes(skin.id) ? `✅ Sudah dimiliki, pakai dengan *.setskin ${skin.id}${inggris ? ' eng' : ''}*` : `🛒 Beli dengan *.beliskin ${skin.id}*`,
      skin.inggris && (inggris ? '🌐 Versi Inggris otomatis didapat saat membeli skin ini.' : `🌐 Lihat versi Inggris: *.skinpreview ${skin.id} eng*`),
      '_Data di gambar hanya contoh._',
    ].filter(Boolean).join('\n')
    try {
      const { png } = await require('../akun/kartu').buatKartuProfil(data)
      return await c.send({ image: png, caption: info }, { quoted: c.msg })
    } catch (e) {
      log(`⚠️ .skinpreview ${skin.id} gagal: ${e.message}`)
      return c.reply('❌ Gambar preview gagal dibuat, coba lagi sebentar lagi.')
    }
  }

  async function cmdBeliSkin(c, me) {
    const { THIN, judolGet, log, pinjolSettle, pinjolTail, rp, userSave } = api.core
    const { nama, inggris } = pisahBahasa(c.arg)
    const skin = cariSkin(nama)
    if (!skin) return c.reply('🎨 Gunakan: *.beliskin <nama>*\nContoh: *.beliskin dark*\nLihat daftar di *.tokoskin profil*')
    if (inggris && !skin.inggris) return c.reply(tanpaInggris(skin))
    if (judolGet(me.key)?.sudahmati) return c.reply('💀 Kamu sudah meninggal dunia. Arwah tidak bisa belanja skin.')
    if (punya(me.rec).includes(skin.id)) return c.reply(`ℹ️ Kamu sudah punya skin *${skin.nama}*. Pakai dengan *.setskin ${skin.id}*.` + infoInggris(skin))
    if (!musimBuka(skin)) return c.reply(`⏳ Skin *${skin.nama}* adalah skin limited, hanya bisa didapat di bulan *${skin.namaBulan}*.`)
    if (!bolehBeli(skin, c, me)) return c.reply(`🔒 Skin *${skin.nama}* hanya bisa dibeli kalau kamu punya medali *${skin.medali.nama}*. Cek medalimu di *.medali*.`)
    const pr = pinjolSettle(me.key)
    const total = harga(skin)
    if (me.rec.wallet < total) return c.reply(`❌ Saldo tidak cukup. Skin ${skin.nama} = ${rp(total)}, saldo kamu ${rp(me.rec.wallet)}.` + pinjolTail(pr))
    // tidak ada await antara cek saldo dan potong saldo, jadi tidak bisa terbeli dua kali
    me.rec.wallet -= total
    me.rec.skins = [...punya(me.rec), skin.id]
    userSave()
    log(`🎨 .beliskin ${me.key} ${skin.id} = ${total}`)
    return c.reply(`✅ *SKIN TERBELI*\n${THIN}\n${skin.ikon} *${skin.nama}*\n💸 Harga: ${rp(total)}\n💰 Saldo: ${rp(me.rec.wallet)}\n\nPakai dengan *.setskin ${skin.id}*` + infoInggris(skin) + pinjolTail(pr))
  }

  // Arwah tetap boleh ganti skin (hanya tampilan; tiap skin punya varian almarhum).
  async function cmdSetSkin(c, me) {
    const { log, userSave } = api.core
    const arg = String(c.arg || '').trim()
    if (!arg) {
      const milik = ['default', ...SKIN_PROFIL.filter((s) => punya(me.rec).includes(s.id)).map((s) => s.id)]
      return c.reply(`🎨 Gunakan: *.setskin <nama>*\nDipakai sekarang: *${namaDipakai(me.rec)}*\nSkin milikmu: ${milik.map((x) => `\`${x}\``).join(', ')}`)
    }
    if (arg.toLowerCase() === 'default') {
      me.rec.skin = 'default'
      userSave()
      return c.reply('✅ Skin profil kembali ke *Default*.')
    }
    const { nama, inggris } = pisahBahasa(arg)
    const skin = cariSkin(nama)
    if (!skin) return c.reply('❌ Skin tidak dikenal. Lihat daftar di *.tokoskin profil*')
    if (!punya(me.rec).includes(skin.id)) return c.reply(`❌ Kamu belum punya skin *${skin.nama}*. Beli dulu dengan *.beliskin ${skin.id}*.`)
    if (inggris && !skin.inggris) return c.reply(tanpaInggris(skin))
    me.rec.skin = inggris ? `${skin.id}:en` : skin.id
    userSave()
    log(`🎨 .setskin ${me.key} ${me.rec.skin}`)
    return c.reply(`✅ Skin profil diganti ke *${namaDipakai(me.rec)}*. Cek di *.profil*.`)
  }

  const HANDLERS = { '.tokoskin': cmdTokoSkin, '.skinpreview': cmdSkinPreview, '.beliskin': cmdBeliSkin, '.setskin': cmdSetSkin }

  return {
    name: 'tokoskin',
    menuOrder: 2,
    menus: {
      akun: () => `▸ *.tokoskin [profil|rpg]* — toko skin (${aliasTeks('.tokoskin')})\n▸ *.skinpreview <nama>* — lihat contoh skin (${aliasTeks('.skinpreview')})\n▸ *.beliskin <nama>* — beli skin profil\n▸ *.setskin <nama|default> [eng]* — ganti skin profil`,
    },
    cmds: Object.keys(HANDLERS),
    run: async (c) => {
      const me = await api.playerSelf(c)
      if (!me.key) return c.reply(api.NEED_DAFTAR)
      return HANDLERS[c.cmd](c, me)
    },
  }
}
