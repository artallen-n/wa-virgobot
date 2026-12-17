// modul/rpg/data-map.js — data map adventure Fumo RPG (3 kesulitan).
// Menambah map = tambah objek di MAPS; id dipakai yokai di data-yokai.js.
// Jumlah yokai acak: yokaiMin..yokaiMax sesuai kesulitan (Mudah 1-2, Sedang 2-4, Sulit 3-6).
// Drop item: 0 = tidak pernah; hanya map Sulit yang punya peluang drop item (langka).
const MAPS = [
  {
    id: 'hutan',
    nama: 'Hutan Bambu yang Hilang',
    alias: ['hutan', 'bambu', 'hutan bambu'],
    kesulitan: 'Mudah',
    yokaiMin: 1,
    yokaiMax: 2,
    hadiah: { xpFumo: 3, koin: 1, xpRpg: 5 },
    dropItem: 0,
  },
  {
    id: 'gunung',
    nama: 'Gunung Youkai',
    alias: ['gunung', 'youkai', 'gunung youkai'],
    kesulitan: 'Sedang',
    yokaiMin: 2,
    yokaiMax: 4,
    hadiah: { xpFumo: 6, koin: 2, xpRpg: 12 },
    dropItem: 0,
  },
  {
    id: 'istana',
    nama: 'Istana Bumi Arwah',
    alias: ['istana', 'bumi arwah', 'former hell'],
    kesulitan: 'Sulit',
    yokaiMin: 3,
    yokaiMax: 6,
    hadiah: { xpFumo: 12, koin: 4, xpRpg: 25 },
    dropItem: 0.07, // peluang 7% dapat 1 item acak, hanya di map Sulit
  },
]

function cariMap(q) {
  const s = String(q || '').trim().toLowerCase()
  if (!s) return null
  const exact = MAPS.find((m) => m.id === s || m.nama.toLowerCase() === s || m.alias.includes(s))
  if (exact) return exact
  const pre = MAPS.filter((m) => m.id.startsWith(s) || m.nama.toLowerCase().startsWith(s) || m.alias.some((a) => a.startsWith(s)))
  return pre.length === 1 ? pre[0] : null
}

module.exports = { MAPS, cariMap }
