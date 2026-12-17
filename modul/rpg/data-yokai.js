// modul/rpg/data-yokai.js — data yokai Fumo RPG per map. Stat musuh diacak dalam rentang [min, maks].
// Menambah yokai = tambah objek di YOKAI dengan `map` = id map di data-map.js.
const YOKAI = [
  // Hutan Bambu yang Hilang (Mudah)
  { nama: 'Fairy Hijau', map: 'hutan', hp: [60, 80], atk: [10, 13], def: [5, 8], spd: [8, 12] },
  { nama: 'Kedama', map: 'hutan', hp: [55, 75], atk: [11, 14], def: [4, 7], spd: [9, 13] },
  { nama: 'Fairy Es Kecil', map: 'hutan', hp: [65, 85], atk: [10, 14], def: [6, 9], spd: [10, 14] },
  { nama: 'Roh Bambu', map: 'hutan', hp: [70, 90], atk: [11, 15], def: [7, 10], spd: [7, 11] },

  // Gunung Youkai (Sedang)
  { nama: 'Tengu Penjaga', map: 'gunung', hp: [120, 160], atk: [20, 26], def: [12, 16], spd: [15, 20] },
  { nama: 'Oni Gunung', map: 'gunung', hp: [150, 190], atk: [23, 29], def: [14, 18], spd: [10, 14] },
  { nama: 'Yamabiko', map: 'gunung', hp: [110, 145], atk: [19, 25], def: [10, 14], spd: [16, 21] },
  { nama: 'Serigala Putih', map: 'gunung', hp: [125, 165], atk: [21, 27], def: [11, 15], spd: [17, 22] },
  { nama: 'Youkai Kabut', map: 'gunung', hp: [115, 150], atk: [20, 25], def: [12, 16], spd: [14, 18] },

  // Istana Bumi Arwah (Sulit)
  { nama: 'Roh Bumi Arwah', map: 'istana', hp: [220, 280], atk: [32, 40], def: [20, 26], spd: [18, 24] },
  { nama: 'Oni Merah', map: 'istana', hp: [260, 330], atk: [36, 44], def: [22, 28], spd: [14, 20] },
  { nama: 'Roh Api Bawah Tanah', map: 'istana', hp: [230, 290], atk: [38, 46], def: [18, 24], spd: [20, 26] },
  { nama: 'Penjaga Jembatan', map: 'istana', hp: [280, 350], atk: [32, 40], def: [26, 32], spd: [12, 18] },
  { nama: 'Youkai Kegelapan', map: 'istana', hp: [240, 300], atk: [35, 43], def: [21, 27], spd: [22, 28] },

  // Scarlet Devil Mansion (Sulit, map terberat)
  { nama: 'Fairy Pelayan', map: 'mansion', hp: [300, 370], atk: [42, 50], def: [26, 32], spd: [20, 26] },
  { nama: 'Kelelawar Scarlet', map: 'mansion', hp: [310, 380], atk: [44, 52], def: [24, 30], spd: [26, 32] },
  { nama: 'Buku Sihir Hidup', map: 'mansion', hp: [330, 400], atk: [46, 54], def: [28, 34], spd: [18, 24] },
  { nama: 'Roh Jam Merah', map: 'mansion', hp: [340, 420], atk: [45, 53], def: [30, 36], spd: [24, 30] },
  { nama: 'Koakuma', map: 'mansion', hp: [360, 430], atk: [48, 56], def: [30, 38], spd: [22, 28] },
]

const yokaiMap = (mapId) => YOKAI.filter((y) => y.map === mapId)

module.exports = { YOKAI, yokaiMap }
