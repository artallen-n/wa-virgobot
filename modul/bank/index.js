// modul/bank/index.js — bank: tabungan, deposito berjangka, dan pinjaman bank. Data & mesin di _inti/bank.js.
module.exports = (api) => {
const core = api.core

const SUB = {
  info: 'info', cek: 'info', status: 'info',
  simpan: 'simpan', setor: 'simpan', nabung: 'simpan',
  tarik: 'tarik', withdraw: 'tarik',
  deposito: 'deposito', depo: 'deposito',
  cair: 'cair', tarikdeposito: 'cair',
  pinjam: 'pinjam', kredit: 'pinjam',
  bayar: 'bayar', angsur: 'bayar',
}

async function cmdBank(c) {
  const {
    BANK_DEPOSITO_BLOKIR_HARI, BANK_DEPOSITO_BUNGA, BANK_DEPOSITO_DENDA, BANK_DEPOSITO_MAX, BANK_DEPOSITO_MIN,
    BANK_DEPOSITO_TENOR, BANK_PINJAMAN_ADMIN, BANK_PINJAMAN_BUNGA, BANK_PINJAMAN_LIMITS, BANK_PINJAMAN_MAX_HARI,
    BANK_PINJAMAN_MIN, BANK_PINJAMAN_TEMPO_HARI, BANK_TABUNGAN_MAX, BANK_TABUNGAN_MIN, DEAD_TEXT, NEED_DAFTAR, THIN,
    WALLET_MAX, bankDur, bankInfoText, bankLevelText, bankOf, bankPersen, bankSettle, bankTail,
    judolEnsure, log, parseAmount, pinjolSettle, pinjolTail, playerSelf, rp,
  } = core
  const { arg, reply } = c
  const me = await playerSelf(c)
  if (!me.key) return reply(NEED_DAFTAR)
  const prPinjol = pinjolSettle(me.key)
  const prBank = bankSettle(me.key)
  const tail = bankTail(prBank) + pinjolTail(prPinjol)
  const toks = arg.trim().split(/\s+/).filter(Boolean)
  const sub = SUB[(toks[0] || 'info').toLowerCase()]
  if (!sub || sub === 'info') return reply(bankInfoText(me.key) + tail)
  const tok1 = (toks[1] || '').toLowerCase()

  if (sub === 'simpan') {
    let amount
    if (tok1 === 'all') {
      const b = bankOf(judolEnsure(me.key))
      const room = BANK_TABUNGAN_MAX - b.tabungan
      if (room <= 0) return reply(`❌ Tabungan sudah mencapai batas ${rp(BANK_TABUNGAN_MAX)}.` + tail)
      amount = Math.min(me.rec.wallet, room)
      if (amount < BANK_TABUNGAN_MIN) return reply(`❌ Saldo tidak cukup untuk setor tabungan (minimal ${rp(BANK_TABUNGAN_MIN)}).` + tail)
    } else {
      amount = parseAmount(tok1)
      if (!amount) return reply(bankInfoText(me.key) + tail)
    }
    const r = core.bankSimpan(me.key, amount)
    if (r.error === 'dead') return reply(DEAD_TEXT.bank + tail)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'min') return reply(`❌ Setoran tabungan minimal ${rp(BANK_TABUNGAN_MIN)}.` + tail)
    if (r.error === 'saldo') return reply(`❌ Saldo tidak cukup. Saldo wallet kamu ${rp(r.balance)}.` + tail)
    if (r.error === 'penuh') return reply(`❌ Tabungan sudah mencapai batas ${rp(BANK_TABUNGAN_MAX)}.` + tail)
    if (r.error === 'batas') return reply(`❌ Melebihi batas tabungan ${rp(BANK_TABUNGAN_MAX)}. Sisa ruang tabungan ${rp(r.sisa)}.` + tail)
    log(`🏦 .bank simpan ${me.key} +${r.amount}`)
    return reply(`🏦 *TABUNGAN*\n${THIN}\nSetor: ${rp(r.amount)}\nSaldo tabungan: *${rp(r.tabungan)}* / ${rp(BANK_TABUNGAN_MAX)}\nBunga: ${bankPersen(core.BANK_TABUNGAN_BUNGA)}/hari\n💰 Saldo wallet: ${rp(r.balance)}` + tail)
  }

  if (sub === 'tarik') {
    const req = tok1 === 'all' ? 'all' : parseAmount(tok1)
    if (!req) return reply(bankInfoText(me.key) + tail)
    const r = core.bankTarik(me.key, req)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'kosong') return reply('ℹ️ Tabunganmu kosong.' + tail)
    if (r.error === 'lebih') return reply(`❌ Saldo tabungan tidak cukup. Tabungan kamu ${rp(r.tabungan)}.` + tail)
    if (r.error === 'min') return reply('❌ Jumlah penarikan tidak valid.' + tail)
    if (r.error === 'wallet') return reply(`❌ Wallet sudah penuh (maks ${rp(WALLET_MAX)}). Kosongkan sedikit dulu sebelum menarik tabungan.` + tail)
    log(`🏦 .bank tarik ${me.key} -${r.amount}`)
    return reply(`🏦 *TARIK TABUNGAN*\n${THIN}\nDitarik: ${rp(r.amount)}\nSaldo tabungan: *${rp(r.tabungan)}* / ${rp(BANK_TABUNGAN_MAX)}\n💰 Saldo wallet: ${rp(r.balance)}` + tail)
  }

  if (sub === 'deposito') {
    let amount
    if (tok1 === 'all') amount = Math.min(me.rec.wallet, BANK_DEPOSITO_MAX)
    else amount = parseAmount(tok1)
    if (!amount) return reply(bankInfoText(me.key) + tail)
    const tenorTok = (toks[2] || '30').toLowerCase()
    if (!/^\d+$/.test(tenorTok)) return reply(`❌ Tenor deposito tidak valid. Pilih ${BANK_DEPOSITO_TENOR.join(' atau ')} hari.` + tail)
    const tenor = Number(tenorTok)
    const r = core.bankDepositoBuka(me.key, amount, tenor)
    if (r.error === 'dead') return reply(DEAD_TEXT.bank + tail)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'blokir') return reply(`⛔ Deposito diblokir ${bankDur(r.sisa)} lagi karena pernah dicairkan lebih awal.` + tail)
    if (r.error === 'tenor') return reply(`❌ Tenor deposito tidak valid. Pilih ${BANK_DEPOSITO_TENOR.join(' atau ')} hari.` + tail)
    if (r.error === 'ada') return reply(`❌ Masih ada deposito aktif (${rp(r.deposito.jumlah)}, ${r.deposito.tenor} hari). Cairkan dulu (bisa lebih awal dengan *.bank cair paksa*).` + tail)
    if (r.error === 'min') return reply(`❌ Deposito minimal ${rp(BANK_DEPOSITO_MIN)}.` + tail)
    if (r.error === 'maks') return reply(`❌ Maksimal satu deposito ${rp(BANK_DEPOSITO_MAX)}.` + tail)
    if (r.error === 'saldo') return reply(`❌ Saldo tidak cukup. Saldo wallet kamu ${rp(r.balance)}.` + tail)
    log(`🏦 .bank deposito ${me.key} ${r.amount} ${r.tenor} hari`)
    return reply(
      `🏦 *DEPOSITO DIBUKA*\n${THIN}\n` +
      `Deposito: ${rp(r.amount)}\nTenor: ${r.tenor} hari (uang terkunci)\n` +
      `Bunga: ${rp(r.bunga)} (${bankPersen(BANK_DEPOSITO_BUNGA[r.tenor])} selama tenor)\n` +
      `Total saat cair: *${rp(r.total)}*\n⏰ Jatuh tempo: ${bankDur(r.jatuhTempo - Date.now())} lagi\n` +
      `Cair lebih awal bisa dengan *.bank cair paksa* (bunga hangus, denda ${bankPersen(BANK_DEPOSITO_DENDA)} dari pokok, deposito diblokir ${BANK_DEPOSITO_BLOKIR_HARI} hari).\n` +
      `Cairkan dengan *.bank cair* setelah jatuh tempo.\n💰 Saldo wallet: ${rp(r.balance)}` + tail
    )
  }

  if (sub === 'cair') {
    const paksa = tok1 === 'paksa'
    const r = core.bankDepositoCair(me.key, paksa)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'kosong') return reply('ℹ️ Kamu tidak punya deposito aktif.' + tail)
    if (r.error === 'kunci') {
      return reply(`🔒 Deposito belum jatuh tempo. Bisa dicairkan ${bankDur(r.sisa)} lagi.\n` +
        `Atau cairkan lebih awal dengan *.bank cair paksa*: bunga hangus, denda ${rp(r.denda)} (${bankPersen(BANK_DEPOSITO_DENDA)} dari pokok), deposito diblokir ${BANK_DEPOSITO_BLOKIR_HARI} hari.` + tail)
    }
    if (r.error === 'wallet') return reply(`❌ Wallet sudah penuh (maks ${rp(WALLET_MAX)}). Kosongkan sedikit dulu; deposito tetap tersimpan.` + tail)
    if (r.dini) {
      log(`🏦 .bank cair paksa ${me.key} +${r.total} (pokok ${r.jumlah}, denda ${r.denda}, blokir ${BANK_DEPOSITO_BLOKIR_HARI} hari)`)
      return reply(
        `🏦 *DEPOSITO CAIR PAKSA*\n${THIN}\n` +
        `Pokok: ${rp(r.jumlah)}\nBunga: hangus\nDenda ${bankPersen(BANK_DEPOSITO_DENDA)}: -${rp(r.denda)}\nMasuk wallet: *${rp(r.total)}*\n` +
        `⛔ Deposito diblokir ${BANK_DEPOSITO_BLOKIR_HARI} hari (bisa buka lagi ${bankDur(r.blokirSampai - Date.now())} lagi).\n` +
        `💰 Saldo wallet: ${rp(r.balance)}` + tail
      )
    }
    log(`🏦 .bank cair ${me.key} +${r.total} (pokok ${r.jumlah}, bunga ${r.bunga})`)
    return reply(
      `🏦 *DEPOSITO CAIR*\n${THIN}\n` +
      `Pokok: ${rp(r.jumlah)}\nBunga: +${rp(r.bunga)}\nMasuk wallet: *${rp(r.total)}*\n` +
      `💰 Saldo wallet: ${rp(r.balance)}` + tail
    )
  }

  if (sub === 'pinjam') {
    let amount
    if (tok1 === 'all') {
      const pj = bankOf(judolEnsure(me.key)).pinjaman
      amount = BANK_PINJAMAN_LIMITS[pj.level - 1]
    } else amount = parseAmount(tok1)
    if (!amount) return reply(bankInfoText(me.key) + tail)
    const r = core.bankLoanAmbil(me.key, amount)
    if (r.error === 'dead') return reply(DEAD_TEXT.bank + tail)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'aktif') return reply(`❌ Masih ada pinjaman bank aktif${r.q?.st?.aktif ? ` (tagihan ${rp(r.q.st.tagihan)})` : ''}. Lunasi dulu dengan *.bank bayar <jumlah/all>*.` + tail)
    if (r.error === 'min') return reply(`❌ Pinjaman bank minimal ${rp(BANK_PINJAMAN_MIN)}.` + tail)
    if (r.error === 'limit') return reply(`❌ Melebihi limit pinjaman bank kamu (${rp(r.q.limit)}).` + tail)
    if (r.error === 'wallet') return reply(`❌ Wallet sudah penuh (maks ${rp(WALLET_MAX)}). Kosongkan sedikit dulu.` + tail)
    log(`🏦 .bank pinjam ${me.key} ${amount} -> cair ${r.cair}`)
    return reply(
      `🏦 *PINJAMAN BANK CAIR*\n${THIN}\n` +
      `Pinjaman: ${rp(amount)}\nBiaya admin ${bankPersen(BANK_PINJAMAN_ADMIN)}: -${rp(r.admin)}\nMasuk wallet: *${rp(r.cair)}*\n` +
      `Bunga: ${bankPersen(BANK_PINJAMAN_BUNGA)}/hari dari pokok (maksimal ${BANK_PINJAMAN_MAX_HARI} hari)\n` +
      `Jatuh tempo: ${BANK_PINJAMAN_TEMPO_HARI} hari\nTagihan kalau lunas tepat waktu: *${rp(r.tagihanJatuhTempo)}*\n` +
      `✅ Bank resmi: tanpa penagih, tanpa blokir transfer.\n💰 Saldo: ${rp(r.balance)}\n${THIN}\n` +
      `Bayar dengan *.bank bayar <jumlah/all>*` + tail
    )
  }

  if (sub === 'bayar') {
    const req = tok1 === 'all' ? 'all' : parseAmount(tok1)
    if (!req) return reply(bankInfoText(me.key) + tail)
    const r = core.bankLoanBayar(me.key, req)
    if (r.error === 'dead') return reply(DEAD_TEXT.bank + tail)
    if (r.error === 'none') return reply(NEED_DAFTAR)
    if (r.error === 'kosong') return reply('✅ Kamu tidak punya pinjaman bank.' + tail)
    if (r.error === 'saldo0') return reply(`❌ Walletmu kosong, tidak ada yang bisa dibayarkan. Tagihan ${rp(r.st.tagihan)}.` + tail)
    if (r.error === 'saldo') return reply(`❌ Saldo tidak cukup. Saldo kamu ${rp(r.balance)}, tagihan ${rp(r.st.tagihan)}.` + tail)
    log(`🏦 .bank bayar ${me.key} ${r.pay}${r.lunas ? ' (lunas)' : ''}`)
    if (r.lunas) {
      return reply(`✅ *PINJAMAN BANK LUNAS*\n${THIN}\nDibayar: ${rp(r.pay)}\n${bankLevelText(r.lunas)}\n💰 Saldo: ${rp(r.balance)}` + tail)
    }
    return reply(
      `✅ *PEMBAYARAN PINJAMAN BANK*\n${THIN}\nDibayar: ${rp(r.pay)}\nSisa tagihan: *${rp(r.sisa)}*\n` +
      `${r.st.telat ? '⏰ Masih lewat jatuh tempo, bunga tetap berjalan.' : `⏰ Jatuh tempo: ${bankDur(r.st.jatuhTempo - Date.now())} lagi`}\n` +
      `💰 Saldo: ${rp(r.balance)}` + tail
    )
  }
}

