# Texnik Topshiriq (TZ) — Qolgan va Rejalashtirilgan Ishlar

> [!NOTE]
> Tugallangan barcha tizimlar va imkoniyatlar (`counting-train`, `kids-quiz`, `world-countries`, `odd-one-out-3d`, `math-quiz`, `spot-difference`, `bot/` Telegram avto-post boti), TV (`16:9`) sahnalar, pult (D-pad) boshqaruvi, overscan, HiDPI canvas, `browserGuard` moslashuvi, server kesh/navbat himoyasi (`vite.config.js`), deploy skriptlari (`deploy/`), Play Market grafika/Privacy Policy (`privacy.html`, `public/`) hamda Android TV + Mobil `WebView` loyihasi (`android/`, shu jumladan URL ishlamasa qo‘lda URL kiritish oynasi) **bajarib bo‘lingan** va hujjati [README.md](README.md) da saqlanadi. Ushbu faylda **faqat hali bajarilmagan** ishlar yuritiladi.

---

## 1. Android APK / AAB ni Oxirgi Kod Bilan Qayta Yig‘ish
- [MainActivity.kt](android/app/src/main/java/uz/tinymind/studio/MainActivity.kt) ga qo‘shilgan **qo‘lda URL kiritish / xato ekrani** kodini kiritish uchun yangi APK yig‘ish:
  ```bash
  make apk
  ```
- *(Ixtiyoriy mayda tuzatish)* Agar real televizorda pastki/ustki burchakdagi `TinyMind123` yorlig‘i chetdan biroz qirqilsa, `projects/counting-train/src/drawWorld.js`, `projects/kids-quiz/src/quizScene.js` va `projects/math-quiz/src/mathScene.js` dagi `drawChannelBadge` koordinatasini TV overscan (`48px`) ga moslash.

---

## 2. Production VPS Serverga Chiqarish (`deploy/README.md` bo‘yicha)
Hozir ilova vaqtinchalik `ngrok` tunnel orqali sinovdan o‘tmoqda. Doimiy ishlash uchun:
- [ ] VPS (Ubuntu + Node.js 20+, Python 3, `ffmpeg`, `nginx`, `certbot`) tayyorlash.
- [ ] Tayyor ovoz banklari (`vois/`, `projects/*/voicebank/`, `projects/*/assets/`, `projects/*/phrases/`) ni `rsync` bilan bir marta serverga yuklash.
- [ ] [deploy/d3animation.service](deploy/d3animation.service) ichida `VITE_ALLOWED_HOSTS` ga haqiqiy domen nomini yozib `systemd` xizmatini yoqish (`curl http://127.0.0.1:5173/api/health`).
- [ ] [deploy/nginx.conf](deploy/nginx.conf) ni domen bilan ulab, `certbot --nginx` orqali doimiy **HTTPS (SSL)** olish.

---

## 3. Release Imzo Kaliti, Real Qurilma Testi va Play Market Nashri
- [ ] Play Market uchun `.jks` release kalitini (`keytool`) yaratish va [android/keystore.properties.example](android/keystore.properties.example) asosida `android/keystore.properties` ni to‘ldirish.
- [ ] [android/local.properties](android/local.properties) dagi `PROD_BASE_URL` ni vaqtinchalik `ngrok` o‘rniga haqiqiy doimiy HTTPS domeningizga almashtirish (`versionCode` / `versionName` ni kerak bo‘lsa oshirish) va `make apk` orqali imzolangan `apks/app-release.aab` olish.
- [ ] Real **Android TV** (yoki Android Studio 1080p/4K TV emulyatori) va telefonda pult (`↑ ↓ ← →`, `OK`, `Back`, `Play/Pause`), audio autoplay, qo‘lda URL kiritish hamda barcha 8 ta yo‘nalishni sinovdan o‘tkazish.
- [ ] **Google Play Console** sozlamalarini to‘ldirib `apks/app-release.aab` ni yuklash:
  - Privacy Policy URL (`https://<domeningiz>/privacy.html`)
  - Target Audience (**Bolalar / Families Policy** — reklama va tracking yo‘q)
  - Form factors → **Android TV** ni yoqish
  - Telefon skrinshotlari + kamida `2` ta `1920×1080` Android TV skrinshoti, hamda [public/icons/](public/icons/) dagi `icon-512.png`, `tv-banner.png` (`320×180`) va `feature-graphic.png` (`1024×500`) ni yuklash.

---

## 4. 100 talik "Spot the Difference" (`projects/spot-difference/`) — Qolgan Rasmlarni Generatsiya Qilish

> [!IMPORTANT]
> Foydalanuvchi *"100 talik spot differensning qolgan rasmlarini generate qil"* (yoki *"keyingi mavzularni davom ettir"*) deganda, [themes_100.json](projects/spot-difference/data/themes_100.json) ichidagi hali `"ready"` bo‘lmagan (`"bg_ready"` va `"planned"`) mavzular uchun **Nano Banana (`image-generator` subagenti)** orqali fon va `4×2` prop rasmlarini yaratib, tizimga ulash tushuniladi.

