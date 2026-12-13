// modul/_inti/alias.js — SEMUA alias bot ada di file ini: alias perintah (.ytmp4 -> .yt) dan alias kategori .menu.
// Helper murni (bukan pola (core) =>): di-require langsung oleh virgobot.js dan modul yang menulis aliasnya di menu.
//
// Cara menambah alias: tambahkan namanya ke daftar perintah/kategori yang dituju, lalu restart bot.
// Modul cukup mendaftarkan perintah ASLI di `cmds`; jangan daftarkan alias di modul.

// ===== Alias perintah =====
// 'perintah asli': ['alias', ...]. handle() mengganti alias jadi perintah asli sebelum routing.
// Urutan alias dipakai apa adanya di teks menu (lihat aliasTeks).
// Pengecualian: .help (alias .menu) sengaja tetap ditangani di virgobot.js (AGENTS.md §1 butir 1).
const PERINTAH = {
  // stiker, efek & konversi
  '.s': ['.stiker'],
  '.burikin': ['.lowres'],

  // unduh & cari gambar
  '.dl': ['.unduh'],
  '.yt': ['.ytmp4'],
  '.x': ['.twitter'],
  '.pin': ['.pinterest'],

  // alat gambar
  '.hd': ['.remini', '.upscale', '.waifu2x'],
  '.rembg': ['.removebg', '.nobg'],

  // akun & ekonomi
  '.profile': ['.profil'],
  '.deluser': ['.hapususer'],
  '.transferwallet': ['.tf'],
  '.topsultan': ['.topwallet'],
  '.topbottom': ['.topgembel'],
  '.jualorgan': ['.jualginjal'],
  '.fx': ['.forex'],
  '.cekfx': ['.cekforex'],
  '.tarikfx': ['.tarikforex'],

  // game
  '.balap': ['.balapkuda', '.balapuma'],
  '.bj': ['.blackjack'],
  '.ttt': ['.tictactoe'],

  // owner
  '.announcement': ['.bc', '.broadcast'],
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
