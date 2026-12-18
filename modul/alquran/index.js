// modul/alquran/index.js — .alquran: Al-Qur'an Terjemahan Kementerian Agama RI lewat API equran.id.
// Subperintah: .alquran <surah>[:<ayat>[-<ayat>][,<ayat>...]], cari <kata>, tafsir <surah> <ayat>,
// harian, acak, daftar [kata], info <surah>, bantuan.
// Murni: tanpa wallet, tanpa .daftar, tanpa file data, tanpa kunci pengaturan.ini/env baru.
// Sumber: equran.id (daftar surah, detail surah + ayat, tafsir, dan pencarian semantik /api/vector).
// Permintaan diantrekan berjarak + diulang saat 429/5xx; daftar surah, surah, tafsir, dan hasil cari di-cache di memori.
const crypto = require('crypto')
const { fetchAman } = require('../_inti/jaringan')
const { aliasTeks } = require('../_inti/alias')

const API = 'https://equran.id/api/v2'
const VECTOR_API = 'https://equran.id/api/vector'
const SUMBER = 'equran.id'
const TERJEMAHAN = 'Kemenag RI'

// ===== Batas (sengaja tetap di kode: kecil, tidak perlu disetel owner; AGENTS.md §7.1 hanya untuk batas yang bisa disetel) =====
const REQ_TIMEOUT_MS = 15000 // batas satu permintaan (termasuk DoH + cadangan fetch)
const JEDA_API_MS = 350 // jarak minimum antarpermintaan ke equran.id
const COBA_MAKS = 3
const COBA_JEDA_MS = 1500
const DAFTAR_TTL_MS = 24 * 60 * 60 * 1000
const SURAH_TTL_MS = 60 * 60 * 1000
const SURAH_CACHE_MAKS = 30
const TAFSIR_TTL_MS = 60 * 60 * 1000
const TAFSIR_CACHE_MAKS = 5
const CARI_TTL_MS = 10 * 60 * 1000
const CARI_CACHE_MAKS = 20
const CHUNK_MAKS = 3200 // panjang satu pesan WhatsApp (biar nyaman dibaca)
const MAKS_PESAN_SURAH = 5 // batas potongan pesan saat membaca satu surah penuh
const MAKS_PESAN_TAFSIR = 8 // batas potongan pesan untuk tafsir
const MAKS_AYAT_TAFSIR = 5 // batas rentang ayat sekali .alquran tafsir
const CARI_MAKS_HASIL = 8
const CARI_MIN_KARAKTER = 3

// Ayat pilihan untuk .alquran harian (urutan tetap; [surah, ayat]). Semua referensi sudah dicek ada di equran.id.
const AYAT_HARIAN = [
  [1, 1], [2, 152], [2, 153], [2, 155], [2, 186], [2, 255], [2, 286],
  [3, 8], [3, 134], [3, 139], [3, 159], [4, 36], [4, 58], [5, 2],
  [6, 17], [7, 56], [9, 40], [9, 51], [10, 62], [13, 11], [13, 28],
  [14, 7], [16, 18], [17, 23], [17, 80], [18, 10], [20, 114], [21, 83],
  [23, 118], [24, 35], [25, 74], [26, 80], [27, 19], [28, 24], [29, 69],
  [30, 21], [31, 14], [33, 41], [39, 53], [40, 60], [41, 30], [47, 7],
  [49, 13], [50, 16], [51, 56], [55, 13], [57, 4], [58, 11], [59, 18],
  [62, 10], [64, 11], [65, 3], [66, 8], [67, 2], [71, 10], [73, 8],
  [76, 8], [93, 5], [94, 5], [94, 6], [95, 4], [96, 1], [103, 3],
  [112, 1], [113, 1], [114, 1],
]

