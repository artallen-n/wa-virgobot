// modul/_inti/datanegara.js — data negara untuk .tebakbendera dan .tebaknegara (helper murni, bukan pola (core) =>).
// Isi: 193 anggota PBB + Vatikan, Palestina, Taiwan, Kosovo.
// Format per baris: bendera|nama resmi;alias1;alias2|kawasan|ibu kota|ciri khas
// Ciri khas TIDAK boleh menyebut nama negaranya (dipakai sebagai soal .tebaknegara).
const RAW = `
🇮🇩|Indonesia|Asia Tenggara|Jakarta|Negara kepulauan terbesar di dunia, rumah komodo
🇲🇾|Malaysia|Asia Tenggara|Kuala Lumpur|Punya Menara Kembar Petronas
🇸🇬|Singapura;Singapore|Asia Tenggara|Singapura|Negara kota dengan patung Merlion
🇹🇭|Thailand;Muangthai|Asia Tenggara|Bangkok|Negeri Gajah Putih
🇻🇳|Vietnam|Asia Tenggara|Hanoi|Terkenal dengan Teluk Ha Long dan sup pho
🇵🇭|Filipina;Philippines;Pilipina|Asia Tenggara|Manila|Terkenal dengan kendaraan umum jeepney
🇧🇳|Brunei Darussalam;Brunei|Asia Tenggara|Bandar Seri Begawan|Kesultanan kaya minyak di Pulau Kalimantan
🇰🇭|Kamboja;Cambodia|Asia Tenggara|Phnom Penh|Rumah kompleks candi Angkor Wat
🇱🇦|Laos|Asia Tenggara|Vientiane|Satu-satunya negara ASEAN yang tidak punya laut
🇲🇲|Myanmar;Burma|Asia Tenggara|Naypyidaw|Negeri seribu pagoda dengan kota kuno Bagan
🇹🇱|Timor Leste;Timor Timur;East Timor|Asia Tenggara|Dili|Merdeka penuh tahun 2002, berbatasan darat dengan NTT
🇨🇳|Tiongkok;Cina;China;RRC|Asia Timur|Beijing|Punya Tembok Besar dan panda
🇯🇵|Jepang;Japan;Nippon|Asia Timur|Tokyo|Negeri Matahari Terbit dengan Gunung Fuji
🇰🇷|Korea Selatan;Korsel;South Korea|Asia Timur|Seoul|Asal K-pop dan kimchi yang mendunia
🇰🇵|Korea Utara;Korut;North Korea|Asia Timur|Pyongyang|Negara sangat tertutup yang dipimpin dinasti Kim
🇲🇳|Mongolia|Asia Timur|Ulan Bator|Tanah kelahiran Genghis Khan
🇹🇼|Taiwan|Asia Timur|Taipei|Terkenal dengan boba dan gedung Taipei 101
🇮🇳|India|Asia Selatan|New Delhi|Rumah Taj Mahal
🇵🇰|Pakistan|Asia Selatan|Islamabad|Memiliki puncak K2, gunung tertinggi kedua di dunia
🇧🇩|Bangladesh|Asia Selatan|Dhaka|Delta Sungai Gangga dengan hutan bakau Sundarbans
🇱🇰|Sri Lanka;Srilanka;Srilangka;Sri Langka|Asia Selatan|Sri Jayawardenepura Kotte|Pulau penghasil teh Ceylon
🇳🇵|Nepal|Asia Selatan|Kathmandu|Benderanya bukan persegi, rumah Gunung Everest
🇧🇹|Bhutan|Asia Selatan|Thimphu|Mengukur Kebahagiaan Nasional Bruto
🇲🇻|Maladewa;Maldives;Maldives Islands|Asia Selatan|Male|Negara atol dengan resor di atas air
🇦🇫|Afghanistan;Afganistan|Asia Selatan-Tengah|Kabul|Negeri pegunungan Hindu Kush tanpa laut
🇰🇿|Kazakhstan;Kazakstan;Kazahstan|Asia Tengah|Astana|Negara terkurung daratan terluas di dunia
🇺🇿|Uzbekistan|Asia Tengah|Tashkent|Memiliki kota Jalur Sutra Samarkand dan Bukhara
🇹🇲|Turkmenistan|Asia Tengah|Ashgabat|Punya kawah api Darvaza yang disebut pintu neraka
🇰🇬|Kirgizstan;Kyrgyzstan;Kirgistan;Kirgizia|Asia Tengah|Bishkek|Negeri pegunungan dengan Danau Issyk-Kul
🇹🇯|Tajikistan;Tajikstan|Asia Tengah|Dushanbe|Sebagian besar wilayahnya Pegunungan Pamir
🇸🇦|Arab Saudi;Saudi Arabia;Saudi|Timur Tengah|Riyadh|Tempat kota suci Makkah dan Madinah
🇦🇪|Uni Emirat Arab;UEA;UAE;Emirat Arab|Timur Tengah|Abu Dhabi|Punya Burj Khalifa di Dubai
🇶🇦|Qatar|Timur Tengah|Doha|Tuan rumah Piala Dunia 2022
🇰🇼|Kuwait|Timur Tengah|Kuwait City|Negara kaya minyak di ujung utara Teluk Persia
🇧🇭|Bahrain|Timur Tengah|Manama|Negara pulau kecil di Teluk Persia yang menggelar balap F1
🇴🇲|Oman|Timur Tengah|Muskat|Kesultanan di ujung tenggara Jazirah Arab
🇾🇪|Yaman;Yemen|Timur Tengah|Sanaa|Pemilik Pulau Socotra dengan pohon darah naga
🇮🇶|Irak;Iraq|Timur Tengah|Baghdad|Tanah Mesopotamia kuno
🇮🇷|Iran;Persia|Timur Tengah|Teheran|Punya reruntuhan Persepolis dan karpet yang mendunia
🇯🇴|Yordania;Jordan;Yordan|Timur Tengah|Amman|Terkenal dengan kota kuno Petra
🇱🇧|Lebanon;Libanon|Timur Tengah|Beirut|Benderanya bergambar pohon aras
🇸🇾|Suriah;Syria;Siria|Timur Tengah|Damaskus|Ibu kotanya salah satu kota tertua di dunia
🇮🇱|Israel|Timur Tengah|Yerusalem (status diperdebatkan)|Berbatasan dengan Lebanon, Suriah, Yordania, dan Mesir
🇵🇸|Palestina;Palestine|Timur Tengah|Yerusalem Timur|Wilayahnya meliputi Gaza dan Tepi Barat
🇹🇷|Turki;Turkey;Turkiye|Lintas Asia-Eropa|Ankara|Punya Hagia Sophia dan balon udara Cappadocia
🇨🇾|Siprus;Cyprus|Laut Tengah|Nikosia|Pulau yang ibu kotanya terbelah dua
🇬🇪|Georgia|Kaukasus|Tbilisi|Salah satu tempat tertua pembuatan anggur
🇦🇲|Armenia|Kaukasus|Yerevan|Negara pertama yang menjadikan Kristen agama resmi
🇦🇿|Azerbaijan;Azerbaidjan|Kaukasus|Baku|Dijuluki negeri api di tepi Laut Kaspia
🇬🇧|Inggris;Britania Raya;UK;United Kingdom;Britania|Eropa Barat|London|Punya menara jam Big Ben
🇮🇪|Irlandia;Ireland|Eropa Barat|Dublin|Asal perayaan Santo Patrick
🇫🇷|Prancis;Perancis;France|Eropa Barat|Paris|Punya Menara Eiffel
🇧🇪|Belgia;Belgium|Eropa Barat|Brussel|Terkenal dengan cokelat dan wafel
🇳🇱|Belanda;Netherlands;Holland|Eropa Barat|Amsterdam|Negeri kincir angin dan tulip
🇱🇺|Luksemburg;Luxembourg;Luxemburg|Eropa Barat|Luksemburg|Keharyapatihan kecil yang sangat kaya
🇲🇨|Monako;Monaco|Eropa Barat|Monako|Negara mungil dengan kasino Monte Carlo
🇩🇪|Jerman;Germany|Eropa Tengah|Berlin|Punya Gerbang Brandenburg
🇨🇭|Swiss;Switzerland;Swis|Eropa Tengah|Bern|Terkenal dengan jam tangan dan pegunungan Alpen
🇦🇹|Austria|Eropa Tengah|Wina|Tanah kelahiran Mozart
🇱🇮|Liechtenstein;Liechtenstien|Eropa Tengah|Vaduz|Kepangeranan mungil di antara Swiss dan Austria
🇵🇱|Polandia;Poland|Eropa Tengah|Warsawa|Tanah kelahiran Marie Curie
🇨🇿|Ceko;Republik Ceko;Czechia;Czech;Cekia|Eropa Tengah|Praha|Terkenal dengan jam astronomi tua di ibu kotanya
🇸🇰|Slovakia;Slowakia|Eropa Tengah|Bratislava|Berpisah damai dari tetangga baratnya tahun 1993
🇭🇺|Hungaria;Hungary;Honggaria|Eropa Tengah|Budapest|Asal penemu kubus Rubik
🇸🇮|Slovenia|Eropa Tengah|Ljubljana|Terkenal dengan Danau Bled
🇮🇹|Italia;Italy|Eropa Selatan|Roma|Negeri berbentuk sepatu bot
🇻🇦|Vatikan;Vatican;Kota Vatikan|Eropa Selatan|Vatikan|Negara terkecil di dunia, tempat tinggal Paus
🇸🇲|San Marino|Eropa Selatan|San Marino|Republik tua yang dikelilingi Italia
🇲🇹|Malta|Eropa Selatan|Valletta|Negara kepulauan di selatan Sisilia
🇪🇸|Spanyol;Spain|Eropa Selatan|Madrid|Asal tarian flamenco
🇵🇹|Portugal|Eropa Selatan|Lisbon|Tanah kelahiran Cristiano Ronaldo
🇦🇩|Andorra|Eropa Selatan|Andorra la Vella|Negara kecil di Pegunungan Pirenia
🇬🇷|Yunani;Greece|Eropa Selatan|Athena|Tempat lahir Olimpiade
🇦🇱|Albania|Eropa Tenggara|Tirana|Benderanya bergambar elang berkepala dua berlatar merah
🇲🇰|Makedonia Utara;North Macedonia;Makedonia|Eropa Tenggara|Skopje|Berganti nama resmi pada 2019
🇧🇬|Bulgaria|Eropa Tenggara|Sofia|Penghasil minyak mawar terkenal
🇷🇴|Rumania;Romania|Eropa Tenggara|Bukares|Tempat legenda Drakula di Transilvania
🇲🇩|Moldova;Moldavia|Eropa Timur|Chisinau|Negara kebun anggur di antara Rumania dan Ukraina
🇷🇸|Serbia|Eropa Tenggara|Beograd|Tanah kelahiran petenis Novak Djokovic
🇲🇪|Montenegro|Eropa Tenggara|Podgorica|Namanya berarti gunung hitam
🇧🇦|Bosnia dan Herzegovina;Bosnia;Bosnia Herzegovina;Bosnia Herzegowina|Eropa Tenggara|Sarajevo|Punya jembatan tua Mostar
🇭🇷|Kroasia;Croatia;Kroatia|Eropa Tenggara|Zagreb|Timnas bolanya berjersey kotak-kotak
🇽🇰|Kosovo|Eropa Tenggara|Pristina|Menyatakan merdeka dari Serbia pada 2008
🇷🇺|Rusia;Russia|Eropa Timur & Asia Utara|Moskow|Negara terluas di dunia
🇺🇦|Ukraina;Ukraine|Eropa Timur|Kyiv|Lumbung gandum Eropa berbendera biru-kuning
🇧🇾|Belarus;Belarusia;Belorusia|Eropa Timur|Minsk|Dulu sering disebut Rusia Putih
🇱🇹|Lituania;Lithuania;Lithuania Republic|Eropa Utara (Baltik)|Vilnius|Negara Baltik paling selatan
🇱🇻|Latvia|Eropa Utara (Baltik)|Riga|Negara Baltik yang diapit dua negara Baltik lain
🇪🇪|Estonia|Eropa Utara (Baltik)|Tallinn|Pelopor pemerintahan digital dan asal Skype
🇫🇮|Finlandia;Finland|Eropa Utara|Helsinki|Negeri seribu danau dan sauna
🇸🇪|Swedia;Sweden|Eropa Utara|Stockholm|Asal IKEA dan grup ABBA
🇳🇴|Norwegia;Norway|Eropa Utara|Oslo|Terkenal dengan fjord
🇩🇰|Denmark|Eropa Utara|Kopenhagen|Asal mainan LEGO
🇮🇸|Islandia;Iceland|Eropa Utara|Reykjavik|Negeri es dan gunung api di Atlantik Utara
🇪🇬|Mesir;Egypt|Afrika Utara|Kairo|Punya Piramida Giza dan Sungai Nil
🇱🇾|Libya;Libia|Afrika Utara|Tripoli|Pernah lama dipimpin Muammar Gaddafi
🇹🇳|Tunisia|Afrika Utara|Tunis|Tempat reruntuhan kota kuno Kartago
🇩🇿|Aljazair;Algeria;Al Jazair|Afrika Utara|Aljir|Negara terluas di Afrika
🇲🇦|Maroko;Morocco|Afrika Utara|Rabat|Punya kota Casablanca dan Marrakesh
🇸🇩|Sudan|Afrika Timur Laut|Khartoum|Tempat pertemuan Nil Biru dan Nil Putih
🇸🇸|Sudan Selatan;South Sudan|Afrika Timur|Juba|Negara anggota PBB termuda, merdeka 2011
🇪🇹|Ethiopia;Etiopia|Afrika Timur|Addis Ababa|Asal tanaman kopi
🇪🇷|Eritrea|Afrika Timur|Asmara|Berpisah dari Ethiopia tahun 1993
🇩🇯|Djibouti;Jibuti|Afrika Timur|Djibouti|Negara kecil di mulut Laut Merah
🇸🇴|Somalia|Afrika Timur|Mogadishu|Menempati ujung Tanduk Afrika
🇰🇪|Kenya|Afrika Timur|Nairobi|Terkenal dengan safari Masai Mara dan pelari jarak jauh
🇺🇬|Uganda|Afrika Timur|Kampala|Berjuluk Mutiara Afrika
🇹🇿|Tanzania|Afrika Timur|Dodoma|Punya Gunung Kilimanjaro
🇷🇼|Rwanda;Ruanda|Afrika Timur|Kigali|Negeri seribu bukit dengan gorila gunung
🇧🇮|Burundi|Afrika Timur|Gitega|Negara kecil di tepi utara Danau Tanganyika
🇲🇼|Malawi|Afrika Timur|Lilongwe|Berjuluk jantung Afrika yang hangat
🇲🇿|Mozambik;Mozambique|Afrika Tenggara|Maputo|Benderanya bergambar senapan AK-47
🇿🇲|Zambia|Afrika bagian selatan|Lusaka|Penghasil tembaga dengan Air Terjun Victoria di perbatasannya
🇿🇼|Zimbabwe;Zimbabue|Afrika bagian selatan|Harare|Pernah mengalami hiperinflasi ekstrem
🇲🇬|Madagaskar;Madagascar|Afrika Timur (pulau)|Antananarivo|Pulau besar habitat lemur
🇰🇲|Komoro;Comoros;Komoros|Afrika Timur (pulau)|Moroni|Negara kepulauan vulkanik di Selat Mozambik
🇸🇨|Seychelles;Seisel|Afrika Timur (pulau)|Victoria|Negara kepulauan tropis dengan kelapa coco de mer
🇲🇺|Mauritius|Afrika Timur (pulau)|Port Louis|Dulu habitat burung dodo
🇿🇦|Afrika Selatan;Afsel;South Africa|Afrika bagian selatan|Pretoria, Cape Town, dan Bloemfontein|Tanah kelahiran Nelson Mandela
🇳🇦|Namibia|Afrika bagian selatan|Windhoek|Punya bukit pasir merah Gurun Namib
🇧🇼|Botswana|Afrika bagian selatan|Gaborone|Terkenal dengan Delta Okavango dan berlian
🇱🇸|Lesotho;Lesoto|Afrika bagian selatan|Maseru|Kerajaan yang seluruhnya dikelilingi Afrika Selatan
🇸🇿|Eswatini;Swaziland;Swazilan|Afrika bagian selatan|Mbabane|Kerajaan kecil yang berganti nama pada 2018
🇦🇴|Angola|Afrika Tengah-Barat|Luanda|Bekas jajahan Portugis yang kaya minyak di pantai Atlantik
🇨🇩|Republik Demokratik Kongo;RD Kongo;Kongo Kinshasa;DR Kongo;DR Congo;Democratic Republic of the Congo|Afrika Tengah|Kinshasa|Habitat okapi, dulu bernama Zaire
🇨🇬|Republik Kongo;Kongo Brazzaville;Republic of the Congo|Afrika Tengah|Brazzaville|Ibu kotanya berseberangan sungai dengan Kinshasa
🇬🇦|Gabon|Afrika Tengah|Libreville|Negara berhutan lebat tempat gajah hutan di pantai Atlantik
🇬🇶|Guinea Khatulistiwa;Equatorial Guinea;Guinea Ekuatorial|Afrika Tengah|Ciudad de la Paz|Satu-satunya negara Afrika berbahasa resmi Spanyol yang berdaulat
🇨🇲|Kamerun;Cameroon|Afrika Tengah|Yaounde|Timnas bolanya berjuluk Singa Gagah
🇨🇫|Republik Afrika Tengah;Afrika Tengah;Central African Republic|Afrika Tengah|Bangui|Namanya persis menggambarkan letaknya di benua
🇹🇩|Chad;Cad|Afrika Tengah|N'Djamena|Dinamai dari danau besar di perbatasan baratnya
🇸🇹|Sao Tome dan Principe;Sao Tome;Sao Tome and Principe|Afrika Tengah (pulau)|Sao Tome|Dua pulau penghasil kakao di Teluk Guinea
🇳🇬|Nigeria|Afrika Barat|Abuja|Negara berpenduduk terbanyak di Afrika
🇳🇪|Niger|Afrika Barat|Niamey|Negara gurun tanpa laut yang namanya dari sebuah sungai
🇲🇱|Mali|Afrika Barat|Bamako|Punya kota legendaris Timbuktu
🇧🇫|Burkina Faso;Burkina|Afrika Barat|Ouagadougou|Dulu bernama Volta Hulu
🇧🇯|Benin|Afrika Barat|Porto-Novo|Tanah asal kepercayaan Vodun
🇹🇬|Togo|Afrika Barat|Lome|Negara sempit memanjang di timur Ghana
🇬🇭|Ghana|Afrika Barat|Accra|Penghasil kakao dengan Danau Volta
🇨🇮|Pantai Gading;Cote d'Ivoire;Ivory Coast|Afrika Barat|Yamoussoukro|Penghasil kakao terbesar di dunia
🇱🇷|Liberia|Afrika Barat|Monrovia|Didirikan oleh bekas budak dari Amerika
🇸🇱|Sierra Leone;Siera Leone|Afrika Barat|Freetown|Namanya berarti pegunungan singa
🇬🇳|Guinea|Afrika Barat|Conakry|Kaya bauksit, hulu Sungai Niger ada di sini
🇬🇼|Guinea-Bissau;Guinea Bissau|Afrika Barat|Bissau|Bekas jajahan Portugis penghasil jambu mete
🇸🇳|Senegal|Afrika Barat|Dakar|Tujuan akhir Reli Dakar klasik
🇬🇲|Gambia|Afrika Barat|Banjul|Negara sempit yang mengikuti aliran sebuah sungai
🇨🇻|Tanjung Verde;Cape Verde;Cabo Verde|Afrika Barat (pulau)|Praia|Negara kepulauan asal penyanyi Cesaria Evora
🇲🇷|Mauritania|Afrika Barat|Nouakchott|Punya formasi Mata Sahara
🇺🇸|Amerika Serikat;Amerika;AS;USA;US|Amerika Utara|Washington, D.C.|Punya Patung Liberty
🇨🇦|Kanada;Canada|Amerika Utara|Ottawa|Terkenal dengan daun mapel
🇲🇽|Meksiko;Mexico|Amerika Utara|Mexico City|Asal taco dan peninggalan Chichen Itza
🇬🇹|Guatemala|Amerika Tengah|Guatemala City|Punya piramida Maya Tikal
🇧🇿|Belize|Amerika Tengah|Belmopan|Terkenal dengan Great Blue Hole
🇸🇻|El Salvador;Salvador|Amerika Tengah|San Salvador|Pernah menjadikan Bitcoin alat pembayaran sah
🇭🇳|Honduras|Amerika Tengah|Tegucigalpa|Punya reruntuhan Maya Copan
🇳🇮|Nikaragua;Nicaragua|Amerika Tengah|Managua|Negeri danau dan gunung api dengan danau terbesar di kawasannya
🇨🇷|Kosta Rika;Costa Rica;Kostarika|Amerika Tengah|San Jose|Tidak punya tentara dan kaya keanekaragaman hayati
🇵🇦|Panama|Amerika Tengah|Panama City|Punya terusan penghubung Atlantik dan Pasifik
🇨🇺|Kuba;Cuba|Karibia|Havana|Terkenal dengan cerutu dan mobil antik
🇯🇲|Jamaika;Jamaica|Karibia|Kingston|Tanah kelahiran Bob Marley dan Usain Bolt
🇭🇹|Haiti|Karibia|Port-au-Prince|Republik pertama yang lahir dari pemberontakan budak
🇩🇴|Republik Dominika;Dominican Republic;Dominikana|Karibia|Santo Domingo|Berbagi Pulau Hispaniola di sisi timur
🇧🇸|Bahama;Bahamas|Karibia|Nassau|Terkenal dengan babi yang berenang di pantai
🇧🇧|Barbados|Karibia|Bridgetown|Tanah kelahiran penyanyi Rihanna
🇹🇹|Trinidad dan Tobago;Trinidad;Trinidad and Tobago|Karibia|Port of Spain|Asal alat musik steelpan
🇬🇩|Grenada|Karibia|St. George's|Berjuluk Pulau Rempah penghasil pala
🇱🇨|Saint Lucia;St Lucia;Santa Lucia|Karibia|Castries|Punya dua puncak gunung kerucut bernama Pitons
🇻🇨|Saint Vincent dan Grenadine;Saint Vincent;St Vincent;Saint Vincent and the Grenadines|Karibia|Kingstown|Benderanya bergambar tiga wajik hijau
🇦🇬|Antigua dan Barbuda;Antigua;Antigua and Barbuda|Karibia|St. John's|Konon punya 365 pantai
🇰🇳|Saint Kitts dan Nevis;Saint Kitts;St Kitts;Saint Kitts and Nevis|Karibia|Basseterre|Negara terkecil di benua Amerika
🇩🇲|Dominika;Dominica|Karibia|Roseau|Berjuluk Pulau Alam dengan danau air mendidih
🇧🇷|Brasil;Brazil|Amerika Selatan|Brasilia|Juara Piala Dunia terbanyak
🇦🇷|Argentina|Amerika Selatan|Buenos Aires|Tanah kelahiran Lionel Messi
🇨🇱|Chili;Chile;Cile|Amerika Selatan|Santiago|Negara sangat panjang di barat Pegunungan Andes
🇨🇴|Kolombia;Colombia|Amerika Selatan|Bogota|Penghasil kopi dan zamrud terkenal
🇵🇪|Peru|Amerika Selatan|Lima|Punya Machu Picchu
🇻🇪|Venezuela|Amerika Selatan|Caracas|Punya Angel Falls, air terjun tertinggi di dunia
🇪🇨|Ekuador;Ecuador|Amerika Selatan|Quito|Pemilik Kepulauan Galapagos
🇧🇴|Bolivia|Amerika Selatan|Sucre|Punya dataran garam Salar de Uyuni
🇵🇾|Paraguay;Paraguai|Amerika Selatan|Asuncion|Negeri tanpa laut dengan bendungan raksasa Itaipu
🇺🇾|Uruguay;Uruguai|Amerika Selatan|Montevideo|Juara Piala Dunia pertama
🇬🇾|Guyana|Amerika Selatan|Georgetown|Satu-satunya negara berbahasa resmi Inggris di benuanya
🇸🇷|Suriname|Amerika Selatan|Paramaribo|Banyak warganya keturunan Jawa
🇦🇺|Australia|Oseania|Canberra|Rumah kanguru dan koala
🇳🇿|Selandia Baru;New Zealand|Oseania|Wellington|Negeri burung kiwi dan tarian haka
🇵🇬|Papua Nugini;Papua New Guinea;PNG;Papua Niugini|Oseania|Port Moresby|Berbatasan darat langsung dengan Indonesia di timur
🇫🇯|Fiji|Oseania|Suva|Negara kepulauan Pasifik yang jago rugby sevens
🇸🇧|Kepulauan Solomon;Solomon;Solomon Islands|Oseania|Honiara|Lokasi pertempuran Guadalcanal
🇻🇺|Vanuatu|Oseania|Port Vila|Asal ritual lompat darat, cikal bakal bungee jumping
🇼🇸|Samoa|Oseania|Apia|Negara Polinesia yang melompati satu hari kalender pada 2011
🇹🇴|Tonga|Oseania|Nukualofa|Kerajaan Polinesia yang tidak pernah resmi dijajah
🇰🇮|Kiribati|Oseania|Tarawa|Membentang di keempat belahan bumi
🇹🇻|Tuvalu|Oseania|Funafuti|Mendapat uang dari domain internet .tv
🇳🇷|Nauru|Oseania|Yaren (ibu kota de facto)|Negara pulau mungil bekas tambang fosfat
🇲🇭|Kepulauan Marshall;Marshall;Marshall Islands|Oseania|Majuro|Lokasi uji nuklir Atol Bikini
🇫🇲|Mikronesia;Micronesia;Federasi Mikronesia|Oseania|Palikir|Punya reruntuhan kota batu Nan Madol
🇵🇼|Palau|Oseania|Ngerulmud|Terkenal dengan danau ubur-ubur tanpa sengat
`

module.exports = RAW.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [flag, rawNames, region, capital, clue] = l.split('|')
  const names = rawNames.split(';').map((s) => s.trim()).filter(Boolean)
  return { flag, name: names[0], names, region, capital, clue }
})
