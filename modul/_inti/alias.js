// modul/_inti/alias.js — SEMUA alias bot ada di file ini: alias perintah (.ytmp4 -> .yt) dan alias kategori .menu.
// Helper murni (bukan pola (core) =>): di-require langsung oleh virgobot.js dan modul yang menulis aliasnya di menu.
//
// Cara menambah alias: tambahkan namanya ke daftar perintah/kategori yang dituju, lalu restart bot.
// Modul cukup mendaftarkan perintah ASLI di `cmds`; jangan daftarkan alias di modul.

// ===== Alias perintah =====
// 'perintah asli': ['alias', ...]. handle() mengganti alias jadi perintah asli sebelum routing.
// Urutan alias dipakai apa adanya di teks menu (lihat aliasTeks).
// Pengecualian: .menu/.help/.aktif/.nonaktif ditangani langsung di virgobot.js (AGENTS.md §1 butir 1),
// tetapi aliasnya (mis. .on -> .aktif) tetap boleh didaftarkan di sini karena handle() menerjemahkannya sebelum routing.
const PERINTAH = {
  // inti (penanganannya tetap di virgobot.js; alias cuma diterjemahkan sebelum routing)
  '.aktif': ['.on'],
  '.nonaktif': ['.off'],

  // stiker, efek & konversi
  '.s': ['.stiker', '.sticker'],
  '.sd': ['.stickerd'],
  '.sa': ['.saudio'],
  '.sad': ['.saudiod'],
  '.smix': ['.mix'],
  '.smixd': ['.mixd'],
  '.smeme': ['.meme'],
  '.swm': ['.wm', '.watermark'],
  '.setpack': ['.setnamapack'],
  '.setauthor': ['.setpembuat'],
  '.setlimitsa': ['.setlimit'],
  '.setfps': ['.fps'],
  '.setsmix': ['.smixmode'],
  '.toimg': ['.toimage', '.tofoto'],
  '.togif': ['.gif'],
  '.tovid': ['.mp4', '.tomp4'],
  '.tomp3': ['.mp3'],
  '.pudin': ['.puding'],
  '.burikin': ['.lowres'],

  // unduh & cari gambar
  '.dl': ['.unduh', '.download'],
  '.dla': ['.unduhaudio', '.mp3dl'],
  '.play': ['.lagu', '.song'],
  '.spotify': ['.spot', '.spfy'],
  '.ig': ['.instagram'],
  '.yt': ['.ytmp4', '.youtube'],
  '.tt': ['.tiktok'],
  '.fb': ['.facebook'],
  '.x': ['.twitter'],
  '.nnd': ['.niconico'],
  '.nndsearch': ['.carinico'],
  '.sauce': ['.sumber', '.source'],
  '.pin': ['.pinterest'],
  '.pixiv': ['.px'],
  '.kodenuklir': ['.nhentai'],

  // alat gambar
  '.hd': ['.remini', '.upscale', '.waifu2x', '.enhance', '.perjelas'],
  '.rembg': ['.removebg', '.nobg', '.hapusbg'],
  '.crop': ['.potong'],
  '.qr': ['.qrcode'],
  '.qrscan': ['.scanqr', '.bacaqr'],

  // grup
  '.infogc': ['.groupinfo', '.infogrup'],
  '.listadmin': ['.adminlist', '.listadm'],
  '.kick': ['.tendang'],
  '.hidetag': ['.ht', '.tagall'],
  '.sambutmember': ['.welcome'],
  '.getpp': ['.pp'],
  '.getppgc': ['.ppgc'],
  '.tambahkegrup': ['.addgc', '.addgroup'],
  '.listgrup': ['.listgroup', '.listgc', '.daftargrup'],
  '.setnamagc': ['.setnamagrup'],
  '.setdeskripsigc': ['.setdescgc'],
  '.setppgc': ['.setgambargc', '.setppgrup'],
  '.setgambarsm': ['.setgambarsambutan'],

  // keamanan
  '.antitlp': ['.anticall', '.antitelpon'],
  '.privatebot': ['.private', '.modeprivat'],
  '.blacklist': ['.bl'],
  '.unblacklist': ['.unbl'],
  '.listblacklist': ['.listbl'],
  '.whitelist': ['.wl'],
  '.unwhitelist': ['.unwl'],
  '.listwhitelist': ['.listwl'],
  '.testowner': ['.to'],

  // sistem / identitas bot
  '.setppbot': ['.setbotpp'],

  // akun & ekonomi
  '.daftar': ['.register', '.reg'],
  '.profile': ['.profil', '.me', '.profilku'],
  '.setbio': ['.bio'],
  '.setnama': ['.gantinama', '.rename', '.setname'],
  '.setgender': ['.gantigender'],
  '.deluser': ['.hapususer', '.unregister', '.hapusakun'],
  '.wallet': ['.saldo', '.dompet'],
  '.daily': ['.harian'],
  '.transferwallet': ['.tf', '.transfer'],
  '.tambahwallet': ['.addwallet'],
  '.kurangiwallet': ['.removewallet', '.delwallet'],
  '.redeem': ['.tukarkode'],
  '.buatdaget': ['.setdaget'],
  '.topsultan': ['.topwallet', '.terkaya'],
  '.topbottom': ['.topgembel', '.termiskin'],
  '.pinjol': ['.pinjam'],
  '.bayarpinjol': ['.bayarutang', '.bayarhutang'],
  '.jualorgan': ['.jualginjal'],
  '.vasektomi': ['.vasek'],
  '.revive': ['.hidupkan'],
  '.fx': ['.forex'],
  '.cekfx': ['.cekforex'],
  '.tarikfx': ['.tarikforex'],
  '.inves': ['.invest'],
  '.cekinves': ['.cekinvest'],
  '.cekkoin': ['.cekcoin'],
  '.tarikinves': ['.tarikinvest'],
  '.slot': ['.mesinslot', '.spinslot'],
  '.slotstat': ['.statslot', '.rekorslot'],
  '.topslot': ['.rankslot', '.toprekorslot'],
  '.tobat': ['.taubat'],
  '.settingslot': ['.setslot'],
  '.kondisi': ['.status'],
  '.inventory': ['.inv'],
  '.tokoskin': ['.skinshop', '.skin'],
  '.skinpreview': ['.previewskin', '.lihatskin', '.cekskin'],
  '.beliskin': ['.buyskin'],
  '.setskin': ['.pakaiskin', '.gantiskin'],

  // game
  '.pancing': ['.mancing'],
  '.topikan': ['.topfish'],
  '.balap': ['.balapkuda', '.balapuma'],
  '.bj': ['.blackjack'],
  '.ttt': ['.tictactoe'],
  '.suit': ['.rps', '.suten'],
  '.gacha': ['.pull', '.fumo', '.gachafumo'],
  '.koleksi': ['.collection'],
  '.pajang': ['.pasang'],
  '.copot': ['.lepas'],
  '.level': ['.lvl'],
  '.toplevel': ['.toplvl', '.rank'],
  '.tebakangka': ['.tebakno'],
  '.tebakkata': ['.tebakkalimat', '.wordle'],
  '.tebakbendera': ['.bendera', '.flag'],
  '.tebaknegara': ['.negara'],
  '.tebakprovinsi': ['.provinsi'],
  '.tebaktokoh': ['.tebakfigure'],
  '.tebakunsur': ['.unsur', '.kimia'],
  '.tebakastronomi': ['.astronomi', '.antariksa'],
  '.tebakanatomi': ['.anatomi', '.tubuh'],
  '.tebakpribahasa': ['.pribahasa', '.peribahasa'],
  '.tebakhewan': ['.hewan', '.fauna'],
  '.tebaktouhou': ['.tebaktohok'],
  '.math': ['.mtk', '.hitung'],
  '.family100': ['.family', '.f100'],
  '.deretangka': ['.deret'],
  '.cpns': ['.skd'],

  // hiburan, AI & lainnya
  '.kiss': ['.cium'],
  '.pat': ['.elus', '.tousle'],
  '.colek': ['.poke'],
  '.fc': ['.flip', '.koin', '.flipcoin'],
  '.kerangajaib': ['.kerang'],
  '.kontakowner': ['.owner', '.contactowner'],
  '.donasi': ['.donate', '.donation'],
  '.omkegams': ['.gams'],
  '.omkegamstl': ['.gamsbalik'],
  '.ai': ['.tanyaai', '.askai'],
  '.aimodel': ['.modelai'],
  '.aiprompt': ['.promptai'],
  '.aitemp': ['.tempai'],
  '.doa': ['.pray'],
  '.roll': ['.dadu', '.dice'],
  '.choose': ['.pilih'],
  '.calc': ['.kalkulator'],
  '.time': ['.waktu'],
  '.translate': ['.tr', '.terjemah', '.terjemahkan'],
  '.perbaiki': ['.grammar', '.gramatikal', '.koreksi'],
  '.alkitab': ['.bible'],
  '.alquran': ['.quran'],
  '.base64': ['.b64'],
  '.ping': ['.p'],
  '.info': ['.botinfo'],
  '.announcement': ['.bc', '.broadcast', '.pengumuman'],
  '.tg': ['.telegram', '.tgsticker', '.tgstiker'],
  '.tgzip': ['.tgz', '.tgdl'],
  '.tgsetfps': ['.tgfps'],
}

