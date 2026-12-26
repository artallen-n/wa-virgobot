// baca-pengaturan.js — membaca pengaturan.ini (batas bot) dan kunci API dari env (start.bat / start.sh).
// Dimuat paling awal oleh virgobot.js. Tidak bergantung pada file lain dan TIDAK boleh membuat bot mati:
// nilai salah diganti nilai bawaan dan dicatat di `warnings`.
// Kunci API/rahasia (hd_api_*, rembg_api_*, ai_api_*, fx_api, fx_api_key) TIDAK dibaca dari pengaturan.ini lagi.
// Nilai bawaan di DEFS HARUS sama dengan yang tertulis di pengaturan.contoh.ini (bot tetap jalan walau file hilang).
// pengaturan.ini TIDAK ikut repo (lihat .gitignore): kalau belum ada, file itu disalin otomatis dari
// pengaturan.contoh.ini supaya pengguna tetap punya satu file untuk diedit dan `git pull` tidak bentrok.
// batas-ram.ps1 membaca tiga kunci dari file yang sama (tmp_maks_gb, ram_maks_gb, cpu_maks_persen).

const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, 'pengaturan.ini')
const CONTOH = path.join(__dirname, 'pengaturan.contoh.ini')

// [kunci, bawaan, min, max, harusBulat]
const DEFS = [
  // unduh
  ['video_maks_mb', 100, 1, 2000, true],
  ['audio_maks_mb', 50, 1, 2000, true],
  ['foto_maks_mb', 16, 1, 100, true],
  ['lagu_maks_menit', 20, 1, 600, true],
  ['unduh_timeout_menit', 5, 1, 60, false],
  ['tinggi_maks_youtube', 720, 144, 4320, true],
  ['tinggi_maks_niconico', 720, 144, 4320, true],
  ['tinggi_maks_platform_lain', 1080, 144, 4320, true],
  ['galeri_maks_item', 20, 1, 100, true],
  ['tunggu_pilihan_dl_detik', 60, 10, 600, false],
  ['tunggu_pilihan_play_detik', 60, 10, 600, false],
  ['tunggu_pilihan_nndsearch_detik', 60, 10, 600, false],
  ['tunggu_pilihan_sauce_detik', 60, 10, 600, false],
  ['sauce_cooldown_menit', 3, 0, 1440, false],
  ['nnd_shorts_maks_detik', 60, 0, 600, true],
  // antrean
  ['proses_bersamaan_maks', 5, 1, 50, true],
  ['antrean_maks', 20, 1, 1000, true],
  ['jeda_antar_tugas_detik', 3, 0, 300, false],
  ['timeout_tugas_menit', 8, 1, 120, false],
  ['timeout_ffmpeg_menit', 5, 1, 120, false],
  ['jeda_balas_min_ms', 1000, 0, 60000, true],
  ['jeda_balas_maks_ms', 2000, 0, 60000, true],
  // penyimpanan
  ['tmp_maks_gb', 2, 0.1, 1000, false],
  ['cache_umur_menit', 60, 1, 10080, false],
  ['cache_item_maks_mb', 500, 1, 10000, true],
  ['cache_sapu_detik', 60, 5, 3600, false],
  ['tmp_umur_maks_menit', 30, 1, 10080, false],
  // media
  ['stiker_maks_detik', 6, 1, 10, true],
  ['stiker_sd_maks_detik', 6, 1, 10, true],
  ['pudin_maks_detik', 300, 5, 3600, true],
  ['burikin_maks_detik', 300, 5, 3600, true],
  ['tunggu_audio_smix_detik', 60, 10, 600, false],
  ['brat_blur_maks', 20, 0, 50, true],
  ['brat_maks_karakter', 200, 1, 300, true],
  ['bratvid_maks_kata', 30, 2, 60, true],
  ['bratvid_jeda_ms', 500, 100, 2000, true],
  // status (modul/status, mode aman)
  ['status_aman_jeda_min_detik', 5, 0, 600, false],
  ['status_aman_jeda_maks_detik', 20, 0, 600, false],
  // gambar lokal (modul/hd, modul/rembg) dan API cadangan
  ['hd_skala', 2, 2, 4, true],
  ['hd_input_maks_px', 2560, 64, 8000, true],
  ['hd_timeout_menit', 5, 1, 60, false],
  ['waifu2x_noise', 1, -1, 3, true],
  ['realcugan_noise', -1, -1, 3, true],
  ['rembg_timeout_menit', 3, 1, 60, false],
  ['api_timeout_detik', 60, 10, 600, false],
  ['api_hasil_maks_mb', 40, 1, 200, true],
  // .danbooru/.gelbooru (bagian [gambar]): batas waktu satu permintaan API atau unduh gambar (detik)
  ['booru_timeout_detik', 30, 5, 600, false],
  // .kodenuklir/.nhentai (bagian [gambar]): batas waktu satu permintaan API, CDN, atau tiap halaman (detik)
  ['nhentai_timeout_detik', 30, 5, 600, false],
  // .kodenuklir/.nhentai (bagian [gambar]): jumlah halaman yang diunduh bersamaan (1-8)
  ['nhentai_paralel', 2, 1, 8, true],
  // .ai melihat gambar
  ['ai_gambar_maks_px', 1024, 256, 4096, true],
  ['ai_video_frame_detik', 0, 0, 600, false],
  // limit pemakaian harian member (owner tanpa batas); 0 = ditutup untuk member
  ['limit_ai_harian', 5, 0, 1000, true],
  ['limit_hd_harian', 5, 0, 1000, true],
  ['limit_rembg_harian', 5, 0, 1000, true],
  ['limit_translate_ai_harian', 5, 0, 1000, true],
  ['translate_maks_karakter', 1500, 100, 4000, true],
  ['limit_perbaiki_harian', 5, 0, 1000, true],
  ['perbaiki_maks_karakter', 1500, 100, 4000, true],
  // .ai: panjang maksimal pertanyaan (karakter)
  ['ai_maks_karakter', 600, 1, 4000, true],
  // .fx leverage & spread (modul/fx)
  ['fx_leverage_maks', 500, 1, 500, true],
  ['fx_leverage_maks_btc', 100, 1, 500, true],
  ['fx_spread_persen', 0.01, 0, 1, false],
  // .fx harga asli (modul/fx)
  ['fx_api_cache_detik', 60, 15, 3600, false],
  ['fx_api_cek_menit', 5, 1, 60, false],
  ['fx_api_maks_harian', 700, 10, 100000, true],
  ['fx_api_basi_menit', 15, 2, 120, false],
  // easter egg .transferwallet (modul/wallet): peluang dalam persen; 0 = mati, 100 = selalu
  ['transfer_limaribu_persen', 1, 0, 100, false],
  // .bansos mingguan (modul/wallet): nominal yang masuk wallet vs yang diumumkan, dan jeda klaim (hari)
  ['bansos_klaim_nominal', 100000, 1, 1000000000, true],
  ['bansos_diumumkan', 800000, 1, 1000000000, true],
  ['bansos_cooldown_hari', 7, 1, 365, true],
  // .copet (bagian [copet], modul/wallet): peluang berhasil (persen), persen wallet korban yang diambil, jeda antar copet (jam)
  ['copet_peluang', 25, 0, 100, false],
  ['copet_persen', 10, 0.1, 100, false],
  ['copet_cooldown_jam', 5, 0, 720, false],
  // jimat (.toko / .pakai, modul/kebutuhan): harga, bonus peluang copet, jeda jimat anti copet sejak hangus (jam)
  ['jimat_harga_anti_copet', 50000, 1, 1000000000, true],
  ['jimat_harga_penjahat', 75000, 1, 1000000000, true],
  ['jimat_penjahat_bonus', 8, 0, 100, false],
  ['jimat_cooldown_jam', 5, 0, 720, false],
  // .bank (bagian [bank]): batas tabungan dan batas satu deposito (rupiah); minimal = bawaan, jadi hanya bisa dinaikkan
  ['bank_tabungan_maks', 2000000000, 2000000000, 1000000000000, true],
  ['bank_deposito_maks', 1000000000, 1000000000, 1000000000000, true],
  // .revive (bagian [takdir]): persembahan penuh (rupiah) = ritual berhasil 100%; dana lebih kecil = peluang sebanding
  ['revive_biaya', 70000000, 1000, 1000000000000, true],
  // .jualorgan (bagian [takdir]): peluang bertahan hidup (persen 0-100) dan hadiah rupiah kalau selamat
  ['jualorgan_peluang', 5, 0, 100, false],
  ['jualorgan_hadiah', 50000000, 1, 1000000000000, true],
  // .kiss/.pat/.colek (modul/iseng): jeda per pengirim (detik) dan umur balasan "back" (menit)
  ['iseng_cooldown_detik', 5, 0, 600, true],
  ['iseng_back_menit', 10, 1, 120, true],
  // .antispam (modul/_inti/keamanan.js): pesan sama berulang -> peringatan -> kick
  ['antispam_batas_sama', 3, 1, 50, true],
  ['antispam_jendela_detik', 10, 2, 300, true],
  ['antispam_warn_kali', 2, 0, 10, true],
  ['antispam_kick_pesan', 5, 1, 100, true],
  ['antispam_reset_menit', 10, 1, 1440, true],
  // .rpg (modul/rpg): Fumo RPG — harga RPG Coin, batas level, tim, stamina, PvP, material harian
  ['rpg_harga_coin', 20000, 1, 100000000, true],
  ['rpg_harga_jual_coin', 2000, 1, 100000000, true],
  ['rpg_tim_maks', 6, 1, 12, true],
  ['rpg_fumo_level_maks', 999, 1, 9999, true],
  ['rpg_item_level_maks', 10, 1, 100, true],
  ['rpg_stamina_maks', 100, 1, 1000, true],
  ['rpg_stamina_battle', 20, 1, 1000, true],
  ['rpg_stamina_pulih_menit', 25, 1, 1440, false],
  ['rpg_pvp_jeda_menit', 2, 0, 1440, false],
  ['rpg_pvp_hadiah_harian', 10, 0, 1000, true],
  ['rpg_tim_item_maks', 2, 0, 4, true],
  ['rpg_material_harian', 30, 0, 1000, true],
  // .aset (modul/aset): langkah pembaruan harga (menit) dan pengali gejolak harga (persen)
  ['aset_langkah_menit', 10, 1, 1440, true],
  ['aset_gejolak_persen', 100, 10, 500, false],
  // lapar & haus (modul/kebutuhan): durasi bar penuh sampai 0 (jam), ambang & jeda peringatan di grup
  ['lapar_durasi_jam', 168, 1, 720, false],
  ['haus_durasi_jam', 72, 1, 720, false],
  ['kondisi_peringatan_persen', 40, 1, 99, true],
  ['kondisi_peringatan_jeda_menit', 30, 0, 1440, false],
  // darah (health): habis 100%->0% saat salah satu bar 0% (menit), pulih 0%->100% (menit), pengali turunnya bar saat pulih
  ['darah_habis_menit', 60, 1, 1440, false],
  ['darah_pulih_menit', 60, 1, 1440, false],
  ['darah_pulih_percepat', 2, 1, 10, false],
  // tukang parkir (modul/kebutuhan). Peluang muncul tiap .toko makanan/jimat & .tokopancing (persen 0-100, desimal boleh; 0 = mati) dan biaya parkir (rupiah)
  ['toko_parkir_peluang', 10, 0, 100, false],
  ['toko_parkir_biaya', 2000, 0, 100000000, true],
  // muntah & XP makan/minum (modul/kebutuhan): ambang bar penuh, peluang muntah, penurunan lapar & haus (persen), XP per Rp1.000 harga, XP per ikan
  ['muntah_batas_persen', 99, 1, 100, false],
  ['muntah_peluang', 50, 0, 100, false],
  ['muntah_turun_persen', 25, 0, 100, false],
  ['xp_konsumsi_per_seribu', 1, 0, 100, false],
  ['xp_makan_ikan', 8, 0, 10000, true],
  // item XP di .toko jimat (modul/kebutuhan): Kertas Giok Dwi-Napas (XP 2x) + item XP langsung
  ['jimat_harga_giok', 100000, 1, 1000000000, true],
  ['giok_durasi_menit', 60, 1, 1440, true],
  ['giok_jeda_jam', 5, 0, 720, false],
  ['harga_embun_lingqi', 15000, 1, 1000000000, true],
  ['xp_embun_lingqi', 20, 0, 1000000, true],
  ['harga_inti_qi', 65000, 1, 1000000000, true],
  ['xp_inti_qi', 100, 0, 1000000, true],
  ['harga_kristal_napas', 300000, 1, 1000000000, true],
  ['xp_kristal_napas', 500, 0, 1000000, true],
  // .kerja (modul/kerja): jendela jam mulai sesi pagi & sore (jam lokal bot), batas selesai sesi sore, durasi maksimum (jam)
  ['kerja_jam_mulai', 4, 0, 23, true],
  ['kerja_jam_selesai', 10, 1, 24, true],
  ['kerja_sore_jam_mulai', 15, 0, 23, true],
  ['kerja_sore_jam_selesai', 22, 1, 24, true],
  ['kerja_sore_batas_jam', 4, 0, 23, true],
  ['kerja_maks_jam', 12, 1, 24, true],
  // .pancing (modul/pancing): peluang gigit (persen), jendela tarik (detik), jeda antar lemparan (detik), kuota lemparan/hari
  ['pancing_gigit_peluang', 65, 0, 100, false],
  ['pancing_jendela_detik', 6, 1, 60, true],
  ['pancing_cooldown_detik', 30, 0, 3600, true],
  ['pancing_kuota_harian', 20, 0, 100000, true],
  // .pancing: peluang dapat sampah & senar putus (persen), harga umpan (rupiah), langkah harga pasar (menit) & gejolak (persen)
  ['pancing_sampah_persen', 10, 0, 100, false],
  ['pancing_senar_persen', 4, 0, 100, false],
  ['pancing_harga_cacing', 2000, 0, 100000000, true],
  ['pancing_harga_udang', 5000, 0, 100000000, true],
  ['pancing_harga_premium', 12000, 0, 100000000, true],
  ['pancing_langkah_menit', 15, 1, 1440, true],
  ['pancing_gejolak_persen', 100, 10, 500, false],
  ['skin_harga_dark', 0, 0, 1000000000000, true],
  ['skin_harga_ktp', 200000000, 1, 1000000000000, true],
  ['skin_harga_kasino', 250000000, 1, 1000000000000, true],
  ['skin_harga_undead', 200000000, 1, 1000000000000, true],
  ['skin_harga_natal', 0, 0, 1000000000000, true],
  ['skin_harga_cv', 0, 0, 1000000000000, true],
  ['skin_harga_medsos', 150000000, 1, 1000000000000, true],
  ['medsos_foto_sisi_maks', 1280, 320, 4096, true],
  ['medsos_foto_maks_mb', 20, 1, 100, true],
  ['skin_harga_passport', 250000000, 1, 1000000000000, true],
  ['skin_harga_rasi', 100000, 1, 1000000000000, true],
  ['skin_harga_trader', 250000000, 1, 1000000000000, true],
  ['skin_harga_torii', 50000, 1, 1000000000000, true],
  ['skin_harga_terminal', 300000000, 1, 1000000000000, true],
  ['skin_harga_retro', 200000000, 1, 1000000000000, true],
  ['skin_harga_spreadsheet', 100000, 1, 1000000000000, true],
  ['skin_harga_necromancer', 100000000, 1, 1000000000000, true],
  ['skin_harga_judol', 0, 0, 1000000000000, true],
  ['skin_harga_guild', 150000000, 1, 1000000000000, true],
  ['skin_harga_sim', 200000000, 1, 1000000000000, true],
  // peluncur (dipakai batas-ram.ps1; di sini hanya divalidasi supaya salah ketik ketahuan)
  ['ram_maks_gb', 4, 0.5, 1024, false],
  ['cpu_maks_persen', 33, 1, 100, true],
]

