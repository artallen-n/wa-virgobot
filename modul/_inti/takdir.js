// modul/_inti/takdir.js — mesin inti, di-require langsung oleh virgobot.js (bukan modul perintah).
// core.X = fungsi/variabel milik file lain, dibaca saat dipakai.

module.exports = (core) => {
const VASEKTOMI_BONUS = 500000
const ORGAN_MAX = 5
const ORGAN_DEATH = 0.95 // bawaan lama: peluang meninggal (bertahan hidup 5%); nilai aktif lewat organPeluang()
const ORGAN_PRIZE = 50000000 // bawaan lama; nilai aktif lewat organHadiah()
const ORGAN_PELUANG_BAWAAN = 5 // persen bertahan hidup; bisa disetel lewat pengaturan.ini [takdir] jualorgan_peluang
const ORGAN_HADIAH_BAWAAN = 50000000 // rupiah hadiah kalau selamat; bisa disetel lewat pengaturan.ini [takdir] jualorgan_hadiah
const REVIVE_MAX = 3 // batas berapa kali satu pemain boleh dihidupkan lagi (hanya ritual yang BERHASIL dihitung); angkanya sengaja tidak pernah ditampilkan ke pemain
const REVIVE_BIAYA_BAWAAN = 70000000 // bawaan persembahan penuh; bisa disetel lewat pengaturan.ini [takdir] revive_biaya
// persembahan penuh dari wallet orang yang menghidupkan = ritual berhasil 100% (dibaca saat dipakai supaya selalu nilai setelan)
const reviveBiaya = () => { const v = Math.floor(Number(core.PENGATURAN?.v?.revive_biaya)); return Number.isFinite(v) && v > 0 ? v : REVIVE_BIAYA_BAWAAN }
// peluang bertahan hidup .jualorgan dalam persen 0-100 (dibaca saat dipakai supaya selalu nilai setelan)
const organPeluang = () => {
  const raw = core.PENGATURAN?.v?.jualorgan_peluang
  const v = Number(raw)
  return raw !== undefined && raw !== null && Number.isFinite(v) && v >= 0 && v <= 100 ? v : ORGAN_PELUANG_BAWAAN
}
// hadiah rupiah .jualorgan kalau selamat (dibaca saat dipakai)
const organHadiah = () => {
  const v = Math.floor(Number(core.PENGATURAN?.v?.jualorgan_hadiah))
  return Number.isFinite(v) && v > 0 ? v : ORGAN_HADIAH_BAWAAN
}
// ----- Vasektomi -----
function vasektomiExecute(key) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  if (j.sudahvasektomi) return { error: 'sudah' }
  j.sudahvasektomi = true
  rec.wallet = Math.min(core.WALLET_MAX, rec.wallet + VASEKTOMI_BONUS)
  core.userSave(); core.judolSave()
  return { balance: rec.wallet }
}
// ----- Jual organ -----
function organResolve(key) {
  const rec = core.userData[key]
  if (!rec) return { error: 'none' }
  if (core.PENGATURAN?.v?.jualorgan_aktif === false) return { error: 'tutup' }
  const j = core.judolEnsure(key)
  if (j.sudahmati) return { error: 'dead' }
  if (j.jualorgan >= ORGAN_MAX) return { error: 'habis' }
  j.jualorgan += 1
  if (Math.random() * 100 >= organPeluang()) {
    j.sudahmati = true
    core.judolSave()
    core.kerjaBatal?.(key)
    core.jimatHilang?.(key)
    return { dead: true }
  }
  const hadiah = organHadiah()
  j.organSelamat = Math.min(ORGAN_MAX, (j.organSelamat || 0) + 1)
  rec.wallet = Math.min(core.WALLET_MAX, rec.wallet + hadiah)
  core.userSave(); core.judolSave()
  return { dead: false, balance: rec.wallet, hadiah }
}
// ----- Revive -----
// Dilakukan ORANG LAIN (pembayar) terhadap pemain yang sudah meninggal (target, j.sudahmati === true).
// Persembahan `dana` dipotong dari wallet pembayar; peluang berhasil = min(dana, reviveBiaya()) / reviveBiaya() (0% bila tanpa dana).
// Dana selalu hangus, berhasil atau tidak. Hanya ritual yang berhasil menambah j.revive (hitungan batas REVIVE_MAX milik target).
// Sinkron (tanpa await) supaya dua ritual beruntun tidak bisa melewati batas atau memotong saldo dua kali.
const reviveDanaEfektif = (dana) => Math.max(0, Math.min(reviveBiaya(), Math.floor(Number(dana) || 0)))
const revivePeluang = (dana) => reviveDanaEfektif(dana) / reviveBiaya() // 0..1
const revivePersenTeks = (p) => String(Number((p * 100).toFixed(1))).replace('.', ',') // 0.375 -> "37,5"
// Pemeriksaan tanpa efek samping (dipakai sebelum menanyakan konfirmasi dan lagi saat konfirmasi dijalankan)
function reviveCek(payerKey, targetKey, dana) {
  const payer = core.userData[payerKey]
  const target = core.userData[targetKey]
  if (!payer || !target) return { error: 'none' }
  if (payerKey === targetKey) return { error: 'diri' }
  if (core.judolGet(payerKey)?.sudahmati) return { error: 'pembayarmati' } // arwah tidak bisa memimpin ritual
  const j = core.judolGet(targetKey)
  if (!j || !j.sudahmati) return { error: 'hidup' }
  if (j.revive >= REVIVE_MAX) return { error: 'habis' }
  if (payer.wallet < reviveDanaEfektif(dana)) return { error: 'saldo', saldo: payer.wallet }
  return { ok: true }
}
function reviveExecute(payerKey, targetKey, dana) {
  const cek = reviveCek(payerKey, targetKey, dana)
  if (!cek.ok) return cek
  const payer = core.userData[payerKey]
  const bayar = reviveDanaEfektif(dana)
  const peluang = revivePeluang(bayar)
  payer.wallet -= bayar // saldo diubah lebih dulu, baru hasil ditentukan (AGENTS §1 butir 12)
  const berhasil = peluang > 0 && Math.random() < peluang
  if (berhasil) {
    const j = core.judolGet(targetKey)
    j.revive += 1
    j.sudahmati = false
  }
  core.userSave(); core.judolSave()
  return { ok: true, berhasil, dana: bayar, peluang, saldo: payer.wallet }
}
// ----- Pendaftaran -----
function registerPlayer(from, d, gender) {
  core.userLoad()
  if (core.userFind(d.ids)) return { error: 'sudah' }
  if (d.nomor && core.userIndex.has(d.nomor)) return { error: 'nomor' }
  let key = from
  while (core.userData[key]) key += '_'
  const ids = [...new Set([key, d.nomor, ...d.ids].filter(Boolean))]
  core.userData[key] = { nama: d.nama, nomor: d.nomor, ids, gender, bio: '', wallet: core.START_WALLET, daftar: Date.now(), namaCustom: d.custom === true }
  for (const id of ids) if (!core.userIndex.has(id)) core.userIndex.set(id, key)
  core.userSave()
  return { key, rec: core.userData[key] }
}
function registerDone(rec) {
  return `✅ *Pendaftaran berhasil!*\n${core.THIN}\n📛 Username: ${rec.nama}\n⚧️ Gender: ${rec.gender}\n📱 Nomor: ${rec.nomor || 'tidak diketahui (tersembunyi)'}\n💰 Saldo awal: ${core.rp(rec.wallet)}\n${core.THIN}\nKetik *.profile* untuk melihat profilmu, *.wallet* untuk cek saldo.\n✏️ Atur bio profilmu dengan *.setbio <teks>* (contoh: .setbio Suka main slot).\n📛 Ganti nama atau gender dengan *.setnama <nama>* dan *.setgender*.`
}
// ----- Profil -----
// Role dihitung saat profil dilihat (tidak disimpan): owner / owner asli / owner sementara = Owner, sisanya Anggota
const playerIsOwner = (rec) => rec.ids.some((id) => core.OWNER_IDS.includes(id) || core.ownerAliasSet.has(id) || core.testOwnerSet.has(id) || core.testAliasSet.has(id))

return { VASEKTOMI_BONUS, ORGAN_MAX, ORGAN_DEATH, ORGAN_PRIZE, ORGAN_PELUANG_BAWAAN, ORGAN_HADIAH_BAWAAN, organPeluang, organHadiah, REVIVE_MAX, reviveBiaya, vasektomiExecute, organResolve, reviveExecute, reviveCek, reviveDanaEfektif, revivePeluang, revivePersenTeks, registerPlayer, registerDone, playerIsOwner }
}
