// modul/pancing/data.js — SATU sumber data pancing: lokasi, ikan, item non-ikan (sampah), joran, umpan.
// Tambah ikan baru cukup tambahkan satu baris di IKAN (id unik, lokasi = id di LOCATIONS).
// rarity: 'biasa' | 'langka' | 'legendaris'. hargaKg = harga jual dasar per kg (bergerak di pasar pancing).
// isi = tambahan bar lapar bila ikan dimakan (0 = bukan ikan / tidak bisa dimakan).
const LOCATIONS = [
  { id: 'kolam', nama: 'Kolam', level: 0, ikon: '🏞️', ket: 'air tenang, cocok pemula' },
  { id: 'sungai', nama: 'Sungai', level: 5, ikon: '🌊', ket: 'arus deras, ikan lebih lincah' },
  { id: 'danau', nama: 'Danau', level: 15, ikon: '🏕️', ket: 'ikan besar bersembunyi di tengah' },
  { id: 'laut', nama: 'Laut', level: 30, ikon: '🚤', ket: 'ombak dan ikan buas' },
]

const IKAN = [
  // kolam (level 0)
  { id: 'teri', nama: 'Ikan Teri', lokasi: 'kolam', rarity: 'biasa', minKg: 0.05, maxKg: 0.25, hargaKg: 800, isi: 10, ikon: '🐟' },
  { id: 'lele', nama: 'Lele Kolam', lokasi: 'kolam', rarity: 'biasa', minKg: 0.3, maxKg: 1.5, hargaKg: 600, isi: 25, ikon: '🐟' },
  { id: 'nila', nama: 'Nila', lokasi: 'kolam', rarity: 'biasa', minKg: 0.4, maxKg: 1.8, hargaKg: 650, isi: 28, ikon: '🐠' },
  { id: 'mas', nama: 'Ikan Mas', lokasi: 'kolam', rarity: 'biasa', minKg: 0.5, maxKg: 2.5, hargaKg: 900, isi: 30, ikon: '🐠' },
  { id: 'gurame', nama: 'Gurame', lokasi: 'kolam', rarity: 'langka', minKg: 0.8, maxKg: 3, hargaKg: 2500, isi: 45, ikon: '🐡' },
  { id: 'koi', nama: 'Koi Hias', lokasi: 'kolam', rarity: 'langka', minKg: 0.6, maxKg: 2.5, hargaKg: 4000, isi: 35, ikon: '🎏' },
  { id: 'fumoemas', nama: 'Ikan Fumo Emas', lokasi: 'kolam', rarity: 'legendaris', minKg: 2, maxKg: 6, hargaKg: 15000, isi: 90, ikon: '🧸' },

  // sungai (level 5)
  { id: 'wader', nama: 'Ikan Wader', lokasi: 'sungai', rarity: 'biasa', minKg: 0.1, maxKg: 0.3, hargaKg: 700, isi: 12, ikon: '🐟' },
  { id: 'gabus', nama: 'Ikan Gabus', lokasi: 'sungai', rarity: 'biasa', minKg: 0.5, maxKg: 2.5, hargaKg: 900, isi: 30, ikon: '🐟' },
  { id: 'betok', nama: 'Ikan Betok', lokasi: 'sungai', rarity: 'biasa', minKg: 0.2, maxKg: 0.9, hargaKg: 750, isi: 18, ikon: '🐟' },
  { id: 'patin', nama: 'Ikan Patin', lokasi: 'sungai', rarity: 'biasa', minKg: 1, maxKg: 5, hargaKg: 800, isi: 35, ikon: '🐠' },
  { id: 'bawal', nama: 'Bawal Air Tawar', lokasi: 'sungai', rarity: 'langka', minKg: 1, maxKg: 4, hargaKg: 3000, isi: 50, ikon: '🐡' },
  { id: 'arwana', nama: 'Arwana Sungai', lokasi: 'sungai', rarity: 'langka', minKg: 1.5, maxKg: 6, hargaKg: 6000, isi: 40, ikon: '🐉' },
  { id: 'suwako', nama: 'Ikan Suwako Rawa', lokasi: 'sungai', rarity: 'legendaris', minKg: 2.5, maxKg: 8, hargaKg: 16000, isi: 95, ikon: '🐸' },

  // danau (level 15)
  { id: 'mujair', nama: 'Mujair', lokasi: 'danau', rarity: 'biasa', minKg: 0.3, maxKg: 1.2, hargaKg: 700, isi: 24, ikon: '🐟' },
  { id: 'tawes', nama: 'Ikan Tawes', lokasi: 'danau', rarity: 'biasa', minKg: 0.3, maxKg: 1.5, hargaKg: 750, isi: 24, ikon: '🐟' },
  { id: 'bader', nama: 'Ikan Bader', lokasi: 'danau', rarity: 'biasa', minKg: 0.2, maxKg: 1, hargaKg: 800, isi: 20, ikon: '🐟' },
  { id: 'baung', nama: 'Ikan Baung', lokasi: 'danau', rarity: 'biasa', minKg: 0.5, maxKg: 2.5, hargaKg: 950, isi: 30, ikon: '🐠' },
  { id: 'buntal', nama: 'Ikan Buntal Danau', lokasi: 'danau', rarity: 'biasa', minKg: 0.3, maxKg: 1.5, hargaKg: 850, isi: 22, ikon: '🐡' },
  { id: 'belida', nama: 'Belida Danau', lokasi: 'danau', rarity: 'langka', minKg: 1, maxKg: 4, hargaKg: 3500, isi: 48, ikon: '🐠' },
  { id: 'toman', nama: 'Toman Danau', lokasi: 'danau', rarity: 'langka', minKg: 2, maxKg: 8, hargaKg: 5000, isi: 55, ikon: '🐊' },
  { id: 'cirno', nama: 'Ikan Cirno Beku', lokasi: 'danau', rarity: 'legendaris', minKg: 3, maxKg: 9, hargaKg: 18000, isi: 100, ikon: '❄️' },

  // laut (level 30)
  { id: 'kembung', nama: 'Ikan Kembung', lokasi: 'laut', rarity: 'biasa', minKg: 0.2, maxKg: 1, hargaKg: 900, isi: 22, ikon: '🐟' },
  { id: 'selar', nama: 'Ikan Selar', lokasi: 'laut', rarity: 'biasa', minKg: 0.2, maxKg: 0.8, hargaKg: 900, isi: 20, ikon: '🐟' },
  { id: 'cakalang', nama: 'Cakalang', lokasi: 'laut', rarity: 'biasa', minKg: 1, maxKg: 5, hargaKg: 1200, isi: 38, ikon: '🐠' },
  { id: 'tenggiri', nama: 'Tenggiri', lokasi: 'laut', rarity: 'biasa', minKg: 1.5, maxKg: 7, hargaKg: 1500, isi: 42, ikon: '🐠' },
  { id: 'layur', nama: 'Ikan Layur', lokasi: 'laut', rarity: 'biasa', minKg: 0.5, maxKg: 2, hargaKg: 1100, isi: 28, ikon: '🐟' },
  { id: 'kerapu', nama: 'Kerapu', lokasi: 'laut', rarity: 'langka', minKg: 1, maxKg: 6, hargaKg: 4500, isi: 55, ikon: '🐡' },
  { id: 'kakap', nama: 'Kakap Merah', lokasi: 'laut', rarity: 'langka', minKg: 1.5, maxKg: 8, hargaKg: 5000, isi: 55, ikon: '🐡' },
  { id: 'remilia', nama: 'Ikan Remilia Scarlet', lokasi: 'laut', rarity: 'legendaris', minKg: 4, maxKg: 12, hargaKg: 22000, isi: 100, ikon: '🦇' },
]

