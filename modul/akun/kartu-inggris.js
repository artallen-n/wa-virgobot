// modul/akun/kartu-inggris.js — terjemahan isian kartu .profile untuk versi Inggris skin. Helper murni, bukan modul perintah.
// Hanya teks buatan bot yang diterjemahkan. Nama, bio, pajangan, medali, dan gender custom dibiarkan apa adanya.
const rupiah = (s) => s.replace(/Rp[\d.]+/g, (x) => x.replace(/\./g, ','))

const ATURAN = {
  Gender: ['Gender', (v) => ({ Cowok: 'Male', Cewek: 'Female' }[v] || v)],
  Role: ['Role', (v) => ({ Anggota: 'Member', Contoh: 'Sample' }[v] || v)],
  Wallet: ['Wallet', rupiah],
  'Streak Daily': ['Daily Streak', (v) => v.replace(/ hari$/, ' days')],
  'Main slot': ['Slot Spins', (v) => v.replace(/ kali$/, ' spins')],
  'Utang (bank)': ['Debt (bank)', rupiah],
  'Utang (pinjol)': ['Debt (loan app)', rupiah],
  'Utang (bank + pinjol)': ['Debt (bank + loan app)', rupiah],
  'Fumo RPG': ['Fumo RPG', (v) => v.replace(/ koin$/, ' coins')],
  Vasektomi: ['Vasectomy', (v) => (v === 'Sudah' ? 'Yes' : v)],
}

function terjemahkan(data) {
  return {
    ...data,
    nama: data.nama || 'User',
    info: data.info.map((it) => {
      const aturan = ATURAN[it.label]
      return aturan ? { ...it, label: aturan[0], nilai: aturan[1](String(it.nilai)) } : it
    }),
  }
}

module.exports = { terjemahkan }
