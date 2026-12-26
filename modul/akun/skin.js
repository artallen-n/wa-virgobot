// modul/akun/skin.js — daftar skin .profile (helper murni, bukan modul perintah).
// Dipakai modul akun (gambar kartu) dan modul tokoskin (toko & .setskin).
// Skin baru: tambah di sini + gambarnya di kartu.js + kunci harganya di baca-pengaturan.js & pengaturan.contoh.ini.
const crypto = require('crypto')

const SKIN_PROFIL = [
  { id: 'dark', nama: 'Dark Mode', ikon: '🌙', kunciHarga: 'skin_harga_dark', hargaBawaan: 0, alias: ['darkmode', 'gelap'], ket: 'Versi gelap dari tampilan default', v2: true },
  { id: 'ktp', nama: 'KTP', ikon: '🪪', kunciHarga: 'skin_harga_ktp', hargaBawaan: 200000000, alias: ['ktpmode', 'kartuidentitas'], ket: 'Profilmu jadi Kartu Tanda Pemain' },
  { id: 'kasino', nama: 'Kasino', ikon: '🎲', kunciHarga: 'skin_harga_kasino', hargaBawaan: 250000000, alias: ['casino'], ket: 'Meja hijau, chip & lampu kasino', medali: { id: 'gambler', nama: 'Gambler' } },
  { id: 'undead', nama: 'Undead', ikon: '🧟', kunciHarga: 'skin_harga_undead', hargaBawaan: 200000000, alias: ['zombie'], ket: 'Kuburan, kelelawar & bekas jahitan', medali: { id: 'the_zombie', nama: 'The Zombie' }, v2: true, inggrisV2: true },
  { id: 'natal', nama: 'Natal', ikon: '🎄', kunciHarga: 'skin_harga_natal', hargaBawaan: 0, alias: ['christmas', 'xmas'], ket: 'Limited: salju, pohon Natal & topi Santa', bulan: 12, namaBulan: 'Desember', v2: true },
  { id: 'passport', nama: 'Passport', ikon: '🛂', kunciHarga: 'skin_harga_passport', hargaBawaan: 250000000, alias: ['paspor', 'pasport'], ket: 'Profilmu jadi paspor lengkap dengan cap perjalanan', medali: { id: 'traveler', nama: 'Traveler' } },
  { id: 'rasi', nama: 'Rasi', ikon: '✨', kunciHarga: 'skin_harga_rasi', hargaBawaan: 100000, alias: ['simpel', 'simple', 'minimalis'], ket: 'Super simpel, bergaya kartu .ping & .info' },
  { id: 'trader', nama: 'Trader', ikon: '📈', kunciHarga: 'skin_harga_trader', hargaBawaan: 250000000, alias: ['trading', 'forex'], ket: 'Terminal trading dengan grafik lilin', medali: { id: 'fx_warrior', nama: 'FX Warrior' } },
  { id: 'torii', nama: 'Torii', ikon: '⛩️', kunciHarga: 'skin_harga_torii', hargaBawaan: 50000, alias: ['rpg', 'kuil', 'fumorpg'], ket: 'Tema Fumo RPG: gerbang torii, sakura & ombak' },
  { id: 'terminal', nama: 'Terminal', ikon: '💻', kunciHarga: 'skin_harga_terminal', hargaBawaan: 300000000, alias: ['cli', 'hacker', 'shell'], inggris: true, ket: 'Layar command line dengan foto ASCII art' },
  { id: 'retro', nama: 'Retro OS', ikon: '🖥️', kunciHarga: 'skin_harga_retro', hargaBawaan: 200000000, alias: ['retroos', 'os', 'oslama', 'jadul', 'win98'], inggris: true, ket: 'Jendela OS akhir 90-an, abu-abu bevel 3D' },
  { id: 'spreadsheet', nama: 'Spreadsheet', ikon: '📊', kunciHarga: 'skin_harga_spreadsheet', hargaBawaan: 100000, alias: ['sheet', 'sheets', 'excel', 'tabel', 'data'], ket: 'Profilmu jadi lembar kerja penuh data' },
  { id: 'judol', nama: 'Judol', ikon: '🎰', kunciHarga: 'skin_harga_judol', hargaBawaan: 0, alias: ['gacor', 'maxwin', 'rungkad', 'jabar'], ket: 'Lobi situs slot lengkap dengan pop-up iklan (parodi)', medali: { id: 'pure_jabar', nama: 'Pure Jabar Bloodline' } },
  { id: 'guild', nama: 'Adventurer Guild', ikon: '🗡️', kunciHarga: 'skin_harga_guild', hargaBawaan: 150000000, alias: ['adventurer', 'adventurerguild', 'petualang', 'guildcard'], ket: 'Kartu anggota guild petualang dengan rank & segel lilin' },
  { id: 'sim', nama: 'SIM', ikon: '🏍️', kunciHarga: 'skin_harga_sim', hargaBawaan: 200000000, alias: ['simmode', 'suratizinmain', 'suratizinmengemudi'], ket: 'Profilmu jadi Surat Izin Main' },
  { id: 'necromancer', nama: 'Necromancer', ikon: '🔮', kunciHarga: 'skin_harga_necromancer', hargaBawaan: 100000000, alias: ['necro', 'nekromanser'], ket: 'Lingkaran pemanggilan, api arwah & lilin ritual', medali: { id: 'necromancer', nama: 'Necromancer' } },
  { id: 'medsos', nama: 'Medsos', ikon: '🌐', kunciHarga: 'skin_harga_medsos', hargaBawaan: 150000000, alias: ['sosmed', 'mediasosial', 'socmed', 'socialmedia', 'browser'], ket: 'Profil media sosial di browser, gambar postingannya bisa kamu ganti', catatan: 'Ganti gambar postingan: kirim/reply gambar dengan *.setskin medsos*.' },
  { id: 'cv', nama: 'CV Lamaran Kerja', ikon: '📄', kunciHarga: 'skin_harga_cv', hargaBawaan: 0, alias: ['lamaran', 'resume', 'curriculumvitae', 'cvlamaran'], ket: 'Profilmu jadi CV A4 lengkap dengan nomor HP', catatan: 'Skin ini menampilkan nomor HP-mu, termasuk saat orang lain melihat profilmu.' },
]