// Item non-ikan: muncul di semua lokasi, tidak bisa dimakan, tetap bisa dijual (murah).
const SAMPAH = [
  { id: 'sampah', nama: 'Sampah Plastik', minKg: 0.1, maxKg: 0.5, hargaKg: 200, ikon: '🗑️' },
  { id: 'sepatu', nama: 'Sepatu Butut', minKg: 0.3, maxKg: 0.9, hargaKg: 300, ikon: '👟' },
  { id: 'kaleng', nama: 'Kaleng Bekas', minKg: 0.1, maxKg: 0.4, hargaKg: 400, ikon: '🥫' },
  { id: 'dahan', nama: 'Ranting Basah', minKg: 0.2, maxKg: 1.2, hargaKg: 150, ikon: '🪵' },
  { id: 'batu', nama: 'Batu Licin', minKg: 0.5, maxKg: 3, hargaKg: 100, ikon: '🪨' },
]

// Joran bertingkat (upgrade WAJIB berurutan: bambu -> fiber -> karbon, tidak boleh melompat). Harga dibuat mahal
// supaya terasa seperti peralatan sungguhan (fiber Rp750.000, karbon Rp3.500.000). Joran bertingkat: makin tinggi = peluang ikan langka/legendaris lebih besar, jendela tarik lebih longgar,
// dan peluang senar putus lebih kecil (putus = pengali persen senar putus).
const JORAN = [
  { id: 'bambu', nama: 'Joran Bambu', harga: 0, langka: 1, legendaris: 1, jendela: 0, putus: 1, ket: 'joran sederhana, jendela tarik normal' },
  { id: 'fiber', nama: 'Joran Fiber', harga: 750000, langka: 1.5, legendaris: 1.5, jendela: 1, putus: 0.6, ket: 'lebih lentur, jendela tarik +1 detik' },
  { id: 'karbon', nama: 'Joran Karbon', harga: 3500000, langka: 2.5, legendaris: 3, jendela: 2, putus: 0.3, ket: 'ringan & kuat, jendela tarik +2 detik' },
]

// Umpan sekali pakai. `gigit` = tambahan peluang gigit (persen), langka/legendaris = pengali peluang rarity.
// hargaKey = kunci pengaturan.ini; hargaDef = harga bila kunci tidak terbaca.
const UMPAN = [
  { id: 'tanpa', nama: 'Tanpa Umpan', hargaKey: null, hargaDef: 0, gigit: -15, langka: 1, legendaris: 1, ket: 'gratis, peluang gigit lebih kecil' },
  { id: 'cacing', nama: 'Cacing', hargaKey: 'pancing_harga_cacing', hargaDef: 2000, gigit: 0, langka: 1.2, legendaris: 1, ket: 'umpan dasar' },
  { id: 'udang', nama: 'Udang', hargaKey: 'pancing_harga_udang', hargaDef: 5000, gigit: 10, langka: 1.5, legendaris: 1.2, ket: 'disukai ikan langka' },
  { id: 'premium', nama: 'Umpan Premium', hargaKey: 'pancing_harga_premium', hargaDef: 12000, gigit: 15, langka: 2.2, legendaris: 2, ket: 'wangi memikat, ikan besar tertarik' },
]

const RARITY = {
  biasa: { nama: 'Biasa', ikon: '⚪' },
  langka: { nama: 'Langka', ikon: '🔵' },
  legendaris: { nama: 'Legendaris', ikon: '🟡' },
}

module.exports = { LOCATIONS, IKAN, SAMPAH, JORAN, UMPAN, RARITY }
