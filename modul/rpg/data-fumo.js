// modul/rpg/data-fumo.js — aturan & rumus Fumo RPG (stat, skill kombinasi, biaya upgrade).
// Data fumo (nama, tier/rarity, stat awal, serangan) ada di SATU tempat: modul/_inti/datafumo.js.
// Menambah fumo cukup edit DAFTAR_FUMO di _inti/datafumo.js; modul gacha & RPG ikut otomatis.
// Menambah skill kombinasi: tambah objek di SKILL_KOMBO; skill hanya aktif kalau SEMUA fumo syaratnya ada di tim.
const { TIER, POOL, FUMO, SERANGAN, seranganFumo } = require('../_inti/datafumo')

// Skill kombinasi (otomatis muncul saat bertarung kalau semua fumo syarat ada di tim).
// tipe: 'serangan' (damage; target 'satu'/'semua', nilai = pengali ATK), 'pelindung' (target 'tim', nilai = fraksi HP maks tim),
//       'penyembuhan' (target 'tim', nilai = fraksi HP maks tim).
const SKILL_KOMBO = [
  { id: 'scarlet_time', nama: 'Scarlet Devil Time', fumo: ['Remilia', 'Sakuya'], tipe: 'serangan', target: 'semua', nilai: 1.5, deskripsi: 'Waktu berhenti, seluruh musuh diserang bertubi-tubi.' },
  { id: 'fantasy_duo', nama: 'Fantasy Seal Duo', fumo: ['Reimu', 'Marisa'], tipe: 'serangan', target: 'semua', nilai: 1.35, deskripsi: 'Ofuda dan bintang menghujani semua musuh.' },
  { id: 'ice_duo', nama: 'Ice Fairy Duo', fumo: ['Cirno', 'Daiyousei'], tipe: 'pelindung', target: 'tim', nilai: 0.2, deskripsi: 'Dinding es melindungi seluruh tim.' },
  { id: 'border', nama: 'Hakurei Border', fumo: ['Reimu', 'Yukari'], tipe: 'pelindung', target: 'tim', nilai: 0.25, deskripsi: 'Batas Hakurei menahan serangan musuh.' },
  { id: 'spark_doll', nama: 'Master Spark Doll', fumo: ['Marisa', 'Alice'], tipe: 'serangan', target: 'satu', nilai: 2.2, deskripsi: 'Master Spark diperkuat boneka Alice ke satu musuh.' },
  { id: 'scarlet_sisters', nama: 'Scarlet Sisters', fumo: ['Remilia', 'Flandre'], tipe: 'serangan', target: 'semua', nilai: 1.7, deskripsi: 'Kekuatan dua vampir Scarlet menghantam semua musuh.' },
  { id: 'moon_blade', nama: 'Moon Rabbit Blade', fumo: ['Youmu', 'Reisen'], tipe: 'serangan', target: 'satu', nilai: 2.0, deskripsi: 'Tebasan pedang dan peluru bulan ke satu musuh.' },
  { id: 'heart_hell', nama: 'Heart of Former Hell', fumo: ['Koishi', 'Orin'], tipe: 'penyembuhan', target: 'tim', nilai: 0.2, deskripsi: 'Api bawah tanah memulihkan tenaga seluruh tim.' },
  { id: 'seven_colors', nama: 'Seven Colored Puppeteer', fumo: ['Alice', 'Patchouli'], tipe: 'serangan', target: 'semua', nilai: 1.4, deskripsi: 'Boneka dan sihir tujuh warna menyerang semua musuh.' },
]

// Skill yang aktif untuk sebuah tim (tim = array nama fumo).
function skillAktif(tim) {
  const punya = new Set(Array.isArray(tim) ? tim : [])
  return SKILL_KOMBO.filter((s) => s.fumo.every((n) => punya.has(n)))
}

