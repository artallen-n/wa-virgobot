// modul/hiburan/koinanim.js — animasi lempar koin untuk .fc (lempar koin biasa & tantangan .fc terima).
// Bukan modul perintah (dipakai index.js dan taruhanfc.js). Hasil koin SUDAH ditentukan sebelum animasi:
// animasi hanya menampilkan frame putar lalu hasil final lewat edit pesan (pola sama dengan slotPlay).
// Maks 4 animasi serentak; saat shutdown atau animasi penuh langsung kirim hasil final (tanpa edit).
const FRAME_COUNT = 4 // total frame putar (0..3), lalu frame hasil akhir
const FRAME_DELAY_MIN = 350
const FRAME_DELAY_MAX = 650
const MAX_PARALLEL = 4

module.exports = (api) => {
  let animating = 0
  const frame = (i) => `🪙 *LEMPAR KOIN*\n${api.THIN}\n${i % 2 ? '💫' : '🌀'} Memutar koin...`

  async function play(c, finalText) {
    const sockNow = () => api.getSock() || c.sock
    const edit = (key, text) => sockNow().sendMessage(c.jid, { text, edit: key })
    if (animating >= MAX_PARALLEL || api.isShuttingDown()) return c.reply(finalText)
    animating++
    let key = null
    try {
      try {
        const sent = await c.send({ text: frame(0) }, { quoted: c.msg })
        key = sent?.key || null
      } catch (e) { api.log(`⚠️ .fc gagal kirim animasi: ${String(e.message).split('\n')[0]}`) }
      for (let i = 1; i < FRAME_COUNT && key; i++) {
        await api.sleep(api.rand(FRAME_DELAY_MIN, FRAME_DELAY_MAX))
        if (api.isShuttingDown()) break
        try { await edit(key, frame(i)) } catch (e) { api.log(`⚠️ .fc gagal edit animasi: ${String(e.message).split('\n')[0]}`); key = null }
      }
      if (key && !api.isShuttingDown()) await api.sleep(api.rand(FRAME_DELAY_MIN, FRAME_DELAY_MAX)) // jangan tunda shutdown demi hasil akhir
      if (key && !api.isShuttingDown()) {
        try { await edit(key, finalText); return } catch (e) { api.log(`⚠️ .fc gagal edit hasil akhir: ${String(e.message).split('\n')[0]}`) }
      }
      return await c.reply(finalText) // cadangan: hasil final tetap sampai walau animasi/edit gagal
    } finally { animating-- }
  }

  return { play }
}
