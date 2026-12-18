// modul/alkitab/index.js — .alkitab: Alkitab Terjemahan Baru (TB) lewat API bolls.life.
// Subperintah: .alkitab <kitab> <pasal>[:<ayat>[-<ayat>][,<ayat>...]], cari <kata>, acak, harian, daftar [kata], bantuan.
// Murni: tanpa wallet, tanpa .daftar, tanpa file data, tanpa kunci pengaturan.ini/env baru.
// Permintaan ke bolls.life diantrekan berjarak (JEDA_API_MS) + diulang saat 429/5xx; daftar kitab & pasal di-cache di memori.
const crypto = require('crypto')
const { fetchAman } = require('../_inti/jaringan')
const { aliasTeks } = require('../_inti/alias')

const API = 'https://bolls.life'
const TERJEMAHAN = 'TB'
const NAMA_TERJEMAHAN = 'Terjemahan Baru'

// ===== Batas (sengaja tetap di kode: kecil, tidak perlu disetel owner; AGENTS.md §7.1 hanya untuk batas yang bisa disetel) =====
const REQ_TIMEOUT_MS = 12000 // batas satu permintaan (termasuk DoH + cadangan fetch)
const JEDA_API_MS = 500 // jarak minimum antarpermintaan ke bolls.life (bolls.life membalas 429 bila terlalu rapat)
const COBA_MAKS = 3
const COBA_JEDA_MS = 1500
const BUKU_TTL_MS = 24 * 60 * 60 * 1000
const PASAL_TTL_MS = 60 * 60 * 1000
const PASAL_CACHE_MAKS = 80
const CHUNK_MAKS = 3200 // panjang satu pesan WhatsApp (biar nyaman dibaca)
const CARI_MAKS_HASIL = 8
const CARI_MIN_KARAKTER = 3 // bolls.life menolak (400) kata kunci < 3 huruf

// Ayat pilihan untuk .alkitab harian (urutan tetap; [bookid, pasal, ayat]). Semua referensi sudah dicek ada di TB.
const AYAT_HARIAN = [
  [1, 1, 1], [43, 3, 16], [19, 23, 1], [45, 8, 28], [50, 4, 13],
  [23, 41, 10], [24, 29, 11], [20, 3, 5], [40, 11, 28], [23, 40, 31],
  [6, 1, 9], [45, 3, 23], [46, 13, 4], [19, 46, 2], [40, 6, 33],
  [62, 4, 8], [19, 119, 105], [55, 1, 7], [49, 2, 8], [48, 5, 22],
  [58, 11, 1], [59, 1, 5], [60, 5, 7], [66, 21, 4], [19, 27, 1],
  [45, 12, 2], [52, 5, 16], [51, 3, 23], [40, 28, 19], [42, 1, 37],
  [25, 3, 22], [5, 31, 6], [33, 6, 8], [36, 3, 17], [35, 3, 17],
  [47, 5, 17], [43, 8, 32], [43, 14, 6], [50, 4, 6], [62, 4, 19],
  [41, 11, 24], [40, 5, 16],
]

// Singkatan kitab bahasa Indonesia -> bookid (bolls.life). Nama lengkap & nomor 1-66 dicocokkan langsung.
const ALIAS_MENTAH = {
  kej: 1, kel: 2, im: 3, bil: 4, ul: 5, yos: 6, hak: 7, rut: 8,
  '1sam': 9, '2sam': 10, '1raj': 11, '2raj': 12, '1taw': 13, '2taw': 14,
  ezr: 15, neh: 16, est: 17, ayb: 18, mzm: 19, mas: 19, maz: 19,
  ams: 20, pkh: 21, kid: 22, yes: 23, yer: 24, rat: 25, yeh: 26, dan: 27,
  hos: 28, yoel: 29, am: 30, ob: 31, yun: 32, mik: 33, mi: 33, nah: 34,
  hab: 35, zef: 36, hag: 37, zak: 38, mal: 39,
  mat: 40, mrk: 41, mark: 41, luk: 42, yoh: 43, kis: 44, kisah: 44, rom: 45,
  '1kor': 46, '2kor': 47, gal: 48, ef: 49, flp: 50, fil: 50, kol: 51,
  '1tes': 52, '2tes': 53, '1tim': 54, '2tim': 55, tit: 56, flm: 57,
  ibr: 58, yak: 59, '1ptr': 60, '1pet': 60, '2ptr': 61, '2pet': 61,
  '1yoh': 62, '2yoh': 63, '3yoh': 64, yud: 65, why: 66, wah: 66,
}

class GalatRamah extends Error {}

const normKitab = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

