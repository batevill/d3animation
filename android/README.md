# Android TV & Mobil Ilova (`android/`) — Play Market Qo‘llanmasi

Ushbu papka **Android TV** va **Android telefon/planshetlar** uchun yagona **Online WebView** Android Studio loyihasidir.

## 1. Xususiyatlari
- **Bitta AAB — Telefon + Android TV:** `AndroidManifest.xml` da `LAUNCHER` va `LEANBACK_LAUNCHER`, hamda `tv_banner.png` (`320×180`) va `ic_launcher` ikonkalari tayyor qo‘yilgan.
- **TV Avto-Aniqlash:** Televizorda ochilganda URL ga avtomatik `?app=1&tv=1` qo‘shiladi (overscan `56px` chekka joy, D-pad pult boshqaruvi, `VIEW ONLY` watermark o‘chirilishi).
- **Audio Autoplay:** `mediaPlaybackRequiresUserGesture = false` yoqilgani sabab dars ovozlari ortiqcha tugmasiz boshlanadi.
- **Play Market Families Policy Mos:** Ilovada reklama, analytics va foydalanuvchi ma’lumot yig‘uvchi SDK lar umuman yo‘q.
- **Oflayn Ekran:** Internet uzilganda pult bilan bosiladigan chiroyli `"Qayta urinish"` ekrani chiqadi.

---

## 2. Lokal Tarmoqda (LAN) Tez Sinab Ko‘rish

1. Kompyuteringizda dev/preview serverni ochiq qiling (`ufw allow from 172.16.129.0/24 to any port 5173 proto tcp`).
2. `android/local.properties.example` dan `android/local.properties` yarating (`sdk.dir` va `DEBUG_BASE_URL=http://172.16.129.132:5173`).
3. Android Studio da **`android/`** papkasini oching → **Debug (`uz.tinymind.studio.debug`)** ni telefon yoki **Android TV Emulator (1080p)** da ishga tushiring.

---

## 3. Play Market Uchun Release `.aab` Yig‘ish

1. `android/local.properties` da haqiqiy HTTPS domeningizni yozing:
   ```properties
   PROD_BASE_URL=https://sizning-domeningiz.uz
   ```
2. Kalit (`keystore`) yarating (1 marta, xavfsiz saqlang!):
   ```bash
   keytool -genkey -v -keystore android/tinymind-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias tinymind
   ```
3. `android/keystore.properties.example` ni `android/keystore.properties` qilib nusxalang va parollarni yozing.
4. Android Studio da **Build → Generate Signed App Bundle / APK → Android App Bundle (`release`)** ni bosing (yoki `./gradlew bundleRelease`).

---

## 4. Play Market Console Tekshiruv Ro‘yxati
- **Privacy Policy URL:** `https://sizning-domeningiz.uz/privacy.html` (allaqachon `public/privacy.html` da tayyor!)
- **App Icon (`512×512`), TV Banner (`320×180`), Feature Graphic (`1024×500`):** `public/icons/` papkasida tayyor.
- **Target Audience (Bolalar):** Ad-free / No tracking — Families Policy ga to‘liq mos.
- **Android TV bo‘limi:** Release → Setup → Advanced settings → Form factors → **Android TV** ni yoqib, kamida 2 ta `1920×1080` TV skrinshot yuklang.
