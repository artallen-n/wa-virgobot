// modul/tebaktokoh/index.js — tebak tokoh Indonesia & dunia dari petunjuk, hanya di grup aktif (state di memori saja)
const TIME_MS = 60 * 1000
const HINT_AT_MS = 30 * 1000
const NEXT_DELAY_MS = 6 * 1000
const REWARD_WALLET = 2500
const REWARD_XP = 15
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000

// nama utama;alias1;alias2|petunjuk
const RAW = `Soekarno;Sukarno;Ir Soekarno;Bung Karno|Proklamator kemerdekaan sekaligus Presiden pertama Republik Indonesia
Mohammad Hatta;Moh Hatta;Bung Hatta;Hatta|Wakil Presiden pertama Indonesia, dikenal sebagai Bapak Koperasi
R.A. Kartini;Kartini;Raden Adjeng Kartini|Pahlawan emansipasi wanita asal Jepara, penulis buku Habis Gelap Terbitlah Terang
Ki Hajar Dewantara;Ki Hadjar Dewantara;Soewardi Soerjaningrat|Bapak Pendidikan Nasional Indonesia, pendiri Taman Siswa
Jenderal Soedirman;Soedirman;Sudirman;Jendral Sudirman|Panglima besar TNI pertama yang memimpin perang gerilya meski sedang sakit paru-paru
Pangeran Diponegoro;Diponegoro|Pemimpin Perang Jawa (1825–1830) melawan pemerintah kolonial Belanda
Cut Nyak Dien;Cut Nyak Dhien|Pahlawan wanita asal Aceh yang berjuang melawan Belanda setelah suaminya Teuku Umar gugur
Pattimura;Thomas Matulessy|Pahlawan nasional asal Maluku yang memimpin perlawanan di Benteng Duurstede
Tuanku Imam Bonjol;Imam Bonjol|Pemimpin Perang Padri di Sumatera Barat
Sultan Hasanuddin|Raja Gowa ke-16 dari Sulawesi Selatan yang dijuluki Ayam Jantan dari Timur
Sisingamangaraja XII;Sisingamangaraja|Raja sekaligus pahlawan nasional asal tanah Batak yang berjuang melawan Belanda
B.J. Habibie;BJ Habibie;Habibie;Bacharuddin Jusuf Habibie|Presiden RI ke-3 yang juga ahli dirgantara dan dijuluki Bapak Teknologi Indonesia
Abdurrahman Wahid;Gus Dur|Presiden RI ke-4 yang dikenal sebagai Bapak Pluralisme
Soeharto;Suharto|Presiden RI ke-2 yang menjabat selama 32 tahun pada era Orde Baru
Tan Malaka|Pahlawan nasional dan pemikir pergerakan kemerdekaan, penulis buku Madilog
Wage Rudolf Supratman;WR Supratman;Supratman|Pencipta lagu kebangsaan Indonesia Raya
Dewi Sartika|Tokoh perintis pendidikan untuk kaum wanita asal Jawa Barat, pendiri Sakola Istri
Raden Saleh|Pelukis romantisme Indonesia abad ke-19 yang terkenal dengan lukisan Penangkapan Pangeran Diponegoro
Chairil Anwar|Penyair angkatan 45 yang dijuluki Si Binatang Jalang, penulis puisi Aku
Pramoedya Ananta Toer;Pramoedya|Sastrawan besar Indonesia penulis Tetralogi Buru (Bumi Manusia)
Gajah Mada|Mahapatih Kerajaan Majapahit yang mengucapkan Sumpah Palapa
Hayam Wuruk|Raja keempat Kerajaan Majapahit yang membawa kejayaan Nusantara bersama Gajah Mada
Sunan Kalijaga;Kalijaga|Salah satu wali penyebar Islam di Jawa yang berdakwah lewat wayang dan gamelan
Susi Susanti|Legenda bulu tangkis putri Indonesia peraih medali emas Olimpiade Barcelona 1992
Rudy Hartono|Legenda bulu tangkis Indonesia yang menjuarai All England sebanyak 8 kali
Albert Einstein;Einstein|Fisikawan pencetus teori relativitas (E = mc²) dan peraih Nobel Fisika 1921
Isaac Newton;Newton|Ilmuwan Inggris perumus hukum gravitasi dan tiga hukum gerak
Nikola Tesla;Tesla|Penemu sistem arus listrik bolak-balik (AC) dan kumparan bertegangan tinggi
Thomas Alva Edison;Thomas Edison;Edison|Penemu asal Amerika yang mengembangkan lampu pijar komersial dan fonograf
Alexander Graham Bell;Graham Bell|Tokoh yang dikenal sebagai penemu telepon pertama
Wright Bersaudara;Orville Wright;Wilbur Wright|Dua bersaudara asal Amerika yang berhasil menerbangkan pesawat terbang bermesin pertama
Marie Curie;Curie|Ilmuwan wanita pertama peraih dua Hadiah Nobel (Fisika dan Kimia), penemu radium dan polonium
Galileo Galilei;Galileo|Astronom Italia pendukung teori heliosentris yang menyempurnakan teleskop
Charles Darwin;Darwin|Naturalis Inggris pencetus teori evolusi lewat seleksi alam dalam buku On the Origin of Species
Louis Pasteur;Pasteur|Ilmuwan Prancis penemu teknik pemanasan untuk membunuh kuman pada susu, juga pembuat vaksin rabies
Stephen Hawking;Hawking|Fisikawan teoretis Inggris penulis A Brief History of Time yang meneliti lubang hitam
Alan Turing;Turing|Matematikawan Inggris perintis ilmu komputer dan pemecah kode Enigma pada Perang Dunia II
Tim Berners-Lee;Berners-Lee|Ilmuwan komputer Inggris penemu World Wide Web (WWW)
Steve Jobs;Jobs|Salah satu pendiri Apple yang memopulerkan iPhone dan komputer Macintosh
Bill Gates;Gates|Salah satu pendiri Microsoft yang memopulerkan sistem operasi Windows
Mark Zuckerberg;Zuckerberg|Pendiri jejaring sosial Facebook (Meta)
Elon Musk;Musk|Pengusaha teknologi di balik SpaceX dan Tesla
Leonardo da Vinci;Da Vinci|Seniman dan ilmuwan Renaisans Italia pelukis Mona Lisa dan The Last Supper
Pablo Picasso;Picasso|Pelukis asal Spanyol yang memelopori aliran seni kubisme
Vincent van Gogh;Van Gogh|Pelukis pasca-impresionis Belanda pencipta lukisan The Starry Night
Ludwig van Beethoven;Beethoven|Komponis musik klasik asal Jerman yang tetap berkarya meski kehilangan pendengaran
Wolfgang Amadeus Mozart;Mozart|Komponis musik klasik asal Austria yang jenius sejak kanak-kanak
William Shakespeare;Shakespeare|Sastrawan dan dramawan Inggris penulis Romeo and Juliet serta Hamlet
Aristoteles;Aristotle|Filsuf Yunani kuno murid Plato dan guru dari Aleksander Agung
Socrates|Filsuf Yunani kuno yang terkenal dengan metode tanya jawab dan kalimat "Aku tahu bahwa aku tidak tahu"
Cleopatra|Ratu terakhir Kerajaan Ptolemaik di Mesir Kuno
Julius Caesar;Caesar|Jenderal dan negarawan Romawi yang terkenal dengan ucapan "Veni, Vidi, Vici"
Napoleon Bonaparte;Napoleon|Kaisar Prancis dan panglima perang ulung yang akhirnya diasingkan ke Saint Helena
Nelson Mandela;Mandela|Tokoh anti-apartheid yang menjadi Presiden kulit hitam pertama Afrika Selatan
Mahatma Gandhi;Gandhi|Pemimpin kemerdekaan India yang memperjuangkan perlawanan tanpa kekerasan (ahimsa)
Martin Luther King Jr;Martin Luther King|Aktivis hak sipil Amerika Serikat yang terkenal dengan pidato "I Have a Dream"
Neil Armstrong;Armstrong|Astronaut Amerika Serikat yang menjadi manusia pertama menginjakkan kaki di Bulan
Yuri Gagarin;Gagarin|Kosmonaut Uni Soviet yang menjadi manusia pertama di luar angkasa
Christopher Columbus;Columbus|Penjelajah asal Genoa yang memimpin pelayaran melintasi Samudra Atlantik pada 1492
Marco Polo|Pedagang dan penjelajah asal Venesia yang menempuh Jalur Sutra hingga ke Tiongkok
Ibnu Sina;Avicenna|Cendekiawan Muslim abad pertengahan di bidang kedokteran, penulis buku Al-Qanun fi al-Tibb
Al-Khawarizmi;Al Khwarizmi|Matematikawan Muslim penemu konsep aljabar dan asal kata "algoritma"
Mohammad Yamin;Muhammad Yamin;Moh Yamin|Tokoh Sumpah Pemuda yang merumuskan naskah ikrar 1928, juga sastrawan asal Sawahlunto
Sutan Sjahrir;Sjahrir;Syahrir;Sutan Syahrir|Perdana Menteri pertama Indonesia setelah kemerdekaan
Ahmad Yani;Jenderal Ahmad Yani|Panglima Angkatan Darat yang gugur dalam peristiwa G30S/PKI 1965
Dr. Soetomo;Dr Soetomo;Soetomo;Sutomo;Dokter Soetomo|Dokter lulusan STOVIA yang mendirikan Budi Utomo pada 1908
Cipto Mangunkusumo;Dr Cipto Mangunkusumo;Tjipto Mangoenkoesoemo|Dokter pergerakan nasional, salah satu dari Tiga Serangkai pendiri Indische Partij
Douwes Dekker;Ernest Douwes Dekker;Danudirja Setiabudi;Setiabudi|Tokoh peranakan Indo-Belanda, salah satu dari Tiga Serangkai pendiri Indische Partij
Cut Meutia|Pahlawan perempuan Aceh yang gugur pada 1910 setelah bertahun-tahun melawan Belanda
Teuku Umar|Pejuang Aceh yang berpura-pura membantu Belanda lalu berbalik melawan mereka
Sultan Agung;Sultan Agung Hanyokrokusumo|Raja Mataram Islam yang dua kali menyerang Batavia pada 1628 dan 1629
Raden Wijaya|Pendiri sekaligus raja pertama Kerajaan Majapahit
Ken Arok|Pendiri Kerajaan Singasari yang berasal dari rakyat jelata
Purnawarman|Raja Tarumanegara yang jejak telapak kakinya diabadikan pada prasasti Ciaruteun
Hamengkubuwono IX;Sri Sultan Hamengkubuwono IX;Sultan HB IX|Sultan Yogyakarta yang pernah menjabat Wakil Presiden RI di era Soeharto
Adam Malik|Wakil Presiden RI ke-3 yang sebelumnya lama menjabat Menteri Luar Negeri
Megawati Soekarnoputri;Megawati;Megawati Sukarnoputri|Presiden RI ke-5, perempuan pertama yang menjabat sebagai presiden
Susilo Bambang Yudhoyono;SBY;Yudhoyono|Presiden pertama yang dipilih langsung oleh rakyat dan menjabat dua periode
Joko Widodo;Jokowi|Presiden RI ke-7 yang sebelumnya menjabat Wali Kota Surakarta dan Gubernur DKI Jakarta
Hamka;Buya Hamka|Ulama dan sastrawan penulis novel Tenggelamnya Kapal Van Der Wijck
W.S. Rendra;WS Rendra;Rendra|Penyair dan dramawan berjuluk Burung Merak
Ismail Marzuki|Komponis pencipta lagu Halo-Halo Bandung dan Rayuan Pulau Kelapa
Gesang|Komponis keroncong asal Solo pencipta lagu Bengawan Solo
Rhoma Irama|Musisi yang berjuluk Raja Dangdut dan memimpin grup Soneta
Chrisye|Penyanyi pop legendaris yang melantunkan Lilin-Lilin Kecil dan Gita Cinta
Taufik Hidayat|Pebulu tangkis peraih emas tunggal putra Olimpiade Athena 2004
Alan Budikusuma|Pebulu tangkis peraih emas tunggal putra Olimpiade Barcelona 1992
Liem Swie King|Pebulu tangkis era 1980-an yang terkenal dengan jumping smash dan tiga kali juara All England
Bung Tomo|Pemimpin yang membakar semangat arek-arek Surabaya lewat pidato radio pada 10 November 1945
I Gusti Ngurah Rai;Ngurah Rai|Pahlawan Bali pemimpin perang puputan di Margarana pada 1946
Martha Christina Tiahahu;Martha Tiahahu|Pejuang perempuan belia dari Maluku yang bertempur bersama Pattimura
Laksamana Malahayati;Malahayati|Laksamana perempuan dari Kesultanan Aceh yang memimpin armada Inong Balee
Raja Ali Haji|Pujangga Riau penulis Gurindam Dua Belas
Abraham Lincoln;Lincoln|Presiden AS ke-16 yang menghapus perbudakan dan berpidato di Gettysburg
George Washington;Washington|Presiden pertama Amerika Serikat sekaligus panglima perang kemerdekaannya
Winston Churchill;Churchill|Perdana Menteri Inggris yang memimpin negaranya pada Perang Dunia II
Mao Zedong;Mao;Mao Tse-tung|Pemimpin yang memproklamasikan berdirinya Republik Rakyat Tiongkok pada 1949
Sun Yat-sen;Sun Yat Sen|Bapak pendiri Republik Tiongkok modern, tokoh sentral revolusi 1911 yang menumbangkan dinasti Qing
Ratu Elizabeth II;Elizabeth II;Queen Elizabeth;Ratu Elizabeth|Ratu Inggris dengan masa pemerintahan terpanjang, sekitar 70 tahun
Joan of Arc;Jeanne d'Arc;Jeanne d Arc|Gadis petani Prancis yang memimpin pasukan dalam Perang Seratus Tahun dan dibakar pada 1431
Genghis Khan;Jenghis Khan;Chinggis Khan;Gengis Khan|Pendiri Kekaisaran Mongol yang wilayahnya membentang dari Asia Timur hingga Eropa Timur
Alexander Agung;Alexander the Great;Aleksander Agung;Iskandar Agung|Raja Makedonia yang menaklukkan Persia hingga India sebelum wafat di usia sekitar 32 tahun
Muhammad Al-Fatih;Muhammad Al Fatih;Mehmed II;Sultan Muhammad Al-Fatih;Sultan Mehmed II|Sultan Utsmani yang menaklukkan Konstantinopel pada 1453
Salahuddin Al-Ayyubi;Saladin;Shalahuddin Al Ayyubi;Salahuddin Al Ayyubi|Panglima Muslim yang merebut kembali Yerusalem dari pasukan Salib pada 1187
Ibnu Khaldun;Ibn Khaldun|Cendekiawan Muslim pelopor sosiologi penulis kitab Muqaddimah
Ibnu Battuta;Ibnu Batutah;Ibn Battuta|Penjelajah Muslim asal Maroko yang menempuh perjalanan puluhan tahun melintasi tiga benua
Cheng Ho;Laksamana Cheng Ho;Zheng He|Laksamana Muslim Tiongkok yang memimpin armada besar berlayar hingga Nusantara pada abad ke-15
Vasco da Gama|Penjelajah Portugal yang membuka jalur laut dari Eropa ke India pada 1498
Ferdinand Magellan;Magellan;Magelhaens|Penjelajah yang ekspedisinya berhasil mengelilingi dunia pertama kali, namun ia sendiri tewas di Filipina
James Cook;Kapten James Cook|Penjelajah Inggris yang memetakan Pasifik dan pantai timur Australia
Mother Teresa;Bunda Teresa;Ibu Teresa|Biarawati peraih Nobel Perdamaian 1979 yang melayani kaum miskin di Kalkuta
Malala Yousafzai;Malala|Aktivis pendidikan perempuan asal Pakistan, peraih Nobel Perdamaian termuda
Anne Frank|Gadis Yahudi penulis buku harian saat bersembunyi dari Nazi di Amsterdam
Charlie Chaplin;Chaplin|Aktor film bisu bertopi bowler dan berkumis kecil yang memerankan tokoh gelandangan
Walt Disney|Pendiri studio animasi sekaligus pencipta tokoh Mickey Mouse
Michael Jackson|Penyanyi berjuluk Raja Pop yang terkenal dengan lagu Thriller dan gerakan moonwalk
Lionel Messi;Messi|Pesepak bola Argentina peraih Piala Dunia 2022 dan delapan Ballon d'Or
Cristiano Ronaldo;Ronaldo;CR7|Penyerang asal Portugal dengan rekor gol terbanyak sepanjang masa di level internasional
Pele;Pelé|Legenda sepak bola Brasil peraih tiga Piala Dunia
Diego Maradona;Maradona|Legenda sepak bola Argentina pencetak gol Tangan Tuhan pada Piala Dunia 1986
Muhammad Ali;Cassius Clay|Petinju legendaris yang menyebut dirinya Sang Terhebat dan terbang seperti kupu-kupu menyengat seperti lebah
Usain Bolt;Bolt|Pelari asal Jamaika pemegang rekor dunia lari 100 m dan 200 m
Michael Jordan|Legenda bola basket yang bernomor punggung 23 bersama Chicago Bulls
Sigmund Freud;Freud|Bapak psikoanalisis asal Austria yang mempopulerkan alam bawah sadar
Karl Marx;Marx|Filsuf Jerman penulis Das Kapital
Plato;Platon|Filsuf Yunani murid Socrates yang mendirikan Akademi di Athena
Pythagoras;Phytagoras|Matematikawan Yunani yang namanya melekat pada teorema segitiga siku-siku
Archimedes|Ilmuwan Yunani yang konon berseru Eureka saat menemukan prinsip daya apung
Gregor Mendel;Mendel|Biarawan yang menemukan hukum pewarisan sifat lewat percobaan kacang ercis
Johannes Gutenberg;Gutenberg|Penemu mesin cetak dengan huruf bergerak di Eropa pada abad ke-15
James Watt;Watt|Insinyur Skotlandia yang menyempurnakan mesin uap
Ada Lovelace;Lovelace|Matematikawan Inggris yang dianggap programmer komputer pertama
Johann Sebastian Bach;Bach|Komponis Jerman era Barok pencipta Brandenburg Concertos
Frederic Chopin;Chopin|Komponis dan pianis romantik asal Polandia
Claude Monet;Monet|Pelukis Prancis pelopor impresionisme yang terkenal dengan lukisan bunga teratai
Frida Kahlo;Kahlo|Pelukis perempuan Meksiko yang terkenal lewat potret dirinya
Salvador Dali;Dali|Pelukis surealis Spanyol yang terkenal dengan lukisan jam meleleh
Rembrandt;Rembrandt van Rijn|Pelukis Belanda masa keemasan pencipta lukisan The Night Watch
Michelangelo|Seniman Italia yang melukis langit-langit Kapel Sistina dan memahat patung David
J.K. Rowling;JK Rowling;Rowling|Penulis Inggris pencipta seri petualangan penyihir bekas luka petir
Agatha Christie;Christie|Penulis novel misteri pencipta detektif Hercule Poirot dan Miss Marple
Leo Tolstoy;Tolstoy;Leo Tolstoi|Sastrawan Rusia penulis novel War and Peace
Victor Hugo;Hugo|Sastrawan Prancis penulis novel Les Misérables
Hans Christian Andersen;Andersen|Penulis dongeng asal Denmark pencipta The Little Mermaid dan Itik Buruk Rupa
Ernest Hemingway;Hemingway|Novelis Amerika peraih Nobel Sastra penulis The Old Man and the Sea
Mark Twain;Twain|Novelis Amerika pencipta tokoh Tom Sawyer dan Huckleberry Finn
Rabindranath Tagore;Tagore|Penyair India yang menjadi orang Asia pertama peraih Nobel Sastra pada 1913
Agus Salim;Haji Agus Salim|Diplomat berjuluk The Grand Old Man yang menguasai banyak bahasa
Fatmawati;Fatmawati Soekarno|Penjahit bendera pusaka Merah Putih
Sayuti Melik|Pengetik naskah Proklamasi Kemerdekaan
Pangeran Antasari;Antasari|Pemimpin Perang Banjar di Kalimantan Selatan
Sultan Ageng Tirtayasa;Ageng Tirtayasa|Raja Banten yang gigih menentang VOC pada abad ke-17
Kertanegara|Raja terakhir Singasari yang menolak utusan Kubilai Khan
Djuanda Kartawidjaja;Juanda;Djuanda|Perdana Menteri pencetus deklarasi yang menyatukan wilayah laut Indonesia pada 1957
Prabowo Subianto;Prabowo|Presiden RI ke-8 yang dilantik pada Oktober 2024
Sri Mulyani;Sri Mulyani Indrawati|Ekonom perempuan Indonesia yang pernah menjadi Direktur Pelaksana Bank Dunia
Andrea Hirata|Penulis novel Laskar Pelangi
Tere Liye|Penulis novel Hafalan Shalat Delisa dan serial Bumi
Sapardi Djoko Damono;Sapardi|Penyair penulis Hujan Bulan Juni
Affandi|Maestro lukis Indonesia yang melukis dengan memencet cat langsung dari tabung
Benyamin Sueb;Benyamin S;Benyamin|Seniman Betawi legendaris pemeran Babe Sabeni dalam sinetron Si Doel Anak Sekolahan
Iwan Fals|Musisi pelantun Bento dan Oemar Bakri
Didi Kempot|Penyanyi campursari berjuluk The Godfather of Broken Heart
Greysia Polii|Ganda putri Indonesia peraih emas Olimpiade Tokyo bersama Apriyani
Eko Yuli Irawan;Eko Yuli|Lifter Indonesia peraih medali di empat Olimpiade berturut-turut sejak Beijing 2008
Elvis Presley;Elvis|Penyanyi Amerika berjuluk King of Rock and Roll
Bruce Lee|Aktor laga pendiri aliran bela diri Jeet Kune Do
Nicolaus Copernicus;Copernicus;Kopernikus|Astronom Polandia yang menyatakan Bumi mengelilingi Matahari lewat buku De revolutionibus
Alexander Fleming;Fleming|Ilmuwan Skotlandia penemu penisilin
Edward Jenner;Jenner|Dokter Inggris pelopor vaksin cacar
Dmitri Mendeleev;Mendeleev|Ilmuwan Rusia penyusun tabel periodik unsur
Konfusius;Confucius;Kong Hu Cu|Filsuf Tiongkok kuno yang ajarannya menekankan bakti dan tata krama
Florence Nightingale;Nightingale|Pelopor keperawatan modern berjuluk Wanita Pembawa Lampu
Helen Keller;Keller|Penulis dan aktivis yang tunanetra sekaligus tunarungu
Frans Kaisiepo|Pahlawan nasional dari Papua yang wajahnya ada di uang Rp10.000 emisi 2016
Mohammad Husni Thamrin;MH Thamrin;Husni Thamrin;Thamrin|Tokoh Betawi anggota Volksraad yang namanya dipakai jalan protokol utama di Jakarta Pusat
Sultan Mahmud Badaruddin II;Mahmud Badaruddin|Sultan Palembang yang gigih melawan Inggris dan Belanda
Nyi Ageng Serang|Pejuang perempuan lanjut usia yang ikut memimpin pasukan dalam Perang Jawa
Rasuna Said;HR Rasuna Said|Orator perempuan asal Sumatera Barat yang pernah dipenjara Belanda karena pidatonya
Maria Walanda Maramis|Pelopor pendidikan perempuan Minahasa pendiri organisasi PIKAT
Hasyim Asy'ari;KH Hasyim Asyari|Ulama pendiri Nahdlatul Ulama
Ahmad Dahlan;KH Ahmad Dahlan|Ulama Yogyakarta pendiri Muhammadiyah
Samanhudi;Haji Samanhudi|Pedagang batik Solo pendiri Sarekat Dagang Islam
Tjokroaminoto;HOS Tjokroaminoto;Cokroaminoto|Pemimpin Sarekat Islam yang rumahnya di Surabaya menjadi tempat indekos para tokoh muda
Wahidin Sudirohusodo;Dokter Wahidin|Dokter penggagas dana pelajar yang mengilhami lahirnya Budi Utomo
Laksamana Maeda;Maeda|Perwira Jepang yang rumahnya dipakai untuk menyusun naskah Proklamasi
Raden Patah|Sultan pertama Kesultanan Demak
Ratu Shima;Ratu Sima|Penguasa perempuan Kerajaan Kalingga yang terkenal sangat tegas
Sunan Kudus|Wali penyebar Islam yang mendirikan masjid bermenara mirip candi
Sunan Ampel|Wali yang berdakwah dari kawasan Ampel Denta di Surabaya
Butet Manurung|Perintis Sokola Rimba untuk anak-anak Orang Rimba
Christine Hakim|Aktris senior pemeran utama film Tjoet Nja' Dhien
Joe Taslim|Aktor Indonesia mantan atlet judo yang memerankan Sub-Zero di film Mortal Kombat
Iko Uwais|Pesilat pemeran utama film The Raid
Anggun;Anggun C Sasmi|Penyanyi kelahiran Jakarta yang sukses di Prancis lewat lagu Snow on the Sahara
Lalu Muhammad Zohri;Zohri|Pelari muda asal Lombok juara dunia junior 100 meter tahun 2018
Marcus Fernaldi Gideon;Marcus Gideon|Pasangan ganda putra Kevin Sanjaya yang dijuluki bagian dari The Minions
Nicolas Otto;Nikolaus Otto|Insinyur Jerman pengembang mesin bensin empat langkah
Karl Benz;Carl Benz|Insinyur Jerman pembuat mobil bermesin bensin praktis pertama
Henry Ford|Pengusaha mobil Amerika yang memopulerkan ban berjalan untuk produksi massal
Michael Faraday;Faraday|Ilmuwan Inggris penemu induksi elektromagnetik
Alessandro Volta;Volta|Ilmuwan Italia pembuat baterai pertama
John Dalton;Dalton|Ilmuwan Inggris pencetus teori atom modern yang juga meneliti buta warna
Ernest Rutherford;Rutherford|Fisikawan kelahiran Selandia Baru yang menemukan inti atom
Niels Bohr;Bohr|Fisikawan Denmark dengan model atom berkulit elektron
Johannes Kepler;Kepler|Astronom Jerman perumus tiga hukum gerak planet
Valentina Tereshkova;Tereshkova|Perempuan pertama yang terbang ke luar angkasa
Amelia Earhart|Pilot perempuan pertama yang terbang solo melintasi Atlantik
Edmund Hillary;Hillary|Pendaki Selandia Baru yang bersama Tenzing Norgay pertama mencapai puncak Everest
Marco van Basten;Van Basten|Striker Belanda pencetak gol voli legendaris di final Euro 1988
Ariana Grande|Penyanyi pop Amerika pelantun Thank U, Next
Taylor Swift|Penyanyi Amerika di balik rangkaian konser The Eras Tour
Freddie Mercury|Vokalis band Queen
John Lennon;Lennon|Anggota The Beatles yang menulis lagu Imagine
Bob Marley|Musisi Jamaika ikon musik reggae
Hayao Miyazaki;Miyazaki|Sutradara Jepang salah satu pendiri Studio Ghibli
Akira Toriyama|Komikus Jepang pencipta Dragon Ball
Eiichiro Oda|Komikus Jepang pencipta One Piece
Fujiko F. Fujio;Fujiko Fujio|Nama pena komikus pencipta Doraemon
Arthur Conan Doyle;Conan Doyle|Penulis Inggris pencipta detektif Sherlock Holmes
Jules Verne|Penulis Prancis Perjalanan Keliling Dunia dalam 80 Hari
Antoine de Saint-Exupery;Saint Exupery|Penulis sekaligus pilot Prancis pengarang Pangeran Kecil
Kubilai Khan|Cucu pendiri Kekaisaran Mongol yang mendirikan Dinasti Yuan
Qin Shi Huang|Kaisar pertama Tiongkok bersatu yang makamnya dijaga pasukan terakota
Simon Bolivar;Bolivar|Pembebas sejumlah negara Amerika Selatan yang namanya diabadikan sebagai nama negara
Ho Chi Minh|Pemimpin kemerdekaan Vietnam`

