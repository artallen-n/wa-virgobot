// modul/tebakanatomi/soal.js — bank soal .tebakanatomi (bukan perintah; loader hanya memuat index.js).
// Satu baris: nama utama;alias1;alias2|sistem/kategori|petunjuk
//   • kategori baru tampil di petunjuk detik ke-30; petunjuk TIDAK boleh memuat nama/alias jawabannya (termasuk potongan kata).
//   • nama dan alias harus unik di seluruh bank setelah norm (huruf kecil, tanpa spasi/tanda baca).
//   • isi hanya anatomi/faal tubuh manusia setingkat pelajaran sekolah; baris kosong dan baris berawalan # diabaikan; jangan memakai tanda |.
module.exports = `
# ===== Rangka =====
Tengkorak;Kranium;Cranium|Rangka|Kotak tulang pelindung otak yang tersusun dari beberapa tulang pipih dan menyatu lewat sambungan bergerigi
Rahang Bawah;Mandibula;Mandible|Rangka|Satu-satunya tulang kepala yang bisa digerakkan, berperan saat mengunyah dan berbicara
Tulang Pipi;Zigomatikus;Zygomatic Bone;Os Zygomaticum|Rangka|Tulang yang membentuk tonjolan di wajah bagian samping dan menjadi dasar rongga mata
Tulang Hyoid;Hyoid;Tulang Lidah|Rangka|Tulang berbentuk huruf U di leher yang tidak bersendi dengan tulang lain mana pun
Atlas;Tulang Atlas;C1|Rangka|Ruas leher paling atas yang menyangga kepala, namanya diambil dari raksasa pemikul langit dalam mitologi Yunani
Aksis;Axis;Tulang Aksis;C2|Rangka|Ruas leher kedua dengan tonjolan seperti poros sehingga kepala dapat menoleh ke kiri dan kanan
Tulang Belakang;Tulang Punggung;Vertebra;Kolumna Vertebralis;Columna Vertebralis|Rangka|Rangkaian 33 ruas yang menegakkan tubuh dan melindungi saraf pusat yang menjalar di dalamnya
Diskus Intervertebralis;Diskus;Intervertebral Disc;Cakram Intervertebral|Rangka|Bantalan penyerap guncangan di sela ruas punggung, bila bergeser dapat menjepit saraf dan dikenal sebagai HNP
Tulang Rusuk;Rusuk;Tulang Iga;Iga;Costae;Costa|Rangka|Dua belas pasang tulang melengkung yang melindungi jantung dan paru-paru
Tulang Dada;Sternum|Rangka|Tulang pipih panjang di tengah rongga dada tempat rusuk bagian depan bertaut
Tulang Selangka;Selangka;Klavikula;Clavicle|Rangka|Tulang ramping yang menghubungkan bahu dengan tulang dada, paling sering patah saat jatuh
Tulang Belikat;Belikat;Skapula;Scapula|Rangka|Tulang pipih segitiga di punggung atas yang menjadi tempat bertemunya sendi bahu
Humerus;Tulang Lengan Atas;Tulang Pangkal Lengan|Rangka|Tulang panjang yang membentang dari bahu hingga siku
Tulang Hasta;Ulna|Rangka|Tulang lengan bawah di sisi kelingking yang ujung atasnya membentuk tonjolan siku
Radius;Tulang Pengumpil;Pengumpil|Rangka|Tulang lengan bawah di sisi ibu jari yang ikut berputar saat telapak tangan ditengadahkan
Karpal;Carpal;Karpus;Tulang Pergelangan Tangan|Rangka|Delapan tulang kecil tersusun dua baris yang menyusun sambungan antara lengan bawah dan telapak
Falang;Phalanges;Phalanx;Tulang Jari;Ruas Jari|Rangka|Tulang-tulang pendek penyusun jari tangan dan kaki, tiap jari memiliki tiga kecuali ibu jari
Tulang Panggul;Pelvis;Tulang Pinggul;Os Coxae|Rangka|Cincin tulang yang menopang tubuh bagian atas dan melindungi organ di rongga bawah
Tulang Ekor;Koksigis;Coccyx|Rangka|Ujung bawah tulang punggung yang merupakan sisa ekor dari leluhur evolusioner manusia
Tulang Paha;Femur;Os Femur|Rangka|Tulang terpanjang, terberat, dan terkuat di tubuh, membentang dari pinggul ke lutut
Tempurung Lutut;Patela;Patella|Rangka|Tulang kecil berbentuk segitiga di depan sendi lutut yang melindungi sambungan itu
Tulang Kering;Tibia|Rangka|Tulang besar di tungkai bawah yang menahan hampir seluruh bobot tubuh dan bisa diraba di depan
Tulang Betis;Fibula|Rangka|Tulang ramping sejajar tulang kering di sisi luar tungkai bawah yang tidak banyak menanggung beban
Tulang Tumit;Kalkaneus;Calcaneus|Rangka|Tulang terbesar di kaki yang menjadi tumpuan belakang telapak dan tempat tendon terkuat melekat
Martil;Maleus;Malleus;Tulang Martil|Rangka|Tulang pendengaran pertama yang menempel pada gendang telinga, bentuknya seperti alat pemukul
Landasan;Inkus;Incus;Tulang Landasan|Rangka|Tulang pendengaran di tengah rantai tiga tulang kecil telinga, bentuknya seperti alas pandai besi
Sanggurdi;Stapes;Tulang Sanggurdi|Rangka|Tulang terkecil di tubuh manusia, panjangnya hanya sekitar tiga milimeter di telinga tengah
Sumsum Tulang;Sumsum Tulang Merah;Bone Marrow|Rangka|Jaringan lunak di rongga tulang tempat sel-sel darah dibuat
Tulang Rawan;Kartilago;Cartilage|Rangka|Jaringan lentur dan licin yang melapisi ujung sendi serta membentuk daun telinga dan ujung hidung
Ligamen;Ligament;Tali Sendi|Persendian|Pita jaringan ikat kuat yang menyambungkan tulang dengan tulang dan menstabilkan sendi
Tendon;Tendo;Urat Otot|Persendian|Jaringan ikat kuat yang menyambungkan otot dengan tulang sehingga tarikan otot dapat menggerakkan rangka
Tendon Achilles;Tendo Achilles;Tendon Calcaneus|Persendian|Tendon terbesar dan terkuat di tubuh yang menghubungkan otot tungkai belakang dengan tulang tumit
Meniskus;Meniscus|Persendian|Bantalan tulang rawan berbentuk bulan sabit di sendi lutut yang sering robek pada atlet
Sendi Peluru;Ball and Socket Joint|Persendian|Jenis sendi yang memungkinkan gerak ke segala arah, contohnya di bahu dan pinggul
Sendi Engsel;Hinge Joint|Persendian|Jenis sendi yang hanya bergerak pada satu arah seperti pintu, contohnya di siku dan lutut
Jakun;Buah Jakun;Buah Adam;Adam's Apple|Rangka|Tonjolan tulang rawan di depan leher yang menonjol pada pria setelah pubertas
Sinus;Sinus Paranasal|Rangka|Rongga berisi udara di tulang wajah sekitar hidung dan dahi yang menghangatkan udara dan meringankan tengkorak

# ===== Otot =====
Otot Bisep;Bisep;Biceps;Biseps|Otot|Otot di lengan atas bagian depan yang menekuk siku dan menonjol saat orang memamerkan kekuatan
Otot Trisep;Trisep;Triceps;Triseps|Otot|Otot tiga kepala di belakang lengan atas yang berfungsi meluruskan siku
Otot Deltoid;Deltoid|Otot|Otot berbentuk segitiga yang menutupi sendi bahu dan mengangkat lengan ke samping
Otot Pektoralis;Pektoralis;Pectoralis;Pectoralis Major|Otot|Otot berbentuk kipas yang menutupi rusuk bagian atas depan, dilatih lewat bench press
Rektus Abdominis;Rectus Abdominis;Abdominis;Otot Perut;Abs;Six Pack;Roti Sobek|Otot|Otot panjang di sisi depan tubuh bagian tengah yang tampak berpetak-petak pada orang berlemak rendah
Otot Trapezius;Trapezius;Trapezium|Otot|Otot berbentuk jajar genjang dari belakang kepala hingga punggung tengah yang mengangkat bahu
Latissimus Dorsi;Latissimus;Lats;Otot Punggung Lebar|Otot|Otot terlebar di badan yang menarik lengan ke bawah dan ke belakang, dilatih lewat pull-up
Gluteus Maksimus;Gluteus Maximus;Gluteus;Otot Bokong;Otot Pantat|Otot|Otot terbesar dalam tubuh yang membentuk bagian duduk dan penting untuk berdiri tegak serta berlari
Kuadrisep;Kuadriseps;Quadriceps;Otot Paha Depan|Otot|Kelompok empat kepala otot di depan paha yang meluruskan lutut
Hamstring;Otot Hamstring;Otot Paha Belakang|Otot|Kelompok tiga otot di sisi belakang paha yang menekuk lutut dan sering cedera pada pelari cepat
Gastroknemius;Gastrocnemius;Otot Betis|Otot|Otot berbentuk dua tonjolan di tungkai bawah bagian belakang yang bekerja saat menjinjit
Sartorius;Otot Sartorius;Otot Penjahit|Otot|Otot terpanjang di tubuh, melintang miring di paha dan membantu duduk bersila
Otot Masseter;Masseter;Otot Pengunyah|Otot|Otot di pipi samping yang menutup rahang saat mengunyah, dianggap paling kuat menurut ukurannya
Diafragma;Diafragma Pernapasan|Otot|Otot berbentuk kubah di bawah paru-paru yang menjadi penggerak utama pernapasan, kejangnya menimbulkan cegukan
Otot Jantung;Miokardium;Myocardium;Otot Kardiak|Otot|Jenis otot khusus pada dinding organ pemompa darah yang bekerja otomatis dan tak pernah beristirahat
Otot Polos;Smooth Muscle|Otot|Otot tak sadar tanpa garis-garis yang melapisi dinding usus, pembuluh darah, dan kandung kemih
Otot Lurik;Otot Rangka;Skeletal Muscle;Otot Serat Lintang|Otot|Otot bergaris-garis yang menempel pada tulang dan bisa digerakkan sesuai kehendak

# ===== Pencernaan =====
Lidah;Lingua;Tongue|Pencernaan|Otot lentur tanpa tulang di rongga mulut yang dipenuhi tonjolan kecil dan membantu menelan serta berbicara
Papila;Papila Lidah;Papilla|Pencernaan|Tonjolan-tonjolan kecil kasar di permukaan lidah yang menyimpan kuncup pengecap
Kuncup Pengecap;Taste Bud;Taste Buds;Tunas Pengecap|Indera|Sensor rasa mikroskopik berjumlah ribuan yang membedakan manis, asin, asam, pahit, dan gurih
Kelenjar Ludah;Glandula Salivaria;Salivary Gland|Pencernaan|Penghasil air liur yang mengandung enzim amilase untuk memulai pencernaan pati di mulut
Gigi Seri;Insisivus;Incisor|Pencernaan|Gigi bermata pipih di bagian depan mulut yang berfungsi memotong makanan
Gigi Taring;Taring;Kaninus;Canine|Pencernaan|Gigi runcing di samping gigi seri yang berfungsi merobek makanan
Geraham;Gigi Geraham;Molar|Pencernaan|Gigi besar bermahkota lebar di bagian belakang yang menggiling makanan
Email;Email Gigi;Enamel;Enamel Gigi|Pencernaan|Lapisan terluar mahkota gigi yang merupakan jaringan terkeras dalam tubuh manusia
Anak Tekak;Uvula|Pencernaan|Jaringan kecil yang menggantung di tengah langit-langit lunak bagian belakang mulut
Tonsil;Amandel;Tonsilla|Pencernaan|Sepasang gumpalan jaringan pertahanan di kiri dan kanan bagian belakang mulut yang kerap diangkat pada anak
Epiglotis;Epiglottis;Katup Tenggorok|Pernapasan|Penutup berbentuk daun yang menutup jalan napas saat menelan agar makanan tidak masuk ke paru-paru
Kerongkongan;Esofagus;Esophagus|Pencernaan|Saluran otot sepanjang sekitar 25 cm yang mendorong makanan ke lambung lewat gerak bergelombang
Peristaltik;Gerak Peristaltik|Pencernaan|Gerakan menyempit bergelombang otot polos pada saluran cerna yang mendorong makanan maju
Lambung;Gaster;Ventrikulus;Stomach|Pencernaan|Kantong otot tempat makanan diaduk dan dihancurkan dengan asam klorida serta enzim pepsin
Duodenum;Usus Dua Belas Jari|Pencernaan|Bagian awal usus halus berbentuk huruf C yang menerima cairan dari empedu dan pankreas
Usus Halus;Intestinum Tenue;Small Intestine|Pencernaan|Bagian saluran cerna terpanjang, sekitar enam meter, tempat sebagian besar zat gizi diserap
Vili;Vilus;Villi;Vili Usus|Pencernaan|Tonjolan mirip jari di dinding usus halus yang memperluas permukaan penyerapan sari makanan
Usus Besar;Kolon;Colon;Large Intestine|Pencernaan|Bagian saluran cerna yang lebih lebar tetapi lebih pendek, menyerap air dan membentuk tinja
Usus Buntu;Apendiks;Appendix;Umbai Cacing|Pencernaan|Kantong kecil menyerupai jari di ujung usus besar kanan bawah, peradangannya perlu dioperasi
Rektum;Rectum|Pencernaan|Bagian akhir usus besar yang menampung tinja sementara sebelum dibuang
Hati;Hepar;Liver;Lever|Pencernaan|Kelenjar terbesar dalam tubuh yang menetralkan racun, menyimpan glikogen, dan menghasilkan cairan pencerna lemak
Empedu;Kantung Empedu;Kandung Empedu;Gall Bladder|Pencernaan|Kantong hijau kecil di bawah hati yang menyimpan cairan pencerna lemak
Pankreas;Pancreas|Pencernaan|Kelenjar di belakang lambung yang menghasilkan enzim pencernaan sekaligus hormon pengatur gula darah

# ===== Pernapasan =====
Paru-paru;Paru;Paru Paru;Lung;Lungs;Pulmo|Pernapasan|Sepasang organ berspons berisi jutaan kantung udara tempat oksigen masuk ke darah, yang kiri sedikit lebih kecil
Trakea;Batang Tenggorok;Tenggorokan;Trachea|Pernapasan|Pipa udara bercincin tulang rawan yang membentang dari laring hingga bercabang di dada
Bronkus;Bronchus;Bronki;Cabang Tenggorok|Pernapasan|Dua cabang utama pipa napas yang masing-masing menuju sisi kiri dan kanan rongga dada
Alveolus;Alveoli;Kantung Udara|Pernapasan|Kantong mungil berdinding sangat tipis tempat oksigen berpindah ke darah, jumlahnya ratusan juta
Laring;Larynx;Pangkal Tenggorok;Kotak Suara|Pernapasan|Organ di puncak batang napas yang membentuk bunyi dan melindungi jalan udara saat menelan
Pita Suara;Plica Vocalis;Vocal Cords;Vocal Cord|Pernapasan|Dua lipatan jaringan di laring yang bergetar saat udara melewatinya sehingga menghasilkan bunyi ucapan
Pleura;Selaput Pleura;Selaput Paru|Pernapasan|Membran tipis berlapis dua yang membungkus organ pernapasan dan melapisi rongga dada

# ===== Peredaran darah & kekebalan =====
Jantung;Cor;Heart|Peredaran Darah|Otot pompa seukuran kepalan tangan dengan empat ruang yang berdetak sekitar 100 ribu kali sehari
Serambi Jantung;Serambi;Atrium;Atria|Peredaran Darah|Ruang bagian atas yang menerima darah masuk, berdinding lebih tipis dari ruang di bawahnya
Bilik Jantung;Bilik;Ventrikel;Ventricle|Peredaran Darah|Ruang bagian bawah berdinding tebal yang memompa darah keluar menuju paru-paru dan seluruh tubuh
Aorta;Pembuluh Nadi Utama|Peredaran Darah|Pembuluh darah terbesar di tubuh yang membawa darah kaya oksigen keluar dari bilik kiri
Vena Kava;Vena Cava|Peredaran Darah|Pembuluh balik terbesar yang mengalirkan darah miskin oksigen dari seluruh tubuh menuju serambi kanan
Arteri;Artery;Pembuluh Nadi|Peredaran Darah|Pembuluh berdinding tebal dan elastis yang membawa darah menjauh dari jantung dan denyutnya dapat diraba
Vena;Vein;Pembuluh Balik|Peredaran Darah|Pembuluh berdinding tipis yang dilengkapi katup untuk mengembalikan darah menuju jantung
Kapiler;Kapilaris;Pembuluh Kapiler|Peredaran Darah|Pembuluh darah paling halus dengan dinding setebal satu sel, tempat pertukaran zat dengan jaringan
Eritrosit;Sel Darah Merah;Erythrocyte;Red Blood Cell;RBC|Darah|Sel berbentuk cakram cekung tanpa inti yang mengangkut oksigen, dibentuk di sumsum tulang
Leukosit;Sel Darah Putih;Leukocyte;White Blood Cell;WBC|Darah|Sel pertahanan tubuh yang melawan kuman dan benda asing, jumlahnya naik saat infeksi
Trombosit;Keping Darah;Platelet;Platelets|Darah|Serpihan sel kecil yang saling menggumpal untuk menutup luka dan menghentikan perdarahan
Plasma Darah;Plasma|Darah|Bagian cair berwarna kuning jerami yang mengangkut zat gizi, hormon, dan limbah, sekitar separuh lebih volume darah
Hemoglobin;Hb|Darah|Protein bersenyawa besi di dalam sel yang mengikat oksigen dan memberi warna merah pada darah
Limpa;Lien;Spleen|Kekebalan|Organ di sisi kiri atas rongga perut yang menyaring darah dan menghancurkan sel darah merah yang sudah tua
Kelenjar Getah Bening;Getah Bening;KGB;Limfonodus;Lymph Node|Kekebalan|Penyaring cairan limfa berbentuk kacang yang membengkak ketika tubuh melawan infeksi
Timus;Thymus;Kelenjar Timus|Kekebalan|Organ di balik tulang dada tempat sel T menjadi matang, mengecil seiring bertambahnya usia

# ===== Sistem saraf =====
Otak Besar;Serebrum;Cerebrum|Saraf|Bagian otak terbesar berbelahan kiri dan kanan yang mengatur berpikir, ingatan, dan gerak sadar
Otak Kecil;Serebelum;Cerebellum|Saraf|Bagian otak di bawah belakang yang mengoordinasi keseimbangan dan kehalusan gerak
Batang Otak;Brainstem;Brain Stem|Saraf|Penghubung otak dengan sumsum belakang yang mengatur napas dan denyut jantung tanpa kita sadari
Korteks Serebral;Korteks Otak;Cerebral Cortex;Kulit Otak;Korteks|Saraf|Lapisan luar otak setebal beberapa milimeter yang berlipat-lipat, tempat pikiran sadar berlangsung
Korpus Kalosum;Corpus Callosum|Saraf|Berkas serabut tebal yang menghubungkan belahan otak kiri dan kanan agar bisa bertukar informasi
Talamus;Thalamus|Saraf|Stasiun relai di tengah otak yang meneruskan sinyal indera menuju korteks
Hipotalamus;Hypothalamus|Saraf|Bagian otak seukuran kacang almond yang mengatur suhu tubuh, rasa lapar, haus, dan siklus tidur
Hipokampus;Hippocampus|Saraf|Struktur otak melengkung yang berperan membentuk ingatan baru, namanya berarti kuda laut
Amigdala;Amygdala|Saraf|Gugus berbentuk almond di otak yang memproses rasa takut dan emosi
Meninges;Meningen;Selaput Otak|Saraf|Tiga lapis selaput pelindung yang membungkus otak dan sumsum belakang
Sumsum Tulang Belakang;Sumsum Belakang;Medula Spinalis;Spinal Cord|Saraf|Berkas saraf panjang di dalam saluran ruas punggung yang menjadi jalur utama sinyal antara otak dan tubuh
Neuron;Sel Saraf;Neurone|Saraf|Sel penghantar impuls listrik yang memiliki serabut cabang pendek dan satu serabut panjang
Dendrit;Dendrite|Saraf|Serabut bercabang pendek pada sel saraf yang menerima sinyal dari sel lain
Akson;Axon;Neurit|Saraf|Serabut panjang sel saraf yang menghantarkan impuls menjauhi badan selnya
Selubung Mielin;Mielin;Myelin|Saraf|Lapisan lemak pembungkus serabut saraf yang mempercepat hantaran impuls
Sinapsis;Sinaps;Synapse|Saraf|Celah sempit antarsel saraf tempat zat kimia penghantar menyeberang menyampaikan pesan
Saraf Vagus;Nervus Vagus;Vagus|Saraf|Saraf kepala terpanjang yang menjalar dari otak ke dada dan perut, menurunkan denyut jantung saat tubuh tenang
Saraf Optik;Nervus Opticus;Optic Nerve;Saraf Penglihatan|Saraf|Kabel serabut yang membawa sinyal dari bagian peka cahaya bola mata menuju otak
Saraf Iskiadikus;Saraf Skiatik;Sciatic Nerve;Nervus Ischiadicus|Saraf|Saraf terpanjang dan terbesar dalam tubuh yang bermula di pinggang dan turun lewat belakang paha ke kaki

# ===== Indera =====
Retina;Selaput Jala|Indera|Lapisan peka cahaya di dinding belakang bola mata tempat bayangan terbentuk
Kornea;Cornea;Selaput Bening|Indera|Lapisan bening melengkung di bagian paling depan mata yang melakukan sebagian besar pembiasan cahaya
Lensa Mata;Lensa;Lensa Kristalin|Indera|Cakram bening lentur di balik pupil yang mengubah kecembungannya untuk memfokuskan bayangan
Pupil;Anak Mata;Pupil Mata|Indera|Lubang bulat di tengah bagian berwarna mata yang melebar di tempat gelap dan menyempit di tempat terang
Iris;Selaput Pelangi|Indera|Bagian berwarna pada mata yang otot polosnya mengatur lebar lubang cahaya
Sklera;Sclera;Selaput Putih|Indera|Lapisan luar bola mata yang liat dan berwarna putih, tempat otot-otot penggerak mata menempel
Sel Batang;Rod Cell;Rods|Indera|Sel retina yang peka cahaya redup tetapi tidak mengenali warna
Sel Kerucut;Cone Cell;Cones|Indera|Sel retina yang membedakan warna dan bekerja baik saat terang
Bintik Kuning;Makula;Macula;Fovea|Indera|Bagian retina dengan ketajaman penglihatan tertinggi, dipenuhi sel pembeda warna
Bintik Buta;Blind Spot;Titik Buta|Indera|Titik di retina tanpa sel peka cahaya karena di sanalah saraf penglihatan meninggalkan bola mata
Daun Telinga;Aurikula;Pinna;Auricle|Indera|Bagian luar telinga dari tulang rawan yang menampung dan mengarahkan gelombang bunyi
Gendang Telinga;Membran Timpani;Tympanic Membrane;Timpani|Indera|Selaput tipis pembatas telinga luar dan tengah yang bergetar saat gelombang bunyi menabraknya
Koklea;Cochlea;Rumah Siput|Indera|Saluran berbentuk spiral berisi cairan di telinga dalam yang mengubah getaran menjadi sinyal saraf
Saluran Eustachius;Tuba Eustachius;Eustachian Tube;Tuba Eustakius|Indera|Pipa penghubung telinga tengah dengan rongga belakang hidung yang menyeimbangkan tekanan, terbuka saat menguap
Saluran Semisirkular;Kanalis Semisirkularis;Semicircular Canals;Saluran Setengah Lingkaran|Indera|Tiga lingkaran kecil berisi cairan di telinga dalam yang mendeteksi putaran kepala dan menjaga keseimbangan
Sel Olfaktori;Olfaktori;Olfactory;Reseptor Penciuman|Indera|Sel saraf pembau di atap rongga hidung yang menangkap molekul zat beraroma

# ===== Kulit =====
Kulit;Skin;Integumen;Kutis|Kulit|Organ terluas pada tubuh yang melindungi dari kuman, mengatur suhu, dan merasakan sentuhan
Epidermis;Kulit Ari|Kulit|Lapisan kulit terluar yang tipis dan selalu mengelupas, tanpa pembuluh darah
Dermis;Kulit Jangat|Kulit|Lapisan kulit tebal di bawah lapisan luar yang berisi pembuluh darah, ujung saraf, akar rambut, dan kelenjar
Melanin|Kulit|Pigmen penentu warna kulit, rambut, dan mata yang juga melindungi dari sinar ultraviolet
Keratin|Kulit|Protein keras yang menyusun rambut, kuku, dan lapisan luar kulit
Folikel Rambut;Folikel;Hair Follicle|Kulit|Kantong kecil di kulit tempat batang rambut tumbuh
Kelenjar Keringat;Glandula Sudorifera;Sweat Gland|Kulit|Kelenjar yang membuang air dan garam lewat pori sekaligus mendinginkan tubuh lewat penguapan
Kelenjar Minyak;Kelenjar Sebasea;Sebaceous Gland;Kelenjar Sebum|Kulit|Kelenjar di dekat akar rambut yang melumasi kulit, saluran yang tersumbat dapat menimbulkan jerawat

# ===== Ekskresi =====
Ginjal;Ren;Kidney|Ekskresi|Sepasang organ berbentuk kacang merah di sisi belakang rongga perut yang menyaring darah dan membentuk urine
Nefron;Nephron|Ekskresi|Unit penyaring mikroskopik di ginjal, jumlahnya sekitar satu juta di tiap sisi
Glomerulus|Ekskresi|Gumpalan kapiler berbentuk bola di awal nefron tempat penyaringan darah pertama terjadi
Ureter;Ureters;Saluran Ureter|Ekskresi|Pipa otot sepanjang sekitar 25 cm yang mengalirkan urine dari ginjal ke penampungan
Kandung Kemih;Kantong Kemih;Vesika Urinaria;Bladder|Ekskresi|Kantong otot elastis di rongga panggul yang menampung urine sementara
Uretra;Urethra;Saluran Uretra|Ekskresi|Saluran pembuangan urine dari penampungan ke luar tubuh
Urea;Ureum|Ekskresi|Limbah nitrogen utama dari pemecahan protein yang dibuang bersama urine

# ===== Hormon & kelenjar =====
Kelenjar Tiroid;Tiroid;Thyroid|Endokrin|Kelenjar berbentuk kupu-kupu di leher depan yang hormonnya mengatur kecepatan metabolisme
Kelenjar Pituitari;Pituitari;Hipofisis;Pituitary;Kelenjar Hipofisis|Endokrin|Kelenjar sebesar kacang polong di dasar otak yang dijuluki kelenjar induk karena mengendalikan kelenjar lain
Kelenjar Adrenal;Adrenal;Kelenjar Anak Ginjal;Suprarenal|Endokrin|Kelenjar berbentuk topi segitiga di atas masing-masing ginjal yang menghasilkan hormon respons stres
Kelenjar Pineal;Pineal;Epifisis|Endokrin|Kelenjar sebesar biji pinus di dalam otak yang menghasilkan hormon pengatur ritme tidur dan bangun
Insulin|Endokrin|Hormon dari pankreas yang menurunkan kadar gula darah, kekurangannya terkait diabetes
Adrenalin;Adrenaline;Epinefrin;Epinephrine|Endokrin|Hormon lawan-atau-lari yang membuat jantung berdebar dan pupil melebar saat tegang
Kortisol;Cortisol|Endokrin|Hormon yang dilepas saat tubuh tertekan dan kadarnya tertinggi pada pagi hari
Testosteron;Testosterone|Endokrin|Hormon kelamin utama pria yang dihasilkan terutama oleh buah zakar
Estrogen;Oestrogen|Endokrin|Hormon kelamin utama wanita yang diproduksi terutama oleh indung telur dan mengatur siklus bulanan

# ===== Reproduksi & perkembangan =====
Ovarium;Indung Telur;Ovary|Reproduksi|Organ wanita berbentuk kenari yang menyimpan dan melepas sel telur setiap siklus
Testis;Buah Zakar;Testes|Reproduksi|Sepasang kelenjar di dalam kantong bergantung pada pria yang menghasilkan sel kelamin jantan
Prostat;Kelenjar Prostat;Prostate|Reproduksi|Kelenjar seukuran kenari di bawah penampung urine pria yang menghasilkan cairan pelindung sel kelamin
Rahim;Uterus;Kandungan;Rahim Wanita|Reproduksi|Organ otot berongga berbentuk buah pir terbalik tempat janin tumbuh selama kehamilan
Sel Telur;Ovum|Reproduksi|Sel kelamin betina terbesar dalam tubuh manusia, dilepas indung telur dan menunggu pembuahan
Sperma;Spermatozoa;Sel Sperma|Reproduksi|Sel kelamin jantan bertubuh kecil berekor yang berenang untuk membuahi sel telur
Zigot;Zygote|Reproduksi|Sel tunggal hasil peleburan sel kelamin jantan dan betina, awal dari kehidupan baru
Plasenta;Ari-ari;Ari Ari|Reproduksi|Organ sementara pada rahim yang menyalurkan zat gizi dan oksigen dari ibu ke janin, keluar setelah bayi lahir
Tali Pusat;Umbilical Cord;Tali Pusar|Reproduksi|Tali berpembuluh darah yang menghubungkan janin dengan plasenta, dipotong setelah bayi lahir

# ===== Sel & genetika =====
Mitokondria;Mitochondria;Mitokondrion|Sel|Organel berselaput ganda yang dijuluki pembangkit tenaga sel karena menghasilkan ATP
Kromosom;Chromosome|Sel|Struktur benang tersusun dari DNA dan protein, manusia memiliki 46 buah di tiap sel tubuh
DNA;Asam Deoksiribonukleat;Deoxyribonucleic Acid|Sel|Molekul berbentuk tangga berpilin ganda yang menyimpan kode genetik makhluk hidup
`
