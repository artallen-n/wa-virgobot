# AGENTS.md — Peta VirgoBot untuk AI

Dokumen ini untuk AI/agen pengembang (Claude Code, Codex, Cursor, dst.) yang membaca atau mengubah kode bot ini. Isinya peta supaya tidak perlu membaca ulang semua file. Info untuk pengguna dan pengunjung GitHub ada di [`README.md`](README.md).

- Nomor baris sengaja tidak dicatat (cepat basi). Cari lewat **nama fungsi**.
- Keadaan saat dokumen ini diselaraskan dengan kode: **63 modul fitur**, **130 kunci `pengaturan.ini`** (110 angka + 20 teks) + **27 kunci API dari env** (`DEFS_ENV` di `baca-pengaturan.js`, diisi lewat `start.bat`/`start.sh`), `virgobot.js` ±1.655 baris, versi menu `1.5.91 alpha`.
- Kalau kode dan dokumen ini berbeda, **kode yang benar**. Perbaiki dokumennya (lihat §12).

---

## 0. Mulai di sini

**Satu kalimat:** `virgobot.js` mengurus koneksi + routing pesan + loader modul; semua fitur ada di `modul/<fitur>/`; mesin bersama yang dipakai banyak fitur ada di `modul/_inti/`.

**Tumpukan teknologi**

| Hal | Isi |
|---|---|
| Runtime | Node.js **20+** (disarankan 22/24), CommonJS (`"type": "commonjs"`) |
| Pustaka WhatsApp | `@whiskeysockets/baileys` **7.2.4** (versi dikunci; 7.0.2 tidak punya kode `stickerPack`) |
| Pustaka lain | `sharp` (cover & pratinjau sticker pack Baileys; versi dikunci), `jimp`, `opentype.js` (teks kartu gambar `.ping` & `.profile`), `jsqr`, `qrcode`, `qrcode-terminal`, `node-webpmux`, `pino`, `ytmusic-api` |
| Program luar (PATH) | `ffmpeg`, `yt-dlp`, `gallery-dl` (wajib untuk media/unduhan) |
| Program luar opsional | waifu2x-ncnn-vulkan / realcugan-ncnn-vulkan (`.hd`), `rembg` (`.rembg`), Ollama (`.ai`) |
| Platform | **Bot ini dibuat untuk Windows**: `start.bat` → `batas-ram.ps1` → `node virgobot.js`. `start.example.sh` **sengaja disediakan** sebagai opsi bila bot dipasang di Linux/Mac (tanpa batas RAM/CPU karena `batas-ram.ps1` khusus Windows). Jaga kedua jalur peluncur tetap berfungsi; fitur baru diutamakan benar di Windows |
| Penyimpanan | File JSON di folder utama. **Tidak ada database.** |
| Tes otomatis | **Tidak ada.** Verifikasi = `node --check` + jalankan bot + coba di WhatsApp (§10) |

**Gaya kode (ikuti yang sudah ada)**

- Tanpa titik koma, kutip tunggal, indentasi 2 spasi, `const` + arrow function.
- Komentar, log, dan balasan bot ditulis **bahasa Indonesia**. Log memakai `log(...)` dengan emoji awalan (`⚠️`, `❌`, `📩`, dst.).
- Teks menu memakai `▸ *.perintah* — keterangan` (format WhatsApp: `*tebal*`, `_miring_`).
- Galat ke pengguna: satu baris ramah (`❌ ...`); detail teknis hanya ke log. **Jangan pernah** mencetak rahasia (cookie, API key, nomor bot/owner) ke log atau balasan.

**Mau ubah apa → baca bagian mana**

| Tujuan | Baca |
|---|---|
| Tambah perintah/fitur baru | §4, §10 |
| Tambah batas yang bisa disetel | §7.1 |
| Perbaiki bug fitur tertentu | §8 (fitur → file), lalu §9 (catatan fitur itu, isinya di [`CATATAN-FITUR.md`](CATATAN-FITUR.md)) |
| Ubah mesin bersama (`_inti`) | §1, §6 |
| Paham urutan pemrosesan pesan | §3 |
| Ubah koneksi/login/backup auth | §8, bagian "Auth" dan "Koneksi" di `virgobot.js` |

---

## 1. Aturan yang tidak boleh dilanggar

1. **Jangan hapus atau pindahkan** `.menu`/`.help`, `.aktif`/`.nonaktif` (dieksekusi **sebelum** cek grup aktif), dan manajemen koneksi dari `virgobot.js`.
2. **`.ragnamok` dan menunya dibiarkan apa adanya.** Perintah itu sengaja hanya membalas penolakan bercanda, bukan spam. Jangan diberi fungsi spam.
3. **`modul/_inti/` jangan dihapus.** Berawalan `_` hanya supaya loader perintah melewatinya. Jaga **urutan `require`** dan pola `core.*` (§6).
4. **Modul tidak boleh `require` file utama** (`../../virgobot`). Akses inti lewat `api` / `api.core`.
5. **Setiap perubahan harus lolos `node --check`** untuk `virgobot.js`, `baca-pengaturan.js`, dan semua `modul/**/*.js`.
6. **Batas baru (angka/opsi yang bisa disetel) jangan ditulis langsung di kode.** Tambahkan ke `pengaturan.contoh.ini` **dan** `DEFS`/`DEFS_TEKS` di `baca-pengaturan.js` (§7.1). **Kunci API/rahasia baru** tidak masuk `pengaturan.ini`: tambahkan ke `DEFS_ENV` (`baca-pengaturan.js`), `start.example.bat`, dan `start.example.sh`.
7. **`pengaturan.ini` milik pengguna**: tidak ikut repo dan tidak boleh ditimpa otomatis.
8. **`.ping` / `.info` boleh dipakai semua orang.** Jangan tampilkan isi rahasia di sana; cukup `terisi` / `kosong`.
9. **Fitur tersembunyi tetap tersembunyi:** `.menu rahasia` dan `.menu status` hanya terbuka untuk owner; untuk non-owner pesan jatuh ke "kategori tidak dikenal" supaya keberadaannya tidak terbongkar. Perintah rahasia dari non-owner **tidak dibalas**.
10. **Mode slot `adaptif` jangan diubah** (fitur satir owner). Teks hasil `slotText` harus sama di semua mode supaya pemain tidak bisa menebak setelan.
11. **Data pengguna dan rahasia jangan masuk git** (`auth/`, `auth_rusak-*`, `*.json` data, `start.bat`, `cookies.txt`, `pengaturan.ini`; lihat `.gitignore`). Kalau membuat file data baru, tambahkan ke `.gitignore`.
12. **Hasil taruhan/animasi:** hasil ditentukan dan saldo diubah **lebih dulu**, animasi hanya menampilkan hasil final. Jangan membalik urutan ini.
13. **Lisensi:** repo ini **MIT** (open source). Orang boleh memakai, mengubah, dan **menjual/menguangkan**, asalkan notice hak cipta + izin ikut disertakan. Jangan mengganti `LICENSE`, menghapus notice hak cipta, atau mengubah jenis lisensi tanpa keputusan tegas pemilik repo; bagian pihak ketiga tetap lisensinya sendiri (`THIRD_PARTY_NOTICES.md`).
14. **Setiap update naikkan versi** di tiga tempat sekaligus: `BOT_VERSION` di `virgobot.js` (dipakai menu & `.info`), `version` di `package.json`, dan badge versi di `README.md`. Jangan menulis angka versi langsung di teks menu.

---

## 2. Peta folder & file

```
wa-virgobot/
├─ virgobot.js            INTI (~1.580 baris): pengaturan, menu, .menu, .aktif/.nonaktif, loader modul,
│                         handle() (routing pesan), auth/backup, koneksi, shutdown.
├─ baca-pengaturan.js     pembaca + validasi pengaturan.ini (dimuat PALING AWAL; DEFS angka + DEFS_TEKS + DEFS_ENV API)
├─ pengaturan.contoh.ini  contoh batas yang ikut repo; disalin otomatis jadi pengaturan.ini
├─ pengaturan.ini         file yang benar-benar dibaca bot (TIDAK ikut repo)
├─ batas-ram.ps1          peluncur Windows: pasang batas RAM/CPU (job object) lalu jalankan virgobot.js
├─ start.example.bat      contoh start.bat (isi BOT_NUMBER, OWNER, dst.); start.bat TIDAK ikut repo
├─ start.example.sh       contoh peluncur Linux/Mac (opsi yang disengaja); start.sh TIDAK ikut repo
├─ restore-auth.js        pulihkan auth/ dari auth_backup/ (bot harus mati): node restore-auth.js [list|2]
├─ cek-cookies.js         diagnosa cookies.txt + env/API (.ai, .fx, booru, nhentai): node cek-cookies.js [file] [--fix] [--live]
├─ package.json           metadata npm: main = virgobot.js, script start = node virgobot.js, engines Node 20+
├─ package-lock.json      kunci versi dependensi
├─ LICENSE                MIT License (open source; §1 butir 13)
├─ THIRD_PARTY_NOTICES.md notice MIT untuk kode yang diadaptasi (WAudioSticker, whatsapp-figurinhas-com-som)
├─ CATATAN-FITUR.md       catatan keputusan/jebakan per fitur (isi §9; tulis catatan baru di sini)
├─ modul/
│  ├─ _inti/              MESIN BERSAMA (bukan perintah). Lihat §6.
│  │  ├─ alias.js         SEMUA alias perintah + kategori .menu (§9.16)
│  │  ├─ datafumo.js      SATU sumber data fumo (nama, tier, stat awal, serangan); dipakai gacha & rpg (§6.3, §9.17)
│  │  ├─ kartuteks.js     teks → path vektor untuk kartu gambar .ping & .profile (helper murni)
│  │  ├─ limitharian.js   jatah harian .ai/.hd/.rembg/.translate/.perbaiki (helper murni, §6.3, §9.13)
│  ├─ <fitur>/index.js    63 modul fitur, dimuat otomatis (unduh/ juga punya kit.js; tg/ punya args.js + telegram.js + zip.js; cpns/ punya soal-*.js; siapakahaku/, tebakastronomi/, tebakanatomi/, tebakpribahasa/, tebakhewan/, tebaktouhou/ punya soal.js; hiburan/ punya taruhanfc.js + koinanim.js; rpg/ punya data-fumo.js, data-item.js, data-map.js, data-yokai.js)
│  ├─ _contoh/            template fitur baru (tidak dimuat)
│  └─ README.md           ringkasan singkat folder modul
├─ menu.png  sambutmember.png  qris.png  meme.ttf   aset opsional (versi .jpg/.jpeg pribadi diabaikan git)
├─ limaribu.mp4           aset opsional easter egg .transferwallet (dipasang owner sendiri; diabaikan git; §9.13)
├─ aset/gif/              GIF lokal opsional .kiss/.pat/.colek: aset/gif/{kiss,pat,colek}/*.gif|mp4 (diabaikan git; §9.13)
│
│  — dibuat otomatis saat pertama dibutuhkan/diubah, bukan semuanya saat start (semuanya di .gitignore) —
├─ config.json            runtime: grup aktif, blacklist, whitelist chat pribadi (whitelistOn), antiLink, antiTelepon, privateBot, pack/author, mode slot, dst.
├─ user.json              akun pemain (nama, wallet, xp, level, bio, ...)
├─ dataplayerjudol.json   data judol/takdir/pinjol/bank per pemain (kunci sama dengan user.json)
├─ taruhan.json           taruhan yang sedang berjalan (pemulihan setelah crash)
├─ afk.json  inves.json  fx.json  fumo.json  rpg.json  medali.json  data_redeem.json  status.json  ai_config.json  limit_harian.json  aset.json  kebutuhan.json  kerja.json   data modul masing-masing
├─ auth/  auth_backup/    sesi WhatsApp + cadangan (JANGAN dihapus/di-commit)
├─ auth_rusak-*/          sesi lama disimpan saat restore-auth.js (JANGAN di-commit)
├─ tmp/                   file sementara + tmp/cache (unduhan/stiker) + tmp/testowners (owner uji). Aman dihapus
├─ tools/                 program lokal (waifu2x, realcugan) dipasang manual, tidak ikut repo
├─ cookies.txt            cookie gallery-dl (opsional, jalurnya lewat env GDL_COOKIES)
└─ bot.lock               kunci satu-instance (hapus manual bila bot mati paksa)
```

Semua file data ada di **folder utama**, bukan di `modul/`. Mengganti isi `modul/` tidak menghapus data.

---

## 3. Alur pesan masuk (urutan ini penting)

Hulu: `sock.ev 'messages.upsert'` di `start()` → `handle(sock, msg, isOwner)`.

**3.1 Penyaringan awal di `start()`**

- Pesan `status@broadcast` **tidak** masuk `handle()`: diserahkan ke `modApi.status.onStatus` lalu `continue`.
- Abaikan duplikat (`seen`), tentukan owner (`OWNER_IDS`, test-owner), cek **blacklist** (`isBlacklisted`, owner kebal), simpan stiker masuk (`rememberIncomingSticker`).

**3.2 `handle()` — urutan langkah**

Di awal, kata pertama pesan diubah lewat **`CMD_ALIASES`** (tabel di `_inti/alias.js`; mis. `.ytmp4` → `.yt`), jadi semua langkah di bawah melihat nama perintah asli.

1. Mode privat (`conf.privateBot`): non-owner diabaikan — **grup maupun chat pribadi**. Karena permainan yang menunggu pilihan/giliran pemain tidak bisa dilanjutkan, `.privatebot on` membatalkan permainan bertaruhan yang sedang berjalan (`abortPrivateGames()` → `abortPrivate()` tiap game) dan timeout tiap game juga membatalkan alih-alih menghukum kalah bila `privateMode()` true (§9.15).
2. Bangun konteks `ctx`: `sock, msg, m, jid, isGroup, isOwner, realOwner, from, text, first, arg, cmd, send, reply, react, submit (antrean), cutNotice`. Sesudahnya **`.whitelist`** (`whitelist.allowed`, hanya chat pribadi non-owner): saat aktif, nomor yang tidak terdaftar **didiamkan** (tanpa balasan, log 1×/60 dtk) dan grup tidak terpengaruh (grup tetap diatur `.aktif`). Karena langkah 1 sudah memuat `privateBot`, whitelist tidak berpengaruh saat mode privat aktif. Pengecualian: pilihan/nyerah `.suit` grup lewat chat pribadi (`modApi.suit.dmPick`); fitur grup lain yang meminta balasan lewat chat pribadi harus ditambahkan sebagai pengecualian di sini. Rincian di §9.14.
3. **AFK:** `rememberPushName` + `afkOnMessage` (dilewati untuk perintah `.afk`; tidak menghalangi perintah). Balasan "sedang AFK" muncul saat orang AFK ditag atau pesannya di-reply.
4. **Grup:** `.aktif`/`.nonaktif` diproses sebelum cek grup aktif. Grup belum aktif → berhenti. Lalu tiga penjaga grup dari `_inti/keamanan.js`, berurutan, masing-masing **menghentikan pemrosesan** bila bertindak: **`bungkamGuard`** (hapus semua pesan orang yang di-`.bungkam`; perintahnya pun tidak jalan), **`antilinkGuard`** (hapus link dari member biasa; menerima `cmd` yang sudah diterjemahkan alias dan mengecualikan perintah resmi pembawa link lewat `commandWithAllowedLink`/`LINK_CMDS` — mis. `.dl <link>`, `.pixiv <link>`, `.danbooru <link>`, `.gelbooru <link>`, `.tambahkegrup <link undangan>` — tetapi `.situs.com` tetap terdeteksi dan terhapus), **`antispamGuard`** (pesan sama berulang → peringatan → tindakan; grup yang `.antispam on`: pelanggaran ke-`antispam_kick_pesan` = **kick**). Antispam sengaja **setelah** antilink: pesan berisi link sudah dihapus dan tidak ikut dihitung (§9.13 "`.antispam`"). Chat pribadi: `.aktif`/`.nonaktif` dari owner asli diteruskan ke `modApi.daftargrup.ubah` (nomor dari `.listgrup`/`.aktif`); `.keluardarigrup` adalah perintah `direct` modul `daftargrup` (owner asli, chat pribadi owner); selain itu dibalas "hanya di grup". Di chat pribadi, setelah gerbang whitelist dan AFK, **`antispamGuard`** juga dipanggil: aktif hanya bila `config.json: antiSpamPribadi === true` (disetel owner lewat `.antispam on` di chat pribadi; satu sakelar untuk semua chat pribadi), hukumannya **blokir kontak** (`sock.updateBlockStatus`) alih-alih kick.
5. **`modHooks`**: `onAny` semua modul (mis. XP level), lalu `onText` (jawaban game: tebakkata, math, family100, suit, tebakangka, dst.). `onText` **dilewati** bila pesan sedang menunggu balasan pilihan (`gamePending`, `dlPending`, `saucePending`, `playPending`, `nndSearchPending`, `ytSearchPending`) atau bila pesan diawali `.`.
6. **Balasan angka `gamePending`** (gender `.daftar`, bansos `.slot`, pilihan `.gacha`, persetujuan `.pinjol`, verifikasi `.vasektomi`/`.jualorgan`) → `playerReply`. Kunci: `jid|from|stanzaId` (reply ke pesan bot).
7. **`modApi.unduh.pending(ctx)`**: balasan angka untuk `.dl`, `.sauce`, `.nndsearch`, `.ytsearch`/`.yt <kata kunci>`, `.play`. Lalu **`modApi.stiker.pending(ctx)`**: balasan audio `.smix`/`.smixd`.
8. **`DIRECT_CMDS`** → modul `direct` dijalankan dengan konteks lengkap (cek `GROUP_CMDS` bila hanya grup). Galat **naik** ke pemanggil.
9. **`.menu` / `.help`** (di `virgobot.js`).
10. **`PLAYER_CMDS`** → `playerCommand` → `MOD_CMDS` (modul non-direct). Galat ditangkap dan dibalas `❌ Terjadi kesalahan, coba lagi sebentar lagi.`

**3.3 Event lain di `start()`**

- `call` → `antiTeleponOnCall`.
- `group-participants.update` → `welcomeMembers`.
- `sock.sendMessage` dibungkus untuk `refreshSessions` + `cacheSent` (`hasMedia` mencakup `sticker`, `image`, `video`, `audio`, `document`, `stickerPack`).

**Catatan konteks:** modul non-direct (lewat `playerCommand`) menerima konteks **tanpa** `react`, `submit`, `cutNotice`. Hanya modul `direct: true` yang mendapat konteks penuh. `send`/`reply`/`react` dan `ctx.sock` (Proxy `sockLive`) selalu memakai soket aktif terkini (`currentSock || sock`), jadi tugas panjang yang berjalan melewati reconnect tidak lagi memakai soket lama; `api.core.tungguTerhubung(ms)` menunggu koneksi terbuka lagi (dipakai `.tg` sebelum/ketika kirim gagal `Connection Closed`).

---

## 4. Sistem modul (loader di `virgobot.js`)

- **Lokasi dimuat:** `modul/<nama>/index.js` (berkas `.js` langsung di `modul/` juga diterima). Berawalan `_` diabaikan. Urutan muat = urutan nama. Modul rusak hanya dilewati (`❌ Modul X gagal dimuat`), bot tidak crash.
- **Bentuk modul:**

  ```js
  module.exports = (api) => ({
    name, cmds: ['.x'], run(mctx),
    menus: { kategori: string | (cf) => string }, menuOrder, menuGroup?,   // kecil = lebih atas
    direct?, onAny?, onText?, flush?, abortPrivate?, expose?,
  })
  ```

- **`direct: true`** (stiker, unduh, grup, hd, rembg, dst.): dilayani `handle()` langkah 8 dengan konteks lengkap, galat naik. **Non-direct** (judi, wallet, game, ekonomi, `ai`, dst.): lewat `playerCommand`.
- **Bentrok:** perintah yang sudah terdaftar → `⚠️ Modul X: perintah .y bentrok/tidak valid, dilewati`.
- **Dua pintu ke inti:**
  - `api.*` (`modApi`): daftar kecil untuk modul ekonomi/game: `userData/userLoad/userSave/userFind`, `playerSelf`, `judolGet/Ensure`, `rp`, `THIN`, `log/sleep/rand/num`, `wager`, `quiz`, `warnJudi`, `findPlayerTarget`, `parseAmount`, `parseTargetAmount`, `playerMention`, `pinjolSettle/Tail`, `pinjolAktif`, `makeJsonStore`, `loadConf`, `onUserSave/onUserDelete`, `getSock()`, `isShuttingDown()`, `privateMode()`, `abortPrivateGames()`, `DEAD_TEXT`, `NEED_DAFTAR`, `WALLET_MAX`, `OWNER_IDS`, `OWNER_LID`, `fmtAfkDur`, `rawArg`, `senderNums`.
  - `api.core.*` (`modApi.core`): ratusan getter ke mesin inti, dipakai modul folder (stiker, unduh, grup, dst.). Dibaca saat dipakai, jadi selalu terbaru.
  - Modul ekonomi/game murni (`inves`, `fx`, `tebak*`, dst.) hanya memakai `api.*`. Pengecualian yang ada: `ai` membaca `api.core.PENGATURAN` dan `api.core.unwrapDoc`, dan `gacha` memakai `api.core.gameAsk`. `ai` juga memakai helper media `api.core` (`resolveMedia`, `findStickerSource`, `loadSticker`, `webpToPng`, `execFileP`, `uid`, `cleanTmp`).
