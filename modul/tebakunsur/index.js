// modul/tebakunsur/index.js — tebak nama unsur kimia dari lambang & nomor atom, hanya di grup aktif (state di memori saja)
const TIME_MS = 60 * 1000
const HINT_AT_MS = 30 * 1000
const NEXT_DELAY_MS = 6 * 1000
const REWARD_WALLET = 2500
const REWARD_XP = 15
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000

// nomor|lambang|nama resmi;alias1;alias2|golongan|petunjuk
const RAW = `1|H|Hidrogen;Hydrogen|Nonlogam|Unsur paling ringan dan paling melimpah di alam semesta, penyusun air bersama oksigen
2|He|Helium|Gas Mulia|Gas ringan yang tidak mudah terbakar, biasa dipakai untuk mengisi balon terbang
3|Li|Litium;Lithium|Logam Alkali|Logam paling ringan, komponen utama baterai ponsel dan mobil listrik
4|Be|Berilium;Beryllium|Logam Alkali Tanah|Logam ringan beracun yang dipakai pada jendela sinar-X dan campuran logam dirgantara
5|B|Boron|Metaloid|Unsur semilogam penyusun kaca borosilikat (Pyrex) yang tahan panas
6|C|Karbon;Carbon|Nonlogam|Unsur dasar kehidupan, membentuk intan maupun grafit pada isi pensil
7|N|Nitrogen|Nonlogam|Gas yang menyusun sekitar 78% atmosfer Bumi
8|O|Oksigen;Oxygen|Nonlogam|Gas penting untuk pernapasan makhluk hidup dan pembakaran
9|F|Fluorin;Fluor;Fluorine|Halogen|Unsur paling elektronegatif, senyawanya sering ditambahkan ke pasta gigi
10|Ne|Neon|Gas Mulia|Gas mulia yang memancarkan cahaya merah-jingga terang pada lampu reklame
11|Na|Natrium;Sodium|Logam Alkali|Logam reaktif penyusun garam dapur (NaCl) bersama klorin
12|Mg|Magnesium|Logam Alkali Tanah|Logam ringan yang terbakar dengan cahaya putih terang, juga inti molekul klorofil
13|Al|Aluminium;Aluminum|Logam Pasca-transisi|Logam ringan tahan karat yang dipakai untuk badan pesawat dan kaleng minuman
14|Si|Silikon;Silicon|Metaloid|Unsur semikonduktor utama pembuat cip komputer dan sel surya
15|P|Fosfor;Phosphorus|Nonlogam|Unsur yang penting untuk DNA dan tulang, dulu dipakai pada kepala korek api
16|S|Belerang;Sulfur;Sulphur|Nonlogam|Padatan kuning berbau khas yang banyak ditemukan di kawah gunung berapi
17|Cl|Klorin;Klor;Chlorine|Halogen|Gas hijau kekuningan yang dipakai sebagai disinfektan air kolam renang dan pemutih
18|Ar|Argon|Gas Mulia|Gas mulia ketiga terbanyak di atmosfer Bumi (~0,93%), pengisi bola lampu pijar
19|K|Kalium;Potassium|Logam Alkali|Logam alkali reaktif yang banyak terkandung dalam pisang dan penting bagi saraf
20|Ca|Kalsium;Calcium|Logam Alkali Tanah|Mineral utama pembentuk tulang dan gigi serta penyusun batu kapur
21|Sc|Skandium;Scandium|Logam Transisi|Logam ringan keperakan yang dicampurkan ke aluminium untuk rangka sepeda dan peralatan olahraga
22|Ti|Titanium|Logam Transisi|Logam sangat kuat namun ringan dan tahan korosi, dipakai untuk implan medis dan pesawat
23|V|Vanadium|Logam Transisi|Logam keras yang dicampurkan ke baja untuk membuat kunci pas dan perkakas tahan lama
24|Cr|Kromium;Krom;Chromium|Logam Transisi|Logam mengilap tahan karat yang dipakai melapisi bumper kendaraan dan baja tahan karat
25|Mn|Mangan;Manganese|Logam Transisi|Logam keras yang penting dalam pembuatan baja dan baterai kering
26|Fe|Besi;Iron;Ferrum|Logam Transisi|Logam paling banyak dipakai di industri konstruksi dan pengangkut oksigen dalam hemoglobin
27|Co|Kobalt;Cobalt|Logam Transisi|Logam berwarna biru pada pigmen kaca/keramik dan komponen katoda baterai litium
28|Ni|Nikel;Nickel|Logam Transisi|Logam tahan karat yang banyak ditambang di Indonesia untuk baja tahan karat dan baterai EV
29|Cu|Tembaga;Copper;Cuprum|Logam Transisi|Logam kemerahan penghantar listrik yang sangat baik, bahan utama kabel listrik
30|Zn|Seng;Zinc|Logam Transisi|Logam pelapis besi agar tidak berkarat (galvanisasi) dan bahan atap bergelombang
31|Ga|Galium;Gallium|Logam Pasca-transisi|Logam yang bisa meleleh di telapak tangan karena titik lelehnya hanya sekitar 30°C
32|Ge|Germanium|Metaloid|Semilogam yang dipakai pada transistor generasi awal dan serat optik
33|As|Arsenik;Arsen;Arsenic|Metaloid|Unsur semilogam beracun yang terkenal dalam sejarah sebagai racun klasik
34|Se|Selenium|Nonlogam|Unsur yang dibutuhkan tubuh dalam jumlah sangat sedikit dan sifat fotolistriknya dipakai pada mesin fotokopi awal
35|Br|Bromin;Brom;Bromine|Halogen|Satu-satunya unsur nonlogam yang berwujud cair pada suhu kamar, berwarna cokelat kemerahan
36|Kr|Kripton;Krypton|Gas Mulia|Gas mulia yang dipakai dalam lampu kilat fotografi berkecepatan tinggi
37|Rb|Rubidium|Logam Alkali|Logam alkali lunak yang terbakar spontan di udara dan dipakai pada jam atom
38|Sr|Stronsium;Strontium|Logam Alkali Tanah|Logam yang memberi warna merah menyala pada kembang api
39|Y|Itrium;Yttrium|Logam Transisi|Logam yang dinamai dari sebuah desa di Swedia dan dipakai pada laser YAG serta fosfor layar tabung
40|Zr|Zirkonium;Zirconium|Logam Transisi|Logam sangat tahan korosi yang dipakai sebagai pembungkus batang bahan bakar reaktor nuklir
41|Nb|Niobium|Logam Transisi|Logam yang dipakai pada magnet superkonduktor dan baja kuat untuk pipa gas
42|Mo|Molibdenum;Molybdenum|Logam Transisi|Logam bertitik leleh tinggi yang dicampurkan ke baja agar kuat pada suhu tinggi
43|Tc|Teknesium;Technetium;Teknetium|Logam Transisi|Unsur pertama yang dibuat manusia, isotopnya banyak dipakai untuk pencitraan kedokteran nuklir
44|Ru|Rutenium;Ruthenium|Logam Transisi|Logam kelompok platina yang dipakai untuk mengeraskan kontak listrik, namanya dari sebutan Latin untuk Rusia
45|Rh|Rodium;Rhodium|Logam Transisi|Logam mulia sangat mahal untuk katalis knalpot dan pelapis perhiasan emas putih
46|Pd|Paladium;Palladium|Logam Transisi|Logam mulia sekelompok platina yang dipakai pada katalis knalpot mobil dan bisa menyerap banyak hidrogen
47|Ag|Perak;Silver;Argentum|Logam Transisi|Logam mulia berwarna putih mengilap dengan konduktivitas listrik tertinggi
48|Cd|Kadmium;Cadmium|Logam Transisi|Logam lunak beracun yang dulu dipakai sebagai pigmen kuning dan pada baterai isi ulang bersama nikel
49|In|Indium|Logam Pasca-transisi|Logam lunak yang membentuk lapisan konduktor transparan pada layar sentuh
50|Sn|Timah;Tin;Stannum|Logam Pasca-transisi|Logam lunak yang banyak ditambang di Bangka Belitung untuk solder dan pelapis kaleng
51|Sb|Antimon;Antimony;Stibium|Metaloid|Semilogam yang dipakai pada bahan penghambat api dan campuran timbal untuk aki
52|Te|Telurium;Tellurium|Metaloid|Semilogam langka yang dipakai sebagai lapisan pada panel surya film tipis
53|I|Iodin;Yodium;Iodine|Halogen|Unsur halogen ungu kehitaman yang ditambahkan ke garam untuk mencegah penyakit gondok
54|Xe|Xenon|Gas Mulia|Gas mulia berat yang dipakai pada lampu sorot mobil HID dan pendorong ion satelit
55|Cs|Sesium;Cesium;Caesium|Logam Alkali|Logam alkali sangat reaktif yang dipakai pada jam atom penentu definisi satu detik
56|Ba|Barium|Logam Alkali Tanah|Logam alkali tanah berat yang senyawanya dipakai dalam pemeriksaan rontgen saluran cerna
57|La|Lantanum;Lanthanum|Lantanida|Dipakai pada lensa kamera berkualitas dan baterai mobil hibrida, mengawali deret yang menyandang namanya
58|Ce|Serium;Cerium|Lantanida|Lantanida paling melimpah di kerak Bumi yang dipakai pada batu korek api dan pemoles kaca
59|Pr|Praseodimium;Praseodymium|Lantanida|Namanya berarti kembar hijau, dipakai untuk mewarnai kaca dan kacamata pelindung tukang las
60|Nd|Neodimium;Neodymium|Lantanida|Dipakai pada magnet permanen terkuat untuk motor listrik dan earphone
61|Pm|Prometium;Promethium|Lantanida|Lantanida radioaktif yang dinamai dari tokoh Yunani pencuri api para dewa
62|Sm|Samarium|Lantanida|Dipadukan dengan kobalt menjadi magnet kuat yang tahan suhu tinggi
63|Eu|Europium|Lantanida|Dinamai dari sebuah benua, pendarannya dipakai sebagai pengaman uang kertas Euro
64|Gd|Gadolinium|Lantanida|Dipakai sebagai zat kontras pada pemindaian MRI
65|Tb|Terbium|Lantanida|Dipakai untuk fosfor hijau pada lampu hemat energi, namanya dari desa Ytterby
66|Dy|Disprosium;Dysprosium|Lantanida|Namanya berarti sulit didapat, ditambahkan ke magnet motor listrik agar tahan panas
67|Ho|Holmium|Lantanida|Dinamai dari nama Latin kota Stockholm, dipakai pada laser bedah batu ginjal
68|Er|Erbium|Lantanida|Dipakai sebagai penguat sinyal pada kabel serat optik dan pewarna merah muda pada kaca
69|Tm|Tulium;Thulium|Lantanida|Dinamai dari Thule, sebutan kuno untuk wilayah paling utara, dipakai pada alat sinar-X portabel
70|Yb|Iterbium;Ytterbium|Lantanida|Lantanida bernomor 70 yang namanya dari desa Ytterby, dipakai pada jam atom optik dan laser
71|Lu|Lutesium;Lutetium|Lantanida|Lantanida terakhir, dinamai dari sebutan Latin kuno untuk kota Paris
72|Hf|Hafnium|Logam Transisi|Dinamai dari nama Latin Kopenhagen, dipakai pada batang kendali reaktor nuklir
73|Ta|Tantalum|Logam Transisi|Logam tahan korosi yang dipakai pada kapasitor kecil di ponsel dan laptop
74|W|Wolfram;Tungsten|Logam Transisi|Logam dengan titik leleh tertinggi di antara semua logam, dipakai sebagai filamen lampu pijar
75|Re|Renium;Rhenium|Logam Transisi|Logam langka yang dinamai dari sungai di Jerman, dipakai pada bilah turbin mesin jet
76|Os|Osmium|Logam Transisi|Unsur alami terpadat, dipakai pada ujung pena dan kontak listrik yang tahan aus
77|Ir|Iridium|Logam Transisi|Logam sangat padat dan tahan korosi, lapisannya di dalam tanah dikaitkan dengan punahnya dinosaurus
78|Pt|Platina;Platinum|Logam Transisi|Logam mulia berwarna putih keperakan yang sangat langka dan dipakai sebagai katalisator
79|Au|Emas;Gold;Aurum|Logam Transisi|Logam mulia berwarna kuning yang tidak mudah terkorosi, standar perhiasan dan cadangan devisa
80|Hg|Raksa;Merkuri;Mercury;Hydrargyrum|Logam Transisi|Satu-satunya logam yang berwujud cair pada suhu kamar, dulu dipakai dalam termometer
81|Tl|Talium;Thallium|Logam Pasca-transisi|Logam lunak sangat beracun yang pernah dipakai sebagai racun tikus dan sering muncul di novel misteri
82|Pb|Timbal;Lead;Plumbum|Logam Pasca-transisi|Logam berat lunak beracun yang dipakai pada aki mobil dan pelindung radiasi sinar-X
83|Bi|Bismut;Bismuth|Logam Pasca-transisi|Logam dengan kristal berkilau pelangi yang senyawanya dipakai pada obat sakit perut
84|Po|Polonium|Logam Pasca-transisi|Unsur radioaktif temuan Marie Curie yang dinamai dari tanah kelahirannya
85|At|Astatin;Astatine|Halogen|Halogen radioaktif yang sangat langka di alam, namanya berarti tidak stabil
86|Rn|Radon|Gas Mulia|Gas mulia radioaktif yang bisa menumpuk di ruang bawah tanah dan meningkatkan risiko kanker paru
87|Fr|Fransium;Francium|Logam Alkali|Logam alkali radioaktif sangat langka dengan waktu paruh hanya sekitar 22 menit
88|Ra|Radium|Logam Alkali Tanah|Unsur radioaktif yang bersinar biru redup dalam gelap, ditemukan oleh Marie dan Pierre Curie
89|Ac|Aktinium;Actinium|Aktinida|Unsur radioaktif yang mengawali deret di baris paling bawah tabel periodik
90|Th|Torium;Thorium|Aktinida|Aktinida radioaktif yang dipertimbangkan sebagai bahan bakar nuklir alternatif pengganti uranium
91|Pa|Protaktinium;Protactinium|Aktinida|Aktinida yang meluruh menjadi unsur bernomor 89, berada di antara torium dan uranium
92|U|Uranium|Aktinida|Unsur radioaktif berat yang menjadi bahan bakar utama reaktor nuklir
93|Np|Neptunium|Aktinida|Unsur sesudah uranium, dinamai dari planet kedelapan
94|Pu|Plutonium|Aktinida|Unsur buatan radioaktif yang menjadi bahan bom atom yang dijatuhkan di Nagasaki
95|Am|Amerisium;Americium|Aktinida|Unsur buatan radioaktif yang terdapat di dalam detektor asap rumah
96|Cm|Kurium;Curium|Aktinida|Unsur buatan yang dinamai untuk menghormati pasangan ilmuwan Marie dan Pierre
97|Bk|Berkelium|Aktinida|Unsur buatan yang dinamai dari sebuah kota universitas di California
98|Cf|Kalifornium;Californium|Aktinida|Unsur buatan sumber neutron kuat, dinamai dari sebuah negara bagian Amerika Serikat
99|Es|Einsteinium|Aktinida|Ditemukan di sisa ledakan bom hidrogen dan dinamai dari pencetus teori relativitas
100|Fm|Fermium|Aktinida|Dinamai untuk menghormati fisikawan Italia pembangun reaktor nuklir pertama
101|Md|Mendelevium|Aktinida|Dinamai dari ilmuwan Rusia penyusun tabel periodik
102|No|Nobelium|Aktinida|Dinamai dari penemu dinamit yang juga mendirikan penghargaan bergengsi
103|Lr|Lawrensium;Lawrencium|Aktinida|Aktinida terakhir, dinamai dari Ernest penemu siklotron
104|Rf|Ruterfordium;Rutherfordium|Logam Transisi|Unsur superberat yang dinamai dari fisikawan penemu inti atom
105|Db|Dubnium|Logam Transisi|Dinamai dari kota di Rusia tempat lembaga riset nuklir JINR berada
106|Sg|Seaborgium|Logam Transisi|Dinamai dari Glenn, ahli kimia Amerika, saat ia masih hidup
107|Bh|Bohrium|Logam Transisi|Dinamai dari fisikawan Denmark pembuat model atom berlintasan elektron
108|Hs|Hasium;Hassium|Logam Transisi|Dinamai dari nama Latin negara bagian Hessen di Jerman
109|Mt|Meitnerium|Logam Transisi|Dinamai dari Lise, fisikawan perempuan yang ikut menjelaskan fisi nuklir
110|Ds|Darmstadtium|Logam Transisi|Dinamai dari kota di Jerman tempat pusat riset GSI berada
111|Rg|Roentgenium;Rontgenium|Logam Transisi|Dinamai dari ilmuwan Jerman penemu sinar-X
112|Cn|Kopernisium;Copernicium|Logam Transisi|Dinamai dari astronom pencetus model tata surya berpusat Matahari
113|Nh|Nihonium|Logam Pasca-transisi|Unsur pertama temuan ilmuwan Asia, namanya berasal dari sebutan untuk Jepang
114|Fl|Flerovium|Logam Pasca-transisi|Dinamai dari laboratorium Flerov di Rusia
115|Mc|Moskovium;Moscovium|Logam Pasca-transisi|Dinamai dari wilayah yang mengelilingi ibu kota Rusia
116|Lv|Livermorium|Logam Pasca-transisi|Dinamai dari laboratorium nasional Lawrence di sebuah kota di California
117|Ts|Tenesin;Tennessine;Tenesina|Halogen|Unsur superberat yang dinamai dari negara bagian Amerika tempat laboratorium Oak Ridge
118|Og|Oganeson;Oganesson|Gas Mulia|Unsur bernomor atom tertinggi yang sudah dikonfirmasi, dinamai dari fisikawan Yuri`

