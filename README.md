# Shorts Animation Studio (`d3animation`)

Kod asosida YouTube Shorts va bolalar uchun ta’limiy videolar (`1080×1920`, `30 fps`) yaratuvchi deterministik, AI video/rasm generatsiyasisiz ko‘p yo‘nalishli studiya.

---

## Papkalar Tuzilmasi
- `Makefile` — Barcha loyihalar va ovoz banklari uchun yagona alohida buyruqlar to‘plami
- `projects/world-countries/` — **Dunyo davlatlari (`195` davlat):** [dunyo_davlatlari_statistikasi_195.xlsx](dunyo_davlatlari_statistikasi_195.xlsx) asosida har buyruqda navbatdagi `1` ta davlat videosini chiqaradi (`uz` va `en` navbatlari alohida)
- `projects/kids-quiz/` — **Ranglar, Hayvonlar va Mevalar viktorinasi (`Learn Colors`, `Learn Animals`, `Learn Fruits`):** `10` ta rang (`25` obyekt), `34` ta hayvon (`18` ta CC0 ovoz), `32` ta meva (`1..N` sanash bilan), sirli siluet va `3-2-1` taymer
- `projects/counting-train/` — **Sonlar poyezdi (`Counting Train`):** `uz`/`en` tillarida `0..1000` sonlar, qadamlab sanash, dinamik rangli/vagonli poyezd, kun/tun sikli
- `projects/map-facts/` — **Geografiya va faktlar:** `d3-geo` + `world-atlas` xaritalari, animatsiyali grafiklar, Atlas personaji va inglizcha ovoz
- `projects/road-rules/` — **Yo‘l harakati qoidalari:** yuqoridan ko‘rinishdagi 2D simulyator, ikki ovozli suhbat va karaoke subtitrlar
- `shared/` — `exportNodeCanvas.mjs` (Chrome’siz tezkor `Node Skia` + `SharedArrayBuffer` `8`-workerli `RGBA` → `FFmpeg` dvigateli), `exportVideo.mjs` (Chrome zaxira va HTML/CSS overlayli loyihalar uchun) va `canvasHelpers.js`
- `vois/` — `0..1000` sonlar ovoz banki (`9` ta `uz` va `7` ta `en` ovoz, jami `16,016` ta `.mp3` klip)
- `videos/` — Eksport qilingan `.mp4` videolar va tayyor YouTube metadata `.txt` fayllari (`countries/`, `colors/`, `animals/`, `fruits/`, `numbers/`, `facts/`, `auto/`)
- `YouTube.md` — YouTube `.txt` metadata (sarlavha, tavsif, hashtag va teglar) shabloni
- `TZ.md` — Hali bajarilmagan (rejalashtirilgan) keyingi ishlar ro‘yxati

---

## Buyruqlar (`Makefile`)

Barcha buyruqlar ro‘yxatini terminalda ko‘rish uchun `make` yoki `make help` ni ishga tushiring.

### Umumiy
- **Brauzerda jonli ko‘rish (Studio Hub):** `make dev` (`http://localhost:5173`)
- **Barcha loyihalarni build qilish:** `make build`

### 1. Dunyo Davlatlari (`make country` — `195` davlat navbati)
Har bir buyruq bitta video yaratadi va `.mp4` tayyor bo‘lgach `projects/world-countries/assets/queue_state.json` dagi navbatni avtomatik keyingi davlatga o‘tkazadi (`uz` va `en` navbatlari **alohida** ishlaydi):
- **O‘zbekcha navbatdagi `1` ta davlat:** `make country`
- **Inglizcha navbatdagi `1` ta davlat:** `make country-en` *(yoki `make country L=en`)*
- **Navbat holatini ko‘rish:** `make country-status` *(inglizchasi: `make country-status L=en`)*
- **Navbatni buzmasdan aniq davlatni chiqarish:** `make country COUNTRY=UZB` *(yoki `COUNTRY=43`)*
- **Navbatni `#1` ga qaytarish:** `make country-reset` *(inglizchasi: `make country-reset L=en`)*
- **Excel jadvaldan JSON bazani yangilash:** `make extract-countries`

*(Natija: `videos/countries/{uz,en}/001_IND_hindiston.mp4` + `.txt`)*

### 2. Hayvonlar Viktorinasi (`make animals`)
- **O‘zbekcha (`5` ta tasodifiy hayvon):** `make animals`
- **Inglizcha (`10` ta tasodifiy hayvon):** `make animals-en` *(yoki `make animals L=en COUNT=5`)*
- **Ham `uz`, ham `en` ni bittada chiqarish:** `make animals-all` *(yoki `make animals L=all COUNT=5`)*
- **Maxsus guruh / ro‘yxat / nom:**
  - `make animals POOL=wonder COUNT=15`
  - `make animals ANIMALS=cat,giraffe,dolphin,panda,chameleon L=all OUT_NAME=learn_animals`
