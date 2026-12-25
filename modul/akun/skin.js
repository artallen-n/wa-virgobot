// modul/akun/skin.js — daftar skin .profile (helper murni, bukan modul perintah).
// Dipakai modul akun (gambar kartu) dan modul tokoskin (toko & .setskin).
// Skin baru: tambah di sini + gambarnya di kartu.js + kunci harganya di baca-pengaturan.js & pengaturan.contoh.ini.
const crypto = require('crypto')

const SKIN_PROFIL = [
  { id: 'dark', nama: 'Dark Mode', ikon: '🌙', kunciHarga: 'skin_harga_dark', hargaBawaan: 100000000, alias: ['darkmode', 'gelap'], ket: 'Langit malam dengan bulan sabit & bintang' },
  { id: 'ktp', nama: 'KTP', ikon: '🪪', kunciHarga: 'skin_harga_ktp', hargaBawaan: 200000000, alias: ['ktpmode', 'kartuidentitas'], ket: 'Profilmu jadi Kartu Tanda Pemain' },
  { id: 'kasino', nama: 'Kasino', ikon: '🎲', kunciHarga: 'skin_harga_kasino', hargaBawaan: 250000000, alias: ['casino'], ket: 'Meja hijau, chip & lampu kasino', medali: { id: 'gambler', nama: 'Gambler' } },
  { id: 'undead', nama: 'Undead', ikon: '🧟', kunciHarga: 'skin_harga_undead', hargaBawaan: 300000000, alias: ['zombie'], ket: 'Kuburan, kelelawar & bekas jahitan', medali: { id: 'the_zombie', nama: 'The Zombie' } },
]

// "Dark Mode", "dark-mode", "darkmode" -> skin dark. Tidak dikenal = null.
function cariSkin(teks) {
  const t = String(teks || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  return SKIN_PROFIL.find((s) => s.id === t || s.alias.includes(t)) || null
}

// Nomor pada skin KTP: tetap per pemain, turunan hash supaya nomor WhatsApp tidak tampil.
function nomorKartu(key) {
  const h = crypto.createHash('sha256').update(String(key || '')).digest('hex')
  const n = String(parseInt(h.slice(0, 12), 16) % 1e12).padStart(12, '0')
  return `VG-${n.match(/\d{4}/g).join('-')}`
}

module.exports = { SKIN_PROFIL, cariSkin, nomorKartu }
