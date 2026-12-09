# Texnik Topshiriq (TZ) — Counting Train Videolari Sifati va Qiziqarliligini Oshirish

**Loyiha:** `d3animation` (`projects/counting-train/`)  
**Maqsadli auditoriya:** 3–5 yoshli bolalar (YouTube Shorts va uzun o‘quv videolari, UZ / EN)  
**Holat:** To‘liq bajarildi (`1–5`-bosqichlar to‘liq amalga oshirilgan va tekshirilgan)

---

## 1. Loyiha Maqsadi
`counting-train` videolari qisqa (`0..5`, `0..10`) hamda uzun (`0..100`, `200..300`, `0..899`, yakuniy maqsad `0..1000`) oraliqlarda bir xil bolalar darsi ritmini (`1.40s` minimal takt, `0.84x` nutq tezligi, `0.55s` minimal pauza) saqlagan holda bolaning diqqatini oxirigacha ushlab turish (YouTube retention) va `10+` hamda `100+` sonlar ma’nosini ko‘rgazmali tushuntirish uchun ishlab chiqilgan.

---

## 2. Tizim Arxitekturasi va Joriy Holat
- **Kadr va eksport:** `1080×1920`, `30 fps`, deterministik `Canvas 2D` vektor grafika (`shared/exportVideo.mjs`, `projects/counting-train/src/drawWorld.js`).
- **Personajlar:** `9` ta vektor hayvoncha (`projects/counting-train/src/animals.js`), `1.5s` qadam bilan `3.0s` ko‘rinadi, `3×3` xavfsiz zonalarda chiqadi.
- **Ko‘rgazmalilik:** `1..10` da yakka rangli to‘pchalar; `11..99` da oltin `"10"` bloklari + birlik to‘pchalar; `100+` da ixcham `"100"` bloklari (`drawPlaceValueBeads`).
- **Audio:** `19.2s` (`64` qadam, `C – G – Am – F/G`) li ko‘p akkordli marimba kuyi (`marimba_loop.mp3` / `marimba_loop_v2.wav`), har sonda *pop*, `10`/`100` marralarida ko‘tariluvchi akkord (arpejio), har `1.5s` da ixtiyoriy hayvoncha *bloop* ovozi, hamda `25`/`50` ta sonda rag‘bat iboralari va yakuniy `outro`.
- **Ovoz banki:** `vois/uz/` (`9` ta ovoz × `0..899` = `8,100`) va `vois/en/` (`7` ta ovoz × `0..899` = `6,300`), jami `14,400` ta son klipi (`1000` gacha faqat `900..1000` qolgan); `projects/counting-train/phrases/` papkasida `48` ta ibora klipi (`outro.mp3`, `enc_0.mp3`, `enc_1.mp3`) va `marimba_loop.mp3`.

---

## 3. Funksional Talablar (Amalga Oshirilgan Holati)

### F1. Dinamik Fon, Kun Vaqti, Quyosh/Oy Harakati va Ob-havo (Ustuvorlik: Yuqori)
- **Tavsif:** Har `10` ta sonda (`computeThemeState`) orqa fon palitrasi va osmon atmosferasi bosqichma-bosqich almashadi.
- **Sahnalar sikli (`BACKDROP_THEMES`):**
  1. *Tonggi bog‘ (`morning`)* — yorqin moviy osmon, issiq quyosh.
  2. *Oltin peshin + Kamalak (`rainbow`)* — osmon bo‘ylab yarim shaffof pastel kamalak yoyiladi.
  3. *Pushti shafaq (`sunset`)* — iliq pushti-apelsin osmon gradienti, quyosh pastroqqa tushadi.
  4. *Yulduzli sokin kecha (`night`)* — to‘q ko‘k osmon, `28` ta miltillovchi yulduz va kulcha oy (raqam va so‘z kartochkalari oq kontur va to‘q ramka orqali yuqori kontrastda o‘qiladi).
- **Quyosh va oy harakati (`computeCelestialProgress`):**
  - Kunduzgi bosqichlarda quyosh osmon bo‘ylab chapdan (`11%`) o‘ngga (`89%`) silliq yoy traektoriya bilan ko‘tarilib-tushadi (`<=10` sonli videolarda butun video davomida, uzunroq videolarda esa har `40` talik siklning kunduzgi qismida; forma fonida `32s` siklda).
  - Tungi bosqichda (`30–39`, `70–79`, …) kulcha oy ham yulduzli osmon bo‘ylab chapdan (`12%`) o‘ngga (`88%`) yoy chizib suzib o‘tadi.
