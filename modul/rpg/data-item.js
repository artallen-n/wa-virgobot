// modul/rpg/data-item.js — data item Fumo RPG. Menambah item = tambah objek di ITEMS.
// Harga dalam RPG Coin (cukup mahal). Efek berlaku per level item (level 1..maks dari pengaturan.ini).
// Item alat: tiap salinan punya level sendiri (bukan level per jenis). Upgrade satu salinan butuh
// material Kristal Youkai (drop langka petualangan) + RPG Coin, naik tajam tiap level.
const SLOTS = [
  { id: 'senjata', nama: 'Senjata', emoji: '🗡️' },
  { id: 'pelindung', nama: 'Pelindung', emoji: '🛡️' },
  { id: 'aksesori', nama: 'Aksesori', emoji: '📿' },
  { id: 'jimat', nama: 'Jimat', emoji: '🔮' },
]

const ITEMS = [
  // Senjata (menambah ATK / SPD)
  { id: 'ofuda', nama: 'Ofuda Kayu', slot: 'senjata', harga: 30, efek: { atk: 4 }, deskripsi: 'Ofuda kayu bertuliskan doa kecil.' },
  { id: 'gohei', nama: 'Gohei Suci', slot: 'senjata', harga: 45, efek: { atk: 6, spd: 1 }, deskripsi: 'Gohei upacara yang masih keramat.' },
  { id: 'hakurouken', nama: 'Pedang Hakurouken', slot: 'senjata', harga: 70, efek: { atk: 9, spd: 2 }, deskripsi: 'Pedang yang menebas kebingungan.' },

  // Pelindung (menambah HP / DEF)
  { id: 'pita_sakura', nama: 'Pita Sakura', slot: 'pelindung', harga: 30, efek: { hp: 20 }, deskripsi: 'Pita merah muda penarik keberuntungan.' },
  { id: 'hakama_merah', nama: 'Hakama Merah', slot: 'pelindung', harga: 45, efek: { def: 4, hp: 10 }, deskripsi: 'Hakama pelindung dari serangan fisik.' },
  { id: 'jubah_langit', nama: 'Jubah Perawan Langit', slot: 'pelindung', harga: 70, efek: { hp: 35, def: 4 }, deskripsi: 'Jubah tipis yang menahan angin dan pedang.' },

  // Aksesori (menambah SPD / DEF / ATK)
  { id: 'yinyang', nama: 'Bola Yin-Yang', slot: 'aksesori', harga: 35, efek: { spd: 3, def: 1 }, deskripsi: 'Bola yin-yang yang menjaga keseimbangan.' },
  { id: 'jam_sakuya', nama: 'Jam Saku Sakuya', slot: 'aksesori', harga: 55, efek: { spd: 6 }, deskripsi: 'Jam saku yang membuat gerakan lebih cepat.' },
  { id: 'kipas_tengu', nama: 'Kipas Tengu', slot: 'aksesori', harga: 50, efek: { spd: 4, atk: 2 }, deskripsi: 'Kipas angin gunung yang ringan.' },

  // Jimat (menambah HP / DEF / ATK)
  { id: 'bulu_phoenix', nama: 'Bulu Phoenix', slot: 'jimat', harga: 45, efek: { hp: 25, atk: 2 }, deskripsi: 'Bulu hangat berisi sisa api phoenix.' },
  { id: 'permen_tewi', nama: 'Permen Tewi', slot: 'jimat', harga: 40, efek: { spd: 3, hp: 10 }, deskripsi: 'Permen putih pemberian kelinci keberuntungan.' },
  { id: 'cangkir_sanae', nama: 'Cangkir Teh Sanae', slot: 'jimat', harga: 60, efek: { def: 5, hp: 20 }, deskripsi: 'Cangkir teh hangat yang menenangkan.' },

  // Item material (tidak dijual, tidak bisa dipasang; didapat dari petualangan).
  { id: 'serpihan_yokai', nama: 'Serpihan Yokai', jenis: 'material', slot: null, harga: 0, deskripsi: 'Serpihan energi yokai dari petualangan. Material untuk naik level & bintang fumo.' },
  { id: 'kristal_youkai', nama: 'Kristal Youkai', jenis: 'material', slot: null, harga: 0, deskripsi: 'Kristal energi yokai langka dari petualangan (drop langka). Material untuk upgrade level satu salinan item alat.' },

  // Item pakai (non battle, habis dipakai): memulihkan HP dan/atau stamina fumo yang ditargetkan.
  { id: 'nazrin_pisang', nama: "Nazrin's Cheese Banana", jenis: 'pakai', slot: null, harga: 12, pulihHp: 10, deskripsi: 'Pisang keju kecil titipan Nazrin. Memulihkan 10% HP per fumo.' },
  { id: 'nazrin_pie', nama: "Nazrin's Golden Cheddar Pie", jenis: 'pakai', slot: null, harga: 30, pulihHp: 30, deskripsi: 'Pai cheddar keemasan. Memulihkan 30% HP per fumo.' },
  { id: 'nazrin_feast', nama: "Nazrin's Triple-Cheese Feast", jenis: 'pakai', slot: null, harga: 45, pulihHp: 40, deskripsi: 'Pesta tiga keju. Memulihkan 40% HP per fumo.' },
  { id: 'nazrin_ambrosia', nama: "Nazrin's Royal Ambrosia Cheesecake", jenis: 'pakai', slot: null, harga: 65, pulihHp: 50, deskripsi: 'Cheesecake ambrosia kerajaan. Memulihkan 50% HP per fumo.' },
  { id: 'nazrin_energi', nama: "Nazrin's Energy Cheese", jenis: 'pakai', slot: null, harga: 35, pulihStamina: 25, deskripsi: 'Keju berenergi buatan Nazrin. Memulihkan 25 stamina per fumo.' },

  // Item tim (battle tim, dipasang di tim; maks 2 dan jenisTim tidak boleh sama). Sekali pakai: habis setelah 1 battle.
  { id: 'hourai_elixir', nama: 'Hourai Elixir', jenis: 'tim', jenisTim: 'kebangkitan', slot: null, harga: 140, revivePersen: 20, deskripsi: 'Elixir keabadian dari Eientei. Sekali pakai (habis setelah 1 battle): saat seluruh tim tumbang, semua fumo bangkit dengan 20% HP.' },
  { id: 'boundary_veil', nama: "Yukari's Boundary Veil", jenis: 'tim', jenisTim: 'perisai', slot: null, harga: 90, perisaiPersen: 20, deskripsi: 'Selubung batas Yukari. Sekali pakai (habis setelah 1 battle): seluruh fumo tim mendapat perisai 20% HP maks di awal battle.' },
]

