// modul/akun/kartu-tema.js — tema skin .profile yang memakai tata letak kartu.js (Kasino, Undead, Natal, Torii & Necromancer). Bukan modul perintah.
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

// ----- Natal -----
const salju = (x, y, r, warna = '#8DB8D8', opacity = 0.8) =>
  `<g transform="translate(${x} ${y})" stroke="${warna}" stroke-width="${Math.max(1.5, r * 0.14)}" stroke-linecap="round" fill="none" opacity="${opacity}">${[0, 60, 120, 180, 240, 300]
    .map((d) => `<path transform="rotate(${d})" d="M0 0V${-r}M0 ${-r * 0.55}l${-r * 0.25} ${-r * 0.25}M0 ${-r * 0.55}l${r * 0.25} ${-r * 0.25}"/>`).join('')}</g>`
const pohon = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="40" width="16" height="22" fill="#7A4A25"/><path d="M0-70L30-28H16L42 8H26L52 44H-52L-26 8H-42L-16-28H-30Z" fill="#1F6B43"/><path d="M0-86l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#F5C542"/>${[[-8, -34, '#D7263D'], [14, -10, '#F5C542'], [-18, 6, '#F5C542'], [6, 24, '#D7263D'], [30, 34, '#FFFFFF'], [-32, 34, '#FFFFFF']]
    .map(([cx, cy, w]) => `<circle cx="${cx}" cy="${cy}" r="6" fill="${w}"/>`).join('')}</g>`
const kado = (x, y, s, kotak, pita) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-28" y="-18" width="56" height="44" rx="4" fill="${kotak}"/><rect x="-32" y="-28" width="64" height="14" rx="3" fill="${kotak}"/><path d="M-6-28H6V26H-6Z" fill="${pita}"/><path d="M0-28C-26-52-30-24 0-28C30-24 26-52 0-28Z" fill="none" stroke="${pita}" stroke-width="6"/></g>`
// Untaian lampu di bingkai atas
const untaian = () => {
  const warna = ['#F5C542', '#FF5A6E', '#5EC8F2', '#7BE08A']
  const tali = Array.from({ length: 19 }, (_, i) => `q40 22 80 0`).join('')
  const lampion = Array.from({ length: 19 }, (_, i) => `<ellipse cx="${80 + i * 80}" cy="29" rx="7" ry="10" fill="${warna[i % 4]}"/>`).join('')
  return `<path d="M40 12${tali}" fill="none" stroke="#173D2A" stroke-width="3"/>${lampion}`
}

const natal = {
  warna: {
    latarA: '#7E0F1C', latarB: '#C22A35', kiri: '#E4F1E6', kanan: '#FFFCF6', lembut: '#F1EEE2',
    garis: '#C9DCC9', utama: '#B3202A', redup: '#4D7259', tinta: '#163B28', bayang: '#A9C4AE',
  },
  diAtasUtama: '#FFFFFF',
  pil: ['#163B28', '#FFFFFF'],
  efek: () => `<g clip-path="url(#kartu)">
<path d="M40 560C170 500 300 640 500 550V860H40Z" fill="#CFE5D4" opacity="0.7"/>
<path d="M500 800C760 740 940 890 1180 820S1470 750 1560 775V860H500Z" fill="#E6F1F7"/>
<path d="M40 826C200 790 330 862 500 826S900 856 1100 838S1420 812 1560 836V860H40Z" fill="#FFFFFF"/>
${[[60, 250, 15], [96, 190, 8], [478, 190, 12], [468, 440, 9], [62, 520, 11], [500, 590, 7], [430, 72, 8], [1420, 76, 18], [1478, 128, 10], [1530, 250, 13], [1538, 430, 9], [1532, 610, 12], [720, 72, 9], [960, 66, 6], [1230, 80, 11]]
    .map(([x, y, r]) => salju(x, y, r)).join('')}
${pohon(1537, 772, 0.45)}${pohon(56, 792, 0.34)}${kado(1532, 838, 0.55, '#B3202A', '#F5C542')}${kado(486, 838, 0.6, '#1F6B43', '#D7263D')}</g>
<rect x="40" y="40" width="1520" height="820" rx="40" fill="none" stroke="#F5C542" stroke-width="4"/>${untaian()}`,
  bingkai: () => '<circle cx="270" cy="340" r="163" fill="none" stroke="#1F6B43" stroke-width="16"/><circle cx="270" cy="340" r="163" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="14 29"/>' +
    Array.from({ length: 12 }, (_, i) => `<circle cx="270" cy="177" r="7" fill="${i % 2 ? '#F5C542' : '#D7263D'}" transform="rotate(${i * 30 + 15} 270 340)"/>`).join(''),
  // topi Santa miring di atas foto (tidak dipakai untuk almarhum)
  hiasFoto: () => topiSanta('#C8202F', '#C9D8E2'),
}

