// modul/tebakhewan/index.js — tebak hewan dari soal deskripsi (bank soal di soal.js, 4 level dicampur), hanya di grup aktif.
// Mesin: _inti/kuisbank.js · level tampil di soal; petunjuk detik ke-30 = jenis nama yang diterima (+ jumlah huruf dari mesin)
const { buatKuisBank, bacaBank } = require('../_inti/kuisbank')

// kolom: [level, soal, keterangan (opsional)]
const ENTRIES = bacaBank(require('./soal'), 2)

module.exports = (api) => buatKuisBank(api, {
  name: 'tebakhewan',
  label: 'tebak hewan',
  judul: 'TEBAK HEWAN',
  icon: '🐾',
  menuOrder: 55,
  wallet: 2500,
  xp: 15,
  entries: ENTRIES,
  soal: (e) => `🎚️ Level: ${e.f[0]}\n📖 ${e.f[1]}`,
  petunjuk: (e) => (e.f[0] === 'Mudah'
    ? '🐾 Jawab dengan nama hewannya (bahasa Indonesia).'
    : '🐾 Nama Indonesia, Inggris, atau ilmiah sama-sama diterima.'),
  ungkap: (e) => `*${e.name.toUpperCase()}*${e.f[2] ? `\n🐾 ${e.f[2]}` : ''}`,
})