// Kunci non-angka. [kunci, bawaan, jenis, opsi, rahasia]
//   jenis 'ya'      : ya/tidak (juga on/off, true/false, 1/0) -> boolean
//   jenis 'teks'    : teks bebas (boleh kosong)
//   jenis 'url'     : kosong atau diawali http:// / https://
//   jenis 'pilihan' : salah satu dari `opsi`
// rahasia = true: nilainya tidak pernah dicetak ke terminal/log.
// Kunci ada tapi dikosongkan = kosong dipakai apa adanya (mis. awalan header kosong); kunci tidak ada = bawaan.
const DEFS_TEKS = [
  // [umum] nama bot yang dipakai di menu, .info, dan teks balasan (kosong = VirgoBot)
  ['nama_bot', 'VirgoBot', 'teks'],
  // .kiss/.pat/.colek: api = GIF pihak ketiga dulu (cadangan folder lokal), lokal = folder lokal dulu (cadangan API)
  ['iseng_gif_sumber', 'api', 'pilihan', ['api', 'lokal']],
  // .hd / .remini / .upscale / .waifu2x
  ['hd_lokal', true, 'ya'],
  ['hd_kirim_sebagai', 'dokumen', 'pilihan', ['dokumen', 'gambar']],
  ['hd_mesin', 'waifu2x', 'pilihan', ['waifu2x', 'realcugan']],
  ['waifu2x_perintah', '', 'teks'],
  ['waifu2x_model', 'models-cunet', 'teks'],
  ['waifu2x_gpu', 'auto', 'teks'],
  ['realcugan_perintah', '', 'teks'],
  ['realcugan_model', 'models-se', 'teks'],
  ['realcugan_gpu', 'auto', 'teks'],
  // .rembg
  ['rembg_lokal', true, 'ya'],
  ['rembg_perintah', '', 'teks'],
  ['rembg_model', 'u2net', 'teks'],
  // .ai (API cadangan: openai = kompatibel /chat/completions, gemini = API resmi Google)
  ['ai_lokal', true, 'ya'],
  // .fx: gameplay = pasar buatan bot, asli = harga pasar sungguhan
  ['fx_harga', 'gameplay', 'pilihan', ['gameplay', 'asli']],
  // limit harian (bagian [limit]): tidak = semua orang bebas, hitungan tidak dipakai
  ['limit_harian_aktif', true, 'ya'],
  // .danbooru/.gelbooru/.kodenuklir (bagian [gambar]): tag yang selalu dikecualikan, pisah koma
  ['booru_exclude_tag', 'loli,shota,scat', 'teks'],
  // .pixiv (bagian [gambar]): tampilkan hasil AI generated (aiType 2); bawaan tidak = disembunyikan
  ['pixiv_tampilkan_ai', false, 'ya'],
  // .jualorgan (bagian [takdir]): ya = pasar gelap buka, tidak = ditutup (barikade polisi)
  ['jualorgan_aktif', true, 'ya'],
]