// ===== Alias kategori .menu =====
// Ditulis huruf kecil tanpa spasi/tanda baca (argumen .menu dibersihkan dulu). Nama kategori sendiri otomatis berlaku.
const KATEGORI = {
  stiker: ['sticker', 'stickers', 's'],
  efek: ['effect', 'effects'],
  audio: ['musik', 'music'],
  unduh: ['download', 'downloader', 'dl'],
  alatgambar: ['alat', 'tools', 'imagetools'],
  carigambar: ['cari', 'search', 'imagesearch'],
  akun: ['profil', 'profile'],
  ekonomi: ['wallet', 'economy'],
  game: ['games'],
  hiburan: ['fun'],
  grup: ['group', 'gc'],
  pengaturan: ['setting', 'settings', 'config'],
  lainnya: ['other', 'others', 'misc'],
}
// Satu nama yang menampilkan beberapa kategori sekaligus
const KATEGORI_GABUNGAN = [
  { nama: ['gambar', 'image', 'images'], bagian: ['alatgambar', 'carigambar'] },
]
// Nama untuk menu lengkap (.menu semua)
const MENU_SEMUA = ['semua', 'all', 'lengkap', 'full']

// ===== Olahan (tidak perlu diubah saat menambah alias) =====
const masalah = [] // salah tulis di tabel; dicetak virgobot.js saat start

