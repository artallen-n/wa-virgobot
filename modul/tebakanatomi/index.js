// modul/tebakanatomi/index.js — tebak bagian/organ/istilah anatomi tubuh manusia dari petunjuk (bank soal di soal.js), hanya di grup aktif.
// Mesin: _inti/kuisbank.js · sistem tubuh tampil sebagai petunjuk tambahan di detik ke-30
const { buatKuisBank, bacaBank } = require('../_inti/kuisbank')

// kolom: [sistem/kategori, petunjuk]
const ENTRIES = bacaBank(require('./soal'), 2)

module.exports = (api) => buatKuisBank(api, {
  name: 'tebakanatomi',
  label: 'tebak anatomi',
  judul: 'TEBAK ANATOMI TUBUH',
  icon: '🫀',
  menuOrder: 78,
  wallet: 2500,
  xp: 15,
  entries: ENTRIES,
  soal: (e) => `📖 Petunjuk: ${e.f[1]}`,
  petunjuk: (e) => `🏷️ Sistem tubuh: ${e.f[0]}`,
})
