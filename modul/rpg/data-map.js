// modul/rpg/data-map.js — data map adventure Fumo RPG (4 map, 3 kesulitan).
// Menambah map = tambah objek di MAPS; id dipakai yokai di data-yokai.js.
// Jumlah yokai acak: yokaiMin..yokaiMax sesuai kesulitan (Mudah 1-2, Sedang 2-4, Sulit 3-6, Scarlet Devil Mansion 4-7).
// Drop item: 0 = tidak pernah; hanya map Sulit yang punya peluang drop item langka (hanya item toko, bukan material).
// Hadiah material (Serpihan Yokai) didapat setiap menang; jumlahnya naik sesuai kesulitan map.
// Drop Kristal Youkai (material upgrade item alat): peluang kecil tiap menang, naik sesuai kesulitan map; tidak kena batas material harian.
// hadiah.xpFumo dan hadiah.xpRpg adalah nilai dasar; xpPetualangan() di data-fumo.js mengalikannya dengan level fumo/RPG pelaku.
const MAPS = [
  {
    id: 'hutan',
    nama: 'Hutan Bambu yang Hilang',
    alias: ['hutan', 'bambu', 'hutan bambu'],
    kesulitan: 'Mudah',
    yokaiMin: 1,
    yokaiMax: 2,
    hadiah: { xpFumo: 3, koin: 1, xpRpg: 5, material: 1 },
    dropItem: 0,
    dropKristal: 0.02, // peluang 2% dapat 1 Kristal Youkai
  },
  {
    id: 'gunung',
    nama: 'Gunung Youkai',
    alias: ['gunung', 'youkai', 'gunung youkai'],
    kesulitan: 'Sedang',
    yokaiMin: 2,
    yokaiMax: 4,
    hadiah: { xpFumo: 6, koin: 2, xpRpg: 12, material: 2 },
    dropItem: 0,
    dropKristal: 0.05, // peluang 5%
  },
  {
    id: 'istana',
    nama: 'Istana Bumi Arwah',
    alias: ['istana', 'bumi arwah', 'former hell'],
    kesulitan: 'Sulit',
    yokaiMin: 3,
    yokaiMax: 6,
    hadiah: { xpFumo: 12, koin: 4, xpRpg: 25, material: 3 },
    dropItem: 0.03, // peluang 3% dapat 1 item acak, hanya di map Sulit
    dropKristal: 0.10, // peluang 10% dapat 1 Kristal Youkai
  },
  {
    id: 'mansion',
    nama: 'Scarlet Devil Mansion',
    alias: ['mansion', 'scarlet', 'scarlet devil mansion', 'sdm', 'istana scarlet', 'rumah scarlet'],
    kesulitan: 'Sulit',
    yokaiMin: 4,
    yokaiMax: 7,
    hadiah: { xpFumo: 16, koin: 6, xpRpg: 32, material: 4 },
    dropItem: 0.05, // peluang 5% dapat 1 item acak
    dropKristal: 0.15, // peluang 15% dapat 1 Kristal Youkai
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
