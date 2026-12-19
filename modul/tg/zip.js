// modul/tg/zip.js — penulis ZIP minimal tanpa dependensi luar (metode store, nama UTF-8).
// Dipakai .tgzip (mode unduh): webp/webm/tgs sudah terkompresi, jadi tidak perlu deflate.
// Entri: [{ nama, data }] dengan data Buffer/string. Mengembalikan Buffer file .zip.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function buatZip(entries, waktu = new Date()) {
  if (!Array.isArray(entries) || !entries.length) throw new Error('ZIP kosong')
  const year = Math.max(1980, Math.min(2107, waktu.getFullYear()))
  const dosTime = ((waktu.getHours() & 31) << 11) | ((waktu.getMinutes() & 63) << 5) | ((Math.floor(waktu.getSeconds() / 2)) & 31)
  const dosDate = (((year - 1980) & 127) << 9) | (((waktu.getMonth() + 1) & 15) << 5) | (waktu.getDate() & 31)
  const FLAG_UTF8 = 0x0800
  const chunks = []
  const pusat = []
  let offset = 0
  const dorong = (buf) => { chunks.push(buf); offset += buf.length }
  const header = (sig, ukuran) => {
    const b = Buffer.alloc(ukuran)
    b.writeUInt32LE(sig, 0)
    return b
  }

  for (const e of entries) {
    const nama = Buffer.from(String(e.nama || ''), 'utf8')
    if (!nama.length) throw new Error('nama entri ZIP kosong')
    const data = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data == null ? '' : e.data)
    if (data.length > 0xffffffff) throw new Error('entri ZIP terlalu besar')
    const crc = crc32(data)
    if (offset > 0xffffffff) throw new Error('ZIP terlalu besar')
    const lokalOffset = offset

    const lokal = header(0x04034b50, 30)
    lokal.writeUInt16LE(20, 4) // versi minimum
    lokal.writeUInt16LE(FLAG_UTF8, 6)
    lokal.writeUInt16LE(0, 8) // metode: store
    lokal.writeUInt16LE(dosTime, 10)
    lokal.writeUInt16LE(dosDate, 12)
    lokal.writeUInt32LE(crc, 14)
    lokal.writeUInt32LE(data.length, 18)
    lokal.writeUInt32LE(data.length, 22)
    lokal.writeUInt16LE(nama.length, 26)
    lokal.writeUInt16LE(0, 28)
    dorong(lokal)
    dorong(nama)
    dorong(data)

    const cd = header(0x02014b50, 46)
    cd.writeUInt16LE(20, 4) // dibuat oleh
    cd.writeUInt16LE(20, 6) // versi minimum
    cd.writeUInt16LE(FLAG_UTF8, 8)
    cd.writeUInt16LE(0, 10)
    cd.writeUInt16LE(dosTime, 12)
    cd.writeUInt16LE(dosDate, 14)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(data.length, 20)
    cd.writeUInt32LE(data.length, 24)
    cd.writeUInt16LE(nama.length, 28)
    cd.writeUInt16LE(0, 30) // extra
    cd.writeUInt16LE(0, 32) // komentar
    cd.writeUInt16LE(0, 34) // disk
    cd.writeUInt16LE(0, 36) // atribut internal
    cd.writeUInt32LE(0, 38) // atribut eksternal
    cd.writeUInt32LE(lokalOffset, 42)
    pusat.push(cd, nama)
  }

  if (entries.length > 0xffff) throw new Error('terlalu banyak entri ZIP')
  const cdBuf = Buffer.concat(pusat)
  const cdOffset = offset
  if (cdOffset + cdBuf.length > 0xffffffff) throw new Error('ZIP terlalu besar')
  dorong(cdBuf)

  const eocd = header(0x06054b50, 22)
  eocd.writeUInt16LE(0, 4) // disk
  eocd.writeUInt16LE(0, 6) // disk pusat direktori
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(cdBuf.length, 12)
  eocd.writeUInt32LE(cdOffset, 16)
  eocd.writeUInt16LE(0, 20) // komentar
  dorong(eocd)

  return Buffer.concat(chunks, offset)
}

module.exports = { buatZip, crc32 }
