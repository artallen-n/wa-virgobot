# CATATAN-FITUR.md — Catatan per fitur VirgoBot

Dokumen ini adalah lanjutan dari [`AGENTS.md`](AGENTS.md) §9. Isinya mencatat **keputusan** dan **jebakan** yang sudah ditemukan per fitur, supaya agen berikutnya tidak mengulang kesalahan yang sama.

> ⚠️ **Catatan ini adalah log perubahan (changelog), bukan dokumentasi keadaan terkini.**
> Setiap butir ditulis saat perubahan itu dibuat dan **menunjukkan keadaan pada masa itu**. Angka
> (jumlah soal, jumlah alias, versi, jatah, dsb.), nama berkas/fungsi, perilaku lama, dan hasil
> verifikasi di dalamnya bisa sudah **berbeda dengan kode sekarang**. Untuk perilaku yang berlaku
> hari ini, acuannya adalah **kode** dan [`AGENTS.md`](AGENTS.md) (lihat §12 di sana); kalau berbeda,
> perbaiki `AGENTS.md`, jangan menyalin klaim lama dari sini. Jangan hapus butir lama hanya karena
> sudah usang — tandai `_(usang: <alasan/tanggal>)_` bila perlu. Nilai catatan ini ada pada alasan
> keputusan dan jebakan yang pernah terjadi, bukan sebagai jaminan perilaku saat ini.

- **Penomoran §9.x di seluruh `AGENTS.md` merujuk ke file ini.** Contoh: "§9.2" = bagian 9.2 di sini.
- Baca bagian yang relevan **sebelum** mengubah fitur tersebut.
- Peta umum bot, alur pesan, konfigurasi, dan troubleshooting tetap di `AGENTS.md` (§1–§8, §10–§12). Kalau sebuah temuan hanya berguna saat membaca galat umum, taruh di `AGENTS.md` §8.2, bukan di sini.

**Cara menambah catatan baru**

1. Sudah ada bagian untuk fitur itu? Tambahkan butir di bagian itu (format: satu baris tebal pengawal + penjelasan, seperti butir yang sudah ada).
2. Belum ada? Tulis dulu di **§9.13 Catatan baru** dengan kepala `### <nama fitur/file>`, lalu buat bagian tetap saat isinya sudah cukup banyak.
3. Sertakan: gejala/gejala salah, penyebab, nama fungsi/berkas tempat masalahnya, dan cara memverifikasi. Sebut nama fungsi, **jangan** nomor baris.
4. Jangan menyalin isi kode panjang; cukup penunjuk. Jangan pernah menulis rahasia (cookie, API key, nomor bot/owner).
5. Perbarui juga tabel fitur di `AGENTS.md` §5 (kolom catatan) bila bagian baru perlu ditautkan, dan §12 "Merawat dokumen ini".

**Isi**