- **`expose`:** `level` → `api.level.levelUpText`/`addXp`/`levelOf`/`xpFor`/`rewardFor`; `gacha` → `profileLine`/`go`/`koleksi`/`pakaiDupe`; `rpg` → `profileLine`/`go`; `medali` → `profileLine`/`catat`/`sync`; `wallet` → `profileLine` (streak `.daily` di `.profile`); `kebutuhan` → `reset` (dipanggil `_inti/balasan.js` setelah `.revive` berhasil: bar lapar/haus penuh lagi); `kerja` → `sedangKerja`/`pesanUntuk`/`blokirCmd`/`pesanBlokir` (guard `.copet` & perjudian/taruhan selama bekerja; dipakai `virgobot.js` `handle()` dan `hiburan/taruhanfc.js`); `unduh` → `modApi.unduh.pending`; `stiker` → `modApi.stiker.pending`; `status` → `modApi.status.onStatus`. `ai` → `api.ai.teks`/`tersedia` (dipakai `translate` dan `perbaiki`, berbagi kunci satu proses AI); `translate` → `go` (`core.translateGo`).
- **Hook:** `onAny(c)` (semua pesan), `onText(c)` (teks non-perintah; `true` = pesan terpakai, hentikan pemrosesan), `flush()` dipanggil `shutdown()` (game menyimpan/refund state, timer dibersihkan), `abortGroup(jid)` dipanggil `abortGroupGames()` saat `.nonaktif` atau `.keluardarigrup` (batalkan + refund game di grup itu), `abortPrivate()` dipanggil `abortPrivateGames()` saat `.privatebot on` (dan saat timeout tiap game) — membatalkan permainan berjalan + mengembalikan taruhan, jumlah yang dibatalkan dikembalikan sebagai angka (§9.15).
- **Menu:** tiap modul membawa teks menunya. Bagian: `stiker efek audio unduh alatgambar carigambar akun ekonomi game hiburan grup pengaturan lainnya` + tersembunyi `rahasia`, `status`. Kategori kosong disembunyikan. Builder (`buildMenu*`, `MENU_ALIASES`) ada di `virgobot.js`. **`menuGroup`** (teks, atau objek `{ bagian: teks }`) mengelompokkan menu: judul grup dicetak sekali saat grup berganti, baris bagian itu dirapatkan tanpa baris kosong, dan ada satu baris kosong sebagai jeda sebelum judul grup berikutnya (`game` memakainya: ⚔️ Duel & taruhan, 🧸 Gacha & koleksi, ⚔️ Fumo RPG, 🧠 Kuis berhadiah (grup)).
- **Alias (semuanya di `modul/_inti/alias.js`, §9.16):** `PERINTAH` (`'.asli': ['.alias']`) jadi `CMD_ALIASES`; `KATEGORI`/`KATEGORI_GABUNGAN`/`MENU_SEMUA` untuk argumen `.menu`. `handle()` menghitung `cmd = CMD_ALIASES.get(cmd0) || cmd0` sebelum routing, jadi alias berlaku di semua jalur dan modul hanya melihat perintah asli. `text`/`first`/`arg` tidak diubah. Alias bentrok/menunjuk perintah tak ada dilewati dengan `⚠️ Alias ...`. Modul hanya mendaftarkan perintah asli di `cmds`. Pengecualian: `.menu`/`.help`/`.aktif`/`.nonaktif` tetap **ditangani** di `virgobot.js` (§1 butir 1), tetapi aliasnya (mis. `.on` → `.aktif`) boleh ada di tabel `PERINTAH` karena `handle()` menerjemahkannya sebelum routing.
- **Shutdown:** `shutdown()` memanggil `flush()` tiap modul, lalu backup auth.

---

## 5. Daftar modul (63)

`direct` = dilayani `handle()` langkah 8. Selain itu lewat `playerCommand`.

Kolom "Perintah" hanya berisi perintah asli; aliasnya ada di `_inti/alias.js` (§9.16). Kolom "Jenis & catatan" yang berisi `§9.x` menunjuk ke bagian di [`CATATAN-FITUR.md`](CATATAN-FITUR.md).

