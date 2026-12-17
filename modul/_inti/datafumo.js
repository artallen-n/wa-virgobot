// modul/_inti/datafumo.js — SATU-SATUNYA sumber data fumo: nama, rarity/tier, stat awal, nama serangan.
// Menambah/mengubah fumo cukup edit DAFTAR_FUMO di file ini; modul gacha & Fumo RPG ikut otomatis.
// Aturan stat: tiap fumo punya kombinasi stat awal yang beda; makin langka tier-nya, makin tinggi band statnya.
// Tier dari paling umum ke paling langka: biasa < rare < legend.
const TIER_URUT = ['biasa', 'rare', 'legend']

// Band stat per tier (hanya acuan saat mengisi; stat tetap ditulis eksplisit per fumo):
//   biasa  : hp 70-96  · atk 11-16 · def 6-10  · spd 8-13
//   rare   : hp 110-140 · atk 17-23 · def 12-15 · spd 14-18
//   legend : hp 150-190 · atk 26-35 · def 16-22 · spd 19-24
const DAFTAR_FUMO = [
  // ----- Biasa (14) -----
  { nama: 'Rumia', tier: 'biasa', hp: 78, atk: 14, def: 8, spd: 12, serangan: 'Serangan Kegelapan' },
  { nama: 'Daiyousei', tier: 'biasa', hp: 86, atk: 12, def: 9, spd: 11, serangan: 'Peluru Sihir' },
  { nama: 'Wriggle', tier: 'biasa', hp: 74, atk: 15, def: 7, spd: 12, serangan: 'Serangan Serangga' },
  { nama: 'Mystia', tier: 'biasa', hp: 80, atk: 13, def: 8, spd: 13, serangan: 'Serangan Suara' },
  { nama: 'Kogasa', tier: 'biasa', hp: 88, atk: 12, def: 10, spd: 9, serangan: 'Serangan Payung' },
  { nama: 'Letty', tier: 'biasa', hp: 96, atk: 11, def: 9, spd: 8, serangan: 'Serangan Es' },
  { nama: 'Sunny', tier: 'biasa', hp: 72, atk: 16, def: 6, spd: 12, serangan: 'Peluru Matahari' },
  { nama: 'Luna', tier: 'biasa', hp: 84, atk: 12, def: 8, spd: 11, serangan: 'Peluru Bulan' },
  { nama: 'Star', tier: 'biasa', hp: 76, atk: 14, def: 7, spd: 13, serangan: 'Peluru Bintang' },
  { nama: 'Medicine', tier: 'biasa', hp: 90, atk: 13, def: 10, spd: 8, serangan: 'Serangan Racun' },
  { nama: 'Kisume', tier: 'biasa', hp: 82, atk: 14, def: 9, spd: 10, serangan: 'Serangan Ember' },
  { nama: 'Yamame', tier: 'biasa', hp: 92, atk: 15, def: 8, spd: 9, serangan: 'Serangan Jaring' },
  { nama: 'Tewi', tier: 'biasa', hp: 70, atk: 13, def: 6, spd: 11, serangan: 'Tendangan Kelinci' },
  { nama: 'Nazrin', tier: 'biasa', hp: 85, atk: 14, def: 8, spd: 11, serangan: 'Serangan Tombak' },

  // ----- Rare (10) -----
  { nama: 'Cirno', tier: 'rare', hp: 124, atk: 18, def: 13, spd: 18, serangan: 'Peluru Es' },
  { nama: 'Meiling', tier: 'rare', hp: 138, atk: 21, def: 15, spd: 14, serangan: 'Tendangan Naga' },
  { nama: 'Patchouli', tier: 'rare', hp: 112, atk: 23, def: 12, spd: 15, serangan: 'Sihir Elemen' },
  { nama: 'Alice', tier: 'rare', hp: 126, atk: 20, def: 14, spd: 16, serangan: 'Lembing Boneka' },
  { nama: 'Chen', tier: 'rare', hp: 118, atk: 19, def: 13, spd: 18, serangan: 'Cakar Kucing' },
  { nama: 'Aya', tier: 'rare', hp: 116, atk: 20, def: 12, spd: 17, serangan: 'Serangan Angin' },
  { nama: 'Youmu', tier: 'rare', hp: 132, atk: 23, def: 14, spd: 17, serangan: 'Tebasan Pedang' },
  { nama: 'Reisen', tier: 'rare', hp: 122, atk: 19, def: 13, spd: 16, serangan: 'Peluru Bulan' },
  { nama: 'Nitori', tier: 'rare', hp: 130, atk: 18, def: 15, spd: 14, serangan: 'Serangan Air' },
  { nama: 'Orin', tier: 'rare', hp: 120, atk: 21, def: 13, spd: 17, serangan: 'Serangan Api' },

  // ----- Legendaris (7) -----
  { nama: 'Reimu', tier: 'legend', hp: 168, atk: 27, def: 22, spd: 19, serangan: 'Ofuda' },
  { nama: 'Marisa', tier: 'legend', hp: 154, atk: 35, def: 16, spd: 21, serangan: 'Magic Missile' },
  { nama: 'Sakuya', tier: 'legend', hp: 156, atk: 26, def: 17, spd: 24, serangan: 'Tebasan Pisau' },
  { nama: 'Remilia', tier: 'legend', hp: 172, atk: 32, def: 18, spd: 22, serangan: 'Peluru Merah' },
  { nama: 'Flandre', tier: 'legend', hp: 160, atk: 34, def: 17, spd: 20, serangan: 'Laevateinn' },
  { nama: 'Yukari', tier: 'legend', hp: 186, atk: 28, def: 21, spd: 19, serangan: 'Celah Batas' },
  { nama: 'Koishi', tier: 'legend', hp: 164, atk: 30, def: 19, spd: 21, serangan: 'Serangan Bawah Tanah' },
]