// Kunci API/rahasia yang dibaca dari environment (diisi di start.bat / start.sh), BUKAN dari pengaturan.ini.
// [kunci, nama env, bawaan, jenis, opsi, rahasia] — validasi & arti jenis sama dengan DEFS_TEKS.
const DEFS_ENV = [
  // .hd API cadangan
  ['hd_api_url', 'HD_API_URL', '', 'url'],
  ['hd_api_key', 'HD_API_KEY', '', 'teks', null, true],
  ['hd_api_key_header', 'HD_API_KEY_HEADER', 'Authorization', 'teks'],
  ['hd_api_key_awalan', 'HD_API_KEY_AWALAN', 'Bearer', 'teks'],
  ['hd_api_field', 'HD_API_FIELD', 'image', 'teks'],
  ['hd_api_param', 'HD_API_PARAM', '', 'teks'],
  ['hd_api_hasil', 'HD_API_HASIL', '', 'teks'],
  // .rembg API cadangan
  ['rembg_api_url', 'REMBG_API_URL', '', 'url'],
  ['rembg_api_key', 'REMBG_API_KEY', '', 'teks', null, true],
  ['rembg_api_key_header', 'REMBG_API_KEY_HEADER', 'Authorization', 'teks'],
  ['rembg_api_key_awalan', 'REMBG_API_KEY_AWALAN', 'Bearer', 'teks'],
  ['rembg_api_field', 'REMBG_API_FIELD', 'image', 'teks'],
  ['rembg_api_param', 'REMBG_API_PARAM', '', 'teks'],
  ['rembg_api_hasil', 'REMBG_API_HASIL', '', 'teks'],
  // .ai API cadangan
  ['ai_api_provider', 'AI_API_PROVIDER', 'openai', 'pilihan', ['openai', 'gemini']],
  ['ai_api_url', 'AI_API_URL', '', 'url'],
  ['ai_api_key', 'AI_API_KEY', '', 'teks', null, true],
  ['ai_api_model', 'AI_API_MODEL', '', 'teks'],
  ['ai_api_gambar', 'AI_API_GAMBAR', true, 'ya'],
  // .fx harga asli
  ['fx_api', 'FX_API', 'yahoo', 'pilihan', ['yahoo', 'twelvedata']],
  ['fx_api_key', 'FX_API_KEY', '', 'teks', null, true],
  // .danbooru (username + API key akun Danbooru)
  ['danbooru_username', 'DANBOORU_USERNAME', '', 'teks'],
  ['danbooru_api_key', 'DANBOORU_API_KEY', '', 'teks', null, true],
  // .gelbooru (user ID + API key akun Gelbooru)
  ['gelbooru_user_id', 'GELBOORU_USER_ID', '', 'teks'],
  ['gelbooru_api_key', 'GELBOORU_API_KEY', '', 'teks', null, true],
  // .kodenuklir / .nhentai (API key nhentai)
  ['nhentai_api_key', 'NHENTAI_API_KEY', '', 'teks', null, true],
  // .tg (token bot Telegram dari @BotFather)
  ['telegram_bot_token', 'TELEGRAM_BOT_TOKEN', '', 'teks', null, true],
]
// Kunci lama di pengaturan.ini yang sudah dipindah ke env: diabaikan tanpa peringatan "tidak dikenal".
const DIPINDAH_KE_ENV = new Set(DEFS_ENV.map((d) => d[0]))
// Kunci easter egg: tidak dicantumkan di daftar "diubah dari bawaan" (tampil di .info dan log start)
const SENYAP = new Set(['transfer_limaribu_persen'])