- **Texnik ijro:** O‘tishlar `1.8s` ichida `lerpHex` / `lerpNum` bilan silliq interpolyatsiya qilinadi; barcha hisob-kitoblar `t` va `timeline.items` ga bog‘liq holda deterministik ishlaydi.
- **Fayl:** `projects/counting-train/src/drawWorld.js`.

### F2. O‘nlik va Yuzlik Marralarida "Mini-Bayram" (Ustuvorlik: Yuqori)
- **Tavsif:** Har bir nol bo‘lmagan o‘nlik (`10, 20, 30, ...`) va yuzlik (`100, 200, 300, ...`) son chiqqanda bayramona vizual va audio effekt ishga tushadi.
- **Vizual effekt (`drawMilestoneConfetti`):**
  - Katta raqam atrofida `1.45s` davom etadigan rangli konfetti portlashi (`24` ta o‘nlikda, `36` ta yuzlikda).
  - `100`, `200`, `300`, … marralarida `0.95s` li kengayuvchi oltin bayram halqasi.
- **Audio effekt:**
  - Oddiy sonlarda `0.12s` *pop*, `10`/`100` marralarida ko‘tariluvchi arpejio (`3` nota o‘nlikda, `4` nota yuzlikda) — ham MP4 eksportda (`mix_pops_fast`, `build_audio.py`), ham brauzer pleyerida (`playNumberChime`, `player.js`) ijro etiladi.
  - Uzun ketma-ketliklarda (`>=30` ta son) har `25` yoki `50` ta sondan keyin navbatma-navbat rag‘bat iborasi (`"Zo‘r!"` / `"Davom etamiz!"` va `"Awesome!"` / `"Keep going!"`) qo‘shiladi; CLI da `--encourage-every`, brauzer formasida `Rag‘bat iborasi` (`25`, `50`, `0`) va URL `?encourageEvery=...` orqali boshqariladi.
- **Fayllar:** `projects/counting-train/src/drawWorld.js`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`, `projects/counting-train/scripts/build_audio.py`, `vois/generate_vois.py`.

### F3. Boyitilgan Fon Musiqasi va Hayvonchalar Ovoz Effekti (Ustuvorlik: Yuqori)
- **Fon musiqasi (`ensure_marimba_loop`):**
  - `19.2s` (`64` qadam × `0.30s`) davom etadigan `C – G – Am – F/G` akkordli bolalar marimba kuyi (`out/tts_tmp/marimba_loop_v2.wav` va `phrases/marimba_loop.mp3`) ishlatiladi; ovoz nutqini bosib qo‘ymaydigan yumshoq fonda qoladi (`player.js` da `bgMusic.volume = 0.28`).
- **Hayvonchalar kirish tovushi (`mix_animal_bloops_fast` / `playSoftAnimalBloop`):**
  - Har `1.5s` da yangi hayvoncha chiqqanda yumshoq, past amplitudali *bloop* tovushi qo‘shiladi (nutq paytida avtomatik pasaytiriladi).
  - CLI da `--no-animal-sfx`, brauzer formasida `Hayvoncha ovozi` (`Yoqilgan` / `O‘chirilgan`) va URL `?animalSfx=0|1` orqali o‘chirib-yoqiladi.
- **Fayllar:** `projects/counting-train/scripts/build_audio.py`, `projects/counting-train/phrases/marimba_loop.mp3`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`.

### F4. Poyezd va `10+` Sonlar Vizual Bog‘liqligi (Ustuvorlik: O‘rta)
- **`11+` uchun ko‘rgazmali miqdor (`drawPlaceValueBeads`):**
  - `1..10`: yakka rangli to‘pchalar saqlanadi.
  - `11..99`: oltin `"10"` bloklari + birlik rangli to‘pchalari ko‘rsatiladi.
  - `100..999`: binafsha `"100"` bloklari (`9` tagacha) + `"10"` bloklari + birlik to‘pchalar chiziladi (`1000` soni uchun ham kelajakda `"1000"` nishoni qo‘shilishi mumkin).
- **Poyezd interaktivligi (`drawTrain`, `drawMiniStar`):**
  - Har safar yangi son boshlanganda (`pulseAge < 0.75s`) lokomotiv mo‘risidan oddiy oq bug‘dan tashqari o‘sha son rangidagi oq chegarali bug‘ xalqasi va `5` ta aylanuvchi kichik yulduzcha uchib chiqadi.
  - Poyezdning `5` ta vagoni tepasida joriy ketma-ketlikdagi oxirgi `5` ta son (`n-4 .. n`) raqamli tablolarda aks etadi.