// Alias tambahan yang lazim dipakai (huruf kecil, tanpa spasi/tanda baca). Nama resmi dari API & nomor 1–114 tetap dicocokkan.
const ALIAS_SURAH_MENTAH = {
  yaasin: 36, yasiin: 36, yasin: 36,
  alikhlas: 112, ikhlas: 112,
  alkahfi: 18, alkahf: 18, kahfi: 18, kahf: 18,
  alwaqiah: 56, waqiah: 56,
  arrahman: 55, rahman: 55,
  almulk: 67, mulk: 67,
  alinsyirah: 94, insyirah: 94, alamnasyrah: 94,
  almasad: 111, masad: 111, allahab: 111, lahab: 111,
  alkautsar: 108, kautsar: 108,
  alashr: 103, ashr: 103, alasr: 103, asr: 103,
  annaba: 78, naba: 78,
  annas: 114, nas: 114, naas: 114,
  annasr: 110, nasr: 110,
  alfalaq: 113, falaq: 113,
  alkafirun: 109, kafirun: 109,
  alfil: 105, fil: 105, fiil: 105,
  quraisy: 106, quraish: 106,
  almaun: 107, maun: 107,
  alhumazah: 104, humazah: 104,
  attakasur: 102, takasur: 102,
  alqariah: 101, qariah: 101,
  aladiyat: 100, adiyat: 100,
  azzalzalah: 99, zalzalah: 99,
  albayyinah: 98, bayyinah: 98,
  alqadr: 97, qadr: 97,
  alalaq: 96, alaq: 96,
  attin: 95, tin: 95,
  adduha: 93, duha: 93,
  allail: 92, lail: 92,
  asysyams: 91, syams: 91,
  albalad: 90, balad: 90,
  alfajr: 89, fajr: 89,
  algasyiyah: 88, gasyiyah: 88,
  alaala: 87, ala: 87, alalaa: 87,
  atthariq: 86, thariq: 86, tariq: 86,
  alburuj: 85, buruj: 85,
  alinsyiqaq: 84, insyiqaq: 84,
  almutaffifin: 83, mutaffifin: 83,
  alinfitar: 82, infitar: 82,
  attakwir: 81, takwir: 81,
  abasa: 80,
  annaziat: 79, naziat: 79,
  almursalat: 77, mursalat: 77,
  alinsan: 76, insan: 76,
  alqiyamah: 75, qiyamah: 75,
  almuddassir: 74, muddassir: 74,
  almuzzammil: 73, muzzammil: 73,
  aljinn: 72, jinn: 72,
  almukminun: 23,
  alhajj: 22,
  alanbiya: 21,
  alisra: 17,
  annahl: 16,
  alhijr: 15,
  arraad: 13, rad: 13,
  attaubah: 9, taubah: 9, attaubat: 9, taubat: 9,
  alanfal: 8, anfal: 8,
  alaraf: 7, araf: 7,
  alanam: 6, anam: 6,
  almaidah: 5, maidah: 5,
  annisa: 4, nisa: 4,
  aliimran: 3, imran: 3, aliimron: 3, imron: 3,
  albaqarah: 2, baqarah: 2, albaqoroh: 2, baqoroh: 2,
  alfatihah: 1, fatihah: 1, alfatiha: 1, fatiha: 1,
}

const PREFIX_SURAH = ['asy', 'ash', 'al', 'an', 'ar', 'as', 'at', 'az', 'ad']

class GalatRamah extends Error {}

const normSurah = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

function bangunAlias(list) {
  const map = new Map()
  for (const [k, v] of Object.entries(ALIAS_SURAH_MENTAH)) map.set(normSurah(k), v)
  for (const s of list) {
    const key = normSurah(s.namaLatin)
    if (!key) continue
    if (!map.has(key)) map.set(key, s.nomor)
    for (const pref of PREFIX_SURAH) {
      if (key.startsWith(pref) && key.length - pref.length >= 3) {
        const alt = key.slice(pref.length)
        if (!map.has(alt)) map.set(alt, s.nomor)
        break
      }
    }
  }
  return map
}

function cariSurah(daftar, raw) {
  const key = normSurah(raw)
  if (!key) return null
  if (/^\d+$/.test(key)) return daftar.byNomor.get(Number(key)) || null
  const id = daftar.alias.get(key)
  if (id) return daftar.byNomor.get(id) || null
  return null
}

// "2", "2:255", "2:1-5", "2:255,257", "Al-Baqarah 255", "Al Baqarah:255", "Yasin" -> { surahRaw, ayatSpec }.
function parseReferensi(arg) {
  const s = String(arg || '').trim().replace(/\s*:\s*/g, ':').replace(/\s*([-–,])\s*/g, '$1').replace(/\s+/g, ' ')
  if (!s) return null
  let m = s.match(/^(.+?):([\d,\-–]+)$/)
  if (m) {
    const surahRaw = m[1].trim()
    if (!surahRaw) return null
    return { surahRaw, ayatSpec: m[2] }
  }
  m = s.match(/^(.+?)\s+([\d,\-–]+)$/)
  if (m) {
    const surahRaw = m[1].trim()
    if (surahRaw) return { surahRaw, ayatSpec: m[2] }
  }
  return { surahRaw: s, ayatSpec: '' }
}

function parseAyatSpec(spec) {
  const s = String(spec || '').trim()
  if (!s) return null
  const daftar = []
  for (const bagian of s.split(',')) {
    const p = bagian.trim()
    const m = p.match(/^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/)
    if (!m) throw new GalatRamah(`Format ayat tidak dikenali: "${p}". Contoh: 255, 255-257, atau 255,257.`)
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    const lo = Math.min(a, b)
    const hi = Math.max(a, b)
    if (lo < 1) throw new GalatRamah('Nomor ayat dimulai dari 1.')
    if (hi - lo > 300) throw new GalatRamah('Rentang ayat terlalu panjang.')
    for (let v = lo; v <= hi; v++) daftar.push(v)
  }
  if (!daftar.length) throw new GalatRamah('Nomor ayat kosong.')
  return [...new Set(daftar)].sort((a, b) => a - b)
}

function formatLabelAyat(daftar) {
  const arr = [...new Set(daftar)].sort((a, b) => a - b)
  const bagian = []
  let i = 0
  while (i < arr.length) {
    let j = i
    while (j + 1 < arr.length && arr[j + 1] === arr[j] + 1) j++
    bagian.push(i === j ? String(arr[i]) : `${arr[i]}-${arr[j]}`)
    i = j + 1
  }
  return bagian.join(',')
}