| Folder | Perintah | Menu | Jenis & catatan |
|---|---|---|---|
| `stiker/` | .s .sd .sa .sad .smix .smixd .sbs* .sc* .smeme .smemed .brat .bratvid .swm .setpack .setauthor .setlimitsa .setfps .setsmix | stiker, pengaturan | direct; mesin `_inti/stiker.js` (+`brat.js` untuk `.brat`/`.bratvid`); §9.1–9.3, §9.33 |
| `konversi/` | .toimg .togif .tovid .tomp3 .pudin .burikin | audio, efek, alatgambar | direct; mesin `_inti/stiker.js`; `.burikin [1-3]` = video makin burik makin besar levelnya (tanpa angka = level 1) + audio earrape bertingkat (volume dinaikkan lalu diturunkan/dipotong); §9.13 |
| `tg/` (+`args.js` `telegram.js` `zip.js`) | .tg .tgzip .tgsetfps | stiker, pengaturan | direct; stiker pack Telegram via Bot API env `TELEGRAM_BOT_TOKEN` (lewat `_inti/jaringan.js` DoH + ulang saat 429/5xx; token tidak pernah dicetak); `.tg <link|nama pack> [batch] [default|<pack>|<author>]` = ubah batch jadi **satu sticker pack WhatsApp** per batch (Baileys 7.2 `sendMessage(jid, { stickerPack: { name, publisher, cover, stickers: [{ data, emojis }] } })`; cover = stiker pertama, gambar kembar dibuang, gagal kirim pack = kembali kirim satu per satu) (batch berukuran 30 mencakup semua stiker pack, nomor bebas mulai 1, bawaan 1; tanpa argumen nama = pack/author global `.setpack`/`.setauthor`, `default` = nama pack dari judul Telegram + author global, atau `<pack>|<author>`); setelah proses selesai selalu ada pesan informasi ringkasan batch (+ petunjuk batch berikutnya; menyebut mode `pack`/`satu per satu` dan jumlah kembar); bila kirim gagal karena koneksi putus, tunggu reconnect lalu coba ulang sekali (pack) atau ulang stiker itu (satuan), dan berhenti dengan balasan koneksi terputus alih-alih mengulang semua stiker di soket mati; durasi log memakai `secs(t0)`; `.tgzip <link|nama pack>` = unduh semua stiker asli `.webp`/`.webm`/`.tgs` jadi ZIP (metode STORE, CRC32); statis via `toStickerImage`; animasi WebM VP9 di-decode `-c:v libvpx-vp9` (alpha), `makeTgWebp` (`_inti/stiker.js`, fps `config.json: tgFps`), lalu `patchNoBlend` menyetel bit `0x02` semua ANMF (tanpa ghosting); ukuran akhir ≤ `FINAL_MAX_BYTES` (990 KB); `.tgs` Lottie dilewati saat konversi tetapi tetap masuk `.tgzip`; `.tgsetfps <1-30>` owner (`config.json: tgFps`, bawaan 20, terpisah `.setfps` 20); link `.tg`/`.tgzip` dikecualikan dari `.antilink` (`LINK_CMDS`); §9.13 |
| `unduh/` (+`kit.js`) | .dl .dla .play .spotify .nndsearch .ytsearch .sauce .del .fb .ig .yt .tt .x .nnd | unduh, audio, carigambar, lainnya | direct; mesin `_inti/unduh.js`; `kit.js` = balasan angka; `.ytsearch <kata kunci>` (dan `.yt <kata kunci>` tanpa link) mencari 10 video YouTube via `searchVideosYt`, pilih nomor (`ytSearchPending`), lalu pilihan 1 video / 2 audio lewat `askDlChoice` (`dlPending`) dan `platformDownload`; §9.4–9.5, §9.20 |
| `gambar/` | .pin .pixiv .nsfw | carigambar, pengaturan | direct; mesin `_inti/gambar.js`; `.nsfw` = sakelar konten dewasa untuk Pixiv, `.sauce`, booru, `.kodenuklir`: di chat pribadi owner mengatur bawaan bot (`config.json: nsfwPixiv`), di grup admin grup/owner mengatur grup itu (`nsfwGroups`), dibaca lewat `core.nsfwAktif(jid)`; `.pixiv` saat NSFW aktif = campuran acak SFW + R-18, hasil AI (`aiType 2`) disembunyikan kecuali `pixiv_tampilkan_ai = ya` (`[gambar]`); ugoira (`illustType 2`) dikenali dari link/pencarian, zip frame diekstrak di memori lalu dirakit `ffmpeg` jadi MP4 H.264 30 fps dan dikirim `video` + `gifPlayback` (batas `video_maks_mb`); §9.13 |
| `booru/` | .danbooru .gelbooru | carigambar | direct; pencarian gambar Danbooru/Gelbooru (tag) atau **unduh media (gambar/video/GIF) dari link post** (`.danbooru <link>`/`.gelbooru <link>`); beberapa tag dipisah spasi/koma + `rating:general/sensitive/questionable/explicit` (singkatan `g/s/q/e`); env `DANBOORU_USERNAME`/`DANBOORU_API_KEY`, `GELBOORU_USER_ID`/`GELBOORU_API_KEY`; hasil dewasa wajib `.nsfw` aktif untuk grup/chat itu (`core.nsfwAktif(jid)`; saat nonaktif rating dewasa ditolak, hanya `general`); tag kecuali `booru_exclude_tag` (`[gambar]`); permintaan API & gambar dicoba ulang dengan `keepAlive` + deteksi koneksi macet (`idleMs`), gambar potong-potong paralel lewat HTTP Range, gambar asli > 2 MB atau gagal/lambat > 18 dtk dialihkan ke versi sampel/preview (`sample_url`/`large_file_url`); link post: gambar pakai fallback sampel, video/GIF pakai file asli (video `ensureWhatsAppVideo`, GIF `gifPlayback`, batas `video_maks_mb`/`unduh_timeout_menit`); batas `booru_timeout_detik`; §9.13 |
| `nhentai/` | .kodenuklir (alias `.nhentai`) | carigambar | direct; kirim gallery nhentai sebagai PDF (API v2 + `/api/v2/cdn`, halaman diunduh paralel `nhentai_paralel` dengan rotasi server CDN + retry, diubah JPEG lewat ffmpeg hanya bila perlu lalu dirangkai PDF; PDF disimpan di cache lewat `cachedProduce` kunci kode+ukuran+daftar halaman); wajib `.nsfw` aktif (`core.nsfwAktif(jid)`) + env `NHENTAI_API_KEY`; tag kecuali `booru_exclude_tag`; §9.13 |
| `hd/` | .hd | alatgambar | direct; waifu2x/realcugan lokal → API cadangan; wajib `.daftar`; limit `limit_hd_harian`; §9.9 |
| `rembg/` | .rembg | alatgambar | direct; rembg lokal → API cadangan; wajib `.daftar`; limit `limit_rembg_harian`; §9.9 |
| `crop/` | .crop | alatgambar | direct; potong tengah via ffmpeg; §9.6 |
| `alat/` | .qr .qrscan | alatgambar | direct; pustaka `_inti/qr.js` |
| `grup/` | .listadmin .infogc .getppgc .getpp .hidetag .kick .setppgc .setnamagc .setdeskripsigc .sambutmember .setgambarsm .tambahkegrup | grup, pengaturan | direct; helper `_inti/grup.js`; `.sambutmember` menerima `on/off` selain `aktif/nonaktif` (§9.13) |
| `daftargrup/` | .listgrup .keluardarigrup | pengaturan | direct; daftar semua grup bot + `.aktif`/`.nonaktif <nomor>` dari chat pribadi (owner asli); `.keluardarigrup <nomor>` = bot keluar dari grup di daftar terakhir (`sock.groupLeave`), status aktif tetap tercatat sampai `.nonaktif` (grup aktif yang sudah ditinggalkan tetap tampil di daftar); `expose.ubah`; §9.13 |
| `keamanan/` | .antitlp .antilink .antispam .bungkam .unbungkam .listbungkam .privatebot .testowner .blacklist .unblacklist .listblacklist .whitelist .unwhitelist .listwhitelist | grup, pengaturan | direct; penjaga `_inti/keamanan.js`; `.antilink` lewat `antilinkGuard` mengecualikan perintah resmi ber-link (`commandWithAllowedLink`/`LINK_CMDS`), sedangkan `.situs.com` tetap dihapus; `.whitelist` = batasi chat pribadi (owner, §9.14); `.antispam`/`.bungkam`/`.unbungkam`/`.listbungkam` = admin grup atau owner, hanya grup (gerbang `gerbangAdminGrup`), data di `config.json` (`antiSpam`, `bungkam`), batas antispam di `pengaturan.ini` `[antispam]`; **kecuali `.antispam`**: di chat pribadi khusus owner dan menyalakan `config.json: antiSpamPribadi` (global untuk semua chat pribadi; hukuman blokir kontak, bukan kick); §9.13 |
| `afk/` | .afk | grup | direct; pengecekan pesan masuk di `_inti/afk.js` (balasan saat ditag atau pesan di-reply) |
| `sistem/` | .ping .info .dlplatformcepat .setppbot | lainnya, pengaturan | direct; angka dari `_inti/sistem.js`. `.ping` membalas **kartu gambar** (`sistem/kartu.js`, font di `aset/font/`; gagal = teks), `.ping` (1×/10 dtk per pengguna) & `.info` untuk semua orang; `.dlplatformcepat` dan `.setppbot` owner. `.setppbot` (alias `.setbotpp`) = ganti foto profil bot dari gambar kirim/reply, dipotong persegi dari tengah (jimp) lalu `sock.updateProfilePicture`; §9.13 |
| `hiburan/` | .fc .rawr .kontakowner .donasi .sourcecode .apelbusuk .kerangajaib .omkegams .omkegamstl .ragnamok | hiburan, lainnya, rahasia | direct; `.ragnamok` jangan diubah (§1); `.donasi` gambar `qris.jpg`/`qris.png`; `.sourcecode` tautan repo; `.fc` = lempar koin biasa (tanpa `.daftar`); `.fc @user` = tantangan gratis (tanpa `.daftar`); `.fc @user <taruhan>` = bertaruh (kedua pemain `.daftar`); `.fc @user all` / `.fc all` (reply) / `.fc <nomor> all` = all-in taruhan seluruh wallet penantang (lawan wajib punya saldo ≥ itu, dicek ulang setelah peringatan bansos); dua mode tantangan sama-sama perlu `.fc terima/tolak` (`taruhanfc.js`, `api.wager`, `abortPrivate` + `abortGroup` + `abortUser` + `abortAll`); animasi koin `.fc` lewat `koinanim.js` (§9.13); §9.7, §9.13, §9.15 |
| `iseng/` | .kiss .pat .colek .iseng | hiburan, grup | direct; hanya grup; `.iseng on/off` = admin grup/owner, disimpan di `config.json: isengGroups` (bawaan nonaktif per grup); GIF dari pihak ketiga (nekos.best → waifu.pics) atau lokal `aset/gif/<aksi>/` sesuai `iseng_gif_sumber`, sumber lain jadi cadangan; target bisa reply pesan bot dengan `.<aksi> back` (memori, `iseng_back_menit`); tanpa `.daftar`; §9.13 |
| `status/` | .statusview .statusreact .statusemoji .statusdl .statusaman | tersembunyi (`.menu status`, owner) | direct; `status.json`; lihat, **reaksi emoji** (Baileys 7.2.4, `bereaksi()`), dan unduh status kontak; §9.8, §9.13 |
| `ai/` | .ai .aimodel .aiprompt .aitemp | hiburan, pengaturan | non-direct; Ollama → API; wajib `.daftar` (pemain sudahmati tetap boleh); limit `limit_ai_harian`, panjang pertanyaan `ai_maks_karakter` (bawaan 600), **tanpa wallet**; `ai_config.json`; bisa lihat foto/stiker/video (satu frame); §9.9 |
| `translate/` (+`bahasa.js`) | .translate | lainnya | non-direct; pilihan AI/biasa lewat `gameAsk` (`translate` di `balasan.js`); AI lewat `api.ai.teks` (expose modul `ai`); jatah `limit_translate_ai_harian`; biasa = Google → MyMemory; §9.13 |
| `perbaiki/` | .perbaiki | lainnya | non-direct; perbaiki tata bahasa, ejaan, dan tanda baca dengan AI (`api.ai.teks`; bahasa dideteksi otomatis, tidak diterjemahkan); wajib `.daftar`; jatah `limit_perbaiki_harian`; panjang teks `perbaiki_maks_karakter`; tanpa `.daftar` ditolak `NEED_DAFTAR`; jatah dikembalikan bila AI gagal/sibuk; §9.13 |
| `akun/` | .daftar .profile .setbio .setnama .setgender .resetakun .deluser .resetall | akun, rahasia | non-direct; `.profile` membalas **kartu gambar** 1600×900 (`akun/kartu.js`, ikon `aset/ikon/`; gagal = teks `profileText`), baris info baru wajib ditambahkan di `profileText` **dan** `profileCardData`; memakai `api.level.xpFor`, `api.gacha.profileLine`, `api.rpg.profileLine`, `api.medali.profileLine`, dan `api.wallet.profileLine`; `.setnama <nama>` mengganti nama sendiri (maks 40 karakter, `namaCustom = true` supaya tidak ditimpa nama WhatsApp); `.resetakun` (7 hari sekali, `rec.resetAkun`) menanyakan nama lalu gender lewat `gameAsk` tipe `resetakun` (callback `data.balas`), lalu menjalankan `userDeleteHooks` dan menghapus entri judol (termasuk jeda `.daily`/`.bansos`); `limit_harian.json` & AFK tidak disentuh; ditolak selama `wager.status` sibuk; `.setgender` meminta pilihan angka lewat `gameAsk` tipe `gender` (`{ ubah: true, key }`, teks `GENDER_UBAH_TEXT`/`GENDER_UBAH_CUSTOM_TEXT`) lalu `balasan.js` `finishGenderChange` mengganti `rec.gender`; `.profile` juga menampilkan `💳 Utang: Rp...` (gabungan tagihan pinjol + pinjaman bank, hanya bila ada utang; rincian bank/pinjol bila keduanya ada), `🎰 Main slot: N kali` hanya bila `judol.totalSpin > 0` (tetap ada setelah `.tobat`) dan `🩺 Vasektomi: Sudah` hanya bila sudah vasektomi; `.deluser`/`.resetall` ikut menghapus entri judol & data `medali.json`; `.deluser` menghapus semua data satu pemain (termasuk hook & game aktif); `.resetall` (owner asli) menghapus semua data pemain; §9.10, §9.13, §9.18, §9.19 |
| `medali/` | .medali | akun | non-direct; `medali.json`; 22 keluarga medali (23 entri, 9 di antaranya bertingkat I–V: Pure Jabar Bloodline, The Lucky Fate Gambler, Old Money, Streak Warrior, Pendaki Level, Tukang Tobat, Sultan, Necromancer, Bos Daget (total uang daget dibuat, `hitung.daget`)); `.medali [on/off]` mengatur tampil di profil; medali dinamis dicek `sync(key)` dari data pemain (`totalSpin`, `pinjol.blacklist`, `organSelamat`, `revive`, `bansos`, `sudahvasektomi`, bank, streak, level, wallet, owner, admin grup, grup aktif) dan dihitung ulang persis dengan `pasangPersis` (bisa naik, turun, atau hilang; tier 0 tidak dipasang), medali event dicatat `api.medali.catat` dari wallet (`redeem`, `transfer`), judi (`tobat`), `_inti/balasan.js` (`revive`), fx, inves, gacha, balap (Luck Catcher → Saksi Keajaiban); daftar belum didapat hanya terlihat oleh owner; `onAny` mencatat grup & admin; hook `onUserDelete`/`onUserReset`; §9.18 |
| `wallet/` | .wallet .daily .bansos .transferwallet .redeem .daget .buatdaget .batalkandaget .batalkanredeem .copet .topsultan .topbottom .tambahwallet .kurangiwallet .setredeem | ekonomi, pengaturan | non-direct; `.wallet [nomor/@tag]` atau reply pesan = lihat wallet orang lain (hanya baca, tanpa auto-debet); `.daily` = streak + XP lewat `api.level.addXp` (§9.13); `.bansos` = klaim mingguan, nominal masuk vs diumumkan (`[bansos]`) (§9.13); `.redeem`/`.daget <kode>` menukar kode redeem (sekali per pemain; kode, kuota, dan daftar pengklaim disimpan di `data_redeem.json`); `.setredeem` (owner) dan `.buatdaget` (alias `.setdaget`; juga `.daget` yang argumennya berisi `|`; mencatat medali Bos Daget; pemain terdaftar, konfirmasi angka lewat `gameAsk` tipe `daget` → `wallet.dagetGo`, total `jumlah × kuota` dipotong dari wallet pembuat) membuat kode di `data_redeem.json` yang sama (`jenis`: `redeem`/`daget`); `.batalkandaget <kode|semua>` membatalkan daget milik pembuat sendiri dan mengembalikan `jumlah × sisa kuota` (klaim yang sudah diambil tidak ditarik; kode yang sudah habis klaim sudah terhapus sehingga dibalas pesan tidak valid/sudah diklaim semua); `.batalkanredeem <kode|semua>` (owner) menghapus kode `.setredeem` tanpa mengubah wallet pemain yang sudah klaim; `.copet @user/reply/nomor` = curi `copet_persen`% **wallet** korban (tabungan & deposito `.bank` aman) dengan peluang `copet_peluang`%, jeda `copet_cooldown_jam` jam setelah setiap aksi (berhasil/gagal; disimpan `dataplayerjudol.json: copetTerakhir`), penantang & korban harus terdaftar dan hidup, jumlah dibatasi ruang wallet pencopet; `.topsultan`/`.topbottom` mengurutkan **total uang = wallet + tabungan + deposito** (`totalUang`); §9.13, §9.29, §9.31; alias `.addwallet` / `.removewallet` / `.delwallet` di §9.16 |
| `judi/` | .slot .slotstat .topslot .tobat .settingslot .kirimbansos | ekonomi, rahasia | non-direct; mesin `_inti/slot.js`, `taruhan.js`; `dataplayerjudol.json` menyimpan `totalSpin` (semua `.slot` semua mode, untuk `.profile`, tidak dihapus `.tobat`) terpisah dari `spin` (khusus mode adaptif) dan `slotStat` (`menang/seri/kalah/jackpot/besar/untungMaks/comboMaks/taruhanMaks`, semua mode, dicatat di `slotExecute`, tidak dihapus `.tobat`; dipakai `.slotstat`/`.topslot` dan baris rekor di `slotText`); animasi `slotPlay` = 7 keadaan pesan (`SLOT_PLAN`), satu baris gulungan `▸ A ┃ B ┃ C ◂` yang berhenti satu per satu, kepala pesan identik dengan `slotText`, suspense hanya dari simbol yang sudah terlihat; §9.10, §9.24, §9.26 |
| `pinjol/` | .pinjol .bayarpinjol | ekonomi | non-direct; mesin `_inti/pinjol.js`; limit berjenjang 11 tingkat dari Rp50.000 sampai Rp100.000.000 (`PINJOL_LIMITS`, total maks `PINJOL_TOTAL_MAX = 100000000`); menu menyebut limit tertinggi; §9.13 |
| `bank/` | .bank | ekonomi | non-direct; mesin `_inti/bank.js`; satu perintah `.bank` dengan subperintah `info|cek|status` (bawaan), `simpan|setor|nabung <jumlah|all>` (tabungan min Rp10.000, batas `bank_tabungan_maks` bawaan Rp2.000.000.000, bunga 0,05%/hari), `tarik|withdraw <jumlah|all>`, `deposito|depo <jumlah> [7|30]` (min Rp50.000, maks `bank_deposito_maks` bawaan Rp1.000.000.000, terkunci, bunga total 1% / 5%, hanya satu deposito aktif), `cair|tarikdeposito` (jatuh tempo normal; `.bank cair paksa` = cair lebih awal: bunga hangus, denda 5% pokok, deposito diblokir 7 hari), `pinjam|kredit <jumlah|all>` (limit per level Rp100.000–Rp2.000.000, admin 2% di muka, bunga 0,5%/hari maks 30 hari, tempo 7 hari), `bayar|angsur <jumlah|all>`; data di `dataplayerjudol.json: bank`; `menuOrder: 3`; `§9.13` |
| `takdir/` | .vasektomi .jualorgan .revive | rahasia | non-direct; mesin `_inti/takdir.js`; `.revive <nomor/@tag> [dana]` = ritual berbayar oleh ORANG LAIN ke pemain `sudahmati` (konfirmasi `gameAsk` tipe `revive`, §9.21); `.jualorgan` bisa ditutup lewat `pengaturan.ini` `[takdir] jualorgan_aktif = tidak` (dibalas pesan barikade polisi); peluang bertahan hidup (`jualorgan_peluang`, bawaan 5%) dan hadiah (`jualorgan_hadiah`, bawaan Rp50.000.000) bisa disetel di `[takdir]`; §9.13 |
| `level/` | .level .toplevel | akun | non-direct; `onAny` (XP); `expose` level |
| `inves/` | .inves .cekinves .cekkoin .tarikinves | ekonomi | non-direct; `inves.json`; §9.12 |
| `fx/` | .fx .cekfx .tarikfx | ekonomi | non-direct; `fx.json`; harga asli opsional di `fx/harga.js`; `.cekfx` membalas gambar candlestick (`fx/kartu.js`; gagal = teks); §9.12, §9.39 |
| `balap/` | .balap | game | non-direct; hanya grup; `api.wager`; `abortGroup` (hanya fase `open`); §9.11, §9.15 |
| `gacha/` | .gacha .koleksi .pajang .copot (alias `.gachafumo`) | game | non-direct; `fumo.json`; daftar & tier fumo dari `_inti/datafumo.js`; peluang Biasa 90% / Rare 9% / Legendaris 1%, pity 150; gacha pertama mencatat medali Touhou Fans (`api.medali.catat`); §9.11, §9.17, §9.18 |
| `aset/` | .aset | ekonomi | non-direct; `aset.json` (`market` harga tiap aset + `players` kepemilikan); `.aset` (pasar), `.aset beli <nama> [jumlah]`, `.aset jual <nama|semua> [jumlah|semua]`, `.aset milik` (portofolio, modal, nilai, untung/rugi); harga awal realistis (tanah 100 m² Rp1,5 miliar, rumah Rp2,5 miliar, emas 1 kg Rp1,8 miliar, mobil Rp250 juta, motor Rp25 juta, laptop Rp15 juta, perabot Rp3 juta, sepeda Rp2 juta), bergerak sendiri secara lazy tiap `aset_langkah_menit` dengan tren & volatilitas per jenis (tanah/rumah/emas cenderung naik, mobil/motor/laptop cenderung turun, perabot/sepeda naik-turun kecil) + lonjakan berita sesekali, dibatasi 20%–600% harga awal; banyak unit per jenis, pajak jual-beli per jenis (tanah/rumah 5% beli & 2,5% jual, emas 1%/1%, aset lain 2%/1%; pajak dibulatkan ke atas, pajak beli masuk modal rata-rata, pajak jual mengurangi hasil bersih, batas `WALLET_MAX` tetap berlaku); wajib `.daftar` untuk **semua** penggunaan termasuk melihat pasar `.aset` (belum terdaftar langsung dibalas `NEED_DAFTAR`, gerbang di awal `cmdAset` sebelum pasar diperbarui), arwah hanya boleh lihat dan jual; nilai aset tidak dihitung di `.topsultan`/`.topbottom`; hook `onUserDelete`/`onUserReset`; §9.34, §9.36 |
| `kebutuhan/` | .toko .beli .makan .minum .kondisi | ekonomi | non-direct; `kebutuhan.json` (`lapar`, `haus`, `ts`, `peringatan`, `inventori` per pemain); bar tampil 6 blok `▰▰▱▱▱▱`; lapar turun linear 100%→0% dalam `lapar_durasi_jam` (bawaan 168 jam) dan haus dalam `haus_durasi_jam` (bawaan 72 jam); salah satu bar 0% → `sudahmati` (lewat `judolEnsure`); toko `.toko`, beli ke inventori `.beli <item> [jumlah]` (wajib `.daftar`, hidup, auto-debet pinjol), konsumsi `.makan`/`.minum <item>` dari inventori; `.kondisi` menampilkan bar & inventori; **kelima perintah wajib `.daftar`**: gerbang `playerSelf` ada di baris pertama tiap handler, sebelum argumen diperiksa, jadi pemain belum terdaftar selalu dibalas `NEED_DAFTAR` (tidak pernah teks bantuan/daftar toko); **tukang parkir** di `.toko` (`tukangParkir`): tiap `.toko` peluang `toko_parkir_peluang`% (bawaan 10) tukang parkir memotong `toko_parkir_biaya` (bawaan Rp2.000) dari wallet (`pinjolSettle` dulu, lalu `userSave`); wallet < biaya = hanya info "dibiarkan karena bokek" tanpa potongan; wallet tepat sama dengan biaya tetap dipotong; arwah tidak dikenai; peluang 0 atau biaya 0 = mati; teks event tampil di atas daftar toko (§9.37); hook `onAny` memperbarui bar dan hanya di grup (dipicu pesan pengguna, bukan timer) mengirim peringatan bila bar ≤ `kondisi_peringatan_persen` (bawaan 40%) dengan jeda `kondisi_peringatan_jeda_menit` (bawaan 30) per pemain; `.revive` berhasil mengisi bar penuh lewat `expose.reset`; hook `onUserDelete`/`onUserReset`; §9.34 |
| `kerja/` | .kerja | ekonomi | non-direct; wajib `.daftar` (gerbang di baris pertama `cmdKerja`); `kerja.json` (`id`, `nama`, `tarif`, `jam`, `upah`, `mulai`, `selesai`, `jid` per pemain); 8 pekerjaan serabutan (`PEKERJAAN`: cuci Rp25rb slot 10, parkir Rp30rb slot 8, warung Rp40rb slot 6, kuli/Tukang Bangunan Rp50rb slot 5, kurir Rp60rb slot 4, ojek Rp75rb slot 3, montir Rp90rb slot 2, teknisi AC Rp120rb slot 2 per jam) dengan slot terbatas per chat/grup (job aktif `id` + `jid` sama); `.kerja` = daftar + status + slot terisi, `.kerja <nomor|nama> <jam 1-maks>*` = mulai (ditolak bila slot penuh) (hanya pukul `kerja_jam_mulai`–`kerja_jam_selesai` jam lokal bot, bawaan 04.00–07.59; maks `kerja_maks_jam` bawaan 12), menampilkan total jam & gaji; upah = jam × tarif masuk otomatis saat waktu selesai (timer + pemulihan saat restart; job yang sudah lewat waktunya digaji saat modul dimuat, kabar dikirim lewat antrean saat soket siap); selama bekerja `.copet`, `.slot`, `.bj`, `.suit`, `.ttt`, `.balap` diblokir guard `handle()` dan `.fc` bertaruh diblokir di `taruhanfc.js`; expose `sedangKerja`/`pesanUntuk`/`blokirCmd`/`pesanBlokir`; hook `onUserDelete`/`onUserReset`/`flush`; §9.34 |
| `rpg/` (+`data-fumo.js`, `data-item.js`, `data-map.js`, `data-yokai.js`) | .rpg .toprpg | game | non-direct; `rpg.json`; `.toprpg` = 10 power tim fumo tertinggi, `.toprpg wallet` = 10 RPG Coin terbanyak (keduanya menampilkan posisi sendiri); adu PvP menampilkan kedua tim sebagai fumo (`🧸`) termasuk ikon log pertarungan (`ikonMusuh` di `mesinTempur`, default `👹` untuk PvE); semua subperintah di bawah `.rpg` (`.rpg stat/fumo <nama>` = detail stat satu fumo; `.rpg tim/petualangan/adu/terima/tolak/tukar/jual/store/beli/item/pakai/pasang/lepas/upgradeitem/upgrade/bintang/bantuan`; tim tambah/keluar/kosong/auto/pasang/lepas item tim, item auto, toko bernomor `.rpg store` + `.rpg beli <nomor|nama> [jumlah]` (alias subperintah `.rpg store buy` = `.rpg store beli`)); teks RPG ramah HP (tiap fumo blok 2 baris, log battle 2–3 baris pendek, frame battle maks `BATTLE_LOG_MAKS` aksi); health & stamina fumo tersimpan setelah battle; item alat (tiap salinan punya level sendiri di `levels[]`, fumo mencatat `pakaiSalinan`; upgrade 1 salinan lewat `.rpg upgradeitem <item> [salinan]`; konsumsi stok alat hanya memakai salinan tak terpakai, level terendah dulu, lalu menggeser `pakaiSalinan` fumo), item pakai (non battle: memulihkan HP dan/atau stamina; `.rpg pakai <item> <fumo...>` bisa banyak fumo atau `all` = fumo di tim, satu item per fumo yang perlu dipulihkan, stok dicek dulu sebelum memotong; item stamina `nazrin_energi`), item tim (battle tim sekali pakai, maks 2 beda jenis), material `Serpihan Yokai` (drop petualangan, untuk upgrade level & bintang fumo) dan `Kristal Youkai` (drop langka petualangan, peluang per map di `data-map.js: dropKristal`, untuk upgrade satu salinan item alat) + RPG Coin mahal; level fumo butuh material + RPG Coin, bintang fumo (maks ⭐5, tiap bintang +10% stat dasar) butuh dupe fumo + material + RPG Coin; biaya & XP beda per rarity lewat `TIER_MULT` (Biasa = acuan lama: total ⭐1→5 = 76 dupe + 320 material + 16.000 RPG Coin; Rare & Legendaris lebih mahal & XP naik lebih banyak, Legendaris paling berat); naik level/bintang memulihkan HP & stamina fumo itu (batas stamina naik +2%/level & +5%/bintang lewat `staminaMaksFumo`, HP maks ikut stat dasar; kalah stamina -`rpg_stamina_battle`); material petualangan dibatasi harian `rpg_material_harian` (`rpg.json: materialHarian`); hadiah XP petualangan = XP per musuh map × jumlah musuh dikalahkan × level fumo/RPG pelaku (`xpPetualangan`) dan bonus naik level RPG berskala level (`hadiahLevelRpg`/`totalHadiahLevelRpg`: koin ~level^1,4, XP fumo tim ~level^1,2); `.rpg jual <jumlah>` menjual RPG Coin ke wallet dengan harga `rpg_harga_jual_coin`; `MAX_XP = Number.MAX_SAFE_INTEGER`; stat & data fumo dari `_inti/datafumo.js`; memakai `api.gacha.koleksi`/`pakaiDupe`; kunci `[rpg]`; petualangan PvE & adu PvP (grup) 1 pesan dengan maks 8 edit; hook `abortPrivate`/`abortGroup`/`abortUser`/`abortAll`/`flush` untuk tantangan adu; §9.17 (Batch 3 dari 3) |
| `blackjack/` | .bj | game | non-direct; `api.wager`; `.bj all` = all-in seluruh wallet penantang (dicek ulang setelah peringatan bansos); `abortPrivate` + `abortGroup` (§9.15) |
| `suit/` | .suit | game | non-direct; `api.wager`; `expose.dmPick` = pengecualian whitelist untuk pilihan lewat chat pribadi (§9.14); `abortPrivate` + `abortGroup` (§9.15); `.suit @user all` = all-in seluruh wallet penantang (§9.13) |
| `tictactoe/` | .ttt | game | non-direct; `api.wager`; `abortPrivate` + `abortGroup` (§9.15) |
| `tebakangka/` | .tebakangka | game | non-direct; `api.quiz` + `api.level`; §9.12 |
| `tebakkata/` `tebakbendera/` `tebaktokoh/` `tebakunsur/` | .tebakkata .tebakbendera .tebaktokoh .tebakunsur | game | non-direct; `api.quiz` + `api.level` |
| `tebaknegara/` `tebakprovinsi/` | .tebaknegara .tebakprovinsi | game | non-direct; `api.quiz` + `api.level`; mesin `_inti/kuistebak.js`; §9.13 |
| `siapakahaku/` (+`soal.js`) | .siapakahaku | game | non-direct; `api.quiz` + `api.level`; 300 soal "Siapakah aku?" + alias jawaban di `soal.js`; §9.13 |
| `tebakastronomi/` `tebakanatomi/` `tebakpribahasa/` (+`soal.js` masing-masing) | .tebakastronomi .tebakanatomi .tebakpribahasa | game | non-direct; `api.quiz` + `api.level`; mesin `_inti/kuisbank.js`; bank soal di `soal.js` (182 / 171 / 101); §9.13 |
| `tebakhewan/` (+`soal.js`) | .tebakhewan | game | non-direct; `api.quiz` + `api.level`; mesin `_inti/kuisbank.js`; 300 soal 4 level (Mudah 100 / Jago 100 / Sulit 50 / Ekstrem 50) dicampur, level tampil di soal, kolom ke-3 `soal.js` = keterangan opsional yang tampil setelah jawaban terbuka; §9.13 |
| `tebaktouhou/` (+`soal.js`) | .tebaktouhou (alias `.tebaktohok`) | game | non-direct; `api.quiz` + `api.level`; mesin `_inti/kuisbank.js`; 100 soal Touhou Project 5 level (Dasar 20 / Sejarah game 20 / Menengah 20 / Lanjut 20 / Old fandom & PC-98 20) dicampur, level tampil di soal, petunjuk detik ke-30 = topik level; §9.13 |
| `math/` `family100/` `deretangka/` | .math .family100 .deretangka | game | non-direct; `api.quiz` + `api.level` (`deretangka` = soal TIU CPNS) |
| `cpns/` (+`soal-twk/tiu/tkp.js`) | .cpns | game | non-direct; `api.quiz` + `api.level`; kuis pilihan ganda TWK/TIU/TKP, jawab huruf A–E; bank soal di `soal-*.js`; §9.13 |
| `doa/` | .doa | hiburan | non-direct; placebo, tanpa RNG |
| `alkitab/` | .alkitab | lainnya | direct; Alkitab Terjemahan Baru (TB) via API bolls.life; baca pasal/ayat/rentang, `cari <kata>`, `harian` (tanggal WIB), `acak`, `daftar [kata]`, `bantuan`; tanpa wallet/`.daftar`/data file/kunci pengaturan; permintaan diantrekan + ulang saat 429/5xx, cache kitab & pasal di memori, lewat `_inti/jaringan.js` (DoH); §9.13 |
| `alquran/` | .alquran (alias `.quran`) | lainnya | direct; Al-Qur'an Terjemahan Kemenag RI via API equran.id v2; baca surah/ayat/rentang/daftar ayat, `cari <kata>` (pencarian semantik `POST /api/vector`), `tafsir <surah> <ayat>` (maks 5 ayat), `harian` (tanggal WIB, 66 referensi), `acak`, `daftar [kata]` (114 surah), `info <surah>`, `bantuan`; tanpa wallet/`.daftar`/data file/kunci pengaturan; pesan dipotong per `CHUNK_MAKS` (surah penuh maks 5 pesan, tafsir maks 8 pesan), blok panjang dipecah rapi; permintaan diantrekan + ulang saat 429/5xx, cache daftar/surah/tafsir/cari di memori; lewat `_inti/jaringan.js` (DoH, POST ber-body); §9.13 |
| `announcement/` | .announcement .addbc .delbc .listbc | pengaturan | non-direct; teks polos ke grup aktif yang ada di list bc (owner asli); §9.13 |
| `utilitas/` | .roll .choose .calc .time .hash .base64 | hiburan, lainnya | direct; murni (tanpa data, tanpa kunci `pengaturan.ini`, tanpa `.daftar`/wallet); pakai `api.core`; `.calc` = penghitung rekursif tanpa `eval`; `.base64 decode` menolak hasil berisi link bila `.antilink` aktif; §9.13 |
| `_contoh/` | — | — | template fitur baru (tidak dimuat) |

Pemain/ekonomi: `akun/ wallet/ judi/ pinjol/ bank/ takdir/` hanya berisi perintah. Data pemain, mesin slot/pinjol/bank/takdir, taruhan, dan balasan angka ada di `_inti/`.

---

## 6. Mesin inti `modul/_inti/`

Dimuat `virgobot.js` lewat `require('./modul/_inti/<x>')(intiCore)`. Setiap file berbentuk `module.exports = (core) => { ...; return { ... } }`. **`intiCore`** adalah objek getter (`get X() { return X }`) di `virgobot.js`; file `_inti` memakai `core.X` untuk apa pun milik file lain.

File berikut **bukan** pola `(core) =>`. Semuanya helper murni (`module.exports = ...`) yang di-`require` langsung oleh pemakainya:

- `alias.js` — data murni semua alias; dipakai `virgobot.js` dan modul yang menulis alias di menu. Di luar urutan §6.1 karena tidak bergantung pada apa pun.
- `datafumo.js` — SATU sumber data fumo (31 nama, tier/rarity, stat awal unik, nama serangan); dipakai `modul/rpg/data-fumo.js` dan `modul/gacha/index.js` (§9.17).
- `kartusambut.js` — gambar sambutan member baru; dipakai `_inti/grup.js`; memakai `kartuteks.js` dan `ikon` dari `akun/kartu.js`.
- `kartuteks.js` — font + teks jadi path vektor (opentype.js); dipakai `modul/sistem/kartu.js`, `modul/akun/kartu.js`, dan `modul/fx/kartu.js`.
- `apicadangan.js` — klien API cadangan; dipakai modul `hd`, `rembg`, dan `ai`.
- `cariprogram.js` — pencari program lokal; dipakai modul `hd` dan `rembg`.
- `limitharian.js` — jatah harian `.ai`/`.hd`/`.rembg`/`.translate`/`.perbaiki`; dipakai modul `hd`, `rembg`, `ai`, `translate`, dan `perbaiki`.
- `daftargrup.js` — daftar grup terakhir per chat; dipakai modul `daftargrup` dan `announcement`.
- `datanegara.js` — data 197 negara; dipakai modul `tebakbendera` dan `tebaknegara`.
- `kuisbank.js` — mesin kuis tebak dari bank soal teks (tampilan soal/petunjuk disuplai pemanggil); dipakai modul `tebakastronomi`, `tebakanatomi`, `tebakpribahasa`, `tebakhewan`, `tebaktouhou`.
- `kuistebak.js` — mesin kuis tebak nama; dipakai modul `tebaknegara` dan `tebakprovinsi` (`norm`/`samarkan` juga oleh `tebakbendera`).
- `jaringan.js` — pengambilan HTTP via DoH (resolve host ke `dns.google`/`cloudflare-dns.com`, sambung langsung ke IP hasil DoH, cadangan `fetch` biasa); opsi `keepAlive` dan `idleMs` (putus koneksi tanpa kemajuan), serta `method`/`body` untuk POST (Content-Type dari pemanggil, Content-Length dihitung otomatis; redirect 303/POST 301/302 lanjut sebagai GET tanpa body); dipakai modul `booru`, `nhentai`, `alkitab`, dan `alquran` supaya tetap jalan saat DNS domain diblokir ISP (mis. `fetch failed`/`ECONNREFUSED`).