const ITEM_BY_ID = {}
for (const it of ITEMS) ITEM_BY_ID[it.id] = it
const SLOT_BY_ID = {}
for (const sl of SLOTS) SLOT_BY_ID[sl.id] = sl
const JENIS_LABEL = { alat: 'Alat', pakai: 'Pakai', tim: 'Tim', material: 'Material' }
const MATERIAL_ID = 'serpihan_yokai'
const KRISTAL_ID = 'kristal_youkai'
const jenisItem = (it) => (it && it.jenis) || 'alat'

const LABEL = { hp: 'HP', atk: 'ATK', def: 'DEF', spd: 'SPD' }

// Efek total item pada level tertentu: efek dasar x level.
function efekTotal(item, level) {
  const lv = Math.max(1, Math.floor(Number(level) || 1))
  const out = {}
  for (const [k, v] of Object.entries(item.efek || {})) out[k] = v * lv
  return out
}

function teksEfek(efek) {
  const parts = []
  for (const k of ['hp', 'atk', 'def', 'spd']) if (efek && efek[k]) parts.push(`${LABEL[k] || k} +${efek[k]}`)
  return parts.join(' · ') || '-'
}

// Ringkasan efek item pakai (non battle) untuk toko/tas/bantuan.
function teksPakai(item) {
  const parts = []
  if (item && item.pulihHp > 0) parts.push(`${item.pulihHp}% HP`)
  if (item && item.pulihStamina > 0) parts.push(`${item.pulihStamina} stamina`)
  return parts.length ? `Pulihkan ${parts.join(' & ')} per fumo` : '-'
}

// Biaya RPG Coin untuk upgrade satu salinan item dari level n ke n+1.
// Jauh lebih mahal dari aturan lama (harga item x 5 x level^1,4; total Lv1->10 Ofuda Kayu 13.857 🪙).
const biayaUpgradeItem = (item, level) => {
  const lv = Math.max(1, Math.floor(Number(level) || 1))
  return Math.ceil(item.harga * 5 * Math.pow(lv, 1.4))
}
// Kebutuhan material Kristal Youkai untuk upgrade satu salinan item dari level n ke n+1.
// Lv1->2..Lv9->10 = 1,1,1,2,2,2,3,3,3 (total 18 kristal per salinan Lv10).
const biayaMaterialUpgradeItem = (level) => Math.max(1, Math.ceil(Math.max(1, Math.floor(Number(level) || 1)) / 3))

module.exports = { SLOTS, ITEMS, ITEM_BY_ID, SLOT_BY_ID, JENIS_LABEL, MATERIAL_ID, KRISTAL_ID, jenisItem, efekTotal, teksEfek, teksPakai, biayaUpgradeItem, biayaMaterialUpgradeItem }
