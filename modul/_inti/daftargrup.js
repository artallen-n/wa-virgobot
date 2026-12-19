// modul/_inti/daftargrup.js — daftar grup terakhir yang ditampilkan per chat (.listgrup / .listbc), hanya memori.
// Helper murni (bukan pola (core) =>): di-require langsung oleh modul daftargrup dan announcement, jadi keduanya
// berbagi satu daftar. Nomor di .aktif/.nonaktif/.keluardarigrup/.addbc/.delbc selalu merujuk ke daftar yang terakhir dilihat.
const terakhir = new Map() // jid chat -> [{ gid, nama }]

module.exports = {
  simpan: (jid, daftar) => { terakhir.set(jid, daftar) },
  ambil: (jid) => terakhir.get(jid) || null,
}
