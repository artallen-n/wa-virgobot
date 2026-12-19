// modul/_inti/limitharian.js — jatah pemakaian harian member untuk .ai, .hd, .rembg, .translate (AI), dan .perbaiki (AI).
// Helper murni (bukan pola (core) =>): di-require langsung oleh modul ai, hd, rembg, translate, dan perbaiki.
//
// Aturan:
//  - owner (owner asli + owner sementara .testowner) tanpa batas dan TIDAK menyentuh file data.
//  - satu orang = satu akun pemain: kunci memakai `key` dari api.playerSelf (kunci user.json), bukan
//    ctx.from, karena nomor telepon dan LID orang yang sama bisa datang bergantian (grup/chat pribadi).
//  - reset malas (lazy): tanggal lokal hari ini dibandingkan dengan `tanggal` di file; beda = semua
//    hitungan dikosongkan. Tidak ada timer, jadi bot yang mati/restart melewati tengah malam tetap benar.
//  - batas 0 = fitur ditutup untuk member (owner tetap bisa).
//  - `aktif: false` (pengaturan.ini limit_harian_aktif = tidak) = SEMUA orang bebas: cek/ambil
//    mengembalikan { bebas: true, mati: true } dan file data tidak disentuh sama sekali.
//  - jatah yang gagal (AI error/timeout, gambar tidak terbaca, kiriman gagal) dikembalikan pemanggil
//    lewat kembalikan(token).
//  - helper TIDAK membaca pengaturan.ini (batas dan aktif dikirim pemanggil) dan TIDAK membuka fs:
//    penyimpanan lewat makeJsonStore kiriman pemanggil.
//
// Isi limit_harian.json:
//   { "tanggal": "2026-12-13", "orang": { "<kunci akun>": { "ids": ["628...", "123..."], "ai": 2, "hd": 0, "rembg": 1 } } }
//
// Cara pakai di modul:
//   const limit = require('../_inti/limitharian')
//   const opsi = { makeStore: api.makeJsonStore, log, isOwner: c.isOwner, perintah: 'hd',
//                  key: me.key, ids: [...api.senderNums(msg), ...me.rec.ids], batas: api.core.PENGATURAN.v.limit_hd_harian,
//                  aktif: api.core.PENGATURAN.v.limit_harian_aktif }
//   const awal = limit.cek(opsi)      // menolak lebih awal, hitungan TIDAK naik
//   const jatah = limit.ambil(opsi)   // hitungan naik 1 (member); owner = { bebas: true }
//   limit.kembalikan(jatah.token)     // gagal/kiriman batal = jatah kembali

const PERINTAH = ['ai', 'hd', 'rembg', 'translate', 'perbaiki'] // penghitung yang dikenal: satu kantong terpisah per perintah
const FILE = './limit_harian.json'
const LABEL = 'limit_harian.json'

let store = null // penyimpan bersama ketiga modul: dibuat sekali, supaya tidak ada salinan yang saling menimpa
let data = null // isi file yang sedang dipakai
let logFn = null // log pemanggil pertama (helper murni tidak punya log sendiri)
let gagalSimpanDicatat = false

// Tanggal LOKAL mesin bot. Jangan toISOString(): itu UTC, resetnya jadi pukul 07.00 WIB.
const dua = (n) => String(n).padStart(2, '0')
const hariIni = (now = new Date()) => `${now.getFullYear()}-${dua(now.getMonth() + 1)}-${dua(now.getDate())}`
const awalBesok = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0).getTime()
const sisaReset = (now) => Math.max(0, awalBesok(now) - now.getTime())