const ENTRIES = RAW.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [num, sym, rawNames, cat, ...h] = l.split('|')
  const names = rawNames.split(';').map((s) => s.trim()).filter(Boolean)
  return { num: num.trim(), sym: sym.trim(), name: names[0], names, cat: cat.trim(), hint: h.join('|').trim() }
}).filter((e) => e.num && e.sym && e.names.length && e.hint)

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

module.exports = (api) => {
  const games = new Map()
  const lastEnd = new Map()
  const bags = new Map()
  const lastSym = new Map()
  const hourly = new Map()

  function nextEntry(jid) {
    let bag = bags.get(jid)
    if (!bag || !bag.length) {
      bag = ENTRIES.slice()
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]] }
      const ls = lastSym.get(jid)
      if (bag.length > 1 && bag[bag.length - 1].sym === ls) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t }
      bags.set(jid, bag)
    }
    const e = bag.pop()
    lastSym.set(jid, e.sym)
    return e
  }

  const say = async (jid, content) => {
    const sock = api.getSock()
    if (!sock) return
    try { await sock.sendMessage(jid, content) } catch (e) { api.log(`⚠️ tebakunsur: gagal kirim ke ${jid} (${String(e.message).split('\n')[0]})`) }
  }

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.t1); clearTimeout(g.t2)
    games.delete(jid)
    lastEnd.set(jid, Date.now())
    if (api.quiz) api.quiz.end(jid, 'tebakunsur')
    return g
  }

  function startGame(jid) {
    const entry = nextEntry(jid)
    const g = { entry, started: Date.now(), t1: null, t2: null }
    g.t1 = setTimeout(() => {
      if (games.get(jid) !== g) return
      const w = entry.name.replace(/\s+/g, '')
      say(jid, { text: `💡 *PETUNJUK TAMBAHAN*\n${api.THIN}\n🧪 Golongan: ${entry.cat}\n🔤 ${w.length} huruf, diawali huruf *${entry.name[0].toUpperCase()}*\n⏱️ Sisa waktu ${Math.round((TIME_MS - HINT_AT_MS) / 1000)} detik` })
    }, HINT_AT_MS)
    g.t2 = setTimeout(() => {
      if (games.get(jid) !== g) return
      clearGame(jid)
      say(jid, { text: `⌛ *WAKTU HABIS*\n${api.THIN}\nUnsur *${entry.sym}* (No. ${entry.num}) adalah: *${entry.name.toUpperCase()}*\nKetik *.tebakunsur* untuk soal baru.` })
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
    if (!isGroup) return reply('❌ *.tebakunsur* hanya bisa dimainkan di grup.')
    const sub = arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'menyerah' || sub === 'skip') {
      const g = clearGame(jid)
      if (!g) return reply('ℹ️ Tidak ada soal tebak unsur yang sedang berjalan.')
      return reply(`🏳️ *MENYERAH*\n${api.THIN}\nUnsur *${g.entry.sym}* (No. ${g.entry.num}) adalah: *${g.entry.name.toUpperCase()}*\nKetik *.tebakunsur* untuk soal baru.`)
    }
    const cur = games.get(jid)
    if (cur) {
      const sisa = Math.max(1, Math.ceil((TIME_MS - (Date.now() - cur.started)) / 1000))
      return reply(`⚗️ Masih ada soal berjalan!\n⚛️ Lambang: *${cur.entry.sym}* (No. Atom ${cur.entry.num})\n📖 Petunjuk: ${cur.entry.hint}\n⏱️ Sisa ${sisa} detik. Jawab langsung di chat, atau *.tebakunsur nyerah*.`)
    }
    const wait = NEXT_DELAY_MS - (Date.now() - (lastEnd.get(jid) || 0))
    if (wait > 0) return reply(`⏳ Tunggu ${Math.ceil(wait / 1000)} detik lagi untuk soal baru.`)
    if (api.quiz) {
      const q = api.quiz.tryStart(jid, 'tebakunsur')
      if (!q.ok) return reply(`⏳ Grup ini masih bermain *${q.game}*. Selesaikan dulu sebelum *.tebakunsur*.`)
    }
    const g = startGame(jid)
    api.log(`⚗️ tebakunsur dimulai di ${jid}: ${g.entry.sym} (${g.entry.name})`)
    return reply(`⚗️ *TEBAK UNSUR KIMIA*\n${api.THIN}\n⚛️ Lambang: *${g.entry.sym}*  |  No. Atom: *${g.entry.num}*\n📖 Petunjuk: ${g.entry.hint}\n⏱️ Waktu ${TIME_MS / 1000} detik. Jawab nama unsurnya langsung di chat!\n🎁 Hadiah: ${api.rp(REWARD_WALLET)} + ${REWARD_XP} XP (perlu .daftar)`)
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
    try { const me = await api.playerSelf(c); key = me.key } catch (e) { api.log(`⚠️ tebakunsur: identitas pemenang gagal (${String(e.message).split('\n')[0]})`) }
    const rw = giveReward(key)
    const winner = c.msg.key.participant || c.msg.key.remoteJid
    let t = `🎉 *BENAR!*\n${api.THIN}\n@${api.num(winner)} menebak *${g.entry.name.toUpperCase()}* (${g.entry.sym}, No. ${g.entry.num})`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += `\n${rw.note}`
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    t += '\n\nKetik *.tebakunsur* untuk soal baru.'
    api.log(`⚗️ tebakunsur dijawab ${key || winner}: ${g.entry.name}`)
    await c.send({ text: t, mentions: [winner] }, { quoted: c.msg })
    return true
  }

  return {
    name: 'tebakunsur',
    menuOrder: 48,
    menuGroup: '🧠 Kuis berhadiah (grup)',
    menus: {
      game: `▸ *.tebakunsur* — tebak unsur kimia, 60 dtk, Rp2.500 + 15 XP`,
    },
    cmds: ['.tebakunsur'],
    run,
    onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { ENTRIES, norm, games, nextEntry },
  }
}
