// modul/utilitas/index.js — alat kecil tanpa wallet dan tanpa data: .roll .choose .calc .time .hash .base64
// Murni: tidak membaca/menulis file, tidak butuh .daftar, tidak memakai pengaturan.ini. Semua orang boleh pakai.
// "direct": konteks lengkap (text, first, m, msg, reply, ...), galat ditangani di run() supaya pengguna selalu dapat balasan ramah.
// Fungsi/variabel inti diambil lewat api.core (log, THIN, rawArg, unwrapDoc, hasLink, loadConf, isAdminP, ...).
const crypto = require('crypto')
const { aliasTeks } = require('../_inti/alias')

// ===== Batas (sengaja tetap di kode: kecil, tidak perlu disetel owner; AGENTS.md §7.1 hanya untuk batas yang bisa disetel) =====
const ROLL_MAX_DADU = 20 // jumlah dadu sekali lempar
const ROLL_MAX_SISI = 1000
const ROLL_MAX_MOD = 100000
const CHOOSE_MAX_OPSI = 50
const CHOOSE_MAX_PANJANG = 2000 // total karakter semua opsi
const CALC_MAX_PANJANG = 200
const CALC_MAX_BERSARANG = 60
const HASH_MAX_PANJANG = 20000
const B64_MAX_ENCODE = 5000 // karakter teks
const B64_MAX_DECODE = 8000 // karakter base64

const WAJAH = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']
const acak = (a, b) => crypto.randomInt(a, b + 1) // a..b (inklusif), tidak bias seperti Math.random

// ===== .roll =====
// "" = 1d6 · "20" = 1d20 · "d20" · "2d6" · "3d10+5" · "d6-1". Spasi diabaikan.
function parseDadu(arg) {
  const t = String(arg || '').toLowerCase().replace(/\s+/g, '')
  let n = 1; let sisi = 6; let mod = 0
  if (t) {
    let mm = t.match(/^(\d{1,3})?d(\d{1,6})([+-]\d{1,8})?$/)
    if (mm) {
      n = mm[1] === undefined ? 1 : Number(mm[1]); sisi = Number(mm[2]); mod = mm[3] ? Number(mm[3]) : 0
    } else if ((mm = t.match(/^(\d{1,6})$/))) {
      sisi = Number(mm[1])
    } else return { error: 'format' }
  }
  if (n < 1 || n > ROLL_MAX_DADU) return { error: `Jumlah dadu 1 sampai ${ROLL_MAX_DADU}.` }
  if (sisi < 2 || sisi > ROLL_MAX_SISI) return { error: `Dadu punya 2 sampai ${ROLL_MAX_SISI} sisi.` }
  if (Math.abs(mod) > ROLL_MAX_MOD) return { error: `Modifier maksimal ±${ROLL_MAX_MOD}.` }
  return { n, sisi, mod }
}
function lempar({ n, sisi, mod }) {
  const rolls = Array.from({ length: n }, () => acak(1, sisi))
  const sum = rolls.reduce((a, b) => a + b, 0)
  return { rolls, sum, total: sum + mod }
}
const labelDadu = ({ n, sisi, mod }) => `${n}d${sisi}${mod ? (mod > 0 ? '+' : '-') + Math.abs(mod) : ''}`

// ===== .choose =====
const parsePilihan = (raw) => String(raw || '').split('|').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)