- **Fayl:** `projects/counting-train/src/drawWorld.js`.

### F5. O‘quv Rejimlari (`step`) va Avtomatik YouTube Chapters (Ustuvorlik: O‘rta)
- **Qadam (`--step`) parametri:**
  - `+1` / `-1` dan tashqari `--step 2`, `--step 5`, `--step 10` va ixtiyoriy qadamli sanash qo‘llab-quvvatlanadi (`build_audio.py`, `render.mjs`, `make_intro.py`, `player.js`, `index.html`, `form.js`, `vite.config.js`).
  - `0..899` audio fayllari tayyor bo‘lgani uchun qadamli sanash qo‘shimcha TTS talab qilmaydi (`900..1000` oxirgi bosqich uchun `vois/generate_vois.py --from 900 --to 1000` yoki dinamik TTS fallback mavjud).
  - Intro jumlasi va ekrandagi sarlavha tanlangan qadamga qarab avtomatik moslanadi (masalan: *"Let's count by 5s from 0 to 100!"* / *"Hozir sizlar bilan 5 tadan 0 dan 100 gacha sanaymiz!"*).
- **YouTube Chapters generatori:**
  - `build_audio.py` har safar `projects/counting-train/assets/chapters.txt` hamda `projects/counting-train/out/chapters_<lang>_<from>_<to>[_stepN].txt` fayllarini `00:00 Intro` va `MM:SS a - b` formatida yaratadi.
- **Fayllar:** `projects/counting-train/scripts/build_audio.py`, `projects/counting-train/scripts/render.mjs`, `projects/counting-train/scripts/make_intro.py`, `projects/counting-train/src/player.js`, `projects/counting-train/src/form.js`, `projects/counting-train/index.html`, `vite.config.js`.

### F6. Tezkor Video Eksport (`fast-canvas` + `-preset fast`) (Ustuvorlik: O‘rta)
- **Muammo:** Standart `page.screenshot({ type: "png" })` (`png-screenshot`, `-preset medium`) usuli har kadrni Playwright compositor orqali olgani uchun `0..5 uz` (`13.31s`, `400` kadr) eksporti **`51.18s`** (`~154.5 ms/kadr` capture + encode) vaqt olgan.
- **Amalga oshirilgan yechim (`counting-train` uchun):**
  - `shared/exportVideo.mjs` ga `rawCanvas` / `rawCanvasSelector` va `preset` opsiyalari qo‘shildi hamda `projects/counting-train/scripts/render.mjs` da standart holda yoqildi (`rawCanvas: !usePng`, `rawCanvasSelector: "#world-canvas"`, `preset: "fast"`).
  - Brauzer (`player.html`) har bir kadrda to‘g‘ridan-to‘g‘ri `canvasEl.toBlob(..., "image/png")` orqali yo‘qotishsiz PNG kadrni `POST /__frame` ga binar oqim bilan uzatadi, FFmpeg esa `-f image2pipe -vcodec png` + `-preset fast` (`-crf 18` o‘zgarishsiz) da kodlaydi. *(Eslatma: xom `RGBA` `8.3 MB` HTTP uzatishdan ko‘ra `~100 KB` yo‘qotishsiz `toBlob` PNG ancha tezroq — `403` kadr `17.92s` da tayyor bo‘ldi.)*
  - `player.js` da `?export=1` payti `getContext("2d", { willReadFrequently: true })` yoqildi.
  - **Moslik sharti:** Ustida HTML/CSS overlaylar bor `projects/map-facts/` va `projects/road-rules/` standart `png-screenshot` (`-preset medium`) rejimida qoladi.
  - **Zaxira (`--png`):** Kerak bo‘lganda eski usulga qaytish uchun `render.mjs` da `--png` flagi saqlab qolindi (`mode=png-screenshot, preset=medium`).
- **Ta’sir qiladigan fayllar:** `shared/exportVideo.mjs`, `projects/counting-train/scripts/render.mjs`, `projects/counting-train/src/player.js`.

---

