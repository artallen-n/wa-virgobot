// modul/tebaknegara/index.js — tebak nama negara dari kawasan + ciri khas, hanya di grup aktif
// Mesin: _inti/kuistebak.js · data: _inti/datanegara.js
const { buatKuisTebak } = require('../_inti/kuistebak')
const NEGARA = require('../_inti/datanegara')

module.exports = (api) => buatKuisTebak(api, {
  name: 'tebaknegara',
  label: 'tebak negara',
  icon: '🗺️',
  menuOrder: 45,
  wallet: 2500,
  xp: 15,
  entries: NEGARA,
})
