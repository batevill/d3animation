# Shorts Animation Studio (`d3animation`)

**AI video/rasm generatsiyasisiz**, to‘liq deterministik kod asosida ishlaydigan ko‘p yo‘nalishli ta’limiy animatsiya studiyasi. Loyiha bir vaqtning o‘zida ikki xil formatda ishlaydi:
1. **Avtomatik Video Eksport + Telegram Bot:** `Node Skia` / `Three.js` + `FFmpeg` orqali `9:16` (`1080×1920`) Shorts hamda `16:9` (`1920×1080`) dars videolari (`.mp4` + YouTube `.txt`) chiqarish va Telegram kanalga avtomatik yuborish (`bot/`).
2. **Jonli Veb-Ilova + Android TV / Mobil APK:** Brauzerda, smart televizorda (`?tv=1`, `16:9`, D-pad pult boshqaruvi) va Android telefon/TV ilovasida (`android/`, `make apk`) jonli dars o‘yinlari sifatida ishlatish.

---

## Loyihadagi 8 ta Yo‘nalish

| # | Yo‘nalish | Papka | Qisqacha tavsif |
| :-: | :--- | :--- | :--- |
| 1 | **Sonlar Poyezdi** | `projects/counting-train/` | `uz`/`en` tillarida `0..1000` sonlar, qadamli sanash, kun/tun sikli, harakatlanuvchi quyosh/oy va rangli poyezd |
| 2 | **Ranglarni O‘rganamiz** | `projects/kids-quiz/` | `10` ta asosiy rang, vektor obyektlar, sirli soya va `3-2-1` taymer (`topic=colors`) |
| 3 | **Hayvonlarni O‘rganamiz** | `projects/kids-quiz/` | `34` ta hayvon, `5` xil tabiat sahnasi, `34` ta hayvon SFX ovozi va faktlar (`topic=animals`) |
| 4 | **Mevalar va Sanash** | `projects/kids-quiz/` | `32` ta meva, sirli siluet va `1..N` sanash amaliyoti (`topic=fruits`) |
| 5 | **Dunyo Davlatlari** | `projects/world-countries/` | `195` davlat bo‘yicha 3D globus, xarita zoom, poytaxt, aholi, maydon va qiziqarli faktlar (`uz`/`en` alohida navbat) |
| 6 | **Matematika Viktorinasi** | `projects/math-quiz/` | `0..1000` oralig‘ida `+`, `-`, `×`, `÷` variantli (`A/B/C[/D]`) `15s` Shorts va `3+ min` darslar (`9:16` / `16:9`) |
| 7 | **Farqlisini Top (3D)** | `projects/odd-one-out-3d/` | `Three.js` da `100` ta realistik 3D predmet bo‘yicha navbatli vizual boshqotirma (`15s` Shorts va uzun loop) |
| 8 | **5 ta Farqni Top** | `projects/spot-difference/` | `19` ta 2.5D sahna (`144` ta prop, `themes_100.json` da `100` talik reja) + `34` ta tayyor rasmdan `15s` javoblarsiz Shorts |

---

## Loyiha Papkalari Tuzilmasi