Semuanya tidak membaca pengaturan sendiri; nilainya dikirim pemanggil dari `pengaturan.ini`. `limitharian.js` juga tidak membuka `fs`: penyimpanan `limit_harian.json` lewat `makeJsonStore` yang dikirim pemanggil.

### 6.1 Urutan `require` (WAJIB dijaga)

```
sistem → infra → keamanan → stiker → unduh → gambar → grup → qr → afk      ← mesin umum
dasar → takdir → slot → pinjol → bank → pemain → taruhan → balasan         ← mesin pemain/judol
```

Kenapa penting:

- Semua `require` terjadi **sebelum** `modApi`/`loadModules()` dibuat, karena `modApi` membaca nama-nama ini.
- Kode yang berjalan **saat dimuat** (bukan di dalam fungsi) hanya boleh memakai nama yang sudah ada saat itu: `keamanan` memanggil `loadConf()`; `stiker` mem-patch protobuf `proto`; **`taruhan` menjalankan `wager.recover()` (refund taruhan sisa crash) tepat saat dimuat**, jadi log `♻️ Taruhan crash dipulihkan` muncul saat start, sebelum login.
- Jangan menukar urutan di grup kedua tanpa memeriksa pemakaian nama saat muat.

### 6.2 Aturan menulis di `_inti`

1. Nama dari file lain → `core.nama` (lazy). Menambah nama baru yang dipakai lintas file = tambah getter di `intiCore` (dan di `modApi.core` bila modul folder memakainya).
2. Boleh `const { log, num, loadConf, fs, ... } = core` di baris atas **hanya** untuk const/fungsi milik `virgobot.js` yang sudah ada sebelum blok require (pengaturan, `log`, `loadConf`, modul Node, Baileys).
3. Variabel `let` yang dibaca lintas file (`running` di infra, `qrLib`/`jsQrLib` di qr, `afkData` di afk) **tidak boleh** di-destructure; akses lewat getter: `infraInti.running`, `qrInti.qrLib`, `afkInti.afkData`. Kalau tidak, nilainya jadi salinan basi.
4. Jangan `require('../../virgobot')` dari mana pun.

### 6.3 Isi tiap file dan fungsi penting (`core.X`)

| File | Peran | Fungsi/konstanta penting |
|---|---|---|
| `sistem.js` | pemantauan sumber daya | `cpuUsage`, `botCpuUsage`, `ramLimitInfo`, `cpuLimitInfo`, `fmtUptime`, `fmtGB`, `BAILEYS_VERSION` |
| `infra.js` | cache, tmp, antrean, test-owner | `withTimeout`, `canNotify`, `cleanTmp/clearTmp`, `ensureDiskRoom`, `queue`, `activeUsers`, `runQueue`, `running`*, `cachedProduce`, `cacheLookup/Store/Sweep`, `cacheSent`, `refreshSessions`, `learnAliases`, `isTestOwnerJids`, `protectedReason` |
| `keamanan.js` | blacklist, whitelist chat pribadi, link, penjaga grup | `isBlacklisted`, `setBlacklist`, `whitelist` (`on`/`list`/`has`/`setOn`/`add`/`remove`/`resolve`/`allowed`; §9.14), `normNum`, `collectTargets`, `hasLink`, `LINK_CMDS`/`commandWithAllowedLink`, `antilinkGuard` (menerima `cmd`), `bungkamGuard`, `antispamGuard` (state `spamState` di memori; §9.13), `antiTeleponOnCall`, `incomingStickers`, `rememberIncomingSticker` |
| `stiker.js` | mesin stiker & konversi | `addExif`, `toStickerImage`, `makeVF/VFSbs/VFCrop`, `makeAnimatedWebp`, `makeSbsaWebp`, `makeSadWebp`, `makeTgWebp` (tg: WebM VP9 `libvpx-vp9`, `noAnim`), `patchNoBlendWebp` (set bit `0x02` di ANMF frame penuh; dipanggil `compressSticker` untuk semua hasil encoder), `buildSoundSticker`, `buildExistingSoundSticker` (stiker suara: EXIF `sound-sha256` + `{ sticker, sound }` untuk `sendMessage` Baileys 7.2.4), `probeVideoInfo/Duration/Fps`, `makeOgg`, `webpToPng`, `animatedWebpToGif`, `renderMemeStillWebp`, `burnMemeVideo`, `pudinFilter`, `findStickerSource`, `loadSticker`, `parsePackArg`, `LINE`, `THIN` |
| `unduh.js` | mesin unduhan | `downloadVideo/Audio/Music`, `extractAudio`, `ensureWhatsAppVideo`, `tryGalleryFallback`, `ytdlpWhy`, `isAllowedUrl`, `findUrl`, `PLATFORMS`, `isPlatformUrl`, `dlPending/dlAsking`, `playPending`, `ytSearchPending`/`clearYtSearch`/`searchVideosYt`, `searchSongsYtm`, `searchNiconico`, `nndSearchPending`, `sauceNaoSearch`, `traceMoeSearch`, `saucePending`, `spotifyResolve`, `resolveMedia`, `unwrapDoc`, `delRecords/recordResult` |
| `gambar.js` | gambar & tautan | `fetchImageBuffer`, `downloadPinimg`, `pinterestSearch`, `pixivSearch` (campuran SFW/R-18 saat NSFW aktif; hasil memuat `illustType`), `tryPixivPage` (filter AI `aiType === 2` kecuali `pixiv_tampilkan_ai`, filter `xRestrict` per mode), `fetchPixivLinkMetadata` (mengembalikan `isAi` + `isUgoira`), `fetchPixivImage`, `fetchPixivUgoiraMeta`, `fetchPixivUgoira` (baca zip frame dengan `zlib` lalu rakit MP4 via `ffmpeg`), `fetchPinterestPinPage`, `resolvePinterestShortLink`, `normalizePinterestPinUrl`, `downloadPinterestVideoDirect`, `isPixivHost/isPinterestHost` |
| `grup.js` | helper grup & sambutan | `getMeta`, `findParticipant`, `isAdminP`, `senderIds`, `botIds`, `participantNums`, `rawArg`, `GROUP_CMDS`, `GROUP_ONLY_TEXT`, `getWelcome`, `welcomeMembers` |
| `qr.js` | pustaka QR | `qrLib`*, `jsQrLib`*, `QR_MAX_BYTES`, `QRSCAN_SIZES`, `QRSCAN_MAX_REPLY` |
| `afk.js` | AFK & nama panggilan | `afkOnMessage`, `afkLoad/Save/Find/Reindex`, `afkHapus` (`.deluser`), `afkReset` (`.resetall`), `afkData`*, `fmtAfkDur`, `pushNames`, `rememberPushName`, `senderNums` |
| `dasar.js` | konstanta pemain | `USER_FILE`, `JUDOL_FILE`, `WAGER_FILE`, `START_WALLET`, `WALLET_MAX`, `NEED_DAFTAR`, `GAME_WAIT_MS`, `rp` (format Rp) |
| `takdir.js` | vasektomi/organ/revive/daftar | `vasektomiExecute`, `organResolve`, `organPeluang`, `organHadiah`, `reviveExecute(pembayar, target, dana)`, `reviveCek`, `revivePeluang`, `registerPlayer/Done`, `playerIsOwner` |
| `slot.js` | mesin slot | `slotExecute` (juga mencatat `judol.slotStat`), `slotText`, `slotReplyError`, `slotSecretHint`, `slotRtpTable`, `slotRtpSpin`, `SLOT_MIN_BET`, `SLOT_COOLDOWN_MS` |
| `pinjol.js` | mesin pinjol | `pinjolOf/State/Settle/Quote/Ambil/Bayar`, `pinjolWalletBlock`, `pinjol*Text`, `PINJOL_LIMITS` (11 tingkat s.d. Rp100 juta), `PINJOL_TOTAL_MAX` |
| `bank.js` | mesin bank | `bankClean`, `bankOf`, `bankTabunganAccrue`, `bankLoanState`, `bankLoanLunas`, `bankSettle`, `bankTail`, `bankLoanStatusText`, `bankLevelText`, `bankSimpan/Tarik`, `bankDepositoBuka/Cair` (cair paksa: denda + `depoBlokir`), `bankLoanQuote/Ambil/Bayar`, `bankWalletBlock`, `bankInfoText`, `bankDur`, `bankPersen`, `BANK_DAY_MS`, `BANK_TABUNGAN_*` (maks `bank_tabungan_maks`), `BANK_DEPOSITO_*` (maks `bank_deposito_maks`, `BANK_DEPOSITO_DENDA` 5%, `BANK_DEPOSITO_BLOKIR_HARI` 7), `BANK_PINJAMAN_*`; §9.13 |
| `pemain.js` | data pemain & judol | `userLoad/Save/Find`, `judolLoad/Save/Get/Ensure` (memuat `pinjol` dan `bank` lewat `core.pinjolClean`/`core.bankClean`), `makeJsonStore`, `playerSelf/Who`, `findPlayerTarget`, `parseAmount`, `parseTargetAmount`, `playerMention`, `gamePending/gameAsk/gameEdit`, `userSaveHooks/userDeleteHooks/userResetHooks`, teks (`DEAD_TEXT`, `GENDER_TEXT`, `GENDER_UBAH_TEXT`, dst.) |
| `taruhan.js` | taruhan, kuis, tobat | `wager` (`enter`/`lock`/`pay`/`refund`/`recover`/`forget`/`clearAll`/`holdCount`), `quiz`, `warnJudi`, `tobatApply`, `TOBAT_COOLDOWN_MS` |
| `balasan.js` | balasan angka pemain | `playerReply`, `finishRegister`, `finishGenderChange` (gender `.daftar`/`.setgender`, bansos slot, verifikasi jual organ; `entry.data.ubah` membedakan ganti gender) |
| `alias.js` | semua alias (helper murni) | `ALIAS_PERINTAH`, `ALIAS_MENU`, `MENU_SEMUA`, `aliasTeks`, `masalah`; §9.16 |
| `datafumo.js` | SATU sumber data fumo (helper murni) | `DAFTAR_FUMO` (edit di sini untuk tambah/ubah fumo: nama, tier, hp/atk/def/spd, serangan), `FUMO`, `POOL`, `TIER` (rata-rata tier), `SERANGAN`, `TIER_URUT`, `seranganFumo`; §9.17 |
| `kartusambut.js` | gambar sambutan (helper murni) | `buatKartuSambut({ latar, foto, nama, bot })` → JPEG; §9.13 |
| `kartuteks.js` | teks kartu gambar (helper murni) | `fonts`, `bersih` (buang glyph tak dikenal), `lebar`, `teks` |
| `apicadangan.js` | klien API cadangan (helper murni) | `postGambar`, `chatOpenAI`, `chatGemini`, `isImg`, `bersih`, `parseParam`, `cariGambar`. Key API dibersihkan dari semua pesan galat (`bersih`) |
| `cariprogram.js` | cari program lokal (helper murni) | `cariProgram` (urutan: nilai `pengaturan.ini` → `tools/` → PATH), `ROOT` |
| `daftargrup.js` | daftar grup terakhir per chat (helper murni) | `simpan`, `ambil`; nomor `.aktif`/`.nonaktif`/`.keluardarigrup`/`.addbc`/`.delbc` |
| `limitharian.js` | jatah harian `.ai` `.hd` `.rembg` `.translate` `.perbaiki` (helper murni) | `cek` (tanpa menaikkan), `ambil` (naik 1 + `token`), `kembalikan(token)`, `hapus` (`.deluser`), `hapusSemua` (`.resetall`), `teksHabis`, `teksSisa`, `teksReset`, `hariIni`; owner = `{ bebas: true }` tanpa menyentuh file; §9.13 |
| `datanegara.js` | data negara (helper murni) | array `{ flag, name, names, region, capital, clue }` |
| `kuisbank.js` | mesin kuis bank soal generik (helper murni) | `buatKuisBank`, `bacaBank`, `norm`; §9.13 |
| `kuistebak.js` | mesin kuis tebak nama (helper murni) | `buatKuisTebak`, `norm`, `samarkan`; §9.13 |
| `jaringan.js` | HTTP tahan blokir DNS via DoH (helper murni) | `fetchAman`, `resolveDoH`; hasil mirip `Response` (`ok`, `status`, `headers.get`, `json`, `text`, `buffer`, `arrayBuffer`), cache IP 10 menit, DoH paralel, satu deadline bersama dibagi ke tiap IP, `keepAlive` dan `idleMs` opsional (putus koneksi tanpa kemajuan, termasuk saat membaca badan respons lewat `fetch` cadangan), `method` dan `body` opsional untuk POST (Content-Length otomatis bila tidak diset; 303/301/302 mengubah POST jadi GET tanpa body dan membuang `content-type`/`content-length`); §9.13 |

\* = `let` yang diakses lewat getter (§6.2 butir 3).

Yang **tetap** di `virgobot.js` (bisa dibaca lewat `core`): `OWNER_IDS`, `PHONE`, `BOT_NAME`, `BOT_VERSION`, konstanta pengaturan, `CONF/loadConf/saveConf`, `nsfwAktif(jid)`, `SLOT_MODES/SLOT_MODE_LABEL/slotModeOf`, `log/num/sleep/rand/uid/secs/tsOf`, `execFileP/cmdTimeout`, builder menu, `PLAYER_CMDS`, `currentSock`, `seen`, `PENGATURAN`/`PENGATURAN_DEFS`.

### 6.4 Siapa bergantung pada siapa

```
virgobot.js ──intiCore (getter)──► _inti/*  (satu sama lain lewat core.X, lazy)
     │                                  ▲
     ├─ modApi (kecil) ─────────────────┼──► modul/<fitur>  (game, level, inves, fx, doa, announcement, balap, gacha, ai)
     └─ modApi.core (besar) ────────────┴──► modul/<fitur>  (stiker, unduh, grup, akun, wallet, judi, pinjol, bank, takdir, dll.)

pemain.js ◄─ dasar, takdir, slot, pinjol, bank, taruhan, balasan   (data pemain = pusat ekonomi/game)
taruhan.js ◄─ blackjack, suit, tictactoe, balap, hiburan/`.fc` (wager)  ·  quiz ◄─ tebak*, siapakahaku, math, family100, deretangka, cpns
stiker.js ◄─ konversi, stiker, unduh (probeVideoInfo)  ·  unduh.js ◄─ gambar (isAllowedUrl, MAX_PHOTO_MB), nnd/sauce
gambar.js ◄─ unduh (fetchImageBuffer di .play), grup (sambutan)
infra.js  ◄─ hampir semua (antrean `submit`, cache hasil, tmp)
grup.js   ◄─ keamanan (isAdminP, getMeta), afk, kick/hidetag, sambutan
apicadangan.js + cariprogram.js ◄─ hd, rembg, ai (langsung, bukan lewat core)
limitharian.js ◄─ ai, hd, rembg, translate, perbaiki (jatah harian; langsung, bukan lewat core)  ·  limit_harian.json
datafumo.js ◄─ gacha, rpg/data-fumo.js (data fumo; langsung, bukan lewat core)
datanegara.js ◄─ tebakbendera, tebaknegara  ·  kuisbank.js ◄─ tebakastronomi, tebakanatomi, tebakpribahasa, tebakhewan, tebaktouhou (langsung, bukan lewat core)  ·  kuistebak.js ◄─ tebaknegara, tebakprovinsi, tebakbendera (langsung, bukan lewat core)  ·  jaringan.js ◄─ booru, nhentai, alkitab, alquran (langsung, bukan lewat core)
daftargrup.js ◄─ daftargrup, announcement (nomor `.aktif`/`.nonaktif`/`.keluardarigrup`/`.addbc`/`.delbc`; langsung, bukan lewat core)
tg/args.js + tg/zip.js + tg/telegram.js ◄─ tg/index.js (helper langsung; telegram.js memakai `_inti/jaringan.js` DoH, zip.js CRC32/metode STORE)  ·  tg (`.tg`/`.tgzip`/`.tgsetfps`) ◄─ core.makeTgWebp, addExif, toStickerImage, probeDuration/Fps, TG_FPS_* (§9.13)
keamanan.js (`bungkamGuard`/`antilinkGuard`/`antispamGuard`) ◄─ virgobot.js `handle()` (grup aktif, langkah 4; `antispamGuard` juga di chat pribadi)  ·  keamanan.js (whitelist) ◄─ virgobot.js `handle()` (gerbang chat pribadi)  ·  suit (expose `dmPick`) ◄─ virgobot.js `handle()`
virgobot.js `nsfwAktif(jid)` ──► gambar (`.pixiv`, `.nsfw`), booru, nhentai, unduh/kit (`.sauce`), sistem (`.info`) lewat `core.nsfwAktif` (§9.13)
virgobot.js `abortPrivateGames()` ──► `abortPrivate()` di suit, tictactoe, blackjack, hiburan/`.fc`, rpg (tantangan adu) (dipanggil `.privatebot on`, §9.15)
virgobot.js `abortGroupGames()` ──► `abortGroup(jid)` di suit, tictactoe, blackjack, balap, hiburan/`.fc`, rpg (tantangan adu) (dipanggil `.nonaktif` dan `.keluardarigrup`, §9.15)
virgobot.js `abortUserGames()` / `abortAllGames()` ──► `abortUser(key, ids)` / `abortAll()` di suit, tictactoe, blackjack, balap, hiburan/`.fc`, rpg (tantangan adu) (dipanggil `.deluser` / `.resetall`, §9.13)
akun (`.deluser` / `.resetall`) ──► `api.onUserDelete` / `api.onUserReset` di inves, fx, gacha, rpg, medali; `limit.hapus/hapusSemua`; `afkHapus/afkReset`; `api.wager.forget/clearAll`
akun (`.profile`) ──► wallet (`api.wallet.profileLine`, streak `.daily`, §9.13)
akun (`.profile`) ──► medali (`api.medali.profileLine`, baris medali, §9.18)
translate ──► ai (`api.ai.teks`, dibaca saat dipakai; modul ai gagal dimuat = translate biasa saja)  ·  balasan.js ──► `core.translateGo`
perbaiki ──► ai (`api.ai.teks`/`tersedia`, dibaca saat dipakai; modul ai gagal dimuat = `❌ AI belum disiapkan`)
wallet (`.daily`) ──► level (`api.level.addXp` / `levelUpText`, dibaca saat klaim; modul level gagal dimuat = tanpa XP, §9.13)
wallet (`.wallet`) ──► `bankSettle` + `bankWalletBlock` (`_inti/bank.js`)  ·  bank (`.bank`/`.bank ...`) ──► `pinjolSettle` + `pinjolTail` (auto-debet pinjol ikut saat `.bank` dipakai)
```

Lintas-file sengaja lewat `core.*` (lazy), jadi siklus `unduh ↔ gambar` aman.

---

## 7. Konfigurasi & data

### 7.1 `pengaturan.ini` (batas) + env API (rahasia)

- Format `kunci = nilai`; `#`/`;` = catatan; `[bagian]` hanya pemanis. Kunci angka: hanya angka (desimal boleh titik atau koma). Kunci teks (`DEFS_TEKS`): `ya`/`tidak`, teks bebas, URL, atau pilihan.
- **Kunci API/rahasia (`DEFS_ENV`, 27 kunci) TIDAK dibaca dari `pengaturan.ini` lagi**, melainkan dari env `start.bat`/`start.sh`. Kunci lama (`hd_api_*`, `rembg_api_*`, `ai_api_*`, `fx_api`, `fx_api_key`, `danbooru_*`, `gelbooru_*`, `nhentai_api_key`) yang masih ada di file pengguna diabaikan tanpa peringatan "tidak dikenal", hanya satu peringatan `⚠️ pengaturan.ini: kunci API berikut sudah dipindah ke start.bat/start.sh (env) dan diabaikan: ...`.
- Perubahan baru berlaku setelah **bot (dan jendela PowerShell) dimatikan lalu dijalankan lagi**.
- Nilai bawaan di file contoh = nilai lama, jadi perilaku tidak berubah sampai pengguna mengubahnya.
- `pengaturan.ini` **tidak ikut repo**. Bila belum ada, `baca-pengaturan.js` dan `batas-ram.ps1` menyalinnya dari `pengaturan.contoh.ini`. Kalau contoh juga hilang → semua nilai bawaan dari `DEFS`.

**Bagian di file:** `[umum]`, `[unduh]`, `[antrean]`, `[penyimpanan]`, `[media]`, `[status]`, `[gambar]` (`.hd`, `.rembg`, `booru_exclude_tag`, `pixiv_tampilkan_ai`), `[ai]`, `[limit]`, `[fx]`, `[easteregg]`, `[bansos]`, `[copet]`, `[bank]`, `[takdir]`, `[iseng]`, `[antispam]`, `[rpg]`, `[aset]`, `[kebutuhan]`, `[kerja]`, `[peluncur]`. Kunci API tidak ditulis di file ini.