- **Ovoz va SFX bazasini tayyorlash:**
  - `make animal-sfx` *(CC0 hayvon ovozlarini yuklash/tekshirish)*
  - `make animal-sfx-force` *(barcha `34` ta WAV SFX ni qayta yig‘ish)*
  - `make voicebank-quiz` *(oflayn TTS voicebank yaratish/yangilash: `TOPIC=animals|colors|fruits|all`)*

*(Natija: `videos/animals/{uz,en}/learn_animals_<timestamp>.mp4` + `.txt`)*

### 3. Mevalar va Sanash Viktorinasi (`make fruits`)
- **O‘zbekcha (`4` ta tasodifiy meva + `1..N` sanash):** `make fruits`
- **Inglizcha (`4` ta tasodifiy meva + `1..N` sanash):** `make fruits-en` *(yoki `make fruits L=en COUNT=4`)*
- **Ham `uz`, ham `en` ni bittada chiqarish:** `make fruits-all`
- **Maxsus guruh / ro‘yxat / nom:**
  - `make fruits POOL=classic COUNT=5` *(yoki `orchard|berries|citrus|tropical`)*
  - `make fruits FRUITS=apple,banana,orange,strawberry L=all OUT_NAME=learn_fruits`

*(Natija: `videos/fruits/{uz,en}/learn_fruits_<timestamp>.mp4` + `.txt`)*

### 4. Ranglar Viktorinasi (`make colors`)
- **O‘zbekcha (`4` ta tasodifiy rang):** `make colors`
- **Inglizcha (`7` ta tasodifiy rang):** `make colors-en` *(yoki `make colors L=en COUNT=4`)*
- **Barcha `10` ta rang (`uz`):** `make colors COUNT=10`
- **Ham `uz`, ham `en` ni bittada chiqarish:** `make colors-all`

*(Natija: `videos/colors/{uz,en}/learn_colors_<...>.mp4` + `.txt`)*

### 5. Sonlar Poyezdi (`make counting`)
- **O‘zbekcha (`0..5`):** `make counting`
- **Inglizcha (`0..10`):** `make counting-en`
- **Istalgan oraliq va qadam:**
  - `make counting FROM=0 TO=30 L=uz`
  - `make counting FROM=0 TO=100 L=en STEP=5`
  - `make counting FROM=0 TO=30 L=uz SPEED=0.84 GAP=0.55 MIN_BEAT=1.40 NO_ANIMAL_SFX=1`
- **Sonlar ovoz bankini (`vois/`) yaratish/yangilash:** `make voicebank-numbers` *(yoki `make voicebank-numbers FROM=0 TO=100 VB_LANG=uz`)*

*(Natija: `videos/numbers/{uz,en}/count_<from>_<to>[_stepN].mp4` + `.txt`)*

### 6. Boshqa Loyihalar
- **Map Facts MP4:** `make map-facts` → `videos/facts/uzbekistan_facts.mp4`
- **Road Rules MP4:** `make road-rules` → `videos/auto/traffic.mp4`

---

## Tugallangan Tizimlar va Imkoniyatlar

### A. Sonlar Poyezdi (`projects/counting-train/`)
- **Bolalar darsi ritmi va determinizm:** `1.40s` minimal takt, `0.84x` nutq tezligi, `0.55s` minimal pauza. `renderCountingFrame(ctx, t, timeline)` `Node Skia` va brauzerda (`window.__renderAt(t)`) `Math.random()` ishlatmasdan bir xil kadr chizadi.
- **Dinamik fon va kun/tun sikli (`drawWorld.js`):** Har `10` ta sonda `1.8s` ichida `morning` → `rainbow` → `sunset` → `night` (`28` ta miltillovchi yulduz + oy) palitrasi almashadi; quyosh va oy osmon bo‘ylab yoy shaklda harakatlanadi.
- **Dinamik poyezd (`computeTrainPassState`):** Har bir yangi o‘tishda deterministik hash orqali `6` ta yorqin palitra (`classic`, `ocean`, `emerald`, `sunset`, `berry`, `tropical`) va `3..6` ta vagon tanlanadi; vagon tepasida oxirgi `carCount` ta son aks etadi va poyezd ekrandan `100%` chiqib ketgandan keyingina keyingi o‘tish boshlanadi. Mo‘ridan son rangidagi yulduzchali bug‘ xalqasi chiqadi.
- **Personajlar va bezaklar:** `9` ta vektor hayvoncha (`animals.js`) `1.5s` qadam bilan `3×3` xavfsiz zonalarda ko‘rinadi. `10`/`100` marralarida `24`/`36` ta konfetti va kengayuvchi oltin halqa chiziladi; emojisiz sof vektor `drawMiniStar` / `drawPartyCone` hamda `"TinyMind123"` brend nishoni ishlatiladi.
- **Audio va qadamlar:** `19.2s` li `C – G – Am – F/G` marimba kuyi (`marimba_loop_v2.wav`), *pop* va `10`/`100` arpejiosi, `1.5s` hayvoncha *bloop* SFX (`NO_ANIMAL_SFX=1` bilan o‘chiriladi), `STEP=2|5|10` qadamli sanash va `0..1000` ovoz banki (`16,016` ta son + `48` ta ibora klipi).