### Joriy Holatni Tekshirish (Har Safar Boshlashdan Oldin)
`themes_100.json` dagi haqiqiy holat va keyingi navbatdagi mavzularni terminalda ko‘rish:
```bash
python3 -c 'import json; from collections import Counter; d=json.load(open("projects/spot-difference/data/themes_100.json")); ts=[t for c in d["categories"] for t in c["themes"]]; print(dict(Counter(t["status"] for t in ts))); print("bg_ready:", [t["id"] for t in ts if t["status"]=="bg_ready"]); print("next planned:", [t["id"] for t in ts if t["status"]=="planned"][:10])'
```
*(2026-12-30 holatiga: `24` ta `ready`, `1` ta `bg_ready` (`forest_cabin`), `75` ta `planned` (`ski_lodge`, `autumn_park`, `sakura_garden`, ...)).*
> **Keyingi qadam (server yuklamasi tushganda):** avval `forest_cabin` ning `4×2` prop rasmlarini (`propsSheetPrompt`) yaratib to‘liq tugatish, so‘ng `ski_lodge` dan davom ettirish.

---

### Rasm Generatsiya Qilish va Ulash Qoidalari (Agent Uchun Ko‘rsatma)

1. **Qaysi vositadan foydalaniladi:**
   - Lokal muhitda tashqi rasm-generatsiya API kaliti/CLI yo‘q; barcha rasmlar **o‘rnatilgan `image-generator` subagenti (Nano Banana / `generate_image`)** orqali yaratiladi.
2. **QAT’IY QOIDA — Sekventsial (1 tadan) chaqirish:**
   - `image-generator` subagentini **hech qachon parallel (bir nechta birdaniga) chaqirmang** — parallel so‘rovlar serverda `HTTP 503 UNAVAILABLE` beradi. Har safar **faqat 1 ta** `image-generator` chaqiring; u tugagach keyingisini boshlang.
3. **Kvota limiti (`HTTP 429`):**
   - Nano Banana bitta ~5 soatlik oynada taxminan ~11 ta rasm beradi. Agar `HTTP 429 RESOURCE_EXHAUSTED` chiqsa, darhol to‘xtang, ungacha tayyor bo‘lgan barcha mavzularni saqlab/tekshirib qo‘ying va kvota tiklanish vaqtini foydalanuvchiga ayting.
4. **Navbat tartibi:**
   - Avval `"bg_ready"` mavzularni tugating (`assets/scenes/<id>.png` allaqachon bor, faqat `propsSheetPrompt` kerak — `1` ta rasm bilan mavzu tayyor bo‘ladi), so‘ng `"planned"` mavzularni tartib bilan davom ettiring (`bgPrompt` + `propsSheetPrompt`).
5. **Har bir mavzuni to‘liq integratsiya qilish tartibi (saqlanmasdan keyingi mavzuga o‘tmaslik):**
   - **A. Generatsiya:**
     - Fon (`bgPrompt`): `AspectRatio: 3:2`, matnsiz/odamsiz/bo‘sh yuzali.
     - Proplar (`propsSheetPrompt`): `AspectRatio: 16:9`, `PURE SOLID WHITE (#FFFFFF)` fonda aniq `4×2` jadval (`1-4` yuqorida, `5-8` pastda, soyasiz, chiziqsiz, ustma-ust tushmasdan).
   - **B. Kesish va saqlash ([add_theme_assets.py](projects/spot-difference/scripts/add_theme_assets.py)):**
     ```bash
     python3 projects/spot-difference/scripts/add_theme_assets.py --theme <id> --bg <raw_bg_path> --sheet <raw_sheet_path>
     ```
     - Fon `990×636` PNG bo‘lib `projects/spot-difference/assets/scenes/<id>.png` ga, `8` ta prop esa shaffof RGBA PNG bo‘lib `projects/spot-difference/assets/props/<id>/<prop>.png` ga saqlanadi.
     - Agar tutqich/ramka/shisha ichida yopiq oq fon bo‘laklari qolib ketsa (`lantern_old` kabi), neytral oq piksellarni shaffof qiling.
   - **C. Vizual `slots` kalibrlash ([catalog.json](projects/spot-difference/data/catalog.json)):**
     - `assets/scenes/<id>.png` ustiga koordinata to‘ri chizib `read_file` bilan ko‘ring va barcha sirtlar (tokcha, stol, pol, osmon va h.k.) uchun `x`, `bottomY`, `height`, `maxWidth`, `shadow` (`0` osmon obyektlari uchun), `zone`, `noTilt`, `allow` qiymatlarini `catalog.json` ga qo‘shing (`props` bo‘limida `uz`, `en`, `hue`, `asym`, `tilt` bilan birga).
     - Test render chizib `read_file` orqali hamma prop o‘z yuzasida turganini va bir-birini to‘sib qo‘ymaganini tekshiring.
   - **D. Holatni yangilash va tekshirish:**
     - [themes_100.json](projects/spot-difference/data/themes_100.json) (`status: "ready"`, `readyCount`) va [build_scenarios_100.py](projects/spot-difference/scripts/build_scenarios_100.py) ni sinxron yangilang (agar faqat fon tayyor bo‘lsa `"bg_ready"` qilib belgilang).
     - Yakunda `node projects/spot-difference/scripts/render.mjs --list` va `generateSpotFrames` orqali barcha yangi sahnalar `5` tadan farq yasashini tekshiring.