| Bagian | Kunci angka | Bawaan | Konstanta lama |
|---|---|---|---|
| unduh | `video_maks_mb` · `audio_maks_mb` · `foto_maks_mb` | 100 · 50 · 16 | `MAX_VIDEO_MB` · `MAX_AUDIO_MB` · `MAX_PHOTO_MB` |
| unduh | `lagu_maks_menit` · `unduh_timeout_menit` | 20 · 5 | `PLAY_MAX_MIN` · `DL_TIMEOUT_MS` |
| unduh | `tinggi_maks_youtube` · `_niconico` · `_platform_lain` | 720 · 720 · 1080 | format yt-dlp di `downloadVideo`; `WA_MAX_HEIGHT` = yang tertinggi |
| unduh | `galeri_maks_item` | 20 | `GDL_MAX_ITEMS` |
| unduh | `tunggu_pilihan_dl/play/nndsearch/sauce_detik` | 60 | `DL_WAIT_MS`, `PLAY_WAIT_MS`, `NND_SEARCH_WAIT_MS`, `SAUCE_WAIT_MS` |
| unduh | `sauce_cooldown_menit` · `nnd_shorts_maks_detik` | 3 · 60 | `SAUCE_COOLDOWN_MS` · `NND_SHORT_MAX_SECONDS` |
| antrean | `proses_bersamaan_maks` · `antrean_maks` | 5 · 20 | `MAX_PARALLEL` · `MAX_QUEUE` |
| antrean | `jeda_antar_tugas_detik` · `timeout_tugas_menit` · `timeout_ffmpeg_menit` | 3 · 8 · 5 | `JOB_GAP_MS` · `TASK_TIMEOUT_MS` · `FFMPEG_TIMEOUT_MS` |
| antrean | `jeda_balas_min_ms` · `jeda_balas_maks_ms` | 1000 · 2000 | `REPLY_DELAY_MIN/MAX` |
| penyimpanan | `tmp_maks_gb` | 2 | `BOT_DISK_LIMIT_GB` (juga dibaca `batas-ram.ps1`) |
| penyimpanan | `cache_umur_menit` · `cache_item_maks_mb` · `cache_sapu_detik` · `tmp_umur_maks_menit` | 60 · 500 · 60 · 30 | `CACHE_TTL_MS` · `CACHE_MAX_ITEM_BYTES` · `CACHE_SWEEP_EVERY_MS` · `TMP_MAX_AGE_MS` |
| media | `stiker_maks_detik` · `stiker_sd_maks_detik` · `pudin_maks_detik` · `burikin_maks_detik` | 6 · 6 · 300 · 300 | `S_MAX_SECONDS` · `SD_MAX_SECONDS` · `PUDIN_MAX_SECONDS` · `BURIKIN_MAX_SECONDS` |
| media | `tunggu_audio_smix_detik` | 60 | dibaca `stiker/index.js` |
| media | `brat_blur_maks` · `brat_maks_karakter` · `bratvid_maks_kata` · `bratvid_jeda_ms` | 20 · 200 · 30 · 500 | dibaca `cmd_brat` (`stiker/index.js`) lewat `core.PENGATURAN.v`; §9.33 |
| status | `status_aman_jeda_min_detik` · `_maks_detik` | 5 · 20 | dibaca `modul/status`; tidak tampil di `.info` (fitur tersembunyi) |
| gambar | `hd_skala` · `hd_input_maks_px` · `hd_timeout_menit` · `waifu2x_noise` · `realcugan_noise` · `rembg_timeout_menit` · `api_timeout_detik` · `api_hasil_maks_mb` · `ai_gambar_maks_px` · `ai_video_frame_detik` | 2 · 2560 · 5 · 1 · -1 · 3 · 60 · 40 · 1024 · 0 | dibaca `hd/`, `rembg/`, `ai/` lewat `core.PENGATURAN.v` |
| gambar | `booru_exclude_tag` (kunci teks) | `loli,shota,scat` | tag yang dikecualikan di `.danbooru`/`.gelbooru`/`.kodenuklir`; pisah koma; kosong = tidak ada; dibaca `booru/` dan `nhentai/` lewat `core.PENGATURAN.v`; §9.13 |
| gambar | `pixiv_tampilkan_ai` (kunci teks) | `tidak` | `ya`/`tidak`: tampilkan ilustrasi hasil AI (`aiType === 2` / `illustAiType === 2`) di `.pixiv` (pencarian dan link); bawaan tidak (disembunyikan); dibaca `_inti/gambar.js` dan `gambar/index.js` lewat `core.PENGATURAN.v.pixiv_tampilkan_ai === true`; §9.13 |
| gambar | `booru_timeout_detik` · `nhentai_timeout_detik` | 30 · 30 | batas waktu satu permintaan `.danbooru`/`.gelbooru` (JSON & unduh gambar) dan `.kodenuklir` (gallery, CDN, total tiap halaman); rentang 5-600; dibaca `booru/` dan `nhentai/` lewat `core.PENGATURAN.v`; §9.13 |
| gambar | `nhentai_paralel` | 2 | jumlah halaman `.kodenuklir` yang diunduh bersamaan (rentang 1-8); `nhentai/`; §9.13 |
| limit | `limit_ai_harian` · `limit_hd_harian` · `limit_rembg_harian` | 5 · 5 · 5 | tidak ada konstanta lama (fitur baru); dibaca `ai/`, `hd/`, `rembg/` lewat `core.PENGATURAN.v`, dipakai `_inti/limitharian.js`; 0 = ditutup untuk member; sakelar `limit_harian_aktif` (kunci teks) mematikan semua hitungan; §9.13 |
| limit | `limit_translate_ai_harian` · `translate_maks_karakter` | 5 · 1500 | dibaca `translate/`; panjang teks maksimal `.translate` (karakter), rentang 100-4000; 0 jatah = member langsung translate biasa; `limit_harian_aktif` juga berlaku; §9.13 |
| limit | `limit_perbaiki_harian` · `perbaiki_maks_karakter` | 5 · 1500 | dibaca `perbaiki/` lewat `core.PENGATURAN.v`; jatah harian `.perbaiki` (0 = ditutup untuk member) dan panjang teks maksimal (karakter, rentang 100-4000); `limit_harian_aktif` juga berlaku; §9.13 |
| limit | `ai_maks_karakter` | 600 | panjang maksimal pertanyaan `.ai` (karakter), rentang 1-4000; dibaca `ai/` lewat `core.PENGATURAN.v` saat perintah dipakai; dikunci di `qMaks()` (`ai/index.js`) dengan cadangan 600 bila tidak ada; §9.9 |
| fx | `fx_api_cache_detik` · `fx_api_cek_menit` · `fx_api_maks_harian` · `fx_api_basi_menit` | 60 · 5 · 700 · 15 | dibaca `fx/` lewat `core.PENGATURAN.v`; kunci teks `fx_harga` (`gameplay`/`asli`); sumber & kunci API lewat env `FX_API`/`FX_API_KEY`; §9.12 |
| fx | `fx_leverage_maks` · `fx_leverage_maks_btc` · `fx_spread_persen` | 500 · 100 · 0,01 | kedua mode; `fx/`; §9.12 |
| easteregg | `transfer_limaribu_persen` | 1 | dibaca `wallet/` lewat `core.PENGATURAN.v`; 0 = mati, 100 = selalu; tidak muncul di daftar "diubah dari bawaan" (`SENYAP` di `baca-pengaturan.js`, dipakai log start & `.info`), tetapi tetap dihitung dalam jumlah nilai; §9.13 |
| umum | `nama_bot` (kunci teks) | `VirgoBot` | `BOT_NAME` di `virgobot.js` (kosong/spasi saja = `VirgoBot`, maks 30 karakter); dipakai di menu, `.info`, `.menu status`, `.donasi`, `User-Agent`; §9.13 |
| bansos | `bansos_klaim_nominal` · `bansos_diumumkan` · `bansos_cooldown_hari` | 100000 · 800000 · 7 | dibaca `wallet/` lewat `core.PENGATURAN.v`; nominal masuk vs diumumkan vs jeda klaim (hari); §9.13 |
| copet | `copet_peluang` · `copet_persen` · `copet_cooldown_jam` | 25 · 10 · 5 | dibaca `wallet/` (`cmdCopet`) lewat `core.PENGATURAN.v` saat perintah dipakai; peluang berhasil (persen 0-100), persen wallet korban yang diambil (0,1-100), jeda antar `.copet` per pemain (jam 0-720, 0 = tanpa jeda); desimal boleh; restart untuk berlaku; §9.29 |
| bank | `bank_tabungan_maks` · `bank_deposito_maks` | 2000000000 · 1000000000 | `BANK_TABUNGAN_MAX` · `BANK_DEPOSITO_MAX` di `_inti/bank.js`; rentang dari nilai bawaan s.d. 1e12 (hanya bisa dinaikkan); menurunkan lagi tidak memotong saldo/deposito yang ada; medali Old Money V tetap Rp2 miliar (tidak mengikuti batas tabungan); §9.30 |
| takdir | `revive_biaya` · `jualorgan_peluang` · `jualorgan_hadiah` | 70000000 · 5 · 50000000 | persembahan penuh `.revive` (rupiah, 1000–1e12), peluang bertahan hidup `.jualorgan` dalam persen 0–100 (desimal boleh), dan hadiah rupiah `.jualorgan` kalau selamat (1–1e12); dibaca `_inti/takdir.js` lewat `organPeluang()`/`organHadiah()`; §9.21, §9.13 |
| takdir | `jualorgan_aktif` (kunci teks) | `ya` | `ya`/`tidak`: buka/tutup pasar gelap `.jualorgan` (alias `.jualginjal`). Saat `tidak`, perintah dibalas `ORGAN_TUTUP_TEXT` (barikade polisi); saat `ya`, peluang bertahan hidup mengikuti `jualorgan_peluang` (bawaan 5%) dan hadiah mengikuti `jualorgan_hadiah` (bawaan Rp50.000.000); restart untuk berlaku; §9.13 |
| iseng | `iseng_cooldown_detik` · `iseng_back_menit` | 5 · 10 | dibaca `iseng/` lewat `core.PENGATURAN.v`; kunci teks `iseng_gif_sumber` (`api`/`lokal`, bawaan `api`); §9.13 |
| antispam | `antispam_batas_sama` · `antispam_jendela_detik` · `antispam_warn_kali` · `antispam_kick_pesan` · `antispam_reset_menit` | 3 · 10 · 2 · 5 · 10 | dibaca `antispamGuard` (`_inti/keamanan.js`) lewat `core.PENGATURAN.v`; pesan sama ke-(batas+1) dalam jendela = pelanggaran; peringatan pada pelanggaran 1..min(warn, kick−1), kick pada pelanggaran ke-`kick`; `warn_kali` 0 = tanpa peringatan; dibaca ulang tiap pesan, tetapi nilai di `pengaturan.ini` baru berlaku setelah restart; §9.13 |
| rpg | `rpg_harga_coin` · `rpg_harga_jual_coin` · `rpg_tim_maks` · `rpg_fumo_level_maks` · `rpg_item_level_maks` · `rpg_stamina_maks` · `rpg_stamina_battle` · `rpg_stamina_pulih_menit` · `rpg_pvp_jeda_menit` · `rpg_pvp_hadiah_harian` · `rpg_tim_item_maks` · `rpg_material_harian` | 20000 · 2000 · 6 · 999 · 10 · 100 · 20 · 25 · 2 · 10 · 2 · 30 | dibaca `rpg/` lewat `core.PENGATURAN.v`; harga beli & jual RPG Coin (`.rpg tukar`/`.rpg jual`), batas tim/level, stamina dasar (naik +2%/level & +5%/bintang) & biaya battle (menang/kalah), waktu pulih penuh, jeda/hadiah harian PvP, maks item tim, batas material petualangan/hari (`rpg.json: materialHarian`, 0 = tanpa batas); `[rpg]`; §9.17 |
| aset | `aset_langkah_menit` · `aset_gejolak_persen` | 10 · 100 | dibaca `aset/` lewat `core.PENGATURAN.v`; langkah pembaruan harga (menit, 1-1440) dan pengali gejolak harga (persen, 10-500); §9.34 |
| kebutuhan | `lapar_durasi_jam` · `haus_durasi_jam` · `kondisi_peringatan_persen` · `kondisi_peringatan_jeda_menit` · `toko_parkir_peluang` · `toko_parkir_biaya` | 168 · 72 · 40 · 30 · 10 · 2000 | dibaca `kebutuhan/` lewat `core.PENGATURAN.v`; durasi bar penuh→0 (jam, 1-720), ambang peringatan di grup (persen, 1-99), jeda peringatan per pemain (menit, 0-1440); tukang parkir `.toko`: peluang muncul (persen 0-100, desimal boleh, 0 = mati) dan biaya yang dipotong dari wallet (rupiah 0-100000000, 0 = mati), dibaca tiap `.toko` tetapi nilai di `pengaturan.ini` baru berlaku setelah restart; §9.34, §9.37 |
| kerja | `kerja_jam_mulai` · `kerja_jam_selesai` · `kerja_maks_jam` | 4 · 8 · 12 | dibaca `kerja/` lewat `core.PENGATURAN.v`; jendela jam mulai menurut jam lokal bot (0-23 dan 1-24, batas selesai eksklusif: 8 = mulai terakhir 07.59), durasi maksimum (jam, 1-24); §9.34 |
| peluncur | `ram_maks_gb` · `cpu_maks_persen` | 4 · 33 | dibaca **hanya** `batas-ram.ps1` (job object Windows) |

**Kunci teks** (`DEFS_TEKS`, 20 kunci, di `[umum]`, `[gambar]`, `[ai]`, `[limit]`, `[fx]`, `[takdir]`, dan `[iseng]`): `nama_bot` (bawaan `VirgoBot`), `iseng_gif_sumber` (`api`/`lokal`), `hd_lokal`, `hd_mesin` (`waifu2x`/`realcugan`), `hd_kirim_sebagai` (`dokumen`/`gambar`), `waifu2x_*`, `realcugan_*`, `rembg_lokal`, `rembg_*`, `ai_lokal`, `fx_harga` (`gameplay`/`asli`), `limit_harian_aktif` (`ya`/`tidak`), `booru_exclude_tag`, `pixiv_tampilkan_ai` (`ya`/`tidak`, bawaan `tidak`), `jualorgan_aktif` (`ya`/`tidak`, bawaan `ya`).

**Kunci env API** (`DEFS_ENV`, 27 kunci, dibaca `baca-pengaturan.js` dari `process.env`): `hd_api_url`/`key`/`key_header`/`key_awalan`/`field`/`param`/`hasil` → `HD_API_*` (7), `rembg_api_*` → `REMBG_API_*` (7), `ai_api_provider`/`url`/`key`/`model`/`gambar` → `AI_API_*` (5), `fx_api`/`fx_api_key` → `FX_API`/`FX_API_KEY` (2), `danbooru_username`/`danbooru_api_key` → `DANBOORU_USERNAME`/`DANBOORU_API_KEY` (2), `gelbooru_user_id`/`gelbooru_api_key` → `GELBOORU_USER_ID`/`GELBOORU_API_KEY` (2), `nhentai_api_key` → `NHENTAI_API_KEY` (1), `telegram_bot_token` → `TELEGRAM_BOT_TOKEN` (1). Validasi sama dengan kunci teks (`ya`/`url`/`pilihan`): nilai env salah → peringatan `⚠️ env <NAMA> ...` + nilai bawaan; kunci rahasia (`*_KEY`/`telegram_bot_token`) tidak pernah dicetak nilainya. Nilainya tetap disimpan di `PENGATURAN.v` dengan nama kunci lama (`ai_api_key`, `hd_api_url`, dst.) supaya modul tidak perlu pembaca baru. `PENGATURAN.jumlah` menghitung kunci `pengaturan.ini` saja (130 = 110 angka + 20 teks); `PENGATURAN.v` berisi 157 entri; `.info`/`.ping` menampilkan `PENGATURAN.jumlah`.

**Cara kerja**

- `virgobot.js` (paling atas) → `baca-pengaturan.js` → objek `BATAS`/`PENGATURAN`. Konstanta lama tetap ada dengan nama sama; nilainya kini berasal dari `BATAS`. Modul membaca `core.PENGATURAN.v` / `core.PENGATURAN_DEFS` (dipakai `.info`).
- **Validasi:** tiap kunci punya rentang. Salah (bukan angka/bulat, di luar rentang, kunci hilang) → **nilai bawaan + peringatan `⚠️ pengaturan.ini ...`**; bot tidak mati. Kunci tak dikenal dan kunci ganda ikut diperingatkan.
  - **Log start:** `⚙️ pengaturan.ini dimuat: 130 nilai, diubah dari bawaan: ...` (atau `(semua nilai = bawaan)`).
- **Kunci baru setelah update:** file pengguna tidak diubah otomatis. Bot memberi satu peringatan `⚠️ pengaturan.ini tidak memuat kunci ...` dan memakai bawaan.
- **Tiga tempat harus sama:** nilai bawaan di `DEFS`/`DEFS_TEKS` (`baca-pengaturan.js`) = yang tertulis di `pengaturan.contoh.ini`. Menambah batas baru = (1) baris di `DEFS`/`DEFS_TEKS`, (2) baris + komentar di `pengaturan.contoh.ini`, (3) pakai `BATAS.<kunci>` di tempat batas dipakai, (4) tampilkan di `.info`/`.ping` bila perlu. Jangan lupa memperbarui jumlah kunci di dokumen ini. **Kunci API/rahasia baru** = (1) baris di `DEFS_ENV`, (2) env dengan nama yang sama di `start.example.bat` **dan** `start.example.sh` (bawaan sama), (3) pakai `v.<kunci>` seperti biasa, (4) perbarui dokumentasi env.
- **`tmp_maks_gb`:** kalau kunci tidak sah/tidak ada, env `BOT_DISK_LIMIT_GB` (lama) dipakai sebagai cadangan.
- **`ram_maks_gb`/`cpu_maks_persen`** hanya berlaku lewat `batas-ram.ps1` (`start.bat`). `node virgobot.js` langsung = tanpa batas RAM/CPU.
- **Sengaja tidak dipindah ke sini:** kunci API/rahasia (sekarang di `DEFS_ENV`/env `start.bat`/`start.sh`); `.setlimitsa`, `.setfps`, `.setsmix`, `.settingslot` dkk. (disimpan di `config.json` lewat perintah WhatsApp); batas game/ekonomi (cooldown slot, taruhan, dst.); batas stiker 990 KB (batas WhatsApp); satu pengguna = satu tugas aktif (`activeUsers`).

### 7.2 Env dan `config.json`

**Env** (diisi `start.bat` / `start.sh`): `BOT_NUMBER` dan `OWNER` **wajib** (bot langsung keluar bila kosong). `OWNER` dan `OWNER_LID` boleh berisi **banyak nomor**, dipisah koma, titik koma, atau baris baru (`parseNums`; mis. `OWNER=6281111111111,6282222222222`); nomor pertama jadi owner utama (`OWNER`), semuanya masuk `OWNER_IDS`. Opsional: `OWNER_LID`, `LOGIN_MODE` (`qr`/`kode`; tanpa ini bot bertanya saat login), `DEBUG=1`, `RESET_AUTH=1` (**destruktif**: saat bot dihentikan, logout lalu hapus `auth/` dan `auth_backup/`, jadi harus login ulang), `SIGNAL_REFRESH=0` (matikan penyegaran sesi Signal sebelum mengirim, `refreshSessions` di `infra.js`; bawaan aktif, TTL 5 menit), `PIXIV_COOKIE` (nilai sesi; `PHPSESSID=` ditambahkan otomatis bila belum ada), `SAUCENAO_API_KEY`, `GDL_COOKIES` (jalur `cookies.txt`; **tanpa env ini bot mengabaikan `cookies.txt`**), `SA_KEEP`, `BOT_DISK_LIMIT_GB` (cadangan), `BOT_CPU_LIMIT_PERCENT` & `BOT_RAM_LIMIT_GB` (diisi `batas-ram.ps1` dari `pengaturan.ini`), `BOT_LAUNCHER_PID` (internal peluncur).

**Env API cadangan** (`DEFS_ENV`, dibaca `baca-pengaturan.js`): `HD_API_URL`, `HD_API_KEY`, `HD_API_KEY_HEADER` (bawaan `Authorization`), `HD_API_KEY_AWALAN` (`Bearer`), `HD_API_FIELD` (`image`), `HD_API_PARAM`, `HD_API_HASIL`; `REMBG_API_*` (7 nama sama); `AI_API_PROVIDER` (`openai`/`gemini`, bawaan `openai`), `AI_API_URL`, `AI_API_KEY`, `AI_API_MODEL`, `AI_API_GAMBAR` (bawaan `ya`); `FX_API` (`yahoo`/`twelvedata`, bawaan `yahoo`), `FX_API_KEY`; `DANBOORU_USERNAME`, `DANBOORU_API_KEY`; `GELBOORU_USER_ID`, `GELBOORU_API_KEY`; `NHENTAI_API_KEY`; `TELEGRAM_BOT_TOKEN` (token bot Telegram dari @BotFather untuk `.tg`). Env kosong = nilai bawaan (kecuali `*_KEY_HEADER`/`*_KEY_AWALAN`/`*_FIELD` yang diisi eksplisit di file contoh); nilai salah → peringatan `⚠️ env ...` + bawaan. Kunci lama di `pengaturan.ini` diabaikan dengan satu peringatan pindah (§7.1).