const ALIAS_PERINTAH = new Map() // alias -> perintah asli
for (const [asli, daftar] of Object.entries(PERINTAH)) {
  for (const alias of daftar) {
    if (!/^\.[a-z0-9]+$/.test(alias)) masalah.push(`Alias ${alias} harus diawali titik, huruf kecil/angka saja`)
    else if (ALIAS_PERINTAH.has(alias)) masalah.push(`Alias ${alias} ditulis dua kali (${ALIAS_PERINTAH.get(alias)} dan ${asli}), yang dipakai ${ALIAS_PERINTAH.get(alias)}`)
    else ALIAS_PERINTAH.set(alias, asli)
  }
}

const ALIAS_MENU = new Map() // nama yang diketik -> [kategori, ...]
const tambahMenu = (nama, bagian) => {
  if (ALIAS_MENU.has(nama) || MENU_SEMUA.includes(nama)) masalah.push(`Alias menu "${nama}" ditulis dua kali`)
  else ALIAS_MENU.set(nama, bagian)
}
for (const [k, daftar] of Object.entries(KATEGORI)) for (const nama of [k, ...daftar]) tambahMenu(nama, [k])
for (const g of KATEGORI_GABUNGAN) for (const nama of g.nama) tambahMenu(nama, g.bagian)

// Teks daftar alias untuk menu/petunjuk. aliasTeks('.hd') -> '.remini .upscale .waifu2x'
// aliasTeks('.balap', { tebal: true, pemisah: ' / ' }) -> '*.balapkuda* / *.balapuma*'
const aliasTeks = (asli, { tebal = false, pemisah = ' ' } = {}) =>
  (PERINTAH[asli] || []).map((a) => (tebal ? `*${a}*` : a)).join(pemisah)

module.exports = { ALIAS_PERINTAH, ALIAS_MENU, MENU_SEMUA, aliasTeks, masalah }