const YA = new Set(['ya', 'y', 'on', 'true', '1', 'aktif', 'yes'])
const TIDAK = new Set(['tidak', 'n', 'off', 'false', '0', 'nonaktif', 'no', 'skip', 'lewati'])

function parseIni(text) {
  const out = new Map() // kunci -> { raw, line }
  const dup = []
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((ln, i) => {
    const t = ln.trim()
    if (!t || t[0] === '#' || t[0] === ';' || t[0] === '[') return
    const eq = t.indexOf('=')
    if (eq < 1) return
    const key = t.slice(0, eq).trim().toLowerCase()
    const raw = t.slice(eq + 1).replace(/[#;].*$/, '').trim() // catatan di ujung baris: `100 # ...`
    if (out.has(key)) dup.push(`baris ${i + 1}: "${key}" ditulis dua kali, yang terakhir dipakai`)
    // Kunci teks: catatan di ujung baris hanya dibuang bila diawali spasi (` # ...`), supaya URL/key yang berisi # atau ; tetap utuh
    const rawTeks = t.slice(eq + 1).replace(/\s+[#;].*$/, '').trim()
    out.set(key, { raw, rawTeks, line: i + 1 })
  })
  return { out, dup }
}

// Buat pengaturan.ini dari pengaturan.contoh.ini kalau belum ada (clone baru / file terhapus).
// Gagal menyalin bukan alasan bot berhenti: semua kunci tetap punya nilai bawaan di DEFS.
function siapkanFile() {
  try {
    if (fs.existsSync(FILE) || !fs.existsSync(CONTOH)) return false
    fs.copyFileSync(CONTOH, FILE)
    return true
  } catch { return false }
}

function muatPengaturan() {
  const v = {}
  const set = new Set() // kunci pengaturan.ini yang diisi file dengan nilai sah
  const warnings = []
  const berubah = [] // "kunci=nilai" yang berbeda dari bawaan (hanya pengaturan.ini)
  const jumlah = DEFS.length + DEFS_TEKS.length // jumlah kunci pengaturan.ini (tanpa kunci env)
  for (const [k, d] of DEFS) v[k] = d
  for (const [k, def] of DEFS_TEKS) v[k] = def

  const parseTeks = (val, jenis, opsi) => {
    let hasil = val
    let why = ''
    if (jenis === 'ya') {
      const l = val.toLowerCase()
      if (YA.has(l)) hasil = true
      else if (TIDAK.has(l)) hasil = false
      else why = 'harus ya atau tidak'
    } else if (jenis === 'url') {
      if (val && !/^https?:\/\/\S+$/i.test(val)) why = 'harus diawali http:// atau https://'
    } else if (jenis === 'pilihan') {
      hasil = val.toLowerCase()
      if (!opsi.includes(hasil)) why = `harus salah satu dari: ${opsi.join(', ')}`
    }
    return { hasil, why }
  }

  // Kunci API dibaca dari environment (start.bat / start.sh), bukan pengaturan.ini.
  for (const [k, env, def, jenis, opsi, rahasia] of DEFS_ENV) {
    v[k] = def
    const raw = process.env[env]
    if (raw === undefined) continue
    const val = String(raw).trim()
    const { hasil, why } = parseTeks(val, jenis, opsi)
    if (why) {
      warnings.push(`⚠️ env ${env}${rahasia ? '' : ` = "${val}"`} ${why}, memakai bawaan${rahasia ? '' : ` ${JSON.stringify(def)}`}`)
      continue
    }
    v[k] = hasil
  }

  const dibuat = siapkanFile()
  let text = null
  try { text = fs.readFileSync(FILE, 'utf8') } catch (e) {
    warnings.push(`⚠️ pengaturan.ini tidak bisa dibaca (${e.code || e.message}), semua batas memakai nilai bawaan`)
    return { v, set, warnings, berubah, file: FILE, ada: false, dibuat, jumlah }
  }

  const { out, dup } = parseIni(text)
  for (const d of dup) warnings.push(`⚠️ pengaturan.ini ${d}`)

  const known = new Set([...DEFS.map((d) => d[0]), ...DEFS_TEKS.map((d) => d[0])])
  const pindah = []
  for (const [k, e] of out) {
    if (DIPINDAH_KE_ENV.has(k)) { pindah.push(`${k} (baris ${e.line})`); continue }
    if (!known.has(k)) warnings.push(`⚠️ pengaturan.ini baris ${e.line}: kunci "${k}" tidak dikenal (salah ketik?), diabaikan`)
  }
  if (pindah.length) warnings.push(`⚠️ pengaturan.ini: kunci API berikut sudah dipindah ke start.bat/start.sh (env) dan diabaikan: ${pindah.join(', ')}`)

  // Setelah update bot, contoh bisa punya kunci baru yang belum ada di file pengguna.
  // Tidak disalin otomatis (file pengguna tidak diubah tanpa izin), cukup diingatkan sekali.
  let baru = []
  try {
    const contoh = parseIni(fs.readFileSync(CONTOH, 'utf8')).out
    baru = [...contoh.keys()].filter((k) => !out.has(k) && known.has(k))
    if (baru.length) warnings.push(`⚠️ pengaturan.ini tidak memuat kunci dari pengaturan.contoh.ini: ${baru.join(', ')} (bot memakai nilai bawaan; salin barisnya agar bisa diatur)`)
  } catch {}

  for (const [k, def, min, max, int] of DEFS) {
    const e = out.get(k)
    if (!e) { if (!baru.includes(k)) warnings.push(`⚠️ pengaturan.ini: "${k}" tidak ada, memakai bawaan ${def}`); continue }
    const s = e.raw.replace(',', '.')
    const n = /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN
    let why = ''
    if (!Number.isFinite(n)) why = 'bukan angka'
    else if (int && !Number.isInteger(n)) why = 'harus bilangan bulat'
    else if (n < min || n > max) why = `di luar rentang ${min}-${max}`
    if (why) { warnings.push(`⚠️ pengaturan.ini baris ${e.line}: ${k} = "${e.raw}" ${why}, memakai bawaan ${def}`); continue }
    v[k] = n
    set.add(k)
    if (n !== def && !SENYAP.has(k)) berubah.push(`${k}=${n}`)
  }

  for (const [k, def, jenis, opsi, rahasia] of DEFS_TEKS) {
    const e = out.get(k)
    if (!e) { if (!baru.includes(k)) warnings.push(`⚠️ pengaturan.ini: "${k}" tidak ada, memakai bawaan${rahasia ? '' : ` ${JSON.stringify(def)}`}`); continue }
    const val = e.rawTeks
    const { hasil, why } = parseTeks(val, jenis, opsi)
    if (why) { warnings.push(`⚠️ pengaturan.ini baris ${e.line}: ${k} ${rahasia ? '' : `= "${val}" `}${why}, memakai bawaan`); continue }
    v[k] = hasil
    set.add(k)
    if (hasil !== def) berubah.push(rahasia ? `${k}=(diisi)` : `${k}=${hasil}`)
  }

  // Pemeriksaan antar-nilai
  if (v.jeda_balas_maks_ms < v.jeda_balas_min_ms) {
    warnings.push(`⚠️ pengaturan.ini: jeda_balas_maks_ms (${v.jeda_balas_maks_ms}) lebih kecil dari jeda_balas_min_ms (${v.jeda_balas_min_ms}), keduanya memakai bawaan`)
    v.jeda_balas_min_ms = 1000
    v.jeda_balas_maks_ms = 2000
    for (const k of ['jeda_balas_min_ms', 'jeda_balas_maks_ms']) { const i = berubah.findIndex((x) => x.startsWith(k + '=')); if (i >= 0) berubah.splice(i, 1) }
  }
  if (v.timeout_tugas_menit <= v.unduh_timeout_menit) {
    warnings.push(`⚠️ pengaturan.ini: timeout_tugas_menit (${v.timeout_tugas_menit}) tidak lebih besar dari unduh_timeout_menit (${v.unduh_timeout_menit}); unduhan bisa terpotong oleh batas tugas`)
  }
  return { v, set, warnings, berubah, file: FILE, ada: true, dibuat, jumlah }
}

module.exports = { muatPengaturan, DEFS, DEFS_TEKS, DEFS_ENV, FILE, CONTOH }
