// modul/tebakpribahasa/index.js — lengkapi satu kata yang hilang dari pribahasa Indonesia (bank soal di soal.js), hanya di grup aktif.
// Mesin: _inti/kuisbank.js · arti pribahasa tampil sebagai petunjuk tambahan di detik ke-30
const { buatKuisBank, bacaBank } = require('../_inti/kuisbank')

const BLANK = '.......'
// kolom: [pribahasa dengan ......., arti]
const ENTRIES = bacaBank(require('./soal'), 2).filter((e) => e.f[0].split(BLANK).length === 2)
const lengkap = (e) => e.f[0].replace(BLANK, e.name)

module.exports = (api) => buatKuisBank(api, {
  name: 'tebakpribahasa',
  label: 'lengkapi pribahasa',
  judul: 'LENGKAPI PRIBAHASA',
  icon: '📜',
  menuOrder: 54,
  wallet: 2500,
  xp: 15,
  entries: ENTRIES,
  soal: (e) => `📜 Lengkapi pribahasa berikut:\n"${e.f[0]}"`,
  petunjuk: (e) => `📖 Arti: ${e.f[1]}`,
  ungkap: (e) => `*${e.name.toUpperCase()}*\n📜 "${lengkap(e)}"`,
  cara: 'Ketik satu kata yang menggantikan titik-titik langsung di chat!',
})