const ENTRIES = RAW.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [rawNames, ...h] = l.split('|')
  const names = rawNames.split(';').map((s) => s.trim()).filter(Boolean)
  return { name: names[0], names, hint: h.join('|').trim() }
}).filter((e) => e.names.length && e.hint)

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

function maskInitials(name) {
  return name.split(/\s+/).map((w) => {
    const clean = w.replace(/[^a-zA-Z0-9]/g, '')
    if (!clean) return w
    return w[0].toUpperCase() + '_'.repeat(Math.max(1, clean.length - 1))
  }).join(' ')
}

module.exports = (api) => {
  const games = new Map()
  const lastEnd = new Map()
  const bags = new Map()
  const lastWord = new Map()
  const hourly = new Map()

  function nextEntry(jid) {
    let bag = bags.get(jid)
    if (!bag || !bag.length) {
      bag = ENTRIES.slice()
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]] }
      const lw = lastWord.get(jid)
      if (bag.length > 1 && bag[bag.length - 1].name === lw) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t }
      bags.set(jid, bag)
    }
    const e = bag.pop()
    lastWord.set(jid, e.name)
    return e
  }

  const say = async (jid, content) => {
    const sock = api.getSock()
    if (!sock) return
    try { await sock.sendMessage(jid, content) } catch (e) { api.log(`⚠️ tebaktokoh: gagal kirim ke ${jid} (${String(e.message).split('\n')[0]})`) }
  }

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.t1); clearTimeout(g.t2)
    games.delete(jid)
    lastEnd.set(jid, Date.now())
    if (api.quiz) api.quiz.end(jid, 'tebaktokoh')
    return g
  }

  function startGame(jid) {
    const entry = nextEntry(jid)
    const g = { entry, started: Date.now(), t1: null, t2: null }
    g.t1 = setTimeout(() => {
      if (games.get(jid) !== g) return
      say(jid, { text: `💡 *PETUNJUK TAMBAHAN*\n${api.THIN}\n🔤 Pola nama: \`${maskInitials(entry.name)}\`\n⏱️ Sisa waktu ${Math.round((TIME_MS - HINT_AT_MS) / 1000)} detik` })
    }, HINT_AT_MS)
    g.t2 = setTimeout(() => {
      if (games.get(jid) !== g) return
      clearGame(jid)
      say(jid, { text: `⌛ *WAKTU HABIS*\n${api.THIN}\nJawabannya: *${entry.name}*\nKetik *.tebaktokoh* untuk soal baru.` })
    }, TIME_MS)
    if (g.t1.unref) { g.t1.unref(); g.t2.unref() }
    games.set(jid, g)
    return g
  }

  function giveReward(key) {
    if (!key) return { note: '📝 Belum terdaftar, jadi tanpa hadiah. Ketik *.daftar* untuk ikut dapat hadiah.' }
    const rec = api.userData[key]
    if (!rec) return { note: '📝 Belum terdaftar, jadi tanpa hadiah. Ketik *.daftar* untuk ikut dapat hadiah.' }
    if (api.judolGet(key)?.sudahmati) return { note: '👻 Arwah tidak menerima hadiah.' }
    const now = Date.now()
    const list = (hourly.get(key) || []).filter((t) => now - t < HOUR_MS)
    if (list.length >= REWARD_PER_HOUR) { hourly.set(key, list); return { note: `⏳ Batas hadiah ${REWARD_PER_HOUR}x per jam tercapai, kali ini tanpa hadiah.` } }
    list.push(now); hourly.set(key, list)
    const before = rec.wallet
    rec.wallet = Math.min(api.WALLET_MAX, before + REWARD_WALLET)
    const r = api.level?.addXp(key, REWARD_XP)
    api.userSave()
    return { wallet: rec.wallet - before, xp: r ? REWARD_XP : 0, levelUp: r?.levelUp || null, rec }
  }

  async function run(c) {
    const { isGroup, jid, arg, reply } = c
    if (!isGroup) return reply('❌ *.tebaktokoh* hanya bisa dimainkan di grup.')
    const sub = arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'menyerah' || sub === 'skip') {
      const g = clearGame(jid)
      if (!g) return reply('ℹ️ Tidak ada soal tebak tokoh yang sedang berjalan.')
      return reply(`🏳️ *MENYERAH*\n${api.THIN}\nJawabannya: *${g.entry.name}*\nKetik *.tebaktokoh* untuk soal baru.`)
    }
    const cur = games.get(jid)
    if (cur) {
      const sisa = Math.max(1, Math.ceil((TIME_MS - (Date.now() - cur.started)) / 1000))
      return reply(`🧑‍🏫 Masih ada soal berjalan!\n📖 Petunjuk: ${cur.entry.hint}\n⏱️ Sisa ${sisa} detik. Jawab langsung di chat, atau *.tebaktokoh nyerah*.`)
    }
    const wait = NEXT_DELAY_MS - (Date.now() - (lastEnd.get(jid) || 0))
    if (wait > 0) return reply(`⏳ Tunggu ${Math.ceil(wait / 1000)} detik lagi untuk soal baru.`)
    if (api.quiz) {
      const q = api.quiz.tryStart(jid, 'tebaktokoh')
      if (!q.ok) return reply(`⏳ Grup ini masih bermain *${q.game}*. Selesaikan dulu sebelum *.tebaktokoh*.`)
    }
    const g = startGame(jid)
    api.log(`🧑‍🏫 tebaktokoh dimulai di ${jid}: ${g.entry.name}`)
    return reply(`🧑‍🏫 *TEBAK TOKOH*\n${api.THIN}\n📖 Petunjuk: ${g.entry.hint}\n⏱️ Waktu ${TIME_MS / 1000} detik. Jawab langsung di chat, tanpa perintah!\n🎁 Hadiah: ${api.rp(REWARD_WALLET)} + ${REWARD_XP} XP (perlu .daftar)`)
  }

  async function onText(c) {
    if (!c.isGroup) return false
    const g = games.get(c.jid)
    if (!g) return false
    if (c.text.length > 60) return false
    const guess = norm(c.text)
    if (!guess || !g.entry.names.some((n) => norm(n) === guess)) return false
    if (!clearGame(c.jid)) return false
    let key = null
    try { const me = await api.playerSelf(c); key = me.key } catch (e) { api.log(`⚠️ tebaktokoh: identitas pemenang gagal (${String(e.message).split('\n')[0]})`) }
    const rw = giveReward(key)
    const winner = c.msg.key.participant || c.msg.key.remoteJid
    let t = `🎉 *BENAR!*\n${api.THIN}\n@${api.num(winner)} menebak *${g.entry.name}*`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += `\n${rw.note}`
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    t += '\n\nKetik *.tebaktokoh* untuk soal baru.'
    api.log(`🧑‍🏫 tebaktokoh dijawab ${key || winner}: ${g.entry.name}`)
    await c.send({ text: t, mentions: [winner] }, { quoted: c.msg })
    return true
  }

  return {
    name: 'tebaktokoh',
    menuOrder: 47,
    menuGroup: '🧠 Kuis berhadiah (grup)',
    menus: {
      game: `▸ *.tebaktokoh* — tebak tokoh Indonesia & dunia, 60 dtk, Rp2.500 + 15 XP`,
    },
    cmds: ['.tebaktokoh'],
    run,
    onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { ENTRIES, norm, maskInitials, games, nextEntry },
  }
}