// ===== .calc =====
class CalcError extends Error {}
// Angka: titik atau koma = desimal. Pola yang tampak seperti pemisah ribuan (1.000 / 1,000) ditolak
// karena artinya ambigu (seribu atau satu koma nol); "0.125" tetap desimal.
function bacaAngka(raw) {
  if (/^[1-9]\d{0,2}([.,]\d{3})+$/.test(raw)) throw new CalcError(`Angka "${raw}" ambigu. Tulis tanpa pemisah ribuan (mis. 1000), dan pakai satu titik/koma untuk desimal (mis. 1.5).`)
  const t = raw.replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) throw new CalcError(`Angka tidak valid: "${raw}".`)
  const v = Number(t)
  if (!Number.isFinite(v)) throw new CalcError('Angka terlalu besar.')
  return v
}
const OPERATOR = { '+': '+', '-': '-', '−': '-', '*': '*', '×': '*', x: '*', X: '*', '/': '/', '÷': '/', ':': '/', '^': '^', '%': '%', '(': '(', ')': ')' }
function tokenisasi(s) {
  const tok = []
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) { i++; continue }
    if (/[0-9.,]/.test(ch)) {
      let j = i
      while (j < s.length && /[0-9.,]/.test(s[j])) j++
      tok.push({ t: 'num', v: bacaAngka(s.slice(i, j)) })
      i = j
      continue
    }
    if (ch === '*' && s[i + 1] === '*') { tok.push({ t: '^' }); i += 2; continue }
    const op = Object.prototype.hasOwnProperty.call(OPERATOR, ch) ? OPERATOR[ch] : null
    if (!op) throw new CalcError(`Karakter tidak didukung: "${[...s.slice(i)][0]}". Yang bisa: angka, + - * / ^ % dan tanda kurung.`)
    tok.push({ t: op })
    i++
  }
  return tok
}
// Penghitung rekursif (tanpa eval): ekspresi → suku → unary → pangkat → primer. ^ menyambung ke kanan, -2^2 = -4.
function hitung(src) {
  const s = String(src || '').trim()
  if (!s) throw new CalcError('Ekspresi kosong.')
  if (s.length > CALC_MAX_PANJANG) throw new CalcError(`Ekspresi terlalu panjang (maksimal ${CALC_MAX_PANJANG} karakter).`)
  const tok = tokenisasi(s)
  let p = 0
  let depth = 0
  const peek = () => tok[p]
  const eat = () => tok[p++]
  const fin = (v) => {
    if (!Number.isFinite(v)) throw new CalcError('Hasil terlalu besar atau tidak terdefinisi.')
    return v
  }
  function expr() {
    let v = term()
    while (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = eat().t
      const r = term()
      v = fin(op === '+' ? v + r : v - r)
    }
    return v
  }
  function term() {
    let v = unary()
    while (peek() && (peek().t === '*' || peek().t === '/' || peek().t === '%')) {
      const op = eat().t
      const r = unary()
      if (op === '*') v = fin(v * r)
      else if (r === 0) throw new CalcError(op === '/' ? 'Tidak bisa dibagi nol.' : 'Sisa bagi dengan nol tidak terdefinisi.')
      else v = fin(op === '/' ? v / r : v % r)
    }
    return v
  }
  function unary() {
    const k = peek()
    if (k && (k.t === '-' || k.t === '+')) {
      eat()
      if (++depth > CALC_MAX_BERSARANG) throw new CalcError('Terlalu banyak tanda bersarang.')
      const v = unary()
      depth--
      return k.t === '-' ? -v : v
    }
    return power()
  }
  function power() {
    const base = primary()
    if (peek() && peek().t === '^') {
      eat()
      if (++depth > CALC_MAX_BERSARANG) throw new CalcError('Terlalu banyak tanda bersarang.')
      const ex = unary()
      depth--
      return fin(Math.pow(base, ex))
    }
    return base
  }
  function primary() {
    const k = eat()
    if (!k) throw new CalcError('Ekspresi belum lengkap.')
    if (k.t === 'num') return k.v
    if (k.t === '(') {
      if (++depth > CALC_MAX_BERSARANG) throw new CalcError('Terlalu banyak tanda kurung bersarang.')
      const v = expr()
      if (!peek() || peek().t !== ')') throw new CalcError('Tanda kurung ( belum ditutup.')
      eat()
      depth--
      return v
    }
    if (k.t === ')') throw new CalcError('Tanda kurung ) tidak berpasangan.')
    throw new CalcError(`Operator ${k.t} di tempat yang salah.`)
  }
  const v = expr()
  if (p < tok.length) {
    const k = tok[p]
    if (k.t === ')') throw new CalcError('Tanda kurung ) tidak berpasangan.')
    throw new CalcError('Ekspresi tidak valid. Ada angka atau kurung tanpa operator di antaranya (mis. tulis 2*(3+4), bukan 2(3+4)).')
  }
  return v
}
// Rapikan hasil: buang sisa desimal floating point (0.1+0.2), pemisah ribuan titik dan desimal koma (gaya Indonesia).
function formatAngka(v) {
  if (Object.is(v, -0)) v = 0
  const r = Number(v.toPrecision(15))
  const a = Math.abs(r)
  if (a !== 0 && (a >= 1e15 || a < 1e-9)) return r.toExponential()
  const [int, dec = ''] = Math.abs(r).toFixed(10).replace(/0+$/, '').replace(/\.$/, '').split('.')
  const out = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? `,${dec}` : '')
  return (r < 0 ? '-' : '') + out
}

