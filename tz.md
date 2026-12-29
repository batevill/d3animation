# Texnik Topshiriq (TZ): Shorts Animation Studio — Server + Online APK (Android TV & Mobil)

## 1. Loyiha Maqsadi va Tanlangan Arxitektura

Loyihani **Play Market** orqali **Android TV** va **Android mobil** qurilmalarga **Online WebView / TWA APK** ko‘rinishida chiqarish, bunda barcha doimiy yangilanishlar markaziy server orqali foydalanuvchilarga ilovani qayta yuklamasdan yetib borishi hamda mavjud ~640 MB tayyor ovoz banklari serverda saqlanib, videolar jonli generatsiya qilinishini ta’minlash.

### Tanlangan model: Server + Online APK
- **Backend / Media Server (VPS):**
  - Loyiha kodlari (`dist/` + Vite preview/API server) hamda tayyor audio banklar (`vois/uz`, `vois/en`, `projects/*/voicebank`, `projects/*/phrases`, `projects/*/assets`) serverda bir marta joylashtiriladi.
  - `/api/counting-intro`, `/api/counting-word`, `/api/quiz-build`, `/api/math-build`, `/api/country-build`, `/api/spot-build` API lari serverdagi `python3` va `ffmpeg` orqali audio hamda `timeline.json` ni tayyorlaydi.
  - Har safar dizayn, yangi hayvon, meva yoki funksional qo‘shilganda faqat server yangilanadi — Play Market ga qayta APK/AAB yuklash talab etilmaydi.
- **Mijoz Ilovasi (Android TV + Telefon APK/AAB):**
  - Yengil Android wrapper ilovasi (Android TV da **Chrome shart bo‘lmasligi** va audio autoplay muammosiz ishlashi uchun **Native WebView Wrapper** asosiy variant sifatida, TWA esa zaxira/qo‘shimcha variant sifatida ko‘riladi).

---

## 2. Hozirgi Holat Auditi va Bartaraf Qilinadigan Muammolar

| Yo‘nalish | Hozirgi holat (fayllar bo‘yicha) | TV / APK uchun muammo |
| :--- | :--- | :--- |
| **Ekran nisbati (`16:9` vs `9:16`)** | `counting-train` (`drawWorld.js`), `kids-quiz` (`quizScene.js`), `math-quiz` (`mathScene.js`) da `isWide = W >= H * 1.1` bor. Ammo `world-countries` (`worldScene.js`, `player.html`), `spot-difference` (`spotScene.js`, `player.html`) va `odd-one-out-3d` (`index.html`, `main.js`) qat’iy `1080×1920` (`9:16`) da ishlaydi. | TV (`16:9`) ekranida 3 ta yo‘nalish faqat o‘rtada tor vertikal ustun bo‘lib chiqadi, ikki yoni katta qora bo‘shliq bo‘lib qoladi. |
| **TV Overscan (chetki qirqilish)** | `.top-bar`, `.hub-nav` (`shared/mobileLayout.css`) va `drawChannelBadge` ekran chetidan `16–18px` masofada turadi. | Ko‘plab televizorlarda chetdagi `3–5%` hudud (overscan) qirqilib, tugmalar ko‘rinmay qolishi mumkin. |
| **Canvas aniqligi (HiDPI / 4K)** | Pleyerlarda `canvas.width = window.innerWidth` ishlatilgan (`devicePixelRatio` qo‘llanmagan). | Android TV WebView mantiqiy viewporti kichikroq (`960×540`, `dpr=2`) bo‘lganda chizmalar xiraroq ko‘rinadi. |
| **TV Pult (D-pad) boshqaruvi** | Sahifalarda pult (`↑ ↓ ← →`, `OK/Enter`, `Back`) uchun fokus navigatsiyasi va `:focus-visible` ko‘rinadigan ramkalar yo‘q. | Televizorda sensorli ekran yo‘qligi sabab foydalanuvchi qaysi karta yoki tugmada turganini ko‘ra olmaydi. |
| **Formalar va ekran klaviaturasi** | `<input type="number">` va native `<select>` lar ishlatilgan. | Pult bilan son kiritish qiyin; ekran klaviaturasi TV ekranining yarmini yopib qo‘yadi. |
| **View Guard va Watermark** | `shared/browserGuard.js` da `blur`/`visibilitychange` da `"▶ Davom etish"` pardasi va ekran bo‘ylab suzib yuruvchi `VIEW ONLY • ...` watermark mavjud. | TV da pleyer o‘ynab turganda suzuvchi yozuv xalaqit beradi; fokus o‘zgarishida video to‘xtab qolishi mumkin. |
| **Audio Autoplay va CORS/HTTPS** | Hozir server HTTP (`localhost:5173`) da; brauzerda `AudioContext` foydalanuvchi bosishini kutadi (`manual-play-btn`). | APK/TWA va TV WebView uchun HTTPS majburiy; TV pultda qo‘shimcha bosishlarsiz audio o‘ynashi kerak. |
| **Ko‘p foydalanuvchili yuklama** | `/api/*` har so‘rovda yangi `spawn("python3", ...)` va vaqtinchalik sessiya (`web_sessions`) ochadi. | Bir nechta TV/telefon bir vaqtda kirsa CPU yuklanishi va bir xil mashg‘ulotlar qayta yig‘ilishi mumkin. |

