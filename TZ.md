# Texnik Topshiriq (TZ) — Counting Train Videolari Arxitekturasi va Imkoniyatlari

**Loyiha:** `d3animation` (`projects/counting-train/`)  
**Maqsadli auditoriya:** 3–5 yoshli bolalar (YouTube Shorts va uzun o‘quv videolari, UZ / EN)  
**Holat:** Asosiy funksionallik yakunlangan (`0..1000` ovoz banki, Node Skia parallel eksporti va avtomatik YouTube metadata tayyor); `5`-bo‘limdagi dinamik poyezd hamda `6`-bo‘limdagi AI-siz interaktiv o‘quv videolari (`colors`, `animals`, `fruits`) rejalashtirilgan

---

## 1. Loyiha Maqsadi
`counting-train` videolari qisqa (`0..5`, `0..10`) hamda uzun (`0..100`, `200..300`, `900..1000`, `0..1000`) oraliqlarda bir xil bolalar darsi ritmini (`1.40s` minimal takt, `0.84x` nutq tezligi, `0.55s` minimal pauza) saqlagan holda bolaning diqqatini oxirigacha ushlab turish (YouTube retention) va o‘zbek hamda ingliz tillarida sonlarni ko‘rgazmali o‘rgatish uchun ishlab chiqilgan.

---

## 2. Tizim Arxitekturasi
- **Kadr va eksport:** `1080×1920`, `30 fps`, deterministik `Canvas 2D` vektor grafika (`projects/counting-train/src/drawWorld.js`).
  - Asosiy eksport: Chrome’siz `Node Skia` (`@napi-rs/canvas`) + `SharedArrayBuffer` halqali `8` workerli parallel rendering va xom `RGBA` → `FFmpeg` (`-preset veryfast -crf 18`) ([exportNodeCanvas.mjs](projects/counting-train/scripts/exportNodeCanvas.mjs)).
  - Zaxira va boshqa loyihalar: `shared/exportVideo.mjs` (`counting-train` uchun `--chrome` / `--png`; HTML/CSS overlayli `map-facts` va `road-rules` uchun `png-screenshot` `-preset medium`).
- **Personajlar:** `9` ta vektor hayvoncha (`projects/counting-train/src/animals.js`), `1.5s` qadam bilan `3.0s` ko‘rinadi, `3×3` xavfsiz zonalarda chiqadi.
- **Markaziy ko‘rinish:** Yuqorida oxirgi sonlar qatori, markazda katta konturli son va uning ostida o‘qiladigan so‘z kartochkasi (`"NOL"`, `"TO‘QQIZ YUZ YIGIRMA IKKI"`, `"MING"`, …). Kartochka osti qo‘shimcha blok va sharlarsiz toza saqlanadi.
- **Audio:** `19.2s` (`64` qadam, `C – G – Am – F/G`) li ko‘p akkordli marimba kuyi (`marimba_loop.mp3` / `marimba_loop_v2.wav`), har sonda *pop*, `10`/`100` marralarida ko‘tariluvchi arpejio, har `1.5s` da ixtiyoriy hayvoncha *bloop* ovozi, hamda `25`/`50` ta sonda rag‘bat iboralari va yakuniy `outro`.
- **Ovoz banki:** `vois/uz/` (`9` ta ovoz × `0..1000` = `9,009`) va `vois/en/` (`7` ta ovoz × `0..1000` = `7,007`), jami **`16,016`** ta son klipi; `projects/counting-train/phrases/` papkasida `48` ta ibora klipi (`outro.mp3`, `enc_0.mp3`, `enc_1.mp3`) va `marimba_loop.mp3`.

---

## 3. Funksional Imkoniyatlar

### F1. Dinamik Fon, Kun Vaqti, Quyosh/Oy Harakati va Ob-havo
- **Sahnalar sikli (`BACKDROP_THEMES`):** Har `10` ta sonda (`computeThemeState`) palitra `1.8s` ichida silliq almashadi:
  1. *Tonggi bog‘ (`morning`)* — yorqin moviy osmon, issiq quyosh.
  2. *Oltin peshin + Kamalak (`rainbow`)* — osmon bo‘ylab yarim shaffof pastel kamalak.
  3. *Pushti shafaq (`sunset`)* — iliq pushti-apelsin osmon gradienti.
  4. *Yulduzli sokin kecha (`night`)* — to‘q ko‘k osmon, `28` ta miltillovchi yulduz va kulcha oy.
