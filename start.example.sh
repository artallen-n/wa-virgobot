#!/usr/bin/env bash
# ============================================================
#  SALIN file ini jadi start.sh, lalu isi nilainya.
#  start.sh TIDAK di-upload ke GitHub (berisi data pribadi).
# ============================================================
cd "$(dirname "$0")" || exit 1

export BOT_NUMBER='628xxxxxxxxxx'   # nomor bot, format 62xxx
export OWNER='628xxxxxxxxxx'        # nomor owner, format 62xxx
export OWNER_LID=''                 # LID owner, boleh dikosongkan
export PIXIV_COOKIE=''              # boleh dikosongkan
export GDL_COOKIES="$HOME/stickerbot/cookies.txt"
export SAUCENAO_API_KEY=''          # boleh dikosongkan

# Kunci API (opsional) — dulu di pengaturan.ini, sekarang di sini.
# .hd API cadangan
export HD_API_URL=''
export HD_API_KEY=''
export HD_API_KEY_HEADER='Authorization'
export HD_API_KEY_AWALAN='Bearer'
export HD_API_FIELD='image'
export HD_API_PARAM=''
export HD_API_HASIL=''
# .rembg API cadangan
export REMBG_API_URL=''
export REMBG_API_KEY=''
export REMBG_API_KEY_HEADER='Authorization'
export REMBG_API_KEY_AWALAN='Bearer'
export REMBG_API_FIELD='image'
export REMBG_API_PARAM=''
export REMBG_API_HASIL=''
# .ai API cadangan (openai = kompatibel OpenAI, wajib URL; gemini = cukup KEY)
export AI_API_PROVIDER='openai'
export AI_API_URL=''
export AI_API_KEY=''
export AI_API_MODEL=''
export AI_API_GAMBAR='ya'
# .fx harga asli (yahoo / twelvedata; KEY wajib bila twelvedata)
export FX_API='yahoo'
export FX_API_KEY=''
# .danbooru (username + API key akun Danbooru)
export DANBOORU_USERNAME=''
export DANBOORU_API_KEY=''
# .gelbooru (user ID + API key akun Gelbooru)
export GELBOORU_USER_ID=''
export GELBOORU_API_KEY=''
# .kodenuklir / .nhentai (API key nhentai)
export NHENTAI_API_KEY=''
# .tg (token bot Telegram dari @BotFather)
export TELEGRAM_BOT_TOKEN=''

exec node virgobot.js
