// modul/tebaktouhou/index.js — kuis tebak Touhou Project (bank soal di soal.js, 5 level dicampur), hanya di grup aktif.
// Mesin: _inti/kuisbank.js · level tampil di soal; petunjuk detik ke-30 = topik level (+ jumlah huruf dari mesin)
const { buatKuisBank, bacaBank } = require('../_inti/kuisbank')

// kolom: [level, soal]
const ENTRIES = bacaBank(require('./soal'), 2)

const PETUNJUK = {
  '1: Dasar': '🌸 Tokoh atau istilah dasar Touhou Project.',
  '2: Sejarah game': '📜 Judul game, tahun rilis, atau istilah sejarah Touhou.',
  '3: Menengah': '🎮 Karakter, boss, atau game Touhou.',
  '4: Lanjut': '📖 Istilah, tempat, atau karakter Touhou yang lebih dalam.',
  '5: Old fandom & PC-98': '💾 Lore lama, era PC-98, atau budaya fandom Touhou.',
}

module.exports = (api) => buatKuisBank(api, {
  name: 'tebaktouhou',
  label: 'tebak Touhou',
  judul: 'TEBAK TOUHOU',
  icon: '🌸',
  menuOrder: 56,
  wallet: 2500,
  xp: 15,
  entries: ENTRIES,
  soal: (e) => `🎚️ Level ${e.f[0]}\n❓ ${e.f[1]}`,
  petunjuk: (e) => PETUNJUK[e.f[0]] || '🌸 Jawaban seputar Touhou Project.',
})