- **Quyosh va oy harakati (`computeCelestialProgress`):** Quyosh kunduzgi bosqichlarda (`<=10` sonli videolarda butun video davomida, uzunroq videolarda har `40` talik siklning kunduzgi qismida) chapdan (`11%`) o‘ngga (`89%`) yoy bo‘ylab suzadi; tungi bosqichda (`30–39`, `70–79`, …) kulcha oy ham chapdan (`12%`) o‘ngga (`88%`) harakatlanadi.
- **Fayl:** `projects/counting-train/src/drawWorld.js`.

### F2. O‘nlik/Yuzlik Marralari va Sof Vektor Bezaklar
- **Vizual effekt (`drawMilestoneConfetti`):** Har nol bo‘lmagan o‘nlik (`10, 20, ...`) da `24` ta, yuzlik (`100, 200, ...`, `1000`) da `36` ta konfetti (`1.45s`) va `0.95s` li kengayuvchi oltin bayram halqasi chiqadi.
- **Vektor bezaklar (emojisiz):** Rag‘bat (`AWESOME!` / `ZO‘R!`) va yakun (`GREAT JOB!` / `BARAKALLA!`) kartochkalari tizim emoji shriftiga bog‘liq bo‘lmasligi uchun sof Canvas vektor `drawMiniStar` va `drawPartyCone` shakllari bilan chiziladi.
- **Audio effekt:** Oddiy sonlarda `0.12s` *pop*, `10`/`100` marralarida `3`/`4` notali arpejio; `>=30` ta sonli videolarda har `25` yoki `50` ta sondan keyin rag‘bat iborasi (`--encourage-every`, `?encourageEvery=...`).
- **Fayllar:** `projects/counting-train/src/drawWorld.js`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`, `projects/counting-train/scripts/build_audio.py`, `vois/generate_vois.py`.

### F3. Fon Musiqasi va Hayvonchalar Ovoz Effekti
- **Fon musiqasi (`ensure_marimba_loop`):** `19.2s` li `C – G – Am – F/G` akkordli marimba kuyi (`out/tts_tmp/marimba_loop_v2.wav`, `phrases/marimba_loop.mp3`; brauzerda `bgMusic.volume = 0.28`).
- **Hayvonchalar kirish tovushi (`mix_animal_bloops_fast` / `playSoftAnimalBloop`):** Har `1.5s` da yumshoq *bloop* qo‘shiladi (nutq paytida pasaytiriladi); `--no-animal-sfx` va `?animalSfx=0|1` orqali boshqariladi.
- **Fayllar:** `projects/counting-train/scripts/build_audio.py`, `projects/counting-train/phrases/marimba_loop.mp3`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`.

### F4. Poyezd Interaktivligi va Tozalangan Markaziy Ko‘rinish
- **Markaziy ko‘rinish:** Son chiqqanda katta konturli raqam va ostida o‘qiladigan so‘z kartochkasi ko‘rsatiladi (`player.js` da `0..1000+` uchun `numberToUzbek` va `numberToEnglish`, jumladan `1000` → `"ming"` / `"One thousand"`).
- **Poyezd (`drawTrain`):** Lokomotiv mo‘risidan har yangi sonda son rangidagi oq chegarali bug‘ xalqasi va `5` ta aylanuvchi `drawMiniStar` chiqadi; `5` ta vagon tepasida esa oxirgi `5` ta son (`n-4 .. n`) tablolarda aks etadi.
- **Kanal brendi (`drawChannelBadge`):** Har bir kadrda yuqori kichik sonlar qatori ostida (`H * 0.225`) yulduzchali ixcham `"TinyMind123"` nishoni chiziladi.
- **Fayl:** `projects/counting-train/src/drawWorld.js`, `projects/counting-train/src/player.js`.