const ALIAS_KITAB = new Map(Object.entries(ALIAS_MENTAH).map(([k, v]) => [normKitab(k), v]))

// "Yohanes 3", "Yohanes 3:16", "Yohanes 3:16-18,20", "1 Korintus 13 4" -> { bookRaw, pasal, ayatSpec }.
// Tanpa angka pasal -> { bookRaw, pasal: null, ayatSpec: '' } (info kitab).
function parseReferensi(arg) {
  const s = String(arg || '').trim().replace(/\s+/g, ' ')
  if (!s) return null
  const tok = s.split(' ')
  const akhir = tok[tok.length - 1]
  const m = akhir.match(/^(\d{1,3})(?::([\d,\-–]+))?$/)
  if (!m) return { bookRaw: s, pasal: null, ayatSpec: '' }
  let pasal = Number(m[1])
  const ayatSpec = m[2] || ''
  // Bentuk "kitab pasal ayat": dua angka terpisah di belakang (mis. "Yohanes 3 16").
  if (!ayatSpec && tok.length >= 3 && /^\d{1,3}$/.test(tok[tok.length - 2])) {
    const bookRaw = tok.slice(0, -2).join(' ')
    if (bookRaw) return { bookRaw, pasal: Number(tok[tok.length - 2]), ayatSpec: String(pasal) }
  }
  const bookRaw = tok.slice(0, -1).join(' ')
  if (!bookRaw) return null
  return { bookRaw, pasal, ayatSpec }
}