// "Dark Mode", "dark-mode", "darkmode" -> skin dark. Tidak dikenal = null.
function cariSkin(teks) {
  const t = String(teks || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  return SKIN_PROFIL.find((s) => s.id === t || s.alias.includes(t)) || null
}

// "terminal eng" -> { nama: 'terminal', inggris: true }. Versi Inggris ikut skin dasarnya, tidak dibeli terpisah.
function pisahBahasa(teks) {
  const t = String(teks || '').trim()
  const m = t.match(/^(.+?)[\s:_-]+(en|eng|english|inggris)$/i)
  return m ? { nama: m[1], inggris: true } : { nama: t, inggris: false }
}

// "natal v2" / "natalv2" -> { nama: 'natal', v2: true }. Varian kedua ikut skin dasarnya (skin ber-`v2`), tidak dibeli terpisah.
function pisahVarian(teks) {
  const t = String(teks || '').trim()
  const m = t.match(/^(.+?)[\s:_-]*v([12])$/i)
  return m ? { nama: m[1], v2: m[2] === '2' } : { nama: t, v2: false }
}

// Skin musiman hanya bisa didapat di bulan tertentu (jam lokal mesin bot). Yang sudah dimiliki tetap bisa dipakai.
const musimBuka = (s, now = new Date()) => !s.bulan || now.getMonth() + 1 === s.bulan

// Nomor pada skin KTP & Passport: tetap per pemain, turunan hash supaya nomor WhatsApp tidak tampil.
function nomorKartu(key) {
  const h = crypto.createHash('sha256').update(String(key || '')).digest('hex')
  const n = String(parseInt(h.slice(0, 12), 16) % 1e12).padStart(12, '0')
  return `VG-${n.match(/\d{4}/g).join('-')}`
}

module.exports = { SKIN_PROFIL, cariSkin, pisahBahasa, pisahVarian, musimBuka, nomorKartu }