// Pengali biaya & XP per rarity (Biasa = acuan 1): makin langka makin mahal & makin lama naik.
//   xp             : XP fumo untuk naik level
//   levelMaterial  : material Serpihan Yokai untuk naik level
//   levelKoin      : RPG Coin untuk naik level
//   bintangDupe    : dupe fumo untuk naik bintang
//   bintangMaterial: material untuk naik bintang
//   bintangKoin    : RPG Coin untuk naik bintang
const TIER_MULT = {
  biasa: { xp: 1, levelMaterial: 1, levelKoin: 1, bintangDupe: 1, bintangMaterial: 1, bintangKoin: 1 },
  rare: { xp: 1.5, levelMaterial: 1.5, levelKoin: 2, bintangDupe: 1.5, bintangMaterial: 2, bintangKoin: 3 },
  legend: { xp: 2.5, levelMaterial: 2.5, levelKoin: 4, bintangDupe: 2, bintangMaterial: 4, bintangKoin: 8 },
}
// Terima nama fumo ('Reimu'), nama tier ('legend'), atau kosong (bawaan biasa untuk kompatibilitas).
const tierDari = (namaAtauTier) => {
  const k = String(namaAtauTier || '').toLowerCase()
  if (TIER_MULT[k]) return k
  const f = FUMO[namaAtauTier]
  return f && TIER_MULT[f.tier] ? f.tier : 'biasa'
}
const multTier = (namaAtauTier) => TIER_MULT[tierDari(namaAtauTier)]

// XP fumo yang dibutuhkan untuk naik dari level n ke n+1 (Rare lebih banyak, Legendaris paling banyak).
const xpButuh = (level, namaAtauTier) => Math.floor(60 * Math.pow(Math.max(1, level), 1.25) * multTier(namaAtauTier).xp)

// Biaya RPG Coin untuk meng-upgrade fumo dari level n ke n+1 (butuh material + RPG Coin; sesuai rarity).
const biayaUpgrade = (level, namaAtauTier) => {
  const lv = Math.max(1, level)
  return Math.floor((60 + 40 * lv + 2 * Math.pow(lv, 1.55)) * multTier(namaAtauTier).levelKoin)
}
// Biaya material Serpihan Yokai untuk naik level fumo n -> n+1 (naik seiring level & rarity).
const biayaMaterialLevel = (level, namaAtauTier) => {
  const dasar = Math.max(2, Math.ceil(Math.max(1, Math.floor(Number(level) || 1)) / 2))
  return Math.ceil(dasar * multTier(namaAtauTier).levelMaterial)
}

// Pertumbuhan stat fumo tiap level: stat dasar x (1 + 0,08 x (level - 1)).
const TUMBUH_PER_LEVEL = 0.08
// Sistem bintang fumo: maks 5 bintang, tiap bintang di atas 1 menambah stat dasar +10%.
const BINTANG_MAKS = 5
const TUMBUH_BINTANG = 0.1
// Biaya naik dari bintang `bintang` (1-4) ke bintang berikutnya: makin tinggi makin banyak dupe, material & RPG Coin.
// Tabel BIAYA_BINTANG = acuan rarity Biasa; Rare & Legendaris dikali TIER_MULT (lihat BIAYA_BINTANG_TIER).
// null bila sudah bintang maksimal / nilai tidak valid. Total Biasa ⭐1→⭐5 = 76 dupe + 320 material + 16.000 RPG Coin.
const BIAYA_BINTANG = {
  1: { dupe: 3, material: 10, koin: 500 },
  2: { dupe: 8, material: 30, koin: 1500 },
  3: { dupe: 20, material: 80, koin: 4000 },
  4: { dupe: 45, material: 200, koin: 10000 },
}
// Tabel biaya bintang final per rarity (dihitung dari BIAYA_BINTANG x TIER_MULT).
const BIAYA_BINTANG_TIER = {}
for (const [tier, mult] of Object.entries(TIER_MULT)) {
  BIAYA_BINTANG_TIER[tier] = {}
  for (const [b, c] of Object.entries(BIAYA_BINTANG)) {
    BIAYA_BINTANG_TIER[tier][b] = {
      dupe: Math.ceil(c.dupe * mult.bintangDupe),
      material: Math.ceil(c.material * mult.bintangMaterial),
      koin: Math.ceil(c.koin * mult.bintangKoin),
    }
  }
}
const biayaBintang = (bintang, namaAtauTier = 'biasa') => {
  const b = Math.floor(Number(bintang) || 1)
  if (b < 1 || b >= BINTANG_MAKS) return null
  const c = BIAYA_BINTANG_TIER[tierDari(namaAtauTier)]?.[b]
  return c ? { ...c } : null
}
function statDasar(nama, level, bintang = 1) {
  const f = FUMO[nama]
  if (!f) return null
  const lv = Math.max(1, Math.floor(Number(level) || 1))
  const b = Math.max(1, Math.min(BINTANG_MAKS, Math.floor(Number(bintang) || 1)))
  const kali = (1 + TUMBUH_PER_LEVEL * (lv - 1)) * (1 + TUMBUH_BINTANG * (b - 1))
  const hitung = (n) => Math.floor(n * kali)
  return { hp: hitung(f.hp), atk: hitung(f.atk), def: hitung(f.def), spd: hitung(f.spd) }
}