## 4. Texnik va Sifat Talablari (NFR)
1. **Determinizm:** `window.__renderAt(t)` brauzerda ham, headless Chrome eksportida (`exportVideo.mjs`) ham bir xil `t` da aynan bir xil kadr chizadi (`drawWorld.js` va `animals.js` da `Math.random()` ishlatilmaydi).
2. **To‘qnashuvsiz joylashuv:** Konfetti, o‘nlik/yuzlik bloklari, poyezd vagon tablolari va hayvonchalar markazdagi katta raqam, so‘z kartochkasi va yuqori qator bilan ustma-ust tushmaydi.
3. **Brauzer va CLI uyg‘unligi:** `npm run dev` da (`index.html` + `player.html`) kiritilgan parametrlar (`step`, `animalSfx`, `encourageEvery`) CLI (`render.mjs`) bilan bir xil ishlaydi.
4. **Kesh tozaligi:** `marimba_loop` keshi `out/tts_tmp/marimba_loop_v2.wav` nomi bilan ajratilgan; intro keshlari `_v2` va `_st<step>` teglari bilan saqlanadi.
5. **Ishlash unumdorligi:** `renderCountingFrame` og‘ir `shadowBlur` o‘rniga yengil vektor figuralardan foydalanadi.

---

## 5. Amalga Oshirilgan Bosqichlar

### Bosqich 1 (MVP — Eng katta vizual va audio effekt)
1. **F3:** `build_audio.py` da `19.2s` li ko‘p akkordli marimba musiqasi yaratildi (`marimba_loop.mp3` yangilandi).
2. **F1:** `drawWorld.js` ga `10` talik kun vaqti/ob-havo (`morning -> rainbow -> sunset -> night`) silliq palitra o‘tishi qo‘shildi.
3. **F2:** `drawWorld.js` va `build_audio.py` ga `10, 20, ..., 100` marralarida konfetti + bayramona arpejio akkordi qo‘shildi.

### Bosqich 2 (O‘quv chuqurligi)
4. **F4:** `11..99` va `100+` uchun `100`/`10`/birlik ko‘rgazmaliligi hamda poyezd vagon tablolari va mo‘ri bug‘i qo‘shildi.

### Bosqich 3 (Seriyalar va YouTube qulayligi)
5. **F5:** `--step` rejimi (`2`, `5`, `10`, …) va `chapters.txt` generatsiyasi ulandi.

### Bosqich 4 (Yakuniy sayqallash va uyg‘unlik)
6. **Quyosh/Oy + Mo‘ri + Brauzer UI/SFX:** Quyosh va oyning chapdan o‘ngga yoy harakati, `player.js` da *pop* va `10`/`100` bayram arpejiolari, `index.html`/`form.js` da `animalSfx` va `encourageEvery` boshqaruvlari hamda mo‘ridan chiqadigan son rangidagi yulduzchali bug‘ xalqasi amalga oshirildi.

### Bosqich 5 (Tezkor video eksport)
7. **F6:** `shared/exportVideo.mjs` + `render.mjs` + `player.js` da `counting-train` uchun `canvas.toBlob("image/png")` (`fast-canvas`) + `-preset fast` (`-crf 18`) hamda `--png` zaxira rejimi qo‘shildi (`0..5 uz` renderi `51.18s` dan **`17.92s`** ga tezlashdi; `map-facts` va `road-rules` esa `png-screenshot` rejimida tekshirildi).

---

## 6. Tekshiruv va Qabul Mezonlari (Acceptance Criteria)
- [x] `npm run render:counting -- 0 5 uz` va `npm run render:counting -- 0 30 en` xatosiz eksport bo‘ladi.
- [x] `0..30` videosidan olingan `10`, `20`, `30` kadrlarda konfetti va fon o‘zgarishi aniq ko‘rinadi, matn va hayvonchalar ustma-ust tushmaydi.
- [x] Yangi marimba kuylari audio nutqini bosib qo‘ymaydi, `0.84x` / `1.40s` bolalar ritmi saqlanadi.
- [x] `npm run build` xatosiz yakunlanadi va brauzerda (`index.html` + `player.html`) *pop*/arpejio tovushlari hamda `step`/`animalSfx`/`encourageEvery` boshqaruvlari to‘liq ishlaydi.
- [x] Quyosh va oy osmon bo‘ylab chapdan o‘ngga harakatlanadi, lokomotiv mo‘risidan esa son rangidagi yulduzchali bug‘ xalqasi chiqadi (`count_0_5.mp4` da tekshirilgan).
- [x] (**F6**) `fast-canvas` + `-preset fast` yoqilganda `npm run render:counting -- 0 5 uz` (`403` kadr) `51.18s` (`--png`) o‘rniga **`17.92s`** da (`~2.86x` tezroq) xatosiz eksport bo‘ldi, kadr sifati bir xil chiqdi va `map-facts` / `road-rules` `png-screenshot` rejimida (`1 fps` smoke test) xatosiz ishladi.