function parseAyatSpec(spec) {
  const s = String(spec || '').trim()
  if (!s) return null
  const daftar = []
  for (const bagian of s.split(',')) {
    const p = bagian.trim()
    const m = p.match(/^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/)
    if (!m) throw new GalatRamah(`Format ayat tidak dikenali: "${p}". Contoh: 16, 16-18, atau 16,18.`)
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    const lo = Math.min(a, b)
    const hi = Math.max(a, b)
    if (lo < 1) throw new GalatRamah('Nomor ayat dimulai dari 1.')
    if (hi - lo > 176) throw new GalatRamah('Rentang ayat terlalu panjang.')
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

// Buang tag HTML (hasil /find memuat <mark>kata</mark> -> *kata* bila tebalkan=true).
function bersihTeks(teks, tebalkan = false) {
  let s = String(teks == null ? '' : teks)
  if (tebalkan) {
    s = s.replace(/<mark>/gi, '*').replace(/<\/mark>/gi, '*')
    const bintang = (s.match(/\*/g) || []).length
    if (bintang % 2) s = s.replace(/\*/g, '')
  }
  s = s.replace(/<[^>]*>/g, '')
  s = dekodeEntitas(s)
  return s.replace(/\s+/g, ' ').trim()
}

function ringkas(teks, maks = 200) {
  let s = bersihTeks(teks, true)
  if (s.length <= maks) return s
  s = s.slice(0, maks).replace(/\s+\S*$/, '').trim() + '…'
  const bintang = (s.match(/\*/g) || []).length
  if (bintang % 2) s = s.replace(/\*/g, '')
  return s
}

function bungkusBaris(items, maks = 64) {
  const baris = []
  let cur = ''
  for (const item of items) {
    const calon = cur ? `${cur} · ${item}` : item
    if (cur && calon.length > maks) { baris.push(cur); cur = item } else cur = calon
  }
  if (cur) baris.push(cur)
  return baris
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

function cariKitab(cache, raw) {
  const key = normKitab(raw)
  if (!key) return null
  if (/^\d+$/.test(key)) return cache.byId.get(Number(key)) || null
  const id = ALIAS_KITAB.get(key)
  if (id) return cache.byId.get(id) || null
  return cache.list.find((b) => normKitab(b.name) === key) || null
}

const jeda = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

module.exports = (api) => {
  const core = api.core
  const agenApi = `${String(core.BOT_NAME || 'VirgoBot').replace(/[^\x20-\x7E]/g, '').trim() || 'VirgoBot'} (WhatsApp bot)`

  let bukuCache = null // { list, byId, exp }
  let bukuJanji = null
  const pasalCache = new Map() // 'bookid:pasal' -> { ayat, exp }
  let antrean = Promise.resolve()
  let terakhirMinta = 0

  // Antre permintaan ke bolls.life supaya tidak dikirim bersamaan/terlalu rapat.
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

  async function mintaApi(url) {
    let galatTerakhir = null
    for (let coba = 1; coba <= COBA_MAKS; coba++) {
      try {
        const res = await giliran(() => fetchAman(url, {
          headers: { Accept: 'application/json', 'User-Agent': agenApi },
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

  async function ambilBuku() {
    if (bukuCache && bukuCache.exp > Date.now()) return bukuCache
    if (bukuJanji) return bukuJanji
    bukuJanji = (async () => {
      const j = await mintaApi(`${API}/get-books/${TERJEMAHAN}/`)
      if (!Array.isArray(j) || !j.length) throw new Error('daftar kitab kosong dari sumber')
      const list = j
        .filter((b) => b && Number(b.bookid) >= 1 && b.name)
        .map((b) => ({ id: Number(b.bookid), name: String(b.name), chapters: Math.max(1, Number(b.chapters) || 1) }))
        .sort((a, b) => a.id - b.id)
      if (!list.length) throw new Error('daftar kitab tidak sah dari sumber')
      const byId = new Map(list.map((b) => [b.id, b]))
      bukuCache = { list, byId, exp: Date.now() + BUKU_TTL_MS }
      return bukuCache
    })()
    try { return await bukuJanji } finally { bukuJanji = null }
  }

  async function ambilPasal(bookId, pasal) {
    const key = `${bookId}:${pasal}`
    const ada = pasalCache.get(key)
    if (ada && ada.exp > Date.now()) return ada.ayat
    if (ada) pasalCache.delete(key)
    const j = await mintaApi(`${API}/get-text/${TERJEMAHAN}/${bookId}/${pasal}/`)
    if (!Array.isArray(j) || !j.length) throw new GalatRamah('Pasal tidak ditemukan di sumber Alkitab.')
    const ayat = j
      .filter((v) => v && v.verse != null && typeof v.text === 'string')
      .map((v) => ({ verse: Number(v.verse), text: bersihTeks(v.text) }))
      .filter((v) => Number.isFinite(v.verse))
      .sort((a, b) => a.verse - b.verse)
    if (!ayat.length) throw new GalatRamah('Pasal tidak ditemukan di sumber Alkitab.')
    pasalCache.set(key, { ayat, exp: Date.now() + PASAL_TTL_MS })
    while (pasalCache.size > PASAL_CACHE_MAKS) {
      const pertama = pasalCache.keys().next().value
      if (pertama === undefined) break
      pasalCache.delete(pertama)
    }
    return ayat
  }

  async function ambilAyatTunggal(bookId, pasal, ayat) {
    const j = await mintaApi(`${API}/get-verse/${TERJEMAHAN}/${bookId}/${pasal}/${ayat}/`)
    const v = Array.isArray(j) ? j[0] : j
    if (!v || typeof v.text !== 'string') throw new Error('ayat kosong dari sumber')
    return bersihTeks(v.text)
  }

  async function kirimTeks(c, judul, baris, footer = '') {
    const chunks = potongPesan(judul, baris, footer)
    for (let i = 0; i < chunks.length; i++) {
      if (i === 0) await c.reply(chunks[i])
      else await c.send({ text: chunks[i] })
    }
  }

  function teksBantuan() {
    const alias = aliasTeks('.alkitab', { tebal: true, pemisah: ' / ' })
    return `📖 *ALKITAB — ${NAMA_TERJEMAHAN} (${TERJEMAHAN})*
${core.THIN}
Sumber: bolls.life

▸ *.alkitab <kitab> <pasal>* — baca satu pasal, mis. *.alkitab Yohanes 3*
▸ *.alkitab <kitab> <pasal>:<ayat>* — ayat atau rentang, mis. *.alkitab Yohanes 3:16* / *.alkitab Mazmur 23:1-6*
▸ *.alkitab <kitab> <pasal>:<ayat1>,<ayat2>* — beberapa ayat, mis. *.alkitab Roma 8:28,31*
▸ *.alkitab <kitab>* — info kitab (jumlah pasal)
▸ *.alkitab cari <kata>* — cari ayat (min. 3 huruf), mis. *.alkitab cari kasih*
▸ *.alkitab harian* — ayat harian (berganti tiap hari, WIB)
▸ *.alkitab acak* — satu ayat acak
▸ *.alkitab daftar [kata]* — daftar 66 kitab (bisa disaring nama)
▸ *.alkitab bantuan* — bantuan ini

Bisa pakai singkatan (Yoh, Mzm, 1Kor, Why) atau nomor kitab 1–66.
Contoh: *.alkitab 43 3:16* = Yohanes 3:16.${alias ? `\nAlias: ${alias}` : ''}`
  }

  async function daftarKitab(c, filter) {
    const cache = await ambilBuku()
    const f = normKitab(filter)
    const list = f ? cache.list.filter((b) => normKitab(b.name).includes(f)) : cache.list
    if (!list.length) throw new GalatRamah(`Tidak ada kitab yang cocok dengan "${filter}".`)
    if (f) {
      const baris = list.map((b) => `${b.id}. ${b.name} — ${b.chapters} pasal`)
      return kirimTeks(c, `📚 *KITAB: "${filter}"* (${TERJEMAHAN})\n${core.THIN}`, baris)
    }
    const pl = list.filter((b) => b.id <= 39)
    const pb = list.filter((b) => b.id >= 40)
    const baris = [
      `*Perjanjian Lama* (${pl.length} kitab)`,
      ...bungkusBaris(pl.map((b) => `${b.id}. ${b.name} (${b.chapters})`), 64),
      '',
      `*Perjanjian Baru* (${pb.length} kitab)`,
      ...bungkusBaris(pb.map((b) => `${b.id}. ${b.name} (${b.chapters})`), 64),
    ]
    return kirimTeks(c, `📚 *DAFTAR KITAB ALKITAB (${TERJEMAHAN})*\n${core.THIN}`, baris, 'Baca: *.alkitab <kitab> <pasal>* · angka = kitab ke-N')
  }

  async function bacaReferensi(c, raw) {
    const cache = await ambilBuku()
    const ref = parseReferensi(raw)
    if (!ref || !ref.bookRaw) throw new GalatRamah('Format tidak dikenali. Ketik *.alkitab bantuan*.')
    const book = cariKitab(cache, ref.bookRaw)
    if (!book) throw new GalatRamah(`Kitab "${ref.bookRaw}" tidak dikenali. Ketik *.alkitab daftar* untuk melihat daftar kitab.`)
    if (ref.pasal == null) {
      return c.reply(`📖 *${book.name}* (kitab ke-${book.id})\n${core.THIN}\nJumlah pasal: ${book.chapters}\n\nBaca: *.alkitab ${book.name} 1* atau *.alkitab ${book.name} 1:1*`)
    }
    let pasal = ref.pasal
    let spec = ref.ayatSpec
    // Kitab 1 pasal tanpa titik dua: mis. "Yudas 3" = Yudas 1:3 (angka > 1 dianggap ayat).
    if (book.chapters === 1 && !spec && pasal > 1) { spec = String(pasal); pasal = 1 }
    if (!Number.isInteger(pasal) || pasal < 1 || pasal > book.chapters) {
      throw new GalatRamah(`Kitab ${book.name} punya ${book.chapters} pasal (1–${book.chapters}).`)
    }
    const minta = parseAyatSpec(spec)
    const ayat = await ambilPasal(book.id, pasal)
    const peta = new Map(ayat.map((v) => [v.verse, v]))
    let dipilih = ayat
    let label = ''
    if (minta) {
      const maksAyat = Math.max(...ayat.map((v) => v.verse))
      for (const v of minta) {
        if (!peta.has(v)) throw new GalatRamah(`Ayat ${book.name} ${pasal}:${v} tidak ada (pasal ini punya ${maksAyat} ayat).`)
      }
      dipilih = minta.map((v) => peta.get(v))
      label = formatLabelAyat(minta)
    }
    const judul = `📖 *${book.name} ${pasal}${label ? `:${label}` : ''}* (${TERJEMAHAN})\n${core.THIN}`
    const baris = dipilih.map((v) => `${v.verse}. ${v.text}`)
    return kirimTeks(c, judul, baris, `— ${NAMA_TERJEMAHAN} (${TERJEMAHAN}) · bolls.life`)
  }

  async function cariAyat(c, query) {
    const q = String(query || '').replace(/\s+/g, ' ').trim()
    if (!q) throw new GalatRamah('Tulis kata yang dicari, mis. *.alkitab cari kasih*.')
    if (q.length < CARI_MIN_KARAKTER) throw new GalatRamah(`Kata kunci minimal ${CARI_MIN_KARAKTER} huruf.`)
    const cache = await ambilBuku()
    let hasil
    try {
      hasil = await mintaApi(`${API}/find/${TERJEMAHAN}/${encodeURIComponent(q)}/`)
    } catch (e) {
      if (e && e.status === 400) throw new GalatRamah('Kata kunci ditolak sumber. Coba kata lain atau lebih panjang.')
      throw e
    }
    if (!Array.isArray(hasil)) hasil = []
    hasil = hasil
      .filter((x) => x && Number.isFinite(Number(x.book)) && Number.isFinite(Number(x.chapter)) && Number.isFinite(Number(x.verse)) && typeof x.text === 'string')
      .sort((a, b) => Number(a.book) - Number(b.book) || Number(a.chapter) - Number(b.chapter) || Number(a.verse) - Number(b.verse))
    if (!hasil.length) return c.reply(`🔍 Tidak ada ayat yang cocok dengan *"${q}"* di ${TERJEMAHAN}. Coba kata lain.`)
    const tampil = hasil.slice(0, CARI_MAKS_HASIL)
    const baris = tampil.map((r) => {
      const book = cache.byId.get(Number(r.book))
      const nama = book ? book.name : `Kitab ${r.book}`
      return `📖 *${nama} ${r.chapter}:${r.verse}* — ${ringkas(r.text, 200)}`
    })
    const judul = `🔍 *CARI ALKITAB: "${q}"*\n${core.THIN}\nDitemukan ${hasil.length} ayat${hasil.length > tampil.length ? `, menampilkan ${tampil.length} pertama` : ''}:`
    const footer = `— ${NAMA_TERJEMAHAN} (${TERJEMAHAN}) · bolls.life\nKetik *.alkitab <kitab> <pasal>:<ayat>* untuk membaca lengkap.`
    return kirimTeks(c, judul, baris, footer)
  }

  async function ayatHarian(c) {
    const tgl = tanggalWib()
    const [id, pasal, ayat] = AYAT_HARIAN[indeksHarian(tgl)]
    const cache = await ambilBuku()
    const book = cache.byId.get(id)
    if (!book) throw new Error('kitab untuk ayat harian tidak ditemukan')
    const teks = await ambilAyatTunggal(id, pasal, ayat)
    return c.reply(`📅 *AYAT HARIAN* — ${formatTanggal(tgl)}\n${core.THIN}\n📖 *${book.name} ${pasal}:${ayat}*\n\n${teks}\n\n— ${NAMA_TERJEMAHAN} (${TERJEMAHAN}) · bolls.life`)
  }

  async function ayatAcak(c) {
    const cache = await ambilBuku()
    const book = cache.list[crypto.randomInt(cache.list.length)]
    const pasal = crypto.randomInt(1, book.chapters + 1)
    const ayat = await ambilPasal(book.id, pasal)
    const v = ayat[crypto.randomInt(ayat.length)]
    return c.reply(`🎲 *AYAT ACAK* (${TERJEMAHAN})\n${core.THIN}\n📖 *${book.name} ${pasal}:${v.verse}*\n\n${v.text}\n\n— ${NAMA_TERJEMAHAN} (${TERJEMAHAN}) · bolls.life`)
  }

  async function proses(c) {
    const raw = String(c.arg || '').trim()
    if (!raw) return c.reply(teksBantuan())
    const spasi = raw.search(/\s/)
    const sub = (spasi === -1 ? raw : raw.slice(0, spasi)).toLowerCase()
    const sisa = spasi === -1 ? '' : raw.slice(spasi + 1).trim()
    if (['bantuan', 'help', '?', 'cara', 'panduan'].includes(sub)) return c.reply(teksBantuan())
    if (['cari', 'search', 'topik'].includes(sub)) return cariAyat(c, sisa)
    if (['acak', 'random'].includes(sub)) return ayatAcak(c)
    if (['harian', 'hariini', 'harian-ayat', 'ayat-harian'].includes(sub)) return ayatHarian(c)
    if (['daftar', 'list', 'kitab'].includes(sub)) return daftarKitab(c, sisa)
    return bacaReferensi(c, raw)
  }

  async function run(c) {
    try { return await proses(c) }
    catch (e) {
      if (e instanceof GalatRamah) return c.reply(`❌ ${e.message}`)
      const detail = String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 200)
      core.log(`❌ .alkitab gagal: ${detail}`)
      if (e && e.status === 429) return c.reply('⏳ Sumber Alkitab sedang sibuk (terlalu banyak permintaan). Coba lagi beberapa detik lagi.')
      return c.reply('❌ Gagal mengambil data Alkitab. Coba lagi sebentar lagi.')
    }
  }

  return {
    name: 'alkitab',
    menuOrder: 20,
    menus: {
      lainnya: `▸ *.alkitab <kitab> <pasal>[:<ayat>]* (alias ${aliasTeks('.alkitab', { tebal: true, pemisah: ' / ' })}) — Alkitab Terjemahan Baru: baca pasal/ayat, cari, acak, ayat harian, daftar kitab`,
    },
    direct: true,
    cmds: ['.alkitab'],
    run,
    _sim: { normKitab, parseReferensi, parseAyatSpec, formatLabelAyat, bersihTeks, ringkas, bungkusBaris, potongPesan, tanggalWib, formatTanggal, indeksHarian, AYAT_HARIAN, ALIAS_KITAB },
  }
}