// ----- Torii: mengikuti kartu .rpg (merah-putih, gerbang torii, sakura, ombak seigaiha) -----
const kuil = require('../rpg/kartu')
const K = kuil.WARNA

const torii = {
  warna: {
    latarA: K.latarA, latarB: K.latarB, kiri: K.kiri, kanan: K.kertas, lembut: K.lembut,
    garis: K.garis, utama: K.merah, redup: K.redup, tinta: K.tinta, bayang: '#DDA9A4',
  },
  diAtasUtama: '#FFFFFF',
  pil: [K.merahTua, '#FFFFFF'],
  // kotak Level | XP merah penuh seperti di .rpg
  level: { latar: K.merah, label: '#FFE0DB', angka: '#FFFFFF', trek: K.merahTua, isi: '#FFFFFF' },
  efek: () => `${kuil.ombak(0, 24, 22, 42, 38, '#FFFFFF', 0.14)}<rect x="40" y="40" width="1520" height="820" rx="40" fill="${K.kertas}"/>
<g clip-path="url(#kartu)"><rect x="40" y="40" width="460" height="820" fill="${K.kiri}"/>
<circle cx="270" cy="270" r="196" fill="${K.merah}" opacity="0.13"/>
${kuil.ombak(40, 790, 7, 6, 36, K.merah, 0.2)}
<g opacity="0.055">${kuil.torii(1030, 170, 900, 690, { tiang: K.merah, atap: K.merah, alas: K.merah })}</g>
<rect x="500" y="40" width="8" height="820" fill="${K.merah}"/>
${kuil.sakura(462, 118, 15, '#F6B4BD', 0.9)}${kuil.sakura(1528, 74, 20, '#F08C9B', 0.9, 20)}${kuil.sakura(1494, 110, 11, '#F6B4BD', 0.9, -15)}</g>
${kuil.torii(270, 166, 448, 330)}<circle cx="270" cy="340" r="166" fill="#FFFFFF"/>`,
  bingkai: () => `<circle cx="270" cy="340" r="158" fill="none" stroke="${K.emas}" stroke-width="6"/>`,
  hiasFoto: () => kuil.sakura(405, 456, 30, '#F08C9B', 1, 12) + kuil.sakura(442, 428, 16, '#F6B4BD', 1, -20) + kuil.sakura(104, 218, 20, '#F08C9B', 0.9, 30),
}

// ----- Necromancer: lingkaran pemanggilan, api arwah, lilin & tengkorak. `mati` = lilin padam, lingkaran putus -----
const { lebar, teks } = require('../_inti/kartuteks')

const tengkorak = (x, y, s, opacity = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}"><path d="M0-30C-19-30-30-17-30-2c0 9 4 15 11 19v11h38V17c7-4 11-10 11-19 0-15-11-28-30-28Z" fill="#E8E0F5"/><ellipse cx="-12" cy="-1" rx="8" ry="9" fill="#1A1028"/><ellipse cx="12" cy="-1" rx="8" ry="9" fill="#1A1028"/><path d="M0 8l-5 9h10ZM-8 20v8M0 20v8M8 20v8" stroke="#1A1028" stroke-width="3" fill="#1A1028"/></g>`
const lilinRitual = (x, y, s, mati) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 0h24v48h-24Z" fill="#D9CDEB"/><path d="M-12 0h24v8q-4 2-5 14q-5 2-5-10q-6-2-14-4Z" fill="#B9A8D6"/><path d="M0 0v-8" stroke="#1A1028" stroke-width="3"/>${mati
    ? '<path d="M0-12c-10-10 10-14 0-26s6-16 2-24" fill="none" stroke="#C9C3D6" stroke-width="3" stroke-linecap="round" opacity="0.6"/>'
    : '<circle cy="-22" r="22" fill="#5CF2C8" opacity="0.18"/><path d="M0-42C12-26 12-10 0-8C-12-10-12-26 0-42Z" fill="#5CF2C8"/><path d="M0-26C5-18 5-12 0-11C-5-12-5-18 0-26Z" fill="#E9FFF8"/>'}</g>`
const arwah = (x, y, s, putar = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${s})"><path d="M0-22C16-22 22-8 18 6C14 20 2 22-4 40C-6 26-20 20-20 0C-20-13-12-22 0-22Z" fill="#5CF2C8" opacity="0.75"/><circle cx="-7" cy="-4" r="4" fill="#0E0A17"/><circle cx="7" cy="-4" r="4" fill="#0E0A17"/></g>`

