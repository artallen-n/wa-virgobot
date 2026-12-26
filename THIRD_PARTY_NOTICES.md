# Pemberitahuan Pihak Ketiga

VirgoBot memuat bagian yang diadaptasi dari, atau mengacu ke, proyek open source berikut. Notice hak cipta dan lisensinya dicantumkan di sini sesuai ketentuan lisensi MIT.

## 1. WAudioSticker

- Sumber: https://github.com/t6mas/WAudioSticker (`node_engine/main.js`)
- Lisensi: MIT, Copyright (c) 2026 t6mas
- Bagian VirgoBot yang diadaptasi:
  - `refreshSessions` di `modul/_inti/infra.js`: logika cache per-JID, batas waktu, batas 32 peserta, dan jeda ulang.
  - Wrapper `sock.sendMessage` di `virgobot.js`: pola cek `hasMedia`, panggil `refreshSessions` sebelum kirim, lalu cache pesan terkirim.
  - `cacheSent` di `modul/_inti/infra.js`: cache pesan terkirim dengan batas 400 entri (buang yang paling lama), dipakai sebagai `getMessage` untuk retry.
  - Opsi `makeWASocket` di `virgobot.js`: nilai `keepAliveIntervalMs` 20000, `connectTimeoutMs` 45000, `defaultQueryTimeoutMs` 60000, `markOnlineOnConnect` false, dan `syncFullHistory` false mengacu ke konfigurasi WAudioSticker.
- Perbedaan di VirgoBot untuk `refreshSessions`: `assertSessions(jids, false)` dan TTL 5 menit. (Stiker bersuara kini dikirim lewat API resmi Baileys 7.2.4 dengan opsi `sound`; `computeAudioStreamingSidecar` dan `relaySound` sudah tidak ada di kode.)
- Tambahan VirgoBot (tidak ada di WAudioSticker): `shouldSyncHistoryMessage` kustom, yang mengizinkan sinkronisasi awal dan hanya menolak riwayat penuh.

```
MIT License

Copyright (c) 2026 t6mas

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 2. whatsapp-figurinhas-com-som (riwayat; tidak lagi dipakai di kode)

- Sumber: https://github.com/coelhobugado/whatsapp-figurinhas-com-som (`src/sound-sticker.ts`)
- Lisensi: MIT, Copyright (c) 2026 Gabriel Fonseca Silva
- Dulu dipakai sebagai referensi untuk (patch protobuf field 134 manual sudah dihapus setelah migrasi ke Baileys 7.2.4; notice tetap disimpan sebagai riwayat):
  - Struktur protokol stiker bersuara (Message → 134 → 1 → 26 → 26), yang di repo sumbernya didokumentasikan sebagai hasil rekayasa balik aplikasi WhatsApp.
  - Pendekatan menimpa `proto.Message.encode` dan `proto.Message.decode` Baileys untuk mengirim dan membaca envelope field 134, termasuk nama helper `fieldBytes` (dulu di `modul/_inti/stiker.js`; sudah dihapus).
  - Ide memvalidasi hash file terenkripsi (`fileEncSha256`) sebelum memakai `streamingSidecar` (sudah dihapus).
- Kode VirgoBot dulu ditulis sendiri (memakai `Reader`/`Writer` Baileys, bukan salinan kode sumber); `Reader`/`Writer` dan patch protobuf kini juga sudah tidak ada di kode. Dicantumkan karena pendekatannya dulu mengikuti repo ini.

```
MIT License

Copyright (c) 2026 Gabriel Fonseca Silva

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Catatan

Pihak ketiga lain (Baileys, FFmpeg, yt-dlp, dan seterusnya) dipakai sebagai dependensi, bukan disalin ke repo ini. Kreditnya ada di bagian "Terima kasih" pada `README.md`.

Bagian VirgoBot sendiri dilisensikan [MIT](https://opensource.org/licenses/MIT) (lihat `LICENSE`). Notice MIT di atas tetap berlaku untuk bagian yang diadaptasi dari kedua proyek itu, dan mencantumkannya tidak menghapus kewajiban atribusi apa pun.

## DejaVu Sans Mono & DejaVu Sans Condensed (`aset/font/`)

Dipakai skin `.profile` Spreadsheet, Terminal, dan Retro OS. Copyright (c) 2003 Bitstream, Inc.; DejaVu Sans Condensed juga memuat Copyright (c) 2006 Tavmjong Bah; perubahan DejaVu bersifat public domain. Lisensi Bitstream Vera, teks lengkap di `aset/font/LICENSE-DejaVu.txt`. Berkas font tidak diubah.

## Plus Jakarta Sans (`aset/font/`)

Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans). Lisensi SIL Open Font License 1.1, teks lengkap di `aset/font/OFL.txt`.

## Anton (`meme.ttf`)

Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git). Lisensi SIL Open Font License 1.1 (https://openfontlicense.org). Teks ketentuan lisensinya sama dengan yang ada di `aset/font/OFL.txt`; baris hak cipta untuk font ini adalah yang tertulis di atas. Dipakai tanpa diubah untuk `.smeme`, sebagai font cadangan `.brat`, dan untuk judul serta angka/cap besar di skin `.profile` Judol, Adventurer Guild, dan SIM.

## Tabler Icons (`aset/ikon/`)

- Sumber: https://github.com/tabler/tabler-icons (paket `@tabler/icons` 3.56.0)
- Lisensi: MIT, teks lengkap juga di `aset/ikon/LICENSE-tabler.txt`
- Dipakai tanpa diubah sebagai ikon dan logo (rasi Virgo, `zodiac-virgo.svg`; skin Medsos juga memakai `lock`, `arrow-left`, `arrow-right`, `reload`, `x`, `plus`, `heart`, `heart-filled` (varian filled), `message-circle`, `send`, `bookmark`, `bell`, `dots`, `home`, `search`, `mail`) pada kartu gambar `.profile`, `.rpg`, dan sambutan member baru; hanya warna dan ukuran diatur saat dirender.

```
MIT License

Copyright (c) 2020-2026 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