**`config.json`** (kunci runtime): `groups` (grup aktif), `blacklist`, `whitelistOn` (boolean, bawaan `false`), `whitelist` (`[{ nomor, ids }]`; `ids` = nomor telepon + LID, §9.14), `privateBot`, `pack`/`author`, `nsfwPixiv` (bawaan global konten dewasa untuk chat pribadi dan grup yang belum punya setelan sendiri; dibaca lewat `nsfwAktif(jid)`), `nsfwGroups` (`{ "<jid>": boolean }`, setelan NSFW khusus grup lewat `.nsfw` oleh admin grup/owner; dibaca lewat `nsfwAktif(jid)`, grup tanpa entri mengikuti `nsfwPixiv`; `loadConf()` mengisi `{}` dan menormalkan nilainya), `limitSa`, `fps`, `tgFps` (integer 1–30, bawaan 20; fps animasi `.tg`, diubah owner lewat `.tgsetfps`, tidak terpengaruh `.setfps`), `smixMode` (`timpa`/`hapus`; tidak diisi `loadConf()`, perilaku bawaan `timpa`), `dlPlatformCepat` (boolean), `sambutMember` (setelan per grup), `antiLink` (daftar grup), `antiSpam` (daftar grup yang `.antispam on`; tidak diisi `loadConf()`, kosong = nonaktif), `antiSpamPribadi` (boolean; disetel `.antispam on` di chat pribadi oleh owner = antispam untuk **semua** chat pribadi, hukuman blokir kontak; tidak diisi `loadConf()`, selain `true` = nonaktif), `bungkam` (`{ "<id grup>": [{ nomor, ids }] }`, `ids` = nomor telepon + LID; tidak diisi `loadConf()`; entri grup dibuang saat kosong; §9.13), `isengGroups` (daftar grup yang fitur `.kiss`/`.pat`/`.colek`-nya aktif lewat `.iseng on`; tidak diisi `loadConf()`, kosong = tidak ada), `antiTelepon` (boolean), `bcGroups` (array ID grup tujuan `.bc`; tidak diisi `loadConf()`, kosong = tidak ada tujuan), `slotMode` (`off` = adaptif, `on`, `gacor`, `rtp`; dibaca `slotModeOf`), `slotRtp` (0–321, bawaan 95), `slotNormal` (turunan, disinkronkan otomatis; `true` untuk semua mode selain `off`). `loadConf()` mengisi bawaan `groups`, `blacklist`, `privateBot`, `pack`/`author`, `nsfwPixiv`, `nsfwGroups`, `limitSa`, `fps`, `tgFps`, `slotRtp`, `slotNormal`, lalu menormalkan `slotMode`; kunci lain — termasuk `whitelistOn`/`whitelist` — baru ada setelah perintah terkait dijalankan. Dibaca lewat `loadConf()`, ditulis lewat `saveConf()`. File ini dibuat otomatis saat pengaturan diubah.

### 7.3 File data (semua di folder utama, semua di `.gitignore`)

File ini **tidak dibuat saat start**: `config.json` baru muncul saat pengaturan pertama diubah lewat perintah; `user.json`, `fumo.json`, `rpg.json`, `medali.json`, `data_redeem.json`, `status.json`, `ai_config.json`, `limit_harian.json`, dst. baru dibuat saat pertama disimpan/dipakai. Yang dibuat saat start hanya `pengaturan.ini` (dari contoh), `tmp/`, `auth/` (saat login), dan `bot.lock`.

`user.json`, `dataplayerjudol.json`, `taruhan.json`, `afk.json`, `inves.json`, `fx.json`, `fumo.json`, `rpg.json`, `medali.json`, `data_redeem.json`, `status.json`, `ai_config.json`, `limit_harian.json`, `aset.json`, `kebutuhan.json`, `kerja.json`, `config.json`. Dimuat lewat `makeJsonStore`: file rusak → dibuat ulang dan yang lama disimpan sebagai `<nama>.json.rusak-…`; penulisan memakai `*.json.tmp` dulu. `save(data)` **menolak data yang bukan objek** (`null`, array, dsb.) dengan log `⚠️ <file> tidak disimpan: data bukan objek` dan mengembalikan `false`, supaya file tidak pernah berisi `null` (lihat `CATATAN-FITUR.md` §9.13).

---

## 8. Cheat sheet troubleshooting

### 8.1 Fitur / gejala → file

