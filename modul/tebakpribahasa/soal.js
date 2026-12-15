// modul/tebakpribahasa/soal.js — bank soal .tebakpribahasa (bukan perintah; loader hanya memuat index.js).
// Satu baris: jawaban;alias1;alias2|pribahasa dengan ....... (7 titik) pada bagian yang hilang|arti (petunjuk detik ke-30)
//   • jawaban = SATU kata (huruf biasa, boleh tanda hubung) yang mengisi titik-titik tepat satu kali; kata itu tidak boleh muncul di bagian lain pribahasa.
//   • arti TIDAK boleh memuat kata jawabannya; jawaban harus unik di seluruh bank setelah norm.
//   • tulis pribahasa yang isiannya cuma satu kemungkinan (hindari yang bisa diisi dua kata berbeda).
//   • baris kosong dan baris berawalan # diabaikan; jangan memakai tanda |.
module.exports = `
# ===== Ketekunan, usaha, dan hemat =====
bukit|Sedikit demi sedikit, lama-lama menjadi .......|Pekerjaan atau tabungan kecil yang dilakukan terus-menerus akhirnya menjadi besar
kain|Sehari selembar benang, lama-lama menjadi .......|Usaha sedikit demi sedikit yang tekun akhirnya membuahkan hasil yang berarti
pandai|Rajin pangkal .......|Orang yang tekun belajar dan berlatih akan menjadi cerdas dan terampil
kaya|Hemat pangkal .......|Orang yang pandai berhemat akan memiliki harta
kemudian|Bersakit-sakit dahulu, bersenang-senang .......|Berjuang keras di awal akan menikmati hasilnya di akhir
terlampaui|Sekali merengkuh dayung, dua tiga pulau .......|Dengan satu usaha, beberapa tujuan dapat tercapai sekaligus
air|Sambil menyelam minum .......|Mengerjakan dua hal sekaligus dalam satu kesempatan
lalat|Sekali tepuk dua ....... mati|Satu tindakan yang menghasilkan dua keuntungan sekaligus
tiang|Besar pasak daripada .......|Pengeluaran lebih besar daripada pendapatan
selamat|Biar lambat asal .......|Lebih baik bekerja pelan namun berhasil daripada tergesa-gesa lalu gagal
hujan|Sedia payung sebelum .......|Berjaga-jaga dan bersiap sebelum masalah datang
biasa|Alah bisa karena .......|Pekerjaan yang sulit akan terasa mudah bila sering dilakukan
berguna|Berpikir dahulu pendapatan, sesal kemudian tiada .......|Pikirkan baik-baik sebelum bertindak karena penyesalan yang terlambat tak ada manfaatnya
jerami|Seperti mencari jarum dalam tumpukan .......|Mencari sesuatu yang amat sulit ditemukan
jadi|Tak ada rotan, akar pun .......|Bila yang terbaik tak ada, yang sederhana pun bisa dipakai
tangan|Lempar batu sembunyi .......|Berbuat jahat lalu berpura-pura tidak tahu
timbangan|Murah di mulut, mahal di .......|Mudah berjanji tetapi sulit menepatinya

# ===== Persatuan, kerja sama, dan pergaulan =====
runtuh|Bersatu kita teguh, bercerai kita .......|Persatuan membuat kuat, sedangkan perpecahan membuat lemah
dipikul|Ringan sama dijinjing, berat sama .......|Suka maupun duka dihadapi bersama-sama
dituruni|Ke bukit sama didaki, ke lurah sama .......|Senasib sepenanggungan dalam segala keadaan
tinggi|Duduk sama rendah, berdiri sama .......|Memiliki kedudukan yang setara
berjawab|Gayung bersambut, kata .......|Ajakan atau ucapan seseorang mendapat tanggapan yang baik
merasa|Orang berbudi kita berbahasa, orang memberi kita .......|Kebaikan orang harus dibalas dengan kebaikan pula
balas|Ada budi ada .......|Kebaikan selalu mendapat imbalan
budi|Hutang emas dapat dibayar, hutang ....... dibawa mati|Kebaikan seseorang tak akan pernah terbalas lunas
sayang|Tak kenal maka tak .......|Kita baru bisa menyukai seseorang setelah mengenalnya
hati|Jauh di mata dekat di .......|Meski terpisah jauh, seseorang tetap teringat dan terasa dekat
pendapat|Rambut sama hitam, ....... lain-lain|Penampilan atau kelompok sama, namun pikiran tiap orang berbeda
anjing|Seperti kucing dengan .......|Dua pihak yang selalu bertengkar jika bertemu
minyak|Seperti ....... dengan air|Dua hal yang tidak dapat menyatu
selimut|Musuh dalam .......|Lawan yang berpura-pura menjadi kawan dan merugikan dari dalam
lipatan|Jangan menggunting dalam .......|Jangan mencelakakan kawan sendiri secara diam-diam

# ===== Adat, tempat, dan asal-usul =====
dijunjung|Di mana bumi dipijak, di situ langit .......|Kita harus menghormati adat dan aturan di tempat kita berada
belalang|Lain padang lain .......|Setiap daerah memiliki adat dan kebiasaan yang berbeda
sekarang|Lain dahulu lain .......|Keadaan atau zaman telah berubah dari yang dulu
pohonnya|Buah jatuh tak jauh dari .......|Sifat anak biasanya mirip dengan orang tuanya
pelimbahan|Air cucuran atap jatuhnya ke .......|Tabiat anak menyerupai tabiat orang tuanya
kulitnya|Bagai kacang lupa akan .......|Orang yang lupa asal-usul dan jasa orang yang pernah menolongnya
juga|Setinggi-tinggi terbang bangau, akhirnya ke kubangan .......|Sejauh apa pun merantau, akhirnya orang akan pulang ke kampung halamannya
berubah|Sekali air bah, sekali tepian .......|Pergantian pemimpin atau zaman akan mengubah tatanan

# ===== Sifat dan watak =====
dalam|Air beriak tanda tak .......|Orang yang banyak bicara biasanya sedikit ilmunya
bunyinya|Tong kosong nyaring .......|Orang yang kurang berilmu justru paling banyak bicara
tenang|Air ....... menghanyutkan|Orang pendiam belum tentu tidak berbahaya atau tidak berilmu
merunduk|Ibarat padi, makin berisi makin .......|Makin tinggi ilmu seseorang, makin rendah hatinya
talas|Bagai air di daun .......|Orang yang pendiriannya tidak tetap dan mudah berubah
tempurung|Seperti katak dalam .......|Orang berwawasan sempit karena kurang pergaulan dan pengalaman
retak|Tak ada gading yang tak .......|Tidak ada manusia yang sempurna tanpa kekurangan
keruh|Memancing di air .......|Mencari keuntungan di tengah kekacauan
ayam|Seperti musang berbulu .......|Orang jahat yang berpura-pura baik
rawit|Kecil-kecil cabe .......|Orang bertubuh kecil tetapi punya keberanian atau kemampuan besar
berkait|Telunjuk lurus, kelingking .......|Tampak jujur di luar tetapi menyimpan kecurangan di dalam
salah|Berani karena benar, takut karena .......|Orang yang yakin berada di pihak benar akan berani, yang melanggar akan takut
sebelanga|Karena nila setitik, rusak susu .......|Satu kesalahan kecil dapat merusak seluruh kebaikan yang sudah dibuat
kepanasan|Bagai cacing .......|Gelisah dan tidak bisa diam karena marah atau cemas
daging|Bagai duri dalam .......|Orang atau hal yang terus-menerus menjadi pengganggu di lingkungannya
hidung|Seperti kerbau dicocok .......|Orang yang menurut saja tanpa melawan atau berpikir
induk|Bagai anak ayam kehilangan .......|Bingung dan kehilangan pegangan karena tidak ada yang membimbing
lalim|Raja adil raja disembah, raja ....... raja disanggah|Pemimpin yang adil dihormati, sedangkan yang sewenang-wenang ditentang
tupai|Sepandai-pandai ....... melompat, sekali waktu jatuh juga|Sepintar apa pun seseorang, suatu saat ia pasti pernah berbuat kekeliruan
gading|Gajah mati meninggalkan ......., harimau mati meninggalkan belang|Orang baik meninggalkan nama harum, orang jahat meninggalkan nama buruk

# ===== Akibat perbuatan dan nasihat =====
bubur|Nasi sudah menjadi .......|Sesuatu yang telah terjadi tidak dapat diubah lagi
tangga|Sudah jatuh ditimpa .......|Tertimpa kemalangan secara bertubi-tubi
dibelah|Buruk muka cermin .......|Menyalahkan orang lain atas kesalahan sendiri
memikul|Tangan mencencang bahu .......|Orang yang berbuat harus menanggung akibat perbuatannya
dulang|Menepuk air di ....... terpercik muka sendiri|Membuka aib orang lain yang akhirnya mencoreng diri sendiri
tuba|Air susu dibalas dengan air .......|Kebaikan dibalas dengan kejahatan
dibuang|Habis manis sepah .......|Setelah dimanfaatkan, seseorang ditinggalkan begitu saja
tanaman|Pagar makan .......|Orang yang diberi kepercayaan menjaga justru merusak
berlalu|Anjing menggonggong kafilah tetap .......|Tidak menghiraukan kritik dan terus mengerjakan tujuan
buaya|Lari dari mulut harimau, jatuh ke mulut .......|Lepas dari satu bahaya lalu terjerumus ke bahaya yang lain
abu|Menang jadi arang, kalah jadi .......|Dalam pertengkaran, yang menang maupun yang kalah sama-sama rugi
badai|Siapa menabur angin akan menuai .......|Perbuatan buruk akan berbalas akibat yang lebih buruk
badan|Sebab pulut santan binasa, sebab mulut ....... binasa|Ucapan yang tidak dijaga dapat mencelakakan diri sendiri
harimaumu|Mulutmu ....... yang akan menerkam kepalamu|Ucapan yang sembarangan dapat membawa celaka bagi diri sendiri
rasa|Ikut hati mati, ikut ....... binasa|Menuruti nafsu dan perasaan dapat mendatangkan celaka
gula|Mati semut karena .......|Celaka karena tergoda sesuatu yang menggiurkan
jalan|Malu bertanya sesat di .......|Orang yang enggan bertanya akan salah langkah atau merugi
bergoyang|Kalau tidak ada angin, takkan pohon .......|Segala sesuatu pasti ada sebabnya
api|Ada asap pasti ada .......|Setiap kejadian pasti memiliki sebab yang mendasarinya
batu|Ada udang di balik .......|Ada maksud tersembunyi di balik suatu perbuatan
sekam|Seperti api dalam .......|Bahaya atau dendam yang tersembunyi dan sewaktu-waktu bisa meledak
tanduk|Bagai telur di ujung .......|Keadaan yang sangat genting dan hampir celaka
simalakama|Bagai makan buah .......|Menghadapi pilihan yang serba salah karena semuanya berakibat buruk
mati|Sebelum ajal berpantang .......|Selama belum tiba waktunya, seseorang tidak akan meninggal meski menghadapi bahaya
dikejar|Takkan lari gunung .......|Sesuatu yang menjadi hak kita tidak akan hilang, jadi tak perlu tergesa-gesa
tahu|Dalam laut dapat diduga, dalam hati siapa yang .......|Isi hati dan pikiran manusia sulit diketahui

# ===== Cita-cita, harapan, dan keadaan =====
bulan|Seperti pungguk merindukan .......|Mengharapkan sesuatu yang mustahil dicapai
gunung|Hendak memeluk ......., apa daya tangan tak sampai|Keinginan besar yang tidak tercapai karena keterbatasan kemampuan
tiba|Pucuk dicinta ulam .......|Mendapat sesuatu yang selama ini diharapkan secara mendadak
durian|Bagai mendapat ....... runtuh|Memperoleh rezeki besar yang tak disangka-sangka
punai|Mengharap burung terbang tinggi, ....... di tangan dilepaskan|Menyia-nyiakan yang sudah dimiliki demi mengejar harapan yang belum pasti
belanga|Asam di darat, ikan di laut, dalam ....... bertemu juga|Jika sudah berjodoh, dua orang pasti akan bertemu
terang|Habis gelap terbitlah .......|Setelah masa-masa sulit akan datang kebahagiaan
kelor|Dunia tak selebar daun .......|Dunia ini luas sehingga tak perlu berputus asa dan banyak pilihan yang terbuka
panas|Tak lapuk dek hujan, tak lekang dek .......|Sesuatu yang kokoh dan tahan lama menghadapi segala ujian
mandi|Kalau ada sumur di ladang, boleh kita menumpang .......|Jika ada orang berbaik hati, kita boleh meminta bantuan
mata|Biar berputih tulang, jangan berputih .......|Lebih baik mati daripada hidup menanggung malu
langit|Bagai bumi dan .......|Perbedaan yang sangat jauh antara dua hal
dua|Bagai pinang dibelah .......|Sepasang orang atau benda yang sangat mirip atau serasi
dukun|Cinta ditolak, ....... bertindak|Orang yang kecewa dalam asmara bisa menempuh cara-cara yang tidak masuk akal
lumbung|Bagai ayam mati di ....... padi|Hidup menderita di tengah kelimpahan
`