function dekodeEntitas(s) {
  return String(s)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
}

function bersihTeks(teks) {
  let s = String(teks == null ? '' : teks).replace(/<br\s*\/?>/gi, ' ')
  s = s.replace(/<[^>]*>/g, '')
  s = dekodeEntitas(s)
  return s.replace(/\s+/g, ' ').trim()
}

// Tafsir mempertahankan baris/paragraf supaya tetap enak dibaca.
function bersihTafsir(teks) {
  let s = String(teks == null ? '' : teks).replace(/\r\n?/g, '\n')
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]*>/g, '')
  s = dekodeEntitas(s)
  return s.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

function ringkas(teks, maks = 200) {
  let s = String(teks == null ? '' : teks).replace(/\s+/g, ' ').trim()
  if (s.length <= maks) return s
  return s.slice(0, maks).replace(/\s+\S*$/, '').trim() + '…'
}

function pecahTeks(teks, maks = CHUNK_MAKS) {
  const s = String(teks == null ? '' : teks).trim()
  if (!s) return []
  if (s.length <= maks) return [s]
  const hasil = []
  let sisa = s
  while (sisa.length > maks) {
    let potong = sisa.lastIndexOf('\n\n', maks)
    if (potong < maks * 0.4) potong = sisa.lastIndexOf('\n', maks)
    if (potong < maks * 0.4) potong = sisa.lastIndexOf(' ', maks)
    if (potong < maks * 0.4) potong = maks
    const bagian = sisa.slice(0, potong).trimEnd()
    if (bagian) hasil.push(bagian)
    sisa = sisa.slice(potong).replace(/^\s+/, '')
  }
  if (sisa.trim()) hasil.push(sisa.trimEnd())
  return hasil
}

function potongPesan(judul, baris, footer = '', maks = CHUNK_MAKS) {
  const chunks = []
  let cur = String(judul || '')
  let isi = 0
  for (const b of baris || []) {
    const line = String(b)
    const sambung = `${cur ? '\n' : ''}${line}`
    if (cur && isi > 0 && cur.length + sambung.length > maks) {
      chunks.push(cur)
      cur = line
      isi = 1
    } else {
      cur += sambung
      isi++
    }
  }
  if (footer) {
    if (cur && isi > 0 && cur.length + footer.length + 1 > maks) { chunks.push(cur); cur = footer } else cur += `\n${footer}`
  }
  if (cur) chunks.push(cur)
  return chunks
}

// Susun pesan dari blok (mis. satu blok = satu ayat/tafsir); kembalikan { chunks, terpakai, penuh }.
// Blok yang lebih panjang dari batas (mis. ayat 2:282) dipotong rapi di batas baris/spasi dan dilanjutkan ke pesan berikutnya.
// `cadangan` menyisakan ruang di tiap potongan untuk catatan lanjut/footer; `maksPesan` membatasi jumlah pesan (sisanya ditandai `penuh`).
function susunPesan(judul, blok, footer = '', opsi = {}) {
  const maks = opsi.maks || CHUNK_MAKS
  const cadangan = Math.max(0, Math.min(maks - 300, Number(opsi.cadangan) || 0))
  const batas = Math.max(300, maks - cadangan)
  const maksPesan = opsi.maksPesan || 0
  const chunks = []
  let cur = String(judul || '').trimEnd()
  let adaIsi = false
  let terpakai = 0
  let penuh = false

  const dorong = () => {
    if (cur && cur.trim()) chunks.push(cur)
    cur = ''
    adaIsi = false
  }

  const masukkan = (teks) => {
    let sisa = String(teks || '')
    while (sisa) {
      const pemisah = adaIsi ? '\n\n' : (cur ? '\n' : '')
      const ruang = batas - cur.length - pemisah.length
      if (sisa.length <= ruang) {
        cur += (cur ? pemisah : '') + sisa
        adaIsi = true
        break
      }
      if (ruang >= 250) {
        let potong = sisa.lastIndexOf('\n\n', ruang)
        if (potong < ruang * 0.5) potong = sisa.lastIndexOf('\n', ruang)
        if (potong < ruang * 0.5) potong = sisa.lastIndexOf(' ', ruang)
        if (potong < ruang * 0.5) potong = ruang
        const bagian = sisa.slice(0, potong).trimEnd() || sisa.slice(0, ruang)
        cur += (cur ? pemisah : '') + bagian
        adaIsi = true
        sisa = sisa.slice(potong).replace(/^\s+/, '')
        if (sisa) dorong()
        continue
      }
      dorong()
    }
  }

  for (let i = 0; i < (blok || []).length; i++) {
    const line = String(blok[i] == null ? '' : blok[i]).trim()
    if (!line) continue
    const pemisah = adaIsi ? '\n\n' : (cur ? '\n' : '')
    const muat = cur.length + pemisah.length + line.length <= batas
    if (!muat && maksPesan && chunks.length + 1 >= maksPesan) { penuh = true; break }
    masukkan(line)
    terpakai = i + 1
  }
  const catatan = penuh && opsi.lanjut ? opsi.lanjut(terpakai) : ''
  const ekor = [catatan, footer].filter(Boolean).join('\n')
  if (ekor) {
    if (cur && cur.length + 2 + ekor.length <= maks) cur += `\n\n${ekor}`
    else {
      if (cur && cur.trim()) chunks.push(cur)
      cur = ekor
    }
  }
  if (cur && cur.trim()) chunks.push(cur)
  return { chunks, terpakai, penuh }
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

// Tanggal hari ini menurut WIB (UTC+7, tanpa DST) dalam bentuk YYYY-MM-DD.
const tanggalWib = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)