| Gejala / fitur | Cek di |
|---|---|
| `.smix`/`.smixd` tidak merespons audio | audio harus me-**reply** pesan bot, oleh pemakai yang sama, sebelum `tunggu_audio_smix_detik`; `pending` di `stiker/index.js`, dipanggil `handle()` langkah 7 |
| Sumber stiker `.smix`/`.smixd` | `findStickerSource`/`loadSticker` (`_inti/stiker.js`); `cmd_smix`/`runSmix` (`stiker/index.js`); animasi lewat `animatedWebpToGif`; audio reply lewat `makeOgg`/`buildSoundSticker` lalu dikirim dengan opsi `sound` Baileys 7.2.4 |
| `.brat` / `.bratvid` gagal, font beda, emoji hilang | `modul/stiker/brat.js` + `cmd_brat` (`stiker/index.js`); font: `brat.ttf` di folder bot → Arial Narrow → Arial → Liberation/DejaVu → `meme.ttf`; kunci `[media]` `brat_*`; §9.33 |
| `.s .sa .sbs .smeme .swm` | perintah: `stiker/index.js` · mesin: `_inti/stiker.js` |
| `.smeme` / `.smemed` video bersuara | `cmd_smeme`/`cmd_smemed` (`stiker/index.js`) mengecek `hasAudioStream`, membuat Ogg lewat `makeOgg`, lalu mengirim lewat `buildSoundSticker` (`sound` Baileys 7.2.4); video bersuara memakai durasi `.setlimitsa` (maks. 30 dtk, seperti `.sa`/`.sad`), video senyap/GIF tetap `S_MAX_SECONDS`/`SD_MAX_SECONDS` dan tanpa suara; video yang melebihi batas dipotong dan user diberi tahu lewat `cutNotice`; tag cache `gerak-v6`/`video-v6` |
| `.smeme` dari reply stiker gagal (`Must call Image.initLib()` / `animasi tidak dipakai`) | `cmd_smeme` + `webpToPng`/`animatedWebpToGif`; §9.2. Pastikan `ffmpeg` ada di PATH |
| `.smeme` / `.smemed` teks cepat turun ke bawah atau terlalu besar | `buildMemeOverlay`/`memeWrapWidth`/`memePlan` (`_inti/stiker.js`): ukuran font maks `W × 0,095` (dulu `0,12`), baris dipecah menurut lebar asli tiap kata (`measureMemeWidth` filter `bbox`, fallback `46 px`/huruf pada ukuran 100), lebar baris maks `0,94 W` dikurangi border, maks 4 baris dan tinggi `0,3 H` per blok; kata sangat panjang dipecah jadi potongan; hasil akhir dikoreksi lebar baris asli lalu disusun ulang bila mengecil. Tag cache `.smeme`/`.smemed` dinaikkan saat tata letak berubah; §9.2 |
| `.smeme` / `.smemed` animasi berbekas frame lama (ghosting/jejak) | `compressSticker` (`_inti/stiker.js`) memanggil `patchNoBlendWebp(output)` setelah encode **dan** setelah ambil dari cache internal: semua frame `ANMF` penuh diberi bit no-blend `0x02` (tanpa mengubah ukuran file) sehingga piksel transparan frame baru menghapus frame lama. `addExif` (node-webpmux) mempertahankan bit itu. Tag cache luar `.smeme` (`stiker-suara-v5`, `stiker-anim-v4`, `gerak-v6`, `stiker-v2`, `diam-v2`) dan `.smemed` (`video-v6`, `stiker-v4`) dinaikkan agar hasil lama yang berjejak/bertata letak lama tidak dipakai ulang; §9.2, §9.3 |
| `.tg` / `.tgzip` gagal / "belum disiapkan" / pack tidak ditemukan / token ditolak | `modul/tg/index.js` + `args.js`/`telegram.js`/`zip.js`; isi env `TELEGRAM_BOT_TOKEN` (dari @BotFather) di `start.bat`/`start.sh` lalu restart; alur Bot API `getStickerSet` → `getFile` → `file/bot<token>/<file_path>` lewat `fetchAman` (`_inti/jaringan.js` DoH + `keepAlive`/`idleMs`, ulang 429/5xx hingga 3×); token & URL dibersihkan (`bersihkan`) sehingga tidak pernah dicetak; `.tg <sumber> [batch] [default|<pack>|<author>]` = konversi dan kirim sebagai 1 sticker pack (tanpa batch = 1; batch ke-n = 30 stiker dan divalidasi terhadap jumlah batch pack; tanpa nama = `.setpack`/`.setauthor` global, `default` = judul pack Telegram + author global, `<pack>|<author>` = khusus); `.tgzip <sumber>` = unduh semua stiker asli jadi ZIP; setelah batch selesai selalu ada pesan informasi ringkasan (terkirim/gagal/dilewati + petunjuk batch berikutnya); `.tgsetfps` owner saja (`config.json: tgFps` 1–30 bawaan 20, `.setfps` tetap ≤20); §9.13 |
| `.tg` animasi berbekas frame lama/ghosting, transparansi hilang, atau ukuran >990 KB | animasi WebM Telegram (VP9 alpha) di-decode dengan `-c:v libvpx-vp9` sebelum `-i` (`makeTgWebp` di `_inti/stiker.js`, `decodeArgs` di `compressSticker`/`encodeStage`/proxy), tahap `libwebp_anim` dilewati (`noAnim: true`; encoder penuh sudah menghasilkan WebP animasi); `compressSticker` sudah memanggil `patchNoBlendWebp` dan `patchNoBlend` (`modul/tg/index.js`) tetap menyetel bit `0x02` pada semua chunk `ANMF` (ukuran file tidak berubah) setelah `makeTgWebp` **dan** saat hasil dari cache; batas akhir `FINAL_MAX_BYTES` (990 KB, sama stiker bersuara) dicek setelah `addExif`; `.tgs` (Lottie) dilewati saat konversi (tetap masuk `.tgzip`); §9.13 |
| Stiker animasi gagal/ukuran | `makeAnimatedWebp`, `webpMaxBytes`, `FINAL_MAX_BYTES` |
| `.toimg .togif .tovid .tomp3 .pudin .burikin` | `konversi/index.js` + `_inti/stiker.js`; `.burikin [1-3]` = 3 level (`BURIKIN_LEVELS`), tanpa angka = level 1 (level 1 agak burik; level 3 = 160×120 6 fps + audio pecut/limiter earrape); cache bertag `burik3-l<level>` (ubah filter → ganti tag supaya cache lama tidak terpakai); §9.13 |
| Unduhan `.dl .ig .yt .tt .fb .x .nnd` | `unduh/index.js` + `_inti/unduh.js` (`downloadVideo`, `tryGalleryFallback`, `ytdlpWhy`); yt-dlp/gallery-dl harus ada di PATH; `.yt <kata kunci>` tanpa link dialihkan ke alur `.ytsearch` |
| Balasan angka unduhan/.play/.ytsearch/.sauce tidak jalan | `unduh/kit.js` (`pending`), `dlPending/playPending/ytSearchPending/saucePending`; `handle()` langkah 7 |
| `.play` / `.spotify` | `_inti/unduh.js` (`searchSongsYtm`, `downloadMusic`, `spotifyResolve`) |
| `.pin` / `.pixiv` | `gambar/index.js` + `_inti/gambar.js`; cookie `PIXIV_COOKIE`; `.pixiv` saat `.nsfw` aktif = campuran acak SFW + R-18 (`pixivSearch`), saat nonaktif hanya SFW; hasil AI (`aiType 2`) disembunyikan kecuali `pixiv_tampilkan_ai = ya` (`[gambar]`), link AI ditolak bila setelan tidak; ugoira (`illustType 2`/`type: ugoira`) memakai `/ajax/illust/{id}/ugoira_meta` + zip frame → MP4 via `ffmpeg`, dikirim sebagai video `gifPlayback`; §9.13 |
| `.nsfw` (per grup & bawaan bot) | `gambar/index.js` (`cmd_nsfw`); di grup admin grup/owner mengatur `config.json: nsfwGroups[jid]`, di chat pribadi owner mengatur bawaan `nsfwPixiv`; semua fitur dewasa membaca `core.nsfwAktif(jid)` (`virgobot.js`); status tanpa argumen menampilkan status efektif grup + bawaan bot; §9.13 |
| `.danbooru` / `.gelbooru` tidak menjawab, "belum disiapkan", atau hasil dewasa tidak muncul | `booru/index.js`; env `DANBOORU_USERNAME`+`DANBOORU_API_KEY` / `GELBOORU_USER_ID`+`GELBOORU_API_KEY`; beberapa tag dipisah spasi/koma, rating `rating:general/sensitive/questionable/explicit` (singkatan `g/s/q/e`); link post juga bisa diunduh (`.danbooru <link>`/`.gelbooru <link>` → gambar/video/GIF; link situs lain ditolak); rating dewasa ditolak saat `.nsfw` nonaktif untuk grup/chat itu (`core.nsfwAktif(jid)`; tanpa `.nsfw` hanya rating aman); tag dikecualikan `booru_exclude_tag` (`[gambar]` `pengaturan.ini`); API key tidak pernah dicetak; §9.13 |
| `.gelbooru` "API key ditolak" padahal key terisi | cek `start.bat`: `GELBOORU_USER_ID` harus angka (user ID, bukan username) dan `GELBOORU_API_KEY` hanya key (tempelan `KEY&user_id=...`, `api_key=...&user_id=...`, atau URL query dibersihkan otomatis oleh `parseGelbooru` di `booru/index.js`); §9.13 |
| `.gelbooru` lambat/gagal, atau gambar yang terkirim versi sampel | `booru/index.js`: tiap permintaan dicoba ulang (maks 4×) dengan keep-alive dan batas koneksi macet (`IDLE_API_MS` 12 dtk / `IDLE_GAMBAR_MS` 10 dtk); gambar asli > `BATAS_ASLI_BYTES` (2 MB) atau gagal/lambat dalam `JATAH_ASLI_MS` (18 dtk) dialihkan ke `sample_url`/`large_file_url` bila ada; potongan besar diunduh paralel `PARALEL_GAMBAR` (4) lewat HTTP Range; total satu perintah `booru_timeout_detik`; §9.13 |
| `.danbooru` / `.gelbooru` / `.kodenuklir` gagal "gagal terhubung ... fetch failed" | DNS ISP memblokir domain (resolve ke IP yang menolak koneksi). Semua permintaan modul ini lewat `_inti/jaringan.js` (`fetchAman`): resolve via DoH `dns.google` → `cloudflare-dns.com`, sambung langsung ke IP hasil DoH, cadangan `fetch` biasa. Kalau DoH ikut diblokir, pesan galat menyebut `DoH: ...` dan `langsung: ...`; §9.13 |
| `.kodenuklir` (alias `.nhentai`) gagal / tidak mengirim PDF | `nhentai/index.js`; wajib `.nsfw` aktif untuk grup/chat itu (`core.nsfwAktif(jid)`) dan env `NHENTAI_API_KEY`; API v2 `/api/v2/galleries/{id}` + `/api/v2/cdn`; halaman diubah JPEG lewat ffmpeg (`scale` maks 1400 px) lalu dirangkai `buildPdf`; ditolak bila memuat tag `booru_exclude_tag`; §9.13 |
| Video Pinterest gagal | log `📌 yt-dlp gagal ...` lalu `⚠️ Ambil langsung gagal ...`; cek `yt-dlp -U`, `gallery-dl`, dan `fetchPinterestPinPage`/`extractPinVideoUrl` bila Pinterest mengubah halaman |
| Cookie/API terasa tidak jalan (IG/FB/X/Nico minta login, `.sauce`, Pixiv R-18, `.ai`, `.fx` harga asli, `.danbooru`/`.gelbooru`/`.kodenuklir`) | `node cek-cookies.js` → baca temuan (termasuk `DANBOORU_*`, `GELBOORU_*`, `NHENTAI_API_KEY`); `--fix` merapikan cookie; `--live` tes SauceNAO/Pixiv/Ollama, Danbooru/Gelbooru/nhentai (lewat `fetchAman` DoH seperti modul aslinya), plus Gemini bila env `AI_API_PROVIDER=gemini`, dan sumber forex (env `FX_API` = yahoo/twelvedata, `FX_API_KEY`) bila `fx_harga = asli`; kunci API sekarang dari env `start.bat`/`start.sh` (§7.2) |
| `⚠️ pengaturan.ini: kunci API berikut sudah dipindah ke start.bat/start.sh (env) dan diabaikan: ...` | normal setelah update: baris API lama di `pengaturan.ini` tidak dibaca lagi. Pindahkan nilainya ke env `start.bat`/`start.sh` (atau nama env yang sama di `start.sh`), lalu restart; baris lama boleh dihapus (tidak wajib) |
| `⚠️ env <NAMA> ...` saat start | nilai env API tidak sah (URL salah, pilihan bukan `openai`/`gemini` atau `yahoo`/`twelvedata`, `ya`/`tidak` salah); bot memakai nilai bawaan. Kunci rahasia (`*_KEY`) tidak pernah dicetak |
| `.sauce` | `_inti/unduh.js` (`sauceNaoSearch`, `traceMoeSearch`); `SAUCENAO_API_KEY` |
| `.hd` / `.rembg` gagal atau "belum tersedia" | `hd/index.js`, `rembg/index.js`; program lokal tidak ditemukan (`cariProgram`) **dan** API cadangan kosong; cek `tools/waifu2x/` (butuh `waifu2x-ncnn-vulkan.exe` + folder model), `pip install "rembg[cli]" onnxruntime`, env `HD_API_*`/`REMBG_API_*`; §7.2 |
| `.ai` / `.hd` / `.rembg` / `.translate` (AI) / `.perbaiki` menolak "Jatah ... habis" atau "ditutup untuk member" | normal bila jatah harian terpakai / `limit_*_harian = 0`; `_inti/limitharian.js` + `limit_harian.json` (hapus file = hitungan kembali 0, tanggal hari ini); batas di `[limit]` `pengaturan.ini` (restart untuk berlaku); owner tanpa batas; `.translate` AI tetap jatuh ke translate biasa saat jatah habis; §9.13 |
| Ingin mematikan jatah harian untuk semua orang | set `limit_harian_aktif = tidak` di `[limit]` `pengaturan.ini` lalu restart: `.ai` `.hd` `.rembg` `.translate` (AI) `.perbaiki` bebas untuk semua member dan `limit_harian.json` tidak disentuh; `.info` menampilkan `DIMATIKAN`; §9.13 |
| Jatah `.ai`/`.hd`/`.rembg`/`.translate` (AI)/`.perbaiki` berkurang padahal gagal | seharusnya tidak: semua jalur gagal memanggil `limit.kembalikan(token)` di blok `finally`; kalau bot mati setelah `ambil()` dan sebelum kirim, jatah memang hilang (diterima, §9.13). Cek log `⚠️ limit_harian.json gagal disimpan` |
| `.hd` / `.rembg` / `.ai` / `.perbaiki` minta `.daftar` | disengaja: keempatnya butuh akun pemain (`api.playerSelf`) sebagai kunci jatah (`.translate` AI juga, tetapi tetap bisa translate biasa tanpa `.daftar`) |
| Jatah reset jam 07.00 bukan 00.00 | mesin bot berjalan di zona UTC (umum di server Linux); set `TZ=Asia/Jakarta` di `start.sh`, atau ubah jam sistem |
| `.ai` gagal / tidak membalas | `ai/index.js`; Ollama harus hidup di `127.0.0.1:11434` atau isi env `AI_API_PROVIDER`/`AI_API_URL`/`AI_API_KEY`/`AI_API_MODEL`/`AI_API_GAMBAR`; hanya 1 proses AI global; jatah harian dikembalikan bila gagal |
| `.translate` langsung biasa tanpa pilihan, atau gagal | normal bila jatah habis/0, belum `.daftar`, atau AI tidak disiapkan; gagal biasa = cek internet, log `❌ .translate biasa gagal` (endpoint Google tidak resmi bisa membatasi); AI gagal = log `⚠️ .translate AI gagal`; `translate/index.js`; §9.13 |
| `.perbaiki` ditolak / gagal / tidak membalas | `perbaiki/index.js`; wajib `.daftar` (`NEED_DAFTAR`); AI belum disiapkan (tanpa Ollama dan API cadangan kosong) = `❌ AI belum disiapkan`; jatah habis/0 = `limit.teksHabis` (batas `limit_perbaiki_harian`); teks > `perbaiki_maks_karakter` ditolak; AI sibuk/gagal = jatah tidak berkurang; log `⚠️ .perbaiki AI gagal` / `✍️ .perbaiki via=…`; §9.13 |
| AFK tidak muncul/tidak dicabut | `_inti/afk.js` (`afkOnMessage`), `handle()` langkah 3; `afk.json`; balasan muncul saat orang AFK ditag atau pesannya di-reply |
| Sambutan member baru | `_inti/grup.js` (`welcomeMembers`); event di `start()`; `.sambutmember` di `grup/index.js`; gambar: `_inti/kartusambut.js`; latar `sambutmember.jpg`/`.png` (tidak ada = kartu bawaan); nama di kartu: `namaMember` (`_inti/grup.js`); log `⚠️ Sambutan: kartu gambar gagal` |
| `.antilink` tidak menghapus | `_inti/keamanan.js` (`antilinkGuard`, `hasLink`, `commandWithAllowedLink`/`LINK_CMDS`); `handle()` langkah 4 mengirim `cmd` yang sudah diterjemahkan alias; bot harus admin grup. Perintah resmi pembawa link (`LINK_CMDS`: `.dl`, `.dla`, `.play`, `.spotify`, `.ig`, `.yt`, `.tt`, `.fb`, `.x`, `.nnd`, `.pin`, `.pixiv`, `.danbooru`, `.gelbooru`, `.tg`, `.tambahkegrup` khusus link `chat.whatsapp.com`) tidak dihapus bila pesan memuat `https?://`; pesan bukan perintah (mis. `.situs.com`) dan perintah lain tetap dihapus. Deteksi ketat: semua domain ber-TLD (`j.co`, `bit.ly/abc`), skema apa pun, `www.`, penyamaran `[dot]`/`(.)`; nama file umum (`data.json`, `sticker.webp`) dikecualikan |
| `.bungkam` tidak menghapus pesan orangnya | `bungkamGuard` (`_inti/keamanan.js`, dipanggil `handle()` langkah 4); bot harus admin grup; orang itu harus ada di `config.json: bungkam[<grup>]` (`.listbungkam`), cocok lewat nomor **atau** LID (`senderIds`); admin/owner/bot sendiri dilewati; galat `getMeta` = tidak menghapus (fail-open), log `⚠️ .bungkam: …`; log `🤐 .bungkam: pesan dari … dihapus`; §9.13 |
| `.antispam` tidak memperingatkan/mengeluarkan | `antispamGuard` (`_inti/keamanan.js`); grup harus ada di `config.json: antiSpam`; pesan harus identik (`kunciPesan`: teks dinormalisasi, atau hash file stiker/gambar/video/audio) dan > `antispam_batas_sama` dalam `antispam_jendela_detik`; admin/owner/`fromMe`/reaksi tidak dihitung; pesan ber-link di grup `.antilink` dihapus antilink lebih dulu (tidak sampai antispam); kick butuh bot admin (bukan admin → log `⚠️ .antispam: … bot bukan admin grup`, pemberitahuan 1×/5 menit); state di memori (`spamState`), hilang saat restart; log `🚨 .antispam: peringatan` / `🚪 .antispam: … dikeluarkan`; §9.13 |
| `.antispam` di chat pribadi tidak bereaksi / tidak memblokir | `antispamGuard` dipanggil juga di cabang chat pribadi `handle()` (setelah gerbang whitelist & AFK, aktif hanya bila `config.json: antiSpamPribadi === true`; hanya owner yang bisa `.antispam on/off`); mekanisme sama dengan grup, hukuman **blokir kontak** (`sock.updateBlockStatus`), target diutamakan nomor `@s.whatsapp.net` (fallback `idBlokir` → jid LID apa adanya); owner/`fromMe` dikecualikan; `.antispam off` tidak membuka blokir yang sudah terjadi; galat blokir → `❌ .antispam: gagal memblokir …` + pemberitahuan ke owner 1×/5 menit; log `🚫 .antispam: … diblokir karena spam di chat pribadi`; §9.13 |
| `.setppbot` gagal | `cmd_setppbot` (`sistem/index.js`); owner saja; hanya gambar (video ditolak); `persegiTengah` memotong dari tengah (jimp, format tak terbaca jimp dikirim apa adanya ke Baileys); log `❌ .setppbot: …`; §9.13 |
| `.antitlp` tidak menolak telepon | `antiTeleponOnCall`; event `call` di `start()`; `config.json: antiTelepon` |
| Blacklist / whitelist / mode privat | `isBlacklisted` (dicek di `start()`, paling awal); `privateBot` dicek di awal `handle()` (whitelist tidak berpengaruh saat aktif); `.whitelist` lewat `whitelist.allowed` (`_inti/keamanan.js`) setelah `ctx` dibangun, hanya chat pribadi non-owner; kedua daftar saling mengunci (`.unwhitelist` sebelum `.blacklist`, `.unblacklist` sebelum `.whitelist`); §9.14 |
| Chat pribadi tidak dibalas padahal bot hidup | cek `.listwhitelist`: kalau status **aktif**, hanya owner + nomor terdaftar yang dibalas (non-terdaftar sengaja didiamkan). Matikan dengan `.whitelist off`, atau cek `.privatebot` |
| Taruhan hilang setelah `.privatebot on` / saat mode privat menyala | seharusnya tidak terjadi lagi: `.privatebot on` memanggil `abortPrivateGames()` → `abortPrivate()` tiap game (`.suit`, `.ttt`, `.bj`, `.fc`) membatalkan dan me-refund, dan timeout tiap game juga membatalkan (bukan menghukum kalah) bila `privateMode()` true. Kalau masih hangus, cek game itu punya `abortPrivate` dan memakai `api.privateMode?.()` di timeout-nya; §9.15 |
| `.listgrup` / `.aktif` / `.nonaktif` / `.keluardarigrup` | `daftargrup/index.js` (owner asli, chat pribadi owner; nomor merujuk daftar terakhir dari `.listgrup`/`.aktif`/`.listbc`). `.keluardarigrup <nomor>` memanggil `sock.groupLeave`; grup yang masih `.aktif` tetap ada di `config.json` dan tetap tampil di daftar (✅, ditandai bot sudah keluar) sampai di-`.nonaktif`; game berjalan dibatalkan lewat `abortGroupGames`; log `🚪 Bot keluar dari grup … lewat chat pribadi oleh …`; §9.13 |
| Taruhan hilang setelah grup di-`.nonaktif` | seharusnya tidak terjadi: kedua jalur `.nonaktif` memanggil `abortGroupGames(jid)` → `abortGroup(jid)` (`.suit`, `.ttt`, `.bj`, `.balap`, `.fc`) membatalkan dan me-refund, log `🛑 N permainan dibatalkan karena grup dinonaktifkan`. Kalau masih hangus, cek game itu punya `abortGroup` dan memakai `api.groupOff?.(jid)` di timeout-nya; §9.15 |
| Bot lambat / "antrean ke-N" / "penyimpanan penuh" | `submit` di `handle()`; `_inti/infra.js` (`queue`, `runQueue`, `ensureDiskRoom`); batas `antrean_maks`, `proses_bersamaan_maks`, `tmp_maks_gb` |
| Mengubah batas tapi bot tidak berubah / `⚠️ pengaturan.ini ...` | matikan lalu jalankan ulang; baca peringatan di terminal; cek baris `⚙️ pengaturan.ini dimuat`; RAM/CPU hanya lewat `batas-ram.ps1` |
| `pengaturan.ini` hilang / baru clone | normal: disalin otomatis dari `pengaturan.contoh.ini`; kalau contoh juga hilang, memakai `DEFS` |
| `⚠️ pengaturan.ini tidak memuat kunci ...` | ada batas baru di `pengaturan.contoh.ini`; salin barisnya ke `pengaturan.ini`, restart |
| Ingin tahu batas aktif | `.info` (rinci + daftar yang diubah) atau `.ping` (ringkas + status file) |
| Video "terlalu besar" / unduhan dibatalkan | `video_maks_mb` / `audio_maks_mb` / `foto_maks_mb` (juga dipakai `--max-filesize` yt-dlp) |
| `.del` tidak menghapus / galat | `unduh/index.js` `cmd_del`; pesan orang lain butuh bot admin grup; log `🗑️ .del oleh` / `❌ .del:`; §9.5 |
| `.crop` gagal | `crop/index.js` (`parseRatio`, `cropFilter`); `ffmpeg` di PATH; hanya gambar, rasio 1:5 s.d. 5:1 |
| Alias tidak jalan / `⚠️ Alias ...` | tabel `PERINTAH` di `modul/_inti/alias.js`; §9.16 |
| Fitur status tidak jalan | `status/index.js` (`onStatus`, `proses`, `phoneOf`); `.menu status`; log `👁️ Status dilihat` / `❤️ Status direaksi` / `📥 Status … dikirim` / `⚠️ Gagal …` (reaksi: `⚠️ Gagal bereaksi ke status`); §9.8 |
| `.slot`, `.tobat`, bansos | `judi/index.js` + `_inti/slot.js`, `taruhan.js`, `balasan.js` |
| `.settingslot` tidak dibalas / mode tidak berubah | harus owner (non-owner sengaja diabaikan); `slotMode`/`slotRtp` di `config.json`; `cmdSettingSlot` |
| `.slot` tidak membalas saat beruntun | normal: `slotBusy` + cooldown `SLOT_COOLDOWN_MS` |
| Animasi `.slot` tidak jalan | normal bila animasi serentak sudah 4 atau sedang shutdown; bila edit gagal, log `⚠️ .slot gagal edit` (`slotPlay`) |
| Baris `🔥 Streak Daily` tidak ada / 0 di `.profile` | tidak ada: pemain sudahmati atau modul `wallet` gagal dimuat; 0: belum pernah klaim atau sudah > 48 jam; `profileLine` di `wallet/index.js`; §9.13 |
| Gambar `.profile` tidak muncul (hanya teks) / tata letak aneh | `akun/kartu.js` + `profileCardData` (`akun/index.js`); log `⚠️ .profile: kartu gambar gagal`; cek `npm install` (`sharp`, `opentype.js`), `aset/font/`, `aset/ikon/`; emoji sengaja tidak digambar (muncul di caption bila perlu); §9.38 |
| `.daftar`, profil, `.setbio`, `.setnama`, `.setgender`, `.deluser`, `.resetall` | `akun/index.js` + `_inti/pemain.js`, `takdir.js` (`registerPlayer`), `balasan.js` (`finishGenderChange` untuk `.setgender`; `.setnama` mengisi `namaCustom = true`); `.deluser` menghapus target (reply/tag/nomor) dari semua file pemain + membatalkan game; `.resetall` khusus `realOwner`, menghapus semua pemain tanpa menyentuh `config.json`/`ai_config.json`/`status.json`; §9.13 |
| `.medali`, medali hilang/tidak muncul, rahasia terlihat | `medali/index.js`; `medali.json`; `sync(key)` mengecek medali dinamis dan memakai `pasangPersis` sehingga tingkat dihitung ulang persis dari data terkini (bisa turun/hilang; mis. Pure Jabar Bloodline ikut `totalSpin`, Old Money ikut tabungan bank, Sultan ikut wallet, Pendaki Level ikut level, Streak Warrior ikut streak; `pasang` menolak tier 0); `catat(key, event)` dipanggil wallet (redeem, transfer), judi (tobat), fx, inves, gacha, balap (Luck Catcher/Saksi Keajaiban); admin dicek `onAny` tiap 5 menit per pemain+grup; daftar belum didapat hanya untuk owner; §9.18 |
| `.rpg adu`, `.rpg jual`, atau `.toprpg` | `rpg/index.js` (`simulasiAdu`, `mesinTempur` opsi `ikonMusuh: '🧸'`, `aduFrame`, `teksHasilAdu`, `cmdTopRpg`, `powerRpg`, `cmdJual`/`rpgGo`); `.rpg jual` memakai `rpg_harga_jual_coin` (bawaan Rp2.000/🪙) dan menolak bila wallet penuh; `.toprpg wallet` = RPG Coin (`rec.koin`); §9.17, §9.18, §9.22, §9.23 |
| `.sourcecode` tidak muncul / bukan tautan repo | `hiburan/index.js` (`cmd_sourcecode`, konstanta URL GitHub); harus ada di menu `lainnya`; §9.13 |
| `.wallet .daily .transferwallet .redeem .daget .buatdaget .top*` | `wallet/index.js` + `_inti/pemain.js`; `.wallet` juga memanggil `bankSettle` dan menampilkan `bankWalletBlock` (tabungan, deposito, tagihan pinjaman bank); `.redeem` dan `.daget` memakai `data_redeem.json` yang sama (kode dari `.setredeem` owner atau `.buatdaget` pemain; tersimpan permanen lintas restart termasuk kuota dan daftar pengklaim; `used` = key pemain yang sudah mengklaim); `.buatdaget` memotong `jumlah × kuota` dari wallet pembuat di muka setelah konfirmasi (gameAsk tipe `daget`) dan menolak pemain meninggal; `.batalkandaget`/`.batalkanredeem` menghapus kode lewat `data_redeem.json` (`jenis` `daget`/`redeem`); §9.13, §9.31, §9.32 |
| `.copet` ditolak / selalu gagal / jeda terasa salah | `wallet/index.js` `cmdCopet`; wajib `.daftar` untuk pencopet dan target, keduanya hidup, bukan diri sendiri; jeda `copet_cooldown_jam` berlaku setelah setiap aksi **berhasil maupun gagal** dan diingat di `dataplayerjudol.json: copetTerakhir` (restart tidak mereset; `.resetakun` mereset); korban dengan wallet Rp0 ditolak tanpa memakai jeda; kalau wallet pencopet hampir penuh (`WALLET_MAX`) jumlah dipotong sebesar ruang yang ada; peluang/persen/jeda dari `[copet]` (restart untuk berlaku); §9.29 |
| Streak `.daily` selalu kembali ke 1 / XP tidak masuk | `dailyClaim` (`wallet/index.js`); `daily` + `dailyStreak` di `dataplayerjudol.json` (harus ada di `judolLoad`); XP butuh modul `level`; §9.13 |
| `.pinjol`, `.bayarpinjol` | `pinjol/index.js` + `_inti/pinjol.js`; limit per level `PINJOL_LIMITS` (11 tingkat, Rp50.000 s.d. Rp100.000.000) dan batas total `PINJOL_TOTAL_MAX`; menu menyebut limit tertinggi |
| `.bank` (tabungan/deposito/pinjaman bank) tidak membalas / hasil aneh | `bank/index.js` + `_inti/bank.js`; satu perintah `.bank` dengan subperintah `info` (bawaan), `simpan`, `tarik`, `deposito`, `cair`, `pinjam`, `bayar`; data di `dataplayerjudol.json: bank` (dibersihkan `bankClean`); tabungan bunga 0,05%/hari (batas `bank_tabungan_maks`, min setor Rp10.000, reset `tabunganSejak` saat saldo 0); deposito terkunci sampai jatuh tempo (hanya satu aktif, min Rp50.000, maks `bank_deposito_maks`, tenor 7/30 hari, bunga total 1%/5%), cair manual `.bank cair`; cair lebih awal lewat `.bank cair paksa` (bunga hangus, denda 5% pokok, `depoBlokir` 7 hari sehingga `.bank deposito` ditolak); pencairan masuk wallet dan ditolak bila wallet + dana > `WALLET_MAX` (deposito tetap utuh), guard serupa di `tarik`/`pinjam`; pinjaman bank satu aktif (harus lunas dulu), admin 2% di muka, bunga 0,5%/hari flat dari pokok mentok di hari ke-30, tempo 7 hari, auto-debet sekali setelah jatuh tempo tanpa blacklist/blokir transfer, level naik/turun saat lunas (maks 5/min 1); pemain `sudahmati` tidak bisa menabung/deposito/pinjam/bayar tetapi tetap bisa tarik/cair; `.bank` memanggil `pinjolSettle` juga; §9.13 |
| `.vasektomi .jualorgan .revive` | `takdir/index.js` + `_inti/takdir.js`; `.jualorgan` saat `jualorgan_aktif = tidak` dibalas `ORGAN_TUTUP_TEXT`; peluang bertahan hidup dari `jualorgan_peluang` (bawaan 5%, `0` = selalu meninggal, `100` = selalu selamat) dan hadiah dari `jualorgan_hadiah` (bawaan Rp50.000.000) lewat `organPeluang()`/`organHadiah()`; `organResolve` mengembalikan `hadiah` untuk balasan `balasan.js`; §9.13 |
| Taruhan hilang/ganda setelah bot mati | `_inti/taruhan.js` (`wager.recover()` jalan saat dimuat) + `taruhan.json` |
| `.fc @user` / bertaruh ditolak, atau hanya lempar koin biasa | `hiburan/taruhanfc.js` (`parse`, `challenge`, `accept`); hanya grup; gratis = tag tanpa nominal (tanpa `.daftar`); bertaruh = kedua pemain `.daftar`, lawan lewat tag/reply/nomor; §9.13 |
| `.fc` tantangan "masih punya tantangan" / taruhan penantang terkunci lama | `taruhanfc.js`: satu tantangan per orang (`byUser`, `sedangMain`, dicek ulang setelah jeda peringatan bansos); sesi hanya bisa hangus lewat `arm` (60 dtk, diperpanjang sekali bila lawan menjawab peringatan bansos, `s.diperpanjang`); penantang bisa `.fc batal` kapan saja; §9.13 |
| Animasi `.fc` tidak jalan / `.fc` langsung hasil | normal bila animasi serentak sudah 4 atau bot sedang shutdown; edit gagal → hasil final dikirim sebagai balasan baru + log `⚠️ .fc gagal edit animasi` / `⚠️ .fc gagal edit hasil akhir`; helper `koinanim.js` (`play`); §9.13 |
| `.bansos` ditolak / nominal beda dengan pengumuman | `wallet/index.js` (`cmdBansos`, `fmtBansosWait`); cooldown `bansos_cooldown_hari` (bawaan 7) disimpan di `dataplayerjudol.json: bansosKlaim`; nominal masuk `bansos_klaim_nominal` vs pengumuman `bansos_diumumkan`; ditolak bila tercatat main slot (`bansos: true`) atau sudahmati; §9.13 |
| `.kiss` / `.pat` / `.colek` belum aktif, GIF kosong, atau "back" ditolak | `iseng/index.js`; nyalakan per grup dengan `.iseng on` (admin/owner, `config.json: isengGroups`); GIF: `iseng_gif_sumber` (`api`/`lokal`, lokal di `aset/gif/<aksi>/`), sumber lain jadi cadangan; "back" hanya oleh target, harus reply pesan bot dengan aksi sama, sekali pakai, batas `iseng_back_menit`; jeda `iseng_cooldown_detik`; log `⚠️ iseng: GIF … gagal`; §9.13 |
| `.balap` tidak membuka/menolak taruhan | `balap/index.js` (`run`, `placeBet`); hanya grup; pemain harus `.daftar`, hidup, tidak sedang taruhan game lain (`wager.enter`); jendela 60 dtk |
| Hasil `.balap` tanpa animasi / taruhan tidak cair | `playAnimation` (log `⚠️ balap gagal edit …`); bayar di `closeRace` sebelum animasi; log `🏇 balap … menang …` |
| `.gacha` tidak mengurangi saldo / koleksi hilang | `gacha/index.js` (`cmdGacha`) + `fumo.json` (rusak = dibuat ulang, lama jadi `fumo.json.rusak-…`) |
| Baris `🧸 Plushie` tidak muncul di `.profile` | belum ada yang dipajang, atau modul `gacha` gagal dimuat; sambungan `api.gacha.profileLine` di `akun/index.js` |
| `.suit .ttt .bj .tebak* .siapakahaku .math .family100 .deretangka` | `<nama>/index.js`; taruhan lewat `api.wager`; hadiah kuis lewat `api.quiz` |
| `.suit @user all` ditolak / jumlahnya aneh | `suit/index.js` `onChallenge`, blok `if (allIn)`: wallet 0 atau < Rp1.000, utang pinjol aktif, sudahmati, atau saldo lawan < wallet penantang = ditolak sebelum ada yang terkunci. `⚠️ Walletmu berubah ...` = saldo berubah selama peringatan bansos; ulangi perintah; §9.13 |
| `.bj all` / `.fc all` ditolak / jumlahnya aneh | `blackjack/index.js` (`allIn`, saldo dihitung setelah `pinjolSettle`, dicek ulang setelah peringatan bansos) dan `hiburan/taruhanfc.js` (`parse` → `allIn`, `challenge` menghitung seluruh wallet penantang, lawan wajib saldo ≥ itu, dicek ulang setelah peringatan; `accept` menolak bila pemain sedang bekerja); §9.34 |
| `.roll .choose .calc .time .hash .base64` tidak merespons / hasil aneh | `utilitas/index.js` (`HANDLERS`, `run`). `.calc` menolak angka bergaya ribuan (`1.000`) dan perkalian implisit (`2(3+4)`) dengan sengaja; `.time` memakai `Intl` (zona tetap, bukan jam mesin); `.base64 decode` menolak data biner dan, di grup `.antilink`, hasil berisi link; §9.13 |
| `.cpns` tidak menanggapi huruf jawaban / soal aneh / log `⚠️ cpns: … dilewati` | `cpns/index.js` (`onText`, `parseBank`, `layout`); soal di `cpns/soal-twk.js`/`soal-tiu.js`/`soal-tkp.js` (format di kepala berkas; lima pilihan + baris `=<huruf>`, pemisah `###`); orang yang sudah salah tidak bisa menjawab lagi di soal itu; hanya grup; §9.13 |
| `.alkitab` gagal / "Sumber Alkitab sedang sibuk" / ayat tidak ditemukan | `alkitab/index.js`; API bolls.life lewat `_inti/jaringan.js` (DoH); HTTP 429 terjadi bila permintaan terlalu rapat → permintaan diantrekan (`JEDA_API_MS` 500 ms) + diulang hingga 3× (menghormati `Retry-After` maks 5 dtk); daftar kitab 24 jam & pasal 60 menit di-cache di memori; detail galat di log `❌ .alkitab gagal`; §9.13 |
| `.alquran` gagal / "Sumber Al-Qur'an sedang sibuk" / surah atau ayat tidak ditemukan | `alquran/index.js`; API equran.id v2 (`/surat`, `/surat/{nomor}`, `/tafsir/{nomor}`) + `POST /api/vector` untuk `.alquran cari` lewat `_inti/jaringan.js` (DoH, POST ber-body); antrean `JEDA_API_MS` 350 ms + ulang hingga 3× untuk 429/5xx/timeout (vector API membatasi 30 permintaan/menit); cache daftar 24 jam, surah 60 menit (maks 30), tafsir 60 menit (maks 5), cari 10 menit (maks 20); nama surah lewat `normSurah` + alias resmi/umum (nomor 1–114); detail galat di log `❌ .alquran gagal`; §9.13 |
| `.level`, XP | `level/index.js` (`onAny`) + `user.json` |
| `.aset` tidak membalas / harga aneh / data hilang | `aset/index.js` + `aset.json`; harga lazy sesuai `aset_langkah_menit`, tren/vol per jenis di `ASSETS`; jual beli butuh `.daftar` (arwah hanya jual); hook hapus/reset pemain; §9.34 |
| `.kondisi` / `.toko` / `.makan` / `.minum` tidak jalan, bar tidak turun, peringatan tidak muncul | `kebutuhan/index.js` + `kebutuhan.json`; kelimanya wajib `.daftar` (belum terdaftar = `NEED_DAFTAR`); tukang parkir `.toko` (`tukangParkir`, log `🅿️ .toko <key>: tukang parkir memotong/membiarkan`) diatur `toko_parkir_peluang`/`toko_parkir_biaya` di `[kebutuhan]` (restart untuk berlaku; arwah tidak dikenai); bar turun linear sesuai `lapar_durasi_jam`/`haus_durasi_jam`; peringatan hanya di grup saat pengguna chat (hook `onAny`) dengan jeda `kondisi_peringatan_jeda_menit`; `.revive` berhasil memanggil `core.kebutuhanReset`; item ada di `ITEM`; §9.34 |
| `.kerja` ditolak / upah tidak masuk / bisa judi saat kerja | `kerja/index.js` + `kerja.json`; mulai hanya `kerja_jam_mulai`–`kerja_jam_selesai` jam lokal bot; timer + `selesaikan` saat restart; guard `handle()` memblokir `.copet .slot .bj .suit .ttt .balap`, `taruhanfc.js` memblokir `.fc` bertaruh; §9.34 |
| `.inves`, `.cekkoin`, `.fx` | `inves/index.js`, `fx/index.js` + `inves.json`, `fx.json` |
| Harga inves aneh / koin hilang | `inves/index.js`: `stepFactor`, `migrate` (sekali saat dimuat; log `koin dimigrasi ke model v2`), field `v: 2` |
| Notifikasi SL/TP/likuidasi fx tak terkirim | `fx/index.js` `tick()` (butuh `api.getSock()`, `NOTIFY=true`); posisi `notified` tidak dikirim ulang |
| Gambar `.cekfx` tidak muncul (hanya teks) / tampilan aneh | `fx/kartu.js` + `gambarPasar`/`candlesOf` (`fx/index.js`); log `⚠️ .cekfx: gambar gagal`; cek `npm install` (`sharp`, `opentype.js`), `aset/font/`; §9.39 |
| `.fx` bilang pasar tutup | mode gameplay: normal Sabtu–Minggu WIB (`isWeekend`) |
| `.fx` "harga asli tidak tersedia" | pasar asli tutup, atau API gagal/jatah habis: galat sumber dicatat `⚠️ fx harga …`, jatah habis dicatat `⚠️ fx: jatah harian API (...) habis, lanjut besok`; `fx/harga.js`; §9.12 |
| `.siapakahaku` jawaban benar tidak diterima / soal aneh | `siapakahaku/index.js` (`onText`, `accepted`); jawaban dan alias di `siapakahaku/soal.js` (restart setelah mengubah); §9.13 |
| `.tebakastronomi` / `.tebakanatomi` / `.tebakpribahasa` / `.tebakhewan` / `.tebaktouhou` soal aneh, jawaban benar ditolak, atau soal tidak muncul | `<nama>/soal.js` (format di kepala berkas; restart setelah mengubah) dibaca `bacaBank` di `_inti/kuisbank.js`; baris yang formatnya salah dilewati **tanpa log**, jadi cek jumlah soal di README (bagian "Jumlah soal tiap kuis") atau hitung `bacaBank(...).length`; pencocokan jawaban = `norm` pada seluruh pesan (`onText`); §9.13 |
| `.tebakangka` tidak merespons angka | `tebakangka/index.js` `onText` (hanya grup; game hilang saat restart) |
| Menu salah/kosong/urutan | `menus`/`menuOrder`/`menuGroup` di modul terkait; `buildMenu*` + `MENU_ALIASES` di `virgobot.js` |
| `.bc` tidak terkirim / grup terlewat | `announcement/index.js`; grup harus `.aktif` **dan** ada di `.listbc`; ditolak selama `.privatebot` aktif; §9.13 |
| `.ping`, `.info` | `sistem/index.js` + `_inti/sistem.js`; gambar `.ping`: `sistem/kartu.js` |
| `.donasi` gambarnya tidak muncul | `hiburan/index.js` (`cmd_donasi`); taruh `qris.jpg`/`qris.png` di folder utama bot. `qris.jpg` pribadi diabaikan git; `qris.png` di repo cuma placeholder |
| Login/koneksi/QR/pairing/backup auth | `virgobot.js` bagian "Auth" dan "Koneksi" (`start`, `reconnectLoop`, `backupAuth`, `restoreAuthFromBackup`); pemulihan manual `restore-auth.js` |