const FUMO = {}
const POOL = {}
const SERANGAN = {}
for (const t of TIER_URUT) POOL[t] = []
for (const f of DAFTAR_FUMO) {
  if (!TIER_URUT.includes(f.tier)) throw new Error(`datafumo: tier ${f.tier} tidak dikenal untuk ${f.nama}`)
  if (FUMO[f.nama]) throw new Error(`datafumo: fumo ${f.nama} ganda`)
  for (const k of ['hp', 'atk', 'def', 'spd']) {
    if (!Number.isInteger(f[k]) || f[k] < 1) throw new Error(`datafumo: stat ${k} ${f.nama} harus bilangan bulat positif`)
  }
  FUMO[f.nama] = { tier: f.tier, hp: f.hp, atk: f.atk, def: f.def, spd: f.spd }
  POOL[f.tier].push(f.nama)
  SERANGAN[f.nama] = f.serangan || 'Serangan Dasar'
}

// Rata-rata stat per tier (acuan/kompatibilitas; stat fumo tetap yang eksplisit di DAFTAR_FUMO).
const TIER = {}
for (const t of TIER_URUT) {
  const list = POOL[t]
  TIER[t] = {}
  for (const k of ['hp', 'atk', 'def', 'spd']) {
    TIER[t][k] = list.length ? Math.round(list.reduce((s, n) => s + FUMO[n][k], 0) / list.length) : 0
  }
}

// Nama serangan dasar tiap fumo untuk log pertarungan ("X menyerang dengan ...").
function seranganFumo(nama) {
  if (SERANGAN[nama]) return SERANGAN[nama]
  const f = FUMO[nama]
  if (!f) return 'serangan ganas'
  return f.tier === 'legend' ? 'serangan penuh tenaga' : f.tier === 'rare' ? 'serangan sihir' : 'serangan dasar'
}

module.exports = { TIER_URUT, DAFTAR_FUMO, TIER, FUMO, POOL, SERANGAN, seranganFumo }