```text
d3animation/
├── index.html                        # Asosiy Studio Hub (til tanlash gate UZ/EN va 8 ta yo‘nalish)
├── privacy.html                      # Ilova maxfiylik siyosati (Play Market uchun)
├── Makefile                          # Barcha render, ovoz banki, bot va APK buyruqlari
├── vite.config.js                    # Veb-server, /api/* audio/timeline builder, kesh va navbat
├── dunyo_davlatlari_statistikasi_195.xlsx
├── YouTube.md                        # Eksport qilingan videolar yonidagi .txt metadata shabloni
├── TZ.md                             # 100 talik "Spot the Difference" qolgan rasmlar rejasi
├── tz.md                             # VPS deploy va Play Market release uchun qolgan ishlar
│
├── projects/                         # 6 ta loyiha moduli (yuqoridagi 8 ta yo‘nalish)
│   ├── counting-train/
│   ├── kids-quiz/                    # colors, animals, fruits
│   ├── math-quiz/
│   ├── odd-one-out-3d/
│   ├── spot-difference/
│   └── world-countries/
│
├── shared/                           # Umumiy dvigatel va TV/Brauzer yordamchilari
│   ├── exportNodeCanvas.mjs          # Chrome’siz parallel Node Skia + FFmpeg video eksporti
│   ├── exportVideo.mjs               # Playwright/Chrome asosidagi video eksport zaxirasi
│   ├── tvMode.js                     # TV/APK aniqlash, D-pad pult navigatsiyasi, HiDPI va auto-hide HUD
│   ├── browserGuard.js               # Himoyalangan Web Audio ijrochi, watermark (vebda) va blur guard
│   ├── studioLang.js                 # Global UZ/EN til boshqaruvi
│   ├── canvasHelpers.js              # Umumiy 2D kanvas yordamchilari
│   └── mobileLayout.css              # Telefon, planshet va Android TV (overscan) uslublari
│
├── android/                          # Android TV + Telefon uchun Kotlin WebView APK/AAB loyihasi
├── apks/                             # `make apk` yaratadigan tayyor .apk va .aab fayllar
├── deploy/                           # VPS production deploy (Nginx, systemd, deploy.sh, README.md)
├── public/                           # PWA manifest, assetlinks.json, ikonka va TV bannerlari (icons/)
├── vois/                             # 0..1000 sonlar MP3 ovoz banki (9 uz + 7 en ovoz = 16,016 fayl)
├── spot differense image/            # `make spot-img` uchun tayyor rasm fayllari (34 ta)
├── videos/                           # Eksport qilingan .mp4 videolar va YouTube .txt fayllar
└── bot/                              # Telegram (@Yordamchi_Postchi_Bot) fon avto-post boti
```

---

## Tez Ishga Tushirish

### 1. Brauzer va Lokal Tarmoqda Ishlatish
```bash
npm install
make dev          # http://localhost:5173 (Studio Hub + jonli pleyerlar)
```
Production preview rejimi uchun:
```bash
make build
npm start         # dist/ ni 0.0.0.0:5173 da ishga tushiradi
```
*(TV rejimini brauzerda tekshirish uchun URL ga `?tv=1` qo‘shing.)*

### 2. Android TV & Telefon APK / AAB Yig‘ish
1. [android/local.properties.example](android/local.properties.example) ni `android/local.properties` qilib nusxalang, Android SDK yo‘lini (`sdk.dir`) va server manzilini (`PROD_BASE_URL`, `DEBUG_BASE_URL`) yozing.
2. Terminaldan yagona buyruqni bering:
   ```bash
   make apk
   ```
   Bu buyruq bir vaqtda `apks/` papkasiga 3 ta fayl chiqaradi: `apks/app-release.apk`, `apks/app-debug.apk` va Play Market uchun `apks/app-release.aab`.
   *(Agar server manzili ishlamasa, ilova ichida avtomatik URL kiritish/saqlash ekrani ochiladi; bosh sahifada **Back → Server URL** orqali ham manzilni qo‘lda o‘zgartirish mumkin.)*

### 3. VPS Serverga Chiqarish
To‘liq qo‘llanma [deploy/README.md](deploy/README.md) da keltirilgan (`nginx.conf`, `d3animation.service`, `deploy.sh` tayyor).

---

## Terminal Buyruqlari (`Makefile`)

Barcha buyruqlarni terminalda ko‘rish uchun `make` yoki `make help` ni ishga tushiring. Har bir video eksporti `videos/` papkasiga `.mp4` va YouTube `.txt` fayl chiqaradi.

### Umumiy
- `make dev` — Studiyani ishga tushirish (`http://localhost:5173`)
- `make build` — Production `dist/` build qilish
- `make apk` *(yoki `make apks`)* — Release APK, Debug APK va AAB ni `apks/` ga yig‘ish

### 1. Dunyo Davlatlari (`195` davlat navbati)
- `make country` / `make country-en` — Navbatdagi `1` ta davlat videosi (`uz` va `en` navbatlari `queue_state.json` da alohida saqlanadi)
- `make country COUNTRY=UZB` *(yoki `COUNTRY=43 L=en`)* — Navbatni buzmasdan aniq davlatni chiqarish

