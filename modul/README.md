> Peta arsitektur lengkap (alur pesan, urutan require, cheat sheet troubleshooting, catatan per fitur): lihat [`AGENTS.md`](../AGENTS.md) di folder utama bot. Cara memasang dan memakai bot: [`README.md`](../README.md).

# Folder `modul/` — satu fitur, satu folder

Bot memuat otomatis `modul/<nama>/index.js` (gaya folder). Nama berawalan `_` diabaikan loader. Modul yang rusak hanya dilewati (`❌ Modul X gagal dimuat`), bot tidak crash.

## Modul fitur (65)

`direct` = dilayani langsung dengan konteks lengkap (`submit`, `react`, `cutNotice`, dst.). Yang lain lewat `playerCommand`.

Tabel ini hanya memuat perintah asli; alias ada di `_inti/alias.js`.

| Folder | Perintah | Jenis |
|---|---|---|
| `stiker/` | .s .sd .sa .sad .smix .smixd .sbs* .sc* .smeme .smemed .brat .bratvid .swm .setpack .setauthor .setlimitsa .setfps .setsmix | direct |
| `tg/` (+`args.js` `telegram.js` `zip.js`) | .tg (ubah batch stiker statis/animasi Telegram jadi 1 sticker pack WhatsApp per batch; batch 30-an mencakup semua stiker, tanpa argumen nama = pack global `.setpack`/`.setauthor`, `default` = judul pack Telegram) .tgzip (unduh semua stiker asli pack jadi ZIP) .tgsetfps (owner; fps animasi `.tg` 1-30, bawaan 20) | direct |
| `konversi/` | .toimg .togif .tovid .tomp3 .pudin .burikin | direct |
| `unduh/` | .dl .dla .play .spotify .nndsearch .ytsearch .sauce .del .fb .ig .yt .tt .x .nnd (+ `kit.js`: balasan angka/pilihan) | direct |
| `gambar/` | .pin .pixiv .nsfw (termasuk ugoira Pixiv → video) | direct |
| `booru/` | .danbooru .gelbooru (pencarian booru; API key env `DANBOORU_*`/`GELBOORU_*`; hasil dewasa wajib `.nsfw on`; tag kecuali `booru_exclude_tag`; bisa juga unduh gambar/video/GIF dari link post, aturan `.nsfw` sama) | direct |
| `nhentai/` | .kodenuklir (alias `.nhentai`; gallery nhentai jadi PDF; wajib `.nsfw on` + env `NHENTAI_API_KEY`) | direct |
| `hd/` | .hd (perbesar gambar anime sesuai `hd_skala`, bawaan 2x; waifu2x/Real-CUGAN lokal → API cadangan; wajib `.daftar`, jatah `limit_hd_harian`, bisa dimatikan `limit_harian_aktif`) | direct |
| `rembg/` | .rembg (hapus background; rembg lokal → API cadangan; wajib `.daftar`, jatah `limit_rembg_harian`, bisa dimatikan `limit_harian_aktif`) | direct |
| `crop/` | .crop (potong gambar ke rasio bebas) | direct |
| `alat/` | .qr .qrscan | direct |
| `grup/` | .listadmin .infogc .getppgc .setgambarsm .hidetag .kick .setppgc .setnamagc .setdeskripsigc .sambutmember .getpp .tambahkegrup | direct |
| `daftargrup/` | .listgrup (+ `.aktif`/`.nonaktif`/`.keluardarigrup <nomor>` dari chat pribadi; owner asli) | direct |
| `keamanan/` | .antitlp .antilink .antispam .bungkam .unbungkam .listbungkam .privatebot .testowner .blacklist .unblacklist .listblacklist .whitelist .unwhitelist .listwhitelist | direct |
| `afk/` | .afk (pengecekan AFK saat pesan masuk ada di `_inti/afk.js`) | direct |
| `sistem/` | .ping .info .dlplatformcepat .setppbot (owner; ganti foto profil bot) | direct |
| `hiburan/` | .fc (lempar koin biasa tanpa .daftar, beranimasi lewat `koinanim.js`; + tantangan lawan pemain di `taruhanfc.js`: gratis tanpa .daftar, bertaruh perlu .daftar, `.fc @user all` / `.fc all` = all-in seluruh wallet penantang, keduanya perlu `.fc terima/tolak`) .rawr .kontakowner .donasi .sourcecode .apelbusuk (video `apelbusuk.mp4` dari folder utama; tidak ada → tautan) .tontonkdm (easter egg tersembunyi: video `kdm.mp4`; tidak ada → teks; langkah medali Financial Freedom...?) .kerangajaib .omkegams .omkegamstl .ragnamok | direct |
| `iseng/` | .kiss .pat .colek (GIF iseng; hanya grup yang sudah `.iseng on` oleh admin/owner; sumber pihak ketiga atau `aset/gif/<aksi>/`) .iseng (on/off) | direct |
| `status/` | .statusview .statusreact .statusemoji .statusdl .statusaman (tersembunyi: `.menu status`, hanya owner; diatur nomor bot/owner asli) | direct |
| `ai/` | .ai .aimodel .aiprompt .aitemp (Ollama lokal → API cadangan: OpenAI/Gemini; tanpa wallet, wajib `.daftar`, jatah `limit_ai_harian`, bisa dimatikan `limit_harian_aktif`) | non-direct |
| `translate/` | .translate (`asal\|tujuan :: teks`; pilihan AI atau biasa; jatah AI `limit_translate_ai_harian`) | non-direct |
| `perbaiki/` | .perbaiki (tata bahasa, ejaan, dan tanda baca diperbaiki AI; bahasa dideteksi otomatis, tidak diterjemahkan; wajib `.daftar`, jatah `limit_perbaiki_harian`, panjang `perbaiki_maks_karakter`) | non-direct |
| `akun/` | .daftar .profile .setbio .setnama .setgender .resetakun .deluser .resetall | non-direct |
| `medali/` | .medali (lihat medali & `.medali on/off` untuk tampil di profil; `.medali urutan <nama, nama>` memilih medali yang tampil paling depan di profil, `reset` untuk bawaan; 24 keluarga medali, sebagian bertingkat I–V termasuk Pendaki Level, Tukang Tobat, Sultan, Necromancer, Dermawan, Bos Daget, Raja Pemancing, plus Financial Freedom...? (utang bank & pinjol aktif + sudah .vasektomi, lalu .mancing (berumpan) → .tontonkdm → .slot all → .minum kopi berurutan); medali dinamis dicek `sync`, event via `api.medali.catat` dari wallet (redeem/transfer/daget), judi (tobat/finansial), revive (balasan ritual), pancing/kebutuhan/hiburan (finansial), fx, inves, gacha, balap; medali baru/naik dikirim notifikasi sebagai balasan di chat/grup tempat medali didapat; daftar belum didapat hanya untuk owner; data `medali.json`) | non-direct |
| `wallet/` | .wallet (saldo sendiri, atau `.wallet @tag`/reply pesan untuk lihat wallet orang lain) .daily .bansos .transferwallet .redeem .daget .buatdaget .copet (curi sebagian wallet orang lain, uang di `.bank` aman) .topsultan .topbottom (total uang wallet + bank) .tambahwallet .kurangiwallet .setredeem (kode redeem/daget disimpan di `data_redeem.json`) | non-direct |
| `judi/` | .slot .slotstat .topslot .tobat .settingslot .kirimbansos (owner; `.bansos` untuk pemain ada di `wallet/`) | non-direct |
| `pinjol/` | .pinjol .bayarpinjol (bunga 20%/hari, tempo 24 jam; limit berjenjang hingga Rp100 juta) | non-direct |
| `bank/` | .bank (subperintah `info`/`simpan`/`tarik`/`deposito`/`cair`/`pinjam`/`bayar`; tabungan bunga kecil maks Rp2 miliar, deposito berjangka terkunci maks Rp1 miliar dengan opsi `.bank cair paksa` denda 5% + blokir 7 hari, pinjaman bank resmi; mesin `_inti/bank.js`, data di `dataplayerjudol.json: bank`) | non-direct |
| `takdir/` | .vasektomi .jualorgan .revive | non-direct |
| `level/` | .level .toplevel | non-direct |
| `inves/` | .inves .cekinves .cekkoin .tarikinves | non-direct |
| `fx/` | .fx .cekfx .tarikfx (non-direct; `.cekfx` bawaan teks, `.cekfx gambar on/off` per pemain untuk chart candlestick) | non-direct |
| `balap/` | .balap (balap kuda, hanya grup, taruhan lewat `api.wager`) | non-direct |
| `gacha/` | .gacha .koleksi .pajang .copot (alias `.gachafumo`; gacha fumo; data `fumo.json`; daftar & tier dari `_inti/datafumo.js`; peluang Biasa 90% / Rare 9% / Legendaris 1%, pity 150; animasi kapsul + pilihan 1x/10x) | non-direct |
| `rpg/` (+`data-fumo.js` `data-item.js` `data-map.js` `data-yokai.js`) | .rpg .toprpg (`.toprpg` = 10 power tim fumo tertinggi, `.toprpg wallet` = 10 RPG Coin terbanyak; adu PvP menampilkan kedua tim sebagai fumo; semua subperintah di bawah `.rpg`: `stat`/`fumo` = detail stat satu fumo, `bantuan` `tim` `petualangan` `adu` `terima` `tolak` `tukar` `jual` `store` `beli` `item` `pakai` `pasang` `lepas` `upgradeitem` `upgrade` `bintang`; `jual` = jual RPG Coin ke wallet (`rpg_harga_jual_coin`, bawaan Rp2.000/🪙); tim tambah/keluar/kosong/auto, item auto; toko item bernomor + `.rpg beli <nomor|nama> [jumlah]` (alias `.rpg store buy` untuk `.rpg store beli`); item pakai non-tempur bisa untuk banyak fumo sekaligus (`.rpg pakai <item> <fumo...>` / `all` = fumo di tim, satu item per fumo yang perlu dipulihkan) termasuk item stamina `Nazrin's Energy Cheese`; item alat tiap salinan punya level sendiri, upgrade satu salinan butuh Kristal Youkai + RPG Coin; data `rpg.json`; material Serpihan Yokai dari petualangan dibatasi `rpg_material_harian`, Kristal Youkai drop langka petualangan; biaya/XP naik level & bintang beda per rarity-Biasa acuan, Rare & Legendaris makin mahal/lama; hadiah XP petualangan = XP per musuh × jumlah musuh × level fumo/RPG, bonus naik level RPG berskala level; batas stamina naik +2%/level & +5%/bintang (HP maks ikut stat dasar), kalah stamina -`rpg_stamina_battle`; stat & data fumo dari `_inti/datafumo.js`; Batch 3 dari 3) | non-direct |
| `aset/` | .aset (wajib `.daftar` untuk semua penggunaan, termasuk melihat pasar; pasar aset tanah/rumah/mobil/perabot/dll. dengan harga naik-turun realistis & pajak jual-beli (tanah/rumah 5% beli, 2,5% jual; aset lain 2%/1%; emas 1%/1%); `.aset beli <nama> [jumlah]`, `.aset jual <nama\|semua> [jumlah\|semua]`, `.aset milik`) | non-direct |
| `kebutuhan/` | .kondisi (alias .status) .inventory .buang .toko .beli .makan .minum (wajib `.daftar`; bar lapar 168 jam & haus 72 jam; darah (health) 100% selama lapar & haus > 0, turun saat salah satu bar 0% (100%→0% dalam 60 menit, 2x lebih cepat bila keduanya 0%) dan mati saat darah 0%; makan/minum mengisi bar lapar/haus, lalu darah yang turun pulih sendiri saat lapar & haus > 0; `.kondisi` menampilkan darah, bar, sisa menit sampai mati, status autowarn; `.kondisi autowarn on/off` = peringatan otomatis tag di satu grup; `.inventory [kategori] [urutan]` = isi tas makanan, minuman, joran, umpan, ikan, sampah (urut nilai/berat/nama/langka/jumlah); `.buang <item> [jumlah|semua]` = buang makanan/minuman/umpan/ikan/sampah (joran tidak bisa); toko; `.makan ikan [nama]` = makan ikan hasil pancingan, isi ikan menambah bar lapar; peringatan ≤40% atau bar 0% saat chat di grup, plus autowarn; `.toko makanan`/`.toko jimat`/`.tokopancing` punya peluang tukang parkir memotong uang parkir, peluang & biaya di `[kebutuhan]` `pengaturan.ini`) | non-direct |
| `kerja/` | .kerja (wajib `.daftar`; kerja serabutan dua sesi: pagi 04.00–09.59 & sore 15.00–21.59 (selesai maks 04.00, jam dipotong bila tidak cukup), 8 pekerjaan pagi + 6 pekerjaan khusus sore, pilih pekerjaan & jam 1-12, upah otomatis saat selesai; `.kerja keluar [ya]` = berhenti sebelum selesai, upah hangus & sesi berikutnya tetap ditutup; setelah kerja pagi sesi sore ditutup & setelah kerja sore sesi pagi besoknya ditutup; selama bekerja `.copet` & taruhan/judi diblokir) | non-direct; 1.5.127: `.kerja` hanya daftar sesi aktif, `.pancing`/`.rpg` ikut diblokir, meninggal saat bekerja = batal tanpa upah |
| `pancing/` (+`data.js`) | .pancing .tokopancing .jual .topikan (minigame mancing: lempar kail, animasi satu pesan diedit beberapa kali, balas `tarik` saat ada gigitan; 4 lokasi terbuka sesuai level, 30 ikan + sampah di `data.js`, joran bertingkat (upgrade wajib berurutan, fiber Rp750.000, karbon Rp3.500.000), umpan sekali pakai, kuota & jeda harian; `.jual ikan` harga per kg bergerak lazy; `.makan ikan` lewat kebutuhan; `.tokopancing` tanpa stok (stok umpan, joran & tangkapan di `.inventory`); medali Raja Pemancing; data `pancing.json`) | non-direct |
| `blackjack/` | .bj (termasuk `.bj all` = all-in seluruh wallet penantang) | non-direct |
| `suit/` | .suit (gratis, taruhan, atau `all` = seluruh wallet penantang) | non-direct |
| `tictactoe/` | .ttt | non-direct |
| `tebakangka/` | .tebakangka | non-direct |
| `tebakkata/` | .tebakkata | non-direct |
| `tebakbendera/` | .tebakbendera | non-direct |
| `tebaknegara/` | .tebaknegara | non-direct |
| `tebakprovinsi/` | .tebakprovinsi | non-direct |
| `tebaktokoh/` | .tebaktokoh | non-direct |
| `tebakunsur/` | .tebakunsur | non-direct |
| `siapakahaku/` | .siapakahaku (300 soal "Siapakah aku?" di `soal.js`) | non-direct |
| `tebakastronomi/` | .tebakastronomi (182 soal di `soal.js`; mesin `_inti/kuisbank.js`) | non-direct |
| `tebakanatomi/` | .tebakanatomi (171 soal di `soal.js`; mesin `_inti/kuisbank.js`) | non-direct |
| `tebakpribahasa/` | .tebakpribahasa (lengkapi pribahasa, 101 soal di `soal.js`; mesin `_inti/kuisbank.js`) | non-direct |
| `tebakhewan/` | .tebakhewan (300 soal tebak hewan 4 level dicampur di `soal.js`; mesin `_inti/kuisbank.js`) | non-direct |
| `tebaktouhou/` | .tebaktouhou (alias `.tebaktohok`; 100 soal Touhou Project 5 level dicampur di `soal.js`; mesin `_inti/kuisbank.js`) | non-direct |
| `math/` | .math | non-direct |
| `family100/` | .family100 | non-direct |
| `deretangka/` | .deretangka (deret angka TIU CPNS) | non-direct |
| `cpns/` | .cpns (soal pilihan ganda CPNS: campuran, `.cpns twk`/`tiu`/`tkp`; jawab huruf A–E; bank soal di `soal-*.js`) | non-direct |
| `doa/` | .doa | non-direct |
| `alkitab/` | .alkitab (alias `.bible`; Alkitab Terjemahan Baru lewat API bolls.life: baca pasal/ayat/rentang, cari, ayat harian, acak, daftar kitab, bantuan; tanpa data/pengaturan/.daftar/wallet) | direct |
| `alquran/` | .alquran (alias `.quran`; Al-Qur'an Terjemahan Kemenag lewat API equran.id: baca surah/ayat/rentang, cari, tafsir, ayat harian, acak, daftar surah, info surah, bantuan; tanpa data/pengaturan/.daftar/wallet) | direct |
| `announcement/` | .announcement .addbc .delbc .listbc | non-direct |
| `tokoskin/` | .tokoskin .beliskin .setskin (skin kartu `.profile`; data di `user.json`) | non-direct |
| `utilitas/` | .roll .choose .calc .time .hash .base64 (murni: tanpa data/pengaturan/.daftar/wallet) | direct |
| `_contoh/` | template fitur baru (tidak dimuat) | — |

## Bentuk modul

```js
module.exports = (api) => ({
  name, cmds: ['.x'], run(mctx),
  menus: { kategori: string | (cf) => string }, menuOrder, menuGroup?, // kecil = lebih atas; menuGroup = judul pengelompok menu
  direct?, onAny?, onText?, flush?, expose?,
})
```

Cara membuat fitur baru: salin `_contoh/` menjadi `modul/<namafitur>/` (tanpa `_`), ubah isinya, restart bot.

## Alias
Semua alias (perintah dan kategori `.menu`) ada di `_inti/alias.js`. Modul hanya mendaftarkan perintah asli di `cmds`. Menulis alias di menu: `const { aliasTeks } = require('../_inti/alias')` lalu `aliasTeks('.hd')`.

## Menu
Tiap modul membawa teks menunya sendiri:
`menus: { stiker: (cf) => `...`, pengaturan: '...' }` dan `menuOrder` (kecil = lebih atas).
`menuGroup` (teks atau objek `{ bagian: teks }`) mengelompokkan menu: judul grup tampil sekali saat grup berganti, barisnya dirapatkan, dan ada satu baris kosong sebagai jeda sebelum judul grup berikutnya. Dipakai `.menu game`: ⚔️ Duel & taruhan, 🧸 Gacha & koleksi, ⚔️ Fumo RPG, 🧠 Kuis berhadiah (grup).
Bagian: stiker efek audio unduh alatgambar carigambar akun ekonomi game hiburan grup pengaturan lainnya, ditambah tersembunyi `rahasia` dan `status` (hanya owner).

## Modul pemain
`akun/ wallet/ judi/ pinjol/ bank/ takdir/` berisi perintahnya. Data pemain, mesin slot/pinjol/bank/takdir, taruhan, dan balasan angka ada di `_inti/` (di-require langsung oleh `virgobot.js`; jangan dihapus walau berawalan `_`).

## Mesin inti `_inti/` (bukan modul perintah)
Folder berawalan `_` tidak dimuat loader perintah. `virgobot.js` me-require file-file di bawah ini **berurutan** dengan objek bersama `intiCore` (getter `core.X`, dibaca saat dipakai). **Jangan hapus, jangan tukar urutan require.**

| File | Isi |
|---|---|
| `sistem.js` | pemantauan CPU/RAM/disk, versi Baileys (.ping/.info) |
| `infra.js` | cache & retry, file sementara, antrean tugas, cache hasil unduhan/stiker |
| `keamanan.js` | blacklist, deteksi link, penjaga grup `.antilink` (`antilinkGuard`), `.bungkam` (`bungkamGuard`), `.antispam` (`antispamGuard`), penolakan telepon `.antitlp` (`antiTeleponOnCall`) |
| `stiker.js` | patch protobuf stiker audio, EXIF, konversi, encoder WebP, stiker suara, meme |
| `unduh.js` | yt-dlp/gallery-dl, `.play`, platform, Niconico, `.sauce`, Spotify, catatan `.del` |
| `gambar.js` | pencarian gambar, Pixiv, Pinterest |
| `grup.js` | helper admin grup, sambutan member baru |
| `qr.js` | pustaka QR (qrcode/jsqr) dan konstanta `.qr`/`.qrscan` |
| `afk.js` | pushName, penyimpanan dan pengecekan AFK |
| `dasar.js` `takdir.js` `slot.js` `pinjol.js` `bank.js` `pemain.js` `taruhan.js` `balasan.js` | data pemain, judol, pinjol, bank, taruhan, balasan angka |
| `alias.js` | semua alias perintah dan kategori `.menu` (helper murni, di-require langsung) |
| `datafumo.js` | SATU sumber data fumo: nama, tier/rarity, stat awal unik, nama serangan; dipakai `gacha` dan `rpg/data-fumo.js` (helper murni, di-require langsung) |
| `apicadangan.js` | klien API cadangan untuk `hd`, `rembg`, `ai` (helper murni, di-require langsung oleh modulnya) |
| `daftargrup.js` | daftar grup terakhir per chat untuk `daftargrup` dan `announcement` (helper murni) |
| `cariprogram.js` | pencari program lokal (waifu2x, rembg) untuk `hd` dan `rembg` (helper murni) |
| `kuisbank.js` | mesin kuis bank soal generik untuk `tebakastronomi`, `tebakanatomi`, `tebakpribahasa`, `tebakhewan`, `tebaktouhou` (helper murni, di-require langsung) |
| `jaringan.js` | HTTP tahan blokir DNS via DoH (GET/POST ber-body, cadangan `fetch`) untuk `booru`, `nhentai`, `alkitab`, `alquran` (helper murni, di-require langsung) |

Variabel `let` yang dipakai lintas file (`running`, `qrLib`, `jsQrLib`, `afkData`) diakses lewat getter (`infraInti.running`, dst.), bukan salinan, supaya nilainya selalu terbaru.