// ===== .time =====
const ZONA = [['WIB', 'Asia/Jakarta'], ['WITA', 'Asia/Makassar'], ['WIT', 'Asia/Jayapura'], ['UTC', 'UTC']]
function waktuZona(d, tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('id-ID', {
    timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value]))
  return { tanggal: `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`, jam: `${parts.hour}:${parts.minute}:${parts.second}` }
}
// Tanggal ditulis per zona hanya kalau beda dari WIB (mis. pukul 23.00 WIB sudah besok di WIT).
function teksWaktu(d, THIN) {
  const wib = waktuZona(d, ZONA[0][1])
  const baris = ZONA.map(([nama, tz]) => {
    const w = waktuZona(d, tz)
    return `${nama.padEnd(4, ' ')} ${w.jam}${w.tanggal !== wib.tanggal ? ` (${w.tanggal})` : ''}`
  })
  return `🕒 *WAKTU SEKARANG*\n${THIN}\n📅 ${wib.tanggal}\n${baris.join('\n')}`
}

// ===== .hash =====
const ALGO_HASH = [['MD5', 'md5'], ['SHA-1', 'sha1'], ['SHA-256', 'sha256'], ['SHA-512', 'sha512']]
const hashTeks = (teks) => ALGO_HASH.map(([nama, algo]) => [nama, crypto.createHash(algo).update(teks, 'utf8').digest('hex')])

// ===== .base64 =====
const encodeB64 = (teks) => Buffer.from(teks, 'utf8').toString('base64')
// Menerima base64 biasa dan base64url, spasi/baris baru diabaikan, padding "=" boleh hilang. Hasil harus teks UTF-8 yang sah.
function decodeB64(src) {
  const t = String(src || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(t)) throw new Error('Isinya bukan Base64 yang valid.')
  const isi = t.replace(/=+$/, '')
  const pad = t.length - isi.length
  if (isi.length % 4 === 1 || (pad && (isi.length + pad) % 4 !== 0)) throw new Error('Panjang Base64 tidak valid (mungkin terpotong).')
  const buf = Buffer.from(isi, 'base64')
  let teks
  try { teks = new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { throw new Error('Hasil decode bukan teks UTF-8 (mungkin data biner/gambar).') }
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(teks)) throw new Error('Hasil decode tampak seperti data biner, bukan teks.')
  return teks
}