// Lingkaran sihir di sekeliling foto (pusat 270,340); rune = garis-garis buatan sendiri, bukan huruf
const RUNE = ['M0-7V7M0-7l6 5M0 0l6 5', 'M-5-7L5 7M5-7L-5 7', 'M0-7V7M-6-2L0-7l6 5', 'M-5 7V-7L5 7V-7', 'M0-7l6 7-6 7-6-7Z']
const lingkaran = (mati) => {
  const warna = mati ? '#8D86A0' : '#B98CFF'
  const rune = Array.from({ length: 20 }, (_, i) =>
    `<path transform="rotate(${i * 18} 270 340) translate(270 164)" d="${RUNE[i % RUNE.length]}" fill="none" stroke="${warna}" stroke-width="2.5" stroke-linecap="round"/>`).join('')
  return `<circle cx="270" cy="340" r="154" fill="none" stroke="${warna}" stroke-width="5"/><circle cx="270" cy="340" r="176" fill="none" stroke="${warna}" stroke-width="3"${mati ? ' stroke-dasharray="90 40 14 60"' : ''}/>${rune}`
}

const necromancer = {
  warna: {
    latarA: '#07040D', latarB: '#2B1150', kiri: '#1A1028', kanan: '#0E0A17', lembut: '#211534',
    garis: '#45306B', utama: '#B98CFF', redup: '#A99BC4', tinta: '#F3EDFF', bayang: '#5B4683',
  },
  diAtasUtama: '#0E0A17',
  pil: ['#4C1D95', '#FFFFFF'],
  level: { latar: '#0E0A17', label: '#A99BC4', angka: '#5CF2C8', teks: '#F3EDFF', trek: '#45306B', isi: '#5CF2C8' },
  efek: (mati) => `<g clip-path="url(#kartu)">
<path d="M40 560C170 500 300 640 500 550V860H40Z" fill="#24143B" opacity="0.8"/>
<path d="M500 790C760 730 940 880 1180 810S1470 720 1560 750V860H500Z" fill="#170F27"/>
<circle cx="270" cy="340" r="215" fill="#7C3AED" opacity="0.1"/>
${tengkorak(1530, 72, 0.7)}${tengkorak(1532, 838, 0.6, 0.8)}
${lilinRitual(58, 566, 0.8, mati)}${lilinRitual(484, 578, 0.65, mati)}${lilinRitual(1538, 470, 0.7, mati)}${lilinRitual(1538, 700, 0.55, mati)}
${mati ? '' : arwah(1532, 250, 0.9, 14) + arwah(470, 120, 0.7, -16) + arwah(72, 236, 0.6, 20)}</g>
<rect x="40" y="40" width="1520" height="820" rx="40" fill="none" stroke="#6D3FC4" stroke-width="4"/>`,
  bingkai: lingkaran,
  hiasFoto: () => arwah(444, 222, 0.9, 20) + arwah(92, 456, 0.7, -18) + tengkorak(270, 508, 0.7),
  hiasMati: () => {
    const s = 'Menunggu dibangkitkan'
    return teks(270 - lebar(s, 24, 600) / 2, 612, s, { size: 24, w: 600, warna: '#F3EDFF' })
  },
}

// ----- Natal v2: varian kedua skin Natal (ikut kepemilikan v1, dipakai lewat .setskin natal v2) -----
const butirSalju = (x, y, r, opacity = 0.8) =>
  `<g transform="translate(${x} ${y})" stroke="#FFFFFF" stroke-width="${Math.max(1.5, r / 6)}" stroke-linecap="round" opacity="${opacity}">${[0, 60, 120].map((d) => `<path transform="rotate(${d})" d="M0 ${-r}V${r}"/>`).join('')}</g>`