### F5. Qadamli Sanash (`--step`) va Avtomatik YouTube Metadata
- **Qadam (`--step`):** `+1` / `-1` dan tashqari `--step 2`, `--step 5`, `--step 10` va ixtiyoriy qadamlar qo‘llab-quvvatlanadi; intro matni va audio tanlangan qadamga moslanadi.
- **YouTube `.txt` fayli:** `build_audio.py` + `render.mjs` [YouTube.md](YouTube.md) shabloni asosida qisqa va tayyor sarlavha, tavsif, hashtaglar va teglarni to‘g‘ridan-to‘g‘ri video bilan bitta papkada va bir xil nomda saqlaydi (`videos/numbers/<lang>/count_<from>_<to>[_stepN].txt`). Alohida `chapters_*.txt` fayllari ham, tavsif ichidagi uzun `Chapters:` ro‘yxati ham qo‘shilmaydi.
- **Fayllar:** `projects/counting-train/scripts/build_audio.py`, `projects/counting-train/scripts/render.mjs`, `projects/counting-train/scripts/make_intro.py`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`, `vite.config.js`.

### F6. Tezkor Video Eksport (`Node Skia` + `veryfast`)
- **Standart rejim (`exportNodeCanvas.mjs`):** Chrome ochmasdan `8` ta `worker_threads` + `SharedArrayBuffer` orqali `Node Skia` da chizib, xom `RGBA` kadrlarni to‘ppa-to‘g‘ri `FFmpeg` (`-f rawvideo -pixel_format rgba -preset veryfast -crf 18`) ga uzatadi (`0..5 uz` **`5.94s–6.36s`**, `900..1000 uz` `6,308` kadr `67.41s`).
- **Zaxira rejimlari:** `render.mjs` da `--chrome` (Chrome `fast-canvas`, `-preset veryfast`) va `--png` (Chrome `png-screenshot`, `-preset medium`) flaglari saqlangan.
- **Boshqa loyihalar:** `projects/map-facts/` va `projects/road-rules/` `shared/exportVideo.mjs` da `png-screenshot` (`-preset medium`) rejimida ishlaydi.

---

## 4. Texnik va Sifat Talablari (NFR)
1. **Determinizm:** `renderCountingFrame(ctx, t, timeline)` Node Skia va brauzerda (`window.__renderAt(t)`) bir xil `t` da aynan bir xil kadr chizadi (`drawWorld.js` va `animals.js` da `Math.random()` ishlatilmaydi).
2. **To‘qnashuvsiz joylashuv:** Yuqori sonlar qatori (`3–4` xonali sonlarda moslashtirilgan oraliq), konfetti, poyezd vagon tablolari va hayvonchalar markazdagi katta raqam hamda so‘z kartochkasi bilan ustma-ust tushmaydi.
3. **Brauzer va CLI uyg‘unligi:** `npm run dev` da (`index.html` + `player.html`) kiritilgan parametrlar (`step`, `animalSfx`, `encourageEvery`) CLI (`render.mjs`) bilan bir xil ishlaydi.
4. **Kesh tozaligi:** `marimba_loop` keshi `out/tts_tmp/marimba_loop_v2.wav` nomi bilan saqlanadi; intro keshlari `_v2` va `_st<step>` teglari bilan ajratilgan.
5. **Ishlash unumdorligi:** Og‘ir `shadowBlur` o‘rniga yengil vektor figuralar va `Node Skia` parallel workerlar ishlatiladi.

---

## 5. Rejalashtirilgan Keyingi Yangilanish — Dinamik Poyezd

### Maqsad
Uzun va qisqa videolarda bolalar diqqatini yanada oshirish uchun poyezd har bir yangi o‘tishda bir xil emas, balki turlicha ranglar, `3..6` ta vagon va o‘zgaruvchan yo‘nalish (chapdan o‘ngga yoki o‘ngdan chapga) bilan chiqishini ta’minlash.

### Talablar (`projects/counting-train/src/drawWorld.js`)
1. **Deterministik sikl hisob-kitobi (`computeTrainPassState`):**
   - `Math.random()` ishlatilmaydi (`Node Skia` dagi `8` ta parallel worker o‘rtasida miltillash chiqmasligi uchun).
   - Har bir poyezd o‘tishi (`passIdx = 0, 1, 2, ...`) uchun parametrlar `timeline` (masalan, `from`, `to`, `duration`, `lang`) va `passIdx` ga bog‘langan deterministik hash (seed) orqali hisoblanadi.
2. **Vagonlar soni (`min: 3`, `max: 6`):**
   - Har o‘tishda vagonlar soni `carCount ∈ [3, 6]` oralig‘ida tanlanadi.
   - Vagonlar tepasidagi tablolarda joriy ketma-ketlikdagi oxirgi `carCount` ta son (`recentNums.slice(-carCount)`) ko‘rsatiladi.
3. **Har xil ranglar palitrasi:**
   - Lokomotiv (`korpus`, `tom`, `chiziqlar`) va vagonlar (`body`, `roof`) uchun yorqin, bolalarga mos bir nechta rang palitralari/kombinatsiyalari qo‘llanadi; ranglar kunduzgi va tungi (`night`) fonlarda ham qora kontur bilan aniq ajralib turishi kerak.
4. **Oldinga va orqaga harakat (`dir = 1` / `dir = -1`):**
   - Poyezd ba’zan chapdan o‘ngga (`dir = 1`), ba’zan o‘ngdan chapga (`dir = -1`) harakatlanadi (`0`-o‘tish chapdan o‘ngga boshlanishi mumkin, keyingilari deterministik almashadi).
   - `dir = -1` paytida vagon tepasidagi son tablolari matni (`0`, `999`, `1000`) ko‘zgudek teskari bo‘lib qolmasligi uchun alohida to‘g‘ri yo‘nalishda chiziladi.
   - Lokomotiv mo‘risidan chiqadigan oq bug‘ va son rangidagi yulduzchali bug‘ xalqasi doim poyezd harakatiga qarshi tomonga uchadi.
5. **Sikl chegarasi va sakrashsiz o‘tish:**
   - Har bir o‘tish masofasi (`trainCycle`) `W` va o‘sha o‘tishdagi `carCount` uzunligiga qarab dinamik hisoblanadi, shunda poyezd ekrandan **100% chiqib ketgandan keyingina** keyingi o‘tish (yangi rang, `carCount` va `dir`) boshlanadi.
   - Generatsiya tezligi (`Node Skia`) amalda o‘zgarmasligi kerak (`3..6` vagon o‘rtacha hozirgi `5` ta vagon yuklamasiga teng).

### Tekshiruv mezonlari
- [ ] `npm run render:counting -- 0 30 uz` da `8` workerli `Node Skia` renderida miltillash va kadr o‘rtasida keskin sakrash yo‘qligi.
- [ ] `dir = -1` (o‘ngdan chapga) kadrlarda vagon tablosidagi sonlar teskari emas, to‘g‘ri o‘qilishi va mo‘ri bug‘i to‘g‘ri tomonga uchishi.
- [ ] `3` va `6` vagonli o‘tishlarda oxirgi vagon ekrandan to‘liq chiqib ketishi hamda `npm run build` xatosiz yakunlanishi.

---

## 6. Rejalashtirilgan Yangi Yo‘nalish — AI-siz Interaktiv Bolalar Videolari (`colors`, `animals`, `fruits`)

### Maqsad
`d3animation` dagi tayyor vektor dvigatel va ovoz infratuzilmasidan foydalanib, **generativ AI video/rasm vositalarisiz** (100% deterministik kod + `Canvas 2D` / `Node Skia` + `Edge-TTS` + WAV SFX) 3–5 yoshli bolalar uchun savol-javob shaklidagi qiziqarli o‘quv videolarini yaratish. Har bir mavzu alohida papkada hamda **o‘zbek (`uz`) va ingliz (`en`)** tillarida eksport qilinadi.

### Chiqish Papkalari Tuzilmasi (`videos/`)
`videos/numbers/{uz,en}/` namunasiga mos ravishda har bir yangi mavzu uchun alohida papka va til bo‘limlari bo‘ladi:
- **Ranglar (`colors`):**
  - `videos/colors/uz/learn_colors.mp4` + `learn_colors.txt`
  - `videos/colors/en/learn_colors.mp4` + `learn_colors.txt`
- **Hayvonlar (`animals`):**
  - `videos/animals/uz/learn_animals.mp4` + `learn_animals.txt`
  - `videos/animals/en/learn_animals.mp4` + `learn_animals.txt`
- **Mevalar (`fruits`):**
  - `videos/fruits/uz/learn_fruits.mp4` + `learn_fruits.txt`
  - `videos/fruits/en/learn_fruits.mp4` + `learn_fruits.txt`

*(Har bir video yonida [YouTube.md](YouTube.md) shabloni asosida avtomatik tayyorlangan `.txt` metadata fayli birga saqlanadi.)*

### Umumiy Interaktiv Ritm (Qoralama Formulasi)
Har bir o‘quv elementi (~`6–8s`) bir xil **4 bosqichli mikro-sikl**da ishlaydi:
1. **Kirish / Ishora (`1.5–2.0s`):** Rangsiz kontur, tebranayotgan hayvon silueti (yoki buta ortidan ko‘rinish) yo bo‘lmasa meva ta’rifi chiqadi.
2. **Savol + Kutish Taymeri (`2.0–2.5s`):** Diktor savol beradi (*"Bu qaysi hayvon?"*, *"Olma qanday rangda?"*, *"Toping-chi, bu nima?"*); ekranda yumshoq `3.. 2.. 1` halqa-taymer aylanadi (hayvonlarda hayvon ovozi chalinadi) va bolaga javob aytish uchun pauza beriladi.
3. **Ochilish + Javob + Maqtov (`2.0s`):** Siluet yorishib to‘liq rangli qahramonga aylanadi / bo‘yoq to‘ladi; diktor tasdiqlaydi (*"Bu sigir! Moo! Qoyil, topdingiz!"* / *"It's a cow! Moo! Great job!"*), konfetti va `drawMiniStar` uchqunlari chiqadi.
4. **Mustahkamlash / Sanash (`1.0–2.0s`):** Yirik konturli so‘z kartochkasi (`RED`, `COW`, `APPLE` / o‘zbekcha juftligi) ko‘rsatiladi; mevalar videosida esa obyektlar `1` dan `N` gacha sanab chiqiladi.

### Rejalashtirilgan 3 ta Video Ssenariysi
1. **Video 2 — Learn Colors (`videos/colors/{uz,en}/`):**
   - Elementlar: **Qizil olma (`Red`)**, **Sariq quyosh (`Yellow`)**, **Ko‘k osmon (`Blue`)**, **Yashil daraxt (`Green`)** va yakunda kamalak takrori.
   - Xususiyati: Avval oq-qora vektor kontur chiqadi, savoldan so‘ng rang to‘lqin bo‘lib quyiladi; har bir rang **inglizcha alohida aniq talaffuz qilinadi** (`uz` versiyada o‘zbekcha savol-tushuntirish + inglizcha rang nomi talaffuzi, `en` versiyada to‘liq inglizcha).
2. **Video 3 — Learn Animals (`videos/animals/{uz,en}/`):**
   - Elementlar: **`Cat`, `Dog`, `Cow`, `Duck`, `Lion`**.
   - Xususiyati: Har bir hayvon uchun ovoz (`Meow`, `Woof`, `Moo`, `Quack`, `Roar`) + siluet/buta tebranishi → *"Bu nima?" / "What animal is this?"* → kutish pauzasi → hayvon sakrab chiqishi va maqtov (*"Bu sigir! Qoyil, topdingiz!"*).
3. **Video 4 — Learn Fruits (`videos/fruits/{uz,en}/`):**
   - Elementlar: **`Apple`, `Banana`, `Orange`, `Strawberry`**.
   - Xususiyati: Avval mevaning 1–2 belgisi aytiladi (rangi, shakli, ta’mi) → *"Toping-chi, bu qaysi meva?"* → ochilish va nomini aytish → ekranda mevalarni `1..N` gacha (`vois/{uz,en}/` son kliplari yordamida) sanash.

### Task Rejasi (`projects/kids-quiz/` yoki umumiy modul)

#### Task 1. Deklarativ Ssenariy va Bosqichli Timeline Generatori
- **Fayllar:** `scenarios/{colors,animals,fruits}.{uz,en}.json`, `scripts/build_timeline.py`.
- Har bir element `intro_clue` → `question_wait` (`2.0–2.5s`) → `reveal_answer` → `practice_count` (ixtiyoriy) bosqichlariga ajratiladi.
- Diktor kliplari va SFX davomiyligi o‘lchanib, aniq `start`/`end` vaqtli `assets/timeline.json` generatsiya qilinadi.

#### Task 2. AI-siz Vektor Obyektlar va Bo‘yash/Siluet Rejimlari
- **Mavjud bazadan foydalanish:** `renderScenicBackdrop` ([drawWorld.js](projects/counting-train/src/drawWorld.js)) va `cat`/`dog` + umumiy yuz-ko‘z helperlari ([animals.js](projects/counting-train/src/animals.js)).
- **Yangi hayvonlar (`animals.js` ga qo‘shish):** `cow`, `duck`, `lion` vektor chizmalari (`wave`, `jump`, `dance` harakatlari bilan).
- **Yangi obyektlar (`src/props.js`):** `apple`, `banana`, `orange`, `strawberry`, `sun`, `tree`, `sky_cloud`.
- **3 ta deterministik chizish rejimi (`drawProp(ctx, id, mode, progress)`):**
  1. `silhouette` — qoraytirilgan/sirli shakl + yengil tebranish (`question_wait` da).
  2. `outline_fill` — kontur ichiga `progress` (`0..1`) bo‘yicha rang to‘lishi (`colors` da).
  3. `revealed` — to‘liq rangli, ko‘z pirpiratuvchi va sakrovchi ko‘rinish.

#### Task 3. Interaktiv Quiz UI va Sanash Sahnasi (`src/quizScene.js`)
- Yuqori savol kartochkasi, kutish paytidagi `3.. 2.. 1` vektor progress halqasi va 3 ta yulduzcha.
- Javob ochilganda konfetti, kengayuvchi bayram halqasi va so‘z kartochkasi (emojisiz sof Canvas vektor).
- Mevalar bosqichida `1..N` ta meva navbat bilan *pop* animatsiyasi bilan chiqib, raqam belgisi ostida sanalishi.
- `Math.random()` ishlatmasdan 100% deterministik `renderQuizFrame(ctx, t, timeline)` funksiyasi.

#### Task 4. AI-siz Audio, Ovoz Banki va SFX Mikseri (`scripts/build_audio.py`)
- **Nutq (TTS):** Mavjud `edge-tts` (`UZ_VOICES` va `EN_VOICES`) orqali savol, ta’rif, javob va maqtov iboralarini `out/tts_tmp/` da keshlash; `colors` da o‘zbekcha jumla ichida inglizcha rang nomini alohida `EN` ovozida ulash imkoniyati; mevalarni sanashda tayyor `vois/{uz,en}/<voice>/<n>.mp3` kliplaridan foydalanish.
- **Protsedural WAV SFX (Python `math` + `wave`):** savol `boing`, kutish `tick-tock`, javob ochilishi `tada` arpejiosi, sanash `pop` va `marimba_loop_v2.wav` fon musiqasi (nutq paytida avtomatik pasaytiriladi — *ducking*).
- **Hayvon ovozlari (`assets/sfx/animals/`):** tabiiy eshitilishi uchun `cat.wav`, `dog.wav`, `cow.wav`, `duck.wav`, `lion.wav` (CC0/royalty-free kliplar) ni `FFmpeg` bilan bir xil balandlikka normallashtirib miks qilish.

#### Task 5. Parallel Render, Brauzer Preview va Avtomatik Papkaga Eksport (`scripts/render.mjs`)
- `exportNodeCanvas.mjs` arxitekturasi (`8` worker + `SharedArrayBuffer` + `FFmpeg` `-preset veryfast -crf 18`, `1080×1920`, `30 fps`) orqali tezkor MP4 eksporti.
- CLI orqali avtomatik yo‘naltirish (`videos/<topic>/<lang>/<name>.mp4` + `.txt`), masalan:
  - `npm run render:quiz -- --topic colors --lang uz` → `videos/colors/uz/learn_colors.mp4`
  - `npm run render:quiz -- --topic colors --lang en` → `videos/colors/en/learn_colors.mp4`
  - (`animals` va `fruits` ham xuddi shu tartibda `uz` va `en` papkalariga yoziladi; istalsa `--lang all` ikkalasini ketma-ket chiqaradi).
- [index.html](index.html) da jonli brauzer preview kartochkasini qo‘shish (`npm run dev`).

### Tekshiruv mezonlari
- [ ] Har bir mavzu alohida papkada (`videos/colors/{uz,en}/`, `videos/animals/{uz,en}/`, `videos/fruits/{uz,en}/`) `.mp4` va [YouTube.md](YouTube.md) asosidagi `.txt` bilan yaratilishi.
- [ ] `Node Skia` (`8` worker) renderida kadrlar orasida miltillash yo‘qligi (`Math.random()` siz determinizm).
- [ ] Hayvon ovozi / savol → kutish taymeri → javob ochilishi audio bilan aniq sinxron yurishi va `colors` da rang nomlari inglizcha to‘g‘ri talaffuz qilinishi.
- [ ] Ekrandagi savol, taymer, obyekt va sanash elementlari bir-birini to‘sib qo‘ymasligi hamda `npm run build` xatosiz yakunlanishi.
