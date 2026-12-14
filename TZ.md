# Texnik Topshiriq (TZ) — Rejalashtirilgan Ishlar

> [!NOTE]
> Tugallangan barcha tizimlar va imkoniyatlar (`counting-train`, Dinamik Poyezd, `kids-quiz` ranglar/hayvonlar, `world-countries` navbatli tizim, `Node Skia` eksporti, `Makefile` buyruqlari) hujjati [README.md](README.md) ga ko‘chirilgan. Ushbu faylda **faqat hali bajarilmagan** ishlar saqlanadi.

---

## 1. Mevalar va Sanash Viktorinasi (`projects/kids-quiz/` — `fruits`)

### Maqsad
`projects/kids-quiz/` ichida **AI-siz interaktiv bolalar videolari** turkumidagi navbatdagi mavzu — **`fruits` (Mevalar va 1..N sanash)** yo‘nalishini `uz` va `en` tillarida ishlab chiqish.

### Chiqish Papkalari (`videos/`)
- `videos/fruits/uz/learn_fruits_<timestamp>.mp4` + `.txt`
- `videos/fruits/en/learn_fruits_<timestamp>.mp4` + `.txt`

### Talablar
1. **Deklarativ ma’lumotlar va mavzu moduli:**
   - `projects/kids-quiz/scenarios/fruits_pool.json` — boshlang‘ich mevalar (`Apple`, `Banana`, `Orange`, `Strawberry` va boshqa kengaytiriladigan to‘plam) hamda ularning belgisi (`enLook` / `uzLook`), savol (`enQuestion` / `uzQuestion`), sanash soni (`count: 1..N`) va fakti.
   - `projects/kids-quiz/src/topics/fruits.js` — mavzu tanlash va tartiblash yordamchisi (`topicUtils.js` asosida).
2. **Vektor meva obyektlari (`projects/kids-quiz/src/props/fruitProps.js`):**
   - `apple`, `banana`, `orange`, `strawberry` (va qo‘shimcha mevalar) uchun `silhouette` va `revealed` deterministik Canvas chizmalari (`Math.random()` siz).
3. **Sanash bosqichi (`practice_count`) va `quizScene.js`:**
   - 4–5 bosqichli ritm: `intro_clue` (meva ta’rifi) → `question_wait` (`3-2-1` taymer) → `reveal_answer` (meva ochilishi va nomi) → `practice_count` (ekranda `1` dan `N` gacha mevalar navbat bilan *pop* animatsiyasi bilan chiqib sanalishi).
4. **Audio va ovoz banki (`scripts/build_audio.py`, `scripts/build_voicebank.py`):**
   - Mevalarni `1..N` gacha sanashda mavjud `vois/{uz,en}/<voice>/<n>.mp3` son kliplaridan hamda `pop` / `tada` SFX laridan foydalanish.
   - `fruits` iboralarini `voicebank/` ga qo‘shish.
5. **CLI, `Makefile` va Preview:**
   - `render.mjs`, `index.html`, `vite.config.js` va `Makefile` (`make fruits`, `make fruits-en`) ga `--topic fruits` ni ulash.
   - [YouTube.md](YouTube.md) va `TITLE <= 100` belgi qoidasi bo‘yicha `.txt` metadata yaratish.

### Tekshiruv mezonlari
- [ ] `make fruits` va `make fruits-en` buyruqlari `videos/fruits/{uz,en}/` papkasiga `.mp4` va `.txt` yaratishi (`TITLE <= 100` belgi).
- [ ] `practice_count` bosqichida `1..N` meva chizmalari va `vois/{uz,en}/` ovozlari aniq sinxron yurishi.
- [ ] `Node Skia` (`8` worker) renderida miltillash yo‘qligi hamda `make build` xatosiz yakunlanishi.

---

## 2. Dunyo Davlatlari (`projects/world-countries/`) — To‘liq Inglizcha (`en`) Kontent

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
