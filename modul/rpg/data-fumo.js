// modul/rpg/data-fumo.js — data fumo untuk Fumo RPG (stat dasar, skill kombinasi, rumus level).
// Nama fumo HARUS sama dengan POOL di modul/gacha/index.js.
// Menambah fumo: tambah nama ke POOL gacha, lalu tambah ke POOL di bawah (boleh beri KHUSUS).
// Menambah skill kombinasi: tambah objek di SKILL_KOMBO; skill hanya aktif kalau SEMUA fumo syaratnya ada di tim.
const TIER = {
  biasa: { hp: 80, atk: 14, def: 8, spd: 10 },
  rare: { hp: 110, atk: 19, def: 12, spd: 13 },
  legend: { hp: 150, atk: 26, def: 16, spd: 17 },
}

const POOL = {
  biasa: ['Rumia', 'Daiyousei', 'Wriggle', 'Mystia', 'Kogasa', 'Letty', 'Sunny', 'Luna', 'Star', 'Medicine', 'Kisume', 'Yamame', 'Tewi', 'Nazrin'],
  rare: ['Cirno', 'Meiling', 'Patchouli', 'Alice', 'Chen', 'Aya', 'Youmu', 'Reisen', 'Nitori', 'Orin'],
  legend: ['Reimu', 'Marisa', 'Sakuya', 'Remilia', 'Flandre', 'Yukari', 'Koishi'],
}

// Penyesuaian stat per fumo (opsional). Nilai di sini menimpa stat bawaan tier.
const KHUSUS = {
  Cirno: { spd: 19, hp: 100 },
  Reimu: { hp: 160, def: 18 },
  Marisa: { atk: 30 },
  Sakuya: { spd: 21 },
  Remilia: { atk: 32, spd: 18 },
  Flandre: { atk: 34, def: 13 },
  Yukari: { hp: 145, spd: 19 },
  Koishi: { spd: 20 },
  Youmu: { atk: 24 },
  Tewi: { spd: 16 },
}

// Stat dasar tiap fumo: { tier, hp, atk, def, spd }.
const FUMO = {}
for (const [tier, list] of Object.entries(POOL)) {
  for (const nama of list) FUMO[nama] = { tier, ...TIER[tier], ...(KHUSUS[nama] || {}) }
}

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

// Nama serangan dasar tiap fumo untuk log pertarungan ("X menyerang dengan ...").
// Kalau tidak ada di sini, dipakai teks cadangan di seranganFumo.
const SERANGAN = {
  Rumia: 'Serangan Kegelapan', Daiyousei: 'Peluru Sihir', Wriggle: 'Serangan Serangga', Mystia: 'Serangan Suara',
  Kogasa: 'Serangan Payung', Letty: 'Serangan Es', Sunny: 'Peluru Matahari', Luna: 'Peluru Bulan',
  Star: 'Peluru Bintang', Medicine: 'Serangan Racun', Kisume: 'Serangan Ember', Yamame: 'Serangan Jaring',
  Tewi: 'Tendangan Kelinci', Nazrin: 'Serangan Tombak', Cirno: 'Peluru Es', Meiling: 'Tendangan Naga',
  Patchouli: 'Sihir Elemen', Alice: 'Lembing Boneka', Chen: 'Cakar Kucing', Aya: 'Serangan Angin',
  Youmu: 'Tebasan Pedang', Reisen: 'Peluru Bulan', Nitori: 'Serangan Air', Orin: 'Serangan Api',
  Reimu: 'Ofuda', Marisa: 'Magic Missile', Sakuya: 'Tebasan Pisau', Remilia: 'Peluru Merah',
  Flandre: 'Laevateinn', Yukari: 'Celah Batas', Koishi: 'Serangan Bawah Tanah',
}
function seranganFumo(nama) {
  if (SERANGAN[nama]) return SERANGAN[nama]
  const f = FUMO[nama]
  if (!f) return 'serangan ganas'
  return f.tier === 'legend' ? 'serangan penuh tenaga' : f.tier === 'rare' ? 'serangan sihir' : 'serangan dasar'
}

// Skill yang aktif untuk sebuah tim (tim = array nama fumo).
function skillAktif(tim) {
  const punya = new Set(Array.isArray(tim) ? tim : [])
  return SKILL_KOMBO.filter((s) => s.fumo.every((n) => punya.has(n)))
}

// XP fumo yang dibutuhkan untuk naik dari level n ke n+1.
const xpButuh = (level) => Math.floor(60 * Math.pow(Math.max(1, level), 1.25))

// Biaya RPG Coin untuk meng-upgrade fumo dari level n ke n+1 (butuh material + RPG Coin).
const biayaUpgrade = (level) => Math.floor(25 + 15 * level + Math.pow(Math.max(1, level), 1.4))
// Biaya material Serpihan Yokai untuk naik level fumo n -> n+1.
const biayaMaterialLevel = (level) => Math.max(1, Math.ceil(Math.max(1, Math.floor(Number(level) || 1)) / 5))

// Pertumbuhan stat fumo tiap level: stat dasar x (1 + 0,08 x (level - 1)).
const TUMBUH_PER_LEVEL = 0.08
// Sistem bintang fumo: maks 5 bintang, tiap bintang di atas 1 menambah stat dasar +10%.
const BINTANG_MAKS = 5
const TUMBUH_BINTANG = 0.1
// Biaya naik dari bintang `bintang` (1-4) ke bintang berikutnya: makin tinggi makin banyak dupe & material.
// null bila sudah bintang maksimal / nilai tidak valid.
const biayaBintang = (bintang) => {
  const b = Math.floor(Number(bintang) || 1)
  if (b < 1 || b >= BINTANG_MAKS) return null
  return { dupe: b, material: b * 2 }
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

// XP level RPG pemain untuk naik dari level n ke n+1.
const xpRpgButuh = (level) => Math.floor(80 * Math.pow(Math.max(1, level), 1.35))

// Hadiah tiap kenaikan level RPG: bonus XP fumo (untuk fumo tim) dan RPG Coin; stamina semua fumo juga direset penuh.
const HADIAH_LEVEL_RPG = { xpFumo: 2, koin: 2 }

// XP PvP: fumo tim pemenang mendapat XP_PVP; fumo level tertinggi pihak kalah kehilangan XP_PVP (xp minimal 0).
const XP_PVP = 10

module.exports = { TIER, POOL, FUMO, SERANGAN, seranganFumo, SKILL_KOMBO, skillAktif, xpButuh, biayaUpgrade, biayaMaterialLevel, TUMBUH_PER_LEVEL, TUMBUH_BINTANG, BINTANG_MAKS, biayaBintang, statDasar, xpRpgButuh, HADIAH_LEVEL_RPG, XP_PVP }