- [9.1 `.smix` / `.smixd`](#91-smix--smixd)
- [9.2 `.smeme` / `.smemed` dan konversi WebP](#92-smeme--smemed-dan-konversi-webp)
- [9.3 EXIF stiker, kompresi, RAM](#93-exif-stiker-kompresi-ram)
- [9.4 Unduhan video platform dan Pinterest](#94-unduhan-video-platform-dl-ig-tt-fb-x-dan-pinterest)
- [9.5 `.del`](#95-del)
- [9.6 `.crop`](#96-crop)
- [9.7 `hiburan/` (Omke Gams)](#97-hiburan-omke-gams)
- [9.8 `status/` (VirgoBot Status)](#98-status-virgobot-status)
- [9.9 `.hd`, `.rembg`, `.ai`](#99-hd-rembg-ai-lokal-dulu-api-cadangan-kedua)
- [9.10 `judi/` (slot)](#910-judi-slot)
- [9.11 `balap/` dan `gacha/`](#911-balap-dan-gacha)
- [9.12 Ekonomi & game lain](#912-ekonomi--game-lain-inves-fx-tebakangka)
- [9.13 Catatan baru (belum dikelompokkan)](#913-catatan-baru-belum-dikelompokkan)
- [9.14 Whitelist chat pribadi (`.whitelist`)](#914-whitelist-chat-pribadi-whitelist)
- [9.15 Mode privat vs permainan berjalan](#915-mode-privat-vs-permainan-berjalan)
- [9.16 Alias perintah dan kategori menu](#916-alias-perintah-dan-kategori-menu)

---

## 9.1 `.smix` / `.smixd`

- **Alur:** kirim/balas gambar, video, GIF, atau **stiker** (termasuk bersuara) dengan `.smix`/`.smixd` → bot minta audio → pemakai yang sama **me-reply pesan bot** dengan voice note, file audio, atau dokumen audio. Balasan orang lain dan audio tanpa reply diabaikan. Satu pemakai satu `.smix` menunggu per chat; batas tunggu `tunggu_audio_smix_detik`. Pending hanya di memori (hilang saat restart).
- **Mode audio:** `timpa` (bawaan) = audio asli video/stiker **dicampur** dengan audio reply (`makeMixOgg`: `loudnorm` + `amix`; fungsinya ada di `modul/stiker/index.js`, **bukan** di `_inti/stiker.js`); `hapus` = hanya audio reply (`makeOgg`). Sekali pakai: `.smix timpa` / `.smix hapus` (boleh digabung pack di urutan mana pun: `.smix timpa Lucu|Budi`). Mode hanya dikenali bila berdiri sendiri. Bawaan global: `.setsmix` (`config.json: smixMode`).
- **Stiker sebagai sumber:** `findStickerSource`/`loadSticker` (sama dengan `.smeme`/`.smemed`, termasuk `incomingStickers`/`sentCache`). WebP animasi dibaca lewat `animatedWebpToGif(..., { alpha: true })`. Stiker statis di-loop seperti gambar (1 fps; 4 fps bila < 3 detik). Stiker bersuara tetap meminta audio reply. Stiker Lottie ditolak dengan pesan jelas.
- **Durasi:** yang terpendek dari `.setlimitsa`, panjang sumber bergerak, dan panjang audio reply (audio dipotong dari awal, pengirim diberi tahu). Stiker diam mengikuti panjang audio reply.
- **Fps:** `.smix` otomatis seperti `.sa`; `.smixd` fokus-fps (`.setfps`) seperti `.sad`.
- **Pack:** `.smix Lucu|Budi`; tanpa `|` dipakai `.setpack`/`.setauthor`.

**Tes lapangan (WhatsApp):** (1) mode `timpa`: video keras + VN pelan lalu sebaliknya, tidak boleh pecah; ulangi `hapus`. (2) Gambar diam/PNG transparan, audio ±1 dtk dan panjang. (3) Video tanpa audio dan GIF. (4) Audio lebih panjang/pendek dari video. (5) Orang lain me-reply dengan audio: diabaikan, pemakai asli masih bisa. (6) VN, mp3/m4a, dokumen audio, dan biarkan timeout. (7) Balas stiker diam/animasi: transparansi dan animasi tetap. (8) Balas stiker bersuara: tetap minta audio; `timpa` = tercampur, `hapus` = audio baru saja. (9) `.setlimitsa` lebih pendek: hasil terpotong. (10) Balas dokumen `.webp`. (11) Stiker Lottie ditolak.

## 9.2 `.smeme` / `.smemed` dan konversi WebP

- ffmpeg **tidak bisa** membaca WebP animasi langsung (`image data not found`). Karena itu `cmd_smeme` memakai `animatedWebpToGif(..., { alpha: true })` (pembaca frame sendiri), lalu `burnMemeAlpha` (transparansi terjaga) dan `makeAnimatedWebp`. Durasi mengikuti `.setlimitsa`; audio stiker diteruskan lewat `relayExistingSound`. Kunci cache `stiker-suara-v2` (animasi tanpa suara: `stiker-anim-v1`).
- **`webpToPng`** (`.smeme` stiker diam, `.toimg`, cadangan stiker bersuara): urutan ffmpeg → frame pertama lewat pembaca sendiri (`animatedWebpFirstFramePng`) → cadangan `node-webpmux`, yang di v3.x **wajib** didahului `Image.initLib()` (dipanggil lewat `initWebpmuxLib`).
- **Rasio ganjil** (mis. 3:2 → 512×341): `burnMemeVideo` membulatkan sisi ke bawah ke genap karena `libx264 -pix_fmt yuv420p` menolak sisi ganjil. Berlaku juga untuk `.smemed`.
- Animasi gagal total → stiker tetap dikirim sebagai meme diam + `⚠️ Animasi stiker gagal diproses...`.
- Stiker punya `sound-sha256` di EXIF tetapi audionya tak terbaca → berhenti dengan pesan "audio stiker ini tidak terbaca. Kirim ulang stikernya" (tidak diam-diam membuang suara).

## 9.3 EXIF stiker, kompresi, RAM

- **`parseStickerExif`**: JSON dicari lewat `{`…`}`, bukan offset tetap 22 byte (EXIF yang dibaca balik bisa punya karakter tak terlihat). JSON rusak → `sound-sha256` diselamatkan via regex; EXIF tanpa JSON dianggap "tanpa suara" tanpa log galat.
- **`compressSticker`**: tiap percobaan men-decode ulang sumber. Bila percobaan pertama gagal dan > 2,5 dtk, dibuat salinan sementara 512 px (`*.proxy.mov`, dihapus otomatis); dilewati bila perkiraan > 250 MB.
- **`animatedWebpToGif`**: bila animasi tak perlu diulang, frame dialirkan ke ffmpeg satu per satu (RAM tidak sebanding panjang stiker). Hanya animasi pendek yang diulang disimpan di memori.
- **`.swm` pada dokumen `.webp`**: WebP animasi dipertahankan (hanya EXIF diganti); statis dinormalkan ke 512×512. Bukan WebP atau > 990 KB ditolak.

## 9.4 Unduhan video platform (`.dl .ig .tt .fb .x`) dan Pinterest

- **Kualitas:** batas tinggi per platform dari `pengaturan.ini` (YouTube/Niconico 720, lainnya 1080), prioritas H.264/AAC.
- **Kompatibilitas WhatsApp:** WhatsApp menolak video yang bukan H.264+AAC, bukan 8-bit yuv420p, berdimensi ganjil, atau `moov` tidak di awal. `ensureWhatsAppVideo` (`_inti/unduh.js`) memeriksa semua video unduhan (termasuk hasil gallery-dl) dan hanya mengubah yang perlu: remux cepat, encode audio, atau encode H.264 ulang. Video aman tidak disentuh. Cache kunci `video_wa_hq`.
- **`.pin <kata kunci>`** cari gambar; **`.pin <link pin>`** kirim gambar, atau **video** bila pin video. Link `pin.it/...`, domain regional, dan slug `/pin/judul--<id>/` diterima.
- **`.dl <link pin video>`**: Pinterest hanya untuk `.dl` (bukan `.dla`, bukan `ALLOWED_HOSTS` global; pakai `isAllowedUrl(url, PINTEREST_HOSTS)`). Board/profil/pencarian ditolak `listUrlMsg`.
- **Urutan pengambilan video Pinterest** (`downloadVideo`): (1) `yt-dlp`; (2) gagal → `downloadPinterestVideoDirect` (mp4 atau HLS via ffmpeg dari halaman pin); (3) di handler `tryGalleryFallback` (`pinterest.com` ada di `GDL_HOSTS`). Bila (2) gagal, galat asli yt-dlp dilempar.
- **`normalizePinterestPinUrl`** mengubah semua bentuk link menjadi `https://www.pinterest.com/pin/<id>/` (yt-dlp tak mengenal `pin.it`), jadi cache sama.
- **Deteksi video** (`fetchPinterestPinPage`): meta `og:video`/`twitter:player:stream`, lalu JSON pin sendiri (`video_list`, termasuk story pin), bukan "pin terkait". Bila hanya tebakan (`weak: true`) dan unduhan gagal, `.pin` mengirim gambarnya. Tidak butuh cookie.

## 9.5 `.del`

- Balas pesan lalu `.del`. **Owner** dan **admin grup** boleh menghapus pesan apa pun di grup itu (pesan orang lain: **bot harus admin grup**, kalau bukan bot menjelaskan). Tanpa perlindungan khusus.
- **Peminta** hasil unduhan/`.play`/`.spotify`/`.pin`/`.pixiv`/`.sauce`/`.crop`/`.hd`/`.rembg` boleh menghapus hasil miliknya (lewat `delRecords`, hanya memori, maks 2.000 catatan). Member lain dijawab `❌ Hanya yang meminta, admin grup, atau owner...`.
- Non-admin memakai `.del` pada pesan biasa: diam. Admin/owner tanpa reply: dibalas petunjuk.
- Chat pribadi: hanya pesan bot yang bisa dihapus. Bila WhatsApp tak mengirim `participant`, pesan dianggap milik bot dan penghapusan dicoba.
- Hasil cek admin "bukan admin" disimpan 20 detik per pengirim per grup (anti-spam ke WhatsApp); admin baru bisa menunggu sampai 20 detik.
- Catatan ada tapi chat beda → log `⚠️ .del: catatan ada tapi chat berbeda` (diagnosa kasus LID/nomor campur).
- Kunci hapus: pesan bot `{ remoteJid, fromMe:true, id }`; pesan orang lain `{ remoteJid, fromMe:false, id, participant }` (dari `contextInfo` pesan yang di-reply). Kode: `unduh/index.js` `cmd_del`.

## 9.6 `.crop`

Rasio sah antara 1:5 dan 5:1; angka tiap sisi boleh besar (`1920:1080`, maks 100.000); sisi hasil dibulatkan ke genap (selisih maks 1 px). Potong tengah via `ffmpeg`, hasil dikirim sebagai gambar dan dicatat `recordResult` (bisa `.del`). Hanya gambar; stiker 1:1 tetap `.sc`.

## 9.7 `hiburan/` (Omke Gams)

- **`.omkegams <kata>`**: (1) akhiran `nya` → `.x`; (2) sisip `m` setelah vokal (kecuali vokal terakhir dan sebelum `m` alami); (3) `b/p/f` → `v`; (4) akhiran khas: kata kecil berakhiran `i`/`k` → `ers`, kata kapital berakhiran `i` → `m`. Beberapa kata dari teks contoh punya bentuk khusus.
- **`.omkegamstl <kata>`**: kebalikannya. Karena `b/p/f` jadi `v` (tak bisa dibedakan), hasil `.omkegams` disimpan di memo per kata (memori, maks 1.000 entri). Tanpa memo, `v` ditebak jadi `b` lalu `m` sisipan dan akhiran dilepas coba-coba sampai cocok.
- Keduanya menerima teks dari argumen atau pesan yang di-reply, maks 2.000 karakter.

## 9.8 `status/` (VirgoBot Status)

- **Semua bawaan NONAKTIF.** Tersembunyi: tidak ada di `.menu`, `.menu semua`, `.menu rahasia`, `.info`, `.ping`. Hanya owner yang bisa membuka `.menu status`.
- **Yang boleh mengubah on/off:** hanya **nomor bot sendiri** dan **owner asli** (`realOwner`). Owner sementara (`.testowner`) hanya melihat; mencoba mengubah dibalas `❌ Khusus owner asli atau nomor bot`.
- **Perintah:** `.statusview on/off` (lihat status kontak otomatis) · `.statusdl on/off` (unduh foto/video status → dikirim ke nomor bot sendiri; teks/audio tidak diunduh; batas `video_maks_mb`/`foto_maks_mb`) · `.statusaman on/off` (jeda acak `status_aman_jeda_min/maks_detik` sebelum melihat).
- **Reaksi status DIHAPUS:** reaksi ke status lewat Baileys 7 tidak berfungsi (issue Baileys #2790/#2794). `.statusreact`/`.statusemoji` tetap ada di `.menu status` (ditandai "belum tersedia"); dibalas `⚠️ Fitur reaksi status masih belum bisa digunakan untuk saat ini.` Mengaktifkan kembali = tulis ulang `bereaksi()` di `status/index.js` + tambah kunci ke `DEFS` dan `pengaturan.contoh.ini`.
- **Alur:** `messages.upsert` di `virgobot.js` untuk `status@broadcast` memanggil `modApi.status.onStatus(sock, msg)` (tidak masuk `handle()`). `onStatus` menyaring (semua fitur mati = keluar; status sendiri, reaksi/protokol, > 24 jam, id ganda dibuang) lalu mengantre. Antrean **serial** (maks 200); setelan dibaca ulang saat diproses. Hitungan kumulatif di `status.json`.
- **Nomor pengirim:** status kontak sering datang dengan `participant` berformat LID tanpa `participantAlt`. `phoneOf` mencari lewat `sock.signalRepository.lidMapping.getPNForLID`, lalu penyimpanan `lid-mapping` di `authState`; bila tidak ada → `nomor tidak diketahui`.
- **Syarat WhatsApp:** privasi *Read receipts* nomor bot harus aktif; kalau mati Baileys mengirim `read-self` dan pemilik status tidak melihat bot di daftar penonton.

## 9.9 `.hd`, `.rembg`, `.ai` (lokal dulu, API cadangan kedua)

- **Aturan:** lokal tidak terpasang/gagal/dimatikan (`hd_lokal`/`rembg_lokal`/`ai_lokal` = `tidak`) → otomatis ke API (bila diisi). Keduanya kosong → bot membalas "belum tersedia". Ketiganya **wajib `.daftar`** dan dibatasi jatah harian member (§9.13 "Limit harian").
- **`.hd`** (alias `.remini .upscale .waifu2x .enhance .perjelas`): skala `hd_skala` 2/3/4 (bawaan 2); mesin `hd_mesin` = `waifu2x` atau `realcugan` (hanya satu dipakai); waifu2x mendukung 2 dan 4 langsung, skala 3 = 2× lalu dirapikan ffmpeg. Input maks `hd_input_maks_px` (bawaan 2560). Hasil dikirim sebagai `dokumen` (kualitas utuh) atau `gambar`. Program dicari `cariProgram`: nilai ini → `tools/waifu2x/` atau `tools/realcugan/` → PATH. Jatah `limit_hd_harian` diambil setelah gambar lolos cek ukuran.
- **`.rembg`** (alias `.removebg .nobg .hapusbg`): `rembg` Python; model diunduh otomatis saat pemakaian pertama (~170 MB untuk `u2net`). Jatah `limit_rembg_harian` diambil setelah gambar tertulis di `tmp/`.
- **`.ai`**: Ollama dulu (host `127.0.0.1:11434`, model bawaan kode `gemma3:1b`, `ai_config.json`), cadangan API (`ai_api_provider` = `openai` memakai `ai_api_url` + `/chat/completions`; `gemini` memakai API resmi Google, cukup `ai_api_key`). Tanpa ingatan; **GLOBAL hanya 1 proses AI**; **tanpa wallet** — member dibatasi `limit_ai_harian` tanya/hari (owner tanpa batas), jatah diambil setelah pertanyaan & gambar siap dan dikembalikan bila AI gagal/timeout (lihat §9.13 "Limit harian"). Pemain harus terdaftar, tetapi **pemain sudahmati tetap boleh bertanya** (gerbang `sudahmati` sengaja tidak dipakai di sini).
- **Jatah `.ai` vs "AI sibuk":** `cek()` dipanggil **sebelum** pemeriksaan `running`, jadi member yang jatahnya habis mendapat pesan jatah (bukan "sedang memproses"). Sebaliknya member yang ditolak karena sibuk **tidak** kehilangan jatah karena `ambil()` baru jalan setelah slot proses didapat.
- **Konteks dari reply:** `.ai <teks>` + reply = teks pesan/caption yang di-reply digabung ke satu pesan user (`quotedText` + `susunTanya`, `ai/index.js`); `.ai` tanpa teks + reply = isi reply jadi pertanyaan (batas 600 karakter tetap berlaku). Footer jawaban AI dikenali dari `THIN` + `⏱️` lalu dibuang (termasuk ekor jatah `🎟️ sisa n/m`), jadi **kalau format footer diubah, sesuaikan `quotedText`** — awalan `\n${THIN}\n⏱️ ` jangan dihilangkan. Konteks dipotong di `ANSWER_MAX`. Hanya satu pesan yang terbaca (pertanyaan sebelumnya tidak ikut); tetap tanpa ingatan. Pesan `.ai` yang membawa reply boleh berupa teks, caption foto, caption video, atau caption dokumen. Jebakan: `quotedText` membaca `contextInfo` dari pesan `.ai` itu sendiri lewat daftar tipe pesan tetap (`extendedTextMessage`, `imageMessage`, `videoMessage`, `documentMessage`); kalau suatu saat ada tipe pesan pembawa caption baru, tambahkan juga di daftar itu.
- **Gambar/stiker (`sumberGambar` + `siapkanGambar`, `ai/index.js`):** urutan sumber = foto/video milik pesan `.ai` → stiker yang di-reply → foto/video yang di-reply. Semua diubah jadi JPG berlatar putih (stiker transparan bisa jadi hitam kalau tidak diratakan), sisi terpanjang `ai_gambar_maks_px`; WebP lewat `webpToPng`. Stiker animasi = frame pertama; video/GIF = satu frame pada `ai_video_frame_detik` (bawaan 0; lebih pendek dari itu = frame pertama), dan AI diberi tahu lewat baris `[Terlampir: ...]`. Batas ukuran video `video_maks_mb`, lainnya `foto_maks_mb`; dicek dari metadata (`fileLength`) **sebelum** unduh dan diulang setelah buffer jadi. Metadata dokumen ber-caption hanya terbaca setelah dibuka dari `documentWithCaptionMessage` (`unwrapDoc`), jadi jangan membaca `target.message` mentah. Lottie ditolak.
- **Jangan buang gambar diam-diam:** model tanpa vision tetap menjawab teksnya dan **mengarang** isi gambar. Lokal dicek lewat `cekVision` (`/api/show`); API diatur `ai_api_gambar`. Bila tidak ada yang bisa melihat, balas **sebelum** jatah diambil. API kompatibel OpenAI tidak bisa dicek otomatis: kalau jawabannya ngawur soal gambar, modelnya kemungkinan mengabaikan gambar.
- **Konteks reply pada caption:** `contextInfo` pesan bergambar ada di `imageMessage`/`videoMessage`/`documentMessage`, bukan `extendedTextMessage` (`quotedText`). Follow-up dengan me-reply jawaban AI tidak membawa gambarnya; reply foto/stikernya lagi.
- **Gemini:** thinking otomatis dibuat serendah mungkin per model (`2.5-flash`/`flash-lite` `thinkingBudget: 0`; `2.5-pro` 128; Gemini 3+ `minimal`/`low`); bila API menolak, bot mencoba level berikutnya.
- **API gambar:** POST multipart; hasil boleh gambar langsung atau JSON berisi link/base64 (otomatis, atau tunjuk `*_api_hasil`). API yang harus polling (async) belum didukung. Key tidak pernah dicetak.

## 9.10 `judi/` (slot)

- **`.settingslot` (owner, hanya di `.menu rahasia`):** `adaptif` (alias `off`) · `normal` (`on`; di `config.json` tetap `slotMode: "on"`) · `gacor` · `rtp <0-321>` atau preset (`pelit`=70, `normal`=95, `adil`=100, `gacor`=120, `maks`=321) · tanpa argumen = status. Satu mode aktif sekali waktu; `slotRtp` tetap tersimpan saat pindah mode.
- **Mesin (`_inti/slot.js`):** `adaptif` = mode "umpan lalu jerat" lama (**jangan diubah**); `normal` = tabel RTP 95; `gacor` = RTP 120; `rtp` = `slotRtpTable(conf.slotRtp)`. Di atas ~276,4 peluang kalah sudah 0 dan di ~320,51 seri juga 0, jadi setiap spin menang (jackpot 1,7%, besar 12,8%, menang 85,5%); nilai di atasnya dijepit ke tabel itu. Ambang yang dipakai kode perintah `.settingslot` adalah `SLOT_RTP_FULLWIN = 320.6` (`judi/index.js`); lihat `AGENTS.md` §11 soal angka yang tidak seragam. `slotExecute` tetap **sinkron** (cek saldo, potong, simpan hasil sekaligus).
- **Animasi (`slotPlay`):** hasil final tersimpan sebelum animasi. Delay awal 0,4–1,0 dtk → `send` → 3 frame putar lewat **edit pesan** (`sendMessage(jid, { text, edit: key })`) → hasil akhir. Jumlah frame/jeda tidak bergantung hasil/mode. Edit gagal → hasil akhir dikirim sebagai balasan baru; saat shutdown jeda frame terakhir dilewati.
- **Pengaman race:** `slotBusy` (Set per pemain) mengabaikan `.slot` kedua selama animasi; maks 4 animasi serentak (`SLOT_ANIM_MAX_PARALLEL`), selebihnya langsung hasil akhir.
- **Belum teranimasi:** spin pertama setelah memilih bansos (jalur `gameAsk` → `balasan.js`) masih instan. **Efek samping:** saldo dipotong sebelum animasi selesai, jadi `.wallet` bisa membocorkan hasil lebih dulu.

## 9.11 `balap/` dan `gacha/`

**`balap/` (balap kuda)**

- `.balap` membuka balapan + jendela taruhan 60 dtk (hanya grup). `.balap` saat terbuka = status. Taruhan `.balap <nominal> <no 1-6>` (min Rp1.000, satu per pemain; `parseAmount` menerima `10k`/`10rb`/`1jt`, `all` tidak). State hanya di memori (`races`, per grup).
- **Kuda:** tiap balapan 6 dari 33 kuda (`HORSE_POOL`, `pickRaceHorses`). Bila `Cahaya Musim Semi` (`haru: true`) ikut, peluangnya 1% (`HARU_WIN_PCT`) dan ia finis terakhir bila kalah; sisanya rata. Tanpa dia, keenam kuda sama.
- **Pembayaran (`settleRace`):** pot = semua taruhan; potongan rumah 5% (`HOUSE_PCT`, dibulatkan ke atas) **hilang dari peredaran**; sisanya dibagi ke penebak benar sebanding taruhan (sisa pembulatan ke taruhan terbesar). **Refund penuh (tanpa potongan)** bila < 2 pemain atau tak ada yang menebak benar. Bila *semua* menebak benar, potongan 5% tetap berlaku.
- **Pola suit:** `warnJudi`; pemain `sudahmati` ditolak (`DEAD_TEXT.taruhan`); `flush()` me-refund taruhan terbuka saat shutdown; crash dipulihkan `wager.recover()`. Satu pemain = satu game taruhan (`wager.enter`). Auto-debet pinjol jalan sebelum cek saldo; pemain berutang **tidak** diblokir (beda dengan `.suit`).
- **Animasi:** hasil ditentukan dan dibayar lebih dulu (`closeRace`); animasi 1 pesan + 3 edit + 1 edit akhir (jeda 0,9–1,4 dtk), posisi kuda tak pernah mundur. Selama animasi `.balap` baru di grup itu ditolak (fase `run`).

**`gacha/` (gacha fumo, Touhou)**

- **Harga:** 1x Rp5.000; 10x Rp45.000 (min. 1 Rare+; tarikan ke-10 dipaksa Rare+ bila 9 sebelumnya Biasa, rasio Rare 22 : Legendaris 3). `.gacha 1`/`.gacha 10` tampil konfirmasi harga dulu. Saldo dipotong sinkron setelah konfirmasi, tanpa refund. Pemain terdaftar & hidup; auto-debet pinjol seperti `.slot`.
- **Peluang:** Biasa 75% · Rare 22% · Legendaris 3%. **Pity** 50 (`PITY_MAX`): tarikan berikutnya pasti Legendaris, lalu reset; pity per pemain, lanjut antar paket.
- **Karakter (31):** daftar di `POOL` (`gacha/index.js`); tiap tingkat dipilih rata. Menambah nama = tambah ke `POOL`; menghapus nama = entri lama di `fumo.json` dibuang saat dimuat.
- **Animasi:** hasil final & saldo disimpan dulu; 1 pesan + 3 edit + 1 edit akhir (jeda 0,7–1,1 dtk); maks 4 animasi serentak; satu pemain tak bisa gacha ganda.
- **`fumo.json`:** `{ "<pemain>": { koleksi: { "<fumo>": jumlah }, pity, tarik, pajang: [nama|null ×3] } }`. Dimuat dengan validasi. `.deluser` ikut menghapus koleksi (`api.onUserDelete`).
- **Profil:** `akun/index.js` (`profileText`) menambah baris `🧸 Plushie: ...` lewat `api.gacha.profileLine(key)`. Modul gacha gagal dimuat → baris hilang, `.profile` tetap jalan.

## 9.12 Ekonomi & game lain (`inves/`, `fx/`, `tebakangka/`)

- **`inves` (model harga v2):** harga koin deterministik dari `seed + waktu` (tanpa timer), 1 langkah/menit, tanpa batas 24 jam. Harga = `0,1 + 0,9×S`, S martingale (tak bias, tak di bawah 0,1x); koin baru lebih liar. Cache harga hanya memori. `inves.json`: `{ coins: { "<koin>": { seed, start, v: 2 } }, pos: { "<pemain>": { "<koin>": { shares, modal } } } }`. Koin tanpa `v` dimigrasi otomatis saat dimuat. `.cekkoin` hanya membaca.
- **`fx`:** pasar tutup **Sabtu–Minggu WIB** (`.cekfx` tetap bisa). `setInterval` 60 dtk (`unref`, dibersihkan di `flush()`) untuk notifikasi SL/TP/likuidasi lewat `api.getSock()`. Data `fx.json` (`salt` + `api` + `pos`).
- **`fx` leverage & spread:** maks 1:500, BTC bawaan 1:100 (bisa dinaikkan sampai 500 lewat `fx_leverage_maks_btc`). Simulasi: BTC di 500x memberi pemain rata-rata +6% per menit **kotor** (sebelum spread dan biaya admin), karena rugi terpotong di 100% margin. Spread dari ukuran posisi, disimpan di `pos.spread` saat dibuka (posisi lama = 0). Biaya admin 2% tetap. Di harga asli, jeda cache/sumber masih bisa dimanfaatkan di leverage tinggi; kecilkan `fx_api_cache_detik` atau naikkan spread.
- **`fx` risiko terbuka:** simulasi mode gameplay (tanpa SL, sudah dipotong spread dan admin) menunjukkan rata-rata pemain masih untung bila posisi leverage maksimal bawaan ditahan berjam-jam (BTC 100x, EUR/USD 500x). Belum diperbaiki di kode.
- **`fx` harga asli (`fx_harga = asli`, `fx/harga.js`):**
  - Mode dan sumber dikunci per posisi (`pos.mode`, `pos.src`). Jangan menilai posisi dengan sumber lain: basis harga beda (emas Yahoo = futures `GC=F`, Twelve Data = spot), dengan leverage jadi untung/rugi palsu.
  - `step0` posisi asli = menit UTC sejak 1970 dan berfungsi sebagai checkpoint. Hasil SL/TP/likuidasi disimpan di `pos.closed`. Yang diperiksa hanya **harga penutupan** lilin (wick high/low diabaikan); lilinnya 1 menit, atau 5 menit bila jeda sejak checkpoint panjang (`fx/harga.js`).
  - `await` jaringan hanya di `prepare()`; sesudahnya `playerSelf` dibaca ulang dan jalur uang tetap sinkron.
  - Buka posisi hanya butuh harga segar (`quoteOf`); menutup atau mengubah posisi asli butuh harga segar **dan** riwayat yang mencakup checkpoint (`liveQuote`). Pengecualian: posisi yang sudah kena SL/TP/likuidasi boleh ditarik tanpa harga segar.
  - Batas diterima: bot mati lebih lama dari jangkauan riwayat (Yahoo ±1 bulan dengan lilin 5 menit, Twelve Data ±17 hari) = bagian itu tidak diperiksa; sumber mati = posisi tertahan sampai sumber pulih (termasuk bila `fx_api_key` dihapus untuk posisi Twelve Data); Yahoo tidak resmi dan emasnya tertunda ±10 menit (bisa dimanfaatkan pemain yang melihat harga spot).
  - **Diagnosa `cek-cookies.js`:** kunci selalu ditampilkan tersamar di bagian "Kredensial bot" (`.fx harga`, sumber yang benar-benar dipakai, `fx_api_key`); `--live` hanya menguji sumber bila `fx_harga = asli` (Yahoo tanpa key / Twelve Data 1 request yang memakai 1 kuota penyedia; hitungan `fx_api_maks_harian` di `fx.json` **tidak** berkurang). Kunci yang sah 32 karakter hex; key diisi tapi `fx_api = yahoo` = tidak dipakai.
- **`tebakangka`:** hanya grup, state memori, `flush()` membatalkan timer. Maks 12 tebakan; 5 salah pertama bebas, mulai ke-6 hadiah menyusut dan yang salah kena jeda. Hadiah maks 20×/jam per pemain (memori). Memakai `api.quiz` (kunci satu-game-per-grup) dan `api.level`.
- Kuis `tebak*`, `siapakahaku`, `math`, `family100`, `deretangka`: hanya grup, state memori, hadiah dari `api.quiz`, XP dari `api.level`.

## 9.13 Catatan baru (belum dikelompokkan)

Kotak masuk untuk temuan baru yang belum punya bagian sendiri. Tulis di sini dulu, lalu pindahkan ke bagian 9.x yang sesuai (atau jadikan bagian baru `9.14`, `9.15`, …) begitu sudah jelas fiturnya.

Saat memindahkan bagian ke nomor baru: perbarui daftar isi di atas **dan semua rujukan `§9.x`** di `AGENTS.md` §5, §8.1, dan §12.

**Format satu catatan**

```markdown
### <nama fitur atau berkas>

- **<kata kunci>:** gejala … → penyebab … → letaknya di `<fungsi>` (`<berkas>`) → cara verifikasi …
```

### `.listgrup` dan `.aktif` dari chat pribadi (`modul/daftargrup/index.js`)

- **Alur:** `.listgrup` (chat pribadi, owner asli) → `groupFetchAllParticipating`, induk komunitas dibuang, urut nama → `.aktif 1,3` / `.nonaktif 2`. `.aktif`/`.nonaktif` tanpa nomor di chat pribadi = tampilkan daftar.
- **Nomor:** merujuk ke daftar terakhir yang ditampilkan di chat itu, dari `.listgrup` **atau** `.listbc` (`_inti/daftargrup.js`, hanya memori). Berlaku untuk `.aktif`, `.nonaktif`, `.addbc`, `.delbc`. Jangan menghitung ulang nomor dari `conf.groups`: urutan kedua daftar berbeda. Setelah restart harus tampilkan daftar lagi.
- **Grup basi:** `.aktif <nomor>` mengambil ulang daftar grup; grup yang sudah ditinggalkan bot dilewati.
- **Game berjalan:** kedua jalur `.nonaktif` memanggil `abortGroupGames(jid)` → `abortGroup(jid)` di suit, tictactoe, blackjack, balap (refund). Timeout suit/ttt/bj juga mengecek `api.groupOff` sebagai jaring pengaman. Game bertaruhan baru wajib menyediakan `abortGroup`.
- **Chat yang boleh:** `realOwner` belum cukup, karena pesan dari nomor bot di chat orang lain juga `realOwner`. Semua balasan berisi nama grup dicek `api.chatOwner(sock, msg)` (termasuk laporan `.bc`).
- **Owner asli saja:** owner sementara (`.testowner`) tetap hanya bisa `.aktif` di dalam grup, supaya tidak melihat daftar semua grup.
- **Tes lapangan:** `.listgrup` → `.aktif <no>` → kirim `.ping`/`.menu` di grup itu → `.nonaktif <no>` → grup diam lagi; coba juga dari non-owner dan di dalam grup.

### `.bc` / `.broadcast` / `.announcement` (`modul/announcement/index.js`)

- **Alias:** `.bc`, `.broadcast`, dan `.pengumuman` ada di `modul/_inti/alias.js` (§9.16), target `.announcement`. Di log semuanya tampil sebagai `.announcement`.
- **Teks polos:** yang dikirim ke grup persis `rawArg` milik owner (baris baru utuh, spasi di awal/akhir dipangkas), tanpa kepala `📢 PENGUMUMAN`. Laporan ke owner tetap berkepala. Hanya teks; gambar/video ber-caption tidak ikut terkirim.
- **List bc (opt-in):** tujuan = `config.json: bcGroups` ∩ `groups` (`bcTargets`). Grup aktif yang tidak didaftarkan tidak dikirimi. List kosong = tidak ada tujuan, jadi setelah update owner harus `.addbc` dulu.
- **`.nonaktif` tidak menghapus entri list:** grup hanya dilewati, dan ikut lagi bila di-`.aktif` kembali. Keluarkan permanen dengan `.delbc` sebelum `.nonaktif` (atau `.delbc <ID grup>` di chat pribadi).
- **Nomor `.listbc` bisa bergeser:** nomor = urutan `groups`; setelah ada `.nonaktif`, lihat `.listbc` lagi sebelum `.addbc`/`.delbc`.
- **Perintah terpisah, bukan `.bc add`:** supaya pengumuman yang diawali kata "add"/"list" tidak terbaca sebagai perintah. Satu-satunya kata khusus di `.bc` adalah `stop`.
- **Privasi:** `.listbc` dan memilih grup lain hanya lewat chat pribadi, supaya nama grup lain tidak terbaca anggota.
- **Mode privat:** `.bc` ditolak dengan pesan selama `api.privateMode()` true; `.bc stop` dan pengelolaan list tetap jalan. Bila `.privatebot on` dinyalakan di tengah pengiriman, loop `broadcast` berhenti sebelum grup berikutnya dan laporan berstatus `dihentikan (mode privat aktif)`.
- **Daftar tujuan diambil saat mulai:** `.delbc` di tengah pengiriman tidak mengubah yang sedang berjalan (pakai `.bc stop`).
- **Verifikasi di WhatsApp:** (1) `.addbc` di grup A saja, lalu `.bc halo` → hanya A menerima `halo` polos. (2) `.privatebot on` lalu `.bc tes` → ditolak. (3) `.listbc` di chat pribadi menandai A dengan ✅.

### `.donasi` (`modul/hiburan/index.js`)

- **Perintah kecil di `hiburan/`:** `.donasi` sengaja ikut modul `hiburan` (seperti `.kontakowner`), bukan folder baru, karena hanya mengirim gambar + teks tetap. Tidak ada kunci `pengaturan.ini`, tidak ada file data, dan tidak butuh akun pemain; bekerja di chat pribadi maupun grup yang sudah `.aktif`.
- **Gambar QRIS manual:** `cmd_donasi` mencari `./qris.jpg` → `./qris.jpeg` → `./qris.png` (urutan sama dengan `menu.png`, `.jpg` diprioritaskan). Gambar asli owner disimpan sebagai `qris.jpg` dan **diabaikan git**; `qris.png` di repo hanya salinan placeholder dari `menu.png` supaya `.donasi` tetap mengirim gambar pada clone baru. Jangan menaruh QRIS asli di `qris.png` kalau repo akan dibagikan.
- **`fs` di-require sendiri:** `modApi.core` **tidak membuka `fs`** (hanya `intiCore` untuk file `_inti`). Versi pertama `.donasi` memakai `core.fs` dan gagal di lapangan dengan `Cannot read properties of undefined (reading 'existsSync')`; perbaikannya `const fs = require('fs')` di baris atas `hiburan/index.js` (pola modul `stiker/`, `unduh/`, `sistem/`). Saat menguji modul baru, tiruan `api.core` harus **tanpa** `fs` supaya jebakan ini ikut terdeteksi (lihat `AGENTS.md` §8.2).
- **Teks donasi:** caption/gambar menjelaskan uang donasi dipakai untuk keperluan server bot (hosting, listrik, kuota) dan pengembangan bot (fitur baru, perbaikan bug). Gambar gagal dibaca atau tidak ada → teks saja + petunjuk minta ke owner lewat `.kontakowner`; galat baca dicatat `⚠️ .donasi gambar … gagal dibaca`.
- **Verifikasi:** (1) `qris.jpg` + `qris.png` ada → `.jpg` yang dipakai; (2) `qris.jpg` rusak → teks saja + log `⚠️ … gagal dibaca`; (3) tanpa gambar → teks saja; (4) coba di chat pribadi + grup aktif. Log menampilkan `💝 .donasi dari …`. Saat mengetes modulnya, jalankan dari folder berisi gambar (path `./qris.*` relatif ke CWD bot).

### `.cpns` (`modul/cpns/`)

- **Apa ini:** kuis pilihan ganda latihan CPNS, hanya di grup aktif. `.cpns` = campuran (jenis dipilih acak dengan peluang sama: TWK, TIU, TKP), `.cpns twk|tiu|tkp` = satu jenis, `.cpns nyerah` = akhiri dan buka jawaban. Mengikuti pola `tebakkata`/`deretangka`: non-direct, state di memori, kunci satu-kuis-per-grup lewat `api.quiz` (nama `cpns`), `flush()` membersihkan timer, tanpa `abortPrivate` (tidak ada taruhan terkunci).
- **Bank soal:** `soal-twk.js` (30), `soal-tiu.js` (35), `soal-tkp.js` (45) di folder modul, dibaca `parseBank` saat modul dimuat. Format satu soal: teks soal (boleh beberapa baris), lima baris `A. `..`E. `, lalu `=<huruf kunci>`; antar soal baris `###`. Soal yang formatnya salah dilewati dengan log `⚠️ cpns: TWK soal ke-N dilewati (format salah)`. Soal baru cukup ditambahkan di akhir berkas yang sesuai (tidak ada angka jumlah yang ditulis di kode). Berkas `soal-*.js` bukan perintah; loader hanya memuat `index.js`, jadi aman (pola `unduh/kit.js`). Pecahan ditulis `a/b`, bukan LaTeX, supaya terbaca di WhatsApp.
- **Soal berasal dari tiga dokumen latihan buatan sendiri**, bukan soal resmi BKN. Kunci TWK dan TIU sama dengan kunci dokumen (TIU juga dihitung ulang saat menyusun, semuanya cocok). **Kunci TKP = pilihan berskor 5** dari tabel skor dokumen (keputusan owner: "pilih saja jawaban terbaik sebagai yang benar"); skor 1–4 pilihan lain tidak disimpan.
- **Pilihan diacak saat ditampilkan (`layout`):** kunci TKP di dokumen hampir selalu B (39 dari 45), jadi tanpa pengacakan pemain cukup mengetik B. TKP **selalu** diacak; TWK/TIU diacak kecuali semua pilihannya berurutan alami (diawali angka, `Rp`, `Pasal`, atau sila Pertama..Kelima; regex `ORDERED_RE`), dan pilihan terakhir yang diawali "Tidak dapat" tetap di posisi terakhir (`PIN_RE`). Huruf yang tampil ≠ huruf di berkas bank; yang dicocokkan adalah flag `ok` pada susunan yang sedang tampil (`g.shown`), bukan `q.key`.
- **Cara menjawab:** satu huruf `A`–`E` (huruf kecil, `A.`, `b)` juga diterima) langsung di chat tanpa perintah, ditangkap `onText`. **Satu kesempatan per orang per soal:** jawaban salah diberi reaksi ❌ dan orang itu tidak bisa menjawab lagi di soal tersebut (mencegah menebak A–E berurutan); soal tetap hidup sampai ada yang benar atau waktu habis. Jawaban pertama yang benar menang (`clearGame` dipanggil sinkron sebelum `await` apa pun, sama seperti `tebakkata`). Efek samping yang diketahui: pesan satu huruf dari orang lain di grup saat soal berjalan dianggap jawaban.
- **Waktu & hadiah** (konstanta `KAT` di `cpns/index.js`): TWK 75 dtk, Rp3.000 + 20 XP; TIU 120 dtk, Rp4.000 + 25 XP; TKP 90 dtk, Rp3.000 + 20 XP. Maks 20 hadiah per jam per pemain (`REWARD_PER_HOUR`, hitungan di memori, terpisah dari game lain). Jeda 6 dtk antar soal. Soal campuran memakai hadiah jenis soal yang terpilih.
- **Tidak daftar boleh main:** `giveReward` mengembalikan catatan `📝 Belum terdaftar, jadi tanpa hadiah` (pemain tanpa `.daftar` tetap bisa menang dan namanya disebut, tapi wallet/XP tidak berubah); pemain `sudahmati` dapat catatan arwah; batas per jam menampilkan catatan sendiri.
- **Tanpa kunci `pengaturan.ini` dan tanpa file data baru** (`.gitignore` tidak berubah). Waktu dan hadiah sengaja di kode seperti kuis lain, bukan di `pengaturan.ini`.
- **Verifikasi (otomatis, di luar repo, modul asli + `api` tiruan):** 30/35/45 soal terbaca tanpa soal dilewati; kunci TWK/TIU/TKP sama dengan dokumen; setiap pengacakan tetap punya tepat satu jawaban benar dengan teks yang sama; opsi angka/sila tetap urut dan "Tidak dapat…" tetap terakhir; salah → ❌ + terkunci; benar → menang sekali; tidak terdaftar tanpa hadiah, terdaftar +wallet/+XP; batas 20×/jam; mode campuran memunculkan ketiganya; `api.quiz` terkunci/lepas; ditolak saat `tebakkata` berjalan; `flush()` bersih. **Belum diuji langsung di WhatsApp.**

### Bank soal `.tebakkata` `.tebaktokoh` `.tebakunsur` `.family100` (penambahan soal)

- **Jumlah sekarang (sebelum → sesudah):** `.tebakkata` 167 → 316 kata (hitungan `WORDS`, minimal 4 huruf), `.tebaktokoh` 62 → 147 tokoh, `.tebakunsur` 43 → 74 unsur, `.family100` 8 → 34 survei. Tidak ada angka jumlah yang ditulis di kode atau dokumen lain, jadi menambah soal cukup menambah baris di berkas modulnya.
- **Penambahan kedua:** `.tebakkata` 316 → 441, `.tebaktokoh` 147 → 226, `.tebakunsur` 74 → 118, `.family100` 34 → 74 survei. Kata ulang (mis. lumba-lumba, kupu-kupu) jangan dimasukkan sebagai potongannya, karena jawaban lengkapnya akan ditolak.
- **Yang sengaja tidak disentuh:** `.siapakahaku` dan `.cpns` (bank soal dari dokumen milik owner, termasuk revisi atas keputusan owner), `.deretangka` / `.math` / `.tebakangka` (soal dibangkitkan program), `.tebakbendera` / `.tebaknegara` / `.tebakprovinsi` (data sudah lengkap: 197 negara, 38 provinsi).
- **`.tebakkata`:** satu kata, huruf biasa, tanpa spasi atau tanda hubung (petunjuk di detik ke-30 menghitung `w.length`, jadi `laba-laba` akan tampil salah jumlah huruf). Petunjuk **tidak boleh memuat kata jawabannya**, termasuk sebagai potongan kata lain (mis. "kecamatan" memuat "camat"). Kata yang sama setelah `norm` tidak boleh dobel.
- **`.tebaktokoh`:** nama dan alias harus **unik di seluruh bank** setelah `norm` (mis. alias `Sutomo` sudah dipakai Dr. Soetomo, jadi Bung Tomo hanya memakai `Bung Tomo`). Petunjuk tidak boleh memuat nama atau alias tokoh itu sendiri.
- **`.tebakunsur`:** baris di `RAW` diurutkan menurut nomor atom. Sudah **lengkap 1–118** (semua unsur yang dikonfirmasi IUPAC), atas permintaan owner; aturan lama "hanya unsur dengan kegunaan khas" tidak berlaku lagi. Unsur superberat memakai asal nama sebagai petunjuk. Golongan tampil di petunjuk detik ke-30.
- **`.family100`:** tiap survei 8 jawaban satu kata. Kamus `ALIASES` dikunci dengan **`norm(kata)`** (jawaban `lumba-lumba` → kunci `lumbalumba`), nilainya varian ejaan yang juga diterima, dan berlaku untuk kata itu di **semua** survei. Jawaban yang punya alias tidak boleh bertabrakan dengan jawaban lain di survei yang sama (mis. alias `bola` milik `sepakbola` aman karena survei olahraga tidak punya jawaban `bola`).
- **Jebakan saat menyisipkan lewat skrip:** di `tebaktokoh/` dan `tebakunsur/` ada baris kosong antara penutup backtick `RAW` dan `const ENTRIES`, sedangkan di `tebakkata/` tidak ada. Penanda pencarian harus toleran terhadap baris kosong, kalau tidak file bisa terpotong.
- **Temuan lama, sudah diperbaiki:** (1) `.tebaktokoh` entri Sunan Kalijaga: petunjuk dulu memuat "Walisongo" yang juga diterima sebagai jawaban; sekarang nama utama `Sunan Kalijaga` (alias `Kalijaga`), "Walisongo" tidak lagi diterima, petunjuk tanpa kata itu. (2) petunjuk `Louis Pasteur` dulu memuat "pasteurisasi"; sekarang diparafrasekan. (3) entri `es|...` di `.tebakkata` dihapus: kata 2 huruf selalu dibuang filter `word.length >= 3` di `ENTRIES`, jadi tidak pernah jadi soal; kata baru harus minimal 4 huruf (`WORDS`).
- **Verifikasi (di luar repo, modul asli + `api` tiruan):** `node --check` keempat berkas; setiap soal baru dimuat tanpa ada yang dilewati; semua jawaban dan alias tiap soal diterima oleh `onText`, jawaban ngawur ditolak; tidak ada jawaban dobel antar soal; tidak ada petunjuk baru yang membocorkan jawabannya; tiap survei `.family100` punya 8 jawaban unik dan semua alias terterima. **Belum diuji langsung di WhatsApp.**

### `.tebakbendera` `.tebaknegara` `.tebakprovinsi`

- **Data negara satu sumber:** `_inti/datanegara.js` (193 anggota PBB + Vatikan, Palestina, Taiwan, Kosovo), dipakai `.tebakbendera` dan `.tebaknegara`. Format di kepala berkas. Data provinsi (38) ada di `modul/tebakprovinsi/index.js`.
- **Soal tidak boleh bocor:** kolom ciri khas tidak boleh memuat nama/alias jawabannya. Ibu kota yang memuat nama jawaban (Gorontalo, Kuwait City) disamarkan `samarkan` (`_inti/kuistebak.js`).
- **Alias jawaban harus unik** setelah `norm`. Contoh: "Kongo" saja sengaja tidak diterima karena ada dua negara.
- **Bendera kembar:** Indonesia/Monako, Chad/Rumania, Belanda/Luksemburg tampil (hampir) sama, jadi `.tebakbendera` langsung menyebut kawasannya di soal (`KEMBAR`).
- **Hadiah:** `.tebaknegara` dan `.tebakprovinsi` Rp2.500 + 15 XP, 20×/jam per game per pemain; belum `.daftar` tetap boleh main tanpa hadiah. Konstanta di kode, seperti kuis lain.
- **Data bisa basi:** ibu kota dan jumlah provinsi bisa berubah (mis. Guinea Khatulistiwa pindah ke Ciudad de la Paz, Januari 2026).
- **Verifikasi:** uji di luar repo dengan `api` tiruan (menang terdaftar/tidak, waktu habis, nyerah, batas per jam, `flush`, alias unik, soal tidak bocor). **Belum diuji langsung di WhatsApp.**

### `.siapakahaku` (`modul/siapakahaku/`)

- **Pola:** sama dengan `.tebakkata`: non-direct, hanya grup, state di memori, kunci satu-kuis-per-grup lewat `api.quiz` (nama `siapakahaku`), `flush()` membersihkan timer, tanpa `abortPrivate`/`abortGroup` (tidak ada taruhan). `.siapakahaku nyerah` (`menyerah`/`skip`) membuka jawaban. Tidak punya alias.
- **Waktu & hadiah** (konstanta di `index.js`): 60 dtk, petunjuk di detik ke-30, jeda 6 dtk antar soal, Rp2.500 + 15 XP, maks 20 hadiah per jam per pemain (memori). Belum `.daftar` boleh main dan menang tanpa hadiah; `sudahmati` tanpa hadiah. Tanpa kunci `pengaturan.ini` dan tanpa file data baru.
- **Bank soal (`soal.js`):** 300 soal dari tiga dokumen milik owner, urutan sama dengan nomor dokumen (no. 1–300). Satu baris `pertanyaan|jawaban;alias`; baris `# Nama` = kategori. `Siapakah aku?` ditambahkan `index.js`. Baris tanpa jawaban dilewati **tanpa log**, jadi setelah mengedit, cek jumlah soal di `.menu game`.
- **Pencocokan (`accepted`, `onText`):** seluruh pesan harus sama dengan salah satu jawaban setelah dinormalisasi (`norm`); tidak ada pencocokan sebagian. Bagian dalam kurung dan pilihan "A atau B" otomatis diterima terpisah. Huruf yang tidak terurai NFKD (mis. `ø` di Søren) terbuang oleh `norm`, jadi wajib ada alias ejaan biasa. Pesan > 80 karakter diabaikan.
- **Alias jawaban ditambahkan saat memasukkan soal** (bukan dari dokumen), termasuk jawaban lain yang juga cocok dengan petunjuk (mis. kanguru untuk "kantong di perut"). Jangan menambah alias yang bisa ditebak hanya dengan menyalin kata dari soal (mis. "kadal", "piezoelektrik").
- **Antar soal:** shuffle bag per grup, jadi 300 soal habis dulu sebelum berulang (hilang saat restart). Beberapa jawaban memang sama di soal berbeda (mis. Mohammad Hatta, Gurita).
- **Soal yang direvisi atas keputusan owner (berbeda dari dokumen asli, jangan dikembalikan):**
  - 139: jawaban hanya anteater; trenggiling (ordo Pholidota) sengaja tidak diterima.
  - 189: petunjuk diganti supaya tidak menyebut "Tibet"; "Tibet" kini diterima.
  - 230: soal dan jawaban diganti menjadi tikus berduri Afrika (salamander bukan mamalia).
  - 231: jawaban bintang laut; kalimat soal ikut disesuaikan karena "lima pasang lengan" dan mengeluarkan organ untuk pertahanan tidak cocok.
  - 235: soal diganti (lahir betina lalu jadi jantan); ikan badut dan kakap putih tidak lagi diterima karena urutannya terbalik. Napoleon, kakatua, dan wrasse diterima karena cocok dengan petunjuk.
  - 236: jawaban paus atau lumba-lumba; penyu tidak diterima. Petunjuk huruf memakai "Paus".
  - 298: diganti menjadi wildebeest (gnu), dipindah ke kategori "Hewan dan Biologi" lewat baris `#` sebelum dan sesudahnya.
- **Revisi lanjutan (owner memberi keleluasaan):**
  - 114: "novel" menjadi "puisi epik".
  - 128: petunjuk memakai kasta raja, ratu, pekerja, prajurit; lebah dan semut tidak lagi diterima ("anai-anai" diterima).
  - 139: ditambah "berbulu tanpa sisik maupun duri" supaya trenggiling tidak cocok.
  - 223: ditambah ciri berduri, menggulung, dan melahirkan anak, supaya hewan hibernasi lain tidak cocok.
  - 225: petunjuk diganti (fosil hidup, darah biru untuk deteksi racun bakteri) karena ciri lama dimiliki banyak hewan.
  - 286: "dataran tinggi" menjadi "wilayah dataran rendah".
- **Verifikasi (di luar repo, modul asli + `api` tiruan):** 300 soal terbaca; jawaban utama tiap soal diterima; jawaban salah diabaikan; terdaftar/tidak/sudahmati; batas 20 hadiah; petunjuk, waktu habis, nyerah, kuis lain sedang berjalan, chat pribadi, `flush()`. Bot dijalankan tanpa login: 43 modul termuat, tanpa bentrok. **Belum diuji langsung di WhatsApp.**

### `.bansos` mingguan (`modul/wallet/index.js`)

- **Perintah:** `.bansos` kini perintah sendiri di `wallet/` (non-direct), bukan alias `.kirimbansos` lagi. Alias `'.kirimbansos': ['.bansos']` di `_inti/alias.js` **dihapus** supaya `.bansos` tidak diterjemahkan ke `.kirimbansos` (owner) dan tidak bentrok.
- **Syarat:** pemain `.daftar`, tidak `sudahmati`, dan belum tercatat main slot (`judol.bansos === true` ditolak: "tercatat pernah main slot"). Pinjol di-auto-debet dulu (`pinjolSettle`), ekor `pinjolTail` ikut di balasan. Tanpa taruhan, tanpa cooldown global; tanpa `Wallet` khusus.
- **Nominal (opsi B):** `bansos_klaim_nominal` (bawaan Rp100.000) yang benar-benar masuk wallet (dipotong `WALLET_MAX`), `bansos_diumumkan` (bawaan Rp800.000) yang ditulis di pengumuman, dan baris `💸 Dana yang sampai ke wallet: …` menampilkan jumlah yang benar-benar bertambah (selisih setelah batas wallet). Keduanya diatur di `pengaturan.ini` bagian `[bansos]`.
- **Cooldown:** sekali tiap `bansos_cooldown_hari` hari **dunia nyata** (bawaan 7 = seminggu sekali), memakai `Date.now()`; waktu klaim terakhir disimpan di `dataplayerjudol.json: bansosKlaim` (field baru; wajib ada di `judolLoad` **dan** `judolEnsure`, kalau tidak hilang saat restart). Saat belum waktunya, balasan memuat sisa waktu `fmtBansosWait`: `X hari Y jam lagi` (di bawah 1 jam: `Z menit`); waktu di masa depan dianggap baru saja. Setelah klaim, balasan menyebut `Bansos berikutnya: N hari lagi`.
- **Jebakan:** jangan menaruh `.bansos` sebagai alias di `PERINTAH` — `handle()` mengubah alias sebelum routing, jadi perintah asli `.bansos` tidak akan pernah sampai ke modul. Log: `🏛️ .bansos <key> +<masuk> (diumumkan <nominal>)`.
- **Verifikasi (mock core, `tmp/_uji-fitur-baru.js` sementara):** klaim pertama +100.000 walau diumumkan 800.000, kedua kena cooldown dan menyebut `7 hari 0 jam lagi`, sisa `0 hari 23 jam lagi` setelah 6 hari 1 jam, klaim lagi setelah 7 hari, blok pemain ber-flag judol dan sudahmati. **Belum diuji langsung di WhatsApp.**

### Nama bot & versi bot (`pengaturan.ini` `[umum]`, `virgobot.js`)

- **`nama_bot`:** kunci teks baru (bawaan `VirgoBot`, boleh kosong). `BOT_NAME` di `virgobot.js` = `BATAS.nama_bot` dirapikan spasi + dipotong 30 karakter; kosong/spasi saja = `VirgoBot`. Berlaku setelah restart. Dipakai menu, `.menu status` (`<NAMA> STATUS`), `.info`, `.donasi`, `User-Agent` di `_inti/unduh.js` (getter `intiCore`/`modApi.core` `BOT_NAME`), `.menu` caption gambar. Teks docs/nama proyek di README tidak ikut berubah.
- **`BOT_VERSION`:** satu-satunya sumber versi di kode (`1.3.4 alpha`), dipakai `buildMenu`, `buildMenuFull`, dan baris `🛠️ Versi bot` di `.info`; diekspor lewat `core.BOT_VERSION`. Setiap update: naikkan `BOT_VERSION`, `version` di `package.json` (`1.3.4-alpha`), dan badge `README.md` (AGENTS.md §1 butir 14). Jangan menulis angka versi langsung di teks menu lagi.
- **Verifikasi:** `baca-pengaturan` memuat 100 nilai (62 angka + 38 teks) tanpa peringatan pada contoh bersih; `nama_bot` kosong tetap `VirgoBot`; semua `node --check` lulus.

### Animasi `.fc` (`modul/hiburan/koinanim.js`)

- **Cakupan:** lempar koin biasa `.fc` (`cmd_fc`) dan hasil tantangan `.fc terima` (gratis & bertaruh, `taruhanfc.js` lewat `playAnim`). Hasil dan saldo tetap ditentukan lebih dulu (`slot`/`balap` aturan §1 butir 12); animasi hanya frame putar (`🪙 LEMPAR KOIN` + `Memutar koin...`) lalu hasil final lewat **edit pesan**. Frame tidak bergantung hasil, jadi tidak membocorkan apa pun.
- **Kontrol:** 4 frame putar total (`FRAME_COUNT`, jeda 350–650 ms), maks 4 animasi serentak (`MAX_PARALLEL`); saat animasi penuh atau `api.isShuttingDown()` langsung kirim hasil final tanpa edit. Edit gagal → coba hasil akhir via `reply` + log `⚠️ .fc gagal edit animasi` / `⚠️ .fc gagal edit hasil akhir`. `koinanim.js` bukan perintah (seperti `taruhanfc.js`), langsung dipakai `hiburan/index.js`; `taruhanfc(api, anim)` menerima helper animasi dan tetap jalan tanpa itu.
- **Verifikasi:** mock `api` + `c` (frame awal terkirim, hasil akhir lewat edit, shutdown langsung reply final). **Belum diuji langsung di WhatsApp.**

### `.kiss` `.pat` `.colek` (`modul/iseng/`)

- **Modul baru:** `modul/iseng/index.js` (`direct: true`, 4 perintah: `.kiss .pat .colek .iseng`). Hanya grup aktif; tanpa `.daftar`, tanpa wallet, tanpa taruhan.
- **Sakelar per grup:** `.iseng on/off` (tanpa argumen = status) oleh admin grup atau owner (`getMeta`/`findParticipant`/`isAdminP`, pola `.antilink`). Disimpan di `config.json: isengGroups` (daftar id grup; tidak diisi `loadConf()`, kosong = nonaktif). Bawaan **nonaktif**; perintah iseng menolak dengan `belum aktif … *.iseng on*` sampai dinyalakan.
- **Target:** nomor (kata pertama), tag (`mentionedJid`), atau reply; menolak diri sendiri dan akun bot (`botIds`). Teks: `😘 *A* mencium *B*!`, `🤗 *A* mengelus kepala *B*!`, `👉 *A* mencolek *B*!`. Nama diambil `pushName`/`core.pushNames`, cadangan `@nomor`.
- **Sumber GIF:** `pengaturan.ini` `[iseng] iseng_gif_sumber` = `api` (bawaan: pihak ketiga dulu) atau `lokal` (folder lokal dulu); sumber lain otomatis jadi cadangan. Pihak ketiga tanpa API key: `nekos.best` (`/api/v2/{kiss|pat|poke}`, `results[0].url`) lalu `waifu.pics` (`/sfw/{kiss|pat|poke}`, `url`); timeout 8 dtk, maks 8 MB. Lokal: `aset/gif/kiss/`, `aset/gif/pat/`, `aset/gif/colek/` berisi `.gif` atau `.mp4` (dipilih acak; diabaikan git; `ROOT_DIR` = folder bot). GIF/MP4 dikirim sebagai video MP4 `gifPlayback: true` (`mimetype: video/mp4`) + caption. **GIF mentah tidak boleh dikirim langsung** (dulu `mimetype: image/gif` diterima Baileys tanpa galat tetapi pesan tidak muncul di chat; log berhenti di baris `iseng ...`). GIF dikonversi dulu ke MP4 lewat `ffmpeg` (`keMp4`: `-t 10`, lebar maks 480, libx264/yuv420p, `+faststart`, file sementara `tmp/iseng_<uid>_*` lalu `cleanTmp`); MP4 lokal (`ftyp`) dipakai apa adanya. Kirim dibungkus `withTimeout` 30 dtk; gagal/timeout → teks caption + `⚠️ GIF sedang tidak tersedia.` Galat dicatat `⚠️ iseng: konversi GIF ke MP4 gagal: …` / `⚠️ iseng: kirim GIF gagal: …` / `⚠️ iseng: GIF <sumber> gagal: …`.
- **Balasan "back":** setiap pesan bot dicatat di memori `backMap` (kunci id pesan, TTL `iseng_back_menit` bawaan 10 menit, maks 500 entri). Target (hanya `rec.ke`) me-reply pesan bot dengan `.<aksi> back` (aksi harus sama) → peran ditukar (target jadi pelaku), sekali pakai (`backMap.delete`). Tanpa reply / chat lain / bukan target / aksi beda → pesan penolakan masing-masing. State hilang saat restart (`flush()` membersihkan).
- **Jeda:** `iseng_cooldown_detik` (bawaan 5, 0 = tanpa jeda) per nomor pengirim (`c.from`), dicek sebelum kirim; diam (tanpa balasan) bila masih jeda.
- **Verifikasi:** mock core + folder lokal `aset/gif/pat/a.gif` (uji `tmp/_uji-fitur-baru.js` sementara): belum aktif ditolak, non-admin ditolak `.iseng on`, admin menyalakan, `.pat @user` mengirim video `gifPlayback`, caption/mention benar, bukan target ditolak saat back, target back menukar peran + mention, back kedua hangus, diri sendiri & bot ditolak. **Belum diuji langsung di WhatsApp; pemanggilan API pihak ketiga (nekos.best/waifu.pics) belum dites jaringan.**

### `makeJsonStore` / `userSave()` / `judolSave()` (`modul/_inti/pemain.js`)

- **Gejala:** `user.json` atau `dataplayerjudol.json` tiba-tiba berisi `null` → pembacaan berikutnya menganggap file rusak, me-rename jadi `<file>.json.rusak-<ts>`, dan semua pemain hilang dari pandangan bot (datanya masih ada di file `.rusak-*`).
- **Penyebab:** `makeJsonStore.save()` dulu menulis apa pun yang dikirim tanpa cek; `userData`/`judolData` masih `null` bila save dipanggil sebelum load.
- **Akar masalah sudah ditutup di `save()`:** `save(data)` menolak `null`/`undefined`/array/non-objek dengan `⚠️ <file> tidak disimpan: data bukan objek` dan mengembalikan `false`, tanpa membuat file dan tanpa meninggalkan `*.tmp`. Ini melindungi **semua** file yang memakai `makeJsonStore`: `user.json`, `dataplayerjudol.json`, `taruhan.json`, `ai_config.json`, `fx.json`, `fumo.json`, `inves.json`, `status.json`. (`afk.json` punya penulis sendiri di `afk.js`, tidak lewat store ini.) Nilai balik `save()` sekarang `true`/`false`; **tidak ada pemanggil yang memakainya**, jadi ini murni tambahan.
- **Lapisan kedua (tetap dipertahankan):** `if (!userData) return` di awal `userSave` dan `if (!judolData) return` di awal `judolSave`. Tujuannya bukan lagi mencegah file `null` (sudah dijaga `save()`), tapi menjaga semantik hook: saat data belum dimuat, `userSave()` no-op **dan `userSaveHooks` tidak dipanggil**. Modul `level` aman karena `dirty` baru bernilai true setelah `userData` terisi (hook-nya hanya mematikan `dirty`).
- **Semua pemanggil sekarang memuat data lebih dulu** (lewat `playerSelf`/`userFind`/`judolEnsure`/`userLoad`), termasuk `wager.recover()` saat `require` (`credit` → `getUser` → `userLoad`). Jadi guard ini pengaman terhadap pemanggil baru yang salah urutan, bukan perbaikan gejala yang sedang aktif.
- **`read()` tidak diubah:** file `null`/array tetap dianggap rusak → diganti nama `.rusak-*` dan dibaca sebagai `{}`. Sengaja dibiarkan supaya file lama yang sudah terlanjur rusak tetap terselamatkan dengan cara yang sama.
- **Verifikasi (modul asli + core tiruan, file sementara):** `save(null|undefined|[]|"teks"|0|false)` tidak membuat file & tidak meninggalkan `.tmp`; `save({})`, objek biasa, dan objek tanpa prototipe diterima; `read()` tetap seperti dulu; `userSave()`/`judolSave()` sebelum load tidak membuat file, setelah load tersimpan objek normal; `userSaveHooks` jalan saat data ada dan dilewati saat guard aktif; delapan bentuk data asli per modul tersimpan dan terbaca balik tanpa `.rusak-*` baru.

### `.sambutmember` (`modul/grup/index.js`)

- **Status sambutan menerima `on`/`off`:** selain `aktif`/`nonaktif`, `.sambutmember on` dan `.sambutmember off` sekarang diterima lewat helper `sambutStatus()` dan **disimpan tetap sebagai `aktif`/`nonaktif`** di `config.json: sambutMember[jid].status`. Normalisasi ini penting karena `welcomeMembers` (`_inti/grup.js`) dan hitungan di `.info` (`sistem/index.js`) membandingkan `status === 'aktif'`; kalau `on` disimpan mentah, sambutan tidak akan pernah aktif.
- **Jebakan lama:** sebelum ini `.sambutmember on` **bukan** mengubah status, melainkan tersimpan sebagai *pesan sambutan custom* berisi teks "on" (argumen apa pun yang bukan `aktif`/`nonaktif` dianggap pesan). Karena itu nilai status dan pesan custom harus dibedakan lebih dulu, jangan menebak dari panjang argumen.
- **Teks bantuan ikut diperbarui:** balasan status, petunjuk setelah menyimpan pesan custom, dan baris menu `grup` menyebut `on/off`.
- **Verifikasi:** (1) `.sambutmember on` → `✅ Sambutan member diaktifkan.` dan `config.json` berisi `status: "aktif"` (bukan `"on"`); (2) `.sambutmember off` idem ke `nonaktif`; (3) `.sambutmember halo semuanya` tetap tersimpan sebagai `pesanCustom`; (4) `.sambutmember` tanpa argumen menampilkan status + cara pakai; (5) member baru masuk → sambutan terkirim setelah `on`, tidak terkirim setelah `off`.

### Limit harian `.ai` `.hd` `.rembg` (`modul/_inti/limitharian.js`)

- **Bentuk:** helper murni `module.exports = { ambil, cek, kembalikan, teksReset, teksHabis, teksSisa, hariIni }`, di-`require` langsung oleh `ai/`, `hd/`, `rembg/` (bukan pola `(core) =>`, bukan getter `intiCore`/`modApi.core`). Tidak membaca `pengaturan.ini` (batas dikirim pemanggil) dan **tidak membuka `fs`**: penyimpanan `limit_harian.json` lewat `makeJsonStore` kiriman pemanggil (§6.2 di `AGENTS.md`).
- **Data:** `limit_harian.json` = `{ "tanggal": "YYYY-MM-DD", "orang": { "<kunci akun>": { "ids": ["628…", "…@lid"], "ai": 2, "hd": 0, "rembg": 1 } } }`. Tiga penghitung terpisah: `.ai` habis tidak memengaruhi `.hd`. Batas: `limit_ai_harian`, `limit_hd_harian`, `limit_rembg_harian` di bagian `[limit]` `pengaturan.ini` (bawaan 5, rentang 0–1000).
- **Kunci identitas = akun pemain** (`me.key` dari `await api.playerSelf(c)`), **bukan** `ctx.from`: nomor telepon dan LID orang yang sama bisa datang bergantian (grup vs chat pribadi). `ids` = gabungan `api.senderNums(msg)` + `me.rec.ids`. Bila satu pesan mengenai beberapa entri (kasus LID/nomor belum tergabung), entri **digabung**: `ids` disatukan dan hitungan diambil **terbesar** — jangan dijumlahkan, itu menggandakan jatah orang yang sama.
- **Reset malas (lazy), bukan timer:** tanggal lokal hari ini (`hariIni`, dari `getFullYear/getMonth/getDate`) dibandingkan dengan `tanggal` di file; beda hari = `orang` dikosongkan. **Jangan pakai `toISOString()`**: itu UTC, di WIB resetnya jadi pukul 07.00. Karena tidak ada timer, bot yang mati melewati tengah malam tetap benar saat start lagi; token `kembalikan` dari hari lain diabaikan supaya tidak mengurangi hitungan hari baru.
- **Urutan pakai di modul:** `cek(opsi)` (menolak lebih awal, hitungan **tidak** naik) → kerja berat → `ambil(opsi)` (naik 1, mengembalikan `token`) → kirim hasil → `berhasil = true`. Blok `finally` memanggil `kembalikan(jatah.token)` bila `jatah && !jatah.bebas && !berhasil`. Semua jalur gagal (gambar tidak terbaca, API error, `reply ❌`, `catch`, kiriman gagal) otomatis mengembalikan jatah lewat satu titik itu.
- **`ambil()` WAJIB di dalam callback `submit`** untuk `.hd`/`.rembg`: `submit()` (`virgobot.js`) bisa kembali **tanpa menjalankan callback** (disk penuh, satu pengguna satu tugas aktif, antrean penuh). Mengambil jatah di luar callback membuat jatah bocor tanpa hasil. `cek()` di luar `submit` aman karena tidak mengubah apa pun.
- **Owner** (`ctx.isOwner`: owner asli + `.testowner`) = `{ bebas: true }`, **tidak menyentuh file** dan tidak mendapat ekor `🎟️ sisa …`. Batas `0` = perintah **ditutup untuk member** (bukan tanpa batas); owner tetap bisa.
- **`.ai` tanpa wallet:** pembayaran wallet (`wager.lock`), potongan pinjol otomatis (`pinjolSettle`), dan gerbang `sudahmati` sudah dihapus. **Efek samping yang disengaja:** pemain yang sedang memegang taruhan game lain tetap boleh bertanya (dulu ditolak `hold`), dan pemain sudahmati boleh bertanya. `.aiharga` dihapus seluruhnya (fungsi, `OWNER_CMDS`, `cmds`, `switch`, baris menu, dan alias `.hargaai` di `_inti/alias.js`) — kalau aliasnya tertinggal, start mencetak `⚠️ Alias .hargaai menunjuk ke .aiharga yang tidak ada`.
- **Footer `.ai`:** `\n${THIN}\n⏱️ <detik> dtk` + `teksSisa(jatah)`. Awalan `\n${THIN}\n⏱️ ` **jangan diubah**: `quotedText` memakainya untuk membuang footer saat jawaban AI di-reply.
- **Batas & pesan:** `teksHabis(cmd, r)` → `❌ Jatah .ai hari ini habis (5/5).` + jam reset, atau `❌ .ai sedang ditutup untuk member.` saat `batas = 0`. `teksSisa` → ` • 🎟️ sisa 3/5`. Log jatah habis dibatasi `canNotify('limit:<cmd>:<from>', 60000)` supaya tidak spam.
- **Sakelar `limit_harian_aktif` (`ya`/`tidak`, bawaan `ya`):** `tidak` = `.ai` `.hd` `.rembg` bebas untuk **semua** orang tanpa hitungan. Dikirim pemanggil sebagai `opsi.aktif`; `cek()`/`ambil()` langsung mengembalikan `{ ok: true, bebas: true, mati: true }` **sebelum** `buka()`/`segarkan()`, jadi `limit_harian.json` tidak dibuat/diubah sama sekali. Pesan `teksHabis` tidak pernah muncul, `teksSisa` kosong (tidak ada `🎟️ sisa`), dan `.info` menampilkan `DIMATIKAN (limit_harian_aktif = tidak)`. Teks petunjuk `.ai`/`.hd`/`.rembg` ikut menyebut limit harian dimatikan. **Jangan** menganggap `tidak` sebagai `batas = 0`: `0` menutup perintah untuk member, `tidak` justru membuka semuanya.
- **Diterima (bukan bug):** bot mati setelah `ambil()` dan sebelum hasil terkirim = 1 jatah hilang (tidak ada `taruhan.json` yang memulihkannya). `limit_harian.json` gagal disimpan (disk penuh) → hitungan tetap di memori sampai bot dimatikan, dicatat sekali `⚠️ limit_harian.json gagal disimpan`. File rusak/berisi `null` → `makeJsonStore` me-rename ke `*.rusak-<ts>` dan hitungan mulai dari 0.
- **Verifikasi (otomatis, di luar repo, modul asli + `api` tiruan, `makeJsonStore` asli):** 42 cek helper (batas habis, penghitung terpisah, owner 50× tanpa file, reset tengah malam, `TZ=UTC` vs `Asia/Jakarta`, `kembalikan` ganda tidak negatif, token hari lalu, penggabungan nomor+LID pakai nilai terbesar, `batas = 0`, `limit_harian_aktif = tidak` tidak menyentuh file, file rusak, `teksReset`, `cek` tidak menaikkan); 35 cek modul (`.ai` gagal → jatah kembali, sukses → footer + sisa, konteks reply tanpa footer, gambar ditolak sebelum `ambil`, sudahmati tetap dilayani, habis ditolak sebelum "AI sibuk", owner tanpa file, `.hd`/`.rembg` `NEED_DAFTAR`, video/terlalu besar tanpa potong, mesin gagal → kembali, `submit` yang tidak menjalankan callback, sukses → caption sisa); 11 cek teks petunjuk `.ai` (member baru/habis/ditutup/owner/mati, tidak ada `undefined`); 13 cek `pengaturan.ini` (contoh bersih tanpa peringatan, nilai tidak sah → bawaan + peringatan, file lama → peringatan kunci baru). **Belum diuji langsung di WhatsApp.**

### `.tebakastronomi`, `.tebakanatomi`, `.tebakpribahasa` (kuis bank soal)

- **Tiga modul baru + satu mesin:** `modul/tebakastronomi/`, `modul/tebakanatomi/`, `modul/tebakpribahasa/` (masing-masing `index.js` tipis + `soal.js`) memakai mesin generik `_inti/kuisbank.js` (`buatKuisBank`, `bacaBank`, `norm`). Mesin ini helper murni, di-`require` langsung seperti `_inti/kuistebak.js` (bukan pola `(core) =>`). `kuistebak.js` tidak diubah karena terikat ke format kawasan + ibu kota. `menuOrder` 77 / 78 / 79; kategori menu `.menu game` otomatis.
- **Cara main:** sama dengan `.tebakunsur`/`.siapakahaku`: hanya di grup aktif, jawab tanpa perintah, 60 detik, petunjuk tambahan di detik ke-30 (kategori/sistem tubuh atau arti pribahasa, ditambah jumlah huruf dan huruf awal), `<perintah> nyerah` membuka jawaban, jeda 6 detik antarsoal, satu kuis per grup (`api.quiz`), hadiah Rp2.500 + 15 XP maks 20x/jam (perlu `.daftar`; belum daftar tetap boleh menang tanpa hadiah; sudahmati tanpa hadiah). Soal dikocok per grup tanpa ulang sampai habis (tas), soal terakhir tidak sama dengan soal pembuka putaran berikutnya.
- **Jumlah soal:** astronomi **182**, anatomi **171**, pribahasa **101**. Angka tampil di `.menu game` dihitung dari bank soal yang berhasil dibaca (`entries.length`).
- **Format `soal.js`:** satu baris `nama;alias1;alias2|kolom2|kolom3`. Astronomi/anatomi: `kategori|petunjuk`. Pribahasa: `pribahasa dengan ....... (7 titik)|arti`, jawabannya SATU kata yang mengisi titik-titik tepat sekali. `#` dan baris kosong diabaikan; jangan memakai `|` di dalam teks; template literal ditutup dengan backtick. Baris yang kolomnya kurang **dilewati tanpa log** → cek jumlah soal di `.menu game` setelah mengedit.
- **Aturan penulisan soal (dicek skrip di luar repo):** petunjuk/arti tidak boleh memuat nama atau alias jawaban, termasuk sebagai potongan kata lain (mis. `tiba` di `tiba-tiba`, `salah` di `bersalah`); nama + alias harus unik di seluruh satu bank setelah `norm`; jawaban pribahasa tidak boleh muncul di bagian lain pribahasa itu; nama dengan dua entri yang sama-sama masuk akal (mis. `Hubble` untuk astronom vs teleskop) hanya diberikan ke salah satunya.
- **Kenapa titik-titik, bukan garis bawah:** di WhatsApp `_..._` berarti miring, sehingga `______` di dalam teks bisa merusak tampilan. Penanda kosong pribahasa adalah `.......` (konstanta `BLANK` di `tebakpribahasa/index.js`); jangan diganti garis bawah.
- **Alias:** `.tebakastronomi` → `.astronomi` `.antariksa`; `.tebakanatomi` → `.anatomi` `.tubuh`; `.tebakpribahasa` → `.pribahasa` `.peribahasa` (`_inti/alias.js`, §9.16). Total alias 173 → **179**.
- **Alasan pilihan ketiga (pribahasa):** belum ada kuis budaya Indonesia di bot, jawabannya cukup satu kata sehingga pencocokan aman, dan isian berupa bagian pribahasa bukan nama sehingga cocok dengan alur `onText` yang sama.
- **Verifikasi (di luar repo, modul asli + `api` tiruan):** `node --check` semua berkas; bot dijalankan sampai tahap muat: **46 baris `🧩 Modul dimuat`**, `🔀 Alias perintah aktif: 179`, tanpa `❌`/`⚠️ Modul`; setiap nama dan alias dari ketiga bank (454 soal) diterima, jawaban salah/chat pribadi diabaikan, pemenang pertama saja yang dapat hadiah, tak terdaftar menang tanpa hadiah, `nyerah`, kunci `api.quiz`, jeda antarsoal, `flush` melepas kunci, petunjuk detik ke-30 dan `⌛ WAKTU HABIS` tampil, tas soal tidak mengulang sebelum habis.

### `.daily`: streak harian dan XP (`modul/wallet/index.js`)

- **Aturan:** cooldown tetap 24 jam bergulir (bukan reset jam 00.00). Streak lanjut bila klaim berikutnya `< 48 jam` sejak klaim terakhir (`DAILY_STREAK_WINDOW_MS`), selain itu kembali ke 1. Jendela 48 jam diperlukan karena jam klaim bergulir makin mundur.
- **XP (`dailyXp`):** 50 + 10 per hari streak, mentok di hari ke-7 (110). Uang tetap `DAILY_AMOUNT`; hadiah level-up dari XP itu ikut masuk wallet. Konstanta di kode seperti hadiah game lain, tidak di `pengaturan.ini`.
- **Nama field:** `dailyStreak` di `dataplayerjudol.json`. **Jangan** memakai `streak`: itu combo menang slot (`_inti/slot.js`).
- **Jebakan:** `judolLoad` (`_inti/pemain.js`) membuang field yang tidak terdaftar. Field baru harus ditambahkan di sana dan di `judolEnsure`, kalau tidak hilang setelah restart.
- **Urutan simpan (`dailyClaim`):** wallet + `daily` + `dailyStreak` → `api.level.addXp` → `userSave()` + `judolSave()`, semuanya sinkron (tanpa `await`) supaya dua `.daily` beruntun tidak dobel.
- **Data lama:** pemain yang klaim sebelum fitur ini tidak punya `dailyStreak` (= 0); streak dimulai dari 1 pada klaim pertama setelah update. `.deluser` menghapus streak bersama data judol.
- **Tampil di `.profile`:** `akun` memanggil `api.wallet.profileLine(key)` (pola `gacha`). Fungsi itu hanya membaca (`judolGet`, bukan `judolEnsure`) dan menampilkan 0 bila klaim terakhir sudah >= 48 jam, karena `dailyStreak` di file baru di-reset pada klaim berikutnya. Jangan menampilkan `j.dailyStreak` mentah. Baris disembunyikan untuk pemain sudahmati; profil orang lain (`.profile @tag`) juga menampilkannya.
- **XP chat terpisah:** perintah `.daily` tetap bisa memberi XP chat 5-15 lewat `onAny` (jeda 1 menit).
- **Verifikasi (di luar repo, modul asli `pemain`/`level`/`wallet`, jam tiruan):** streak 1→10 dan XP sesuai tabel, klaim saat cooldown tidak mengubah apa pun, tersimpan setelah dimuat ulang, batas 48 jam, pesan streak terputus, data lama, sudahmati tanpa XP, tanpa modul level tetap bisa klaim. **Belum diuji langsung di WhatsApp.**

### Easter egg `limaribu` (`.transferwallet`, `modul/wallet/index.js`)

- **Rahasia:** jangan disebut di menu, balasan bot, `.info`, atau `README.md`. Cukup komentar kode, `pengaturan.contoh.ini`, `AGENTS.md`, dan file ini.
- **Pemicu:** jumlah yang dikirim tepat Rp5.000 (`LIMARIBU_AMOUNT`; termasuk `all` bila saldonya pas 5.000) **dan** transfer berhasil. Yang dilihat jumlah kirim, bukan jumlah diterima (pajak arwah tidak berpengaruh).
- **Peluang:** `transfer_limaribu_persen` (persen, 0-100, desimal boleh, bawaan 1). Kunci ini masuk `SENYAP` di `baca-pengaturan.js` supaya perubahannya tidak muncul di daftar "diubah dari bawaan" (log start & `.info`), tetapi tetap dihitung dalam jumlah nilai.
- **Kirim:** satu pesan video `limaribu.mp4` (folder utama bot) dengan info transfer sebagai caption, mention tetap. Saldo dipindah dan disimpan **sebelum** kirim. File tidak ada / gagal kirim → info transfer dikirim sebagai teks + log `⚠️ limaribu.mp4 tidak terkirim`.
- **File video** tidak ikut repo ini (sengaja diabaikan `.gitignore`). Pemasang bot yang ingin memakai easter egg ini menambahkan sendiri `limaribu.mp4` di folder utama; pakai MP4 H.264 + AAC supaya bisa diputar WhatsApp (tidak dikonversi otomatis). Tanpa file itu, info transfer tetap terkirim sebagai teks.
- **Tes:** set `transfer_limaribu_persen = 100`, restart, `.transferwallet @user 5000`; lalu `0` = selalu teks. Kembalikan ke 1.

### `.fc` lawan pemain (`modul/hiburan/taruhanfc.js`)

- **Tiga mode dan syarat `.daftar`:**

  | Ketik | Mode | `.daftar`? | Persetujuan lawan? |
  |---|---|---|---|
  | `.fc` (juga `.fc <teks bebas>`, reply tanpa nominal, chat pribadi) | lempar koin biasa; bukan urusan `taruhanfc.js` (`handle()` mengembalikan `false`, koinnya dilempar `cmd_fc` di `index.js`) | **tidak perlu** | tidak ada lawan |
  | `.fc @user` | tantangan **gratis** (tag tanpa nominal) | **tidak perlu**, untuk penantang maupun lawan (tidak ada wallet yang disentuh) | **wajib** `.fc terima` / `.fc tolak` |
  | `.fc @user <nominal>` | **bertaruh** | **kedua pemain wajib** (`NEED_DAFTAR` / `❌ Lawan belum terdaftar`) | **wajib** `.fc terima` / `.fc tolak` |

  Lawan bertaruh lewat tag (urutan nominal bebas), reply (`.fc <taruhan>`), atau nomor (`.fc <nomor> <taruhan>`). Mode gratis hanya lewat tag.
- **Nominal tidak sah:** tag + angka yang tidak terbaca, dua angka, atau `all` = petunjuk pakai, **bukan** main gratis (niatnya bertaruh). Teks tanpa angka di samping tag (mis. `.fc @user ayo`) = gratis.
- **Wajib persetujuan di kedua mode:** `.fc terima` / `.fc tolak` / `.fc batal` (60 dtk). Jangan diubah jadi langsung potong: orang lain bisa dikuras saldonya hanya dengan di-tag. Ketiga kata itu hanya dianggap perintah bila berdiri sendiri.
- **Aturan:** tantangan hanya di grup; penantang Kepala, lawan Ekor, 50:50. Gratis: tanpa `.daftar`, tanpa hadiah, tidak memakai `api.wager` (boleh sambil punya taruhan game lain), pemain sudahmati boleh. Bertaruh: kedua pemain `.daftar`, hidup, tanpa utang pinjol aktif, min Rp1.000 (`MIN_BET`), tanpa potongan rumah, pemenang menerima 2× taruhan (dipotong di `WALLET_MAX`).
- **Satu tantangan per orang** (gratis dan bertaruh berbagi daftar `byUser`). Sesi dicocokkan lewat semua ID (kunci, nomor, LID; `idsOf`) karena pemain gratis bisa belum terdaftar; jangan kembali mencocokkan lewat `me.key` saja.
- **Uang (bertaruh):** saldo penantang dikunci saat menantang, saldo lawan saat `terima`; hasil ditentukan dan dibayar sebelum diumumkan. Belum diterima = selalu refund (tolak, timeout, `.privatebot on`, `.nonaktif`, `flush`); crash dipulihkan `wager.recover()`.
- **Jebakan:** setelah `await api.warnJudi` keadaan bisa sudah berubah, jadi `challenge` mengecek ulang `sedangMain()` dan `accept` mengecek `sessions.has(s)`. Jangan menambah `await` di antara cek itu dan penyimpanan sesi / `wager.pay`.
- **Letak:** state dan logika di `taruhanfc.js` (bukan perintah; loader hanya memuat `index.js`); `hiburan/index.js` meneruskan `abortPrivate`, `abortGroup`, `flush`.
- **Cek tantangan ganda setelah jeda (sudah diverifikasi, jangan dilonggarkan):** "jeda" = peringatan bansos `api.warnJudi` (pemain yang belum pernah disetujui diminta membalas angka, sampai 1 menit). Selama jeda, pemain lain (atau pemain yang sama) bebas mengetik `.fc`, jadi keadaan bisa berubah. Pengaman di `challenge`: (1) setelah `1 — Lanjut`, `onResult` memanggil **`challenge(c, req)` dari awal**, bukan melanjutkan dari tengah, sehingga semua cek diulang (`sedangMain()`, saldo, pinjol, sudahmati, `wager.enter` untuk game taruhan lain); (2) `sedangMain()` dicek lagi **setelah** `await api.warnJudi` dan sebelum `wager.enter`/`lock`/`store`, tanpa `await` di antaranya. Kasus yang dijaga: penantang membuat tantangan lain (gratis) selama jeda → tantangan bertaruh ditolak `masih punya tantangan`; lawan ditantang orang lain selama jeda → ditolak `Lawanmu masih punya tantangan`; perintah bertaruh yang sama diketik dua kali → `gameAsk` menolak yang kedua; saldo menyusut / masuk game taruhan lain selama jeda → ditolak dan tidak ada saldo terkunci. Di sisi lawan (`accept`), `sessions.has(s)` dicek lagi setelah jeda: penantang yang `.fc batal` selama jeda → `sudah berakhir`, taruhan sudah dikembalikan.
- **Perpanjangan waktu peringatan hanya SEKALI (bug diperbaiki):** gejala: lawan yang belum pernah disetujui bansos mengetik `.fc terima` berulang → taruhan penantang terkunci tanpa batas (timer sesi diperpanjang +5 dtk tiap ketikan, penantang hanya bisa keluar lewat `.fc batal`). Penyebab: `accept` memanggil `arm(s, WAIT_MS + 5000)` setiap kali `warnJudi` mengembalikan `false`, termasuk saat `gameAsk` hanya menolak karena pilihan sebelumnya belum dijawab. Perbaikan: flag `s.diperpanjang`; perpanjangan hanya pada ketikan pertama (total ±65 dtk sejak itu). Verifikasi: 20× `.fc terima` beruntun, sesi tetap hangus dan saldo penantang kembali penuh.
- **Verifikasi (di luar repo; repo memang tanpa tes, lihat `AGENTS.md` §0):** modul asli `hiburan/index.js` + `taruhanfc.js` + mesin `wager`/`warnJudi` asli (`_inti/taruhan.js`) + `api` tiruan, `setTimeout` dipercepat untuk uji hangus. 74 pengecekan lulus: (1) `.fc` pemain belum daftar = hanya Kepala/Ekor, acak, juga di chat pribadi; (2) `.fc @user <nominal>` ditolak bila penantang/lawan belum daftar, pot 2× dan total saldo tetap, `tolak`/`batal`/hangus/`abortGroup`/`abortPrivate`/`flush` mengembalikan penuh; (3) `.fc @user` dua-duanya belum daftar: koin baru dilempar setelah `terima`, orang lain dan penantang tidak bisa menerima, `terima` ganda bersamaan hanya satu hasil, tidak ada user/hold terbentuk; (4) semua kasus tantangan ganda setelah jeda di atas; (5) setelah hangus bisa menantang lagi; (6) peringatan bansos lawan dijawab setelah sesi hangus → tidak ada hold. Pengujian yang sama terhadap kode sebelum perbaikan hanya menggagalkan kasus perpanjangan timer (ditambah satu pencocokan teks petunjuk yang memang diubah kata-katanya); semua kasus tantangan ganda setelah jeda sudah lolos sejak awal, jadi pengamannya tidak diubah. **Belum diuji langsung di WhatsApp.**

## 9.14 Whitelist chat pribadi (`.whitelist`)

- **Tujuan:** saat aktif, chat pribadi hanya diproses untuk owner dan nomor terdaftar. Nomor lain **didiamkan** (tanpa balasan) dan hanya dicatat `🔐 Whitelist: chat pribadi dari … diabaikan`, paling banyak 1×/60 dtk per pengirim (`canNotify`). **Grup tidak terpengaruh**: akses grup tetap diatur `.aktif`/`.nonaktif`.
- **Perintah (owner):** `.whitelist on/off` (salah ketik `of` juga diterima), `.whitelist <nomor>`, `.unwhitelist <nomor>`, `.listwhitelist`. Target boleh beberapa nomor dipisah koma, tag orangnya, atau balas pesannya; `+62 812-…` hasil salin kontak dibaca sebagai satu nomor. Tanpa argumen, `.whitelist` menampilkan status + cara pakai, `.unwhitelist` hanya cara pakai.
- **Urutan gerbang:** `privateBot` dicek paling awal di `handle()` (langkah 1, sebelum `ctx` dibangun), jadi saat `.privatebot` aktif whitelist **tidak berpengaruh** — semua non-owner sudah dihentikan di situ, termasuk di grup. Whitelist baru dicek setelah `ctx` siap dan sebelum AFK, hook game, balasan pilihan, dan semua perintah. Blacklist dicek lebih dulu lagi di `start()` (`isBlacklisted`), jadi blacklist selalu menang.
- **Saling mengunci dengan blacklist:** `.blacklist` melewati nomor yang ada di whitelist (`… ada di whitelist, hapus dulu dengan .unwhitelist`) dan `.whitelist` melewati nomor yang di-blacklist (`… masih di-blacklist, buka dulu dengan .unblacklist`). Satu nomor tidak bisa ada di dua daftar sekaligus; hapus dari satu daftar dulu.
- **Owner otomatis lolos:** `wlIsOwner` memeriksa `OWNER_IDS`, `ownerAliasSet`, dan `testAliasSet`. Owner asli/bot sendiri ditolak saat didaftarkan (`protectedReason`), tetapi owner sementara **boleh** didaftarkan karena haknya hilang saat bot mati.
- **Pengecualian `.suit`:** suit grup meminta pemain memilih lewat chat pribadi. Saat whitelist menolak, `handle()` masih mencoba `modApi.suit.dmPick(ctx)` (`expose` di `suit/index.js`), yang hanya menerima pilihan `batu/gunting/kertas` (angka 1/2/3, nama pilihan, atau `.suit <pilihan>`) dan `.suit nyerah` untuk sesi grup yang masih fase `pick`. Selain itu `false` → tetap diam. **Fitur grup baru yang meminta balasan lewat chat pribadi wajib menambah pengecualian di titik ini**, kalau tidak balasannya ikut terblokir.
- **Data & ID:** `config.json` menyimpan `whitelistOn` (boolean, bawaan `false`) dan `whitelist` = `[{ nomor, ids }]`; `ids` berisi nomor telepon **dan** LID orang itu, karena WhatsApp bisa mengirim salah satunya saja. Pasangan nomor↔LID dicari lewat `sock.signalRepository.lidMapping` (`getPNForLID`/`getLIDForPN`, batas 5 dtk, gagal = kosong) di `wlResolve`/`wlAllowed`. ID baru yang ketemu saat mencocokkan pesan ditambahkan ke entri lalu disimpan (`wlSave`).
- **Cache & kegagalan:** daftar di-cache di memori seperti blacklist, jadi `config.json` yang rusak di tengah jalan tidak membuka kunci. Galat tak terduga di `wlAllowed` dianggap **tidak boleh** (fail-closed) dan dicatat `⚠️ .whitelist: …`. `wlFind` memakai parameter bawaan `[]`, jadi `whitelist.has(undefined)` mengembalikan `false` (bukan `TypeError`) — pemanggil `.blacklist` memang selalu mengirim array, ini hanya jaring pengaman. Karena lookup LID, chat pribadi pertama dari nomor tak dikenal bisa tertahan sampai **±10 dtk** (dua lookup berurutan × batas 5 dtk) sebelum didiamkan; pesan lain tidak ikut tertahan karena `handle()` tidak di-`await` di `messages.upsert`.
- **`loadConf()` tidak mengisi kunci ini** (sama seperti `smixMode`): `whitelistOn`/`whitelist` baru muncul di `config.json` setelah perintah pertama dijalankan. Keduanya dibaca sekali saat `_inti/keamanan.js` dimuat.

**Tes lapangan (WhatsApp):** (1) `.whitelist on`, lalu chat pribadi dari nomor lain → diam, log muncul sekali. (2) `.whitelist <nomor>` → nomor itu dibalas; restart bot, tetap terdaftar. (3) Grup yang sudah `.aktif` tetap dibalas walau pengirim tidak di-whitelist. (4) `.blacklist` nomor yang di-whitelist → dilewati; sebaliknya juga. (5) `.privatebot on` → whitelist tidak berpengaruh. (6) Tantang `.suit` di grup, lalu pilih dari chat pribadi sebagai non-terdaftar → pilihan diterima; kirim teks lain → diam. (7) `.listwhitelist` dan `.whitelist` tanpa argumen menampilkan status.

## 9.15 Mode privat vs permainan berjalan

- **Gejala:** `.privatebot on` dinyalakan saat permainan bertaruhan sedang berjalan → pemain yang belum mengirim pilihan/giliran tidak bisa melakukannya lagi (langkah 1 `handle()` membuang **semua** pesan non-owner, grup maupun pribadi), lalu timer habis dan dia dihukum **kalah**; taruhannya hilang tanpa pernah main. Ini efek samping `.privatebot`, bukan `.whitelist` (whitelist hanya menyentuh chat pribadi dan dicek setelah `privateBot`).
- **Perbaikan (dua lapis):**
  1. **Saat dinyalakan:** `cmd_privatebot` (`modul/keamanan/index.js`) memanggil `api.abortPrivateGames('mode privat diaktifkan')` (`virgobot.js`) setelah menyimpan config. Fungsi itu memanggil `abortPrivate()` di setiap modul yang menyediakannya, menjumlahkan yang dibatalkan, dan mencatat `🔒 N permainan dibatalkan karena …`. `.privatebot off` tidak memanggilnya.
  2. **Saat timeout:** timeout tiap game memeriksa `api.privateMode?.()`. Bila mode privat menyala (termasuk lewat edit `config.json` langsung, tanpa perintah), sesi **dibatalkan + taruhan dikembalikan**, bukan dihitung kalah. Ini jaring pengaman kalau pembatalan saat `on` terlewat.
- **Yang punya `abortPrivate`:** `suit` (`cancel` + `refundAll` untuk semua sesi), `tictactoe` (idem), `blackjack` (`clearHand(h, true)` = refund penuh, bukan setengah seperti `.bj batal`). Semuanya mengumumkan pembatalan ke chat asal (`❎ Mode privat diaktifkan…`) dan mengembalikan jumlah sesi yang dibatalkan. `hiburan/taruhanfc.js` (`.fc` lawan pemain) juga punya `abortPrivate` (batalkan tantangan yang belum diterima; refund bila bertaruh).
- **`blackjack` sengaja beda dari perilaku normal:** tanpa mode privat, timeout tetap menghanguskan taruhan (`api.wager.pay(hold, 0)`) karena itu aturan permainannya. Refund hanya terjadi karena mode privat atau shutdown (`flush`).
- **Game tanpa timer / tidak terdampak:** `.balap` (taruhan hanya di jendela 60 dtk, hasil ditentukan `closeRace`, bukan dari pesan pemain), `.slot`, `.gacha` (tanpa giliran), kuis `tebak*`/`math`/`family100`/`deretangka`/`.tebakangka` (hadiah kuis, bukan taruhan terkunci). Kalau nanti ada game baru yang menunggu pesan pemain **dan** mengunci taruhan, wajib menambah `abortPrivate` + cek `api.privateMode?.()` di timeout-nya.
- **Celah yang tersisa (diketahui):** peringatan judi (`warnJudi`/`gameAsk`) yang sedang menunggu jawaban **angka** tidak ikut dibatalkan — pemain tidak bisa menjawab selama mode privat, tetapi `armWarnTimeout` hanya berjalan untuk sesi `suit`/`tictactoe` (dan di sana sudah ikut dibatalkan), sedangkan `.slot`/`.gacha`/`.pinjol` memakai `gamePending` yang hangus sendiri tanpa memotong saldo. Tidak ada taruhan yang hilang di jalur ini.
- **Verifikasi:** uji otomatis (di luar repo) memuat modul asli dengan `api` tiruan dan `setTimeout` yang bisa dipicu manual: `.suit` fase `pick` dengan satu pemain sudah memilih → `abortPrivate()` mengembalikan saldo kedua pemain utuh dan `holds` kosong; `.ttt` fase `play` idem; `.bj` idem; timeout saat `privateMode()` true = batal/refund; tanpa mode privat timeout tetap dihitung kalah (regresi). Di WhatsApp: nyalakan `.privatebot on` saat suit bertaruhan menunggu pilihan → grup menerima `❎ Mode privat diaktifkan. Suit dibatalkan dan taruhan dikembalikan.` dan `.wallet` kedua pemain tidak berubah.

### `.nonaktif` grup vs permainan berjalan (`abortGroup`)

- **Gejala sama, sebab lain:** grup yang di-`.nonaktif` tidak dibaca lagi, jadi pemain yang masih menunggu giliran tidak bisa membalas dan taruhannya hangus saat timeout. `.nonaktif` dalam grup dan `.nonaktif <nomor>` dari chat pribadi sama-sama memanggil `abortGroupGames(jid)` (`virgobot.js`) → `abortGroup(jid)` tiap modul, lalu log `🛑 N permainan dibatalkan karena grup dinonaktifkan`.
- **Yang punya `abortGroup`:** `suit`, `tictactoe`, `blackjack` (batalkan + refund penuh), `.fc` di `hiburan/` (tantangan yang belum diterima), `balap` (hanya fase `open`; fase `run` dibiarkan karena hasil dan saldo sudah diputuskan sebelum animasi, §1 butir 12). Timeout `suit`/`ttt`/`bj` juga mengecek `api.groupOff?.(jid)` sebagai jaring pengaman.
- **Beda dari `abortPrivate`:** `groupOff` melihat `conf.groups`, bukan `privateBot`, dan hanya berlaku untuk JID berakhiran `@g.us`. Game bertaruhan baru wajib menyediakan keduanya (`abortPrivate` + `abortGroup`) bila menunggu pesan pemain dan mengunci taruhan.

## 9.16 Alias perintah dan kategori menu

- **Satu tempat:** `modul/_inti/alias.js`. Sebelumnya alias tersebar di tiga tempat: `CMD_ALIASES` dan `MENU_ALIASES` di `virgobot.js`, serta `cmds`/`HANDLERS` di tiap modul (mis. `.remini`, `.profil`, `.balapkuda`); `.twitter` ada di `PLATFORMS` (`_inti/unduh.js`).
- **Menambah alias perintah:** tambahkan di `PERINTAH`, contoh `'.hd': ['.remini', '.perbesar']`, restart. **Alias kategori `.menu`:** tambahkan di `KATEGORI` (huruf/angka saja, karena argumen `.menu` dibersihkan dari tanda baca).
- **Aturan modul:** `cmds` hanya berisi perintah asli, dan `c.cmd` di modul selalu perintah asli (jangan cek nama alias). Alias yang didaftarkan lagi di `cmds` akan memunculkan `⚠️ Alias ... bentrok` dan alias di tabel dilewati.
- **Teks menu:** pakai `aliasTeks()` supaya daftar alias ikut tabel. Urutan tampil = urutan di tabel. Kalau semua alias sebuah perintah dihapus, hapus juga kalimat "Alias ..." di menunya.
- **Masih ditulis manual** (cek saat mengganti alias): petunjuk `.bj` (`blackjack/index.js`), petunjuk dan menu `.bc` (`announcement/index.js`), daftar "Per platform" (`unduh/index.js`), dan tips `.jualginjal` (`_inti/slot.js`). Saat paket alias umum ditambahkan, ketiganya ikut disesuaikan (`.pengumuman`, `.instagram`/`.tiktok`/…, dan `.jualginjal` tetap dipertahankan sebagai alias).
- **Sengaja di luar file ini:** alias *argumen* milik fitur (pair `.fx` di `ALIAS`, jawaban `.family100` di `ALIASES`, jawaban kuis `tebak*`, preset `.settingslot`) karena bagian dari logika fitur, bukan nama perintah. Alias **perintah inti** (`.on` → `.aktif`, `.off` → `.nonaktif`) justru boleh ada di `PERINTAH`: `handle()` menerjemahkannya sebelum routing, jadi blok `.aktif`/`.nonaktif` di `virgobot.js` tidak perlu diubah (AGENTS.md §1 butir 1 tetap dipatuhi). `.menu`/`.help` tetap tanpa alias tambahan.
- **Paket alias umum (2026-12):** tabel `PERINTAH` diperluas dari 26 → **173 alias** (lalu **179** setelah alias tiga kuis `tebak*` baru, lihat §9.13, lalu **180** setelah `.flip` untuk `.fc`, dan **186** setelah `.bansos` dilepas dari alias `.kirimbansos`, `.addwallet` untuk `.tambahwallet`, `.removewallet`/`.delwallet` untuk `.kurangiwallet`, serta empat alias iseng (`.cium` untuk `.kiss`, `.elus`/`.tousle` untuk `.pat`, `.poke` untuk `.colek`)). Isinya: nama Inggris perintah (`.sticker`, `.download`, `.instagram`, `.youtube`, `.tiktok`, `.facebook`, `.niconico`, `.qrcode`, `.welcome`, `.owner`, `.register`, `.me`, `.saldo`, `.transfer`, `.rank`), sinonim Indonesia (`.lagu`, `.potong`, `.tendang`, `.infogrup`, `.saldo`, `.dompet`, `.harian`, `.terkaya`, `.termiskin`, `.pinjam`, `.bayarutang`, `.hapusakun`, `.tebakno`, `.hitung`, `.deret`, `.pengumuman`, `.donate`), serta singkatan pendek (`.p`, `.ht`, `.pp`, `.ppgc`, `.bl`, `.wl`, `.to`, `.px`, `.mix`, `.gams`, `.rps`). Semuanya sudah dicek tidak bentrok dengan perintah asli yang terdaftar (150 dari modul + 4 perintah inti `.menu .help .aktif .nonaktif` = 154) maupun 26 alias lama; yang lolos tetap dilewati `virgobot.js` dengan log `⚠️ Alias ... bentrok`. Angka terkini selalu sama dengan `AGENTS.md` §8.3 dan baris log `🔀 Alias perintah aktif: N`.
- **Sengaja TIDAK diberi alias:** `.ragnamok` (AGENTS.md §1 butir 2), `.rawr`, `.apelbusuk`, `.dlplatformcepat`, seluruh `.status*` (fitur tersembunyi, §9.8), dan `.menu`/`.help`.
- **Perubahan yang terlihat:** log `📩` kini selalu menampilkan perintah asli; `.twitter` tanpa link membalas petunjuk dengan nama `.x`. Baris `🧩 Modul dimuat` tidak lagi memuat alias, dan `🔀 Alias perintah aktif` menjadi 173 (dulu 8 + alias di modul, lalu 26, lalu 173 setelah paket alias umum).
- **Verifikasi:** routing semua nama perintah/alias, pemetaan kategori `.menu`, serta teks `.menu semua`/`rahasia`/`status` dibandingkan sebelum dan sesudah (modul asli, pustaka luar ditiru): sama persis. Belum diuji langsung di WhatsApp.
