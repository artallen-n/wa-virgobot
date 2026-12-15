// modul/tebakastronomi/soal.js — bank soal .tebakastronomi (bukan perintah; loader hanya memuat index.js).
// Satu baris: nama utama;alias1;alias2|kategori|petunjuk
//   • kategori baru tampil di petunjuk detik ke-30; petunjuk TIDAK boleh memuat nama/alias jawabannya (termasuk potongan kata).
//   • nama dan alias harus unik di seluruh bank setelah norm (huruf kecil, tanpa spasi/tanda baca).
//   • baris kosong dan baris berawalan # diabaikan; jangan memakai tanda | di dalam teks.
module.exports = `
# ===== Planet & planet kerdil =====
Merkurius;Mercury|Planet|Planet terkecil di tata surya sekaligus yang paling dekat dengan Matahari, suhu siangnya membakar dan malamnya membeku
Venus;Zuhrah|Planet|Planet terpanas karena atmosfer pekat penuh karbon dioksida, kerap disebut bintang kejora atau bintang fajar
Bumi;Earth|Planet|Satu-satunya dunia yang diketahui berpenghuni makhluk hidup, sekitar 71 persen permukaannya tertutup air
Mars|Planet|Dijuluki planet merah karena debu berkarat besi, rumah gunung berapi tertinggi di tata surya
Jupiter;Yupiter|Planet|Planet terbesar di tata surya, massanya lebih dari dua kali gabungan semua planet lain
Saturnus;Saturn|Planet|Raksasa gas yang terkenal dengan cincin megah, kerapatan rata-ratanya lebih rendah dari air
Uranus|Planet|Raksasa es yang berputar miring hampir 98 derajat sehingga tampak menggelinding di orbitnya
Neptunus;Neptune|Planet|Planet terjauh dari Matahari, angin kencangnya tercepat di tata surya dan penemuannya diawali perhitungan matematika
Pluto|Planet Kerdil|Dulu dihitung sebagai planet kesembilan, statusnya diturunkan oleh IAU pada tahun 2006
Ceres|Planet Kerdil|Planet kerdil terkecil yang berada di antara orbit Mars dan Jupiter, sekaligus benda terbesar di sabuk batuan itu
Eris|Planet Kerdil|Massanya sedikit melebihi Pluto, penemuannya pada 2005 memicu perdebatan tentang definisi planet
Haumea|Planet Kerdil|Berbentuk lonjong seperti telur karena berputar sangat cepat, dinamai dewi kesuburan dari Hawaii
Makemake|Planet Kerdil|Dinamai dewa penciptaan suku Rapa Nui di Pulau Paskah, ditemukan sekitar masa Paskah 2005
Planet Sembilan;Planet Nine;Planet X|Hipotesis|Planet hipotetis berukuran beberapa kali Bumi yang diduga bersembunyi di tepi tata surya dan memengaruhi orbit benda-benda es

# ===== Satelit alami =====
Bulan;Moon;Luna|Satelit Alami|Satu-satunya pendamping alami Bumi, tarikan gravitasinya menggerakkan pasang surut laut
Fobos;Phobos|Satelit Alami|Bulan Mars yang lebih besar, orbitnya sangat rendah dan perlahan makin mendekat ke planetnya
Deimos|Satelit Alami|Bulan Mars yang lebih kecil dan lebih jauh, bentuknya tak beraturan seperti kentang
Io|Satelit Alami|Bulan Jupiter yang paling aktif secara vulkanik di tata surya, permukaannya berwarna kuning belerang
Europa;Eropa|Satelit Alami|Bulan Jupiter berkerak es yang diduga menyembunyikan lautan air asin di bawahnya
Ganymede;Ganimede|Satelit Alami|Bulan terbesar di tata surya, ukurannya melampaui planet Merkurius
Callisto;Kallisto|Satelit Alami|Bulan Jupiter yang permukaannya paling padat dipenuhi kawah dan tampak sangat tua
Titan|Satelit Alami|Bulan Saturnus berselimut atmosfer nitrogen tebal dan memiliki danau serta hujan metana
Enceladus;Enselados;Enkeladus|Satelit Alami|Bulan kecil Saturnus yang menyemburkan pancaran uap air dan es dari retakan di kutub selatannya
Mimas|Satelit Alami|Bulan Saturnus yang mirip stasiun tempur dalam film perang bintang karena kawah raksasanya
Triton|Satelit Alami|Bulan terbesar Neptunus yang mengorbit berlawanan arah putaran planetnya, diduga benda tangkapan dari sabuk es
Charon;Karon|Satelit Alami|Bulan terbesar Pluto, begitu besar hingga keduanya mengorbit pusat massa bersama yang berada di luar permukaan Pluto
Miranda|Satelit Alami|Bulan Uranus dengan permukaan paling acak-acakan, punya tebing setinggi belasan kilometer

# ===== Matahari & bintang =====
Matahari;Sun;Surya|Bintang|Bintang terdekat dari Bumi, pusat sistem planet kita yang menyumbang hampir seluruh massanya
Proxima Centauri;Proksima Centauri;Proxima|Bintang|Katai merah redup yang menjadi bintang terdekat dengan Matahari, jaraknya sekitar 4,2 tahun cahaya
Alpha Centauri;Alfa Centauri;Rigil Kentaurus|Bintang|Dua bintang mirip Matahari yang saling mengorbit dan tampak sebagai satu bintang terang di langit belahan selatan
Sirius|Bintang|Bintang paling terang di langit malam yang tampak dari Bumi, anggota rasi Canis Major
Betelgeuse;Betelgeus;Batelgeuse|Bintang|Super raksasa merah di bahu rasi pemburu, suatu hari akan meledak sebagai supernova
Rigel|Bintang|Super raksasa biru-putih di kaki rasi Orion, puluhan ribu kali lebih bercahaya dari Matahari
Polaris;Bintang Utara|Bintang|Hampir tepat berada di atas kutub utara langit sehingga menjadi penunjuk arah utara
Antares|Bintang|Super raksasa merah yang menjadi jantung rasi kalajengking, namanya bermakna saingan Mars
Vega|Bintang|Bintang terang di rasi Lyra, satu dari tiga sudut Segitiga Musim Panas bersama Deneb dan Altair
Deneb|Bintang|Super raksasa putih yang menjadi ekor rasi Cygnus si angsa
Altair|Bintang|Bintang terang di rasi Aquila (elang) yang berputar sangat cepat, tokoh penggembala dalam legenda Tiongkok
Aldebaran|Bintang|Raksasa jingga kemerahan yang menjadi mata rasi Taurus si lembu
Capella|Bintang|Bintang paling terang di rasi Auriga si sais kereta, ternyata sistem empat bintang
Arcturus|Bintang|Raksasa jingga paling terang di belahan langit utara, anggota rasi Bootes
Spica|Bintang|Bintang biru terang di rasi Virgo, namanya berarti bulir gandum
Canopus;Kanopus|Bintang|Bintang paling terang kedua di langit malam, dipakai wahana antariksa sebagai acuan navigasi
Bintang Barnard;Barnard|Bintang|Katai merah dekat yang geraknya melintasi langit paling cepat dibanding bintang lain
Katai Merah;Red Dwarf|Jenis Bintang|Jenis bintang yang paling banyak jumlahnya, kecil, dingin, dan bisa menyala selama triliunan tahun
Katai Putih;Kerdil Putih;White Dwarf|Tahap Akhir Bintang|Sisa inti bintang mirip Matahari yang telanjang, seukuran Bumi tapi sangat padat
Raksasa Merah;Red Giant|Tahap Bintang|Tahap ketika hidrogen di inti habis dan lapisan luar bintang membengkak serta mendingin
Bintang Neutron;Neutron Star|Tahap Akhir Bintang|Sisa ledakan bintang masif yang begitu padat sehingga satu sendok tehnya bermassa miliaran ton
Pulsar|Objek Antariksa|Bintang neutron yang berputar cepat dan memancarkan berkas gelombang radio teratur seperti mercusuar
Magnetar|Objek Antariksa|Bintang neutron dengan medan magnet terkuat di alam semesta, triliunan kali lipat medan Bumi
Bintang Ganda;Binary Star;Sistem Bintang Ganda|Jenis Bintang|Dua bintang yang saling mengitari pusat massa bersama, sangat banyak ditemukan di galaksi
Cepheid;Variabel Cepheid;Bintang Cepheid|Jenis Bintang|Bintang berdenyut yang periode terang-redupnya dipakai sebagai penggaris untuk mengukur jarak galaksi
Deret Utama;Main Sequence|Tahap Bintang|Fase terpanjang hidup bintang ketika hidrogen dibakar menjadi helium, tempat Matahari berada sekarang
Fusi Nuklir;Fusi|Proses Bintang|Penggabungan inti atom ringan menjadi lebih berat yang melepaskan energi pemanas bintang
Supernova|Fenomena|Ledakan dahsyat di akhir hidup bintang masif, sesaat bisa lebih terang dari seluruh galaksi induknya
Lubang Hitam;Black Hole|Objek Antariksa|Daerah dengan tarikan gravitasi begitu kuat hingga cahaya pun tak mampu lolos
Horizon Peristiwa;Event Horizon|Istilah|Batas tanpa jalan kembali di sekeliling lubang hitam, apa pun yang melewatinya tak dapat keluar
Singularitas;Singularity|Istilah|Titik pusat lubang hitam tempat kerapatan materi dianggap tak terhingga
Kuasar;Quasar|Objek Antariksa|Inti galaksi jauh yang sangat terang karena lubang hitam supermasifnya menelan materi
Lubang Cacing;Wormhole|Hipotesis|Terowongan teoretis yang menghubungkan dua titik ruang-waktu berjauhan, sering muncul dalam fiksi ilmiah
Sagittarius A*;Sagitarius A*;Sgr A*;Sagittarius A;Sagitarius A|Objek Antariksa|Lubang hitam supermasif di pusat galaksi kita, citranya berhasil dipotret pada 2022
Gelombang Gravitasi;Gravitational Waves|Fenomena|Riak ruang-waktu yang pertama kali terdeteksi pada 2015 dari tabrakan dua lubang hitam

# ===== Matahari & fenomena langit =====
Korona|Matahari|Lapisan terluar atmosfer bintang kita yang suhunya jutaan derajat dan tampak saat gerhana total
Bintik Matahari;Sunspot|Matahari|Bercak gelap di permukaan bintang kita karena lebih dingin dari sekitarnya, berkaitan dengan medan magnet
Angin Surya;Angin Matahari;Solar Wind|Matahari|Aliran partikel bermuatan yang terus mengembus dari bintang kita ke seluruh tata surya
Heliosfer|Wilayah Tata Surya|Gelembung raksasa ruang antarplanet yang dibentuk angin surya, batas luarnya bernama heliopause
Aurora;Aurora Borealis;Cahaya Utara;Northern Lights|Fenomena|Pendar hijau dan merah di langit kutub ketika partikel surya menabrak atmosfer atas
Gerhana Bulan;Lunar Eclipse|Fenomena|Terjadi saat Bumi berada di antara Matahari dan satelit alaminya, yang kemudian tampak merah tembaga
Gerhana Matahari;Solar Eclipse|Fenomena|Terjadi saat satelit alami Bumi lewat di depan bintang pusat tata surya dan membuat siang mendadak gelap
Gerhana Cincin;Gerhana Matahari Cincin;Annular Eclipse|Fenomena|Terjadi saat satelit alami Bumi terlalu jauh untuk menutup penuh sehingga tersisa lingkar terang di tepinya
Purnama;Bulan Purnama;Full Moon|Fase Bulan|Fase ketika sisi satelit alami Bumi yang menghadap kita terlihat bulat penuh karena disinari secara utuh
Supermoon;Bulan Super;Super Moon|Fenomena|Purnama yang bertepatan dengan saat satelit alami berada di titik terdekat Bumi sehingga tampak lebih besar dan terang
Pasang Surut;Pasang Surut Air Laut;Tides|Fenomena|Naik turunnya permukaan laut akibat tarikan gravitasi Bulan dan Matahari
Meteor;Bintang Jatuh|Fenomena|Goresan cahaya sesaat di langit malam ketika serpihan antariksa terbakar oleh gesekan atmosfer
Meteorit|Objek Antariksa|Sisa batuan atau logam dari antariksa yang selamat dan mendarat di permukaan Bumi
Hujan Meteor;Meteor Shower|Fenomena|Banyak goresan cahaya tampak berasal dari satu titik di langit saat Bumi melintasi jejak puing komet
Komet Halley;Halley;Komet Edmond Halley|Komet|Benda es berekor paling termasyhur yang muncul tiap sekitar 76 tahun, terakhir pada 1986
Komet;Comet|Objek Antariksa|Bola es dan debu yang mengeluarkan ekor panjang saat mendekati Matahari
Asteroid|Objek Antariksa|Benda batuan sisa pembentukan tata surya, tidak cukup besar untuk berbentuk bulat sempurna
Sabuk Asteroid;Asteroid Belt|Wilayah Tata Surya|Wilayah antara orbit Mars dan Jupiter yang dihuni jutaan serpihan batuan
Sabuk Kuiper;Kuiper Belt|Wilayah Tata Surya|Wilayah dingin di luar orbit Neptunus yang dihuni Pluto dan banyak benda es lainnya
Awan Oort;Oort Cloud|Wilayah Tata Surya|Selubung hipotetis benda es di tepi terjauh tata surya yang diduga sumber komet berperiode panjang
Sabuk Van Allen;Van Allen Belt|Wilayah Tata Surya|Dua sabuk partikel bermuatan yang terperangkap medan magnet Bumi dan berbahaya bagi elektronik satelit
Bintik Merah Besar;Great Red Spot|Fenomena|Badai raksasa di Jupiter yang sudah teramati selama berabad-abad dan lebih lebar dari Bumi
Olympus Mons|Permukaan Planet|Gunung berapi tertinggi di tata surya, tingginya lebih dari dua kali Everest, berada di Mars
Valles Marineris;Ngarai Mariner|Permukaan Planet|Sistem ngarai raksasa di Mars yang panjangnya melintasi lebih dari 4.000 km
Laut Ketenangan;Mare Tranquillitatis;Sea of Tranquility|Permukaan Bulan|Dataran basal gelap di satelit alami Bumi, lokasi pendaratan manusia pertama

# ===== Gerak, kalender & istilah =====
Rotasi;Rotasi Bumi|Gerak Benda Langit|Perputaran Bumi pada porosnya sekali tiap sekitar 24 jam yang menyebabkan siang dan malam
Revolusi;Revolusi Bumi|Gerak Benda Langit|Gerak Bumi mengelilingi Matahari selama sekitar 365 hari yang bersama kemiringan sumbu menimbulkan musim
Orbit|Istilah|Lintasan melengkung sebuah benda yang mengitari benda lain akibat tarikan gravitasi
Gravitasi;Gravity;Gaya Gravitasi|Istilah|Gaya tarik antarbenda bermassa yang menjaga planet tetap berada pada lintasannya
Ekuinoks;Equinox|Istilah|Saat Matahari tepat di atas khatulistiwa sehingga panjang siang dan malam nyaris sama, terjadi sekitar 21 Maret dan 23 September
Solstis;Titik Balik Matahari;Solstice|Istilah|Saat kedudukan Matahari mencapai titik paling utara atau paling selatan, menandai hari terpanjang atau terpendek
Perihelion|Istilah|Titik pada orbit ketika sebuah benda berada paling dekat dengan Matahari
Aphelion;Afelion|Istilah|Titik pada orbit ketika sebuah benda berada paling jauh dari Matahari
Oposisi;Opposition|Istilah|Saat planet luar berada di sisi langit berlawanan dengan Matahari dilihat dari Bumi, waktu terbaik mengamatinya
Retrograde;Gerak Retrograde|Istilah|Gerak semu planet yang tampak berbalik arah di langit saat Bumi menyusul atau disusul planet itu
Ekliptika;Ecliptic|Istilah|Jalur semu tahunan Matahari di langit, sama dengan bidang orbit Bumi
Zodiak;Zodiac|Istilah|Sabuk dua belas rasi bintang yang dilewati jalur tahunan Matahari
Magnitudo;Magnitudo Semu;Apparent Magnitude|Istilah|Skala kecerahan bintang yang terbalik, makin kecil angkanya makin terang tampak di mata
Spektroskopi|Istilah|Teknik menguraikan cahaya menjadi garis-garis warna untuk mengetahui komposisi dan suhu bintang
Eksoplanet;Exoplanet;Planet Ekstrasurya|Istilah|Planet yang mengorbit bintang lain di luar tata surya, ribuan sudah ditemukan
Zona Layak Huni;Zona Goldilocks;Habitable Zone|Istilah|Rentang jarak dari bintang yang memungkinkan air tetap berwujud cair di permukaan planet
Tata Surya;Solar System|Istilah|Matahari beserta delapan planet, planet kerdil, bulan, dan benda kecil yang mengitarinya

# ===== Satuan & pengukuran =====
Tahun Cahaya;Light Year|Satuan Jarak|Satuan jarak yang ditempuh sinar dalam setahun, sekitar 9,46 triliun kilometer
Satuan Astronomi;Astronomical Unit;AU|Satuan Jarak|Jarak rata-rata Bumi ke Matahari, sekitar 150 juta kilometer
Parsek;Parsec|Satuan Jarak|Satuan jarak sekitar 3,26 tahun cahaya, diturunkan dari sudut paralaks sebesar satu detik busur
Paralaks;Parallax|Pengukuran|Pergeseran tampak posisi bintang dekat terhadap latar belakang saat Bumi berpindah di orbitnya, dipakai untuk mengukur jarak
Pergeseran Merah;Redshift;Geseran Merah|Pengukuran|Cahaya objek yang menjauh meregang ke panjang gelombang lebih panjang, bukti bahwa alam semesta mengembang
Diagram Hertzsprung-Russell;Diagram HR;Diagram Hertzsprung Russell;HR Diagram|Pengukuran|Grafik yang memetakan kecerlangan bintang terhadap suhunya sehingga tampak kelompok jenis bintang

# ===== Galaksi, nebula & alam semesta =====
Bima Sakti;Galaksi Bima Sakti;Milky Way|Galaksi|Galaksi spiral berpalang tempat tata surya berada, tampak sebagai pita kabut putih di langit gelap
Andromeda;Galaksi Andromeda;M31|Galaksi|Galaksi spiral besar terdekat yang bisa dilihat mata telanjang, diperkirakan bertabrakan dengan galaksi kita miliaran tahun lagi
Awan Magellan;Magellanic Clouds;Awan Magellan Besar|Galaksi|Dua galaksi kerdil pengiring galaksi kita yang tampak sebagai gumpalan kabut di langit belahan selatan
Triangulum;Galaksi Triangulum;M33|Galaksi|Anggota terbesar ketiga di Grup Lokal setelah dua galaksi spiral raksasa tetangganya
Sombrero;Galaksi Sombrero;M104|Galaksi|Galaksi dengan tonjolan inti terang dan cincin debu yang mirip topi lebar khas Meksiko
Galaksi Spiral;Spiral Galaxy|Jenis Galaksi|Jenis galaksi bercakram pipih dengan lengan melingkar yang berputar dari pusat terang
Galaksi Elips;Elliptical Galaxy|Jenis Galaksi|Jenis galaksi berbentuk bola lonjong tanpa lengan, dihuni bintang-bintang tua
Grup Lokal;Local Group|Galaksi|Kumpulan sekitar puluhan galaksi tetangga yang mencakup galaksi kita dan Andromeda
Pleiades;Kartika;Gugus Pleiades;M45;Tujuh Bersaudara;Subaru|Gugus Bintang|Gugus bintang muda kebiruan di rasi Taurus, nama Jepangnya dipakai sebagai merek mobil
Gugus Bola;Globular Cluster|Gugus Bintang|Kumpulan ratusan ribu bintang tua yang terikat gravitasi membentuk bola padat
Nebula|Objek Antariksa|Awan gas dan debu antarbintang, sering menjadi tempat lahirnya bintang baru
Nebula Orion;Orion Nebula;M42|Nebula|Awan gas terang yang tampak mata telanjang sebagai bintik berkabut di bagian pedang pemburu langit
Nebula Kepiting;Crab Nebula;M1|Nebula|Sisa supernova tahun 1054 yang dicatat astronom Tiongkok, di pusatnya bersemayam sebuah pulsar
Nebula Kepala Kuda;Horsehead Nebula|Nebula|Awan debu gelap berbentuk siluet kepala hewan tunggangan di dekat sabuk rasi pemburu
Pilar Penciptaan;Pillars of Creation|Nebula|Kolom gas dan debu tempat bintang lahir di Nebula Elang, difoto Teleskop Hubble pada 1995
Dentuman Besar;Big Bang|Teori|Teori awal alam semesta dari keadaan sangat panas dan padat sekitar 13,8 miliar tahun silam
Radiasi Latar Belakang Kosmik;CMB;Cosmic Microwave Background;Radiasi Latar Kosmik|Teori|Cahaya tertua yang bisa diamati, sisa dari masa ketika alam semesta berusia sekitar 380 ribu tahun
Materi Gelap;Dark Matter|Teori|Zat tak kasatmata yang hanya diketahui dari tarikan gravitasinya dan diperkirakan sekitar 27 persen isi kosmos
Energi Gelap;Dark Energy|Teori|Penyebab misterius percepatan pengembangan alam semesta, sekitar 68 persen isi kosmos
Alam Semesta;Universe;Kosmos;Jagat Raya|Istilah|Keseluruhan ruang, waktu, materi, dan energi yang ada, usianya sekitar 13,8 miliar tahun

# ===== Rasi bintang =====
Orion;Waluku;Bintang Waluku|Rasi Bintang|Rasi pemburu dengan tiga bintang sejajar sebagai sabuk, terlihat dari belahan utara maupun selatan
Ursa Major;Beruang Besar;Biduk;Big Dipper;Bintang Biduk|Rasi Bintang|Rasi di langit utara yang memuat tujuh bintang terang berbentuk gayung raksasa
Crux;Salib Selatan;Southern Cross;Gubug Penceng|Rasi Bintang|Rasi terkecil dari 88 rasi resmi, bentuk silangnya menjadi penunjuk selatan dan hadir di bendera Australia
Scorpius;Scorpio;Kalajengking|Rasi Bintang|Rasi zodiak berbentuk capit dan ekor melengkung, bintang merah terangnya bernama Antares
Leo;Singa|Rasi Bintang|Rasi zodiak yang dilambangkan hewan raja hutan, bintang utamanya bernama Regulus
Gemini;Si Kembar|Rasi Bintang|Rasi zodiak dengan dua bintang terang bersaudara, Castor dan Pollux
Cassiopeia;Kasiopeia|Rasi Bintang|Rasi berbentuk huruf W atau M di langit utara, dinamai ratu dalam mitologi Yunani
Cygnus;Angsa|Rasi Bintang|Rasi yang juga dikenal sebagai Salib Utara, bintang ekornya Deneb
Pegasus|Rasi Bintang|Rasi kuda bersayap dari mitologi Yunani dengan asterisme Segiempat Besar
Taurus;Lembu|Rasi Bintang|Rasi zodiak berlambang hewan bertanduk, memuat Aldebaran dan gugus Pleiades
Ursa Minor;Beruang Kecil;Little Dipper|Rasi Bintang|Rasi yang ujung ekornya ditempati Polaris, bintang penunjuk utara
Sagitarius;Sagittarius;Pemanah|Rasi Bintang|Rasi zodiak berlambang sosok setengah kuda yang membidikkan busur, searah dengan pusat galaksi kita

# ===== Tokoh =====
Galileo Galilei;Galileo;Galilei|Tokoh|Ilmuwan Italia yang pertama mengarahkan teleskop ke langit pada 1610 dan menemukan empat bulan terbesar Jupiter
Nicolaus Copernicus;Copernicus;Kopernikus;Nicolaus Kopernikus|Tokoh|Astronom Polandia yang mengajukan model bahwa Matahari, bukan Bumi, pusat peredaran planet
Johannes Kepler;Kepler|Tokoh|Astronom Jerman perumus tiga hukum gerak planet yang menyatakan orbit berbentuk elips
Isaac Newton;Newton|Tokoh|Fisikawan Inggris yang merumuskan hukum gravitasi universal, konon terinspirasi buah yang jatuh
Edwin Hubble;Hubble|Tokoh|Astronom Amerika yang membuktikan adanya galaksi lain di luar galaksi kita dan alam semesta mengembang
Stephen Hawking;Hawking|Tokoh|Fisikawan Inggris penulis A Brief History of Time yang meramalkan lubang hitam memancarkan radiasi
Albert Einstein;Einstein|Tokoh|Fisikawan penemu teori relativitas umum yang menjelaskan gravitasi sebagai lengkungan ruang-waktu
Carl Sagan;Sagan|Tokoh|Astronom Amerika pembawa acara serial Cosmos, penulis renungan Pale Blue Dot tentang foto Bumi dari jarak sangat jauh
Ptolemaeus;Ptolemy;Claudius Ptolemaeus;Batlamyus|Tokoh|Astronom Yunani di Alexandria penulis Almagest yang menempatkan Bumi sebagai pusat alam semesta
Tycho Brahe;Brahe;Tycho|Tokoh|Astronom Denmark pengamat langit tanpa teleskop dengan presisi tinggi, guru Kepler yang berhidung palsu dari logam
Aristarchus;Aristarkhos|Tokoh|Astronom Yunani kuno yang sudah mengusulkan Bumi mengitari Matahari sekitar 1.800 tahun sebelum Copernicus
Eratosthenes|Tokoh|Cendekiawan Yunani yang menghitung keliling Bumi dari panjang bayangan di dua kota Mesir
Vera Rubin|Tokoh|Astronom Amerika yang mengukur putaran galaksi dan menghasilkan bukti kuat adanya materi gelap
Jocelyn Bell Burnell;Jocelyn Bell;Bell Burnell|Tokoh|Mahasiswi doktoral asal Irlandia Utara yang menemukan sinyal radio berdenyut pertama dari bintang neutron pada 1967
Clyde Tombaugh;Tombaugh|Tokoh|Astronom Amerika muda yang menemukan Pluto pada 1930 lewat perbandingan pelat foto
William Herschel;Herschel|Tokoh|Musisi yang beralih menjadi astronom Inggris dan menemukan Uranus pada 1781
Subrahmanyan Chandrasekhar;Chandrasekhar|Tokoh|Astrofisikawan India-Amerika yang menghitung batas massa maksimum katai putih
Yuri Gagarin;Gagarin|Tokoh|Kosmonot Soviet yang menjadi manusia pertama mengorbit Bumi pada 12 April 1961
Neil Armstrong;Armstrong|Tokoh|Astronaut Amerika, manusia pertama yang menjejakkan kaki di permukaan Bulan pada 1969
Buzz Aldrin;Aldrin|Tokoh|Pilot modul bulan Apollo 11 yang menjadi orang kedua berjalan di Bulan
Valentina Tereshkova;Tereshkova|Tokoh|Kosmonot Soviet yang menjadi perempuan pertama terbang ke antariksa pada 1963
Laika|Tokoh|Anjing jalanan asal Moskow yang menjadi makhluk hidup pertama mengorbit Bumi pada 1957

# ===== Misi, wahana & teleskop =====
Apollo 11;Apolo 11;Apollo11|Misi|Misi berawak yang mendaratkan manusia pertama di Bulan pada 20 Juli 1969
Sputnik 1;Sputnik|Wahana|Satelit buatan pertama di dunia, diluncurkan Uni Soviet pada 4 Oktober 1957
Voyager 1;Voyager|Wahana|Benda buatan manusia terjauh dari Bumi, meluncur 1977 membawa piringan emas berisi suara dan salam dunia
Cassini-Huygens;Cassini Huygens;Cassini|Wahana|Wahana gabungan NASA-ESA yang mengorbit Saturnus selama 13 tahun dan menurunkan pendarat ke Titan
New Horizons|Wahana|Wahana NASA yang pertama kali melintas dekat Pluto pada Juli 2015
Juno|Wahana|Wahana NASA yang mengorbit Jupiter sejak 2016 untuk mempelajari medan magnet dan interior planet raksasa itu
Curiosity|Wahana|Penjelajah seukuran mobil milik NASA yang mendarat di Kawah Gale, Mars, pada 2012
Perseverance|Wahana|Penjelajah Mars NASA yang mendarat di Kawah Jezero pada 2021 bersama helikopter mungil Ingenuity
Parker Solar Probe|Wahana|Wahana NASA yang terbang menembus korona dan menjadi benda buatan manusia terdekat dengan Matahari
Rosetta|Wahana|Wahana ESA yang mengorbit komet 67P dan menurunkan pendarat kecil bernama Philae pada 2014
Pesawat Ulang-alik;Space Shuttle;Shuttle;Pesawat Ulang Alik|Wahana|Pesawat orbit NASA yang bisa dipakai berkali-kali, program berakhir pada 2011 setelah 135 misi
Saturn V;Saturn 5|Wahana|Roket raksasa era 1960-an setinggi sekitar 110 meter yang mengangkut astronaut Apollo ke Bulan
Stasiun Luar Angkasa Internasional;ISS;Stasiun Antariksa Internasional;International Space Station|Wahana|Laboratorium raksasa yang mengorbit sekitar 400 km di atas Bumi dan dihuni terus-menerus sejak tahun 2000
Teleskop Hubble;Hubble Space Telescope;HST;Teleskop Antariksa Hubble|Teleskop|Teleskop antariksa yang mengorbit Bumi sejak 1990 dan menghasilkan foto-foto ikonik alam semesta dalam cahaya tampak
Teleskop James Webb;James Webb;JWST;Webb;James Webb Space Telescope|Teleskop|Teleskop antariksa inframerah bercermin emas yang beroperasi di titik Lagrange L2 sejak peluncurannya Desember 2021
Satelit Palapa;Palapa|Indonesia|Satelit komunikasi domestik pertama Indonesia, diluncurkan 1976 dengan nama dari sumpah Gajah Mada
Observatorium Bosscha;Bosscha;Observatorium Bosscha Lembang|Indonesia|Observatorium astronomi tertua di Indonesia, berdiri di Lembang, Bandung Barat, sejak 1923
LAPAN;Lembaga Penerbangan dan Antariksa Nasional|Indonesia|Lembaga antariksa nasional Indonesia yang sejak 2021 melebur ke dalam BRIN
`