module.exports = (api) => {
  const core = api.core
  const THIN = api.THIN

  // Teks sumber: setelah perintah (baris baru tetap utuh), atau isi pesan yang di-reply.
  const teksKutipan = (c) => {
    const qm = core.unwrapDoc(c.m?.extendedTextMessage?.contextInfo?.quotedMessage)
    return String(qm?.conversation || qm?.extendedTextMessage?.text || qm?.imageMessage?.caption || qm?.videoMessage?.caption || '')
  }

  // Hasil .base64 decode adalah teks buatan pengirim yang tidak ikut terperiksa .antilink (yang diperiksa hanya pesan masuk, isinya base64).
  // Sama seperti .qrscan: di grup dengan .antilink aktif, hasil berisi link tidak ditampilkan (owner dan admin dikecualikan).
  async function linkDitolak(c, teks) {
    if (!c.isGroup || !(core.loadConf().antiLink || []).includes(c.jid) || !core.hasLink(teks)) return false
    let boleh = c.isOwner
    if (!boleh) {
      try { boleh = core.isAdminP(core.findParticipant(await core.getMeta(c.sock, c.jid), core.senderIds(c.msg))) }
      catch (e) { core.log(`⚠️ .base64: cek admin gagal (${String(e.message).split('\n')[0]}), dianggap bukan admin`) }
    }
    if (boleh) return false
    core.log(`🔗 .base64: hasil decode berupa link ditolak karena antilink aktif di ${c.jid}`)
    return true
  }

  async function cmd_roll(c) {
    const r = parseDadu(c.arg)
    if (r.error === 'format') {
      return c.reply(`🎲 *LEMPAR DADU*\n${THIN}\n*.roll* — 1 dadu 6 sisi\n*.roll 20* atau *.roll d20* — 1 dadu 20 sisi\n*.roll 2d6* — 2 dadu 6 sisi (dijumlah)\n*.roll 3d10+5* — dengan modifier (+/-)\n\nMaksimal ${ROLL_MAX_DADU} dadu, ${ROLL_MAX_SISI} sisi.`)
    }
    if (r.error) return c.reply(`❌ ${r.error}`)
    const h = lempar(r)
    const baris = [`🎲 *LEMPAR DADU* — ${labelDadu(r)}`, THIN]
    if (r.n === 1 && !r.mod) {
      baris.push(`Hasil: *${h.rolls[0]}*${r.sisi === 6 ? ` ${WAJAH[h.rolls[0] - 1]}` : ''}`)
    } else {
      baris.push(`Lemparan: ${h.rolls.join(', ')}`)
      if (r.n > 1) baris.push(`Jumlah: ${h.sum}`)
      if (r.mod) baris.push(`Modifier: ${r.mod > 0 ? '+' : '-'}${Math.abs(r.mod)}`)
      baris.push(`Total: *${h.total}*`)
    }
    return c.reply(baris.join('\n'))
  }

  async function cmd_choose(c) {
    const raw = core.rawArg(c.text, c.first)
    const usage = `🎯 *PILIH ACAK*\n${THIN}\nGunakan: *.choose opsi 1|opsi 2|opsi 3*\nPisahkan pilihan dengan tanda | (minimal 2). Contoh: *.choose makan nasi|makan mie|puasa*`
    if (!raw) return c.reply(usage)
    if (raw.length > CHOOSE_MAX_PANJANG) return c.reply(`❌ Terlalu panjang (maksimal ${CHOOSE_MAX_PANJANG} karakter).`)
    const opsi = parsePilihan(raw)
    if (opsi.length < 2) return c.reply(usage)
    if (opsi.length > CHOOSE_MAX_OPSI) return c.reply(`❌ Maksimal ${CHOOSE_MAX_OPSI} pilihan.`)
    const dipilih = opsi[acak(0, opsi.length - 1)]
    return c.reply(`🎯 *PILIH ACAK*\n${THIN}\nDari ${opsi.length} pilihan, aku pilih:\n*${dipilih}*`)
  }

  async function cmd_calc(c) {
    const raw = core.rawArg(c.text, c.first)
    if (!raw) {
      return c.reply(`🧮 *KALKULATOR*\n${THIN}\nGunakan: *.calc <ekspresi>*\nContoh: *.calc (12+8)*3/4*\n\nOperator: + − * / ^ (pangkat) % (sisa bagi) dan tanda kurung. *x* atau *×* = kali, *:* atau *÷* = bagi.\nDesimal pakai titik atau koma (1.5 / 1,5), tanpa pemisah ribuan.`)
    }
    try {
      const v = hitung(raw)
      const tampil = raw.replace(/\s+/g, ' ')
      return c.reply(`🧮 *KALKULATOR*\n${THIN}\n${tampil}\n= *${formatAngka(v)}*`)
    } catch (e) {
      if (e instanceof CalcError) return c.reply(`❌ ${e.message}`)
      throw e
    }
  }

  async function cmd_time(c) {
    return c.reply(teksWaktu(new Date(), THIN))
  }

  async function cmd_hash(c) {
    const teks = core.rawArg(c.text, c.first) || teksKutipan(c).trim()
    if (!teks) return c.reply(`🔐 *HASH*\n${THIN}\nGunakan: *.hash <teks>* atau balas pesan teks dengan *.hash*\nHasil: MD5, SHA-1, SHA-256, SHA-512 (hex).`)
    if (teks.length > HASH_MAX_PANJANG) return c.reply(`❌ Teks terlalu panjang (maksimal ${HASH_MAX_PANJANG} karakter, teksmu ${teks.length}).`)
    const baris = hashTeks(teks).map(([nama, hex]) => `*${nama}*\n\`${hex}\``)
    return c.reply(`🔐 *HASH*\n${THIN}\nTeks: ${teks.length} karakter (${Buffer.byteLength(teks, 'utf8')} byte, UTF-8)\n\n${baris.join('\n')}`)
  }

  async function cmd_base64(c) {
    const raw = core.rawArg(c.text, c.first)
    const mm = raw.match(/^(encode|decode)(?:\s+([\s\S]*))?$/i)
    const usage = `🔤 *BASE64*\n${THIN}\n*.base64 encode <teks>* — teks jadi Base64\n*.base64 decode <base64>* — Base64 jadi teks\nBisa juga balas pesan teks: *.base64 encode* / *.base64 decode*`
    if (!mm) return c.reply(usage)
    const mode = mm[1].toLowerCase()
    const isi = (mm[2] || '').trim() || teksKutipan(c).trim()
    if (!isi) return c.reply(usage)
    if (mode === 'encode') {
      if (isi.length > B64_MAX_ENCODE) return c.reply(`❌ Teks terlalu panjang untuk di-encode (maksimal ${B64_MAX_ENCODE} karakter, teksmu ${isi.length}).`)
      return c.reply(`🔤 *BASE64 ENCODE*\n${THIN}\n${encodeB64(isi)}`)
    }
    if (isi.length > B64_MAX_DECODE) return c.reply(`❌ Base64 terlalu panjang untuk di-decode (maksimal ${B64_MAX_DECODE} karakter, milikmu ${isi.length}).`)
    let teks
    try { teks = decodeB64(isi) } catch (e) { return c.reply(`❌ ${e.message}`) }
    if (!teks) return c.reply('❌ Hasil decode kosong.')
    if (await linkDitolak(c, teks)) return c.reply('🔗 Hasil decode berisi link, tidak ditampilkan karena anti link aktif di grup ini.')
    return c.reply(`🔤 *BASE64 DECODE*\n${THIN}\n${teks}`)
  }

  const HANDLERS = {
    '.roll': cmd_roll,
    '.choose': cmd_choose,
    '.calc': cmd_calc,
    '.time': cmd_time,
    '.hash': cmd_hash,
    '.base64': cmd_base64,
  }

  async function run(c) {
    try { return await HANDLERS[c.cmd](c) } catch (e) {
      core.log(`❌ ${c.cmd} gagal: ${String(e.message).split('\n')[0]}`)
      return c.reply('❌ Terjadi kesalahan, coba lagi sebentar lagi.').catch(() => {})
    }
  }

  return {
    name: 'utilitas',
    menuOrder: 40,
    menus: {
      hiburan: `▸ *.roll [NdS+K]* (alias ${aliasTeks('.roll', { tebal: true, pemisah: ' / ' })}) — lempar dadu, mis. *.roll 2d6*, *.roll d20+3*
▸ *.choose a|b|c* (alias ${aliasTeks('.choose', { tebal: true, pemisah: ' / ' })}) — pilih salah satu secara acak`,
      lainnya: `▸ *.time* (alias ${aliasTeks('.time', { tebal: true, pemisah: ' / ' })}) — tanggal dan jam sekarang (WIB/WITA/WIT/UTC)
▸ *.calc <ekspresi>* (alias ${aliasTeks('.calc', { tebal: true, pemisah: ' / ' })}) — hitung aritmatika: + - * / ^ % dan kurung
▸ *.hash <teks>* — hash MD5, SHA-1, SHA-256, SHA-512 (bisa balas teks)
▸ *.base64 encode|decode <teks>* (alias ${aliasTeks('.base64', { tebal: true, pemisah: ' / ' })}) — teks ke/dari Base64`,
    },
    direct: true,
    cmds: Object.keys(HANDLERS),
    run,
    _sim: { parseDadu, lempar, labelDadu, parsePilihan, hitung, formatAngka, CalcError, teksWaktu, hashTeks, encodeB64, decodeB64 },
  }
}