// 3 jam 12 menit / 45 menit / kurang dari 1 menit
const teksReset = (ms) => {
  const menit = Math.floor(Number(ms) / 60000)
  if (!Number.isFinite(menit) || menit < 1) return 'kurang dari 1 menit'
  const jam = Math.floor(menit / 60)
  const sisa = menit % 60
  if (!jam) return `${sisa} menit`
  return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`
}

function simpan() {
  if (!store) return false
  const ok = store.save(data)
  if (!ok && !gagalSimpanDicatat) {
    gagalSimpanDicatat = true
    if (logFn) logFn(`⚠️ ${LABEL} gagal disimpan; jatah harian tetap dihitung di memori sampai bot dimatikan`)
  }
  return ok
}

// Buka file sekali saja (singleton). File rusak sudah diganti nama dan dibaca {} oleh makeJsonStore.
function buka(makeStore) {
  if (!store && typeof makeStore === 'function') store = makeStore(FILE, LABEL)
  if (!data) {
    const raw = store ? store.read() : {}
    data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
    if (typeof data.tanggal !== 'string') data.tanggal = ''
    if (!data.orang || typeof data.orang !== 'object' || Array.isArray(data.orang)) data.orang = {}
  }
  return data
}

// Hari berganti = semua hitungan dikosongkan (entri hari lama ikut terbuang, file tidak membengkak).
function segarkan(now) {
  const hari = hariIni(now)
  if (data.tanggal !== hari) {
    data.tanggal = hari
    data.orang = {}
    simpan()
  }
}

// Entri milik satu orang. `key` akun didahulukan; tanpa `key` dipakai pola ID lama (jaring pengaman).
// Bila ID satu pesan mengenai beberapa entri, entri digabung: ids disatukan, hitungan diambil TERBESAR.
function entri(o) {
  const set = new Set((Array.isArray(o.ids) ? o.ids : []).filter(Boolean).map(String))
  if (o.key) set.add(String(o.key))
  if (!set.size) return null

  const cocok = []
  for (const [k, e] of Object.entries(data.orang)) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) continue
    if (k === String(o.key || '')) { cocok.push(k); continue }
    if ((Array.isArray(e.ids) ? e.ids : []).some((id) => set.has(String(id)))) cocok.push(k)
  }
  const utama = o.key ? String(o.key) : (cocok.length ? cocok[0] : [...set][0])
  const lama = data.orang[utama]
  const t = lama && typeof lama === 'object' && !Array.isArray(lama) ? lama : (data.orang[utama] = { ids: [] })
  if (!Array.isArray(t.ids)) t.ids = []

  const gabung = new Set([utama, ...t.ids.map(String), ...set])
  for (const k of cocok) {
    if (k === utama) continue
    const lain = data.orang[k]
    if (lain && typeof lain === 'object' && !Array.isArray(lain)) {
      for (const id of [k, ...(Array.isArray(lain.ids) ? lain.ids : [])]) gabung.add(String(id))
      for (const p of new Set([...PERINTAH, ...Object.keys(t), ...Object.keys(lain)])) {
        if (p === 'ids') continue
        const a = Number(t[p]) || 0
        const b = Number(lain[p]) || 0
        t[p] = Math.max(a, b) // jangan dijumlahkan: itu menggandakan jatah orang yang sama
      }
    }
    delete data.orang[k]
  }
  t.ids = [...gabung].filter(Boolean)
  return { key: utama, e: t }
}

function siapkan(o) {
  const now = o.now instanceof Date ? o.now : new Date()
  if (typeof o.log === 'function') logFn = o.log
  buka(o.makeStore)
  segarkan(now)
  const perintah = String(o.perintah || '')
  const batas = Math.max(0, Math.floor(Number(o.batas) || 0))
  const orang = /^[a-z]{2,12}$/.test(perintah) ? entri(o) : null
  return { now, perintah, batas, orang }
}

// Tanpa menaikkan hitungan: dipakai untuk menolak lebih awal sebelum kerja berat.
function cek(o = {}) {
  if (o.aktif === false) return { ok: true, bebas: true, mati: true } // limit harian dimatikan: semua orang bebas
  if (o.isOwner) return { ok: true, bebas: true } // owner tidak menyentuh file
  const { now, perintah, batas, orang } = siapkan(o)
  if (!orang) return { ok: true, bebas: true } // pengirim tidak bisa dikenali: jangan blokir
  const pakai = Math.max(0, Number(orang.e[perintah]) || 0)
  if (batas <= 0) return { ok: false, pakai, batas, tutup: true, resetMs: sisaReset(now) }
  if (pakai >= batas) return { ok: false, pakai, batas, tutup: false, resetMs: sisaReset(now) }
  return { ok: true, pakai, batas, sisa: batas - pakai, resetMs: sisaReset(now) }
}

// Ambil 1 jatah (hitungan naik dan langsung disimpan). Owner = bebas, tanpa token.
function ambil(o = {}) {
  if (o.aktif === false) return { ok: true, bebas: true, mati: true } // limit harian dimatikan: tidak ada token
  if (o.isOwner) return { ok: true, bebas: true }
  const { now, perintah, batas, orang } = siapkan(o)
  if (!orang) return { ok: true, bebas: true }
  const pakai = Math.max(0, Number(orang.e[perintah]) || 0)
  if (batas <= 0) return { ok: false, pakai, batas, tutup: true, resetMs: sisaReset(now) }
  if (pakai >= batas) return { ok: false, pakai, batas, tutup: false, resetMs: sisaReset(now) }
  orang.e[perintah] = pakai + 1
  simpan()
  return { ok: true, pakai: pakai + 1, batas, sisa: batas - pakai - 1, token: { key: orang.key, tanggal: data.tanggal, perintah } }
}

// Kembalikan 1 jatah (tidak boleh di bawah 0). Token dari hari lain diabaikan: jatah yang diambil
// pukul 23.59 lalu dikembalikan pukul 00.01 tidak boleh mengurangi hitungan hari baru.
function kembalikan(token, o = {}) {
  if (!token || !token.key || !token.perintah) return false
  if (typeof o.log === 'function') logFn = o.log
  if (!data) return false
  if (data.tanggal !== token.tanggal) return false
  const e = data.orang[token.key]
  if (!e || typeof e !== 'object' || Array.isArray(e)) return false
  const pakai = Math.max(0, Number(e[token.perintah]) || 0)
  if (!pakai) return false
  e[token.perintah] = pakai - 1
  simpan()
  return true
}

// Hapus data satu orang (dipakai .deluser): cocokkan kunci atau ID apa pun.
function hapus(o = {}) {
  if (typeof o.log === 'function') logFn = o.log
  buka(o.makeStore)
  const labels = new Set([...(Array.isArray(o.ids) ? o.ids : []), o.key].filter(Boolean).map(String))
  if (!labels.size) return 0
  let n = 0
  for (const [k, e] of Object.entries(data.orang)) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) continue
    if (labels.has(k) || (Array.isArray(e.ids) && e.ids.some((id) => labels.has(String(id))))) {
      delete data.orang[k]
      n++
    }
  }
  if (n) simpan()
  return n
}

// Kosongkan semua entri (dipakai .resetall): seperti file baru, tanggal diisi ulang saat dipakai.
function hapusSemua(o = {}) {
  if (typeof o.log === 'function') logFn = o.log
  buka(o.makeStore)
  const n = Object.keys(data.orang).length
  data.orang = {}
  data.tanggal = ''
  simpan()
  return n
}

// Pesan jatah habis, satu format untuk ketiga perintah.
const teksHabis = (perintah, r) => {
  if (r && r.tutup) return `❌ ${perintah} sedang ditutup untuk member.`
  return `❌ Jatah ${perintah} hari ini habis (${r ? r.pakai : 0}/${r ? r.batas : 0}).\n🕛 Reset otomatis pukul 00.00, sekitar ${teksReset(r ? r.resetMs : 0)} lagi.`
}

// Ekor caption/footer untuk member: " • 🎟️ sisa 3/5". Owner = kosong.
const teksSisa = (jatah) => (jatah && !jatah.bebas ? ` • 🎟️ sisa ${jatah.sisa}/${jatah.batas}` : '')

module.exports = { ambil, cek, kembalikan, hapus, hapusSemua, teksReset, teksHabis, teksSisa, hariIni }
