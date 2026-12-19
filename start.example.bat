@echo off
cd /d "%~dp0"
rem ============================================================
rem  SALIN file ini jadi start.bat, lalu isi nilainya.
rem  start.bat TIDAK di-upload ke GitHub (berisi data pribadi).
rem ============================================================
set "BOT_NUMBER=628xxxxxxxxxx"
set "OWNER=628xxxxxxxxxx"
set "OWNER_LID="
set "PIXIV_COOKIE="
set "GDL_COOKIES=%~dp0cookies.txt"
set "SAUCENAO_API_KEY="
rem ============================================================
rem  KUNCI API (opsional) - dulu di pengaturan.ini, sekarang di sini.
rem ============================================================
rem  .hd API cadangan (POST multipart; hasil gambar langsung atau JSON)
set "HD_API_URL="
set "HD_API_KEY="
set "HD_API_KEY_HEADER=Authorization"
set "HD_API_KEY_AWALAN=Bearer"
set "HD_API_FIELD=image"
set "HD_API_PARAM="
set "HD_API_HASIL="
rem  .rembg API cadangan (cara kerjanya sama seperti HD_API_*)
set "REMBG_API_URL="
set "REMBG_API_KEY="
set "REMBG_API_KEY_HEADER=Authorization"
set "REMBG_API_KEY_AWALAN=Bearer"
set "REMBG_API_FIELD=image"
set "REMBG_API_PARAM="
set "REMBG_API_HASIL="
rem  .ai API cadangan (openai = kompatibel OpenAI, wajib URL; gemini = cukup KEY)
set "AI_API_PROVIDER=openai"
set "AI_API_URL="
set "AI_API_KEY="
set "AI_API_MODEL="
set "AI_API_GAMBAR=ya"
rem  .fx harga asli (FX_API = yahoo / twelvedata; KEY wajib bila twelvedata)
set "FX_API=yahoo"
set "FX_API_KEY="
rem  .danbooru (username + API key akun Danbooru)
set "DANBOORU_USERNAME="
set "DANBOORU_API_KEY="
rem  .gelbooru (user ID + API key akun Gelbooru)
set "GELBOORU_USER_ID="
set "GELBOORU_API_KEY="
rem  .kodenuklir / .nhentai (API key nhentai)
set "NHENTAI_API_KEY="
rem  .tg (token bot Telegram dari @BotFather)
set "TELEGRAM_BOT_TOKEN="
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0batas-ram.ps1"
pause