const cemara = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="40" width="20" height="28" fill="#6B3F22"/><path d="M0-90L38-40H20L52 0H30L66 46H-66L-30 0H-52L-20-40H-38Z" fill="#1F8A4C"/><path d="M0-108l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="#FFD76A"/><g fill="#FF5A6E"><circle cx="-12" cy="-42" r="6"/><circle cx="24" cy="6" r="6"/><circle cx="-34" cy="30" r="6"/></g><g fill="#FFD76A"><circle cx="16" cy="-34" r="5"/><circle cx="-18" cy="-2" r="5"/><circle cx="26" cy="34" r="5"/></g></g>`
// Untaian lampu di tepi atas
const lampuNatal = () => {
  const warna = ['#FF5A6E', '#FFD76A', '#5BD68A', '#6FB7FF']
  const busur = 'q76 30 152 0'.repeat(10)
  return `<path d="M40 44${busur}" fill="none" stroke="#0E3B25" stroke-width="4"/>` +
    Array.from({ length: 20 }, (_, i) => `<circle cx="${78 + i * 76}" cy="58" r="8" fill="${warna[i % 4]}"/>`).join('')
}
// Topi Santa dipakai Natal v1 & v2, hanya untuk pemain hidup (lewat hiasFoto)
const topiSanta = (merah, garis = '') => {
  const tepi = garis ? ` stroke="${garis}" stroke-width="2"` : ''
  return `<g transform="translate(372 214) rotate(28)"><path d="M-62 0C-48-62 0-86 40-66C62-54 76-34 80-6C62-30 46-34 38-30L58 0Z" fill="${merah}"/><rect x="-72" y="-8" width="142" height="30" rx="15" fill="#FFFFFF"${tepi}/><circle cx="82" cy="-2" r="17" fill="#FFFFFF"${tepi}/></g>`
}

const natalV2 = {
  warna: {
    latarA: '#0B2A4A', latarB: '#2C6390', kiri: '#8F1522', kanan: '#FFF9F2', lembut: '#FBE9E6',
    garis: '#E9C4BF', utama: '#B81D2C', redup: '#8A5A55', tinta: '#2C1210', bayang: '#D9A9A3',
  },
  // Panel kiri merah tua: teks di atasnya perlu warna terang
  kiri: { tinta: '#FFF9F2', logo: '#14532D' },
  diAtasUtama: '#FFFFFF',
  pil: ['#14532D', '#FFFFFF'],
  efek: () => `${[[14, 120, 12], [22, 330, 8], [16, 560, 11], [24, 780, 9], [1580, 90, 10], [1586, 300, 13], [1578, 520, 8], [1584, 760, 11], [220, 882, 10], [620, 878, 8], [1040, 884, 12], [1420, 880, 9], [420, 18, 9], [900, 16, 11], [1330, 20, 8]].map(([x, y, r]) => butirSalju(x, y, r)).join('')}
<g clip-path="url(#kartu)">
<path d="M500 800C700 770 880 860 1100 836S1440 790 1560 826V860H500Z" fill="#E7F1FA"/>
<path d="M40 850C160 800 330 866 500 830V860H40Z" fill="#FFFFFF" opacity="0.9"/>
${butirSalju(462, 120, 14, 0.5)}${butirSalju(78, 250, 11, 0.5)}${butirSalju(478, 420, 9, 0.5)}${butirSalju(66, 600, 10, 0.5)}
${lampuNatal()}</g>`,
  bingkai: () => `<circle cx="270" cy="340" r="164" fill="none" stroke="#1F8A4C" stroke-width="12"/><circle cx="270" cy="340" r="164" fill="none" stroke="#FFD76A" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 50.5"/>`,
  // lapisan paling atas: pohon berdiri di depan kotak bio
  ruangBio: 80, // baris bio dibungkus lebih awal supaya tidak tertutup pohon
  atas: () => `<g clip-path="url(#kartu)">${cemara(1512, 792, 0.72)}${cemara(1456, 822, 0.45)}</g>`,
  hiasFoto: () => topiSanta('#D3202F') + butirSalju(96, 214, 20, 1) + butirSalju(452, 452, 16, 1),
}

module.exports = { kasino, undead, natal, 'natal:v2': natalV2, torii, necromancer }
