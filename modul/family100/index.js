// modul/family100/index.js — survey jawaban banyak, hanya grup. State di memori.
const TIME_MS = 90 * 1000
const REWARD_EACH = 1000
const REWARD_XP = 8
const REWARD_PER_HOUR = 20
const HOUR_MS = 60 * 60 * 1000

const SURVEY = [
  { q: 'Sesuatu yang biasanya ada di kamar mandi', a: ['sabun', 'gayung', 'handuk', 'sikat', 'cermin', 'ember', 'shampoo', 'pasta'] },
  { q: 'Makanan yang sering jadi lauk', a: ['ayam', 'ikan', 'telur', 'tempe', 'tahu', 'rendang', 'soto', 'bakso'] },
  { q: 'Kendaraan yang melintas di jalan', a: ['motor', 'mobil', 'bus', 'truk', 'sepeda', 'becak', 'angkot', 'kereta'] },
  { q: 'Benda di meja sekolah', a: ['buku', 'pensil', 'penghapus', 'pulpen', 'penggaris', 'tas', 'kertas', 'spidol'] },
  { q: 'Gejala kalau kehujanan', a: ['basah', 'dingin', 'becek', 'banjir', 'flu', 'payung', 'petir', 'mendung'] },
  { q: 'Tempat orang belanja', a: ['pasar', 'warung', 'mall', 'supermarket', 'toko', 'kios', 'online', 'swalayan'] },
  { q: 'Binatang peliharaan', a: ['kucing', 'anjing', 'ikan', 'burung', 'kelinci', 'hamster', 'kura', 'ayam'] },
  { q: 'Yang dipakai saat tidur', a: ['bantal', 'selimut', 'kasur', 'guling', 'piyama', 'lampu', 'kipas', 'kelambu'] },
  { q: 'Buah yang berwarna merah', a: ['apel', 'stroberi', 'semangka', 'ceri', 'tomat', 'delima', 'rambutan', 'jambu'] },
  { q: 'Hewan yang hidup di air', a: ['ikan', 'paus', 'hiu', 'lumba-lumba', 'gurita', 'kepiting', 'udang', 'penyu'] },
  { q: 'Alat musik', a: ['gitar', 'piano', 'drum', 'seruling', 'biola', 'angklung', 'kendang', 'harmonika'] },
  { q: 'Orang yang ada di rumah sakit', a: ['dokter', 'perawat', 'pasien', 'bidan', 'apoteker', 'satpam', 'petugas', 'pengunjung'] },
  { q: 'Bumbu dapur', a: ['garam', 'gula', 'cabai', 'bawang', 'merica', 'kunyit', 'jahe', 'ketumbar'] },
  { q: 'Minuman', a: ['teh', 'kopi', 'susu', 'jus', 'air', 'sirup', 'soda', 'cendol'] },
  { q: 'Sayuran', a: ['bayam', 'wortel', 'kangkung', 'sawi', 'brokoli', 'kol', 'buncis', 'terong'] },
  { q: 'Cabang olahraga', a: ['sepakbola', 'basket', 'voli', 'renang', 'badminton', 'tenis', 'lari', 'futsal'] },
  { q: 'Pakaian', a: ['kemeja', 'celana', 'rok', 'jaket', 'kaos', 'sarung', 'kebaya', 'daster'] },
  { q: 'Alat tulis', a: ['pensil', 'pulpen', 'penghapus', 'penggaris', 'spidol', 'buku', 'rautan', 'stabilo'] },
  { q: 'Jajanan pinggir jalan', a: ['bakso', 'siomay', 'cilok', 'gorengan', 'batagor', 'martabak', 'cireng', 'kebab'] },
  { q: 'Benda yang ada di dapur', a: ['piring', 'gelas', 'sendok', 'garpu', 'panci', 'wajan', 'kompor', 'pisau'] },
  { q: 'Hewan ternak', a: ['sapi', 'kambing', 'ayam', 'bebek', 'kerbau', 'domba', 'kuda', 'angsa'] },
  { q: 'Pulau di Indonesia', a: ['jawa', 'sumatera', 'kalimantan', 'sulawesi', 'bali', 'papua', 'lombok', 'madura'] },
  { q: 'Hari besar di Indonesia', a: ['lebaran', 'natal', 'imlek', 'nyepi', 'waisak', 'galungan', 'kemerdekaan', 'iduladha'] },
  { q: 'Benda di ruang tamu', a: ['sofa', 'meja', 'kursi', 'televisi', 'karpet', 'lampu', 'jam', 'lukisan'] },
  { q: 'Alasan terlambat ke sekolah', a: ['macet', 'hujan', 'banjir', 'ketiduran', 'kesiangan', 'mogok', 'angkot', 'bensin'] },
  { q: 'Hal yang ada di pantai', a: ['pasir', 'ombak', 'laut', 'perahu', 'kelapa', 'payung', 'kerang', 'matahari'] },
  { q: 'Benda berwarna putih', a: ['susu', 'salju', 'awan', 'kapas', 'nasi', 'garam', 'kertas', 'kapur'] },
  { q: 'Benda berbentuk bulat', a: ['bola', 'roda', 'bulan', 'piring', 'koin', 'donat', 'matahari', 'jeruk'] },
  { q: 'Tempat ibadah', a: ['masjid', 'gereja', 'pura', 'vihara', 'klenteng', 'musala', 'kapel', 'langgar'] },
  { q: 'Barang yang dibawa ke sekolah', a: ['tas', 'buku', 'bekal', 'botol', 'sepatu', 'topi', 'payung', 'uang'] },
  { q: 'Aplikasi di ponsel', a: ['whatsapp', 'instagram', 'tiktok', 'youtube', 'facebook', 'gojek', 'shopee', 'telegram'] },
  { q: 'Benda langit', a: ['bulan', 'matahari', 'bintang', 'planet', 'komet', 'galaksi', 'asteroid', 'meteor'] },
  { q: 'Mata pelajaran di sekolah', a: ['matematika', 'ipa', 'ips', 'olahraga', 'seni', 'pkn', 'agama', 'bahasa'] },
  { q: 'Transportasi umum', a: ['bus', 'kereta', 'angkot', 'ojek', 'pesawat', 'kapal', 'taksi', 'becak'] },
  { q: 'Benda di dalam tas', a: ['dompet', 'ponsel', 'buku', 'pulpen', 'kunci', 'tisu', 'charger', 'parfum'] },
  { q: 'Benda di kamar tidur', a: ['kasur', 'bantal', 'guling', 'lemari', 'cermin', 'lampu', 'selimut', 'jam'] },
  { q: 'Alat elektronik di rumah', a: ['televisi', 'kulkas', 'kipas', 'setrika', 'blender', 'radio', 'laptop', 'ac'] },
  { q: 'Alat pertukangan', a: ['palu', 'gergaji', 'obeng', 'paku', 'tang', 'bor', 'meteran', 'kapak'] },
  { q: 'Alat untuk bersih-bersih', a: ['sapu', 'pel', 'kemoceng', 'ember', 'lap', 'sikat', 'pengki', 'sulak'] },
  { q: 'Anggota tubuh di kepala', a: ['mata', 'hidung', 'mulut', 'telinga', 'rambut', 'pipi', 'dahi', 'dagu'] },
  { q: 'Organ dalam tubuh', a: ['jantung', 'paru', 'hati', 'ginjal', 'lambung', 'usus', 'otak', 'limpa'] },
  { q: 'Warna pelangi', a: ['merah', 'jingga', 'kuning', 'hijau', 'biru', 'nila', 'ungu', 'pink'] },
  { q: 'Profesi berseragam', a: ['polisi', 'tentara', 'dokter', 'perawat', 'pilot', 'pramugari', 'satpam', 'pemadam'] },
  { q: 'Cita-cita anak kecil', a: ['dokter', 'polisi', 'tentara', 'guru', 'pilot', 'astronot', 'presiden', 'youtuber'] },
  { q: 'Hewan di kebun binatang', a: ['gajah', 'jerapah', 'harimau', 'singa', 'zebra', 'monyet', 'buaya', 'beruang'] },
  { q: 'Serangga', a: ['nyamuk', 'lalat', 'semut', 'lebah', 'kupu', 'kecoa', 'belalang', 'capung'] },
  { q: 'Hewan berkaki empat', a: ['kucing', 'anjing', 'sapi', 'kambing', 'kuda', 'gajah', 'harimau', 'kelinci'] },
  { q: 'Hewan yang bisa terbang', a: ['burung', 'kelelawar', 'lebah', 'kupu', 'nyamuk', 'lalat', 'capung', 'elang'] },
  { q: 'Buah berwarna kuning', a: ['pisang', 'nanas', 'mangga', 'lemon', 'belimbing', 'pepaya', 'nangka', 'durian'] },
  { q: 'Kue tradisional', a: ['klepon', 'onde', 'serabi', 'lemper', 'dadar', 'putu', 'nagasari', 'lapis'] },
  { q: 'Makanan khas saat Lebaran', a: ['ketupat', 'opor', 'rendang', 'nastar', 'kastengel', 'lontong', 'sambal', 'dodol'] },
  { q: 'Menu sarapan', a: ['nasi', 'roti', 'bubur', 'telur', 'susu', 'lontong', 'mie', 'sereal'] },
  { q: 'Olahan dari nasi', a: ['goreng', 'uduk', 'kuning', 'liwet', 'bakar', 'tumpeng', 'bubur', 'lontong'] },
  { q: 'Rasa makanan', a: ['manis', 'asin', 'asam', 'pahit', 'pedas', 'gurih', 'hambar', 'sepat'] },
  { q: 'Benda yang dingin', a: ['es', 'salju', 'kulkas', 'ac', 'kipas', 'eskrim', 'embun', 'freezer'] },
  { q: 'Benda yang panas', a: ['api', 'matahari', 'kompor', 'setrika', 'lava', 'knalpot', 'lilin', 'air'] },
  { q: 'Sesuatu yang bikin kaget', a: ['petir', 'petasan', 'klakson', 'hantu', 'teriakan', 'balon', 'tikus', 'kecoa'] },
  { q: 'Hal yang dilakukan saat bangun tidur', a: ['mandi', 'sarapan', 'minum', 'doa', 'olahraga', 'ponsel', 'melamun', 'menguap'] },
  { q: 'Kegiatan saat liburan', a: ['jalan', 'tidur', 'berenang', 'piknik', 'mudik', 'main', 'masak', 'nonton'] },
  { q: 'Hal yang ada di pesta ulang tahun', a: ['kue', 'lilin', 'balon', 'kado', 'topi', 'teman', 'lagu', 'permen'] },
  { q: 'Hal yang ada di pernikahan', a: ['pengantin', 'pelaminan', 'makanan', 'tamu', 'cincin', 'penghulu', 'musik', 'bunga'] },
  { q: 'Hal yang ada di bandara', a: ['pesawat', 'koper', 'tiket', 'paspor', 'pilot', 'pramugari', 'bagasi', 'petugas'] },
  { q: 'Hal yang ada di sawah', a: ['padi', 'lumpur', 'petani', 'kerbau', 'belut', 'orangorangan', 'traktor', 'tikus'] },
  { q: 'Hal yang ada di hutan', a: ['pohon', 'monyet', 'ular', 'harimau', 'burung', 'sungai', 'semak', 'jamur'] },
  { q: 'Bencana alam', a: ['gempa', 'banjir', 'tsunami', 'longsor', 'kebakaran', 'kekeringan', 'puting', 'erupsi'] },
  { q: 'Kota besar di Indonesia', a: ['jakarta', 'surabaya', 'bandung', 'medan', 'semarang', 'makassar', 'palembang', 'denpasar'] },
  { q: 'Negara di Asia Tenggara', a: ['indonesia', 'malaysia', 'singapura', 'thailand', 'vietnam', 'filipina', 'brunei', 'myanmar'] },
  { q: 'Planet di tata surya', a: ['merkurius', 'venus', 'bumi', 'mars', 'jupiter', 'saturnus', 'uranus', 'neptunus'] },
  { q: 'Merek motor', a: ['honda', 'yamaha', 'suzuki', 'kawasaki', 'vespa', 'ducati', 'harley', 'tvs'] },
  { q: 'Permainan tradisional', a: ['kelereng', 'layangan', 'congklak', 'petak', 'gobak', 'engklek', 'gasing', 'bekel'] },
  { q: 'Perasaan manusia', a: ['senang', 'sedih', 'marah', 'takut', 'kaget', 'malu', 'cemburu', 'rindu'] },
  { q: 'Benda yang terbuat dari kertas', a: ['buku', 'koran', 'amplop', 'tisu', 'kardus', 'kalender', 'uang', 'majalah'] },
  { q: 'Perhiasan dan aksesori', a: ['cincin', 'kalung', 'gelang', 'anting', 'jam', 'bros', 'mahkota', 'kacamata'] },
  { q: 'Alas kaki', a: ['sandal', 'sepatu', 'boot', 'selop', 'bakiak', 'kaoskaki', 'sneakers', 'wedges'] },
]

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
// Varian ejaan yang tetap dianggap cocok dengan jawaban resmi.
const ALIASES = {
  kura: ['kurakura'],
  shampoo: ['sampo'],
  lumbalumba: ['lumba'],
  ceri: ['cherry'],
  voli: ['volly', 'volley', 'bolavoli'],
  sepakbola: ['bola', 'soccer'],
  badminton: ['bulutangkis'],
  lari: ['jogging'],
  merica: ['lada'],
  cabai: ['cabe'],
  kol: ['kubis'],
  pulpen: ['pen', 'bolpen'],
  rautan: ['serutan', 'peruncing'],
  televisi: ['tv'],
  lebaran: ['idulfitri', 'iedulfitri'],
  iduladha: ['kurban', 'idulkurban'],
  musala: ['mushola', 'mushalla', 'musholla'],
  klenteng: ['kelenteng'],
  vihara: ['wihara'],
  whatsapp: ['wa'],
  instagram: ['ig'],
  youtube: ['yt'],
  facebook: ['fb'],
  telegram: ['tele'],
  matematika: ['mtk', 'math'],
  bahasa: ['bahasaindonesia', 'bindo'],
  pkn: ['ppkn'],
  olahraga: ['penjas', 'pjok'],
  gojek: ['gojeg'],
  sumatera: ['sumatra'],
  papua: ['irian'],
  pel: ['pelan', 'kainpel'],
  pengki: ['serokan'],
  paru: ['paruparu'],
  hati: ['liver'],
  jingga: ['oranye', 'orange'],
  pink: ['merahmuda'],
  tentara: ['tni'],
  kupu: ['kupukupu'],
  kecoa: ['kecoak'],
  onde: ['ondeonde'],
  putu: ['kueputu'],
  dadar: ['dadargulung'],
  lapis: ['kuelapis'],
  mie: ['mi'],
  eskrim: ['icecream'],
  doa: ['berdoa'],
  melamun: ['bengong'],
  ponsel: ['hp', 'handphone'],
  jalan: ['jalanjalan'],
  nonton: ['menonton'],
  orangorangan: ['orangsawah'],
  puting: ['putingbeliung', 'angintopan'],
  erupsi: ['gunungmeletus', 'letusan'],
  singapura: ['singapore'],
  brunei: ['bruneidarussalam'],
  petak: ['petakumpet', 'petakumpat'],
  gobak: ['gobaksodor'],
  layangan: ['layanglayang'],
  congklak: ['dakon'],
  kaoskaki: ['kauskaki'],
  sneakers: ['sneaker'],
  boot: ['boots', 'sepatubot'],
  koran: ['suratkabar'],
  kelereng: ['gundu'],
  charger: ['casan', 'cas'],
  ungu: ['violet'],
}