### 2. Hayvonlar Viktorinasi (`34` ta hayvon)
- `make animals` / `make animals-en` / `make animals-all` — Tasodifiy hayvonlar (`COUNT=5 L=uz|en|all`)
- Maxsus parametrlar: `POOL=wonder`, `ANIMALS=cat,giraffe,dolphin`, `SCENE=...`, `SEED=...`, `OUT_NAME=...`

### 3. Mevalar va Sanash (`32` ta meva)
- `make fruits` / `make fruits-en` / `make fruits-all` — Tasodifiy mevalar + `1..N` sanash (`COUNT=4 L=uz|en|all`)
- Maxsus parametrlar: `POOL=classic|orchard|berries|citrus|tropical`, `FRUITS=apple,banana,orange`, `OUT_NAME=...`

### 4. Ranglar Viktorinasi (`10` ta rang)
- `make colors` / `make colors-en` / `make colors-all` — Tasodifiy ranglar (`COUNT=4|7 L=uz|en|all`, `COLORS=...`)

### 5. Sonlar Poyezdi (`0..1000`)
- `make counting` / `make counting-en` — Sonlar videosi (`FROM=0 TO=5 L=uz STEP=1`)
- Qo‘shimcha flaglar: `SPEED=0.84 GAP=0.55 MIN_BEAT=1.40 VOICE=... NO_ANIMAL_SFX=1`

### 6. Matematika Viktorinasi (`0..1000`, `9:16` va `16:9`)
- `make math-short`, `make math-short-v` (`9:16`), `make math-short-h` (`16:9`) — `15s` bitta savolli Shorts (`OPS=mixed|add|sub|mul|div`, `LEVEL=easy|medium|hard`, `CHOICES=3|4`, `L=uz|en|all`)
- `make math-long`, `make math-long-v` (`9:16`), `make math-long-h` (`16:9`) — `>= 3 min` ko‘p misolli dars (`MIN_DUR=180 READ_OPT=0|1`)

### 7. Farqlisini Top 3D (`100` ta predmet)
- `make odd3d-next` / `make odd3d-next-en` — Navbatdagi `15s` video (`#100` dan keyin `#1` ga qaytadi)
- `make odd3d ITEM=caps ODD_DUR=15 L=uz` / `make odd3d-en` / `make odd3d-auto` — Aniq yoki tasodifiy predmet (`DIFF=... SURFACE=... COLS=... ROWS=...`)
- `make odd3d-list` / `make odd3d-status` / `make odd3d-reset` — Katalog va navbatni boshqarish

### 8. 5 ta Farqni Top (`15s` javoblarsiz Shorts)
- `make spot-next` / `make spot-next-en` — `19` ta 2.5D sahnadan navbatdagi `15s` video (`SPOT_DUR=15 L=uz|en|all`)
- `make spot-img` / `make spot-img-en` / `make spot-img-all` — `spot differense image/` papkasidagi tayyor rasmlardan navbatli video

### 9. Telegram Avto-Post Bot (`bot/.env` orqali)
- `make bot-check` — Bot tokeni va kanal admin huquqini tekshirish
- `make bot-preview VIDEO=videos/.../x.mp4` — Caption matnini ko‘rish
- `make bot-send VIDEO=videos/.../x.mp4` — Qo‘lda kanalga yuborish (`FORCE=1`)
- `make bot-status` / `make bot-retry` — Navbat holati va xato joblarni qayta urinish
- Render paytida botni vaqtincha o‘chirish uchun buyruqqa `BOT=0` qo‘shing (`make country BOT=0`).

### 10. Ovoz va SFX Banklari (bir martalik sozlash)
- `make animal-sfx` — `34` ta hayvon SFX ovozini tekshirish/yig‘ish (`FORCE=1`)
- `make voicebank-quiz TOPIC=animals|colors|fruits|all` — Viktorinalar uchun oflayn MP3 bank (`8,261` fayl)
- `make voicebank-numbers FROM=0 TO=1000 VB_LANG=both|uz|en` — `vois/` sonlar bankini yaratish
- `make math-voicebank L=all|uz|en` — Matematika iboralari bankini yaratish (`54` fayl)
