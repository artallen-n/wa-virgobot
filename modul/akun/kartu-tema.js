// modul/akun/kartu-tema.js — tema skin .profile yang memakai tata letak kartu.js (Kasino & Undead). Bukan modul perintah.
// Semua hiasan digambar sendiri sebagai SVG, diletakkan di tepi/pojok supaya tidak menutupi teks.

// ----- bentuk kartu remi & chip -----
const BENTUK = {
  sekop: 'M12 2C9 7 3 9 3 14a4.5 4.5 0 0 0 8 2.8L9.5 22h5L13 16.8A4.5 4.5 0 0 0 21 14c0-5-6-7-9-12z',
  hati: 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1a5 5 0 0 1 10 1c0 4-3 7-10 13z',
  wajik: 'M12 2L20 12L12 22L4 12z',
  keriting: 'M12 2a4.5 4.5 0 0 1 3.6 7.200A4.500 4.500 0 1 1 13.2 16L14.500 22h-5L10.800 16A4.500 4.500 0 1 1 8.400 9.200A4.500 4.500 0 0 1 12 2z',
}
const simbol = (nama, x, y, ukuran, warna, opacity = 1) =>
  `<path transform="translate(${x} ${y}) scale(${ukuran / 24})" d="${BENTUK[nama]}" fill="${warna}" opacity="${opacity}"/>`
const chipJudi = (x, y, r, warna) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${warna}"/><circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="none" stroke="#FFFFFF" stroke-width="${r * 0.28}" stroke-dasharray="${r * 0.43} ${r * 0.43}"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${warna}" stroke="#F5C542" stroke-width="${r * 0.09}"/>`

// Lampu-lampu marquee di bingkai luar kartu
const lampu = () => {
  const titik = []
  for (let x = 80; x <= 1520; x += 48) titik.push([x, 20], [x, 880])
  for (let y = 68; y <= 832; y += 48) titik.push([20, y], [1580, y])
  return titik.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="13" fill="#FFD76A" opacity="0.18"/><circle cx="${x}" cy="${y}" r="7" fill="${i % 2 ? '#FFF3C4' : '#F5C542'}"/>`).join('')
}

const kasino = {
  warna: {
    latarA: '#4A0712', latarB: '#8E1426', kiri: '#08301F', kanan: '#0C4A2F', lembut: '#08331F',
    garis: '#2F7A55', utama: '#F5C542', redup: '#B9DCC6', tinta: '#FFF8E1', bayang: '#3F8A64',
  },
  diAtasUtama: '#4A0712',
  pil: ['#8E1426', '#FFFFFF'],
  efek: () => `${lampu()}<rect x="40" y="40" width="1520" height="820" rx="40" fill="none" stroke="#F5C542" stroke-width="5"/>
<g clip-path="url(#kartu)">
${simbol('sekop', 40, 500, 200, '#000000', 0.14)}${simbol('wajik', 300, 650, 230, '#000000', 0.12)}
${simbol('hati', 1390, 250, 230, '#000000', 0.12)}${simbol('keriting', 880, 620, 260, '#000000', 0.08)}
${simbol('sekop', 1370, 62, 30, '#FFF8E1')}${simbol('hati', 1408, 62, 30, '#FF5A6E')}${simbol('keriting', 1446, 62, 30, '#FFF8E1')}${simbol('wajik', 1484, 62, 30, '#FF5A6E')}
</g>${chipJudi(1536, 842, 50, '#B3202A')}${chipJudi(1466, 860, 36, '#1F4FA8')}${chipJudi(54, 846, 40, '#111111')}`,
  bingkai: () => '<circle cx="270" cy="340" r="166" fill="none" stroke="#B3202A" stroke-width="16"/><circle cx="270" cy="340" r="166" fill="none" stroke="#FFF8E1" stroke-width="16" stroke-dasharray="32.6 54.3"/><circle cx="270" cy="340" r="154" fill="none" stroke="#F5C542" stroke-width="4"/>',
  hiasFoto: () => simbol('hati', 425, 190, 40, '#FF5A6E') + simbol('sekop', 66, 432, 40, '#FFF8E1') + simbol('wajik', 446, 446, 30, '#F5C542'),
}

// ----- Undead -----
const nisan = (x, y, s, miring = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${miring}) scale(${s})"><path d="M-30 60V-20a30 30 0 0 1 60 0V60Z" fill="#46564A"/><path d="M-4-28h8v14h12v8H4v22h-8V-6h-12v-8h12Z" fill="#1A221C"/></g>`
const kelelawar = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0Q8-12 20-8Q28-18 40-14Q34-8 34 0Q28-6 24 2Q18-4 14 4Q10 0 0 0ZM0 0Q-8-12-20-8Q-28-18-40-14Q-34-8-34 0Q-28-6-24 2Q-18-4-14 4Q-10 0 0 0Z" fill="#0A0D0B"/>`
// Lendir menetes dari tepi atas
const lendir = () => `<path d="M40 40H1560V58${[1500, 1330, 1180, 1010, 800, 660, 470, 300, 130].map((x, i) => `H${x + 26}c-8 0-6 ${18 + (i % 3) * 7}-13 ${18 + (i % 3) * 7}s-5-${18 + (i % 3) * 7}-13-${18 + (i % 3) * 7}`).join('')}H40Z" fill="#7BD64A" opacity="0.85"/>`
const jahitan = () => Array.from({ length: 26 }, (_, i) =>
  `<path transform="rotate(${i * (360 / 26)} 270 340)" d="M270 164v20" stroke="#B7F28A" stroke-width="5" stroke-linecap="round"/>`).join('')

const undead = {
  warna: {
    latarA: '#0B0712', latarB: '#31205A', kiri: '#18231B', kanan: '#101712', lembut: '#1F2C22',
    garis: '#3D5A3F', utama: '#9BE45F', redup: '#9DB59F', tinta: '#EDF7E6', bayang: '#4F6E52',
  },
  diAtasUtama: '#101712',
  pil: ['#4B2E83', '#FFFFFF'],
  efek: () => `<g clip-path="url(#kartu)">
<path d="M40 560C170 500 300 640 500 550V860H40Z" fill="#22321F" opacity="0.7"/>
<path d="M500 790C760 730 940 880 1180 810S1470 720 1560 750V860H500Z" fill="#1B2A1D"/>
<circle cx="1516" cy="70" r="23" fill="#D9F7B5" opacity="0.9"/><circle cx="1508" cy="64" r="5" fill="#A8C98A"/><circle cx="1523" cy="79" r="4" fill="#A8C98A"/>
${kelelawar(1420, 76, 0.9)}${kelelawar(1466, 152, 0.6)}${kelelawar(455, 150, 0.8)}
${nisan(62, 560, 0.8, -8)}${nisan(486, 846, 0.7, 7)}${nisan(1538, 812, 1.1, 9)}${nisan(1480, 846, 0.7, -6)}
<g fill="#9BE45F" opacity="0.16"><circle cx="70" cy="470" r="22"/><circle cx="108" cy="500" r="9"/><circle cx="1530" cy="420" r="18"/><circle cx="1500" cy="460" r="7"/></g>
${lendir()}</g>`,
  bingkai: () => `<circle cx="270" cy="340" r="166" fill="none" stroke="#5E9E3B" stroke-width="6"/>${jahitan()}`,
  hiasFoto: () => kelelawar(442, 222, 0.8) + kelelawar(94, 450, 0.55),
}

module.exports = { kasino, undead }
