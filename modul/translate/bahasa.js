// modul/translate/bahasa.js — daftar bahasa .translate: [kode, nama tampil, nama Inggris (untuk prompt AI), ...alias]
const DAFTAR = [
  ['id', 'Indonesia', 'Indonesian', 'indo', 'ind'],
  ['en', 'Inggris', 'English', 'ing', 'eng'],
  ['ms', 'Melayu', 'Malay', 'malaysia'],
  ['jv', 'Jawa', 'Javanese', 'jw'],
  ['su', 'Sunda', 'Sundanese'],
  ['ja', 'Jepang', 'Japanese', 'jp', 'jpn'],
  ['ko', 'Korea', 'Korean', 'kr'],
  ['zh-CN', 'Mandarin', 'Simplified Chinese', 'zh', 'cn', 'cina', 'china', 'tiongkok', 'chinese'],
  ['zh-TW', 'Mandarin Tradisional', 'Traditional Chinese', 'taiwan'],
  ['th', 'Thailand', 'Thai', 'thai'],
  ['vi', 'Vietnam', 'Vietnamese'],
  ['tl', 'Filipina', 'Filipino', 'tagalog'],
  ['hi', 'Hindi', 'Hindi', 'india'],
  ['ar', 'Arab', 'Arabic'],
  ['tr', 'Turki', 'Turkish'],
  ['ru', 'Rusia', 'Russian'],
  ['de', 'Jerman', 'German'],
  ['fr', 'Prancis', 'French', 'perancis'],
  ['es', 'Spanyol', 'Spanish'],
  ['pt', 'Portugis', 'Portuguese', 'portugal', 'brazil', 'brasil'],
  ['it', 'Italia', 'Italian', 'itali'],
  ['nl', 'Belanda', 'Dutch'],
  ['auto', 'Otomatis', 'the detected language', 'deteksi'],
]

const PETA = new Map()
for (const [kode, nama, en, ...alias] of DAFTAR) {
  const b = { kode, nama, en }
  for (const k of [kode, nama, en, ...alias]) PETA.set(k.toLowerCase(), b)
}

const cariBahasa = (s) => PETA.get(String(s || '').trim().toLowerCase().replace(/^bahasa\s+/, '').replace(/\s+/g, ' ')) || null
const namaBahasa = () => DAFTAR.filter((d) => d[0] !== 'auto').map((d) => d[1]).join(', ')

module.exports = { cariBahasa, namaBahasa }