---

## 3. Bosqichma-Bosqich Amalga Oshirish Rejasi

### 1-Bosqich: TV Safe-Zone (Overscan), Canvas Sifati va Player Guard Moslashuvi
**Maqsad:** Mavjud barcha sahifalar TV ekranida qirqilmasdan, tiniq va ortiqcha himoya pardalarisiz ishlashi.

1. **TV rejimini aniqlash (`shared/tvDetect.js`):**
   - URL parametri (`?tv=1` / `?app=1`), Android WebView User-Agent (`Android TV`, `BRAVIA`, `AFT`, `Shield`, `MiTV`, `Tizen`) va katta ekran + pult (`pointer: none` / `any-hover: none` + `min-width: 960px`) orqali `body.studio-tv` klassini yoqish.
2. **Overscan Xavfsiz Chegaralari (`shared/mobileLayout.css`):**
   - `body.studio-tv` da barcha containerlar uchun kamida **`48px` yon (`left/right`)** va **`28–36px` ustki/pastki (`top/bottom`)** xavfsiz padding belgilash.
   - `.top-bar`, `.hub-nav` va kanvasdagi `TinyMind123` / progress strip elementlarini `safeInset` hisobga olib ichkariga surish.
3. **HiDPI / 4K Canvas Tiniqligi:**
   - `counting-train`, `kids-quiz`, `math-quiz`, `world-countries` va `spot-difference` pleyerlarida `dpr = Math.min(window.devicePixelRatio || 1, 2)` ni hisobga olib ichki buffer hajmini `innerWidth * dpr` × `innerHeight * dpr` ga sozlash (mantiqiy koordinatalarni saqlagan holda `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` bilan chizish).
4. **TV / APK rejimida `browserGuard.js` ni moslashtirish:**
   - Ilova/TV rejimida (`?app=1` yoki `studio-tv`) suzib yuruvchi `VIEW ONLY` watermark ni va tasodifiy `blur` pardasini o‘chirish (faqat haqiqiy `visibilitychange` — uyga chiqish/ilova yopilishida audioni pauza qilish qoladi).
   - TV da `.top-bar` boshqaruv paneli video boshlangandan `3–4` soniyadan keyin avtomatik yashirinishi (`fade out`), pultda biror tugma bosilganda yana chiqishi kerak.

---

### 2-Bosqich: `9:16` Yo‘nalishlarni TV `16:9` Keng Ekranga Moslash
**Maqsad:** Televizor ekranida qora yon bo‘shliqlarsiz barcha 8 ta yo‘nalish chiroyli to‘liq ekranda ko‘rinishi.

