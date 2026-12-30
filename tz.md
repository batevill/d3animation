# Qolgan Ishlar Ro‘yxati (`tz.md`) — VPS Server, APK va Play Market

> [!NOTE]
> TV (`16:9`) sahnalar, pult (D-pad) boshqaruvi, overscan, HiDPI canvas, `browserGuard` moslashuvi, server kesh/navbat himoyasi (`vite.config.js`), deploy skriptlari (`deploy/`), Play Market grafika/Privacy Policy (`privacy.html`, `public/`) hamda Android TV + Mobil `WebView` loyihasi (`android/`, shu jumladan URL ishlamasa qo‘lda URL kiritish oynasi) **bajarib bo‘lingan**.
>
> `100` talik *"5 ta Farqni Top"* uchun qolgan `81` ta sahna rasmlarini generatsiya qilish vazifalari esa alohida [TZ.md](TZ.md) faylida yuritiladi.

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