### 8.2 Galat umum → artinya

| Pesan | Penyebab biasa |
|---|---|
| `ReferenceError: X is not defined` di file `_inti` | `X` milik file lain: pakai `core.X`, pastikan getter ada di `intiCore` |
| `TypeError: core.X is not a function` / `undefined` | getter `X` belum ada di `intiCore`, atau `X` tidak diekspor file asalnya (cek `return {...}` di akhir) |
| `Cannot read properties of undefined (reading 'existsSync')` (atau `readFileSync`, dst.) | modul fitur memakai `core.fs`, padahal `modApi.core` **tidak membuka `fs`**. Modul fitur me-`require('fs')` sendiri di baris atas (contoh: `stiker/`, `unduh/`, `sistem/`); `core.fs` hanya ada untuk file `_inti` |
| `Cannot access 'X' before initialization` | kode saat-muat memakai nama dari file yang di-require lebih akhir (§6.1) |
| Nilai variabel tidak pernah berubah | `let` di-destructure (salinan basi): pakai getter (§6.2 butir 3) |
| `❌ Modul X gagal dimuat, dilewati` | galat di modul itu; baca pesan setelahnya; perintahnya hilang dari menu |
| `⚠️ Modul X: perintah .y bentrok` | dua modul mendaftarkan perintah sama (mis. sisa file lama di `modul/`) |
| `Command failed` saat unduh | `yt-dlp`/`gallery-dl`/`ffmpeg` tidak ada di PATH atau kedaluwarsa |
| `Bot sudah berjalan (PID …)` | hapus `bot.lock` bila yakin tidak ada instance lain |

### 8.3 Pola log

`⚙️ pengaturan.ini dimuat` (+ `📝 ... dibuat otomatis dari contoh`, `⚠️ pengaturan.ini ...`, `⚠️ env <NAMA> ...`) · `🧩 Modul dimuat` (**harus 60 baris**, satu per folder modul) · `🔀 Alias perintah aktif: N` (sekarang 222) · `🔎 Pixiv API p…` · `🤖 Dibuang N hasil AI …` · `🎲 Pixiv campuran: N SFW, M R-18` · `🔞 NSFW grup diaktifkan/dimatikan` · `🛡️ NSFW bawaan bot diaktifkan/dimatikan` · `🖼️ .danbooru/.gelbooru …` · `✅ .danbooru/.gelbooru #id terkirim` · `🔞 .kodenuklir <kode> untuk …` · `✅ .kodenuklir <kode> (N hlm, X MB) terkirim` · `📩 .cmd dari …` · `🏛️ .bansos …` · `🏦 .bank simpan/tarik/deposito/cair/cair paksa/pinjam/bayar …` / `🏦 bank <key>: auto-debet …` · `😘 iseng …` / `😘 .iseng on/off di …` · `⚠️ iseng: GIF … gagal` · `💝 .donasi dari …` · `🔒 Mode privat` · `🔐 Whitelist: chat pribadi dari … diabaikan` · `🔐 .whitelist on/off` / `🔐 .whitelist oleh …` · `🔒 N permainan dibatalkan karena …` · `🚪 Bot keluar dari grup <gid> (<nama>) lewat chat pribadi oleh …` · `🗑️ .deluser <key> (<nama>) oleh …` · `♻️ .resetall oleh …: N pemain, M data judol dihapus` · `🎟️ .ai/.hd/.rembg jatah habis (…)` · `✍️ .perbaiki via=…` / `⚠️ .perbaiki AI gagal` · `🚫 …blacklist` · `📋 Antrean ke-N` · `📋 … ditolak: antrean penuh` · `💾 … penyimpanan penuh` · `💤 Balasan AFK` · `🔗 .antilink` · `🚨 .antispam: peringatan` / `🚪 .antispam: … dikeluarkan` / `🚫 .antispam: … diblokir karena spam di chat pribadi` / `🚨 .antispam ${on/off} di …` / `🚨 .antispam chat pribadi ${on/off} oleh …` · `📵 … ditolak` · `✂️ Video … dipotong` · `♻️ Taruhan crash dipulihkan` · `🎁 .daily … streak … (+N XP)` · `⭐ level up …` · `⚠️ limaribu.mp4 tidak terkirim` · `⚠️ Modul X (onText/onAny/flush/abortPrivate)` galat hook · `❌ .alkitab gagal` · `❌ .alquran gagal` · `🎞️ Ugoira <id>: N frame (ms) jadi video` · `⚠️ .pixiv link ugoira <id> gagal` · `📦 .tgzip ZIP <pack> dari …` / `✅ .tgzip ZIP <pack>: N file, X MB (… dtk)` / `❌ .tgzip ZIP <pack> gagal: …` / `📥 .tg batch <n> <pack> dari … (fps fps)` / `📦 .tg <nama>: batch <n>/<total> (a-b dari N), pack "…"` / `🔄 .tg <nama>: N stiker selesai dikonversi...` / `📦 .tg <nama>: mengirim pack "…" (N stiker)` / `📨 .tg <nama>: pack terkirim (N stiker)` / `⚠️ .tg <nama>: pack gagal (…), kirim satu per satu` / `⚠️ .tg <nama> #<n>: gambar sama dengan stiker sebelumnya, dilewati` / `⚠️ .tg <nama> #<n>: .tgs (Lottie) belum didukung, dilewati` / `⚠️ .tg <nama> #<n>: hasil tidak punya frame animasi` / `✅ .tg <nama> batch <n>: N terkirim (pack|satuan), M gagal, K dilewati, J kembar (… dtk)` / `⚙️ .tgsetfps <n> oleh …` · `❌ … gagal` galat perintah.

---

## 9. Catatan per fitur

Catatan keputusan dan jebakan **per fitur** dipindah ke file sendiri: [`CATATAN-FITUR.md`](CATATAN-FITUR.md).

- **Semua rujukan `§9.x` di dokumen ini merujuk ke `CATATAN-FITUR.md`**, bukan ke bagian di file ini. Contoh: "§9.2" = bagian 9.2 di sana.
- **Isi `CATATAN-FITUR.md` adalah log perubahan**, ditulis saat perubahan itu dibuat. Angka, nama berkas/fungsi, dan hasil verifikasi di sana bisa sudah **basi**; kode dan dokumen ini yang berlaku (lihat disclaimer di kepala file itu).
- Sebelum mengubah sebuah fitur, baca bagiannya di sana (atau tabel fitur di §5 untuk melihat catatan mana yang terkait).
- Menemukan jebakan/keputusan baru? Tulis di `CATATAN-FITUR.md` (lihat "Cara menambah catatan baru" dan §9.13 "Catatan baru" di file itu). **Jangan** menaruh catatan fitur di file ini lagi.

---

## 10. Menambah / mengubah fitur

**Cara menambah**

- **Alias untuk perintah yang sudah ada:** tambahkan namanya di `PERINTAH` (`modul/_inti/alias.js`). Jangan didaftarkan di `cmds` modul. Alias kategori `.menu`: `KATEGORI` di file yang sama. Lihat §9.16.
- **Perintah baru:** salin `modul/_contoh/index.js` ke `modul/<nama>/index.js` (tanpa `_`), isi `cmds`, `run`, `menus`, `menuOrder`, restart. Tidak perlu menyentuh `virgobot.js`. Template `_contoh` memakai `direct: true`; hapus baris itu untuk gaya `playerCommand`.
- **Mesin yang dipakai ≥ 2 modul:** taruh di `_inti/` (pola §6.2), tambah getter di `intiCore` dan `modApi.core`.
- **Batas baru yang bisa disetel:** §7.1.
- **Game bertaruhan:** pakai `api.wager` (`enter` → `lock` → `pay`/`refund`), daftarkan `flush()` untuk refund saat shutdown, tolak `sudahmati`, panggil `warnJudi`. **Kuis berhadiah:** pakai `api.quiz` + `api.level`.
- **Data baru:** pakai `makeJsonStore`, tambah ke `.gitignore`, dan pertimbangkan `api.onUserDelete` agar `.deluser` ikut membersihkan.

**Checklist setelah mengubah apa pun**

1. `node --check` semua file:

   ```bash
   node --check virgobot.js && node --check baca-pengaturan.js \
     && for f in $(find modul -name '*.js'); do node --check "$f" || break; done
   ```

   PowerShell: `Get-ChildItem modul -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }`
2. Tidak ada identifier tak terdefinisi (khususnya `X` yang seharusnya `core.X`). Di **modul fitur**, `fs`/pustaka Node lain di-`require` langsung; `modApi.core` tidak membuka `fs` (§8.2).
3. Jalankan bot: log menunjukkan **60 baris `🧩 Modul dimuat`** (sesuai jumlah folder modul tanpa `_`) dan tanpa `❌`/`⚠️ Modul`.
4. Coba perintah yang disentuh di WhatsApp, termasuk jalur galat dan jalur grup vs pribadi.
5. Bila menyentuh `pengaturan.contoh.ini` atau `DEFS`: pastikan peringatan `⚠️ pengaturan.ini ...` tidak muncul pada file contoh bersih.

---

## 11. Hal janggal yang sudah diketahui

Jangan "diperbaiki" diam-diam tanpa diminta; laporkan atau tanyakan dulu.

- **`package.json` vs peluncur Windows:** `name` = `wa-virgobot`, `main` = `virgobot.js`, dan script `start` = `node virgobot.js`. `npm start` **tidak** memasang batas RAM/CPU Windows (itu hanya lewat `start.bat` → `batas-ram.ps1`); env `BOT_NUMBER`/`OWNER` tetap wajib. `version` (`1.5.91-alpha`) diisi manual supaya sama dengan `BOT_VERSION` dan badge README (§1 butir 14).
- **Versi menu**: diambil dari `BOT_VERSION` di `virgobot.js` (dipakai `buildMenu`, `buildMenuFull`, dan `.info`), bukan dari `package.json`; angkanya harus disamakan manual di tiga tempat (§1 butir 14).
- **Menu `.ragnamok`** bertuliskan "Spam nomor orang dengan stiker jomok" padahal perintahnya hanya membalas penolakan bercanda. Sengaja dibiarkan (§1 butir 2).
- **Ambang "semua spin menang" slot tidak seragam di komentar kode:** `virgobot.js` menulis ≥ ~320,5, `_inti/slot.js` menyebut seri hilang di ~320,51, dan `judi/index.js` memakai konstanta `SLOT_RTP_FULLWIN = 320.6`. Perilaku nyata mengikuti `slot.js` (tabel dijepit); seragamkan komentar bila menyentuh area ini.
- Nama perintah di log/pesan bisa berbeda dari yang diketik: semua alias tampil sebagai **perintah asli** (mis. `.ytmp4` → `.yt`, `.twitter` → `.x`).
- Beberapa kalimat bantuan menyebut alias secara manual, tidak lewat `aliasTeks` (§9.16).
- **Banyak modul mengekspor `_sim`** (mis. `announcement`, `utilitas`, `balap`, `gacha`, `cpns`, `fx`, `inves`, `suit`, `blackjack`, `tictactoe`, `level`, `math`, `family100`, `deretangka`, modul tebak-tebakan, `siapakahaku`, `tebakastronomi`/`tebakanatomi`/`tebakpribahasa`/`tebakhewan`/`tebaktouhou`, `tg`, dan `_inti/kuisbank.js` / `_inti/kuistebak.js`) sebagai kait uji untuk skrip simulasi di luar repo (repo tidak punya tes sendiri, lihat §0). Tidak dipakai kode di dalam repo. Jangan dihapus tanpa konfirmasi pemilik repo, karena skrip uji miliknya bisa bergantung padanya.
- **Atribusi pihak ketiga:** `refreshSessions` dan `cacheSent` (`_inti/infra.js`), wrapper `sock.sendMessage` dan opsi `makeWASocket` (`virgobot.js`) diadaptasi dari WAudioSticker (MIT). Stiker bersuara kini memakai API resmi Baileys 7.2.4 (`sound` pada `sendMessage` + `audioStickerMessage` bawaan), jadi patch protobuf field 134 manual, `computeAudioStreamingSidecar`, dan `relaySound` di `_inti/stiker.js` sudah dihapus; `THIRD_PARTY_NOTICES.md` menyimpan notice-nya sebagai riwayat. **Jangan hapus komentar atribusi yang tersisa maupun `THIRD_PARTY_NOTICES.md`**; kalau fungsinya dipindah atau ditulis ulang total, perbarui keduanya.
- **Lisensi proyek MIT:** `LICENSE` = MIT License. Jangan mengganti `LICENSE`, menghapus notice hak cipta, atau mengubah jenis lisensi tanpa keputusan tegas pemilik repo. Bagian yang diadaptasi dari proyek MIT lain tetap mencantumkan notice-nya di `THIRD_PARTY_NOTICES.md`.

---

## 12. Merawat dokumen ini

Perbarui `AGENTS.md` (dan `CATATAN-FITUR.md` untuk catatan per fitur) **dalam commit yang sama** dengan perubahan kodenya.

| Kalau kamu... | Perbarui |
|---|---|
| menambah/menghapus folder modul | §5 (tabel), jumlah modul di §0, §8.3, §10 |
| menambah getter/berkas di `_inti` | §6.3, §6.4 (dan §6.1 bila urutan `require` berubah; helper murni yang di-`require` langsung juga didaftar di daftar "file bukan pola `(core) =>`") |
| menambah kunci `pengaturan.ini` | §7.1 (tabel + jumlah 119), `pengaturan.contoh.ini`, `DEFS`/`DEFS_TEKS` |
| menambah kunci env API | §7.1/§7.2 (jumlah 27), `DEFS_ENV` di `baca-pengaturan.js`, `start.example.bat`, `start.example.sh` |
| menaikkan versi bot (setiap update) | `BOT_VERSION` di `virgobot.js`, `version` di `package.json`, badge versi `README.md`, keadaan di kepala `AGENTS.md` (§1 butir 14) |
| menambah kunci `config.json` | §7.2 (daftar kunci + catatan bila `loadConf()` tidak mengisi bawaannya), `README.md` §3 bila terlihat pengguna |
| menambah alias | cukup `modul/_inti/alias.js`; perbarui jumlah alias di §8.3 |
| mengubah metadata/script `package.json` | `package.json`, `package-lock.json`, `README.md` (instalasi/struktur), `AGENTS.md` §2/§11 |
| mengubah urutan pemrosesan di `handle()` | §3 |
| menemukan jebakan baru | `CATATAN-FITUR.md` (bagian `§9.x` yang sesuai; tulis di §9.13 bila belum ada) atau §8.2 (galat umum) |
| membuat bagian catatan fitur baru | daftar isi `CATATAN-FITUR.md`, plus rujukan `§9.x` di §5/§8.1 |
| menambah game bertaruhan / timer giliran | `abortGroup` (untuk `.nonaktif`) dan `abortPrivate` di modul itu (batalkan + refund) dan cek `api.privateMode?.()` di timeout; `CATATAN-FITUR.md` §9.15 |
| menambah file data | §2, §7.3, `.gitignore` |
| menambah/mengubah kredit atau lisensi pihak ketiga | `THIRD_PARTY_NOTICES.md`, bagian "Terima kasih" di `README.md`, `CATATAN-FITUR.md` §9 / §11 bila menyangkut fungsi tertentu |
| mengubah cara instalasi/pemakaian untuk pengguna | `README.md` (bukan dokumen ini) |
