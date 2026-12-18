// modul/tebaktouhou/soal.js — bank soal .tebaktouhou (100 soal, 5 level dicampur; bukan perintah, loader hanya memuat index.js).
// Satu baris: jawaban;alias1;alias2|level|soal
//   • level = 1: Dasar, 2: Sejarah game, 3: Menengah, 4: Lanjut, 5: Old fandom & PC-98 (tampil di soal).
//   • jawaban + alias dibandingkan lewat norm (huruf kecil, tanpa spasi/tanda baca), jadi "Reimu Hakurei" = "reimu hakurei".
//   • soal tidak boleh memuat jawaban/alias lengkap (sesudah norm); baris kosong dan baris berawalan # diabaikan;
//     jangan memakai tanda | atau backtick di dalam teks.
module.exports = `
# ===== Level 1: Dasar (1–20) =====
ZUN;Junya Ota;Ota Junya|1: Dasar|Siapa pencipta Touhou Project?
Team Shanghai Alice;Shanghai Alice;Tim Shanghai Alice|1: Dasar|Apa nama circle ZUN?
Danmaku;Bullet hell;Bullet hell danmaku;Shoot em up;Shmup|1: Dasar|Genre utama game Touhou?
Reimu Hakurei;Reimu;Hakurei Reimu|1: Dasar|Miko berbaju merah-putih, protagonis utama?
Marisa Kirisame;Marisa;Kirisame Marisa|1: Dasar|Penyihir hitam-putih yang suka "meminjam" barang?
Cirno;Chirno|1: Dasar|Fairy es yang mengaku terkuat?
Gensokyo|1: Dasar|Apa nama dunia tempat cerita Touhou berlangsung?
Remilia Scarlet;Remilia;Scarlet Remilia|1: Dasar|Vampir pemilik Scarlet Devil Mansion?
Sakuya Izayoi;Sakuya;Izayoi Sakuya|1: Dasar|Maid yang bisa mengendalikan waktu?
Flandre Scarlet;Flandre;Flan;Scarlet Flandre|1: Dasar|Adik Remilia yang suka menghancurkan?
Hong Meiling;Meiling;Hong Meirin;Meirin;China|1: Dasar|Youkai penjaga gerbang Scarlet Devil Mansion?
Yuyuko Saigyouji;Yuyuko;Saigyouji Yuyuko;Saigyoji Yuyuko|1: Dasar|Putri hantu dari Hakugyokurou?
Youmu Konpaku;Youmu;Konpaku Youmu|1: Dasar|Gadis setengah hantu pengguna pedang, pelayan Yuyuko?
Yukari Yakumo;Yukari;Yakumo Yukari|1: Dasar|Youkai pengendali "celah" (gap)?
Reisen Udongein Inaba;Reisen;Udonge;Udongein;Reisen Inaba;Reisen Udongein;Inaba Reisen|1: Dasar|Kelinci bulan berambut ungu bertelinga panjang?
Alice Margatroid;Alice;Margatroid|1: Dasar|Pengendali boneka dari Forest of Magic?
Patchouli Knowledge;Patchouli;Patchy|1: Dasar|Penyihir pengidap asma penghuni perpustakaan Voile?
Aya Shameimaru;Aya;Shameimaru Aya|1: Dasar|Tengu jurnalis gagak yang menerbitkan Bunbunmaru Newspaper?
Sanae Kochiya;Sanae;Kochiya Sanae|1: Dasar|Miko berambut hijau dari Moriya Shrine?
Kaguya Houraisan;Kaguya;Houraisan Kaguya|1: Dasar|Putri bulan yang menjadi penghuni Eientei?

# ===== Level 2: Sejarah game (21–40) =====
Lima;5|2: Sejarah game|Berapa jumlah game Touhou era PC-98?
Highly Responsive to Prayers;HRtP;Reiiden;Touhou Reiiden;Touhou 1;TH01|2: Sejarah game|Apa judul game Touhou pertama?
1996|2: Sejarah game|Tahun berapa game pertama dirilis?
Block breaker;Breakout;Arkanoid|2: Sejarah game|Game pertama itu bergenre apa (bukan shmup)?
Embodiment of Scarlet Devil;EoSD;Touhou 6;TH06;The Embodiment of Scarlet Devil|2: Sejarah game|Judul game Windows pertama?
2002|2: Sejarah game|Tahun rilis game Windows pertama?
Mystic Square;TH04;Touhou 4;Touhou 04|2: Sejarah game|Apa judul game PC-98 terakhir?
Comiket ke-55;Comiket 55;Comiket 55 Desember 1998;Comiket ke-55 Desember 1998;C55|2: Sejarah game|Di event doujin apa game PC-98 terakhir dirilis?
Perfect Cherry Blossom;PCB;Youyoumu|2: Sejarah game|Judul TH07?
Imperishable Night;IN;Eiyashou|2: Sejarah game|Judul TH08?
Mountain of Faith;MoF;Fuujinroku|2: Sejarah game|Judul TH10?
Subterranean Animism;SA;Chireiden|2: Sejarah game|Judul TH11?
Undefined Fantastic Object;UFO;Seirensen|2: Sejarah game|Judul TH12?
Ten Desires;TD;Shinreibyou|2: Sejarah game|Judul TH13?
Double Dealing Character;DDC;Kishinjou|2: Sejarah game|Judul TH14?
Legacy of Lunatic Kingdom;LoLK;Kanjuden|2: Sejarah game|Judul TH15?
Hidden Star in Four Seasons;HSiFS;Tenkuushou|2: Sejarah game|Judul TH16?
Wily Beast and Weakest Creature;WBaWC;Kikeijuu|2: Sejarah game|Judul TH17?
Unconnected Marketeers;UM;Kouryuudou|2: Sejarah game|Judul TH18?
Sekitar 4 tahun;4 tahun;Empat tahun;Sekitar empat tahun;4|2: Sejarah game|Berapa tahun kira-kira jeda antara Mystic Square dan Embodiment of Scarlet Devil?

# ===== Level 3: Menengah (41–60) =====
Rumia|3: Menengah|Boss Stage 1 Embodiment of Scarlet Devil?
Cirno;Chirno|3: Menengah|Boss Stage 2 Embodiment of Scarlet Devil?
Patchouli Knowledge;Patchouli;Patchy|3: Menengah|Boss Stage 4 Embodiment of Scarlet Devil?
Sakuya Izayoi;Sakuya;Izayoi Sakuya|3: Menengah|Boss Stage 5 Embodiment of Scarlet Devil?
Yuyuko Saigyouji;Yuyuko;Saigyouji Yuyuko;Saigyoji Yuyuko|3: Menengah|Siapa final boss Perfect Cherry Blossom?
Reimu dan Yukari;Reimu Yukari;Yukari dan Reimu;Reimu Hakurei dan Yukari Yakumo;Yukari Yakumo dan Reimu Hakurei|3: Menengah|Dalam Imperishable Night, siapa dua anggota Border Team?
Fujiwara no Mokou;Mokou;Fujiwara Mokou|3: Menengah|Siapa extra boss Imperishable Night?
Kanako Yasaka;Kanako;Yasaka Kanako|3: Menengah|Siapa final boss Mountain of Faith?
Utsuho Reiuji;Okuu;Utsuho;Reiuji Utsuho|3: Menengah|Siapa final boss Subterranean Animism?
Koishi Komeiji;Koishi;Komeiji Koishi|3: Menengah|Siapa extra boss Subterranean Animism?
Byakuren Hijiri;Byakuren;Hijiri Byakuren|3: Menengah|Siapa pemimpin Myouren Temple di Undefined Fantastic Object?
Toyosatomimi no Miko;Miko;Toyosatomimi Miko;Pangeran Shotoku;Shotoku Taishi|3: Menengah|Siapa final boss Ten Desires?
Seija Kijin;Seija;Kijin Seija|3: Menengah|Siapa amanojaku pemberontak di Double Dealing Character?
Junko|3: Menengah|Siapa final boss Legacy of Lunatic Kingdom?
Satori Komeiji;Satori;Komeiji Satori|3: Menengah|Youkai pembaca pikiran dengan "third eye" dari Chireiden?
Rin Kaenbyou;Orin;Rin;Kaenbyou Rin|3: Menengah|Kucing kasha berambut merah, pembawa mayat?
Suwako Moriya;Suwako;Moriya Suwako|3: Menengah|Dewi katak dari Moriya Shrine?
Immaterial and Missing Power;IaMP;Touhou Suimusou;Suimusou|3: Menengah|Game fighting TH07.5 berjudul apa?
Fairy Wars;TH12.8;Touhou 12.8;Great Fairy Wars;Yousei Daisensou|3: Menengah|Game spin-off dengan Cirno sebagai protagonis?
Memotret peluru/boss dengan kamera;Memotret peluru dan boss dengan kamera;Memotret peluru/boss;Memotret peluru;Memotret peluru dengan kamera;Fotografi peluru|3: Menengah|Apa fokus gameplay Shoot the Bullet?

# ===== Level 4: Lanjut (61–80) =====
Spell Card;Spellcard|4: Lanjut|Apa sebutan serangan khusus bernama dan berpola unik?
Easy, Normal, Hard, Lunatic;Easy Normal Hard Lunatic|4: Lanjut|Sebutkan empat tingkat kesulitan utama.
Extra Stage;Extra|4: Lanjut|Apa nama mode yang terbuka setelah menamatkan game utama?
Great Hakurei Barrier;Hakurei Barrier;Barier Hakurei;Great Barrier Hakurei;Hakurei Great Barrier|4: Lanjut|Apa nama penghalang yang memisahkan Gensokyo dari dunia luar?
Youkai Mountain;Gunung Youkai;Youkai-san;Youkaisan;Yokai Mountain;Gunung Yokai|4: Lanjut|Gunung tempat tengu dan kappa tinggal?
Eientei|4: Lanjut|Rumah sakit/kediaman Eirin di Bamboo Forest?
Sagume Kishin;Sagume;Kishin Sagume|4: Lanjut|Penghuni Moon yang pernah jadi boss di LoLK (dewi dengan sayap satu)?
Hieda no Akyuu;Akyuu;Akyu;Hieda Akyuu;Hieda no Akyu|4: Lanjut|Siapa penulis Gensokyo Chronicle?
Rinnosuke Morichika;Rinnosuke;Morichika Rinnosuke|4: Lanjut|Pemilik toko barang antik Kourindou?
Mini-Hakkero;Mini Hakkero;Hakkero|4: Lanjut|Item yang dipakai Marisa untuk Master Spark?
Pisau lempar;Pisau;Knives;Knife|4: Lanjut|Senjata utama Sakuya?
Kasen Ibaraki;Kasen;Ibaraki Kasen;Kasen Ibaraku;Ibaraku Kasen|4: Lanjut|Pertapa dengan perban di lengan kanan?
Hata no Kokoro;Kokoro;Hata Kokoro|4: Lanjut|Siapa pemegang topeng emosi?
Tenshi Hinanawi;Tenshi;Hinanawi Tenshi|4: Lanjut|Celestial yang memicu gempa di Scarlet Weather Rhapsody?
Iku Nagae;Iku;Nagae Iku|4: Lanjut|Ikan oarfish messenger berbaju ungu?
Suika Ibuki;Suika;Ibuki Suika|4: Lanjut|Oni kecil bertanduk yang mengendalikan kepadatan?
Yuugi Hoshiguma;Yuugi;Hoshiguma Yuugi;Yugi;Yugi Hoshiguma;Hoshiguma Yugi|4: Lanjut|Oni kuat yang dijuluki "Strongest Oni"?
Toyosatomimi no Miko;Miko;Toyosatomimi Miko;Pangeran Shotoku;Shotoku Taishi|4: Lanjut|Boss yang menjadi guru Futo?
Sunny Milk, Luna Child, Star Sapphire;Three Fairies of Light;Sunny Milk Luna Child dan Star Sapphire;Sunny Luna Star|4: Lanjut|Siapa saja trio fairy cahaya?
Sembilan;9|4: Lanjut|Berapa jawaban "Cirno's Perfect Math Class"?

# ===== Level 5: Old fandom & PC-98 (81–100) =====
Phantasmagoria of Dim.Dream;PoDD;Touhou 3;TH03;Phantasmagoria of Dim Dream|5: Old fandom & PC-98|Game PC-98 apa yang berformat versus?
Shinki|5: Old fandom & PC-98|Siapa final boss Mystic Square?
Mystic Square;TH04;Touhou 4;Touhou 04|5: Old fandom & PC-98|Di game apa Alice Margatroid debut?
Makai|5: Old fandom & PC-98|Dunia tempat Shinki berkuasa?
Ran Yakumo;Ran;Yakumo Ran|5: Old fandom & PC-98|Shikigami rubah ekor sembilan milik Yukari?
Chen|5: Old fandom & PC-98|Nekomata yang menjadi shikigami Ran?
Yukari Yakumo;Yukari;Yakumo Yukari|5: Old fandom & PC-98|Siapa Phantasm boss Perfect Cherry Blossom?
Saigyou Ayakashi;Saigyo Ayakashi;Ayakashi Saigyou;Pohon Saigyou Ayakashi;Pohon Sakura Saigyou Ayakashi|5: Old fandom & PC-98|Pohon ceri apa di Hakugyokurou yang menyegel sesuatu?
Hourai Elixir;Elixir Hourai;Ramuan Hourai;Obat Hourai;Hourai no Kusuri|5: Old fandom & PC-98|Ramuan apa yang membuat Mokou abadi?
Kaguya Houraisan;Kaguya;Houraisan Kaguya|5: Old fandom & PC-98|Rival abadi Mokou?
Reimu dan Marisa;Reimu;Marisa;Reimu Marisa;Yukkuri Reimu;Reimu Hakurei dan Marisa Kirisame;Marisa dan Reimu;Reimu dan Marisa versi yukkuri|5: Old fandom & PC-98|Meme "yukkuri" berasal dari karakter apa?
Siluet;Shadow art;Silhouette;Silhouette art;Siluet/shadow art;Shadow art siluet|5: Old fandom & PC-98|Gaya visual PV "Bad Apple!!" yang terkenal?
Nico Nico Douga;Niconico;Niconico Douga;NND;Nicovideo|5: Old fandom & PC-98|Platform video tempat budaya fan Touhou berkembang di Jepang?
Reitaisai;Hakurei Jinja Reitaisai|5: Old fandom & PC-98|Event khusus Touhou yang diselenggarakan di Jepang?
Tasofro;Twilight Frontier|5: Old fandom & PC-98|Studio yang membuat Hisoutensoku bersama ZUN?
IOSYS|5: Old fandom & PC-98|Circle yang membuat arrangement Marisa-themed terkenal "Marisa Stole the Precious Thing"?
Timur;Oriental;East;Eastern;Timur/Oriental;Timur Oriental|5: Old fandom & PC-98|Makna kata 東方 (Touhou)?
1885|5: Old fandom & PC-98|Tahun segel Great Hakurei Barrier dalam lore?
Mamizou Futatsuiwa;Mamizou;Futatsuiwa Mamizou;Mamizo Futatsuiwa|5: Old fandom & PC-98|Tanuki berubah-bentuk di Ten Desires extra?
Ran Yakumo;Ran;Yakumo Ran|5: Old fandom & PC-98|Siapa extra boss Perfect Cherry Blossom?
`
