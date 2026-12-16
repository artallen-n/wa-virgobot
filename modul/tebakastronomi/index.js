// modul/tebakastronomi/index.js — tebak istilah/benda/tokoh astronomi dari petunjuk (bank soal di soal.js), hanya di grup aktif.
// Mesin: _inti/kuisbank.js · kategori tampil sebagai petunjuk tambahan di detik ke-30
const { buatKuisBank, bacaBank } = require('../_inti/kuisbank')

// kolom: [kategori, petunjuk]
const ENTRIES = bacaBank(require('./soal'), 2)

module.exports = (api) => buatKuisBank(api, {
  name: 'tebakastronomi',
  label: 'tebak astronomi',
  judul: 'TEBAK ASTRONOMI',
  icon: '🔭',
  menuOrder: 52,
  wallet: 2500,
  xp: 15,
  entries: ENTRIES,
  soal: (e) => `📖 Petunjuk: ${e.f[1]}`,
  petunjuk: (e) => `🏷️ Kategori: ${e.f[0]}`,
})
