// modul/hiburan/index.js — Hiburan kecil: lempar koin, kerang ajaib, translator Omke Gams, easter egg, kontak owner
// Dipindahkan dari virgobot.js tanpa perubahan perilaku. Modul ini dimuat otomatis oleh loader (folder modul/).
// "direct": perintah dijalankan langsung dengan konteks lengkap (sock, msg, m, jid, isGroup, isOwner, realOwner, from, text, first, arg, cmd,
// send, reply, react, submit, cutNotice) dan galatnya ditangani sama seperti perintah inti. Fungsi/variabel inti diambil lewat api.core.
// Pustaka Node (fs) di-require langsung seperti modul lain (modul/stiker, unduh, ...); api.core tidak membuka fs.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const buatTaruhanFc = require('./taruhanfc')
const buatKoinAnim = require('./koinanim')
const { aliasTeks } = require('../_inti/alias')
// Video easter egg dari folder utama bot (tidak ikut repo, lihat .gitignore).
const APELBUSUK_FILE = path.join(__dirname, '..', '..', 'apelbusuk.mp4')
const KDM_FILE = path.join(__dirname, '..', '..', 'kdm.mp4')

module.exports = (api) => {
  const core = api.core
  const koinAnim = buatKoinAnim(api) // animasi lempar koin .fc (hasil sudah final)
  const taruhan = buatTaruhanFc(api, koinAnim) // .fc lawan pemain (gratis / bertaruh)

  // --- Omke Gams -----------------------------------------------------------
  // .omkegams  : kata biasa -> bahasa Omke Gams (gabungan semua tahap)
  // .omkegamstl: hasil .omkegams -> kata semula
  //
  // Tahap: akhiran "nya" -> ".x", sisip "m" setelah hampir setiap vokal,
  // lalu b/p/f -> v. Karena b/p/f semuanya menjadi v (tidak bisa dibedakan
  // lagi), hasil .omkegams disimpan di memo per kata supaya .omkegamstl bisa
  // mengembalikannya persis. Tanpa memo, v dikembalikan sebagai b (tebakan).
  const WORD = /[A-Za-z]+/g
  const VOWEL = /[aeiouAEIOU]/
  const LETTER = /[A-Za-z]/
  const MAX_TEXT = 2000
  const MEMO_MAX = 1000
  const memo = new Map()
  const textMemo = new Map()

  const isVowel = (ch) => VOWEL.test(ch)
  const isLetter = (ch) => LETTER.test(ch)
  const isUpper = (ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase()
  const jumlahVokal = (word) => (word.match(/[aeiouAEIOU]/g) || []).length

  // Pengecualian dari teks contoh pengguna (bentuknya tidak ikut aturan umum,
  // mis. "sambil" tanpa m setelah i, "sana" dengan m di akhir). Nilai ditulis
  // huruf kecil; kapital di awal kata asli ditiru saat dipakai.
  const KHUSUS = new Map([
    ['sambil', 'sammvil'],
    ['berdaya', 'vemrdamyam'],
    ['kesempatan', 'kemsemvamtamn'],
    ['membawa', 'memmvawa'],
    ['rahasianya', 'ramhamsimamnyam'],
    ['kembali', 'kemmvaliers'],
    ['terbuka', 'temrmvuka'],
    ['sana', 'samnam'],
    ['berbalut', 'vemrmvalut'],
    ['ambatron', 'ammvatron'],
  ])

  const KHUSUS_BALIK = new Map([...KHUSUS].map(([asli, hasil]) => [hasil, asli]))

  function tiruKapital(asli, hasil) {
    if (!asli || !hasil) return hasil
    return isUpper(asli[0]) ? hasil[0].toUpperCase() + hasil.slice(1) : hasil
  }

  function memoSet(map, k, v) {
    if (!k) return
    if (map.has(k)) map.delete(k)
    map.set(k, v)
    if (map.size > MEMO_MAX) map.delete(map.keys().next().value)
  }

  // Akhiran "nya" (boleh berulang) -> ".x". "punyanya" -> "pu.x.x".
  function pisahNya(word) {
    let base = word
    let suffix = ''
    while (/nya$/i.test(base)) {
      const tail = base.slice(-3)
      suffix = (tail[0] === 'N' ? '.X' : '.x') + suffix
      base = base.slice(0, -3)
    }
    return { base, suffix }
  }

  // Sisip "m" setelah vokal (gaya teks Omke Gams yang lebih padat).
  // Contoh: "makanan" -> "mamkamn", "matahari" -> "mamtamhamri",
  // "sebuah" -> "semvumamh", "sambil" -> "sammvil".
  // Vokal terakhir tidak disisipi, huruf "m" alami tidak digandakan
  // kecuali m itu coda suku kata (diikuti konsonan lain).
  function sisipM(word) {
    let out = ''
    for (let i = 0; i < word.length; i++) {
      const ch = word[i]
      out += ch
      if (!isVowel(ch)) continue
      const next = word[i + 1]
      if (!next || !isLetter(next)) continue
      const prev = word[i - 1]
      // Vokal kedua dari pasangan sama (aa, ii, ...) tidak disisipi.
      if (prev && prev.toLowerCase() === ch.toLowerCase()) continue
      if (isVowel(next)) {
        // Vokal berbeda: sisip kalau vokal kedua bukan huruf terakhir.
        if (next.toLowerCase() === ch.toLowerCase()) continue
        if (i + 2 >= word.length) continue
        out += 'm'
        continue
      }
      if (next === 'm' || next === 'M') {
        const after = word[i + 2]
        if (after && isLetter(after) && !isVowel(after)) out += 'm'
        continue
      }
      out += 'm'
    }
    return out
  }

  // b/p/f -> v (selalu huruf kecil, mengikuti contoh teks).
  function memeers(word) {
    return word.replace(/[bpfBPF]/g, 'v')
  }

  // Akhiran khas: kata huruf kecil berakhiran i/k -> "ers";
  // kata berawalan kapital berakhiran i -> "m" (mis. Ironi -> Imromnim).
  function akhiran(word) {
    const last = word[word.length - 1]
    const upper = isUpper(word[0])
    if (last === 'i' || last === 'I') {
      if (upper) return 'm'
      return jumlahVokal(word) >= 2 ? 'ers' : ''
    }
    if (last === 'k' || last === 'K') return 'ers'
    return ''
  }

  function ubahKata(word) {
    const { base, suffix } = pisahNya(word)
    if (suffix) {
      // Kata berakhiran "nya": basis dibiarkan utuh, hanya "nya" -> ".x".
      return base + suffix
    }
    return memeers(sisipM(word)) + akhiran(word)
  }

  function omkeGams(text) {
    return text.replace(WORD, (word) => {
      const khusus = KHUSUS.get(word.toLowerCase())
      if (khusus !== undefined) {
        const hasil = tiruKapital(word, khusus)
        memoSet(memo, hasil, word)
        return hasil
      }
      const { base, suffix } = pisahNya(word)
      const hasil = ubahKata(word)
      if (suffix) {
        if (base) memoSet(memo, base, base)
      } else {
        memoSet(memo, hasil, word)
      }
      return hasil
    })
  }

  function balikV(word) {
    return word.replace(/[vV]/g, 'b')
  }

  // Cari kata asli dengan membuang sebagian "m" yang berada setelah vokal.
  // Dipakai hanya kalau hasil tidak ada di memo (mis. teks dari luar).
  function combo(indices, r, start, picked, base, target, best) {
    if (best.done) return
    if (picked.length === r) {
      const drop = new Set(picked)
      let calon = ''
      for (let i = 0; i < base.length; i++) if (!drop.has(i)) calon += base[i]
      if (ubahKata(calon) === target) {
        best.done = true
        best.value = calon
      }
      return
    }
    for (let i = start; i <= indices.length - (r - picked.length); i++) {
      picked.push(indices[i])
      combo(indices, r, i + 1, picked, base, target, best)
      picked.pop()
      if (best.done) return
    }
  }

  function tebakDari(base, target) {
    const indices = []
    for (let i = 1; i < base.length; i++) {
      if ((base[i] === 'm' || base[i] === 'M') && isVowel(base[i - 1])) indices.push(i)
    }
    if (indices.length > 16) return null
    for (let r = 0; r <= indices.length; r++) {
      const best = { done: false, value: '' }
      combo(indices, r, 0, [], base, target, best)
      if (best.done) return best.value
    }
    return null
  }

  function tebakAsli(word) {
    const khusus = KHUSUS_BALIK.get(word.toLowerCase())
    if (khusus !== undefined) return tiruKapital(word, khusus)
    const dasar = balikV(word)
    // Buang dulu akhiran khas (ers / m pada kata kapital berakhiran i),
    // baru coba tanpa akhiran. Urutan ini penting supaya "Imromnim"
    // kembali menjadi "Ironi", bukan "Ironim".
    const kandidat = []
    if (/ers$/.test(dasar)) kandidat.push(dasar.slice(0, -3))
    if (/^[A-Z]/.test(dasar) && /i[mM]$/.test(dasar)) kandidat.push(dasar.slice(0, -1))
    kandidat.push(dasar)
    for (const base of kandidat) {
      const hasil = tebakDari(base, word)
      if (hasil !== null) return hasil
    }
    return dasar
  }

  function omkeGamsTL(text) {
    const utuh = textMemo.get(text)
    if (utuh !== undefined) return utuh
    const hasil = text.replace(WORD, (word) => memo.get(word) ?? tebakAsli(word))
    return hasil.replace(/\.x/g, 'nya').replace(/\.X/g, 'Nya')
  }

  function quotedText(m) {
    const q = m.extendedTextMessage?.contextInfo?.quotedMessage
    return String(q?.conversation || q?.extendedTextMessage?.text || '').trim()
  }

  // .omkegams
  async function cmd_omkegams(mctx) {
    const { arg, m, from, reply } = mctx
    const { log } = core
    const teks = String(arg || '').trim() || quotedText(m)
    if (!teks) return reply('Gunakan: *.omkegams <kata>*\nBisa juga reply pesan lalu ketik *.omkegams*')
    if (teks.length > MAX_TEXT) return reply(`❌ Teks terlalu panjang (${teks.length} karakter). Maksimal ${MAX_TEXT}.`)
    log(`🔤 .omkegams dari ${from}`)
    const hasil = omkeGams(teks)
    memoSet(textMemo, hasil, teks)
    return reply(hasil)
  }

  // .omkegamstl
  async function cmd_omkegamstl(mctx) {
    const { arg, m, from, reply } = mctx
    const { log } = core
    const teks = String(arg || '').trim() || quotedText(m)
    if (!teks) return reply('Gunakan: *.omkegamstl <kata>*\nBisa juga reply pesan hasil *.omkegams* lalu ketik *.omkegamstl*')
    if (teks.length > MAX_TEXT) return reply(`❌ Teks terlalu panjang (${teks.length} karakter). Maksimal ${MAX_TEXT}.`)
    log(`🔤 .omkegamstl dari ${from}`)
    return reply(omkeGamsTL(teks))
  }

  // .fc — tanpa tag dan taruhan = lempar koin biasa; tag = lawan pemain, gratis atau bertaruh (taruhanfc.js)
  async function cmd_fc(mctx) {
    if (await taruhan.handle(mctx)) return
    const { from, reply } = mctx
    const { log } = core
    const hasil = Math.random() < 0.5 ? 'Kepala!' : 'Ekor!'
    log(`🪙 Lempar koin dari ${from}: ${hasil}`)
    return koinAnim.play(mctx, `🪙 ${hasil}`)
  }

  // .rawr
  async function cmd_rawr(mctx) {
    const { reply } = mctx
    return reply('arrrrrhh 🦖')
  }

  // .kontakowner
  async function cmd_kontakowner(mctx) {
    const { reply } = mctx
    const { KONTAK_OWNER_TEXT } = core
    return reply(KONTAK_OWNER_TEXT)
  }

  // .donasi — gambar QRIS ditaruh manual di folder utama bot (qris.jpg atau qris.png).
  // Sama seperti menu.png/sambutmember.png: file .jpg milik pribadi (tidak ikut repo),
  // sedangkan qris.png di repo hanya contoh/placeholder.
  const DONASI_IMAGE_CANDIDATES = ['./qris.jpg', './qris.jpeg', './qris.png']
  const donasiInfo = () => '💝 *DONASI*\n' +
    `Terima kasih sudah ingin mendukung ${core.BOT_NAME}! Uang donasi akan digunakan untuk:\n` +
    '▸ keperluan server bot (hosting, listrik, kuota internet)\n' +
    '▸ pengembangan bot (fitur baru, perbaikan bug, pemeliharaan)\n\n'

  async function cmd_donasi(mctx) {
    const { from, msg, send, reply } = mctx
    const { log } = core
    log(`💝 .donasi dari ${from}`)
    const info = donasiInfo()
    const imgPath = DONASI_IMAGE_CANDIDATES.find((p) => fs.existsSync(p))
    if (imgPath) {
      try {
        return send({ image: fs.readFileSync(imgPath), caption: `${info}Silakan pindai gambar QRIS di atas. Nominal bebas, seikhlasnya. Terima kasih!` }, { quoted: msg })
      } catch (e) {
        log(`⚠️ .donasi gambar ${imgPath} gagal dibaca: ${String(e.message).split('\n')[0]}`)
      }
    }
    return reply(`${info}⚠️ Gambar QRIS belum tersedia atau tidak bisa dibaca. Minta ke owner lewat *.kontakowner*.`)
  }

  // .sourcecode
  async function cmd_sourcecode(mctx) {
    const { reply } = mctx
    return reply('📦 *SOURCE CODE*\nhttps://github.com/artallen-n/wa-virgobot.git')
  }

  // .apelbusuk — easter egg: balas video apelbusuk.mp4 dari folder utama; kalau file tidak ada, kirim tautan seperti dulu.
  async function cmd_apelbusuk(mctx) {
    const { reply, send, msg } = mctx
    const { log } = core
    if (fs.existsSync(APELBUSUK_FILE)) {
      try {
        return await send({ video: fs.readFileSync(APELBUSUK_FILE), mimetype: 'video/mp4' }, { quoted: msg })
      } catch (e) {
        log(`⚠️ apelbusuk.mp4 tidak terkirim: ${String(e.message).split('\n')[0]}`)
      }
    }
    return reply('https://youtu.be/FtutLA63Cp8')
  }

  // .tontonkdm — easter egg tersembunyi: balas video kdm.mp4 dari folder utama; kalau file tidak ada, cukup teks.
  // Juga mencatat langkah medali Financial Freedom...? (urutan: .mancing -> .tontonkdm -> .slot -> .minum kopi).
  async function cmd_tontonkdm(mctx) {
    const { reply, send, msg } = mctx
    const { log } = core
    const key = api.userFind(api.senderNums(msg))
    if (key) { try { api.medali?.catat?.(key, 'finansial', 'tontonkdm', mctx) } catch {} }
    if (fs.existsSync(KDM_FILE)) {
      try {
        return await send({ video: fs.readFileSync(KDM_FILE), mimetype: 'video/mp4' }, { quoted: msg })
      } catch (e) {
        log(`⚠️ kdm.mp4 tidak terkirim: ${String(e.message).split('\n')[0]}`)
      }
    }
    return reply('🎬 *TONTON KDM*\nVideo kdm.mp4 tidak terdeteksi di folder utama bot.')
  }

  // .kerangajaib
  async function cmd_kerangajaib(mctx) {
    const { arg, from, reply } = mctx
    const { log } = core
    if (!arg) return reply('Gunakan: *.kerangajaib <pertanyaan>*')
    const jawaban = ['Mungkin suatu hari', 'Tidak mungkin', 'Coba tanya lagi', 'Aku rasa tidak', 'Ya', 'Tidak']
    log(`🐚 Kerang ajaib dari ${from}: ${arg}`)
    return reply(`🐚 ${jawaban[Math.floor(Math.random() * jawaban.length)]}`)
  }

  // .cekjodoh nama|nama — persentase kecocokan jodoh (seru-seruan).
  // Deterministik: nama dinormalkan, diurutkan (urutan dibalik = sama), lalu di-hash SHA-256.
  const namaJodoh = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()
  function persenJodoh(a, b) {
    const urut = [a, b].sort()
    const seed = `jodoh|${urut[0]}|${urut[1]}`
    const hash = crypto.createHash('sha256').update(seed).digest()
    return hash.readUInt32BE(0) % 101
  }
  function cmd_cekjodoh(mctx) {
    const { arg, from, reply } = mctx
    const { log } = core
    const teks = String(arg || '')
    const pisah = teks.indexOf('|')
    const nama1 = namaJodoh(pisah >= 0 ? teks.slice(0, pisah) : '')
    const nama2 = namaJodoh(pisah >= 0 ? teks.slice(pisah + 1) : '')
    if (!nama1 || !nama2) return reply('Gunakan: *.cekjodoh nama|nama*\nContoh: *.cekjodoh Budi|Siti*')
    if (nama1.length > 60 || nama2.length > 60) return reply('❌ Nama terlalu panjang (maksimal 60 karakter).')
    const persen = persenJodoh(nama1, nama2)
    const bar = '█'.repeat(Math.round(persen / 10)) + '░'.repeat(10 - Math.round(persen / 10))
    log(`💘 .cekjodoh dari ${from}: ${persen}%`)
    return reply(`💘 *CEK JODOH* 💘\n\n${nama1} ❤️ ${nama2}\n\n${bar} *${persen}%*\n\nKecocokan kalian: ${persen}%`)
  }

  // .ragnamok
  async function cmd_ragnamok(mctx) {
    const { reply } = mctx
    return reply('Maaf, fitur ini belum dan tidak akan pernah dibuat karena ragnamok atau spam dengan stiker jomok itu tuh anu, ga baik.')
  }

  const HANDLERS = {
    '.fc': cmd_fc,
    '.rawr': cmd_rawr,
    '.kontakowner': cmd_kontakowner,
    '.donasi': cmd_donasi,
    '.sourcecode': cmd_sourcecode,
    '.apelbusuk': cmd_apelbusuk,
    '.tontonkdm': cmd_tontonkdm,
    '.kerangajaib': cmd_kerangajaib,
    '.cekjodoh': cmd_cekjodoh,
    '.omkegams': cmd_omkegams,
    '.omkegamstl': cmd_omkegamstl,
    '.ragnamok': cmd_ragnamok,
  }

  return {
    name: 'hiburan',
    menuOrder: 10,
    menus: {
      hiburan: `▸ *.fc* (alias ${aliasTeks('.fc', { tebal: true, pemisah: ' / ' })}) — lempar koin (tanpa .daftar)
▸ *.fc @user* — tantang pemain lempar koin, gratis (tanpa .daftar)
▸ *.fc @user <taruhan>* — tantang bertaruh (min Rp1.000, kedua pemain perlu .daftar)
▸ *.fc @user all* — all-in: taruhan seluruh wallet penantang (lawan harus punya saldo ≥ itu)
   Lawan menjawab *.fc terima/tolak* · penantang bisa *.fc batal*
▸ *.kerangajaib <tanya>* — tanya kerang ajaib
▸ *.cekjodoh nama|nama* — cek persentase kecocokan jodoh (tanpa .daftar)
▸ *.apelbusuk* — easter egg
▸ *.omkegams <kata>* — ubah kata ke bahasa Omke Gams
▸ *.omkegamstl <kata>* — kembalikan kata Omke Gams ke kata semula
☢️ *.ragnamok <nomor>* — Spam nomor orang dengan stiker jomok`,
      lainnya: `▸ *.kontakowner* — kontak owner & lapor bug
▸ *.donasi* — dukung server & pengembangan bot (QRIS)
▸ *.sourcecode* — tautan source code bot`,
      rahasia: `▸ *.rawr* — easter egg (semua orang)`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run: (mctx) => HANDLERS[mctx.cmd](mctx),
    abortPrivate: taruhan.abortPrivate,
    abortGroup: taruhan.abortGroup,
    abortUser: taruhan.abortUser,
    abortAll: taruhan.abortAll,
    flush: taruhan.flush,
  }
}
