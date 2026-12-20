// modul/tg/webm.js — baca durasi/jumlah frame WebM Telegram dengan aman.
// Dua kasus yang membuat "durasi video tidak terbaca": (1) header WebM tanpa durasi (ffprobe memberi N/A),
// (2) stiker "gambar" yang ternyata video 1-2 frame (durasi 0,03-0,07 dtk, di bawah batas 0,1 dtk).
// Kasus 2 dijadikan loop 1 detik 2 fps dari frame pertama supaya hasilnya tetap stiker animasi yang valid.

async function hitungFrame(core, file) {
  try {
    const { stdout } = await core.execFileP('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file,
    ])
    return parseInt(String(stdout).trim(), 10) || 0
  } catch { return 0 }
}

// Mengembalikan { input, duration, srcFps, fps, diam, frames }: berkas yang dibaca makeTgWebp, durasi, fps sumber,
// fps keluaran (null = pakai .tgsetfps) dan penanda stiker diam.
async function siapkanWebm(core, inF, p, maxDetik) {
  const srcFps = await core.probeFps(inF)
  const frames = await hitungFrame(core, inF)
  let durasi = await core.probeDuration(inF).catch(() => 0)
  if (!(durasi > 0) && frames > 0) durasi = frames / (srcFps || 30)
  if (!(durasi > 0)) throw new Error('durasi video tidak terbaca (header kosong dan jumlah frame tidak terbaca)')
  const diam = frames > 0 ? frames <= 2 : durasi < 0.2
  if (!diam) return { input: inF, duration: Math.min(maxDetik, durasi), srcFps, fps: null, diam: false, frames }
  const png = `tmp/${p}_f0.png`
  const loop = `tmp/${p}_loop.webm`
  await core.execFileP('ffmpeg', ['-y', '-c:v', 'libvpx-vp9', '-i', inF, '-frames:v', '1', '-vf', 'format=rgba', png])
  await core.execFileP('ffmpeg', [
    '-y', '-loop', '1', '-framerate', '2', '-i', png, '-t', '1', '-vf', 'format=yuva420p',
    '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '10', '-b:v', '0', '-auto-alt-ref', '0', loop,
  ])
  return { input: loop, duration: 1, srcFps: 2, fps: 2, diam: true, frames }
}

module.exports = { siapkanWebm, hitungFrame }
