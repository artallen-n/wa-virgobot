// modul/akun/postingan.js — gambar postingan skin .profile "Medsos". Helper, bukan modul perintah.
// Satu JPEG per pemain di folder postingan/ (folder utama bot). Nama file = hash kunci pemain supaya nomor tidak terlihat.
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const FOLDER = path.join(__dirname, '..', '..', 'postingan')
const berkas = (key) => path.join(FOLDER, `${crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 24)}.jpg`)

// Gambar apa pun -> JPEG; sisi terpanjang dikecilkan ke `sisiMaks` (gambar kecil tidak diperbesar)
async function olah(buffer, sisiMaks) {
  const sharp = require('sharp')
  return sharp(buffer, { limitInputPixels: 60e6 })
    .rotate()
    .resize(sisiMaks, sisiMaks, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#FFFFFF' })
    .jpeg({ quality: 82 })
    .toBuffer()
}

function simpan(key, jpeg) {
  fs.mkdirSync(FOLDER, { recursive: true })
  const tujuan = berkas(key)
  fs.writeFileSync(`${tujuan}.tmp`, jpeg)
  fs.renameSync(`${tujuan}.tmp`, tujuan)
}

function baca(key) {
  try { return fs.readFileSync(berkas(key)) } catch { return null }
}

// true kalau memang ada file yang dihapus
function hapus(key) {
  try { fs.unlinkSync(berkas(key)); return true } catch (e) {
    if (e.code === 'ENOENT') return false
    throw e
  }
}

// Jumlah gambar yang dihapus (.resetall)
function hapusSemua() {
  let daftar = []
  try { daftar = fs.readdirSync(FOLDER) } catch { return 0 }
  let n = 0
  for (const f of daftar.filter((x) => /^[0-9a-f]{24}\.jpg(\.tmp)?$/.test(x))) {
    fs.unlinkSync(path.join(FOLDER, f))
    n++
  }
  return n
}

module.exports = { olah, simpan, baca, hapus, hapusSemua }
