<div align="center">

# 🌌 VirgoBot

**Bot WhatsApp serba bisa berbahasa Indonesia: stiker, unduh media, alat gambar, ekonomi & game, sampai AI.**

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Baileys](https://img.shields.io/badge/Baileys-7.2.4-25D366?logo=whatsapp&logoColor=white)
![Status](https://img.shields.io/badge/versi%20menu-1.5.156%20alpha-orange)
![Platform](https://img.shields.io/badge/platform-Windows%20(utama)-0078D6?logo=windows&logoColor=white)
![Lisensi](https://img.shields.io/badge/lisensi-MIT-green)

</div>

VirgoBot adalah bot WhatsApp berbasis [Baileys](https://github.com/WhiskeySockets/Baileys) (Node.js). Semua perintah diawali titik (`.menu`, `.s`, `.dl`, ...), sebagian besar bekerja di chat pribadi maupun grup (beberapa khusus grup atau khusus owner), dan tersusun modular: **satu fitur = satu folder** di `modul/`, jadi gampang ditambah, dimatikan, atau diubah.

> **Untuk pengembang / asisten AI:** peta arsitektur lengkap ada di [`AGENTS.md`](AGENTS.md). README ini fokus ke cara memasang dan memakai bot.

## Daftar isi

- [Fitur](#fitur)
- [Kebutuhan](#kebutuhan)
- [Instalasi cepat](#instalasi-cepat)
- [Memakai bot di WhatsApp](#memakai-bot-di-whatsapp)
- [Konfigurasi](#konfigurasi)
- [Broadcast / pengumuman](#broadcast--pengumuman-owner-asli)
- [Whitelist chat pribadi (opsional)](#whitelist-chat-pribadi-opsional)
- [Gambar lokal & API cadangan](#gambar-lokal--api-cadangan)
- [Alat bantu](#alat-bantu)
- [Struktur proyek](#struktur-proyek)
- [Menambah fitur sendiri](#menambah-fitur-sendiri)
- [Pemecahan masalah](#pemecahan-masalah)
- [Keamanan & catatan penting](#keamanan--catatan-penting)
- [Terima kasih](#terima-kasih)
- [Lisensi](#lisensi)

---

## Fitur

Ketik `.menu` untuk daftar kategori, `.menu <kategori>` untuk satu kategori, atau `.menu semua` untuk semuanya. Beberapa kategori khusus owner.

| Kategori | Perintah utama | Keterangan |
|---|---|---|
| 🎨 **Stiker** | `.s` `.sd` `.sa` `.sad` `.smix` `.sbs` `.sc` `.smeme` `.brat` `.bratvid` `.swm` `.tg` `.tgzip` | Gambar/video/GIF jadi stiker (statis, animasi, **bersuara**), mode 1:1 melar/potong tengah, meme bertulisan (teks menyesuaikan lebar gambar, animasi `.smeme`/`.smemed` tanpa jejak frame/ghosting), stiker teks `.brat`/`.bratvid` (blur bisa diatur), ganti nama pack, campur audio sendiri (`.smix`), serta stiker Telegram (`.tg`: ubah batch stiker statis/animasi Telegram jadi stiker WhatsApp; `.tgzip`: unduh seluruh pack asli jadi ZIP) |
| 🤡 **Efek & konversi** | `.pudin` `.burikin` `.toimg` `.togif` `.tovid` `.tomp3` | Efek lucu foto/video (`.burikin [1-3]` = video makin burik makin besar levelnya, tanpa angka = level 1; audio nyaring/pecah gaya HP jadul), ubah stiker kembali jadi gambar/GIF/video, video jadi MP3 |
| 📥 **Unduh** | `.dl` `.dla` `.ig` `.tt` `.fb` `.yt` `.ytsearch` `.x` `.nnd` | Video dari Instagram, TikTok, Facebook, YouTube, X/Twitter, Niconico, Pinterest; audio MP3. `.ytsearch <kata kunci>` (juga `.yt <kata kunci>` tanpa link) mencari 10 video YouTube, balas nomor untuk memilih, lalu balas 1 untuk video atau 2 untuk audio |
| 🎵 **Musik** | `.play` `.spotify` | Cari dan kirim lagu dari judul/link |
| 🛠️ **Alat gambar** | `.hd` `.rembg` `.crop` `.qr` `.qrscan` | Perbesar gambar anime (waifu2x / Real-CUGAN), hapus background, potong rasio bebas, buat & baca QR |
| 🖼️ **Cari gambar** | `.pin` `.pixiv` `.danbooru` `.gelbooru` `.kodenuklir` `.sauce` | Pinterest, Pixiv (termasuk animasi ugoira yang dikirim sebagai video; saat `.nsfw` aktif: campuran SFW/NSFW acak; hasil AI disembunyikan kecuali `pixiv_tampilkan_ai = ya`), Danbooru & Gelbooru (cari tag atau unduh gambar/video/GIF dari link post; API key di `start.bat`), gallery nhentai jadi PDF (`.kodenuklir`/`.nhentai`), dan pencari sumber gambar/adegan anime (SauceNAO / trace.moe). Konten dewasa memakai `.nsfw` per grup (admin grup/owner) atau bawaan bot (owner) |
| 👤 **Akun & level** | `.daftar` `.profile` `.setbio` `.setnama` `.setgender` `.tokoskin` `.skinpreview` `.beliskin` `.setskin` `.resetakun` `.medali` `.level` `.toplevel` | Profil pemain berupa **kartu gambar** 16:9 (foto profil, level + bar XP, statistik, medali, bio; gagal dirender = versi teks) (ganti nama dengan `.setnama <nama>`, ganti gender kapan saja dengan `.setgender` lalu balas angka; `.resetakun` mengulang akun dari awal seminggu sekali: pilih nama lalu gender, jeda `.daily`/`.bansos` ikut direset, jatah harian tidak; menampilkan statistik berapa kali main slot yang tetap tersimpan setelah `.tobat` bila pernah main, status sudah vasektomi bila sudah, jumlah utang gabungan bank + pinjol bila ada, dan medali yang sedang aktif), medali/achievement (`.medali`, `.medali on/off` untuk tampil di profil, `.medali urutan <nama, nama>` untuk memilih medali yang tampil paling depan; daftar medali yang belum didapat bersifat rahasia kecuali owner), XP, dan level |
| 💰 **Ekonomi** | `.wallet` `.daily` `.bansos` `.transferwallet` `.copet` `.topsultan` `.topbottom` `.bank` `.slot` `.slotstat` `.topslot` `.pinjol` `.inves` `.fx` `.pancing` `.tokopancing` `.topikan` `.inventory` (`.inv`) `.buang` | Saldo virtual (`.wallet [nomor/@tag]` atau reply pesan untuk lihat wallet orang lain), bonus harian dengan streak + XP, bansos mingguan, transfer, kode redeem/daget (`.redeem`/`.daget`; kode daget bisa dibuat pemain terdaftar lewat `.buatdaget` (alias `.setdaget`, atau `.daget <jumlah>|<kode>|<kuota>`) dari walletnya sendiri, total jumlah × kuota dipotong setelah konfirmasi; daget bisa dibatalkan dengan `.batalkandaget <kode|semua>` (dana sisa kuota yang belum diklaim kembali ke wallet) dan kode owner dihapus dengan `.batalkanredeem <kode|semua>` (wallet pemain yang sudah klaim tidak diubah); kode redeem/daget disimpan permanen di `data_redeem.json`), `.copet` (curi sebagian wallet orang lain; uang di bank aman), papan peringkat total uang wallet + bank, bank (tabungan berbunga kecil, deposito berjangka, pinjaman bank resmi), slot, pinjaman pinjol (limit hingga Rp100 juta), investasi koin, forex (pasar buatan atau harga asli; `.cekfx` bawaan teks, `.cekfx gambar on` untuk chart candlestick), pasar aset dengan harga realistis dunia nyata yang naik-turun (`.aset` tanah 100 m² Rp1,5 miliar, rumah, emas 1 kg, mobil, motor, laptop, perabot, sepeda; beli & jual dengan pajak realistis: tanah/rumah 5% saat beli & 2,5% saat jual, aset lain 2%/1%, emas 1%/1%; pajak beli ikut dihitung sebagai modal), bar lapar & haus `▰▰▱▱▱▱` + darah (health) + toko makanan/minuman (`.kondisi` alias `.status`, `.kondisi autowarn on/off`, `.inventory`, `.buang`, `.toko` `.beli` `.makan` `.minum` `.makan ikan`; lapar 168 jam, haus 72 jam; salah satu bar 0% menurunkan darah sampai mati dalam 60 menit, 2x lebih cepat bila keduanya 0%; makan/minum mengisi bar lapar/haus dan memberi XP level, tetapi saat bar sudah penuh bisa muntah sehingga lapar & haus turun; lalu darah yang turun pulih sendiri saat lapar & haus > 0; peringatan saat chat di grup bila ≤40% atau bar 0%, atau otomatis via tag di satu grup lewat `.kondisi autowarn on`; `.inventory [kategori] [urutan]` = isi tas: makanan, minuman, joran, umpan, ikan & sampah hasil pancing), kerja serabutan (`.kerja`, `.kerja keluar` untuk berhenti tanpa upah: sesi pagi 8 pekerjaan 04.00–09.59 & sesi sore 6 pekerjaan khusus sore 15.00–21.59 dengan slot terbatas per grup — sesi sore wajib selesai paling lambat 04.00 sehingga jam kerja dipotong bila tidak cukup; upah Rp25.000–Rp120.000/jam (pagi) & Rp35.000–Rp100.000/jam (sore), slot makin sedikit untuk upah tinggi; setelah kerja pagi sesi sore hari itu ditutup & setelah kerja sore sesi pagi besoknya ditutup; maks 12 jam, upah otomatis setelah selesai; selama bekerja tidak bisa `.copet`, `.pancing`, `.rpg`, dan berjudi/bertaruh; meninggal saat bekerja = kerja batal tanpa upah; `.kerja` hanya menampilkan daftar sesi yang sedang aktif), dan minigame mancing (`.pancing [lokasi] [umpan]`: lempar kail, tunggu gigitan, balas `tarik` sebelum waktu habis — 4 lokasi terbuka sesuai level: kolam, sungai, danau, laut; 30 ikan + sampah; joran bambu/fiber/karbon (upgrade harus bertahap: fiber Rp750.000 lalu karbon Rp3.500.000) & umpan cacing/udang/premium di `.tokopancing`; `.jual ikan` harga per kg bergerak pelan; `.makan ikan` mengenyangkan; `.topikan` ikan terberat di grup; kuota & jeda harian) |
| 🎮 **Game** | `.balap` `.gacha` `.rpg` `.toprpg` `.bj` `.suit` `.ttt` `.tebakkata` `.tebakbendera` `.tebaknegara` `.tebakprovinsi` `.tebaktokoh` `.tebakunsur` `.tebakastronomi` `.tebakanatomi` `.tebakpribahasa` `.tebakhewan` `.tebaktouhou` `.tebakangka` `.siapakahaku` `.math` `.family100` `.deretangka` `.cpns` | Balap kuda, gacha fumo (alias `.gachafumo`), Fumo RPG (detail stat tiap fumo lewat `.rpg stat`, tim manual/auto, item auto, katalog item bernomor `.rpg store` / `.rpg beli` (alias `.rpg store buy` untuk `.rpg store beli`), item pakai non-tempur bisa untuk banyak fumo sekaligus (`.rpg pakai <item> <fumo...>` / `all` = fumo di tim, termasuk item stamina `Nazrin's Energy Cheese`), upgrade item per salinan pakai Kristal Youkai, upgrade level & bintang dengan biaya/XP beda per rarity—Biasa < Rare < Legendaris, hadiah XP petualangan = XP per musuh × jumlah musuh dikalahkan × level fumo/RPG, bonus naik level RPG berskala level, jual/beli RPG Coin (jual bawaan Rp2.000/🪙), batas stamina & HP naik mengikuti level/bintang fumo, petualangan lawan yokai, adu PvP antar pemain (kedua tim tampil sebagai fumo), papan `.toprpg` (10 power tim tertinggi) dan `.toprpg wallet` (10 RPG Coin terbanyak)), blackjack (termasuk `.bj all`), suit (`all` = seluruh wallet penantang) & tic-tac-toe antar pemain, dan beragam kuis berhadiah (termasuk kuis Touhou Project dan latihan soal CPNS: TWK, TIU, TKP) |
| 🎲 **Hiburan & AI** | `.ai` `.fc` `.roll` `.choose` `.kiss` `.pat` `.colek` `.kerangajaib` `.cekjodoh` `.omkegams` `.doa` | Tanya AI (Ollama lokal atau API Gemini/OpenAI), lempar dadu, pilih acak, lempar koin beranimasi (bisa menantang pemain lain, gratis atau bertaruh, termasuk `.fc @user all` = all-in seluruh wallet penantang), GIF iseng `.kiss`/`.pat`/`.colek`, kerang ajaib, cek kecocokan jodoh seru-seruan `.cekjodoh nama|nama` (deterministik, tanpa `.daftar`), dan iseng lainnya |
| 👥 **Grup** | `.infogc` `.listadmin` `.hidetag` `.kick` `.afk` `.antilink` `.antispam` `.bungkam` `.iseng` `.sambutmember` | Info grup, alat admin, AFK, anti-link (perintah ber-link seperti `.dl`/`.pixiv`/`.danbooru`/`.gelbooru` tetap jalan; link dari member biasa dihapus), anti-spam (peringatan lalu kick di grup; di chat pribadi oleh owner: peringatan lalu blokir kontak), bungkam (hapus semua pesan seseorang), sakelar fitur iseng, sambutan anggota baru |
| ⚙️ **Pengaturan (owner)** | `.aktif` `.nonaktif` `.listgrup` `.keluardarigrup` `.blacklist` `.whitelist` `.antitlp` `.privatebot` `.setpack` `.setlimitsa` `.setfps` `.tgsetfps` `.setppbot` `.bc` `.listbc` | Aktifkan bot per grup, keluar dari grup lewat daftar, blokir pengguna, batasi chat pribadi ke nomor terdaftar, tolak telepon, mode privat, ganti foto profil bot, siaran ke grup pilihan, fps animasi `.tg` |
| 📖 **Lainnya** | `.ping` `.info` `.alkitab` `.alquran` `.translate` `.perbaiki` `.del` `.time` `.calc` `.hash` `.base64` `.kontakowner` `.donasi` `.sourcecode` | Kesehatan bot & batas aktif (`.ping` dan `.info` berupa kartu gambar), Alkitab Terjemahan Baru (`.alkitab <kitab> <pasal>[:<ayat>]`, `.alkitab cari <kata>`, `.alkitab harian`, `.alkitab acak`, `.alkitab daftar`; sumber bolls.life), Al-Qur'an Terjemahan Kemenag (`.alquran <surah>[:<ayat>]`, `.alquran cari <kata>`, `.alquran tafsir <surah> <ayat>`, `.alquran harian`, `.alquran acak`, `.alquran daftar`, `.alquran info <surah>`; sumber equran.id), penerjemah (AI atau biasa), perbaiki tata bahasa & ejaan dengan AI, hapus pesan hasil bot, tanggal & jam, kalkulator, hash teks, Base64, kontak owner, dukungan donasi lewat QRIS, tautan source code bot |

**Sorotan teknis**

- **Antrean tugas** dengan batas proses bersamaan, jeda antar tugas, dan penolakan sopan saat penuh.
- **Batas RAM/CPU/penyimpanan** yang bisa diatur (RAM/CPU di Windows lewat peluncur PowerShell).
- **Cache hasil unduhan, stiker, dan PDF `.kodenuklir`** dengan umur dan ukuran terbatas.
- **Pemulihan otomatis:** backup berkala folder sesi login, dan taruhan yang tertinggal setelah crash dikembalikan saat bot menyala lagi.
- **Lokal dulu, API cadangan kedua** untuk `.hd`, `.rembg`, dan `.ai`.

> 💡 Mata uang "Rp" di ekonomi dan game hanyalah **saldo virtual dalam bot**. Tidak ada hubungannya dengan uang sungguhan.

---

## Kebutuhan

| Wajib | Keterangan |
|---|---|
| **Node.js 20+** (disarankan 22/24) | Baileys 7 menolak Node yang lebih lama. Cek: `node -v` |
| **ffmpeg** (di `PATH`) | Konversi video/audio/GIF, stiker animasi, `.tomp3`, `.togif`, `.crop` |
| **yt-dlp** dan **gallery-dl** (di `PATH`) | Fitur unduh: `.dl .play .spotify .nnd` dan tautan platform. Tanpa keduanya unduhan gagal dengan galat `Command failed`. (`.sauce` tidak butuh keduanya, cukup `SAUCENAO_API_KEY`.) |
| **Python + pip** | Untuk memasang yt-dlp dan gallery-dl |
| Nomor WhatsApp untuk bot | Sebaiknya nomor khusus, bukan nomor pribadi utama (lihat [catatan penting](#keamanan--catatan-penting)) |

**Opsional:** [Ollama](https://ollama.com) (untuk `.ai` lokal), waifu2x-ncnn-vulkan atau Real-CUGAN (`.hd`), `rembg` (`.rembg`). Lihat [Gambar lokal & API cadangan](#gambar-lokal--api-cadangan).

---

## Instalasi cepat

```bash
# 1. Ambil kode dan pasang dependensi Node
git clone https://github.com/artallen-n/wa-virgobot.git
cd wa-virgobot
npm install

# 2. Pasang program pendukung (contoh)
pip install -U yt-dlp gallery-dl
#   ffmpeg: Windows `winget install Gyan.FFmpeg` · Debian/Ubuntu `sudo apt install ffmpeg` · macOS `brew install ffmpeg`
```

**3. Siapkan file peluncur** (berisi data pribadi, tidak ikut repo):

<details open>
<summary><b>Windows (platform utama)</b></summary>

```bat
copy start.example.bat start.bat
```

Buka `start.bat`, isi minimal:

```bat
set "BOT_NUMBER=628xxxxxxxxxx"
set "OWNER=628xxxxxxxxxx"
```

Jalankan dengan klik dua kali `start.bat`. File ini memanggil `batas-ram.ps1` yang memasang batas RAM/CPU lalu menyalakan bot.

</details>

<details>
<summary><b>Linux / macOS (opsional)</b></summary>

Bot ini dibuat untuk Windows, tetapi tersedia `start.example.sh` kalau kamu ingin memasangnya di Linux/macOS.

```bash
cp start.example.sh start.sh
chmod +x start.sh
# edit start.sh: isi BOT_NUMBER dan OWNER
./start.sh
```

Catatan: batas RAM/CPU (`ram_maks_gb`, `cpu_maks_persen`) hanya berlaku di Windows lewat `batas-ram.ps1`, jadi tidak aktif di jalur ini.

</details>

Alternatif cepat tanpa file peluncur: `npm start` menjalankan `node virgobot.js` langsung. Jalur ini **tidak** memasang batas RAM/CPU Windows karena itu hanya dilakukan `batas-ram.ps1`; variabel `BOT_NUMBER` dan `OWNER` tetap wajib diisi.

**4. Login WhatsApp.** Saat pertama kali jalan, bot menanyakan cara login:

- **1 = kode pairing:** di WhatsApp nomor bot buka **Perangkat tertaut → Tautkan perangkat → Tautkan dengan nomor telepon**, lalu masukkan kode 8 digit.
- **2 = QR code:** scan lewat **Tautkan perangkat**.
- Ingin melewati pertanyaan? Isi env `LOGIN_MODE=qr` atau `LOGIN_MODE=kode`.

Sesi login disimpan di folder `auth/`. **Jangan di-commit atau dibagikan.** Siapa pun yang punya folder itu bisa memakai bot kamu.

**Menghentikan bot:** `Ctrl+C` atau tutup jendelanya.

---

## Memakai bot di WhatsApp

1. **Di grup:** owner mengetik `.aktif` agar bot merespons di grup itu (`.nonaktif` untuk mematikan). Di chat pribadi bot langsung merespons.
   - **Tanpa masuk grup:** owner asli mengetik `.listgrup` (atau `.aktif` tanpa nomor) di chat pribadi untuk melihat semua grup yang diikuti bot (✅ aktif, ▫️ belum), lalu `.aktif 1,3` atau `.nonaktif 2`. Nomor mengikuti daftar terakhir yang ditampilkan (`.listgrup`, `.aktif`, atau `.listbc`); setelah bot restart, tampilkan daftarnya lagi. Daftar hanya muncul di chat owner dengan bot atau chat bot dengan dirinya sendiri. Menonaktifkan grup membatalkan game bertaruhan yang berjalan di sana dan mengembalikan taruhannya.
   - **Keluar dari grup lewat daftar:** owner asli mengetik `.keluardarigrup <nomor>` di chat pribadi (nomor dari daftar terakhir) agar bot keluar dari grup itu. Grup yang masih aktif tetap tercantum di daftar (✅, diberi tanda bot sudah keluar) walau bot sudah keluar; entri baru hilang setelah group tersebut di-`.nonaktif`. Permainan bertaruhan yang berjalan di grup itu dibatalkan dan taruhannya dikembalikan.
2. Ketik **`.menu`** untuk melihat semua fitur.
3. **Fitur ekonomi dan game** butuh akun: ketik **`.daftar`** dulu.
4. **Perintah khusus owner** (kategori pengaturan) hanya jalan untuk nomor yang kamu isi di `OWNER`, ditambah owner uji yang ditambahkan lewat `.testowner`.
5. Banyak perintah media bekerja dengan **mengirim atau membalas** gambar/video/stiker, misalnya balas gambar dengan `.s` untuk jadi stiker.
6. **Menghapus pesan bot:** balas pesan lalu ketik `.del`.
   - **Owner** dan **admin grup** boleh menghapus pesan apa pun di grup itu. Untuk pesan orang lain, **bot harus admin grup**.
   - **Peminta** hasil unduhan, `.play`, `.spotify`, `.pin`, `.pixiv`, `.sauce`, `.crop`, `.hd`, atau `.rembg` boleh menghapus hasil miliknya sendiri.
   - Di chat pribadi hanya pesan bot yang bisa dihapus. Catatan peminta hanya disimpan di memori, jadi hilang saat bot restart.
7. **Mode privat (`.privatebot on`)** membuat bot hanya membalas owner, di grup maupun chat pribadi. Karena permainan yang sedang berjalan butuh jawaban pemain, `.suit`, `.ttt`, `.bj`, dan tantangan `.fc` yang belum selesai **dibatalkan dan taruhannya dikembalikan** saat mode privat dinyalakan.
8. **Hapus data pemain (khusus owner):** `.deluser <nomor/@tag>` (atau balas pesannya) menghapus **seluruh** data satu pemain: `user.json`, `dataplayerjudol.json`, `inves.json`, `fx.json`, `fumo.json`, `limit_harian.json`, `afk.json`, serta membatalkan permainan/taruhan aktifnya dan mengembalikan taruhan lawan. `.resetall` (khusus **owner asli**; owner sementara `.testowner` ditolak) menghapus **semua** data pemain seperti bot baru. File global `config.json`, `ai_config.json`, dan `status.json` tidak disentuh.

### Lempar koin `.fc` (alias `.flip` `.koin` `.flipcoin`)

| Ketik | Yang terjadi | Perlu `.daftar`? |
|---|---|---|
| `.fc` | Lempar koin biasa (Kepala/Ekor), langsung keluar hasilnya. Bisa di grup maupun chat pribadi | **Tidak** |
| `.fc @user` | Tantangan **gratis**: tanpa taruhan dan tanpa hadiah. Lawan harus menjawab `.fc terima` atau `.fc tolak` | **Tidak** (penantang maupun lawan) |
| `.fc @user 5000` | Tantangan **bertaruh** Rp5.000 per orang. Lawan harus menjawab `.fc terima` atau `.fc tolak` | **Ya**, kedua pemain |
| `.fc terima` / `.fc tolak` | Jawaban orang yang ditantang (batas 60 detik) | Mengikuti mode tantangannya |
| `.fc batal` | Penantang membatalkan | Mengikuti mode tantangannya |

- Tantangan (gratis maupun bertaruh) hanya di grup, dan koin baru dilempar setelah lawan mengetik `.fc terima`. Tanpa jawaban dalam 60 detik tantangan hangus.
- Penantang selalu **Kepala**, lawan **Ekor**.
- **Gratis:** semua boleh main, tidak perlu `.daftar` karena tidak ada wallet yang disentuh. Pemain yang belum daftar pun bisa menantang dan menerima.
- **Bertaruh:** minimal Rp1.000, kedua pemain harus `.daftar` dan tanpa utang pinjol aktif. Pemenang membawa pot (2× taruhan). Saldo lawan tidak terpotong sebelum ia menerima. Bila ditolak, hangus, atau dibatalkan, taruhan dikembalikan.
- **Satu tantangan per orang** pada satu waktu (gratis dan bertaruh dihitung sama), jadi seseorang tidak bisa ditantang atau menantang dua kali sekaligus. Ini tetap berlaku bila peringatan bansos sempat menunda tantangan bertaruh: setelah kamu menyetujuinya, semua pengecekan diulang dan tantangan ditolak bila saat itu kamu atau lawanmu sudah punya tantangan lain.
- Lawan juga bisa dipilih dengan membalas pesannya (`.fc 5000`) atau menulis nomornya (`.fc 628xxx 5000`), khusus mode bertaruh. Membalas pesan dengan `.fc` saja tetap lempar koin biasa.
- Hasil koin sudah ditentukan lebih dulu, lalu bot menampilkan animasi koin berputar singkat sebelum hasil final muncul (berlaku untuk `.fc` biasa dan `.fc terima`).

### Stiker Telegram `.tg` dan `.tgzip` (alias `.tgzip`: `.tgz` `.tgdl`; `.tgfps` untuk `.tgsetfps`)

Ubah pack stiker Telegram jadi **sticker pack WhatsApp** (`.tg`, satu pack per batch), atau unduh isi aslinya sebagai ZIP (`.tgzip`, alias `.tgz` `.tgdl`). Isi dulu env `TELEGRAM_BOT_TOKEN` (token bot dari @BotFather) di `start.bat`/`start.sh`, lalu restart bot.

| Ketik | Yang terjadi |
|---|---|
| `.tg https://t.me/addstickers/NamaPack` | Ubah batch **1** (stiker ke-1 s.d. ke-30) jadi 1 sticker pack WhatsApp dengan nama pack & author global dari `.setpack`/`.setauthor` |
| `.tg NamaPack 1 default` | Ubah batch 1, nama pack ikut judul pack Telegram (author tetap dari `.setauthor`) |
| `.tg NamaPack 2 Lucu\|Budi` | Ubah batch 2 (stiker ke-31 s.d. ke-60) dengan nama pack/author khusus |
| `.tg NamaPack 4` | Ubah batch 4 (stiker ke-91 s.d. ke-120, untuk pack berisi 120 stiker) |
| `.tgzip https://t.me/addstickers/NamaPack` | Unduh **semua** stiker asli pack (`.webp` statis, `.webm` animasi, `.tgs` Lottie) sebagai satu file ZIP, tanpa diubah |

- Argumen pertama `.tg`/`.tgzip` boleh link `t.me/addstickers/<nama>`, `https://telegram.me/addstickers/<nama>`, atau slug pack saja.
- `.tg` **selalu** mengubah ke stiker WhatsApp (tanpa argumen batch = batch 1); untuk unduh ZIP pakai perintah terpisah `.tgzip <link|nama pack>`.
- Batch berukuran 30 stiker dan mencakup semua stiker pack: batch 1 = 1-30, batch 2 = 31-60, batch 3 = 61-90, dst. (mis. pack 120 stiker = 4 batch). Nomor batch boleh diletakkan di awal atau akhir argumen nama pack.
- Penamaan EXIF: tanpa argumen nama = pakai nama pack & author global (`config.json`, diatur lewat `.setpack`/`.setauthor`); `default` = nama pack mengikuti judul pack Telegram (author tetap global); `<pack>\|<author>` = nama pack dan author khusus (keduanya wajib diisi).
- Hasil tiap batch dikirim sebagai **satu sticker pack** (pesan pack yang bisa dibuka lalu disimpan), bukan stiker satu per satu. Butuh Baileys 7.2+ dan `sharp` (keduanya sudah ada di `package.json`; jalankan `npm install` setelah pembaruan). Gambar yang persis sama dalam satu batch dilewati (Baileys menolak pack berisi stiker kembar). Bila pengiriman pack gagal, bot otomatis kembali mengirim stiker satu per satu dan ringkasan menyebutnya.
- Setelah proses batch selesai, bot mengirim pesan ringkasan (jumlah terkirim/gagal/dilewati/kembar) dan petunjuk batch berikutnya bila masih ada.
- Stiker statis dan animasi didukung; **transparansi dipertahankan**, dan setiap frame animasi WebP diberi bit *no-blend* supaya tidak ada bekas frame lama (ghosting). Ukuran akhir mengikuti batas stiker bot (990 KB).
- FPS animasi hasil `.tg` diatur owner lewat `.tgsetfps <1-30>` (bawaan 20, disimpan di `config.json: tgFps`; terpisah dari `.setfps` yang batasnya 20).
- **`.tgs` (Lottie)** belum bisa dirender jadi stiker WhatsApp; saat konversi file `.tgs` dilewati dan dilaporkan di ringkasan batch (di `.tgzip` file aslinya tetap ikut).
- Link Telegram di `.tg`/`.tgzip` tidak dihapus `.antilink`.

### Bansos mingguan `.bansos`

`.bansos` (perlu `.daftar`) mengklaim bansos yang bisa diambil **sekali tiap 7 hari** (dunia nyata). Pemain yang sudah meninggal atau tercatat pernah main `.slot` tidak bisa klaim.

- Pemerintah mengumumkan **Rp800.000**, tetapi yang benar-benar masuk ke wallet **Rp100.000**; balasan menampilkan keduanya (`Dana yang sampai ke wallet`).
- Setelah klaim, balasan menyebut kapan bansos berikutnya. Kalau belum waktunya, bot membalas sisa waktunya, mis. `Bansos berikutnya: 6 hari 23 jam lagi`.
- Nominal dan jeda bisa diatur di `pengaturan.ini` bagian `[bansos]`: `bansos_klaim_nominal`, `bansos_diumumkan`, `bansos_cooldown_hari` (bawaan 100000, 800000, 7).

### Copet `.copet`

`.copet @user` (atau `.copet <nomor>`, atau reply pesan orangnya lalu `.copet`) mencuri sebagian **wallet** orang lain. Pencopet dan korban harus terdaftar (`.daftar`) dan masih hidup.

- Bawaan: peluang berhasil **25%**, yang diambil **10%** dari wallet korban, jeda **5 jam** sesudah setiap aksi (berhasil maupun gagal).
- Kalimat hasilnya diacak dari 20 variasi untuk berhasil dan 20 untuk gagal.
- Gagal = tidak ada yang berpindah, tetapi jeda tetap berjalan. Dompet korban yang kosong ditolak tanpa memakai jeda.
- **Item XP** (di `.toko jimat`, sekali pakai): `.pakai giok` (Kertas Giok Dwi-Napas, Rp100.000) menggandakan XP level selama 1 jam, lalu jeda 5 jam; `.pakai embun` / `inti` / `kristal` memberi XP langsung: Embun Lingqi 20 XP (Rp15.000), Inti Qi Padat 100 XP (Rp65.000), Kristal Napas Langit 500 XP (Rp300.000). Item XP ikut digandakan saat Giok aktif.
- **Jimat** (beli di `.toko`, sekali pakai): `.pakai jimat` menggagalkan 1 copet ke kamu (bisa dipakai lagi setelah 5 jam); `.pakai jimat penjahat` menambah 8% peluang pada 1 `.copet` kamu.
- Yang bisa dicopet hanya **wallet**. Uang di tabungan dan deposito `.bank` aman.
- Jumlah curian dibatasi ruang wallet pencopet (batas saldo), jadi korban tidak rugi lebih dari yang masuk.
- Atur di `pengaturan.ini` bagian `[copet]`: `copet_peluang`, `copet_persen`, `copet_cooldown_jam` (bawaan 25, 10, 5; desimal boleh).

`.topsultan` (alias `.topwallet` / `.terkaya`) dan `.topbottom` (alias `.topgembel` / `.termiskin`) kini mengurutkan **total uang = wallet + tabungan + deposito**. Uang di `.inves` dan `.fx` tidak dihitung.

### Bank `.bank`

`.bank` (perlu `.daftar`) berisi tabungan, deposito berjangka, dan pinjaman bank. Semua bunga dihitung dari waktu (tanpa timer) dan dibayarkan saat perintah bank atau `.wallet` dipakai.

| Ketik | Fungsi |
|---|---|
| `.bank` / `.bank info` | Cek tabungan, deposito, dan pinjaman bank |
| `.bank simpan <jumlah\|all>` | Setor ke tabungan (min Rp10.000, batas bawaan **Rp2.000.000.000**, bisa dinaikkan lewat `bank_tabungan_maks`), bunga kecil **0,05%/hari**, bisa ditarik kapan saja |
| `.bank tarik <jumlah\|all>` | Tarik tabungan ke wallet |
| `.bank deposito <jumlah> [7\|30]` | Buka deposito terkunci (min Rp50.000, maks bawaan **Rp1.000.000.000** (`bank_deposito_maks`), tenor bawaan 30 hari): bunga **1%** untuk 7 hari atau **5%** untuk 30 hari; hanya satu deposito aktif |
| `.bank cair` | Cairkan deposito yang sudah jatuh tempo (pokok + bunga masuk wallet) |
| `.bank cair paksa` | Cairkan deposito lebih awal: bunga hangus, kena denda **5% dari pokok**, lalu deposito tidak bisa dibuka lagi selama **7 hari** |
| `.bank pinjam <jumlah\|all>` | Pinjaman bank: limit mulai Rp100.000 hingga Rp2.000.000 per level, biaya admin **2%** dipotong di muka, bunga **0,5%/hari** dari pokok (mentok di hari ke-30), tempo **7 hari** |
| `.bank bayar <jumlah\|all>` | Bayar pinjaman bank; lunas tepat waktu menaikkan limit (maks level 5), telat menurunkan limit (min level 1) |

- Pinjaman bank lebih ringan dari `.pinjol` (bunga 20%/hari): kalau lewat jatuh tempo hanya ada **satu kali auto-debet** dari wallet (sebesar saldo yang ada), tanpa penagih dan tanpa blokir transfer. Bunga tetap berjalan sampai hari ke-30.
- Satu pinjaman aktif pada satu waktu; lunasi dulu sebelum meminjam lagi. `.wallet` menampilkan ringkasan tabungan, deposito, tagihan, dan masa blokir deposito bila ada.
- Pencairan deposito (normal maupun paksa) masuk langsung ke wallet, bukan ke tabungan; kalau wallet sudah mencapai batas maksimum, pencairan ditolak dan deposito tetap utuh.
- Pemain yang sudah meninggal tidak bisa menabung, membuka deposito, meminjam, atau membayar pinjaman; tabungan/deposito lama tetap bisa ditarik/dicairkan.

### Iseng `.kiss`, `.pat`, `.colek`

Bercanda dengan GIF anime: `.kiss @user` (mencium), `.pat @user` (mengelus kepala), `.colek @user` (mencolek). Hanya di grup yang sudah `.aktif` dan **diaktifkan dulu** oleh admin grup atau owner dengan `.iseng on` (matikan dengan `.iseng off`; tanpa argumen = status). Bawaan nonaktif per grup. Tanpa `.daftar`, tanpa wallet.

- Target bisa ditag, di-reply, atau ditulis nomornya. Tidak bisa ke diri sendiri atau ke bot.
- **GIF:** bawaannya diambil dari layanan pihak ketiga (`nekos.best`, cadangan `waifu.pics`), lalu cadangan folder lokal `aset/gif/kiss/`, `aset/gif/pat/`, `aset/gif/colek/` (isi `.gif` atau `.mp4`). Urutan bisa dibalik lewat `pengaturan.ini` bagian `[iseng]`: `iseng_gif_sumber = api` (bawaan, pihak ketiga dulu) atau `lokal` (folder lokal dulu, pihak ketiga cadangan). Folder `aset/gif/` tidak ikut repo.
- **Balas "back":** target bisa me-reply pesan bot dengan `.pat back` (atau `.kiss back` / `.colek back` sesuai aksinya) untuk membalas dengan peran ditukar. Berlaku `iseng_back_menit` (bawaan 10 menit) dan sekali pakai.
- Jeda antar perintah iseng per pengirim: `iseng_cooldown_detik` (bawaan 5 detik).

### Anti spam `.antispam`

Di **grup**, admin grup atau owner mengetik **`.antispam on`** di grup (matikan dengan `.antispam off`; tanpa argumen = status + aturan yang sedang berlaku). Bawaan **nonaktif** per grup. Bot harus **admin grup** supaya bisa mengeluarkan pelaku.

- **Yang dianggap spam:** pesan yang **sama** (teks yang sama, besar/kecil huruf dan spasi berlebih diabaikan; atau stiker/gambar/video/audio yang sama) dari satu orang di satu grup lebih dari **3 kali dalam 10 detik**. Jadi pesan yang sama ke-4 dalam 10 detik sudah dihitung spam.
- **Bertahap:** pesan spam pertama dan kedua dibalas **peringatan** (`Peringatan 1/2`, `2/2`, orangnya di-tag). Pesan spam ketiga dan keempat didiamkan. Pesan spam **kelima** membuat orang itu **dikeluarkan** dari grup.
- **Yang tidak pernah dihitung:** admin grup, owner, dan bot sendiri. Reaksi tidak dihitung. Pesan berisi link di grup yang `.antilink`-nya aktif sudah dihapus lebih dulu oleh antilink, jadi tidak ikut dihitung.
- Hitungan pelanggaran kembali ke 0 kalau orang itu tidak spam lagi selama 10 menit.
- Semua angka di atas bisa diatur di `pengaturan.ini` bagian `[antispam]` (restart bot setelah mengubah):

| Kunci | Bawaan | Arti |
|---|---|---|
| `antispam_batas_sama` | 3 | pesan yang sama boleh dikirim sebanyak ini dalam jendela waktu; yang berikutnya dihitung spam |
| `antispam_jendela_detik` | 10 | panjang jendela waktu (detik) |
| `antispam_warn_kali` | 2 | jumlah pesan peringatan sebelum kick (0 = tanpa peringatan) |
| `antispam_kick_pesan` | 5 | pelanggaran spam ke berapa yang memicu kick (grup) / blokir kontak (chat pribadi) |
| `antispam_reset_menit` | 10 | hitungan pelanggaran direset bila tidak spam lagi selama ini (menit) |

**Di chat pribadi (khusus owner).** Owner bisa mengetik **`.antispam on`** di chat pribadi dengan bot (`.antispam off` untuk mematikan; tanpa argumen = status + aturan). Satu setelan ini berlaku untuk **semua chat pribadi** dengan bot, bukan per orang/percakapan. Mekanismenya sama seperti di grup (ambang pesan sama, peringatan, reset, angka di `[antispam]`), bedanya bukan dikeluarkan melainkan **kontak pengirim diblokir oleh bot**:

- Pesan yang sama berulang → peringatan (`Peringatan 1/2`, `2/2`, tanpa tag) → pelanggaran berikutnya didiamkan → pada pelanggaran ke-`antispam_kick_pesan` bot mengirim pemberitahuan lalu **memblokir kontak** itu di WhatsApp. Setelah diblokir, pesannya tidak masuk lagi ke bot.
- Owner tidak pernah dihitung. Chat pribadi yang sedang diabaikan (whitelist `.whitelist` atau mode privat `.privatebot`) tidak sampai ke penghitung ini.
- Kontak yang sudah terlanjur diblokir **tidak dibuka otomatis** oleh `.antispam off`; buka manual dari WhatsApp (Info kontak → Blokir → Buka blokir). Setelan disimpan di `config.json` (`antiSpamPribadi`).

### Bungkam `.bungkam` / `.unbungkam` / `.listbungkam`

Hukuman untuk anggota yang mengganggu: **semua pesan** orang yang dibungkam di grup itu **dihapus otomatis oleh bot** (teks, stiker, gambar, dan perintahnya pun tidak diproses). Khusus **admin grup** dan owner, hanya di grup yang sudah `.aktif`. Bot harus **admin grup** supaya bisa menghapus pesan orang lain.

| Ketik | Fungsi |
|---|---|
| `.bungkam @user` | bungkam orang yang di-tag (bisa juga **balas pesannya** dengan `.bungkam`, atau tulis nomornya) |
| `.unbungkam @user` | cabut bungkam (juga bisa dengan reply atau nomor) |
| `.listbungkam` | daftar yang sedang dibungkam di grup ini |

- Admin grup, owner, dan bot sendiri **tidak bisa dibungkam**. Kalau orang yang dibungkam kemudian dijadikan admin, pesannya tidak lagi dihapus.
- Berlaku **per grup** dan **permanen** sampai dicabut (tetap ada setelah bot restart; disimpan di `config.json`). Menonaktifkan bot di grup dengan `.nonaktif` tidak menghapus daftarnya.
- Yang dihapus adalah pesan baru yang masuk setelah bungkam; pesan lama tidak disentuh.

### Foto profil bot `.setppbot` (owner)

`.setppbot` (alias `.setbotpp`) mengganti **foto profil bot sendiri**: kirim gambar dengan caption `.setppbot`, atau balas gambar dengan `.setppbot`. Gambar yang bukan persegi dipotong dari **tengah**. Hanya gambar (video tidak bisa) dan hanya owner.

### Suit `.suit` (alias `.rps` `.suten`)

| Ketik | Yang terjadi | Perlu `.daftar`? |
|---|---|---|
| `.suit @user` | Tantangan **gratis**: tanpa taruhan dan tanpa hadiah | **Tidak** |
| `.suit @user 5000` | Tantangan **bertaruh** Rp5.000 per orang (minimal Rp1.000) | **Ya**, kedua pemain |
| `.suit @user all` | **All-in**: taruhannya **seluruh wallet penantang**. Lawan harus punya saldo minimal sebesar itu | **Ya**, kedua pemain |
| `.suit terima` / `.suit tolak` | Jawaban orang yang ditantang (batas 60 detik) | Mengikuti mode tantangannya |

- Lawan bisa dipilih lewat tag, dengan membalas pesannya (`.suit all`, `.suit 5000`), atau menulis nomornya (`.suit 628xxx all`).
- Setelah diterima, bot mengirim pilihan batu/gunting/kertas ke **chat pribadi** masing-masing supaya tidak terlihat lawan. Pilihan atau `nyerah` boleh dikirim lewat chat pribadi walau whitelist aktif.
- **All-in:** jumlahnya dihitung saat perintah diketik, setelah auto-debet pinjol. Pemain dengan utang pinjol aktif tetap tidak bisa bertaruh, wallet kosong atau di bawah Rp1.000 ditolak, dan tantangan ditolak sebelum ada saldo yang terkunci bila lawan tidak mampu menyamai jumlahnya. Menang membawa pot (2× taruhan), seri mengembalikan taruhan, menyerah atau tidak memilih = kalah.

### Hadiah harian `.daily` dan streak

`.daily` (alias `.harian`, perlu `.daftar`) memberi **Rp60.000 + XP** tiap 24 jam. Klaim rutin membentuk streak, dan XP-nya naik:

| Streak (hari) | 1 | 2 | 3 | 4 | 5 | 6 | 7 dan seterusnya |
|---|---|---|---|---|---|---|---|
| XP | 50 | 60 | 70 | 80 | 90 | 100 | 110 |

- Setelah klaim, kamu bisa klaim lagi 24 jam kemudian. Agar streak lanjut, klaim **sebelum 48 jam** sejak klaim terakhir; lewat dari itu streak kembali ke 1.
- Uang hadiahnya tetap Rp60.000; yang naik hanya XP. Kalau XP-nya membuatmu naik level, hadiah level-up ikut masuk wallet.
- Streak yang sedang berjalan tampil di `.profile` (`🔥 Streak Daily`); kalau sudah hangus tampil 0 hari.
- Pemain sudahmati tidak bisa klaim, dan baris streak tidak tampil di profilnya.

### Skin profil `.tokoskin`

| Perintah | Guna |
|---|---|
| `.tokoskin` (alias `.skin` `.skinshop`) | pilih kategori: skin profil atau skin RPG (_coming soon_) |
| `.tokoskin profil` | daftar skin profil dan harganya |
| `.skinpreview <nama>` (alias `.previewskin` `.lihatskin` `.cekskin`) | contoh tampilan skin dengan foto & nama bot |
| `.beliskin <nama>` (alias `.buyskin`) | beli skin, sekali bayar dan permanen |
| `.setskin <nama>` (alias `.pakaiskin` `.gantiskin`) | pakai skin yang sudah dibeli |
| `.setskin dark v2` | varian kedua skin Dark Mode, tata letak kotak-kotak (otomatis didapat bersama skin Dark Mode; contoh: `.skinpreview dark v2`) |
| `.setskin undead v2` | varian kedua skin Undead, layar status gelap bergaya souls-like (otomatis didapat bersama skin Undead; contoh: `.skinpreview undead v2`) |
| `.setskin undead v2 eng` | Undead v2 versi Inggris (ikut kepemilikan skin Undead) |
| `.setskin natal v2` | varian kedua skin Natal (otomatis didapat bersama skin Natal; contoh: `.skinpreview natal v2`) |
| `.setskin cv` | skin CV Lamaran Kerja (gratis, A4 potret). **Menampilkan nomor HP**, termasuk saat orang lain melihat profilmu |
| `.setskin medsos` | skin Medsos: profil media sosial di browser (Rp150.000.000). Kirim/reply gambar dengan perintah ini untuk mengganti gambar postingan; ketik lagi tanpa gambar saat skin ini dipakai untuk kembali ke postingan bawaan |
| `.setskin default` | kembali ke tampilan bawaan |

Skin yang tersedia: **Dark Mode** (`dark`, gratis), **KTP** (`ktp`, Rp200.000.000), **Kasino** (`kasino`, Rp250.000.000, wajib punya medali Gambler), **Undead** (`undead`, Rp200.000.000, wajib punya medali The Zombie), **Passport** (`passport`, Rp250.000.000, wajib punya medali Traveler), dan **Natal** (`natal`, gratis, limited: hanya bisa diambil di bulan Desember lewat `.beliskin natal`, setelah itu tetap milikmu). Ada juga **Rasi** (`rasi`, Rp100.000, simpel bergaya `.ping`) dan **Trader** (`trader`, Rp250.000.000, wajib punya medali FX Warrior), serta **Torii** (`torii`, Rp50.000, tema kartu `.rpg`). Dua lagi: **Terminal** (`terminal`, Rp300.000.000, layar command line dengan foto jadi ASCII art) dan **Retro OS** (`retro`, Rp200.000.000, jendela akhir 90-an dengan bevel abu-abu). Keduanya otomatis termasuk versi bahasa Inggris: `.setskin terminal eng` atau `.setskin retro eng`. Daftar di toko diurutkan dari yang termurah. Syarat medali dicek saat membeli; skin yang sudah dibeli tetap milikmu. Harga bisa diubah lewat `skin_harga_<nama>` di `pengaturan.ini`. Tiap skin punya varian almarhum. Perlu `.daftar`; pemain sudahmati tidak bisa membeli tetapi tetap bisa ganti skin. `.resetakun` ikut menghapus skin yang sudah dibeli. Ada juga **Spreadsheet** (`spreadsheet`, alias `excel`, Rp100.000): profil berbentuk lembar kerja berisi tabel data. Lalu **Necromancer** (`necromancer`, alias `necro`, Rp100.000.000, wajib punya medali Necromancer). Terbaru **Judol** (`judol`, alias `gacor` `maxwin` `rungkad` `jabar`, gratis, wajib punya medali Pure Jabar Bloodline tingkat I ke atas): parodi situs gacor lokal rasa Jawa Barat; almarhum tampil **RUNGKAD**. Ada juga **Adventurer Guild** (`guild`, alias `adventurer` `petualang`, Rp150.000.000): kartu anggota guild dengan rank F–S menurut level; almarhum tampil **GUGUR**. Lalu **SIM** (`sim`, Rp200.000.000): parodi "Surat Izin Main", golongan menurut level; almarhum tampil **SIM DICABUT**.

### Medali `.medali`

`.medali` menampilkan medali/achievement yang sudah kamu dapat beserta cara mendapatkannya. Aktifkan atau sembunyikan baris medali di profil dengan `.medali on` / `.medali off` (bawaan aktif). Atur medali mana yang tampil paling depan di `.profile` (teks maupun semua skin kartu) dengan `.medali urutan <nama, nama, ...>`, mis. `.medali urutan Necromancer, FX Warrior, The Zombie`; hanya medali yang sedang kamu miliki yang bisa dipilih, nama tidak peka huruf besar/kecil dan tingkat (I–V) boleh dihilangkan, sisanya mengikuti urutan biasa. `.medali urutan` tanpa nama menampilkan pilihanmu sekarang, `.medali urutan reset` mengembalikan ke bawaan. Ada 22 keluarga medali, sebagian bertingkat I–V (mis. Pure Jabar Bloodline, The Lucky Fate Gambler, Old Money, Streak Warrior, Pendaki Level, Tukang Tobat, Sultan, Necromancer, Bos Daget). Bos Daget I–V naik menurut total uang (jumlah × kuota) semua daget yang kamu buat: Rp100 ribu / Rp1 juta / Rp10 juta / Rp100 juta / Rp1 miliar. Selain itu ada medali Dermawan (transfer pertama kali). Daftar medali yang belum didapat bersifat rahasia; hanya owner yang melihat daftar lengkapnya di `.medali`. Medali yang syaratnya berupa data pemain bersifat dinamis: tingkatnya dihitung ulang dari data terkini, jadi bisa naik, turun, atau hilang bila syaratnya tidak lagi terpenuhi (mis. Pure Jabar Bloodline sesuai jumlah slot, Old Money sesuai tabungan bank, Sultan sesuai wallet, Pendaki Level sesuai level, Streak Warrior setelah streak putus, King of Galbay setelah lunas, Administrator setelah diunadmin). Medali event (pernah melakukan sesuatu) tetap dimiliki. Luck Catcher berubah menjadi Saksi Keajaiban bila Cahaya Musim Semi menang di `.balap`.

### Kuis `.tebakastronomi`, `.tebakanatomi`, `.tebakpribahasa`

Tiga kuis bank soal, hanya di grup yang sudah `.aktif`: **`.tebakastronomi`** (182 soal: planet, bulan, bintang, galaksi, rasi, fenomena, tokoh, wahana), **`.tebakanatomi`** (171 soal: tulang, otot, organ, saraf, indera, hormon, dan lainnya) dan **`.tebakpribahasa`** (101 pribahasa yang harus dilengkapi satu katanya).

- Ketik perintahnya lalu jawab langsung di chat tanpa perintah. Huruf besar/kecil, spasi, dan tanda baca tidak berpengaruh; banyak soal menerima nama lain (mis. `Mercury`, `Femur`).
- Waktu 60 detik, petunjuk tambahan (kategori/sistem tubuh atau arti pribahasa, jumlah huruf, huruf awal) di detik ke-30. Tambahkan `nyerah` untuk mengakhiri soal dan membuka jawabannya.
- Hadiah, batas per jam, dan aturan satu-kuis-per-grup sama seperti `.siapakahaku`.

### Kuis `.tebakhewan`

Kuis tebak hewan dengan **300 soal** dari empat level yang **dicampur** dalam satu perintah: Mudah (100), Jago (100), Sulit (50), dan Ekstrem (50). Level tampil di soal. Hanya di grup yang sudah `.aktif`.

- Ketik `.tebakhewan` lalu jawab langsung di chat tanpa perintah. Huruf besar/kecil, spasi, dan tanda baca tidak berpengaruh. Soal level Jago ke atas menerima nama Indonesia, Inggris, maupun nama ilmiah (mis. `Okapi`, `Axolotl`, `Riftia pachyptila`).
- Waktu 60 detik, petunjuk tambahan (jenis nama yang diterima, jumlah huruf, huruf awal) di detik ke-30. Tambahkan `nyerah` untuk mengakhiri soal dan membuka jawabannya (soal level Ekstrem menampilkan keterangan nama umum di jawaban).
- Hadiah, batas per jam, dan aturan satu-kuis-per-grup sama seperti `.tebakastronomi` dan kuis lain. Alias perintah: `.hewan`, `.fauna`.

### Kuis `.tebaktouhou`

Kuis seputar **Touhou Project** dengan **100 soal** dari lima level yang **dicampur** dalam satu perintah: Dasar (20), Sejarah game (20), Menengah (20), Lanjut (20), dan Old fandom & PC-98 (20). Level tampil di soal. Hanya di grup yang sudah `.aktif`.

- Ketik `.tebaktouhou` (alias `.tebaktohok`) lalu jawab langsung di chat tanpa perintah. Huruf besar/kecil, spasi, dan tanda baca tidak berpengaruh; jawaban menerima nama lengkap, nama pendek, maupun alias yang lazim (mis. `Reimu`, `EoSD`, `Ran Yakumo`).
- Waktu 60 detik, petunjuk tambahan (topik level, jumlah huruf, huruf awal) di detik ke-30. Tambahkan `nyerah` untuk mengakhiri soal dan membuka jawabannya.
- Hadiah, batas per jam, dan aturan satu-kuis-per-grup sama seperti `.tebakhewan` dan kuis lain.

### Kuis `.siapakahaku`

Kuis "Siapakah aku?" berisi 300 soal (tokoh, hewan, benda, profesi, tempat, dan lainnya). Hanya di grup yang sudah `.aktif`.

- Ketik `.siapakahaku`, lalu jawab langsung di chat tanpa perintah. Huruf besar/kecil, spasi, dan tanda baca tidak berpengaruh; banyak soal menerima jawaban singkat (mis. `einstein`).
- Waktu 60 detik, petunjuk tambahan (jumlah kata, huruf, huruf awal) di detik ke-30. `.siapakahaku nyerah` mengakhiri soal dan membuka jawabannya.
- Yang sudah `.daftar` mendapat Rp2.500 + 15 XP (maksimal 20 hadiah per jam). Yang belum daftar tetap boleh main dan menang, tanpa hadiah. Pemain sudahmati juga tanpa hadiah.
- Satu grup hanya bisa menjalankan satu kuis pada satu waktu.

### Jumlah soal tiap kuis

Bank soal tetap, diambil acak dan tidak berulang sebelum habis (kecuali `.family100`, yang mengundi survei acak tanpa mengulang dua kali berturut-turut):

| Kuis | Jumlah soal |
|---|---|
| `.tebakkata` | 441 kata |
| `.tebakbendera` | 197 bendera negara |
| `.tebaknegara` | 197 negara |
| `.tebakprovinsi` | 38 provinsi |
| `.tebaktokoh` | 226 tokoh |
| `.tebakunsur` | 118 unsur kimia |
| `.tebakastronomi` | 182 soal |
| `.tebakanatomi` | 171 soal |
| `.tebakpribahasa` | 101 pribahasa |
| `.tebakhewan` | 300 soal (Mudah 100, Jago 100, Sulit 50, Ekstrem 50) |
| `.tebaktouhou` | 100 soal (Dasar 20, Sejarah game 20, Menengah 20, Lanjut 20, Old fandom & PC-98 20) |
| `.siapakahaku` | 300 soal |
| `.cpns` | 110 soal (TWK 30, TIU 35, TKP 45) |
| `.family100` | 74 survei, tiap survei berisi beberapa jawaban |

`.math`, `.tebakangka`, dan `.deretangka` tidak memakai bank soal: soalnya dibuat acak saat dimainkan, jadi jumlahnya tidak terbatas. `.tebakkata` juga punya alias `.tebakkalimat` dan `.wordle`.

### Alat kecil: `.roll`, `.choose`, `.calc`, `.time`, `.hash`, `.base64`

Semua orang boleh memakainya di grup maupun chat pribadi, tanpa `.daftar` dan tanpa menyentuh wallet.

- **`.roll`** (alias `.dadu` `.dice`) melempar dadu. `.roll` = 1 dadu 6 sisi, `.roll 20` atau `.roll d20` = 1 dadu 20 sisi, `.roll 2d6` = dua dadu dijumlah, `.roll 3d10+5` = dengan modifier. Maksimal 20 dadu, 1.000 sisi, modifier ±100.000.
- **`.choose`** (alias `.pilih`) memilih satu secara acak dari 2 sampai 50 pilihan yang dipisah tanda `|`. Contoh: `.choose makan nasi|makan mie|puasa`.
- **`.calc`** (alias `.kalkulator`) menghitung aritmatika: `+ - * / ^ %` dan tanda kurung, mis. `.calc (12+8)*3/4`. `x` atau `×` = kali, `:` atau `÷` = bagi, `^` = pangkat, `%` = **sisa bagi** (bukan persen). Desimal pakai titik atau koma. Angka yang tampak seperti pemisah ribuan (`1.000`, `1,500`) ditolak karena artinya ambigu; tulis `1000` atau `1.5`. Tidak ada fungsi seperti `sqrt`.
- **`.time`** (alias `.waktu`) menampilkan tanggal dan jam sekarang di WIB, WITA, WIT, dan UTC, apa pun zona waktu komputer bot.
- **`.hash <teks>`** menghasilkan MD5, SHA-1, SHA-256, dan SHA-512 (hex) dari teks (UTF-8, maksimal 20.000 karakter). Bisa juga membalas pesan teks dengan `.hash`.
- **`.base64`** (alias `.b64`): `.base64 encode <teks>` mengubah teks jadi Base64 (maksimal 5.000 karakter), `.base64 decode <base64>` mengembalikannya (maksimal 8.000 karakter; mendukung Base64URL, padding `=` boleh hilang, hasilnya harus teks UTF-8, bukan data biner). Bisa juga membalas pesan teks. Di grup yang `.antilink`-nya aktif, hasil decode berisi link tidak ditampilkan kecuali oleh owner/admin.

### Pencarian Pixiv `.pixiv` dan sakelar `.nsfw`

- **`.pixiv <kata kunci>`** mengirim satu ilustrasi Pixiv acak (bisa juga link `https://www.pixiv.net/artworks/<id>`). Saat `.nsfw` nonaktif hanya ilustrasi aman (SFW) yang diambil; saat aktif, hasilnya **campuran acak SFW dan R-18** (R-18 membutuhkan env `PIXIV_COOKIE`).
- **Ugoira (animasi Pixiv)** dikenali otomatis baik lewat link maupun hasil pencarian, lalu dikirim sebagai video pendek berulang (MP4 Gif WhatsApp). Bot mengunduh zip frame ugoira dari Pixiv, menyusun ulang jeda tiap frame, dan merakitnya dengan `ffmpeg` (wajib ada di PATH). Ukuran zip/video dibatasi `video_maks_mb` di `pengaturan.ini` `[unduh]`; aturan `.nsfw` dan hasil AI tetap berlaku sama seperti ilustrasi biasa.
- **Hasil buatan AI disembunyikan secara bawaan**, baik di pencarian maupun lewat link. Bila ingin ditampilkan, ubah `pengaturan.ini` bagian `[gambar]`: `pixiv_tampilkan_ai = ya`, lalu restart bot. Link artwork AI ditolak selama setelan ini `tidak`.
- **`.nsfw on/off`** (tanpa argumen = status) mengatur konten dewasa untuk Pixiv, `.sauce`, `.danbooru`, `.gelbooru`, `.kodenuklir`:
  - Di **chat pribadi**, owner mengatur **bawaan bot** (dipakai chat pribadi dan grup yang belum diatur sendiri).
  - Di **grup**, **admin grup atau owner** mengatur khusus grup itu. Jadi grup A bisa aktif dan grup B nonaktif walaupun bawaannya sama.
  - Status `.nsfw` di grup menampilkan status grup itu dan bawaan bot.

### Pencarian booru `.danbooru` / `.gelbooru` dan `.kodenuklir` (NSFW)

- **`.danbooru <tag>`** dan **`.gelbooru <tag>`** mencari satu gambar acak dari Danbooru/Gelbooru. Bisa beberapa tag sekaligus, dipisah spasi atau koma, dan boleh menyebut rating (`rating:general`, `rating:sensitive`, `rating:questionable`, `rating:explicit`; singkatan `rating:g`/`s`/`q`/`e` juga diterima). Contoh: `.gelbooru 1girl,blue_archive,rating:general`. Isi kunci API di `start.bat`/`start.sh`: `DANBOORU_USERNAME` + `DANBOORU_API_KEY`, dan `GELBOORU_USER_ID` + `GELBOORU_API_KEY`.
- **Unduh dari link post:** `.danbooru <link>` dan `.gelbooru <link>` juga menerima link post, mis. `https://danbooru.donmai.us/posts/123` atau `https://gelbooru.com/index.php?page=post&s=view&id=123` (link dari situs lain ditolak dengan petunjuk perintah yang benar). Bot mengambil data post lewat API lalu mengunduh **gambar, video, atau GIF** dari post itu; GIF dikirim beranimasi dan video disesuaikan agar bisa diputar di WhatsApp. Aturannya sama seperti pencarian: tag yang dikecualikan di `booru_exclude_tag` ditolak, dan post berating dewasa hanya bisa diunduh bila `.nsfw` aktif untuk grup/chat itu — saat `.nsfw` nonaktif post dewasa ditolak sebelum media diunduh. Ukuran gambar/GIF dibatasi `foto_maks_mb`, video `video_maks_mb` (batas waktu unduh video mengikuti `unduh_timeout_menit`), dan media yang tidak didukung (mis. zip/swf) ditolak.
- **`.kodenuklir <kode>`** (alias **`.nhentai`**) mengirim gallery nhentai sebagai **PDF** (contoh: `.kodenuklir 177013`, boleh juga link `https://nhentai.net/g/177013/`). Isi env `NHENTAI_API_KEY` di `start.bat`/`start.sh`. Halaman diunduh paralel (bawaan 2 sekaligus, `nhentai_paralel`), tiap halaman otomatis dicoba ulang bergiliran ke semua server CDN dari nhentai; halaman JPEG yang sudah cukup kecil tidak diubah ulang dengan ffmpeg (lebih cepat). PDF hasilnya **disimpan di cache** (umur mengikuti cache bot, bawaan 60 menit): permintaan gallery yang sama berikutnya langsung dikirim tanpa mengunduh ulang halaman.
- **Konten dewasa memakai `.nsfw`** (lihat bagian `.pixiv` dan `.nsfw` di atas; bisa diatur per grup oleh admin grup/owner atau bawaan bot oleh owner): `.kodenuklir` menolak jalan bila `.nsfw` nonaktif di grup/chat itu. `.danbooru`/`.gelbooru` saat `.nsfw` nonaktif hanya bisa mencari rating aman (`rating:general`) dan hanya bisa mengunduh link post rating aman; meminta/mengunduh rating dewasa (`sensitive`/`questionable`/`explicit`) ditolak dan tanpa `.nsfw` hasil dewasa tidak ditampilkan. Hasil dewasa baru ditampilkan setelah `.nsfw` aktif.
- **Tag yang dikecualikan** diatur di `pengaturan.ini` bagian `[gambar]`: `booru_exclude_tag = loli,shota,scat` (pisah koma, kosongkan untuk menonaktifkan). Tag itu dibuang dari hasil `.danbooru`/`.gelbooru`; gallery `.kodenuklir` yang memuat salah satunya ditolak. Restart bot setelah mengubah.
- **Koneksi lambat/putus:** tiap permintaan API dan gambar `.danbooru`/`.gelbooru` otomatis dicoba ulang (hingga 4 kali) memakai ulang koneksi (keep-alive) dan memutus koneksi yang macet; gambar berukuran besar diunduh sebagai beberapa potongan paralel (HTTP Range). Bila gambar asli lebih dari 2 MB atau gagal/lambat lebih dari 18 detik, bot memakai versi sampel/preview (`sample_url` Gelbooru / `large_file_url` Danbooru) yang lebih ringan supaya tetap terkirim cepat. Batas waktu total tetap mengikuti `booru_timeout_detik`.
- **Batas waktu & kecepatan** bisa diatur bila internet lambat, di `pengaturan.ini` `[gambar]`: `booru_timeout_detik` (bawaan 30, berlaku untuk cari data dan unduh gambar `.danbooru`/`.gelbooru`), `nhentai_timeout_detik` (bawaan 30, total waktu satu halaman `.kodenuklir`; percobaan yang menggantung diputus 6-12 detik lalu pindah server) dan `nhentai_paralel` (bawaan 2, rentang 1-8, jumlah halaman yang diunduh bersamaan; di internet lambat 2 paling stabil). Rentang 5-600 detik; restart bot setelah mengubah. Total satu perintah `.kodenuklir` tetap dibatasi `timeout_tugas_menit` di `[antrean]` (naikkan, mis. 20, untuk gallery besar yang lambat).

### Penerjemah `.translate` (alias `.tr` `.terjemah` `.terjemahkan`)

```text
.translate indonesia|inggris :: aku lapar
.translate auto|jepang :: good morning
.translate inggris|indonesia          (sambil reply pesan yang mau diterjemahkan)
```

Bot bertanya dulu: balas pesannya dengan **1 = translate AI** atau **2 = translate biasa** (berlaku 1 menit).

- **Jatah AI:** 5 kali per hari untuk member (`limit_translate_ai_harian`), terpisah dari jatah `.ai`. Owner tanpa batas. Jatah hanya terpakai bila AI benar-benar menjawab.
- **Langsung translate biasa tanpa pilihan** bila jatah habis (atau diset 0), belum `.daftar`, atau AI tidak disiapkan (`ai_lokal = tidak` dan API cadangan kosong).
- **AI gagal atau sedang dipakai** `.ai`/orang lain: otomatis dialihkan ke translate biasa, jatah tidak berkurang.
- Translate AI memakai model `.ai` (`.aimodel`) dan API cadangan yang sama. Model kecil seperti `gemma3:1b` hasilnya bisa kurang akurat.
- Translate biasa memakai Google Translate (endpoint tidak resmi, tanpa kunci), cadangannya MyMemory untuk teks pendek. **Teksnya dikirim ke layanan tersebut.**
- Bahasa: Indonesia, Inggris, Melayu, Jawa, Sunda, Jepang, Korea, Mandarin, Thailand, Vietnam, Filipina, Hindi, Arab, Turki, Rusia, Jerman, Prancis, Spanyol, Portugis, Italia, Belanda (nama atau kode `id`, `en`, `ja`, ...). Bahasa asal boleh `auto`.

### Perbaiki teks `.perbaiki` (alias `.grammar` `.gramatikal` `.koreksi`)

```text
.perbaiki aku pergi ke pasar kemarin dan membeli apel
.perbaiki                                  (sambil reply pesan yang mau diperbaiki)
```

- AI memperbaiki **tata bahasa, ejaan, tanda baca, dan pilihan kata**. Bahasa dideteksi otomatis dan **tidak diterjemahkan** (teks Inggris tetap Inggris, teks Indonesia tetap Indonesia).
- **Wajib `.daftar`** dan dibatasi jatah harian `limit_perbaiki_harian` (bawaan 5 kali/hari, terpisah dari `.ai` dan `.translate`; `0` = ditutup untuk member). Owner tanpa batas. Jatah hanya terpakai bila AI benar-benar menjawab; AI gagal atau sedang sibuk = jatah tidak berkurang.
- Panjang teks maksimal `perbaiki_maks_karakter` (bawaan 1500, rentang 100-4000). Memakai model `.ai` (`.aimodel`) dan API cadangan yang sama; bila AI belum disiapkan (tanpa Ollama dan API cadangan kosong) bot membalas `❌ AI belum disiapkan`.

### Alkitab `.alkitab` (alias `.bible`)

```text
.alkitab Yohanes 3
.alkitab Yohanes 3:16
.alkitab Mazmur 23:1-6
.alkitab Roma 8:28,31
.alkitab cari kasih
.alkitab harian
.alkitab acak
.alkitab daftar
.alkitab daftar yoh
```

- Sumber: [bolls.life](https://bolls.life). Terjemahan yang tersedia: **TB (Terjemahan Baru)**.
- `.alkitab <kitab> <pasal>` membaca satu pasal penuh (pasal panjang seperti Mazmur 119 dikirim bertahap); `.alkitab <kitab> <pasal>:<ayat>` membaca ayat/rentang/daftar ayat; `.alkitab <kitab>` menampilkan jumlah pasal kitab.
- `.alkitab cari <kata>` mencari ayat (kata kunci minimal 3 huruf, menampilkan 8 hasil pertama). `.alkitab harian` = ayat pilihan yang sama untuk semua orang pada tanggal itu (WIB), berganti tiap hari. `.alkitab acak` = satu ayat acak.
- `.alkitab daftar` menampilkan 66 kitab (Perjanjian Lama & Perjanjian Baru); tambahkan kata untuk menyaring nama kitab.
- Nama kitab bisa disingkat (`Yoh`, `Mzm`, `1Kor`, `Why`, ...) atau memakai nomor kitab 1–66 (`.alkitab 43 3:16` = Yohanes 3:16). Kitab satu pasal seperti `Yudas 3` dibaca sebagai `Yudas 1:3`.
- Tanpa `.daftar`, tanpa wallet, tanpa data pemain. Permintaan ke bolls.life diantrekan dan dicoba ulang otomatis bila sumber sedang membatasi permintaan (429).

### Al-Qur'an `.alquran` (alias `.quran`)

```text
.alquran 1
.alquran 2:255
.alquran 2:255-257
.alquran Yasin:1
.alquran cari sabar
.alquran tafsir 2 255
.alquran harian
.alquran acak
.alquran daftar
.alquran daftar sapi
.alquran info 2
```

- Sumber: [equran.id](https://equran.id). Teks Arab, transliterasi Latin, terjemahan **Kemenag RI**, dan tafsir.
- `.alquran <surah>` membaca surah penuh (surah panjang dikirim bertahap, maksimal 5 pesan; lanjutannya lewat perintah yang disebut di akhir pesan). `.alquran <surah>:<ayat>` membaca ayat/rentang/daftar ayat; `.alquran <surah> <ayat>` juga diterima.
- `.alquran cari <kata>` mencari ayat yang relevan (kata kunci minimal 3 huruf, hingga 8 hasil). `.alquran tafsir <surah> <ayat>` menampilkan tafsir (maksimal 5 ayat sekali). `.alquran info <surah>` menampilkan deskripsi surah.
- `.alquran harian` = ayat pilihan yang sama untuk semua orang pada tanggal itu (WIB), berganti tiap hari. `.alquran acak` = satu ayat acak.
- `.alquran daftar` menampilkan 114 surah; tambahkan kata untuk menyaring nama, arti, atau tempat turun.
- Nama surah bisa memakai nomor 1–114 atau nama (termasuk singkatan umum seperti `Yasin`, `Al-Ikhlas`, `Al-Baqarah`, `Taubah`).
- Tanpa `.daftar`, tanpa wallet, tanpa data pemain. Permintaan ke equran.id diantrekan dan dicoba ulang otomatis bila sumber sedang membatasi permintaan.

---

## Konfigurasi

Ada tiga tempat pengaturan, masing-masing untuk hal yang berbeda.

### 1. Variabel env (di `start.bat` / `start.sh`)

| Variabel | Wajib | Fungsi |
|---|---|---|
| `BOT_NUMBER` | ✅ | Nomor bot, format `62xxx` |
| `OWNER` | ✅ | Nomor owner, format `62xxx`. **Boleh banyak nomor**, dipisah koma, titik koma, atau baris baru (nomor pertama jadi owner utama) |
| `OWNER_LID` | – | LID owner, boleh kosong; boleh banyak, format pemisah sama seperti `OWNER` |
| `LOGIN_MODE` | – | `qr` atau `kode` agar tidak ditanya saat login |
| `PIXIV_COOKIE` | – | Cookie Pixiv (nilai diawali `PHPSESSID=`) |
| `SAUCENAO_API_KEY` | – | Kunci SauceNAO untuk `.sauce` |
| `DANBOORU_USERNAME` `DANBOORU_API_KEY` | – | Username + API key akun Danbooru untuk `.danbooru` |
| `GELBOORU_USER_ID` `GELBOORU_API_KEY` | – | User ID + API key akun Gelbooru untuk `.gelbooru` |
| `NHENTAI_API_KEY` | – | API key nhentai untuk `.kodenuklir` (alias `.nhentai`) |
| `TELEGRAM_BOT_TOKEN` | – | Token bot Telegram dari @BotFather untuk `.tg`/`.tgzip` (ubah/unduh pack stiker Telegram) |
| `GDL_COOKIES` | – | Jalur `cookies.txt` untuk gallery-dl. **Tanpa ini `cookies.txt` diabaikan** |
| `DEBUG=1` | – | Log lebih rinci |
| `RESET_AUTH=1` | – | ⚠️ Saat bot dihentikan, logout lalu **hapus sesi login** (`auth/` dan `auth_backup/`). Kamu harus login ulang. Pakai hanya bila sengaja ingin mereset |
| `SIGNAL_REFRESH=0` | – | Matikan penyegaran sesi enkripsi sebelum bot mengirim pesan (bawaan aktif). Biasanya tidak perlu diubah |
| `HD_API_URL` `HD_API_KEY` `HD_API_KEY_HEADER` `HD_API_KEY_AWALAN` `HD_API_FIELD` `HD_API_PARAM` `HD_API_HASIL` | – | API cadangan `.hd` (POST multipart): URL, kunci, nama header + awalan, nama kolom file, kolom tambahan form, letak hasil di JSON |
| `REMBG_API_URL` `REMBG_API_KEY` `REMBG_API_KEY_HEADER` `REMBG_API_KEY_AWALAN` `REMBG_API_FIELD` `REMBG_API_PARAM` `REMBG_API_HASIL` | – | API cadangan `.rembg`, cara kerjanya sama seperti `HD_API_*` |
| `AI_API_PROVIDER` `AI_API_URL` `AI_API_KEY` `AI_API_MODEL` `AI_API_GAMBAR` | – | API cadangan `.ai`: `openai` (wajib URL) atau `gemini` (cukup kunci), nama model, dan `AI_API_GAMBAR=ya/tidak` |
| `FX_API` `FX_API_KEY` | – | Sumber harga asli `.fx`: `yahoo` (tanpa daftar) atau `twelvedata` + kunci Twelve Data |

> Kunci API (dulu di `pengaturan.ini` bagian `[gambar]`/`[ai]`/`[fx]`) sekarang **hanya dibaca dari env** `start.bat` / `start.sh`. Baris lama di `pengaturan.ini` diabaikan dengan satu peringatan saat bot mulai.

### 2. `pengaturan.ini` (batas dan opsi bot)

Semua angka batas dan opsi non-API bot diatur di satu file. Saat pertama kali bot jalan, file ini dibuat otomatis dari `pengaturan.contoh.ini`. Kunci API/rahasia (`HD_API_*`, `REMBG_API_*`, `AI_API_*`, `FX_API`, `FX_API_KEY`, `DANBOORU_*`, `GELBOORU_*`, `NHENTAI_API_KEY`, `TELEGRAM_BOT_TOKEN`) diatur lewat env di `start.bat`/`start.sh`, bukan di sini.

```ini
nama_bot = VirgoBot        # nama bot di menu, .info, .donasi (kosong = VirgoBot)
video_maks_mb = 100        # ukuran maksimal video unduhan
antrean_maks = 20          # panjang antrean
proses_bersamaan_maks = 5  # proses berjalan bersamaan
tmp_maks_gb = 2            # batas folder sementara
limit_harian_aktif = ya    # ya/tidak: pakai jatah harian .ai .hd .rembg .translate .perbaiki atau tidak
limit_ai_harian = 5        # jatah .ai per hari untuk member
limit_hd_harian = 5        # jatah .hd per hari untuk member
limit_rembg_harian = 5     # jatah .rembg per hari untuk member
limit_translate_ai_harian = 5  # jatah translate AI per hari untuk member (.translate)
translate_maks_karakter = 1500 # panjang teks maksimal .translate
limit_perbaiki_harian = 5  # jatah .perbaiki per hari untuk member
perbaiki_maks_karakter = 1500 # panjang teks maksimal .perbaiki
ai_maks_karakter = 600     # panjang maksimal pertanyaan .ai (karakter, 1-4000)
ram_maks_gb = 4            # batas RAM (Windows, lewat batas-ram.ps1)
cpu_maks_persen = 33       # batas CPU (Windows, lewat batas-ram.ps1)
bansos_klaim_nominal = 100000  # yang masuk wallet saat .bansos
bansos_diumumkan = 800000      # yang ditulis di pengumuman .bansos
bansos_cooldown_hari = 7       # jeda klaim .bansos (hari)
copet_peluang = 25         # peluang .copet berhasil (persen)
copet_persen = 10          # persen wallet korban yang diambil
copet_cooldown_jam = 5     # jeda antar .copet per pemain (jam)
jimat_harga_anti_copet = 50000
jimat_harga_penjahat = 75000
jimat_penjahat_bonus = 8   # tambahan peluang .copet (poin persen)
jimat_cooldown_jam = 5     # jeda Jimat Anti Copet sejak hangus (jam)
iseng_gif_sumber = api     # api = pihak ketiga dulu, lokal = aset/gif/<aksi>/ dulu
iseng_cooldown_detik = 5   # jeda .kiss/.pat/.colek per pengirim
iseng_back_menit = 10      # batas waktu balasan "... back"
antispam_batas_sama = 3    # pesan sama boleh dikirim sebanyak ini dalam jendela waktu
antispam_jendela_detik = 10  # jendela waktu .antispam (detik)
antispam_warn_kali = 2     # jumlah peringatan sebelum kick
antispam_kick_pesan = 5    # pesan spam ke berapa yang memicu kick
antispam_reset_menit = 10  # pelanggaran direset bila tidak spam lagi selama ini
booru_exclude_tag = loli,shota,scat  # tag yang dikecualikan di .danbooru/.gelbooru/.kodenuklir
pixiv_tampilkan_ai = tidak  # ya/tidak: tampilkan hasil AI di .pixiv (bawaan tidak)
booru_timeout_detik = 30   # batas waktu satu permintaan .danbooru/.gelbooru (5-600)
nhentai_timeout_detik = 30 # total waktu satu halaman .kodenuklir (5-600)
nhentai_paralel = 2        # halaman .kodenuklir diunduh bersamaan (1-8)
jualorgan_aktif = ya       # ya/tidak: buka-tutup pasar gelap .jualorgan (tidak = dibarikade polisi)
jualorgan_peluang = 5      # peluang bertahan hidup .jualorgan dalam persen (0-100; desimal boleh)
jualorgan_hadiah = 50000000  # hadiah rupiah .jualorgan kalau selamat
```

- Setiap kunci dijelaskan lewat komentar di `pengaturan.contoh.ini`.
- **Matikan bot lalu jalankan lagi** setelah mengubah file (perubahan tidak berlaku saat bot jalan).
- Nilai yang salah **tidak membuat bot mati**: dipakai nilai bawaan dan muncul peringatan `⚠️ pengaturan.ini ...` di terminal.
- Ketik `.info` di WhatsApp untuk melihat batas yang sedang aktif.
- Setelah `git pull`, kalau ada batas baru di `pengaturan.contoh.ini`, bot memberi peringatan; salin barisnya ke `pengaturan.ini` bila ingin mengubahnya.
- Setelah `git pull`, jalankan `npm install` lagi bila `package.json` berubah.

#### `.fx` pakai harga asli

Bawaannya pasar buatan bot. Untuk mengikuti pasar dunia nyata (uang tetap virtual), di `pengaturan.ini` bagian `[fx]`:

```ini
fx_harga = asli
```

Lalu isi env di `start.bat` (atau `export ...` di `start.sh`):

```bat
set "FX_API=yahoo"
```

`yahoo` tanpa daftar; atau `twelvedata` + `FX_API_KEY` (daftar gratis di twelvedata.com, 800 request/hari). Restart bot. Posisi lama tetap memakai mode saat dibuka. Yahoo bukan API resmi dan emasnya bisa tertunda sekitar 10 menit.

### 3. `config.json` (lewat perintah WhatsApp)

Dibuat otomatis saat pengaturan pertama diubah lewat perintah. Pengaturan seperti grup aktif, blacklist, whitelist, daftar orang yang dibungkam, grup yang memakai anti-link/anti-spam, sakelar anti-spam chat pribadi (`antiSpamPribadi`), sakelar NSFW per grup (`nsfwGroups`) dan bawaan bot (`nsfwPixiv`), nama pack stiker, batas durasi stiker bersuara, fps stiker, dan fps animasi Telegram (`tgFps`) diubah **lewat perintah** (`.setpack`, `.setlimitsa`, `.setfps`, `.tgsetfps`, `.antilink`, `.antispam`, `.bungkam`, `.nsfw`, ...), jadi tidak perlu diedit manual.

### 4. Gambar donasi (`.donasi`)

Letakkan gambar QRIS di folder utama bot dengan nama **`qris.jpg`** (boleh juga `qris.png`). Perintah `.donasi` (alias `.donate` / `.donation`) mengirim gambar itu beserta penjelasan bahwa uang donasi dipakai untuk keperluan server bot dan pengembangan bot. Repo hanya menyertakan `qris.png` contoh; gambar QRIS aslimu berformat `.jpg`/`.jpeg` tidak ikut ter-commit (lihat `.gitignore`).

---

## Broadcast / pengumuman (owner asli)

`.bc <teks>` (sama dengan `.broadcast` dan `.pengumuman`) mengirim teks **polos, persis tulisanmu** ke grup yang **sudah `.aktif` dan masuk list bc**. Grup di luar list tidak dikirimi. List awalnya kosong.

| Perintah | Fungsi |
|---|---|
| `.addbc` / `.delbc` (di grup) | masukkan / keluarkan grup itu |
| `.listbc` (chat pribadi) | lihat grup aktif + tanda mana yang masuk list |
| `.addbc 1,3` / `.delbc 2` (chat pribadi) | atur memakai nomor dari daftar terakhir (`.listbc` / `.listgrup`) |
| `.bc <teks>` | kirim (jeda 4–8 detik antar grup, laporan ke owner) |
| `.bc stop` | batalkan yang sedang berjalan |

Broadcast tidak bisa dilakukan selama `.privatebot` aktif. Daftar disimpan di `config.json` (`bcGroups`).

---

## Whitelist chat pribadi (opsional)

Kalau nomor bot dipakai bersama orang lain, owner bisa membatasi **chat pribadi** hanya untuk nomor tertentu. Fitur ini **nonaktif** secara bawaan dan diatur lewat perintah WhatsApp (datanya masuk `config.json`).

| Perintah | Fungsi |
|---|---|
| `.whitelist on` / `.whitelist off` | nyalakan / matikan pembatasan |
| `.whitelist <nomor>` | izinkan satu nomor (boleh beberapa dipisah koma, tag orangnya, atau balas pesannya) |
| `.unwhitelist <nomor>` | cabut izin |
| `.listwhitelist` | lihat daftar + status aktif/nonaktif |

- **Hanya chat pribadi.** Nomor yang tidak terdaftar **didiamkan** (tanpa balasan), dan grup yang sudah `.aktif` tetap dilayani seperti biasa.
- **Blacklist dan whitelist saling mengunci:** hapus dulu dari satu daftar sebelum memasukkan nomor ke daftar lain (`.unwhitelist` sebelum `.blacklist`, `.unblacklist` sebelum `.whitelist`).
- **Mode privat lebih dulu:** kalau `.privatebot` aktif, hanya owner yang dibalas (termasuk di grup), jadi whitelist tidak berpengaruh sampai mode privat dimatikan.
- **Pengecualian:** pilihan atau `nyerah` pada `.suit` yang dimulai di grup tetap bisa dikirim lewat chat pribadi, karena permainan itu memang meminta jawaban di chat pribadi.
- Nomor owner dan owner sementara (`.testowner`) selalu lolos. Data disimpan di `config.json` (`whitelistOn`, `whitelist` berisi nomor + ID LID WhatsApp-nya).

---

## Gambar lokal & API cadangan

Untuk `.hd`, `.rembg`, dan `.ai` aturannya: **lokal dulu, API cadangan kedua.** Kalau program lokal tidak terpasang, gagal, atau dimatikan, bot otomatis memakai API (bila kamu isi). Kalau keduanya kosong, bot membalas bahwa fitur belum tersedia. Batas/jatahnya diatur di `pengaturan.ini` bagian `[gambar]`, `[ai]`, dan `[limit]`; alamat dan kunci API cadangannya di env `start.bat`/`start.sh` (lihat [Konfigurasi](#konfigurasi)).

Ketiganya **wajib `.daftar`** dan dibatasi jatah harian untuk member (`[limit]`: `limit_ai_harian`, `limit_hd_harian`, `limit_rembg_harian`; bawaan 5 kali/hari, `0` = ditutup untuk member). Owner tanpa batas. Jatah reset otomatis pukul 00.00 menurut jam komputer bot, dan **tidak berkurang** bila prosesnya gagal.

Kalau tidak mau memakai jatah sama sekali, set `limit_harian_aktif = tidak` di bagian `[limit]`: `.ai`, `.hd`, `.rembg`, `.translate` (AI), dan `.perbaiki` jadi bebas untuk semua member tanpa hitungan (`limit_harian.json` tidak dipakai). Bawaannya `ya`.

### `.hd` — perbesar gambar anime

(alias `.remini` `.upscale` `.waifu2x` `.enhance` `.perjelas`)

1. Unduh rilis Windows dari [waifu2x-ncnn-vulkan](https://github.com/nihui/waifu2x-ncnn-vulkan/releases) dan ekstrak ke **`tools/waifu2x/`** (harus ada `waifu2x-ncnn-vulkan.exe` dan folder `models-cunet`).
2. Atau pakai [Real-CUGAN](https://github.com/nihui/realcugan-ncnn-vulkan/releases): ekstrak ke **`tools/realcugan/`** dan set `hd_mesin = realcugan`.
3. Skala diatur `hd_skala` (`2`, `3`, atau `4`; bawaan 2). Tanpa GPU Vulkan, set `waifu2x_gpu = -1` (pakai CPU, lambat).

### `.rembg` — hapus background

(alias `.removebg` `.nobg` `.hapusbg`)

```bash
pip install "rembg[cli]" onnxruntime
```

Model diunduh otomatis saat pemakaian pertama.

### `.ai` — tanya AI

- **Ollama lokal:** pasang [Ollama](https://ollama.com), unduh model, lalu atur lewat `.aimodel` (owner).
- **Lanjut obrolan:** reply jawaban AI (atau pesan teks lain) lalu ketik `.ai <pertanyaan>`; isi pesan itu ikut dibaca sebagai konteks. AI tidak menyimpan ingatan, jadi yang terbaca hanya pesan yang di-reply, bukan seluruh obrolan sebelumnya.
- **Lihat foto, stiker, dan video:** kirim foto/video dengan caption `.ai <pertanyaan>`, atau reply foto/stiker/video lalu ketik `.ai <pertanyaan>` (tanpa pertanyaan, AI menjelaskan isinya). Video, GIF, dan stiker animasi hanya dibaca satu frame (tanpa suara): frame pertama, atau untuk video/GIF pada detik `ai_video_frame_detik` di `pengaturan.ini`; stiker Lottie belum didukung.
  - Model harus mendukung gambar. Bawaan `gemma3:1b` **tidak bisa**. Untuk lokal, pasang model vision (`ollama pull gemma3:4b`, lalu `.aimodel gemma3:4b`), atau pakai API cadangan.
  - Bila model lokal tidak bisa melihat gambar, gambarnya dikirim ke API cadangan (layanan pihak ketiga). Isi env `AI_API_GAMBAR=tidak` kalau tidak mau.
- **API cadangan:** isi env `AI_API_PROVIDER`, `AI_API_URL`, `AI_API_KEY`, `AI_API_MODEL`, `AI_API_GAMBAR` di `start.bat`/`start.sh`. Penyedia: `openai` (apa pun yang kompatibel dengan `/chat/completions`) atau `gemini` (API resmi Google).
- **Tanpa saldo:** `.ai` tidak memotong wallet. Yang dibatasi jatah harian `limit_ai_harian` (bagian `[limit]`, bawaan 5 tanya/hari; bisa dimatikan dengan `limit_harian_aktif = tidak`); sisa jatah tampil di footer jawaban dan di `.info`. Jatah tidak berkurang bila AI gagal, dan pemain sudahmati tetap boleh bertanya.
- **Panjang pertanyaan:** maksimal `ai_maks_karakter` karakter (bagian `[limit]`, bawaan 600, rentang 1-4000; restart bot setelah mengubah). Pertanyaan yang lebih panjang ditolak tanpa mengurangi jatah.

**Contoh memakai Gemini saja (melewati Ollama):**

1. Buat API key di [Google AI Studio](https://aistudio.google.com/apikey).
2. Di `pengaturan.ini` set `ai_lokal = tidak`, lalu isi env di `start.bat` (atau `export ...` di `start.sh`):

   ```bat
   set "AI_API_PROVIDER=gemini"
   set "AI_API_KEY=kunci-gemini-kamu"
   set "AI_API_MODEL=gemini-2.5-flash"
   ```

3. Jalankan ulang bot, lalu tes dengan `.ai halo`.

> Key API tidak pernah dicetak ke log maupun pesan bot.

---

## Alat bantu

| Perintah | Fungsi |
|---|---|
| `node cek-cookies.js` | Diagnosa `cookies.txt` dan isi `start.bat`/`start.sh` tanpa mencetak nilai rahasia: env penting, kunci Danbooru/Gelbooru/nhentai (`DANBOORU_*`, `GELBOORU_*`, `NHENTAI_API_KEY`). Tambah `--fix` untuk merapikan file cookie (cadangan dibuat otomatis) dan `--live` untuk tes sungguhan ke SauceNAO, Danbooru, Gelbooru, nhentai, Pixiv, dan Ollama; API Gemini ikut dites hanya bila env `AI_API_PROVIDER=gemini` (OpenAI belum dites); sumber `.fx` harga asli (Yahoo/Twelve Data + `FX_API_KEY`) ikut dites bila `fx_harga = asli` |
| `node restore-auth.js list` | Tampilkan daftar backup sesi login (bot harus **mati**) |
| `node restore-auth.js` | Pulihkan backup sah terbaru ke `auth/`. Pakai `node restore-auth.js 2` untuk backup terbaru ke-2 |

---

## Struktur proyek

```
wa-virgobot/
├─ virgobot.js            inti: koneksi, routing pesan, menu, loader modul
├─ baca-pengaturan.js     pembaca + validasi pengaturan.ini
├─ pengaturan.contoh.ini  contoh batas bot (disalin jadi pengaturan.ini)
├─ batas-ram.ps1          peluncur Windows (batas RAM/CPU)
├─ start.example.bat      contoh peluncur Windows (salin jadi start.bat)
├─ start.example.sh       contoh peluncur Linux/macOS, opsional (salin jadi start.sh)
├─ restore-auth.js        pulihkan sesi login dari backup
├─ cek-cookies.js         diagnosa cookie & kunci API
├─ package.json           metadata npm (main = virgobot.js, script npm start)
├─ package-lock.json      kunci versi dependensi
└─ modul/
   ├─ _inti/              mesin bersama (stiker, unduh, data pemain, taruhan, ...)
   ├─ <fitur>/index.js    64 modul fitur, satu folder per fitur
   └─ _contoh/            template fitur baru
```

File yang **dibuat otomatis saat pertama dibutuhkan atau diubah** (tidak ikut repo; mis. `config.json` baru muncul saat pengaturan pertama diubah lewat perintah): `auth/`, `auth_backup/`, `tmp/`, `config.json`, `pengaturan.ini`, `user.json`, `dataplayerjudol.json`, `taruhan.json`, `afk.json`, `inves.json`, `fx.json`, `fumo.json`, `rpg.json`, `medali.json`, `data_redeem.json`, `status.json`, `ai_config.json`, `limit_harian.json`, `aset.json`, `kebutuhan.json`, `kerja.json`, `kerja_sesi.json`, `pancing.json`, `bot.lock`.

---

## Menambah fitur sendiri

1. Salin `modul/_contoh/` menjadi `modul/<namafitur>/` (tanpa awalan `_`).
2. Ubah isi `index.js` (daftar perintah, fungsi, teks menu).
3. Cek sintaks: `node --check modul/<namafitur>/index.js`.
4. Jalankan ulang bot. Modul dimuat otomatis tanpa menyentuh `virgobot.js`.

Semua alias perintah (mis. `.ytmp4` → `.yt`) dan alias kategori `.menu` diatur di satu file: [`modul/_inti/alias.js`](modul/_inti/alias.js). Modul cukup mendaftarkan perintah aslinya.

Detail aturan, pola `core.*`, dan jebakan yang perlu dihindari ada di [`AGENTS.md`](AGENTS.md) dan [`modul/README.md`](modul/README.md).

---

## Pemecahan masalah

| Masalah | Penyebab & solusi |
|---|---|
| Bot tidak membalas di grup | Owner belum mengetik `.aktif` di grup itu. Cek juga apakah mode privat (`.privatebot`) sedang menyala |
| Bot tidak membalas chat pribadi | Cek `.listwhitelist`: bila statusnya **aktif**, hanya owner dan nomor terdaftar yang dibalas (nomor lain sengaja didiamkan). Matikan dengan `.whitelist off`, atau pastikan `.privatebot` tidak menyala |
| Permainan tiba-tiba batal | Mode privat (`.privatebot`) baru dinyalakan, atau `config.json` mengaktifkannya. Permainan bertaruhan yang berjalan dibatalkan dan taruhannya dikembalikan, bukan dihitung kalah |
| Unduhan gagal, galat `Command failed` | `yt-dlp`, `gallery-dl`, atau `ffmpeg` belum ada di `PATH` atau sudah kedaluwarsa. Coba `yt-dlp -U` |
| IG/FB/X/Niconico minta login | Isi `cookies.txt` dan env `GDL_COOKIES`, lalu cek dengan `node cek-cookies.js` |
| `.danbooru` / `.gelbooru` / `.kodenuklir` gagal terhubung atau API key ditolak | Cek kredensial dan tes koneksi dengan `node cek-cookies.js --live` (lihat bagian **Alat bantu**) |
| `Bot sudah berjalan (PID …)` | Ada instance lain. Kalau yakin tidak ada, hapus file `bot.lock` |
| Bot tidak mau jalan, langsung keluar | `BOT_NUMBER` atau `OWNER` kosong di `start.bat`/`start.sh` |
| Mengubah `pengaturan.ini` tapi tak berpengaruh | Matikan bot (dan jendela PowerShell) lalu jalankan lagi. Baca peringatan di terminal |
| Sesi login hilang/rusak | Bot mati dulu, lalu `node restore-auth.js` |
| `.hd` / `.rembg` bilang belum tersedia | Program lokal belum terpasang **dan** API cadangan belum diisi. Lihat [Gambar lokal & API cadangan](#gambar-lokal--api-cadangan) |
| `.ai` / `.hd` / `.rembg` bilang jatah habis | Member dibatasi `limit_ai_harian` / `limit_hd_harian` / `limit_rembg_harian` (bagian `[limit]`, bawaan 5/hari) dan reset pukul 00.00 jam komputer bot. `0` = ditutup untuk member. Owner tanpa batas |
| `.perbaiki` bilang jatah habis atau AI belum disiapkan | Member dibatasi `limit_perbaiki_harian` (bagian `[limit]`, bawaan 5/hari, reset 00.00 jam komputer bot; `0` = ditutup, owner tanpa batas) dan wajib `.daftar`. `❌ AI belum disiapkan` = Ollama tidak terpasang dan API cadangan kosong (sama seperti `.ai`) |
| Ingin member bebas memakai `.ai` / `.hd` / `.rembg` / `.translate` (AI) / `.perbaiki` tanpa jatah | Set `limit_harian_aktif = tidak` di bagian `[limit]` lalu restart. Semua orang bebas, `limit_harian.json` tidak dipakai, dan `.info` menampilkan `DIMATIKAN` |
| Jatah reset jam 07.00, bukan 00.00 | Jam komputer bot memakai UTC (umum di server Linux). Set `TZ=Asia/Jakarta` sebelum menjalankan bot, atau ubah zona waktu sistem |
| `.ai` / `.hd` / `.rembg` / `.perbaiki` minta `.daftar` | Disengaja: keempatnya memakai akun pemain sebagai kunci jatah harian |
| Streak `.daily` kembali ke 1 padahal rajin klaim | Klaim terakhir lebih dari 48 jam sejak klaim sebelumnya. Klaim berikutnya 24 jam setelah klaim terakhir dan sebelum 48 jam agar streak lanjut |
| `.bansos` bilang belum waktunya padahal saldo tidak bertambah | Jeda klaim `bansos_cooldown_hari` (bawaan 7 hari). Diingat di `dataplayerjudol.json`, jadi restart bot tidak mereset jeda. Nominal diumumkan dan yang masuk diatur di bagian `[bansos]` |
| `.copet` ditolak atau bilang jeda | Pencopet dan korban harus `.daftar` dan hidup. Jeda `copet_cooldown_jam` (bawaan 5 jam) berlaku setelah setiap aksi, berhasil maupun gagal, dan diingat di `dataplayerjudol.json`. Peluang, persen, dan jeda diatur di bagian `[copet]` (restart untuk berlaku) |
| `.kiss` / `.pat` / `.colek` bilang belum aktif | Admin grup atau owner harus mengetik `.iseng on` di grup itu (disimpan di `config.json`) |
| GIF `.kiss` / `.pat` / `.colek` tidak muncul | Bot membalas teks saja bila layanan pihak ketiga gagal **dan** folder lokal kosong, atau bila konversi GIF→MP4 gagal. GIF butuh `ffmpeg` di PATH (sama seperti fitur media lain); cek log `⚠️ iseng: konversi GIF ke MP4 gagal` / `⚠️ iseng: kirim GIF gagal`. Isi `aset/gif/kiss/`, `aset/gif/pat/`, `aset/gif/colek/` dengan `.gif`/`.mp4`, atau set `iseng_gif_sumber = lokal` di bagian `[iseng]` |
| Nama bot tidak berubah setelah mengedit `nama_bot` | Matikan lalu jalankan lagi bot; nilai dikunci saat bot mulai |
| `.antilink` tidak menghapus pesan | Bot harus menjadi **admin grup**. Perintah resmi yang membawa link (`.dl`, `.dla`, `.play`, `.spotify`, `.ig`, `.yt`, `.tt`, `.fb`, `.x`, `.nnd`, `.pin`, `.pixiv`, `.tambahkegrup` dengan link undangan) dikecualikan dari penghapusan; link dari pesan biasa atau perintah lain tetap dihapus |
| `.nsfw` ditolak di grup | Hanya **admin grup atau owner** yang bisa mengubah `.nsfw` di grup. Di chat pribadi hanya owner (mengubah bawaan bot). `.nsfw` tanpa argumen menampilkan status |
| `.pixiv` tidak menampilkan hasil R-18 walau `.nsfw` aktif | Isi env `PIXIV_COOKIE` di `start.bat`/`start.sh`. Saat `.nsfw` aktif hasil Pixiv memang campuran acak SFW dan R-18 |
| `.pixiv` tidak menampilkan ilustrasi AI | Bawaan hasil AI disembunyikan. Set `pixiv_tampilkan_ai = ya` di `[gambar]` `pengaturan.ini` lalu restart |
| `.pixiv` ugoira gagal / tidak bisa diputar | Pastikan `ffmpeg` ada di PATH dan ukuran di bawah `video_maks_mb`. Lihat log `🎞️ Ugoira` / `⚠️ .pixiv link ugoira` |
| `.bungkam` tidak menghapus pesan orangnya | Bot harus menjadi **admin grup**. Cek juga `.listbungkam` (orangnya harus ada di daftar) dan pastikan bot sudah `.aktif` di grup itu. Admin grup tidak pernah dihapus pesannya |
| `.antispam` hanya memperingatkan, tidak mengeluarkan | Bot harus menjadi **admin grup** (bila bukan, bot memberi tahu sekali per 5 menit). Pelaku baru dikeluarkan pada pelanggaran spam ke-`antispam_kick_pesan` (bawaan 5; pelanggaran pertama = pesan spam ke-4 dengan bawaan), dan admin grup/owner tidak pernah dihitung. Pesan berisi link di grup `.antilink` dihapus lebih dulu dan tidak ikut dihitung |
| `.antispam` tidak bereaksi sama sekali | Admin grup harus mengetik `.antispam on` di grup itu (bawaan nonaktif), dan bot harus `.aktif` di grup. Pesan harus **identik** (huruf besar/kecil dan spasi berlebih diabaikan) dan lebih dari `antispam_batas_sama` kali dalam `antispam_jendela_detik` detik |
| `.antispam on` di chat pribadi ditolak | Hanya **owner** yang bisa menyalakan `.antispam` di chat pribadi. Setelannya berlaku untuk semua chat pribadi dengan bot (`antiSpamPribadi`), bukan per kontak. Kontak yang sudah diblokir tidak dibuka otomatis oleh `.antispam off`; buka manual dari WhatsApp |
| `.setppbot` gagal | Harus owner, dan harus mengirim/membalas **gambar** (bukan video). Galat dari WhatsApp ditampilkan satu baris; detailnya ada di log (`❌ .setppbot`) |
| Bot lambat / "antrean ke-N" | Normal saat banyak permintaan. Atur `antrean_maks` dan `proses_bersamaan_maks` |
| Fitur "penyimpanan penuh" | Folder `tmp/` mencapai `tmp_maks_gb`. Folder itu aman dihapus saat bot mati |

---

## Keamanan & catatan penting

- 🔐 **Jangan pernah commit atau bagikan** `auth/`, `auth_backup/`, `auth_rusak-*` (sesi lama yang disimpan saat `restore-auth.js`), `start.bat`/`start.sh` (berisi kunci API), `cookies.txt`, `pengaturan.ini`, dan file data pemain. Semuanya sudah ada di `.gitignore`.
- ⚠️ Bot ini memakai protokol WhatsApp Web **tidak resmi** lewat Baileys. Bot WhatsApp tidak bisa dijamin aman dari pembatasan atau pemblokiran nomor oleh WhatsApp. **Pakai nomor khusus bot** dan risiko ditanggung sendiri.
- 📥 Fitur unduh hanya alat bantu. Patuhi ketentuan layanan platform dan hak cipta konten yang kamu unduh.
- 🎰 Fitur ekonomi/judi/pinjol/bank adalah **simulasi hiburan** dengan saldo virtual. Bukan perjudian atau pinjaman sungguhan.
- 🧪 Versi saat ini masih **alpha**. Perilaku dan format data bisa berubah antar pembaruan, jadi cadangkan file data sebelum `git pull` bila datanya penting.

---

## Terima kasih

Dibangun di atas karya open source berikut:

- [Baileys](https://github.com/WhiskeySockets/Baileys) — pustaka WhatsApp Web
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) dan [gallery-dl](https://github.com/mikf/gallery-dl) — mesin unduhan
- [FFmpeg](https://ffmpeg.org) — pengolah video/audio
- [waifu2x-ncnn-vulkan](https://github.com/nihui/waifu2x-ncnn-vulkan) dan [Real-CUGAN ncnn-vulkan](https://github.com/nihui/realcugan-ncnn-vulkan) — perbesar gambar
- [rembg](https://github.com/danielgatis/rembg) — hapus background
- [Ollama](https://ollama.com) — AI lokal
- [WAudioSticker](https://github.com/t6mas/WAudioSticker) (t6mas, MIT) — referensi untuk penyegaran sesi Signal sebelum kirim, cache pesan terkirim, dan opsi socket
- [whatsapp-figurinhas-com-som](https://github.com/coelhobugado/whatsapp-figurinhas-com-som) (Gabriel Fonseca Silva, MIT) — referensi awal (riwayat; kode stiker bersuara kini memakai API resmi Baileys 7.2.4) untuk protokol stiker bersuara, pendekatan patch encode/decode protobuf (field 134), dan validasi hash sidecar. Rincian atribusi di [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)
- [Tabler Icons](https://github.com/tabler/tabler-icons) (MIT) — ikon dan logo rasi Virgo pada kartu gambar `.profile`, `.rpg`, dan sambutan member baru (termasuk ikon tombol skin Medsos), disalin ke `aset/ikon/`
- [Anton](https://github.com/googlefonts/AntonFont) (SIL OFL 1.1) — font `meme.ttf` untuk `.smeme`, cadangan `.brat`, dan skin `.profile` Judol, Adventurer Guild & SIM
- [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) (SIL OFL 1.1) — font teks kartu gambar `.ping`, `.info`, `.profile`, `.rpg`, `.cekfx`, dan sambutan member baru, disalin ke `aset/font/`
- [DejaVu Fonts](https://dejavu-fonts.github.io/) (lisensi Bitstream Vera) — font skin `.profile` Spreadsheet, Terminal, dan Retro OS, disalin ke `aset/font/`
- [node-webpmux](https://github.com/ApeironTsuka/node-webpmux), [Jimp](https://github.com/jimp-dev/jimp), [jsQR](https://github.com/cozmo/jsQR), [qrcode](https://github.com/soldair/node-qrcode), [pino](https://github.com/pinojs/pino)

## Lisensi

VirgoBot dilisensikan di bawah **[MIT License](https://opensource.org/licenses/MIT)** — teks lengkap di [`LICENSE`](LICENSE). Kamu bebas memakai, menyalin, mengubah, menggabungkan, menerbitkan, mendistribusikan, mensublisensikan, dan/atau **menjual** salinan perangkat lunak ini, asalkan notice hak cipta dan izin di atas disertakan pada semua salinan atau bagian penting dari perangkat lunak.

| Status | Ketentuan |
|---|---|
| ✅ **Boleh** | Memakai untuk keperluan pribadi maupun komersial; menyalin, mengubah, dan membuat karya turunan; membagikan ulang versi asli atau modifikasimu; menjual atau menyewakan sebagai bagian produk/layanan — **wajib** menyertakan `LICENSE` beserta notice hak cipta |
| ❌ **Tidak boleh** | Menghapus notice hak cipta dan izin; menuntut penulis atas kerusakan yang timbul dari pemakaian (perangkat lunak disediakan "sebagaimana adanya") |

Catatan:

- MIT adalah lisensi open source yang diakui OSI dan kompatibel dengan lisensi MIT pihak ketiga yang dipakai repo ini.
- Bagian yang diadaptasi dari proyek lain tetap memakai lisensinya masing-masing (MIT). Lihat [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Tabel di atas hanya ringkasan. Yang mengikat adalah teks di [`LICENSE`](LICENSE).