function formatTanggal(tgl) {
  const [y, m, d] = String(tgl).split('-').map(Number)
  const hari = HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${hari}, ${d} ${BULAN[m - 1]} ${y}`
}

function indeksHarian(tgl) {
  const ms = Date.parse(`${tgl}T00:00:00Z`)
  return ((Math.floor(ms / 86400000) % AYAT_HARIAN.length) + AYAT_HARIAN.length) % AYAT_HARIAN.length
}

const jeda = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

module.exports = (api) => {
  const core = api.core
  const agenApi = `${String(core.BOT_NAME || 'VirgoBot').replace(/[^\x20-\x7E]/g, '').trim() || 'VirgoBot'} (WhatsApp bot)`

  let daftarCache = null // { list, byNomor, alias, exp }
  let daftarJanji = null
  const surahCache = new Map() // nomor -> { surah, exp }
  const surahJanji = new Map()
  const tafsirCache = new Map() // nomor -> { peta, exp }
  const cariCache = new Map() // kunci -> { hasil, exp }
  let antrean = Promise.resolve()
  let terakhirMinta = 0

  // Antre permintaan ke equran.id supaya tidak dikirim bersamaan/terlalu rapat.
  const giliran = (fn) => {
    const kerja = antrean.then(async () => {
      const sisaJeda = JEDA_API_MS - (Date.now() - terakhirMinta)
      if (sisaJeda > 0) await jeda(sisaJeda)
      terakhirMinta = Date.now()
      return fn()
    })
    antrean = kerja.then(() => {}, () => {})
    return kerja
  }

  async function mintaApi(url, opsi = {}) {
    const body = opsi.body == null ? undefined : (typeof opsi.body === 'string' ? opsi.body : JSON.stringify(opsi.body))
    const headers = { Accept: 'application/json', 'User-Agent': agenApi }
    if (body != null) headers['Content-Type'] = 'application/json'
    let galatTerakhir = null
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      try {
        const res = await giliran(() => fetchAman(url, {
          method: opsi.method || 'GET',
          headers,
          ...(body != null ? { body } : {}),
          timeoutMs: REQ_TIMEOUT_MS,
          keepAlive: true,
        }))
        if (!res.ok) {
          const e = new Error(`HTTP ${res.status}`)
          e.status = res.status
          e.retryAfter = Number(res.headers.get('retry-after')) || 0
          throw e
        }
        const teks = await res.text()
        try { return JSON.parse(teks) } catch { const e = new Error('respons sumber bukan JSON'); e.bisaUlang = true; throw e }
      } catch (e) {
        galatTerakhir = e
        const pesan = String((e && e.message) || e)
        const bisaUlang = !!(e && (e.bisaUlang || e.status === 429 || (e.status >= 500 && e.status < 600) || /melewati batas waktu|koneksi macet|ECONN|ETIMEDOUT|ECONNRESET|EPIPE|socket|aborted|gagal terhubung|bukan JSON/i.test(pesan)))
        if (coba < COBA_MAKS && bisaUlang) {
          const tunggu = e.retryAfter ? Math.min(e.retryAfter * 1000, 5000) : COBA_JEDA_MS * coba
          await jeda(tunggu)
          continue
        }
        throw e
      }
    }
    throw galatTerakhir || new Error('permintaan gagal')
  }

  async function ambilDaftar() {
    if (daftarCache && daftarCache.exp > Date.now()) return daftarCache
    if (daftarJanji) return daftarJanji
    daftarJanji = (async () => {
      const j = await mintaApi(`${API}/surat`)
      const data = j && j.data
      if (!Array.isArray(data) || !data.length) throw new Error('daftar surah kosong dari sumber')
      const list = data
        .filter((s) => s && Number(s.nomor) >= 1 && s.namaLatin)
        .map((s) => ({
          nomor: Number(s.nomor),
          nama: String(s.nama || ''),
          namaLatin: String(s.namaLatin),
          jumlahAyat: Math.max(1, Number(s.jumlahAyat) || 1),
          tempatTurun: String(s.tempatTurun || ''),
          arti: String(s.arti || ''),
          deskripsi: bersihTeks(s.deskripsi || ''),
        }))
        .sort((a, b) => a.nomor - b.nomor)
      if (!list.length) throw new Error('daftar surah tidak sah dari sumber')
      const byNomor = new Map(list.map((s) => [s.nomor, s]))
      const alias = bangunAlias(list)
      daftarCache = { list, byNomor, alias, exp: Date.now() + DAFTAR_TTL_MS }
      return daftarCache
    })()
    try { return await daftarJanji } finally { daftarJanji = null }
  }

  async function ambilSurah(nomor) {
    const key = Number(nomor)
    const ada = surahCache.get(key)
    if (ada && ada.exp > Date.now()) return ada.surah
    if (ada) surahCache.delete(key)
    if (surahJanji.has(key)) return surahJanji.get(key)
    const janji = (async () => {
      const j = await mintaApi(`${API}/surat/${key}`)
      const d = j && j.data
      if (!d || !Array.isArray(d.ayat) || !d.ayat.length) throw new GalatRamah('Surah tidak ditemukan di sumber Al-Qur\'an.')
      const ayat = d.ayat
        .filter((v) => v && Number(v.nomorAyat) >= 1)
        .map((v) => ({
          nomorAyat: Number(v.nomorAyat),
          teksArab: String(v.teksArab || '').trim(),
          teksLatin: String(v.teksLatin || '').trim(),
          teksIndonesia: String(v.teksIndonesia || '').trim(),
        }))
        .sort((a, b) => a.nomorAyat - b.nomorAyat)
      if (!ayat.length) throw new GalatRamah('Surah tidak ditemukan di sumber Al-Qur\'an.')
      const surah = {
        nomor: Number(d.nomor) || key,
        nama: String(d.nama || ''),
        namaLatin: String(d.namaLatin || `Surah ${key}`),
        jumlahAyat: Math.max(ayat.length, Number(d.jumlahAyat) || 0),
        tempatTurun: String(d.tempatTurun || ''),
        arti: String(d.arti || ''),
        deskripsi: bersihTeks(d.deskripsi || ''),
        ayat,
      }
      surahCache.set(key, { surah, exp: Date.now() + SURAH_TTL_MS })
      while (surahCache.size > SURAH_CACHE_MAKS) {
        const pertama = surahCache.keys().next().value
        if (pertama === undefined) break
        surahCache.delete(pertama)
      }
      return surah
    })()
    surahJanji.set(key, janji)
    try { return await janji } finally { surahJanji.delete(key) }
  }

  async function ambilTafsir(nomor) {
    const key = Number(nomor)
    const ada = tafsirCache.get(key)
    if (ada && ada.exp > Date.now()) return ada.peta
    if (ada) tafsirCache.delete(key)
    const j = await mintaApi(`${API}/tafsir/${key}`)
    const d = j && j.data
    if (!d || !Array.isArray(d.tafsir) || !d.tafsir.length) throw new GalatRamah('Tafsir surah tidak ditemukan di sumber Al-Qur\'an.')
    const peta = new Map()
    for (const x of d.tafsir) {
      const no = Number(x && x.ayat)
      if (!Number.isFinite(no)) continue
      peta.set(no, bersihTafsir(x.teks))
    }
    if (!peta.size) throw new GalatRamah('Tafsir surah tidak ditemukan di sumber Al-Qur\'an.')
    tafsirCache.set(key, { peta, exp: Date.now() + TAFSIR_TTL_MS })
    while (tafsirCache.size > TAFSIR_CACHE_MAKS) {
      const pertama = tafsirCache.keys().next().value
      if (pertama === undefined) break
      tafsirCache.delete(pertama)
    }
    return peta
  }

  async function cariVektor(q) {
    const kunci = q.toLowerCase()
    const ada = cariCache.get(kunci)
    if (ada && ada.exp > Date.now()) return ada.hasil
    if (ada) cariCache.delete(kunci)
    const j = await mintaApi(VECTOR_API, {
      method: 'POST',
      body: { cari: q, batas: CARI_MAKS_HASIL, tipe: ['ayat'], skorMin: 0.2 },
    })
    if (!j || !Array.isArray(j.hasil)) throw new Error('respons pencarian tidak sah dari sumber')
    const hasil = j.hasil
      .filter((r) => r && r.tipe === 'ayat' && r.data && Number(r.data.id_surat) >= 1 && Number(r.data.nomor_ayat) >= 1)
      .map((r) => ({
        surah: Number(r.data.id_surat),
        ayat: Number(r.data.nomor_ayat),
        nama: String(r.data.nama_surat || `Surah ${r.data.id_surat}`),
        teks: String(r.data.terjemahan_id || ''),
        arab: String(r.data.teks_arab || ''),
        latin: String(r.data.teks_latin || ''),
      }))
    cariCache.set(kunci, { hasil, exp: Date.now() + CARI_TTL_MS })
    while (cariCache.size > CARI_CACHE_MAKS) {
      const pertama = cariCache.keys().next().value
      if (pertama === undefined) break
      cariCache.delete(pertama)
    }
    return hasil
  }

  function formatAyat(v) {
    const arab = String(v.teksArab || '').trim()
    const latin = String(v.teksLatin || '').trim()
    const indo = String(v.teksIndonesia || '').trim()
    return [`*${v.nomorAyat}.* ${arab}`, latin ? `_${latin}_` : '', indo].filter(Boolean).join('\n')
  }

  async function kirimChunks(c, chunks) {
    for (let i = 0; i < chunks.length; i++) {
      if (i === 0) await c.reply(chunks[i])
      else await c.send({ text: chunks[i] })
    }
  }

  async function kirimTeks(c, judul, baris, footer = '') {
    return kirimChunks(c, potongPesan(judul, baris, footer))
  }

  async function kirimBlok(c, judul, blok, footer = '', opsi = {}) {
    const res = susunPesan(judul, blok, footer, opsi)
    await kirimChunks(c, res.chunks)
    return res
  }

  function teksBantuan() {
    const alias = aliasTeks('.alquran', { tebal: true, pemisah: ' / ' })
    return `📖 *AL-QUR'AN — ${TERJEMAHAN}*
${core.THIN}
Sumber: ${SUMBER}

▸ *.alquran <surah>* — baca surah, mis. *.alquran 1* / *.alquran Yasin*
▸ *.alquran <surah>:<ayat>* — ayat, rentang, atau daftar, mis. *.alquran 2:255* / *.alquran 2:1-5*
▸ *.alquran <surah> <ayat>* — variasi, mis. *.alquran 2 255*
▸ *.alquran cari <kata>* — cari ayat, mis. *.alquran cari sabar*
▸ *.alquran tafsir <surah> <ayat>* — tafsir, mis. *.alquran tafsir 2 255*
▸ *.alquran harian* — ayat harian (berganti tiap hari, WIB)
▸ *.alquran acak* — satu ayat acak
▸ *.alquran daftar [kata]* — daftar 114 surah (bisa disaring nama/arti)
▸ *.alquran info <surah>* — info surah
▸ *.alquran bantuan* — bantuan ini

Nama surah bisa disingkat (Yasin, Al-Ikhlas, Al-Kahfi) atau nomor 1–114.
Contoh: *.alquran 2:255* = Al-Baqarah ayat 255.${alias ? `\nAlias: ${alias}` : ''}`
  }

  async function daftarSurah(c, filter) {
    const daftar = await ambilDaftar()
    const f = String(filter || '').trim()
    const kunci = normSurah(f)
    let list = daftar.list
    if (f) {
      const nomor = /^\d+$/.test(kunci) ? Number(kunci) : 0
      list = nomor
        ? daftar.list.filter((s) => s.nomor === nomor)
        : daftar.list.filter((s) => normSurah(s.namaLatin).includes(kunci) || normSurah(s.arti).includes(kunci) || normSurah(s.tempatTurun).includes(kunci))
      if (!list.length) throw new GalatRamah(`Tidak ada surah yang cocok dengan "${f}".`)
    }
    const baris = list.map((s) => `${s.nomor}. ${s.namaLatin} — ${s.jumlahAyat} ayat · ${s.tempatTurun} · ${s.arti}`)
    if (f) return kirimTeks(c, `📚 *SURAH: "${f}"* (${list.length} hasil)\n${core.THIN}`, baris)
    return kirimTeks(c, `📚 *DAFTAR SURAH AL-QUR'AN* (${list.length} surah)\n${core.THIN}`, baris, 'Baca: *.alquran <nomor|nama> [ayat]* · angka = nomor surah')
  }

  async function infoSurah(c, raw) {
    const ref = parseReferensi(raw)
    if (!ref || !ref.surahRaw) throw new GalatRamah('Tulis nama atau nomor surah, mis. *.alquran info 2*.')
    const daftar = await ambilDaftar()
    const surah = cariSurah(daftar, ref.surahRaw)
    if (!surah) {
      if (/^\d+$/.test(normSurah(ref.surahRaw))) throw new GalatRamah('Nomor surah harus 1–114.')
      throw new GalatRamah(`Surah "${ref.surahRaw}" tidak dikenali. Ketik *.alquran daftar* untuk melihat daftar surah.`)
    }
    const judul = `📖 *${surah.namaLatin} (${surah.nomor})* — ${surah.arti}\n${core.THIN}\n${surah.tempatTurun} · ${surah.jumlahAyat} ayat`
    const blok = surah.deskripsi ? pecahTeks(surah.deskripsi, CHUNK_MAKS - 300) : ['Belum ada deskripsi untuk surah ini.']
    return kirimBlok(c, judul, blok, `Baca: *.alquran ${surah.nomor}* atau *.alquran ${surah.nomor}:1*\n— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}`)
  }

  async function bacaSurah(c, ref) {
    const daftar = await ambilDaftar()
    const surah = cariSurah(daftar, ref.surahRaw)
    if (!surah) {
      if (/^\d+$/.test(normSurah(ref.surahRaw))) throw new GalatRamah('Nomor surah harus 1–114.')
      throw new GalatRamah(`Surah "${ref.surahRaw}" tidak dikenali. Ketik *.alquran daftar* untuk melihat daftar surah.`)
    }
    const minta = parseAyatSpec(ref.ayatSpec)
    if (!minta) {
      const detail = await ambilSurah(surah.nomor)
      const judul = `📖 *${detail.namaLatin} (${detail.nomor})* — ${detail.arti}\n${detail.tempatTurun} · ${detail.jumlahAyat} ayat\n${core.THIN}`
      const blok = detail.ayat.map(formatAyat)
      const res = await kirimBlok(c, judul, blok, `— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}`, {
        maksPesan: MAKS_PESAN_SURAH,
        lanjut: (terpakai) => {
          const sampai = detail.ayat[Math.min(terpakai, detail.ayat.length) - 1]
          const nomorSampai = sampai ? sampai.nomorAyat : 0
          const sisa = detail.jumlahAyat > nomorSampai
          return sisa
            ? `Menampilkan ayat 1–${nomorSampai} dari ${detail.jumlahAyat}. Lanjut: *.alquran ${detail.nomor} ${nomorSampai + 1}-${detail.jumlahAyat}*`
            : ''
        },
      })
      return res
    }
    const maksAyat = Math.max(...minta)
    if (maksAyat > surah.jumlahAyat) {
      throw new GalatRamah(`Surah ${surah.namaLatin} punya ${surah.jumlahAyat} ayat (1–${surah.jumlahAyat}).`)
    }
    const detail = await ambilSurah(surah.nomor)
    const peta = new Map(detail.ayat.map((v) => [v.nomorAyat, v]))
    for (const v of minta) {
      if (!peta.has(v)) throw new GalatRamah(`Ayat ${surah.namaLatin} ${v} tidak ada (surah ini punya ${detail.ayat.length} ayat).`)
    }
    const label = formatLabelAyat(minta)
    const judul = `📖 *${detail.namaLatin} (${detail.nomor}): ${label}*\n${detail.tempatTurun} · ${detail.arti}\n${core.THIN}`
    const blok = minta.map((v) => formatAyat(peta.get(v)))
    return kirimBlok(c, judul, blok, `— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}`)
  }

  async function bacaReferensi(c, raw) {
    const ref = parseReferensi(raw)
    if (!ref || !ref.surahRaw) throw new GalatRamah('Format tidak dikenali. Ketik *.alquran bantuan*.')
    return bacaSurah(c, ref)
  }

  async function tafsirAyat(c, raw) {
    const ref = parseReferensi(raw)
    if (!ref || !ref.surahRaw) throw new GalatRamah('Tulis surah dan ayatnya, mis. *.alquran tafsir 2 255*.')
    if (!ref.ayatSpec) throw new GalatRamah('Sebutkan ayatnya: *.alquran tafsir 2 255* atau rentang *.alquran tafsir 2 255-256*.')
    const daftar = await ambilDaftar()
    const surah = cariSurah(daftar, ref.surahRaw)
    if (!surah) {
      if (/^\d+$/.test(normSurah(ref.surahRaw))) throw new GalatRamah('Nomor surah harus 1–114.')
      throw new GalatRamah(`Surah "${ref.surahRaw}" tidak dikenali. Ketik *.alquran daftar* untuk melihat daftar surah.`)
    }
    const minta = parseAyatSpec(ref.ayatSpec)
    if (!minta || !minta.length) throw new GalatRamah('Nomor ayat kosong.')
    if (minta.length > MAKS_AYAT_TAFSIR) throw new GalatRamah(`Maksimal ${MAKS_AYAT_TAFSIR} ayat sekali untuk tafsir.`)
    const maksAyat = Math.max(...minta)
    if (maksAyat > surah.jumlahAyat) {
      throw new GalatRamah(`Surah ${surah.namaLatin} punya ${surah.jumlahAyat} ayat (1–${surah.jumlahAyat}).`)
    }
    const peta = await ambilTafsir(surah.nomor)
    for (const v of minta) {
      if (!peta.has(v)) throw new GalatRamah(`Tafsir ayat ${surah.namaLatin} ${v} tidak tersedia di sumber Al-Qur'an.`)
    }
    const label = formatLabelAyat(minta)
    const judul = `📖 *TAFSIR ${surah.namaLatin} (${surah.nomor}): ${label}*\n${core.THIN}`
    const blok = []
    for (const v of minta) {
      const isi = pecahTeks(peta.get(v), CHUNK_MAKS - 400)
      const kepala = minta.length > 1 ? `*${surah.namaLatin} ${surah.nomor}:${v}*\n` : ''
      if (!isi.length) {
        blok.push(`${kepala}Tafsir tidak tersedia.`)
        continue
      }
      blok.push(`${kepala}${isi[0]}`)
      for (let i = 1; i < isi.length; i++) blok.push(isi[i])
    }
    return kirimBlok(c, judul, blok, `— Tafsir ${TERJEMAHAN} · ${SUMBER}`, {
      maksPesan: MAKS_PESAN_TAFSIR,
      lanjut: () => 'Tafsir terlalu panjang sehingga dipotong. Persempit ayat/rentang untuk membaca sisanya.',
    })
  }

  async function cariAyat(c, query) {
    const q = String(query || '').replace(/\s+/g, ' ').trim()
    if (!q) throw new GalatRamah('Tulis kata yang dicari, mis. *.alquran cari sabar*.')
    if (q.length < CARI_MIN_KARAKTER) throw new GalatRamah(`Kata kunci minimal ${CARI_MIN_KARAKTER} huruf.`)
    const hasil = await cariVektor(q)
    if (!hasil.length) return c.reply(`🔍 Tidak ada ayat yang cocok dengan *"${q}"* di Al-Qur'an. Coba kata lain.`)
    const baris = hasil.slice(0, CARI_MAKS_HASIL).map((r) => `📖 *${r.nama} (${r.surah}): ${r.ayat}* — ${ringkas(r.teks, 200)}`)
    const judul = `🔍 *CARI AL-QUR'AN: "${q}"*\n${core.THIN}\nMenampilkan ${baris.length} ayat paling relevan:`
    return kirimTeks(c, judul, baris, `— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}\nBaca lengkap: *.alquran ${hasil[0].surah}:${hasil[0].ayat}*`)
  }

  async function ayatHarian(c) {
    const tgl = tanggalWib()
    const [nomor, nomorAyat] = AYAT_HARIAN[indeksHarian(tgl)]
    const surah = await ambilSurah(nomor)
    const v = surah.ayat.find((x) => x.nomorAyat === nomorAyat)
    if (!v) throw new Error('ayat untuk ayat harian tidak ditemukan')
    const judul = `📅 *AYAT HARIAN* — ${formatTanggal(tgl)}\n${core.THIN}\n📖 *${surah.namaLatin} (${surah.nomor}): ${v.nomorAyat}* — ${surah.arti}`
    return kirimBlok(c, judul, [formatAyat(v)], `— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}`)
  }

  async function ayatAcak(c) {
    const daftar = await ambilDaftar()
    const total = daftar.list.reduce((n, s) => n + s.jumlahAyat, 0)
    if (!total) throw new Error('daftar surah kosong')
    let r = crypto.randomInt(total)
    let pilih = daftar.list[0]
    let nomorAyat = 1
    for (const s of daftar.list) {
      if (r < s.jumlahAyat) { pilih = s; nomorAyat = r + 1; break }
      r -= s.jumlahAyat
    }
    const surah = await ambilSurah(pilih.nomor)
    const v = surah.ayat.find((x) => x.nomorAyat === nomorAyat) || surah.ayat[crypto.randomInt(surah.ayat.length)]
    const judul = `🎲 *AYAT ACAK*\n${core.THIN}\n📖 *${surah.namaLatin} (${surah.nomor}): ${v.nomorAyat}* — ${surah.arti}`
    return kirimBlok(c, judul, [formatAyat(v)], `— Al-Qur'an ${TERJEMAHAN} · ${SUMBER}`)
  }

  async function proses(c) {
    const raw = String(c.arg || '').trim()
    if (!raw) return c.reply(teksBantuan())
    const spasi = raw.search(/\s/)
    const sub = (spasi === -1 ? raw : raw.slice(0, spasi)).toLowerCase()
    const sisa = spasi === -1 ? '' : raw.slice(spasi + 1).trim()
    if (['bantuan', 'help', '?', 'cara', 'panduan'].includes(sub)) return c.reply(teksBantuan())
    if (['cari', 'search'].includes(sub)) return cariAyat(c, sisa)
    if (['tafsir', 'tafsirnya'].includes(sub)) return tafsirAyat(c, sisa)
    if (['acak', 'random'].includes(sub)) return ayatAcak(c)
    if (['harian', 'hariini', 'ayat-harian'].includes(sub)) return ayatHarian(c)
    if (['daftar', 'list', 'surah'].includes(sub)) return daftarSurah(c, sisa)
    if (['info', 'tentang'].includes(sub)) return infoSurah(c, sisa)
    return bacaReferensi(c, raw)
  }

  async function run(c) {
    try { return await proses(c) }
    catch (e) {
      if (e instanceof GalatRamah) return c.reply(`❌ ${e.message}`)
      const detail = String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 200)
      core.log(`❌ .alquran gagal: ${detail}`)
      if (e && e.status === 429) return c.reply('⏳ Sumber Al-Qur\'an sedang sibuk (terlalu banyak permintaan). Coba lagi beberapa detik lagi.')
      return c.reply('❌ Gagal mengambil data Al-Qur\'an. Coba lagi sebentar lagi.')
    }
  }

  return {
    name: 'alquran',
    menuOrder: 21,
    menus: {
      lainnya: `▸ *.alquran <surah>[:<ayat>]* (alias ${aliasTeks('.alquran', { tebal: true, pemisah: ' / ' })}) — Al-Qur'an Terjemahan Kemenag: baca surah/ayat, tafsir, cari, acak, ayat harian, daftar surah`,
    },
    direct: true,
    cmds: ['.alquran'],
    run,
    _sim: { normSurah, bangunAlias, cariSurah, parseReferensi, parseAyatSpec, formatLabelAyat, bersihTeks, bersihTafsir, pecahTeks, ringkas, potongPesan, susunPesan, tanggalWib, formatTanggal, indeksHarian, AYAT_HARIAN, ALIAS_SURAH_MENTAH },
  }
}
