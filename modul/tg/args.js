// modul/tg/args.js — parser argumen .tg / .tgzip (helper murni, di-require langsung oleh modul/tg/index.js).
// Sumber = link t.me/addstickers/<nama>, tg://addstickers?set=<nama>, atau nama pack polos.
// .tg  : <sumber> [batch] [default|<pack>|<author>]  -> konversi ke stiker WhatsApp (batch bawaan 1)
//        tanpa argumen nama = pack & author global (config.json: pack/author dari .setpack/.setauthor)
//        default = nama pack ikut judul pack Telegram (author tetap global); <pack>|<author> = khusus
// .tgzip: <sumber> saja -> unduh semua stiker asli pack sebagai ZIP.

const BATCH_SIZE = 30 // batch 1 = stiker 1-30, batch 2 = 31-60, dst. (mencakup semua stiker pack)
const NAMA_MAKS = 40

const USAGE_TG =
  '*Stiker Telegram ke WhatsApp*\n' +
  '▸ *.tg <link|nama pack> [batch] [default|<pack>|<author>]*\n' +
  '   Batch 1 = stiker 1-30, batch 2 = 31-60, dst. sesuai jumlah stiker (bawaan 1)\n' +
  '   Tanpa argumen nama: nama pack & author ikut *.setpack*/*.setauthor*\n' +
  '   *default* = nama pack ikut judul pack Telegram (author tetap dari *.setauthor*)\n' +
  '   *<pack>|<author>* = nama pack & author khusus (keduanya wajib diisi)\n' +
  '   Contoh: *.tg https://t.me/addstickers/NamaPack*\n' +
  '   Contoh: *.tg NamaPack 2 default*\n' +
  '   Contoh: *.tg NamaPack 1 Lucu|Budi*\n' +
  '   Statis (.webp) & animasi (.webm) didukung; .tgs (Lottie) dilewati saat konversi.\n' +
  '▸ *.tgzip <link|nama pack>* — unduh semua stiker asli pack Telegram jadi ZIP'

const USAGE_TGZIP =
  '*Unduh pack stiker Telegram (ZIP)*\n' +
  '▸ *.tgzip <link|nama pack>*\n' +
  '   Contoh: *.tgzip https://t.me/addstickers/NamaPack*\n' +
  '   Semua stiker asli (.webp/.webm/.tgs) dikemas jadi satu ZIP.'

const USAGE_TGFPS =
  'Gunakan: *.tgsetfps <1-30>*\n' +
  'FPS stiker animasi hasil *.tg* (tidak diturunkan otomatis; kalau tidak muat di 990 KB, resolusi/kualitas yang turun).'

function parsePackName(input) {
  const raw = String(input || '').trim()
  if (!raw) return null
  let m = raw.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\/addstickers\/([A-Za-z0-9_]+)\/?(?:[?#].*)?$/i)
  if (m) return m[1]
  m = raw.match(/^tg:\/\/addstickers\?set=([A-Za-z0-9_]+)$/i)
  if (m) return m[1]
  if (/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\//i.test(raw)) return null
  if (/^[A-Za-z0-9_]+$/.test(raw)) return raw
  return null
}

function jumlahBatch(total) {
  return Math.max(1, Math.ceil(Math.max(0, Number(total) || 0) / BATCH_SIZE))
}

// [indeks awal, indeks akhir) untuk batch ke-n (mulai 1) dari total stiker.
function batchRange(batch, total) {
  const n = Math.max(0, Number(total) || 0)
  const awal = (batch - 1) * BATCH_SIZE
  const akhir = Math.min(batch * BATCH_SIZE, n)
  return [awal, akhir]
}

function parseNama(raw) {
  if (!raw) return { naming: 'global' }
  if (/^default$/i.test(raw)) return { naming: 'default' }
  if (!raw.includes('|')) return { error: 'format' }
  const bar = raw.indexOf('|')
  const pack = raw.slice(0, bar).trim().slice(0, NAMA_MAKS)
  const author = raw.slice(bar + 1).trim().slice(0, NAMA_MAKS)
  if (!pack || !author) return { error: 'format' }
  return { naming: 'custom', pack, author }
}

function parseTgArg(arg) {
  const raw = String(arg || '').trim()
  if (!raw) return { error: 'kosong' }
  const m = raw.match(/^(\S+)(?:\s+([\s\S]+))?$/)
  const source = parsePackName(m ? m[1] : '')
  if (!source) return { error: 'sumber' }
  const rest = (m[2] || '').trim()
  if (!rest) return { ok: true, source, batch: 1, naming: 'global' }

  let batch = 1
  let namingRaw = rest
  let bm = rest.match(/^(\d+)(?:\s+([\s\S]+))?$/)
  if (bm) {
    batch = Number(bm[1])
    namingRaw = (bm[2] || '').trim()
  } else if ((bm = rest.match(/^([\s\S]+?)\s+(\d+)$/))) {
    namingRaw = bm[1].trim()
    batch = Number(bm[2])
  }
  if (!Number.isSafeInteger(batch) || batch < 1) return { error: 'batch' }

  const nama = parseNama(namingRaw)
  if (nama.error) return { error: nama.error }
  return { ok: true, source, batch, ...nama }
}

function parseZipArg(arg) {
  const raw = String(arg || '').trim()
  if (!raw) return { error: 'kosong' }
  if (/\s/.test(raw)) {
    const pertama = raw.split(/\s+/)[0]
    return parsePackName(pertama) ? { error: 'extra' } : { error: 'sumber' }
  }
  const source = parsePackName(raw)
  if (!source) return { error: 'sumber' }
  return { ok: true, source }
}

module.exports = {
  BATCH_SIZE, NAMA_MAKS, USAGE_TG, USAGE_TGZIP, USAGE_TGFPS,
  parsePackName, parseTgArg, parseZipArg, batchRange, jumlahBatch,
}