const HANDLERS = { '.bank': cmdBank }

return {
  name: 'bank',
  menuOrder: 3,
  menus: {
    ekonomi: (cf) => `_Bank_ (perlu .daftar)
▸ *.bank* — cek tabungan, deposito & pinjaman bank
▸ *.bank simpan <jumlah|all>* — setor tabungan, bunga ${core.bankPersen(core.BANK_TABUNGAN_BUNGA)}/hari, batas ${core.rp(core.BANK_TABUNGAN_MAX)} (aman dari .copet)
▸ *.bank tarik <jumlah|all>* — tarik tabungan
▸ *.bank deposito <jumlah> [7|30]* — deposito terkunci (maks ${core.rp(core.BANK_DEPOSITO_MAX)}), bunga lebih tinggi (${core.bankPersen(core.BANK_DEPOSITO_BUNGA[7])} / ${core.bankPersen(core.BANK_DEPOSITO_BUNGA[30])})
▸ *.bank cair* — cairkan deposito yang sudah jatuh tempo
▸ *.bank cair paksa* — cairkan lebih awal: bunga hangus, denda ${core.bankPersen(core.BANK_DEPOSITO_DENDA)} pokok, deposito diblokir ${core.BANK_DEPOSITO_BLOKIR_HARI} hari
▸ *.bank pinjam <jumlah|all>* — pinjaman bank, admin ${core.bankPersen(core.BANK_PINJAMAN_ADMIN)}, bunga ${core.bankPersen(core.BANK_PINJAMAN_BUNGA)}/hari, tempo ${core.BANK_PINJAMAN_TEMPO_HARI} hari
▸ *.bank bayar <jumlah|all>* — bayar pinjaman bank`,
  },
  cmds: Object.keys(HANDLERS),
  run: (c) => HANDLERS[c.cmd](c),
}
}