### B. Ranglar, Hayvonlar va Mevalar Viktorinasi (`projects/kids-quiz/`)
- **Interaktiv sikl (`quizScene.js`):** `intro_clue` (sirli siluet yoki kontur) → `question_wait` (`3-2-1` taymer halqasi + tovush to‘lqinlari) → `reveal_fill` / `reveal_answer` (bo‘yoq to‘lishi / qahramon ochilishi + konfetti) → `reinforce` yoki `practice_count` → `finale` va `outro`.
- **Ranglar (`colors`):** `10` ta rang va `25` ta vektor obyekt (`colorProps.js`), `uz` versiyada o‘zbekcha savol-javob va `en-US` ovozi bilan inglizcha rang nomi talaffuzi.
- **Hayvonlar (`animals`):** `34` ta hayvon (`farm`, `wild`, `water`, `critters`), `5` xil tabiat sahnasi (`natureScenes.js`), **`18` ta CC0 / Public Domain haqiqiy hayvon yozuvi** (Wikimedia Commons va Archive.org dan `FFmpeg` `loudnorm=-18` bilan moslangan — [SOURCES.md](projects/kids-quiz/assets/sfx/animals/SOURCES.md)) hamda `16` ta sintez SFX.
- **Mevalar va Sanash (`fruits`):** `32` ta vektor meva ([fruitProps.js](projects/kids-quiz/src/props/fruitProps.js), [fruits_pool.json](projects/kids-quiz/scenarios/fruits_pool.json)), `practice_count` bosqichida `1..N` ta meva *pop* animatsiyasi, `vois/{uz,en}/<voice>/<n>.mp3` son ovozlari hamda *pop* / *tada* SFX lari bilan sinxron sanash.
- **Oflayn `voicebank/` va toza metadata:** `8,100` ta oflayn klip (renderlar `0 online` so‘rovisiz bajariladi), izchil `en-US` talaffuz, qisqa timestamp fayl nomlari (`learn_{animals,fruits}_<timestamp>.mp4/.txt`) hamda `TITLE <= 100` belgi (`#kids #animal #love` / `#fruits #kids #love`).

### C. Dunyo Davlatlari (`projects/world-countries/`)
- **Ma’lumotlar va xaritalar:** [dunyo_davlatlari_statistikasi_195.xlsx](dunyo_davlatlari_statistikasi_195.xlsx) va 2026 statistik yangilanishlari asosida `195` davlatning barcha statistikasi (`countries.json`), `194/195` `world-atlas` `50m` chegaralari va markaziy koordinatalar (`TUV` nuqtali marker bilan); `en` rejimi uchun barcha `195` ta davlatda to‘liq `capitalEn`, `regionEn`, `factEn` hamda AQSh auditoriyasiga mos YouTube `.txt` shabloni.
- **Navbat va 5 bosqich (`worldScene.js`):** `uz` va `en` uchun mustaqil navbat (`queue_state.json`), faqat `.mp4` muvaffaqiyatli eksport bo‘lganda keyingisiga o‘tish. Har bir video `hook` (3D globus) → `location` (xarita zoom + poytaxt) → `stats` (o‘sib boruvchi aholi/maydon va Quruqlik/Suv chizig‘i) → `fact` → `outro` bosqichlaridan iborat; `uz_tts_clean` va `en_tts_clean` orqali sonlar, poytaxtlar va faktlar tabiiy `uz`/`en-US` nutqiga moslanadi.

### D. Eksport Infratuzilmasi (`shared/`)
- **Tezkor parallel eksport:** `exportNodeCanvas.mjs` Chrome’siz `8` ta `worker_threads` + `SharedArrayBuffer` orqali `Node Skia` da chizib, xom `RGBA` kadrlarni to‘g‘ridan-to‘g‘ri `FFmpeg` (`-preset veryfast -crf 18`) ga uzatadi.
- **Avtomatik YouTube `.txt`:** Har bir yaratilgan video yonida [YouTube.md](YouTube.md) asosida sarlavha (`<= 100` belgi), tavsif, hashtaglar va teglar (`<= 500` belgi) saqlanadi.