1. **Dunyo Davlatlari (`projects/world-countries/`):**
   - [worldScene.js](file:///home/dilshod/projects/sinov/d3animation/projects/world-countries/src/worldScene.js) ga `isWide = W >= H * 1.1` rejimi qo‘shish:
     - Chap tarafda (`~44%`) — 3D globus va kattalashtirilgan davlat xaritasi.
     - O‘ng tarafda (`~56%`) — davlat nomi, poytaxt, aholi, maydon kartalari va qiziqarli fakt.
   - [world-countries/player.html](file:///home/dilshod/projects/sinov/d3animation/projects/world-countries/player.html) va `player.js` da `exportMode` bo‘lmaganda canvas ni `window.innerWidth × window.innerHeight` ga kengaytirish (`export=1` da `1080×1920` o‘zgarishsiz qoladi).
2. **5 ta Farqni Top (`projects/spot-difference/`):**
   - [spotScene.js](file:///home/dilshod/projects/sinov/d3animation/projects/spot-difference/src/spotScene.js) ga `isWide = W >= H * 1.1` qo‘shish:
     - `9:16` da rasm `A` va `B` ustma-ust chiqadi; `16:9` TV da rasm **`A` chapda, `B` o‘ngda** yonma-yon joylashadi, taymer va izoh esa yuqori/pastki markazda katta o‘lchamda ko‘rsatiladi.
   - [spot-difference/player.html](file:///home/dilshod/projects/sinov/d3animation/projects/spot-difference/player.html) va `player.js` ni keng ekran kanvasiga moslash.
3. **Farqlisini Top 3D (`projects/odd-one-out-3d/`):**
   - [odd-one-out-3d/src/main.js](file:///home/dilshod/projects/sinov/d3animation/projects/odd-one-out-3d/src/main.js) va `scene.js` da jonli ko‘rish (`!isExport`) uchun `16:9` ekran nisbatida kamerani kengaytirish (`camera.aspect = W / H`) va predmetlar panjarasini gorizontal ekranda qulay taqsimlash.
   - TV da chap yuqoridagi `#hud` ni ixcham TV-topbar ko‘rinishiga o‘tkazish va kerakli elementlargagina pult fokusini berish.

---

### 3-Bosqich: TV Pult (D-pad) Navigatsiyasi va Formalar UX
**Maqsad:** Sichqoncha va barmoq bo‘lmagan Android TV da pult bilan 100% qulay boshqarish.

1. **Umumiy Spatial D-pad Moduli (`shared/tvNav.js`):**
   - `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` bosilganda ekrandagi eng yaqin interaktiv elementga (`a.card`, `button`, `select`, `input`, `[tabindex]`) fokus ko‘chirish.
   - `Enter` / `DPAD_CENTER` bosilganda fokusdagi tugmani bosish; `Escape` / `Backspace` (TV `Back`) da esa:
     - Til modalida — yopish;
     - Pleyerda — forma sahifasiga (`back-btn`) qaytish;
     - Formada — Bosh sahifaga (`hub-back-btn`) qaytish.
2. **Aniq Ko‘rinadigan Fokus Dizayni (`shared/mobileLayout.css`):**
   - Barcha tugma, karta, select va inputlarga kuchli `:focus-visible` stili (`outline: 4px solid #ffd43b`, `box-shadow`, yengil `transform: scale(1.03)`).
   - Bosh sahifa (`/index.html`) ochilganda `#lang-gate` bo‘lsa fokus avtomatik **`O‘zbekcha`** tugmasiga, aks holda **1-kartaga (`Sonlar Poyezdi`)** qo‘yiladi.
3. **TV da Input va Select larni Qulaylashtirish:**
   - Forma sahifalarida (`counting-train`, `kids-quiz`, `math-quiz`) `<input type="number">` yoniga `-` / `+` pult tugmachalari qo‘shish (yoki TV rejimida tayyor tezkor qadam tugmalari: masalan `0..10`, `0..20`, `0..100`), toki TV ekran klaviaturasi ochilib ekranni berkitmasin.
   - Pleyerda TV pult yordamida: `MediaPlayPause` / `OK` — Pauza/Davom, `Left/Right` — Qayta o‘ynash yoki Yangi randomga o‘tish.

---

### 4-Bosqich: Production Server, HTTPS, Keshlash va Barqarorlik
**Maqsad:** Serverda barqaror ishlash, ko‘p foydalanuvchiga dosh berish, HTTPS/TWA mosligi va tezkor yangilash.

1. **Production Server va Reverse Proxy:**
   - Loyihani `npm run build` qilib, backend serverni (`vite preview` yoki alohida Node HTTP API serveri) **PM2** yoki **`systemd`** xizmati sifatida doimiy ishga tushirish.
   - Oldiga **Nginx** yoki **Caddy** qo‘yib **HTTPS (Let's Encrypt SSL)** ulash (Play Market APK/TWA va zamonaviy Web Audio API uchun HTTPS majburiy).
   - `VITE_ALLOWED_HOSTS` ga haqiqiy domen nomini kiritish.
2. **Audio Keshlash va Navbat (Queue) Himoyasi:**
   - Hozir `/api/quiz-build`, `/api/math-build`, `/api/country-build`, `/api/spot-build` har so‘rovda yangi sessiya yaratadi ([vite.config.js](file:///home/dilshod/projects/sinov/d3animation/vite.config.js)).
   - Bir xil parametrli so‘rovlar (`topic + lang + seed + count + pool + scene` yoki `country + lang`) uchun **tayyor natija keshini (masalan, so‘nggi 200–500 natija)** saqlash — qayta kirilganda 0.05 soniyada javob qaytadi.
   - Bir vaqtda ishlaydigan `python3` jarayonlari sonini cheklash (masalan maksimal `4` ta parallel worker + navbat) — ko‘p TV birdan kirsa server qotib qolmasligi uchun.
   - `counting-train` (`make_intro.py`) va `math-quiz` dagi `edge-tts` so‘rovlariga timeout va xavfsiz fallback qo‘yish.
3. **Tezkor Yangilash Jarayoni (`deploy.sh`):**
   - `git pull && npm ci --omit=dev && npm run build && systemctl restart d3animation` — bunda `vois/` va `voicebank/` papkalari serverda o‘z joyida qoladi, faqat yangi kod/chizmalar yangilanadi (downtime 1–2 soniya).

---

### 5-Bosqich: Android TV + Mobil APK/AAB Yaratish (Play Market uchun)
**Maqsad:** Telefon va Android TV ga mos bitta (yoki alohida TV track) `.aab` fayl tayyorlash.

1. **Wrapper Texnologiyasini Tanlash:**
   - **Tavsiya (Android Native WebView Wrapper — Kotlin):**
     - Chrome o‘rnatilmagan Android TV box/televizorlarda ham kafolatli ishlaydi.
     - `webSettings.mediaPlaybackRequiresUserGesture = false` yoqiladi → bolalar pleyerlarida ovoz "▶ Boshlash" ni kutmasdan avtomatik boshlanadi.
     - `onBackPressed` / `KeyEvent.KEYCODE_BACK` WebView tarixi yoki ilova chiqish dialogiga to‘g‘ri bog‘lanadi.
     - Internet uzilganda chiroyli mahalliy **"Internet aloqasini tekshiring / Qayta urinish"** ekrani ko‘rsatiladi (pult bilan bosiladigan).
   - *(Qo‘shimcha variant — Bubblewrap/TWA)*: Agar faqat Chrome bor mobil/TV ga yengil wrapper kerak bo‘lsa, `public/.well-known/assetlinks.json` ni serverga qo‘yib TWA yig‘ish mumkin.
2. **AndroidManifest.xml (TV + Mobil Yagona AAB Talablari):**
   - `LAUNCHER` (telefon uchun) **va** `LEANBACK_LAUNCHER` (Android TV bosh ekrani uchun).
   - `<uses-feature android:name="android.hardware.touchscreen" android:required="false" />`
   - `<uses-feature android:name="android.software.leanback" android:required="false" />`
   - `android:banner="@drawable/tv_banner"` (`320×180 px` PNG TV ikonka) + standart ilova ikonkalari.
   - `android:screenOrientation="unspecified"` (TV da gorizontal, telefonda erkin).
   - TV uchun URL oxiriga `?tv=1&app=1` yoki maxsus `User-Agent` / `X-App-Client` qo‘shish — shunda veb-ilova TV da pult va overscan rejimini avtomatik yoqadi.

---

### 6-Bosqich: Testlash va Play Market Moderatsiyasidan O‘tkazish
**Maqsad:** Play Market rad etishlarisiz muvaffaqiyatli nashr qilish.

1. **Emulyator va Real Qurilma Testlari:**
   - Android Studio **Android TV (1080p va 4K)** emulyatorida pultning barcha tugmalari (`↑ ↓ ← →`, `OK`, `Back`) bilan barcha 8 ta yo‘nalishni to‘liq sinovdan o‘tkazish.
   - Chetlarda tugmalar/matnlar qirqilmaganini (`overscan`) va barcha matnlar uzoq masofadan o‘qilishini tekshirish.
   - Telefon (vertikal) va planshet ekranlarida tekshirish.
2. **Play Market Siyosati va Bolalar Kontenti (Families Policy):**
   - Ilova bolalarga mo‘ljallangani uchun Play Console da **Target Audience (Bolalar)** bo‘limi to‘ldiriladi: uchinchi tomon tracking/analytics/reklama SDK lari qo‘shilmasligi kerak.
   - **Privacy Policy** sahifasi (domen ostida, masalan `/privacy.html`) tayyorlanishi shart.
   - Play Store grafik materiallari:
     - Telefon skrinshotlari (kamida 2–4 ta)
     - **Android TV skrinshotlari (16:9, `1920×1080`)** — kamida 2 ta
     - **TV Banner (`320×180`)**, App Icon (`512×512`), Feature Graphic (`1024×500`).

---

## 4. Tavsiya Etiladigan Ish Tartibi (Qisqa Xarita)

1. **1–3-bosqichlarni** birinchi bo‘lib hozirgi repoda bajarish (TV safe-area, D-pad pult boshqaruvi, `world-countries` / `spot-difference` / `odd-one-out-3d` ni `16:9` ga moslash, `browserGuard` ni TV ga moslash) va brauzer/emulyatorda sinash.
2. **4-bosqich** — serverni tayyorlash (HTTPS + Nginx/Caddy + PM2 + audio kesh va queue).
3. **5–6-bosqichlar** — Android Studio da WebView APK/AAB yig‘ib, Android TV emulyatorida tekshirib Play Market ga joylash.
