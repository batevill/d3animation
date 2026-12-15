# Texnik Topshiriq (TZ) — Rejalashtirilgan Ishlar

> [!NOTE]
> Tugallangan barcha tizimlar va imkoniyatlar (`counting-train`, Dinamik Poyezd, `kids-quiz` ranglar/hayvonlar/`fruits` 1..N sanash, `world-countries` navbatli tizim, `Node Skia` eksporti, `Makefile` buyruqlari) hujjati [README.md](README.md) ga ko‘chirilgan. Ushbu faylda **faqat hali bajarilmagan** ishlar saqlanadi.

---

## 1. Dunyo Davlatlari (`projects/world-countries/`) — To‘liq Inglizcha (`en`) Kontent

### Muammo va Maqsad
Hozir [dunyo_davlatlari_statistikasi_195.xlsx](dunyo_davlatlari_statistikasi_195.xlsx) da poytaxtlar va qiziqarli faktlar faqat o‘zbek tilida bo‘lgani uchun `make country-en` rejimida poytaxt o‘zbekcha imloda (`Nyu-Dehli`, `Pekin`, `Vashington`) chiqadi, `fact` bosqichida esa umumiy reyting aytiladi. Barcha `195` ta davlat uchun `en` videolarini ham to‘liq tabiiy ingliz tiliga o‘tkazish kerak.

### Talablar
1. **Ma’lumotlar bazasi ([countries.json](projects/world-countries/data/countries.json)):**
   - Barcha `195` ta davlat uchun aniq inglizcha poytaxt nomi (`capitalEn`, masalan `New Delhi`, `Beijing`, `Washington, D.C.`, `Tashkent`, `Cairo`) qo‘shish.
   - Barcha `195` ta davlat uchun qisqa va bolalarga tushunarli inglizcha qiziqarli fakt (`factEn`) hamda `regionEn` maydonlarini qo‘shish.
2. **Audio, sahna va metadata (`build_audio.py`, `worldScene.js`):**
   - `lang == "en"` bo‘lganda `capitalEn`, `regionEn` va `factEn` matnlaridan foydalanish (ekran, TTS nutq va YouTube `.txt` tavsifida).

### Tekshiruv mezonlari
- [ ] Barcha `195` ta davlatda `capitalEn`, `regionEn` va `factEn` to‘liq va imloviy to‘g‘ri bo‘lishi.
- [ ] `make country-en` da poytaxt, mintaqa va fakt tabiiy `en-US` ovozida aytilishi hamda `make build` xatosiz yakunlanishi.