module.exports = (api) => {
  const games = new Map()
  const hourly = new Map() // kunci pemain -> [waktu hadiah]
  const lastSurvey = new Map() // jid grup -> indeks soal terakhir
  const matches = (word, guess) => norm(word) === guess || (ALIASES[norm(word)] || []).includes(guess)

  function clearGame(jid) {
    const g = games.get(jid)
    if (!g) return null
    clearTimeout(g.timer)
    games.delete(jid)
    if (api.quiz) api.quiz.end(jid, 'family100')
    return g
  }
  function give(key) {
    if (!key) return { note: ' (tanpa hadiah, belum .daftar)' }
    const rec = api.userData[key]
    if (!rec) return { note: ' (tanpa hadiah, belum .daftar)' }
    if (api.judolGet(key)?.sudahmati) return { note: ' (arwah tanpa hadiah)' }
    const now = Date.now()
    const list = (hourly.get(key) || []).filter((t) => now - t < HOUR_MS)
    if (list.length >= REWARD_PER_HOUR) { hourly.set(key, list); return { note: ` (batas hadiah ${REWARD_PER_HOUR}x per jam tercapai, tanpa hadiah)` } }
    list.push(now); hourly.set(key, list)
    const before = rec.wallet
    rec.wallet = Math.min(api.WALLET_MAX, before + REWARD_EACH)
    const r = api.level?.addXp(key, REWARD_XP)
    api.userSave()
    return { wallet: rec.wallet - before, xp: r ? REWARD_XP : 0, levelUp: r?.levelUp || null, rec }
  }
  const say = (jid, text) => {
    const sock = api.getSock()
    if (sock) sock.sendMessage(jid, { text }).catch(() => {})
  }
  function board(g) {
    return g.left.map((w, i) => `${i + 1}. ${w}`).join('\n')
  }

  async function run(c) {
    if (!c.isGroup) return c.reply('❌ *.family100* hanya bisa dimainkan di grup.')
    const sub = c.arg.split(/\s+/)[0].toLowerCase()
    if (sub === 'nyerah' || sub === 'skip') {
      const g = clearGame(c.jid)
      if (!g) return c.reply('ℹ️ Tidak ada family 100 yang sedang berjalan.')
      return c.reply(`🏳️ Sisa jawaban:\n${board(g) || '(semua sudah terjawab)'}\nKetik *.family100* untuk soal baru.`)
    }
    if (games.has(c.jid)) {
      const g = games.get(c.jid)
      const sisa = Math.max(1, Math.ceil((TIME_MS - (Date.now() - g.started)) / 1000))
      return c.reply(`👨‍👩‍👧‍👦 Masih berjalan (${g.left.length} jawaban tersisa, ${sisa} dtk):\n${g.survey.q}`)
    }
    if (api.quiz) {
      const qz = api.quiz.tryStart(c.jid, 'family100')
      if (!qz.ok) return c.reply(`⏳ Grup ini masih bermain *${qz.game}*. Selesaikan dulu.`)
    }
    let idx = Math.floor(Math.random() * SURVEY.length)
    if (SURVEY.length > 1 && idx === lastSurvey.get(c.jid)) idx = (idx + 1 + Math.floor(Math.random() * (SURVEY.length - 1))) % SURVEY.length
    lastSurvey.set(c.jid, idx)
    const survey = SURVEY[idx]
    const g = { survey, left: survey.a.slice(), started: Date.now(), timer: null, jid: c.jid }
    g.timer = setTimeout(() => {
      if (games.get(c.jid) !== g) return
      clearGame(c.jid)
      say(c.jid, `⌛ *WAKTU HABIS*\n${api.THIN}\n${survey.q}\nJawaban yang belum:\n${g.left.join(', ') || '-'}\nKetik *.family100* untuk soal baru.`)
    }, TIME_MS)
    if (g.timer.unref) g.timer.unref()
    games.set(c.jid, g)
    api.log(`👨‍👩‍👧‍👦 family100 dimulai di ${c.jid}: ${survey.q}`)
    return c.reply(`👨‍👩‍👧‍👦 *FAMILY 100*\n${api.THIN}\n${survey.q}\nAda ${survey.a.length} jawaban. Ketik langsung di chat.\n⏱️ ${TIME_MS / 1000} detik. Setiap jawaban benar ${api.rp(REWARD_EACH)} + ${REWARD_XP} XP (maks ${REWARD_PER_HOUR}x/jam).`)
  }

  async function onText(c) {
    if (!c.isGroup) return false
    const g = games.get(c.jid)
    if (!g) return false
    if (c.text.length > 40) return false
    const n = norm(c.text)
    if (!n) return false
    const idx = g.left.findIndex((w) => matches(w, n))
    if (idx < 0) return false
    const word = g.left[idx]
    g.left.splice(idx, 1)
    const done = g.left.length === 0
    if (done) clearGame(c.jid)
    let key = null
    try { key = (await api.playerSelf(c)).key } catch {}
    const rw = give(key)
    const who = c.msg.key.participant || c.msg.key.remoteJid
    let t = `✅ *${word}* (${g.survey.a.length - g.left.length}/${g.survey.a.length})\n@${api.num(who)}`
    if (rw.wallet) t += `\n💰 +${api.rp(rw.wallet)}${rw.xp ? `  ✨ +${rw.xp} XP` : ''}`
    else if (rw.note) t += rw.note
    if (rw.levelUp) t += `\n\n${api.level.levelUpText(rw.rec, rw.levelUp)}`
    if (done) t += '\n\n🏆 Semua jawaban ketemu! Ketik *.family100* untuk soal baru.'
    api.log(`👨‍👩‍👧‍👦 family100 ${c.jid}: ${word}`)
    await c.send({ text: t, mentions: [who] }, { quoted: c.msg })
    return true
  }

  return {
    name: 'family100',
    menuOrder: 43,
    menuGroup: '🧠 Kuis berhadiah (grup)',
    menus: {
      game: `▸ *.family100* — 90 dtk, Rp1.000 + 8 XP per jawaban`,
    },
    cmds: ['.family100'],
    run, onText,
    flush: () => { for (const jid of [...games.keys()]) clearGame(jid) },
    _sim: { norm, SURVEY, games },
  }
}
