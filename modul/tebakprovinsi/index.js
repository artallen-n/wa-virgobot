// modul/tebakprovinsi/index.js — tebak provinsi Indonesia (38) dari kawasan + ciri khas, hanya di grup aktif
// Mesin: _inti/kuistebak.js
const { buatKuisTebak } = require('../_inti/kuistebak')

// nama resmi;alias1;alias2|kawasan|ibu kota|ciri khas (jangan menyebut nama provinsinya)
const RAW = `
Aceh;Nanggroe Aceh Darussalam;NAD|Sumatra|Banda Aceh|Berjuluk Serambi Mekkah, asal tari Saman
Sumatera Utara;Sumatra Utara;Sumut|Sumatra|Medan|Punya Danau Toba dan Pulau Samosir
Sumatera Barat;Sumatra Barat;Sumbar|Sumatra|Padang|Tanah Minangkabau, asal rendang dan rumah gadang
Riau|Sumatra|Pekanbaru|Penghasil minyak di daratan Sumatra dengan tradisi Pacu Jalur
Kepulauan Riau;Kepri|Sumatra|Tanjung Pinang|Provinsi kepulauan tempat Batam dan Natuna
Jambi|Sumatra|Jambi|Punya kompleks Candi Muaro dan Gunung Kerinci
Bengkulu|Sumatra|Bengkulu|Terkenal dengan bunga Rafflesia dan Benteng Marlborough
Sumatera Selatan;Sumatra Selatan;Sumsel|Sumatra|Palembang|Asal pempek dan Jembatan Ampera
Kepulauan Bangka Belitung;Bangka Belitung;Babel|Sumatra|Pangkalpinang|Penghasil timah, latar novel Laskar Pelangi
Lampung|Sumatra|Bandar Lampung|Ujung selatan Sumatra dengan sekolah gajah Way Kambas
Daerah Khusus Jakarta;DKI Jakarta;Jakarta;DKI;DKJ|Jawa|Jakarta|Punya Monumen Nasional dan budaya Betawi
Jawa Barat;Jabar|Jawa|Bandung|Tanah Sunda, asal angklung
Banten|Jawa|Serang|Tempat suku Baduy dan Taman Nasional Ujung Kulon
Jawa Tengah;Jateng|Jawa|Semarang|Tempat berdirinya Candi Borobudur
Daerah Istimewa Yogyakarta;Yogyakarta;DIY;Jogja;Jogjakarta;Yogya;DI Yogyakarta|Jawa|Yogyakarta|Dipimpin Sultan sebagai gubernur, asal gudeg
Jawa Timur;Jatim|Jawa|Surabaya|Punya Gunung Bromo dan reog
Bali|Bali & Nusa Tenggara|Denpasar|Berjuluk Pulau Dewata
Nusa Tenggara Barat;NTB|Bali & Nusa Tenggara|Mataram|Punya Gunung Rinjani dan sirkuit Mandalika
Nusa Tenggara Timur;NTT|Bali & Nusa Tenggara|Kupang|Habitat komodo di Labuan Bajo
Kalimantan Barat;Kalbar|Kalimantan|Pontianak|Ibu kotanya dilintasi garis khatulistiwa
Kalimantan Tengah;Kalteng|Kalimantan|Palangka Raya|Tempat Taman Nasional Tanjung Puting yang penuh orang utan
Kalimantan Selatan;Kalsel|Kalimantan|Banjarbaru|Terkenal dengan pasar terapung dan intan Martapura
Kalimantan Timur;Kaltim|Kalimantan|Samarinda|Lokasi Ibu Kota Nusantara
Kalimantan Utara;Kaltara|Kalimantan|Tanjung Selor|Provinsi paling utara di pulaunya, berbatasan dengan Sabah
Sulawesi Utara;Sulut|Sulawesi|Manado|Punya taman laut Bunaken
Gorontalo|Sulawesi|Gorontalo|Berjuluk Serambi Madinah, terkenal dengan hiu paus Botubarani
Sulawesi Tengah;Sulteng|Sulawesi|Palu|Punya Danau Poso dan Kepulauan Togean
Sulawesi Barat;Sulbar|Sulawesi|Mamuju|Tanah suku Mandar dengan perahu sandeq
Sulawesi Selatan;Sulsel|Sulawesi|Makassar|Asal perahu pinisi dan adat Toraja
Sulawesi Tenggara;Sultra|Sulawesi|Kendari|Punya Wakatobi dan aspal alam Pulau Buton
Maluku|Maluku|Ambon|Kepulauan rempah dengan Banda Neira
Maluku Utara;Malut|Maluku|Sofifi|Tempat Kesultanan Ternate dan Tidore
Papua|Papua|Jayapura|Punya Danau Sentani
Papua Barat|Papua|Manokwari|Provinsi di Kepala Burung dengan Teluk Bintuni
Papua Barat Daya|Papua|Sorong|Gerbang menuju Raja Ampat
Papua Selatan|Papua|Merauke|Ujung timur selatan Indonesia, tanah suku Asmat
Papua Tengah|Papua|Nabire|Tempat tambang Grasberg di Mimika
Papua Pegunungan|Papua|Wamena|Terkenal dengan Lembah Baliem, tidak punya garis pantai
`

const PROVINSI = RAW.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [rawNames, region, capital, clue] = l.split('|')
  const names = rawNames.split(';').map((s) => s.trim()).filter(Boolean)
  return { name: names[0], names, region, capital, clue }
})

module.exports = (api) => buatKuisTebak(api, {
  name: 'tebakprovinsi',
  label: 'tebak provinsi',
  icon: '🏝️',
  menuOrder: 71,
  wallet: 2500,
  xp: 15,
  entries: PROVINSI,
})
