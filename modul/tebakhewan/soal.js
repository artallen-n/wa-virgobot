// modul/tebakhewan/soal.js — bank soal .tebakhewan (300 soal, campuran semua level; bukan perintah, loader hanya memuat index.js).
// Satu baris: jawaban;alias1;alias2|level|soal|keterangan (kolom keterangan opsional, tampil setelah jawaban terbuka)
//   • level = Mudah / Jago / Sulit / Ekstrem (tampil di soal). Semua level dicampur dalam satu bank.
//   • soal TIDAK boleh memuat jawaban/alias (termasuk nama Indonesia atau Inggris yang diterima); keterangan boleh memuatnya.
//   • nama + alias dibandingkan lewat norm (huruf kecil, tanpa spasi/tanda baca), jadi "Kupu-kupu" = "kupu kupu".
//   • jawaban yang sama di dua soal sebaiknya dihindari; kalau terpaksa, pastikan soalnya jelas berbeda.
//   • baris kosong dan baris berawalan # diabaikan; jangan memakai tanda | atau backtick di dalam teks.
module.exports = `
# ===== MUDAH (100) =====
Kanguru;Kangguru;Kangaroo|Mudah|Hewan apakah yang memiliki kantong di perutnya dan terkenal melompat menggunakan dua kaki belakang?
Zebra|Mudah|Hewan apakah yang menyerupai kuda, bertubuh bergaris hitam putih, dan hidup berkelompok di sabana Afrika?
Jerapah;Giraffe|Mudah|Hewan apakah yang memiliki leher sangat panjang untuk menjangkau daun di pohon tinggi?
Gajah;Elephant|Mudah|Hewan darat apakah yang memiliki belalai panjang dan telinga besar?
Singa;Lion|Mudah|Hewan apakah yang sering dijuluki raja hutan dan pejantan dewasanya memiliki surai?
Kucing;Cat|Mudah|Hewan peliharaan apakah yang sering mengeong dan mendengkur?
Anjing;Dog|Mudah|Hewan apakah yang terkenal menggonggong dan memiliki penciuman tajam?
Domba;Biri-biri;Sheep|Mudah|Hewan ternak apakah yang menghasilkan wol dari bulunya?
Sapi;Lembu;Cow|Mudah|Hewan ternak apakah yang menghasilkan susu dan mengeluarkan suara "moo"?
Babi;Pig|Mudah|Hewan apakah yang memiliki moncong khas dan sering mengeluarkan suara mengorok?
Kelinci;Rabbit|Mudah|Hewan apakah yang memiliki telinga panjang dan suka melompat?
Kura-kura;Tortoise|Mudah|Reptil apakah yang berjalan lambat dan memiliki tempurung keras?
Bebek;Itik;Duck|Mudah|Burung apakah yang memiliki kaki berselaput dan mengeluarkan suara "kwek-kwek"?
Ayam;Chicken|Mudah|Unggas apakah yang paling umum diternakkan untuk menghasilkan telur dan daging, dengan jengger merah di kepalanya?
Ayam jantan;Ayam jago;Jago;Ayam|Mudah|Hewan jantan apakah yang sering berkokok pada pagi hari?
Penguin|Mudah|Burung apakah yang tidak bisa terbang dan hidup di wilayah dingin seperti Antarktika?
Burung beo;Beo;Nuri;Kakatua;Kakaktua;Parkit;Parrot|Mudah|Burung apakah yang terkenal mampu menirukan suara manusia?
Angsa;Swan|Mudah|Burung air apakah yang memiliki leher panjang dan sering berenang di danau?
Burung hantu;Hantu;Owl|Mudah|Burung malam apakah yang terkenal dengan suara "hu-hu"?
Burung gereja;Gereja;Pipit|Mudah|Burung kecil apakah yang sering berkicau dan banyak ditemukan di sekitar permukiman?
Merak;Peacock|Mudah|Burung apakah yang memiliki ekor indah dengan bulu berwarna-warni?
Pelikan;Pelican|Mudah|Burung apakah yang memiliki kantong besar di paruh bawahnya untuk menangkap ikan?
Burung unta;Ostrich|Mudah|Burung besar apakah yang tidak bisa terbang dan berasal dari Afrika?
Flamingo|Mudah|Burung apakah yang memiliki kaki panjang dan bulu berwarna merah muda?
Burung nasar;Nasar;Hering;Burung hering;Vulture|Mudah|Burung pemakan bangkai apakah yang memiliki kepala relatif botak dan sayap lebar?
Lebah;Tawon madu;Bee|Mudah|Serangga apakah yang menghasilkan madu?
Kupu-kupu;Butterfly|Mudah|Serangga apakah yang mengalami metamorfosis dari ulat menjadi hewan bersayap indah?
Laba-laba;Spider|Mudah|Hewan berkaki delapan apakah yang membuat jaring untuk menangkap mangsa?
Kepik;Ladybug;Ladybird|Mudah|Serangga kecil apakah yang biasanya berwarna merah dengan bintik-bintik hitam?
Belalang;Grasshopper|Mudah|Serangga apakah yang memiliki kaki belakang besar untuk melompat jauh?
Nyamuk;Mosquito|Mudah|Serangga apakah yang mengisap darah dan sering menimbulkan rasa gatal setelah menggigit?
Semut;Ant|Mudah|Serangga kecil apakah yang hidup berkoloni dan terkenal mampu mengangkat benda yang jauh lebih berat daripada tubuhnya?
Kunang-kunang;Firefly|Mudah|Serangga apakah yang dapat mengeluarkan cahaya dari tubuhnya pada malam hari?
Ulat sutra;Silkworm|Mudah|Hewan apakah yang menghasilkan serat sutra dan sering dipelihara dalam industri tekstil?
Kepiting;Rajungan;Crab|Mudah|Hewan laut apakah yang memiliki cangkang keras, berjalan menyamping, dan memiliki dua capit?
Gurita;Octopus|Mudah|Hewan laut apakah yang memiliki delapan lengan dan terkenal sangat cerdas?
Ubur-ubur;Jellyfish|Mudah|Hewan apakah yang tubuhnya lunak, transparan, dan memiliki tentakel yang bisa menyengat?
Paus;Whale|Mudah|Mamalia laut apakah yang bernapas melalui lubang di bagian atas kepalanya dan memiliki tubuh sangat besar?
Lumba-lumba;Dolphin|Mudah|Mamalia laut apakah yang terkenal cerdas, suka melompat, dan sering berenang berkelompok?
Hiu;Shark|Mudah|Ikan apakah yang memiliki banyak gigi tajam dan dikenal sebagai predator laut?
Ikan buntal;Buntal;Pufferfish|Mudah|Ikan apakah yang dapat menggembungkan tubuhnya ketika merasa terancam?
Kuda laut;Seahorse|Mudah|Hewan laut apakah yang bentuknya menyerupai kuda kecil?
Ikan lele;Lele;Catfish|Mudah|Ikan air tawar apakah yang memiliki kumis di sekitar mulutnya?
Ikan todak;Todak;Ikan pedang;Marlin;Swordfish|Mudah|Ikan apakah yang memiliki moncong panjang menyerupai pedang?
Ikan mas koki;Mas koki;Koki;Goldfish|Mudah|Ikan apakah yang sering dipelihara di akuarium dan memiliki warna jingga keemasan?
Katak;Frog|Mudah|Hewan amfibi berkulit licin apakah yang suka melompat dan mengeluarkan suara "krok-krok"?
Kodok;Toad|Mudah|Amfibi apakah yang memiliki kulit berbintil dan tubuh lebih gemuk daripada katak?
Ular;Snake|Mudah|Reptil apakah yang bergerak tanpa kaki dan menggunakan lidah bercabang untuk mengenali lingkungan?
Ular kobra;Kobra;Cobra|Mudah|Ular apakah yang dapat mengembangkan bagian lehernya menjadi seperti tudung?
Buaya;Crocodile|Mudah|Reptil apakah yang memiliki rahang kuat dan sering ditemukan di sungai?
Penyu;Sea turtle|Mudah|Reptil apakah yang memiliki tempurung dan hidup di laut?
Bunglon;Kameleon;Chameleon|Mudah|Reptil apakah yang terkenal dapat mengubah warna kulitnya untuk berkamuflase?
Cecak;Cicak;Gecko|Mudah|Hewan apakah yang sering ditemukan menempel di dinding dan memakan serangga kecil?
Komodo;Kadal komodo;Komodo dragon|Mudah|Kadal besar apakah yang menjadi hewan endemik Indonesia dan dikenal sebagai kadal terbesar di dunia?
Unta;Onta;Camel|Mudah|Hewan apakah yang memiliki punuk dan mampu bertahan hidup di gurun?
Kuda;Horse|Mudah|Hewan apakah yang sering digunakan untuk berkendara dan mengeluarkan suara "neigh"?
Keledai;Donkey|Mudah|Hewan apakah yang mirip kuda tetapi lebih kecil dan bersuara "hek-hek"?
Kambing;Goat|Mudah|Hewan ternak apakah yang memiliki tanduk, berjanggut, dan suka memanjat bebatuan?
Kerbau;Buffalo|Mudah|Hewan apakah yang memiliki tanduk besar dan sering ditemukan berkubang di lumpur?
Rusa;Deer|Mudah|Hewan apakah yang memiliki tanduk bercabang di kepalanya dan mampu berlari cepat?
Beruang;Bear|Mudah|Mamalia besar apakah yang dikenal suka tidur panjang selama musim dingin di beberapa wilayah?
Panda;Panda raksasa;Giant panda|Mudah|Hewan apakah yang berwarna hitam putih dan terkenal suka memakan bambu?
Koala|Mudah|Hewan apakah yang hidup di Australia dan sangat menyukai daun eukaliptus?
Kungkang;Sloth|Mudah|Hewan apakah yang terkenal bergerak sangat lambat dan sering bergelantungan di pohon?
Monyet;Kera;Monkey|Mudah|Hewan apakah yang memiliki tangan mirip manusia dan suka bergelantungan di pepohonan?
Gorila;Gorilla|Mudah|Primata besar apakah yang dikenal sebagai salah satu kera terbesar di dunia dan hidup berkelompok?
Simpanse;Chimpanzee|Mudah|Kera besar apakah yang terkenal menggunakan alat sederhana dan memiliki kemiripan perilaku dengan manusia?
Orangutan;Orang utan|Mudah|Primata apakah yang memiliki rambut berwarna jingga dan banyak hidup di hutan Kalimantan serta Sumatra?
Kelelawar;Kalong;Bat|Mudah|Mamalia apakah yang bisa terbang menggunakan sayap kulit dan biasanya aktif pada malam hari?
Landak mini;Landak kecil;Landak;Hedgehog|Mudah|Hewan kecil pemakan serangga apakah yang memiliki duri pendek di punggungnya dan menggulung tubuh menjadi bola saat terancam?
Landak raya;Landak besar;Landak;Porcupine|Mudah|Hewan pengerat apakah yang memiliki duri panjang dan tajam yang dapat ditegakkannya ketika terancam?
Rubah;Fox|Mudah|Hewan apakah yang memiliki ekor lebat dan sering digambarkan licik dalam cerita dongeng?
Serigala;Wolf|Mudah|Hewan apakah yang hidup berkelompok dan sering melolong ke arah bulan dalam cerita populer?
Hiena;Hyena|Mudah|Hewan apakah yang memiliki suara mirip tawa dan sering dikenal sebagai pemakan bangkai?
Tupai;Bajing;Squirrel|Mudah|Hewan pengerat apakah yang suka mengumpulkan kacang dan memiliki ekor lebat?
Berang-berang;Beaver;Otter|Mudah|Hewan apakah yang terkenal membuat bendungan dari kayu di sungai?
Berang-berang laut;Sea otter|Mudah|Mamalia laut apakah yang sering mengapung telentang dan memecahkan kerang di atas dadanya dengan batu?
Sigung;Skunk|Mudah|Hewan apakah yang dapat mengeluarkan bau menyengat sebagai pertahanan diri?
Tikus tanah;Tikus mondok;Mol;Mole|Mudah|Hewan apakah yang menggali terowongan di dalam tanah dan memiliki penglihatan yang kurang baik?
Armadillo;Armadilo|Mudah|Mamalia apakah yang tubuhnya dilindungi lempengan keras seperti baju zirah?
Meerkat;Suricata|Mudah|Hewan kecil apakah yang berasal dari Afrika dan sering berdiri dengan dua kaki untuk mengawasi lingkungan?
Rakun;Raccoon|Mudah|Hewan apakah yang memiliki corak hitam di sekitar mata sehingga tampak seperti memakai topeng?
Macan tutul;Leopard|Mudah|Kucing besar apakah yang memiliki tubuh berbintik-bintik dan pandai memanjat pohon?
Harimau;Macan loreng;Tiger|Mudah|Kucing besar apakah yang memiliki tubuh bergaris hitam dan merupakan salah satu predator terbesar?
Citah;Cita;Cheetah|Mudah|Hewan darat apakah yang terkenal sebagai pelari tercepat di dunia?
Badak;Rhino;Rhinoceros|Mudah|Hewan besar apakah yang memiliki satu atau dua cula di bagian hidungnya?
Kuda nil;Hippo;Hippopotamus|Mudah|Mamalia besar apakah yang memiliki mulut sangat lebar dan sering hidup di sungai serta danau Afrika?
Anjing laut;Singa laut;Seal|Mudah|Mamalia laut apakah yang memiliki sirip kaki dan sering berjemur di pantai?
Walrus|Mudah|Mamalia laut apakah yang memiliki dua gading panjang dan hidup di wilayah Arktik?
Beruang kutub;Polar bear|Mudah|Beruang apakah yang memiliki bulu putih dan hidup di wilayah Kutub Utara?
Rusa kutub;Reindeer;Karibu;Caribou|Mudah|Hewan apakah yang memiliki tanduk bercabang dan sering dikaitkan dengan kereta Santa Claus?
Llama;Lama|Mudah|Hewan apakah yang berbulu tebal dan berleher panjang, dipelihara di Pegunungan Andes sebagai pengangkut beban, dan sering meludah saat marah?
Alpaka;Alpaca|Mudah|Hewan apakah yang mirip llama tetapi berukuran lebih kecil dan terkenal menghasilkan wol lembut?
Trenggiling;Pangolin|Mudah|Hewan apakah yang memiliki sisik keras dan memakan semut serta rayap?
Bintang laut;Starfish;Sea star|Mudah|Hewan laut apakah yang memiliki lima lengan dan bentuk tubuh menyerupai bintang?
Bulu babi;Landak laut;Sea urchin|Mudah|Hewan laut apakah yang memiliki tubuh berduri dan biasanya hidup di dasar laut?
Siput laut;Siput;Keong;Keong laut;Sea snail|Mudah|Hewan laut apakah yang memiliki cangkang spiral dan bergerak menggunakan satu kaki berotot?
Cumi-cumi;Cumi;Squid|Mudah|Hewan laut apakah yang menyemprotkan tinta untuk mengelabui pemangsa, bertubuh memanjang dengan sepasang sirip, serta memiliki delapan lengan dan dua tentakel?
Salamander|Mudah|Hewan amfibi bertubuh ramping mirip kadal dengan kulit lembap, yang hidup di darat dan air serta dapat menumbuhkan kembali ekornya yang putus?
Panda merah;Red panda|Mudah|Hewan apakah yang berbulu kemerahan, berekor lebat bergaris cincin, pandai memanjat, dan memakan bambu di pegunungan Asia?
# ===== JAGO (100) =====
Okapi|Jago|Hewan apakah yang merupakan kerabat jerapah, memiliki kaki belang seperti zebra, dan hidup di hutan Republik Demokratik Kongo?
Saiga|Jago|Antelop apakah yang memiliki hidung besar dan menggembung seperti belalai kecil?
Aye-aye;Ayeaye|Jago|Primata asal Madagaskar apakah yang memiliki jari tengah sangat panjang untuk mencari larva serangga di kayu?
Fossa|Jago|Karnivora endemik Madagaskar apakah yang sekilas mirip kucing besar dan menjadi predator utama di pulaunya?
Binturong;Bearcat|Jago|Mamalia Asia apakah yang terkenal memiliki bau tubuh menyerupai popcorn atau berondong jagung?
Tarsius;Tarsier|Jago|Primata kecil apakah yang memiliki mata sangat besar dibandingkan ukuran tubuhnya dan banyak ditemukan di Sulawesi?
Kinkajou|Jago|Mamalia Amerika tropis apakah yang memiliki ekor panjang untuk bergelantungan dan sering memakan buah?
Quokka|Jago|Hewan berkantung asal Australia apakah yang terkenal memiliki ekspresi wajah seperti sedang tersenyum?
Wombat|Jago|Mamalia Australia apakah yang menghasilkan kotoran berbentuk kubus?
Numbat|Jago|Mamalia pemakan rayap apakah yang aktif pada siang hari dan berasal dari Australia?
Aardvark;Babi tanah|Jago|Mamalia Afrika apakah yang memiliki telinga panjang, moncong seperti babi, dan lidah panjang untuk memakan semut serta rayap?
Babirusa|Jago|Babi liar apakah yang memiliki gading melengkung ke atas hingga menembus kulit pada bagian moncongnya?
Anoa|Jago|Kerbau liar apakah yang berukuran kecil dan merupakan hewan endemik Sulawesi?
Banteng|Jago|Sapi liar apakah yang hidup di Jawa dan Kalimantan, dengan pejantan berwarna gelap dan kaki putih seperti memakai kaus kaki?
Gaur;Seladang|Jago|Sapi liar terbesar di dunia yang hidup di hutan Asia Selatan dan Asia Tenggara disebut apa?
Takin|Jago|Hewan mirip kambing apakah yang memiliki tubuh kekar dan hidup di pegunungan Himalaya?
Markhor|Jago|Kambing liar apakah yang memiliki tanduk panjang berbentuk spiral?
Ibex|Jago|Kambing gunung apakah yang terkenal dengan tanduknya yang melengkung ke belakang?
Gerenuk|Jago|Antelop Afrika apakah yang mampu berdiri menggunakan dua kaki belakang untuk menjangkau daun di pohon?
Dik-dik;Dikdik|Jago|Antelop kecil Afrika apakah yang dikenal memiliki ukuran tubuh sangat mungil dan hidup berpasangan?
Rusa kesturi;Musk deer|Jago|Rusa apakah yang tidak memiliki tanduk, tetapi pejantan memiliki gigi taring panjang?
Saola|Jago|Mamalia langka Asia apakah yang sering dijuluki unicorn Asia karena memiliki dua tanduk di kepalanya?
Bongo|Jago|Antelop hutan apakah yang memiliki bulu cokelat kemerahan dengan garis-garis putih vertikal?
Serigala surai;Maned wolf;Serigala bersurai|Jago|Canid Amerika Selatan apakah yang memiliki kaki sangat panjang dan bulu kemerahan menyerupai rubah?
Dhole;Ajag;Anjing hutan Asia|Jago|Anjing liar Asia apakah yang memiliki bulu kemerahan dan biasanya berburu dalam kelompok?
Kakapo|Jago|Burung beo apakah yang tidak bisa terbang, aktif pada malam hari, dan berasal dari Selandia Baru?
Shoebill;Burung paruh sepatu|Jago|Burung besar Afrika apakah yang memiliki paruh sangat besar menyerupai sepatu?
Burung sekretaris;Secretarybird;Secretary bird|Jago|Burung pemangsa apakah yang memiliki kaki panjang dan terkenal berburu ular dengan cara menginjaknya?
Burung lyrebird;Lyrebird|Jago|Burung apakah yang memiliki ekor menyerupai alat musik kecapi dan terkenal mampu menirukan berbagai suara?
Hoatzin;Burung hoatzin|Jago|Burung asal Amerika Selatan apakah yang anaknya memiliki cakar pada sayapnya?
Kiwi|Jago|Burung apakah yang tidak bisa terbang, berasal dari Selandia Baru, dan memiliki lubang hidung di ujung paruhnya?
Kasuari;Cassowary|Jago|Burung besar dari Australia dan Papua apakah yang memiliki semacam helm atau tanduk keras di atas kepalanya?
Albatros;Albatross|Jago|Burung laut apakah yang terkenal mampu terbang melintasi samudra dalam perjalanan yang sangat jauh?
Burung fregat;Fregat;Cikalang;Frigatebird|Jago|Burung laut apakah yang jantannya memiliki kantong merah di tenggorokan yang dapat mengembang saat menarik perhatian betina?
Jacana;Burung jacana|Jago|Burung air apakah yang memiliki jari kaki sangat panjang sehingga dapat berjalan di atas tumbuhan air?
Potoo;Burung potoo|Jago|Burung malam Amerika apakah yang sangat pandai menyamarkan tubuhnya hingga menyerupai ranting pohon?
Hud-hud;Hudhud;Hoopoe|Jago|Burung apakah yang memiliki jambul tegak di kepalanya dan paruh panjang melengkung ke bawah?
Rangkong;Enggang;Hornbill|Jago|Burung apakah yang memiliki paruh besar melengkung dan sering mempunyai struktur seperti tanduk di atas paruhnya?
Burung namdur;Namdur;Bowerbird|Jago|Burung apakah yang membuat bangunan khusus dari ranting dan menghiasinya dengan benda berwarna-warni untuk menarik pasangan?
Walet;Burung walet|Jago|Burung apakah yang membuat sarangnya dari air liur yang mengeras dan sering hidup di gua?
Kolibri;Burung kolibri;Hummingbird|Jago|Burung kecil apakah yang dapat terbang mundur dan mengepakkan sayap dengan sangat cepat?
Elang harpy;Harpy;Harpy eagle|Jago|Burung pemangsa besar apakah yang hidup di hutan hujan Amerika dan memiliki jambul bulu di kepalanya?
Hering berjanggut;Burung nasar berjanggut;Bearded vulture;Lammergeier|Jago|Burung nasar apakah yang dikenal memakan tulang dan dijuluki pemecah tulang?
Elang tiram;Elang laut;Osprey|Jago|Burung pemangsa ikan apakah yang dikenal memiliki kaki khusus untuk mencengkeram ikan dari air?
Burung manyar;Manyar;Weaverbird|Jago|Burung apakah yang membuat sarang anyaman rumit dari rumput dan serat tumbuhan?
Axolotl;Aksolotl|Jago|Amfibi apakah yang memiliki insang luar berbentuk seperti rumbai di sisi kepalanya dan tetap mempertahankan ciri larvanya hingga dewasa?
Olm;Proteus;Proteus anguinus|Jago|Salamander gua Eropa apakah yang tidak memiliki penglihatan fungsional dan memiliki kulit pucat?
Sesilia;Caecilian|Jago|Amfibi apakah yang tubuhnya memanjang menyerupai cacing dan tidak memiliki kaki?
Katak panah beracun;Katak racun panah;Poison dart frog;Poison arrow frog|Jago|Katak apakah yang memiliki warna tubuh sangat mencolok dan dikenal memiliki racun pada kulitnya?
Katak kaca;Glass frog|Jago|Katak apakah yang kulit bagian perutnya transparan sehingga organ dalamnya dapat terlihat?
Katak Suriname;Pipa;Surinam toad|Jago|Katak asal Amerika Selatan apakah yang betinanya membawa telur pada kantong-kantong di kulit punggungnya?
Hellbender|Jago|Salamander air raksasa apakah yang berasal dari Amerika Utara dan memiliki lipatan kulit di sepanjang sisi tubuhnya?
Tuatara|Jago|Reptil endemik Selandia Baru apakah yang merupakan satu-satunya anggota ordo Rhynchocephalia yang masih hidup?
Buaya senyulong;Buaya sinyulong;Senyulong;Sinyulong;Tomistoma;Buaya julung-julung;False gharial|Jago|Buaya langka dari rawa gambut Sumatra dan Kalimantan apakah yang bermoncong sangat panjang dan sempit sehingga cocok untuk menangkap ikan?
Kura-kura mata-mata;Mata-mata;Matamata;Kura-kura matamata|Jago|Kura-kura air tawar Amerika Selatan apakah yang memiliki kepala pipih dan menyerupai daun untuk berkamuflase?
Kadal berduri;Thorny devil;Moloch|Jago|Kadal Australia apakah yang tubuhnya dipenuhi duri tajam dan dapat menyalurkan air melalui alur pada kulitnya?
Kadal basilisk;Basilisk|Jago|Kadal apakah yang terkenal mampu berlari di atas permukaan air menggunakan kaki belakangnya?
Kadal terbang;Draco;Cicak terbang;Flying dragon|Jago|Kadal Asia Tenggara apakah yang memiliki selaput kulit di sisi tubuh untuk meluncur dari satu pohon ke pohon lainnya?
Kadal berjumbai;Kadal berkerah;Kadal jumbai;Frilled lizard|Jago|Kadal apakah yang memiliki lipatan kulit lebar di sekitar leher yang dapat dibentangkan seperti kipas?
Iguana laut;Marine iguana;Iguana Galapagos|Jago|Kadal endemik Kepulauan Galapagos apakah yang mampu berenang di laut dan memakan alga?
Beluga;Paus beluga;Paus putih|Jago|Paus apakah yang memiliki tubuh putih, hidup di perairan Arktik, dan terkenal dengan suara vokalnya?
Dugong;Duyung;Manatee;Manati|Jago|Mamalia laut pemakan lamun apakah yang sering disebut sapi laut?
Vaquita|Jago|Lumba-lumba kecil yang sangat langka dan hanya ditemukan di bagian utara Teluk California disebut apa?
Narwhal;Narwal;Paus narwhal|Jago|Paus apakah yang memiliki satu gading panjang menyerupai tanduk yang sebenarnya merupakan gigi?
Anjing laut gajah;Elephant seal|Jago|Anjing laut besar apakah yang pejantan dewasanya memiliki hidung menyerupai belalai pendek?
Anjing laut macan tutul;Leopard seal|Jago|Anjing laut Antarktika apakah yang memiliki corak seperti macan tutul dan merupakan predator puncak di lingkungannya?
Coelacanth;Selakan;Koelakan;Raja laut|Jago|Ikan purba apakah yang memiliki sirip berdaging menyerupai kaki dan pernah dianggap telah punah sebelum ditemukan kembali pada abad ke-20?
Ikan pemanah;Archerfish|Jago|Ikan apakah yang dapat menyemprotkan air ke arah serangga di atas permukaan air untuk menjatuhkannya?
Ikan belodok;Belodok;Mudskipper|Jago|Ikan apakah yang dapat bergerak di daratan berlumpur dengan bantuan sirip dadanya?
Belut listrik;Electric eel|Jago|Ikan air tawar Amerika Selatan apakah yang mampu menghasilkan sengatan listrik?
Naga laut berdaun;Leafy seadragon;Leafy sea dragon|Jago|Ikan apakah yang memiliki tubuh menyerupai naga laut dengan tonjolan mirip daun pada tubuhnya?
Belut moray;Moray;Belut Moray|Jago|Ikan apakah yang memiliki tubuh panjang seperti ular dan sering bersembunyi di celah-celah terumbu karang?
Hiu goblin;Goblin shark|Jago|Hiu laut dalam apakah yang memiliki moncong panjang menyerupai pedang pipih?
Hiu martil;Hiu kepala martil;Hammerhead;Hammerhead shark|Jago|Hiu apakah yang memiliki bentuk kepala menyerupai huruf T?
Anglerfish;Ikan angler;Ikan pemancing;Angler|Jago|Ikan laut dalam apakah yang memiliki organ bercahaya seperti umpan di atas kepalanya untuk menarik mangsa?
Ikan terbang;Flying fish|Jago|Ikan apakah yang mampu meluncur di udara dengan bantuan sirip dada yang besar?
Arapaima;Pirarucu;Paiche|Jago|Ikan air tawar Amazon apakah yang memiliki tubuh sangat besar dan perlu mengambil udara dari permukaan air?
Paddlefish;Ikan dayung|Jago|Ikan air tawar apakah yang memiliki moncong panjang menyerupai dayung?
Lamprey|Jago|Ikan apakah yang tidak memiliki rahang dan mempunyai mulut berbentuk seperti pengisap?
Ikan batu;Stonefish|Jago|Ikan apakah yang memiliki kemampuan kamuflase luar biasa di dasar laut dan duri punggung beracun?
Udang mantis;Mantis shrimp|Jago|Krustasea apakah yang terkenal memiliki pukulan sangat cepat dan sistem penglihatan yang sangat kompleks?
Kepiting kelapa;Ketam kelapa;Ketam kenari;Coconut crab|Jago|Kepiting darat terbesar apakah yang terkenal mampu membuka buah kelapa?
Kepiting tapal kuda;Belangkas;Mimi;Horseshoe crab|Jago|Hewan laut apakah yang berkerabat lebih dekat dengan laba-laba daripada kepiting, bercangkang melengkung seperti tapal, berekor runcing, dan berdarah biru?
Nautilus|Jago|Hewan laut apakah yang memiliki cangkang spiral berongga dan banyak ruang di dalamnya?
Sotong;Cuttlefish|Jago|Hewan laut apakah yang memiliki tulang dalam bernama cuttlebone dan dapat mengubah warna kulit dengan cepat?
Cumi-cumi raksasa;Cumi cumi raksasa;Giant squid;Architeuthis;Colossal squid;Cumi-cumi kolosal|Jago|Hewan laut dalam apakah yang terkenal memiliki mata sangat besar dan ukuran tubuh yang luar biasa?
Sifonofora;Siphonophore;Siphonophora|Jago|Kelompok hewan laut apakah yang sebenarnya merupakan kumpulan banyak individu kecil yang hidup menyatu sebagai satu koloni?
Portuguese man o' war;Portuguese man of war;Man of war;Man o war;Physalia;Ubur-ubur Portugis;Bluebottle|Jago|Hewan laut apakah yang terlihat seperti ubur-ubur, memiliki pelampung berisi gas, tetapi sebenarnya merupakan koloni organisme?
Teripang;Timun laut;Sea cucumber|Jago|Hewan laut berbentuk lunak memanjang seperti mentimun yang hidup di dasar laut dan dipanen sebagai bahan makanan mahal di Asia?
Bintang mengular;Bintang ular;Brittle star;Bintang rapuh|Jago|Hewan laut apakah yang mirip bintang laut tetapi memiliki lengan panjang, tipis, dan fleksibel?
Belalang sembah anggrek;Mantis anggrek;Orchid mantis|Jago|Serangga apakah yang bentuk tubuhnya menyerupai bunga anggrek untuk menyamar?
Serangga daun;Leaf insect|Jago|Serangga apakah yang memiliki bentuk tubuh sangat menyerupai daun?
Ngengat atlas;Atlas moth|Jago|Ngengat raksasa Asia apakah yang memiliki pola pada ujung sayap menyerupai kepala ular?
Kumbang Goliath;Kumbang goliat;Goliath beetle|Jago|Kumbang besar asal Afrika apakah yang terkenal karena ukuran dan bobot tubuhnya?
Kumbang bombardir;Bombardier beetle|Jago|Kumbang apakah yang mampu menyemprotkan cairan kimia panas sebagai pertahanan diri?
Kumbang kotoran;Dung beetle;Kumbang tinja|Jago|Kumbang apakah yang terkenal menggulung atau mengolah kotoran hewan menjadi bola?
Semut singa;Undur-undur;Antlion;Ant lion|Jago|Larva serangga apakah yang membuat lubang berbentuk corong di pasir untuk menjebak semut?
Capung;Dragonfly|Jago|Serangga apakah yang memiliki dua pasang sayap, mata majemuk besar, dan fase nimfa yang hidup di air?
Tonggeret;Garengpung;Cicada|Jago|Serangga apakah yang menghabiskan sebagian besar masa hidupnya sebagai nimfa di bawah tanah dan kemudian mengeluarkan suara nyaring ketika dewasa?
Serangga ranting;Belalang ranting;Stick insect;Walking stick;Phasmatodea|Jago|Serangga apakah yang memiliki bentuk tubuh menyerupai ranting pohon untuk menyamarkan dirinya?
# ===== SULIT (50) =====
Addax|Sulit|Antelop apakah yang hidup di Gurun Sahara, memiliki tanduk panjang berpilin, dan bulunya dapat berubah menjadi putih ketika musim panas?
Pudu|Sulit|Rusa kecil apakah yang berasal dari Amerika Selatan dan dikenal sebagai salah satu rusa terkecil di dunia?
Solenodon|Sulit|Mamalia kecil asal Karibia apakah yang termasuk sedikit mamalia berbisa di dunia dan memiliki moncong panjang menyerupai celurut?
Tikus mondok berhidung bintang;Tikus tanah berhidung bintang;Mol berhidung bintang;Star-nosed mole|Sulit|Mamalia bawah tanah apakah yang memiliki sekitar 22 tentakel kecil di sekitar hidungnya untuk mendeteksi mangsa?
Desman Rusia;Desman|Sulit|Mamalia semiakuatik apakah yang menyerupai tikus mondok, memiliki moncong panjang, kaki berselaput, dan hidup di perairan tawar Rusia?
Mara Patagonia;Mara;Patagonian mara|Sulit|Hewan pengerat apakah yang berasal dari Patagonia, Argentina, memiliki kaki panjang, dan sekilas menyerupai perpaduan antara kelinci dan rusa?
Hirola|Sulit|Antelop langka apakah yang dijuluki antelope of the four eyes karena memiliki kelenjar besar di dekat matanya dan hidup di Kenya serta Somalia?
Aardwolf;Serigala tanah;Proteles|Sulit|Hewan apakah yang masih satu keluarga dengan hiena, tetapi makanan utamanya justru rayap?
Armadillo peri merah muda;Armadillo peri;Pink fairy armadillo|Sulit|Armadillo apakah yang memiliki ukuran sangat kecil, cangkang berwarna merah muda, dan hidup di daerah berpasir Argentina?
Tikus berjambul Afrika;Tikus berjambul;Tikus surai;Tikus bersurai;Maned rat|Sulit|Hewan pengerat Afrika Timur apakah yang bersurai di punggungnya dan mengunyah kulit tumbuhan beracun lalu melumurkannya ke bulu sebagai pertahanan diri?|Maned rat (Lophiomys imhausi)
Oilbird;Guacharo;Burung oilbird|Sulit|Burung malam apakah yang hidup di gua-gua Amerika Selatan, memakan buah, dan menggunakan ekolokasi untuk bernavigasi dalam kegelapan?
Kagu;Burung kagu|Sulit|Burung endemik Kaledonia Baru apakah yang tidak dapat terbang dan memiliki jambul putih di atas kepalanya?
Sunbittern;Burung sunbittern;Eurypyga|Sulit|Burung Amerika Selatan apakah yang ketika membuka sayapnya memperlihatkan pola menyerupai sepasang mata besar?
Hammerkop;Burung hammerkop;Burung kepala palu;Kepala palu|Sulit|Burung Afrika apakah yang memiliki kepala menyerupai palu dan membangun sarang tertutup berukuran sangat besar?
Marabou;Bangau marabou;Marabou stork|Sulit|Burung bangau Afrika apakah yang memiliki kepala hampir tidak berbulu, kantong kulit di bagian leher, dan dikenal sebagai pemakan bangkai?
Kondor Andes;Kondor;Andean condor;Condor|Sulit|Burung nasar apakah yang menjadi salah satu burung terbang terbesar di dunia dan berasal dari Pegunungan Andes?
Cenderawasih Wilson;Wilson's bird-of-paradise;Wilsons bird of paradise;Wilson bird of paradise|Sulit|Burung cenderawasih endemik Indonesia apakah yang memiliki mahkota berwarna biru cerah tanpa bulu pada bagian atas kepalanya?
Superb bird-of-paradise;Superb bird of paradise;Cenderawasih mantel;Cenderawasih Lophorina;Lophorina superba|Sulit|Burung cenderawasih apakah yang pejantan dewasanya dapat mengembangkan bulu hitam menjadi bentuk oval besar ketika melakukan ritual pendekatan kepada betina?
Andean cock-of-the-rock;Cock-of-the-rock;Cock of the rock|Sulit|Burung Amerika Selatan apakah yang pejantan dewasanya memiliki jambul jingga mencolok menyerupai kipas di atas kepalanya?
Burung mockingbird;Mockingbird;Burung peniru;Northern mockingbird|Sulit|Burung penyanyi Amerika Utara berbulu abu-abu dengan garis putih di sayap apakah yang dikenal meniru kicau burung lain, alarm mobil, dan berbagai bunyi di sekitarnya?|Mockingbird (Mimus polyglottos)
Gila monster;Gila|Sulit|Kadal apakah yang berasal dari Gurun Sonora, memiliki sisik seperti manik-manik berwarna hitam dan merah muda atau jingga, serta termasuk sedikit kadal berbisa di dunia?
Satanic leaf-tailed gecko;Cicak ekor daun setan;Cicak berekor daun;Leaf-tailed gecko;Uroplatus phantasticus|Sulit|Cicak Madagaskar apakah yang memiliki ekor menyerupai daun mati sehingga sulit dibedakan dari dedaunan?
Brookesia nana;Bunglon nano;Nano-chameleon;Nano chameleon;Brookesia|Sulit|Bunglon apakah yang berasal dari Madagaskar dan dikenal sebagai salah satu reptil terkecil yang pernah ditemukan?
Bunglon Jackson;Bunglon tiga tanduk;Jackson's chameleon;Jacksons chameleon|Sulit|Bunglon apakah yang memiliki tiga tanduk di kepalanya sehingga terlihat menyerupai miniatur dinosaurus?
Red-eyed crocodile skink;Skink buaya mata merah;Skink buaya;Crocodile skink;Tribolonotus gracilis|Sulit|Kadal asal Papua apakah yang memiliki sisik menyerupai kulit buaya dan lingkaran berwarna kemerahan di sekitar matanya?
Kadal cacing Meksiko;Kadal cacing berkaki dua;Mexican mole lizard;Mole lizard;Bipes|Sulit|Reptil asal Baja California apakah yang bentuknya menyerupai cacing, hidup di bawah tanah, tetapi memiliki sepasang kaki kecil di bagian depan tubuhnya?
Gavial;Gharial;Gavialis;Gavial India|Sulit|Buaya apakah yang memiliki moncong sangat panjang dan sempit, serta memiliki tonjolan bulat di ujung moncong pejantan dewasanya?
Ular terbang;Chrysopelea;Ular pohon terbang;Flying snake|Sulit|Ular pohon apakah yang mampu meluncur di udara dengan cara meratakan tubuhnya hingga menyerupai pita?
Ular hidung babi;Hognose snake;Hognose|Sulit|Ular apakah yang memiliki moncong terangkat seperti hidung babi dan terkenal berpura-pura mati ketika merasa terancam?
Kura-kura hidung babi;Kura-kura moncong babi;Pig-nosed turtle;Pig nosed turtle;Carettochelys insculpta|Sulit|Kura-kura air tawar asal Papua dan Australia utara apakah yang cangkangnya berlapis kulit tanpa sisik, kakinya seperti sirip penyu, dan hidup di sungai-sungai besar?
Barreleye;Ikan barreleye;Ikan kepala transparan;Barrel eye|Sulit|Ikan laut dalam apakah yang memiliki bagian kepala transparan sehingga struktur mata berbentuk tabung di dalamnya dapat terlihat?
Penelan hitam;Black swallower;Chiasmodon niger;Chiasmodon|Sulit|Ikan laut dalam apakah yang mampu menelan mangsa lebih besar dari tubuhnya sendiri karena perut dan lambungnya sangat elastis?
Oarfish;Raja haring;King of herrings;Regalecus|Sulit|Ikan pelagis apakah yang memiliki tubuh panjang menyerupai pita perak dan dapat tumbuh hingga lebih dari delapan meter?
Hiu pemotong kue;Hiu cookiecutter;Cookiecutter shark;Cookie cutter shark|Sulit|Hiu apakah yang meninggalkan bekas gigitan berbentuk lingkaran sempurna pada tubuh paus, lumba-lumba, dan ikan besar?
Hiu berjumbai;Frilled shark;Hiu kerah|Sulit|Hiu laut dalam apakah yang memiliki enam pasang celah insang dan tubuh memanjang menyerupai belut?
Hiu Greenland;Greenland shark|Sulit|Hiu apakah yang hidup di perairan Arktik, tumbuh sangat lambat, dan diperkirakan dapat hidup selama beberapa abad?
Red-lipped batfish;Batfish bibir merah;Ikan kelapa bibir merah;Ikan kelelawar bibir merah;Red lipped batfish|Sulit|Ikan apakah yang hidup di sekitar Kepulauan Galapagos, memiliki bibir berwarna merah terang, serta menggunakan siripnya untuk berjalan di dasar laut?
Fangtooth;Fangtooth fish;Ikan fangtooth;Ikan taring|Sulit|Ikan laut dalam apakah yang terkenal memiliki gigi sangat besar dibandingkan ukuran tubuhnya?
Wobbegong;Hiu wobbegong;Hiu karpet;Carpet shark|Sulit|Hiu apakah yang memiliki tubuh pipih, kulit bercorak menyerupai karpet, dan tonjolan kulit di sekitar mulut untuk menyamarkan dirinya?
Remora;Ikan remora;Remora fish|Sulit|Ikan apakah yang memiliki cakram pengisap di bagian atas kepalanya sehingga dapat menempel pada hiu, paus, dan hewan laut besar lainnya?
Udang pistol;Pistol shrimp;Snapping shrimp;Udang jentik|Sulit|Udang apakah yang memiliki satu capit besar dan mampu menghasilkan gelembung kavitasi ketika mengatupkan capitnya?
Kepiting laba-laba Jepang;Kepiting laba laba Jepang;Japanese spider crab|Sulit|Kepiting apakah yang berasal dari Jepang dan terkenal memiliki rentang kaki sangat panjang dibandingkan kepiting lainnya?
Yeti crab;Kepiting yeti;Kiwa|Sulit|Krustasea laut dalam apakah yang memiliki rambut-rambut halus di capitnya dan sering ditemukan di sekitar ventilasi hidrotermal?
Isopoda raksasa;Giant isopod;Bathynomus;Kutu laut raksasa|Sulit|Krustasea laut dalam apakah yang bentuknya menyerupai kutu kayu raksasa dan sebenarnya masih berkerabat dengan kutu kayu darat?
Naga biru;Glaucus atlanticus;Blue dragon;Siput naga biru;Glaucus|Sulit|Siput laut kecil berwarna biru keperakan apakah yang mengapung terbalik di permukaan laut, memangsa ubur-ubur beracun, dan menyimpan sengatannya untuk pertahanan dirinya sendiri?|Naga biru (Glaucus atlanticus)
Dumbo octopus;Gurita dumbo;Dumbo|Sulit|Gurita laut dalam apakah yang memiliki sirip menyerupai telinga gajah di bagian atas kepalanya?
Vampire squid;Cumi-cumi vampir;Cumi cumi vampir;Vampyroteuthis|Sulit|Hewan cephalopoda apakah yang dijuluki vampir karena memiliki selaput yang menghubungkan lengannya sehingga menyerupai jubah?
Ubur-ubur abadi;Turritopsis dohrnii;Turritopsis;Immortal jellyfish|Sulit|Ubur-ubur kecil apakah yang dapat kembali dari fase dewasa menjadi polip sehingga dianggap secara biologis tidak mengenal usia tua?|Turritopsis dohrnii
Cacing beludru;Velvet worm;Onychophora|Sulit|Hewan tak bertulang belakang apakah yang memiliki banyak kaki pendek, tubuh lunak, dan mampu mengeluarkan lendir lengket untuk menangkap mangsa?
Sea angel;Malaikat laut;Clione limacina;Clione|Sulit|Moluska laut transparan tanpa cangkang apakah yang hidup di perairan dingin, berenang dengan sepasang struktur mirip sayap, dan memangsa siput kecil yang dijuluki kupu-kupu laut?|Sea angel (Clione limacina), juga disebut malaikat laut
# ===== EKSTREM (50) =====
Atretochoana eiselti;Atretochoana;Sesilia tanpa paru-paru;Sesilia tanpa paru|Ekstrem|Amfibi ordo Gymnophiona apakah yang dikenal sebagai tetrapoda tanpa paru-paru terbesar yang pernah diketahui, memiliki sistem pernapasan kulit, serta mengalami modifikasi ekstrem pada struktur tengkoraknya?
Nasikabatrachus sahyadrensis;Nasikabatrachus;Katak ungu India;Katak ungu;Purple frog;Indian purple frog|Ekstrem|Katak endemik Pegunungan Ghats Barat di India apakah yang tergolong famili Nasikabatrachidae dan secara filogenetik merupakan kelompok saudara dari katak famili Sooglossidae yang hanya ditemukan di Seychelles?|Katak ungu India (purple frog)
Rheobatrachus;Rheobatrachus silus;Katak pengeram lambung;Gastric-brooding frog;Gastric brooding frog|Ekstrem|Genus katak Australia apakah yang pernah terkenal karena betinanya menelan telur yang telah dibuahi, membiarkan larva berkembang di dalam lambung, lalu mengeluarkan anak-anaknya melalui mulut? Hewan ini telah dinyatakan punah.|Katak pengeram lambung (gastric-brooding frog)
Boulengerula taitanus;Boulengerula;Sesilia Taita;Taita African caecilian|Ekstrem|Amfibi sesilia dari Pegunungan Taita, Kenya, apakah yang anak-anaknya memiliki gigi khusus untuk mengelupas dan memakan lapisan kulit luar induk betinanya sebagai sumber nutrisi?
Tikus mondok telanjang;Tikus tanah telanjang;Heterocephalus glaber;Heterocephalus;Naked mole rat;Naked mole-rat|Ekstrem|Mamalia pengerat apakah yang memiliki sistem sosial eusosial dengan satu betina reproduktif utama, pembagian kasta pekerja, serta kehidupan koloni bawah tanah yang sangat terorganisasi?|Tikus mondok telanjang (Heterocephalus glaber)
Dromiciops;Dromiciops gliroides;Monito del monte;Monito|Ekstrem|Genus marsupial kecil asal hutan beriklim sedang Amerika Selatan apakah yang menjadi satu-satunya perwakilan hidup dari ordo Microbiotheria, suatu garis keturunan marsupial kuno yang berkerabat dengan marsupial Australia?|Monito del monte
Paucidentomys vermidax;Paucidentomys|Ekstrem|Tikus celurut endemik Sulawesi apakah yang tidak memiliki gigi geraham, memiliki gigi seri atas berbentuk bikuspid, dan diduga hanya memakan cacing tanah?
Antechinus;Antekinus|Ekstrem|Genus marsupial karnivora Australia apakah yang seluruh pejantan dewasanya mengalami kematian setelah periode kawin yang sangat singkat dan tersinkronisasi akibat perubahan hormonal ekstrem?
Tarsipes rostratus;Tarsipes;Honey possum;Possum madu;Posum madu;Noolbenger|Ekstrem|Marsupial mungil endemik Australia Barat Daya apakah yang hampir sepenuhnya memakan nektar dan serbuk sari, serta memiliki lidah panjang dengan papila seperti sikat?|Possum madu (honey possum)
Hemicentetes semispinosus;Hemicentetes;Tenrek bergaris dataran rendah;Lowland streaked tenrec;Streaked tenrec|Ekstrem|Mamalia endemik Madagaskar apakah yang memiliki alat penghasil suara berupa susunan duri khusus yang digetarkan satu sama lain untuk berkomunikasi?|Tenrek bergaris dataran rendah (lowland streaked tenrec)
Channichthyidae;Icefish;Ikan es;Ikan berdarah putih;Ikan darah putih|Ekstrem|Famili ikan Antarktika apakah yang dikenal sebagai satu-satunya kelompok vertebrata hidup yang tidak memiliki hemoglobin dalam darahnya?|Icefish atau ikan berdarah putih
Pseudoliparis swirei;Pseudoliparis;Mariana snailfish;Ikan siput Mariana|Ekstrem|Spesies ikan siput (snailfish) apakah yang ditemukan di Palung Mariana dan menjadi salah satu vertebrata terdalam yang berhasil dikumpulkan secara langsung dari zona hadal?|Ikan siput Mariana (Mariana snailfish)
Eurypharynx pelecanoides;Eurypharynx;Pelican eel;Belut pelikan;Gulper eel|Ekstrem|Ikan laut dalam apakah yang memiliki rahang sangat elastis dan dapat membuka mulut dengan ukuran luar biasa besar, sementara bagian ujung ekornya memiliki organ bercahaya?|Belut pelikan (pelican eel atau gulper eel)
Lampris guttatus;Lampris;Opah;Ikan opah|Ekstrem|Ikan pelagis apakah yang dikenal sebagai ikan berdarah panas sejati karena mampu mempertahankan suhu seluruh tubuhnya di atas suhu air sekitarnya melalui sistem pertukaran panas pada insang?|Opah
Dolichopteryx longipes;Dolichopteryx;Spookfish;Brownsnout spookfish;Ikan hantu|Ekstrem|Ikan laut dalam apakah yang memiliki struktur cermin pada bagian mata, memanfaatkan lapisan reflektif untuk membentuk citra visual, bukan hanya mengandalkan lensa seperti kebanyakan vertebrata?|Spookfish (brownsnout spookfish)
Malacosteus niger;Malacosteus;Stoplight loosejaw;Loosejaw|Ekstrem|Spesies ikan naga laut dalam apakah yang menghasilkan bioluminesensi merah-jauh melalui fotofor suborbital dan memiliki adaptasi retina untuk mendeteksi panjang gelombang cahaya tersebut?|Stoplight loosejaw
Neoceratodus forsteri;Neoceratodus;Ikan paru-paru Australia;Australian lungfish;Queensland lungfish|Ekstrem|Ikan paru-paru apakah yang hanya hidup di sungai-sungai Queensland, Australia, dianggap fosil hidup karena nyaris tidak berubah sejak ratusan juta tahun, memiliki sirip berlobus, dan hanya memiliki satu paru-paru?|Ikan paru-paru Australia (Australian lungfish)
Nothobranchius furzeri;Nothobranchius;Turquoise killifish;Killifish turkuois;Killifish|Ekstrem|Ikan pembunuh tahunan dari Afrika apakah yang hidup di kolam musiman, memiliki masa hidup alami sangat singkat, dan embrionya dapat mengalami diapause untuk bertahan menghadapi kekeringan?|Turquoise killifish
Chauliodus sloani;Chauliodus;Viperfish;Sloane's viperfish;Sloanes viperfish|Ekstrem|Ikan laut dalam genus apakah yang memiliki gigi taring sangat panjang, fotofor di bagian bawah tubuh, dan menggunakan jari-jari sirip dorsal pertamanya sebagai semacam umpan bercahaya?|Viperfish (Sloane's viperfish)
Mola tecta;Hoodwinker sunfish|Ekstrem|Spesies ikan mola apakah yang baru dideskripsikan secara ilmiah pada 2017 setelah sebelumnya lama dianggap sebagai bagian dari spesies mola lainnya, dan terutama ditemukan di perairan beriklim sedang belahan Bumi Selatan?|Hoodwinker sunfish
Chrysomallon squamiferum;Chrysomallon;Scaly-foot snail;Scaly foot snail;Siput kaki bersisik;Siput kaki sisik;Siput berkaki sisik|Ekstrem|Siput laut dalam apakah yang memiliki sisik dermal pada bagian kakinya yang mengandung besi sulfida, hidup di sekitar ventilasi hidrotermal Samudra Hindia, dan memiliki hubungan simbiosis dengan bakteri kemosintetik?|Siput kaki bersisik (scaly-foot snail)
Riftia pachyptila;Riftia;Cacing tabung raksasa;Giant tube worm|Ekstrem|Cacing tabung hidrotermal apakah yang ketika dewasa tidak memiliki mulut maupun saluran pencernaan, tetapi memperoleh nutrisi melalui bakteri kemoautotrof yang hidup di organ khusus bernama trophosome?|Cacing tabung raksasa (giant tube worm)
Osedax;Cacing pemakan tulang;Cacing zombi;Zombie worm;Bone-eating worm|Ekstrem|Genus cacing laut dalam apakah yang dikenal sebagai pemakan tulang bangkai vertebrata laut, menggunakan jaringan menyerupai akar untuk menembus tulang, serta memiliki pejantan kerdil yang hidup di dalam tabung betina?|Cacing pemakan tulang (zombie worm)
Henneguya salminicola;Henneguya;Henneguya salmonicola|Ekstrem|Organisme parasit dari kelompok Myxozoa apakah yang menginfeksi salmon dan menjadi contoh hewan multiseluler pertama yang diketahui kehilangan genom mitokondria sepenuhnya?
Elysia chlorotica;Elysia;Eastern emerald elysia;Siput laut zamrud timur|Ekstrem|Siput laut dari kelompok Sacoglossa apakah yang mampu menyimpan kloroplas alga yang dimakannya di dalam sel tubuhnya, kemudian mempertahankan aktivitas fotosintesis selama berbulan-bulan?|Eastern emerald elysia
Xenoturbella bocki;Xenoturbella|Ekstrem|Hewan laut berbentuk cacing apakah yang pernah mengalami kebingungan klasifikasi selama puluhan tahun, tidak memiliki otak, memiliki sistem saraf berupa jala difus, dan ditempatkan dalam kelompok Deuterostomia?
Symbion pandora;Symbion|Ekstrem|Hewan mikroskopis apakah yang menjadi anggota filum Cycliophora, ditemukan menempel pada bagian mulut lobster Norwegia, dan memiliki siklus reproduksi dengan beberapa bentuk perkembangan yang sangat tidak biasa?
Kinorhyncha;Kinorhynch;Naga lumpur;Mud dragon;Mud dragons|Ekstrem|Filum avertebrata laut mikroskopis apakah yang memiliki tubuh dengan 11 segmen trunk, bagian kepala yang dapat ditarik keluar, serta struktur sensoris berbentuk duri kecil bernama scalids?|Kinorhyncha (naga lumpur atau mud dragon)
Pycnogonida;Pycnogonid;Pantopoda;Laba-laba laut;Sea spider;Sea spiders|Ekstrem|Kelompok artropoda laut apakah yang bertubuh sangat ramping dengan kaki panjang mirip laba-laba darat, memiliki organ pencernaan yang dapat memanjang hingga ke dalam kaki-kakinya, serta pejantan dari banyak spesiesnya membawa telur menggunakan anggota tubuh khusus bernama oviger?|Pycnogonida (laba-laba laut)
Dicyemida;Dicyemid;Rhombozoa|Ekstrem|Kelompok organisme parasit mikroskopis apakah yang hidup di kantong ginjal atau rongga ekskresi sefalopoda, memiliki tubuh dewasa dengan sekitar 30 sel, dan tidak mempunyai saluran pencernaan?
Acanthocephala;Acanthocephalan;Cacing berkepala duri;Thorny-headed worms;Thorny headed worms|Ekstrem|Filum cacing parasit apakah yang memiliki belalai yang dapat ditarik dan dilengkapi kait-kait melengkung untuk menempel pada dinding usus inangnya, tetapi sama sekali tidak memiliki saluran pencernaan?|Acanthocephala (cacing berkepala duri)
Sacculina;Sacculina carcini;Teritip akar;Rhizocephala|Ekstrem|Genus teritip parasit apakah yang mampu menginfeksi kepiting melalui sistem jaringan menyerupai akar, menyebabkan kemandulan parasitik, serta mengubah karakteristik seksual pejantan inangnya?|Sacculina carcini
Cymothoa exigua;Cymothoa;Tongue-eating louse;Tongue eating louse;Kutu pemakan lidah|Ekstrem|Isopoda laut apakah yang dikenal karena dapat menempati rongga mulut ikan dan menggantikan fungsi lidah asli ikan tersebut?|Kutu pemakan lidah (tongue-eating louse)
Leucochloridium paradoxum;Leucochloridium|Ekstrem|Cacing pipih parasit apakah yang menggunakan siput darat sebagai inang perantara, membentuk kantong larva berwarna mencolok pada tentakel mata siput, dan memanfaatkan burung sebagai inang definitif?
Bdelloidea;Bdelloid;Bdelloid rotifera;Bdelloid rotifers|Ekstrem|Kelompok rotifera mikroskopis apakah yang terkenal sebagai kelompok hewan dengan reproduksi aseksual yang sangat dominan, tanpa pejantan yang berhasil ditemukan pada banyak spesiesnya, serta memiliki kemampuan bertahan dari kekeringan?
Trichoplax adhaerens;Trichoplax|Ekstrem|Spesies hewan laut sangat sederhana apakah yang termasuk filum Placozoa, memiliki tubuh seperti lempengan tipis, serta tidak memiliki sistem saraf, otot, maupun organ sejati?
Nemertea;Nemertini;Nemertean;Ribbon worm;Ribbon worms;Cacing pita laut|Ekstrem|Filum cacing laut apakah yang memiliki probosis yang dapat dijulurkan keluar dan tersimpan dalam rongga khusus bernama rhynchocoel, serta mempunyai sistem peredaran darah tertutup?|Nemertea (ribbon worms)
Chaetognatha;Cacing panah;Arrow worm;Arrow worms|Ekstrem|Filum hewan laut planktonik apakah yang bertubuh ramping dan transparan dengan sirip samping serta sirip ekor, memiliki duri pencengkeram kitin di sekitar mulut, dan merupakan predator penting zooplankton?|Chaetognatha (cacing panah atau arrow worms)
Remipedia;Remipede;Remipedes|Ekstrem|Kelompok krustasea apakah yang sebagian besar ditemukan di gua-gua laut dengan perairan campuran air tawar dan air laut, memiliki tubuh memanjang bersegmen, tidak memiliki mata, serta berenang dengan banyak kaki samping?
Phronima sedentaria;Phronima|Ekstrem|Krustasea amphipoda laut apakah yang menggunakan tubuh salp yang telah dilubanginya sebagai wadah untuk bertelur dan membesarkan keturunannya di laut terbuka?
Erenna;Erenna sirena|Ekstrem|Genus sifonofora laut dalam apakah yang menggunakan umpan bioluminesen dengan material fluoresen merah untuk menarik ikan sebagai mangsa?|Erenna (contoh: Erenna sirena)
Spirula spirula;Spirula;Ram's horn squid;Rams horn squid;Cumi-cumi tanduk domba|Ekstrem|Spesies cumi-cumi apakah yang menjadi satu-satunya sefalopoda hidup dengan cangkang internal berkapur berbentuk spiral dan memiliki banyak ruang yang berfungsi mengatur daya apung?|Cumi-cumi tanduk domba (ram's horn squid)
Argonauta;Paper nautilus;Nautilus kertas;Argonaut;Gurita Argonauta|Ekstrem|Genus gurita pelagis apakah yang betinanya menghasilkan struktur menyerupai cangkang dari sekresi lengan khusus, tetapi secara anatomi bukan merupakan cangkang sejati yang dihasilkan mantel?|Nautilus kertas (paper nautilus)
Graneledone boreopacifica;Graneledone|Ekstrem|Spesies gurita laut dalam apakah yang memegang rekor periode pengeraman telur terpanjang yang pernah diamati secara langsung pada hewan, yaitu sekitar 53 bulan?
Magnapinna;Bigfin squid;Cumi-cumi sirip besar;Cumi cumi sirip besar|Ekstrem|Genus cumi-cumi laut dalam apakah yang memiliki sirip sangat besar serta delapan lengan dan dua tentakel dengan filamen luar biasa panjang yang dapat membentuk sudut menyerupai siku?|Cumi-cumi sirip besar (bigfin squid)
Neopilina galatheae;Neopilina|Ekstrem|Moluska kelas Monoplacophora apakah yang ditemukan hidup kembali melalui ekspedisi laut dalam tahun 1952, setelah kelompoknya sebelumnya dianggap punah sejak era Devon dan hanya diketahui dari catatan fosil?
Enypniastes eximia;Enypniastes;Headless chicken monster;Teripang berenang|Ekstrem|Teripang laut dalam apakah yang memiliki struktur mirip sirip atau selaput di tubuhnya untuk berenang aktif di kolom air, berwarna merah muda hingga oranye, dan tidak menempel di dasar laut?|Teripang berenang, dijuluki headless chicken monster
Hypsibius exemplaris;Hypsibius|Ekstrem|Spesies tardigrada apakah yang menjadi organisme model penelitian laboratorium dan sebelumnya sering keliru diidentifikasi dengan nama spesies lain sebelum akhirnya dideskripsikan sebagai spesies tersendiri pada 2018?
Vargula hilgendorfii;Vargula;Sea firefly;Kunang-kunang laut;Umihotaru|Ekstrem|Krustasea ostracoda kecil apakah yang mampu menghasilkan awan cahaya biru melalui pelepasan luciferin dan luciferase ke dalam air laut, dan tubuh keringnya dahulu dipakai tentara Jepang sebagai penerangan darurat?|Kunang-kunang laut (sea firefly)
Priapulus caudatus;Priapulus;Cacing penis;Penis worm|Ekstrem|Cacing laut dari kelompok Priapulida apakah yang memiliki struktur kepala retraktil bernama introvert dengan sekitar 25 baris struktur sensoris berbentuk duri yang disebut scalids?
`