// Batas stamina fumo naik bersama level & bintang: +2% per level, +5% per bintang di atas ⭐1.
// Nilai dasar = rpg_stamina_maks (pengaturan.ini) untuk fumo Lv 1 ⭐1.
// Batas HP tempur sudah naik lewat statDasar (hp +8% per level, +10% per bintang).
const TUMBUH_STAMINA_LEVEL = 0.02
const TUMBUH_STAMINA_BINTANG = 0.05
function staminaMaksFumo(base, level = 1, bintang = 1) {
  const lv = Math.max(1, Math.floor(Number(level) || 1))
  const b = Math.max(1, Math.min(BINTANG_MAKS, Math.floor(Number(bintang) || 1)))
  const kali = (1 + TUMBUH_STAMINA_LEVEL * (lv - 1)) * (1 + TUMBUH_STAMINA_BINTANG * (b - 1))
  return Math.max(1, Math.floor(Math.max(1, Number(base) || 1) * kali))
}

// XP level RPG pemain untuk naik dari level n ke n+1.
const xpRpgButuh = (level) => Math.floor(80 * Math.pow(Math.max(1, level), 1.35))

// Hadiah XP petualangan = XP per musuh map x level pelaku x jumlah musuh yang dikalahkan.
// Kebutuhan XP naik lebih cepat (fumo level^1,25; RPG level^1,35), jadi makin tinggi level makin banyak run yang dibutuhkan.
const xpPetualangan = (dasar, level, jumlahMusuh = 1) => Math.floor(Math.max(0, Number(dasar) || 0) * Math.max(1, Math.floor(Number(level) || 1)) * Math.max(0, Math.floor(Number(jumlahMusuh) || 0)))

// Hadiah tiap kenaikan level RPG: bonus XP fumo (untuk fumo tim) dan RPG Coin; stamina & HP semua fumo juga direset penuh.
// Nilai dasar tetap 2/2 (kompatibilitas), tetapi hadiah nyata naik sesuai level yang dicapai agar tetap berarti di level tinggi.
const HADIAH_LEVEL_RPG = { xpFumo: 2, koin: 2 }
const hadiahLevelRpg = (level) => {
  const lv = Math.max(1, Math.floor(Number(level) || 1))
  return {
    xpFumo: Math.floor(HADIAH_LEVEL_RPG.xpFumo * Math.pow(lv, 1.2)),
    koin: Math.floor(HADIAH_LEVEL_RPG.koin * Math.pow(lv, 1.4)),
  }
}
// Total hadiah untuk rentang level yang dicapai (dari..sampai, inklusif). dari > sampai = nol.
const totalHadiahLevelRpg = (dari, sampai) => {
  const a = Math.max(1, Math.floor(Number(dari) || 1))
  const b = Math.floor(Number(sampai) || 0)
  const total = { xpFumo: 0, koin: 0 }
  if (!Number.isFinite(b) || b < a) return total
  for (let lv = a; lv <= b; lv++) {
    const h = hadiahLevelRpg(lv)
    total.xpFumo += h.xpFumo
    total.koin += h.koin
  }
  return total
}

// XP PvP: fumo tim pemenang mendapat XP_PVP; fumo level tertinggi pihak kalah kehilangan XP_PVP (xp minimal 0).
const XP_PVP = 10

module.exports = { TIER, POOL, FUMO, SERANGAN, seranganFumo, SKILL_KOMBO, skillAktif, TIER_MULT, tierDari, xpButuh, biayaUpgrade, biayaMaterialLevel, TUMBUH_PER_LEVEL, TUMBUH_BINTANG, TUMBUH_STAMINA_LEVEL, TUMBUH_STAMINA_BINTANG, BINTANG_MAKS, BIAYA_BINTANG, BIAYA_BINTANG_TIER, biayaBintang, statDasar, staminaMaksFumo, xpRpgButuh, xpPetualangan, HADIAH_LEVEL_RPG, hadiahLevelRpg, totalHadiahLevelRpg, XP_PVP }
