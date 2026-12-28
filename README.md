# Shorts Animation Studio (`d3animation`)

Kod asosida YouTube Shorts va bolalar uchun ta’limiy videolar (`1080×1920`, `30 fps`) yaratuvchi deterministik, AI video/rasm generatsiyasisiz ko‘p yo‘nalishli studiya.

---

## Papkalar Tuzilmasi
- `Makefile` — Barcha loyihalar va ovoz banklari uchun yagona alohida buyruqlar to‘plami
- `projects/world-countries/` — **Dunyo davlatlari (`195` davlat):** [dunyo_davlatlari_statistikasi_195.xlsx](dunyo_davlatlari_statistikasi_195.xlsx) asosida har buyruqda navbatdagi `1` ta davlat videosini chiqaradi (`uz` va `en` navbatlari alohida)
- `projects/kids-quiz/` — **Ranglar, Hayvonlar va Mevalar viktorinasi (`Learn Colors`, `Learn Animals`, `Learn Fruits`):** `10` ta rang (`25` obyekt), `34` ta hayvon (`18` ta CC0 ovoz), `32` ta meva (`1..N` sanash bilan), sirli siluet va `3-2-1` taymer
- `projects/counting-train/` — **Sonlar poyezdi (`Counting Train`):** `uz`/`en` tillarida `0..1000` sonlar, qadamlab sanash, dinamik rangli/vagonli poyezd, kun/tun sikli
- `projects/math-quiz/` — **Matematika viktorinasi (`Math Quiz`):** `vois/` `0..1000` ovoz banki asosida `+`, `-`, `×`, `÷` va aralash amallar bo‘yicha variantli (`A/B/C[/D]`) `15s` Shorts (`9:16` / `16:9`) va `3+ min` darslar
- `projects/odd-one-out-3d/` — **Realistik 3D "Farqlisini Top" (`Odd One Out 3D`):** `100` ta 3D predmet bo‘yicha tildan mustaqil vizual boshqotirma va navbatli render
- `projects/spot-difference/` — **5 ta Farqni Top (`Spot the Difference`, 2.5D):** `7` ta boy 2.5D sahna va `48` ta shaffof prop qatlamidan `15s` vertikal Shorts (`1080×1920`, javoblar videoda ko‘rsatilmaydi; [themes_100.json](projects/spot-difference/data/themes_100.json) da `100` talik master reja)
- `projects/map-facts/` — **Geografiya va faktlar:** `d3-geo` + `world-atlas` xaritalari, animatsiyali grafiklar, Atlas personaji va inglizcha ovoz
- `projects/road-rules/` — **Yo‘l harakati qoidalari:** yuqoridan ko‘rinishdagi 2D simulyator, ikki ovozli suhbat va karaoke subtitrlar
- `bot/` — **Telegram Avto-Post Bot (`@Yordamchi_Postchi_Bot` → `@bilasizmi_bu_fakt`):** Render yakunlangach barcha `7` loyiha videolari uchun `uz`/`en` shablonli caption yozib, fon jarayoni (`worker.mjs`) orqali Telegram kanalga yuboradi
- `shared/` — `exportNodeCanvas.mjs` (Chrome’siz tezkor `Node Skia` + `SharedArrayBuffer` `8`-workerli `RGBA` → `FFmpeg` dvigateli), `exportVideo.mjs` (Chrome zaxira va HTML/CSS overlayli loyihalar uchun) va `canvasHelpers.js`
- `vois/` — `0..1000` sonlar ovoz banki (`9` ta `uz` va `7` ta `en` ovoz, jami `16,016` ta `.mp3` klip)
- `videos/` — Eksport qilingan `.mp4` videolar va tayyor YouTube metadata `.txt` fayllari (`countries/`, `colors/`, `animals/`, `fruits/`, `numbers/`, `math/`, `odd3d/`, `spot/`, `spot_img/`, `facts/`, `auto/`)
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
- **Barcha 195 davlat ovozini oldindan keshlash:** `make country-voicebank` *(yoki `L=uz` / `L=en`)*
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

*(Natija: `videos/colors/{uz,en}/learn_colors_<timestamp>.mp4` + `.txt`)*

### 5. Sonlar Poyezdi (`make counting`)
- **O‘zbekcha (`0..5`):** `make counting`
- **Inglizcha (`0..10`):** `make counting-en`
- **Istalgan oraliq va qadam:**
  - `make counting FROM=0 TO=30 L=uz`
  - `make counting FROM=0 TO=100 L=en STEP=5`
  - `make counting FROM=0 TO=30 L=uz SPEED=0.84 GAP=0.55 MIN_BEAT=1.40 NO_ANIMAL_SFX=1`
- **Sonlar ovoz bankini (`vois/`) yaratish/yangilash:** `make voicebank-numbers` *(yoki `make voicebank-numbers FROM=0 TO=100 VB_LANG=uz`)*

*(Natija: `videos/numbers/{uz,en}/count_<from>_<to>[_stepN].mp4` + `.txt`)*

### 6. Boshqa Loyihalar (`map-facts`, `road-rules`, `odd-one-out-3d`)
- **Map Facts MP4:** `make map-facts` → `videos/facts/uzbekistan_facts.mp4`
- **Road Rules MP4:** `make road-rules` → `videos/auto/traffic.mp4`
- **Realistik 3D "Farqlisini Top" (`odd-one-out-3d` — `100` ta predmet):**
  - `make odd3d` *(default: `ITEM=caps ODD_DUR=15 L=uz`)*
  - `make odd3d-next` / `make odd3d-next-en` *(navbatdan keyingi `15s` video; `#100` dan keyin `#1` ga qaytadi)*
  - `make odd3d-status` / `make odd3d-reset` *(navbat holati va `#1` ga qaytarish)*
  - `make odd3d-auto`, `make odd3d-list`, `make odd3d-en`, `make odd3d-pens`
  - Davomiylik shortcutlari: `make odd3d-12`, `odd3d-15`, `odd3d-30`, `odd3d-45`, `odd3d-60`, `odd3d-90`, `odd3d-120`, `odd3d-180`

### 7. Matematika Viktorinasi (`make math-*`)
- **Oflayn iboralar voicebankini yaratish:** `make math-voicebank` *(yoki `L=uz` / `L=en`)*
- **`15s` qisqa savol-javob videosi:**
  - `make math-short` *(parametrlari: `ASPECT=9:16|16:9`, `OPS=mixed|add|sub|mul|div`, `LEVEL=easy|medium|hard`, `CHOICES=3|4`, `L=uz|en|all`)*
  - `make math-short-v` *(vertikal `9:16`, `1080×1920`)* / `make math-short-h` *(gorizontal `16:9`, `1920×1080`)*
- **`>= 3 min` ko‘p misolli dars videosi:**
  - `make math-long` *(default `ASPECT=16:9 MIN_DUR=180 OPS=mixed LEVEL=medium CHOICES=3 READ_OPT=0|1`)*
  - `make math-long-v` *(vertikal `9:16`)* / `make math-long-h` *(gorizontal `16:9`)*

### 8. 5 ta Farqni Top (`make spot-next` / `make spot-img`)
- **7 ta 2.5D sahnadan navbatli render (`15s`, `1080×1920`, javoblarsiz):**
  - `make spot-next` *(navbatdagi sahnadan o‘zbekcha video; `L=all` bilan ham `uz`, ham `en`)*
  - `make spot-next-en` *(navbatdagi sahnadan inglizcha video)*
- **Tayyor rasmlar papkasidan (`spot differense image/`) ketma-ket `15s` video:**
  - `make spot-img` / `make spot-img-en` / `make spot-img-all` *(papkadagi rasmlardan avtomatik navbat bilan video yasaydi; yangi rasm tashlansa avtomatik import qiladi)*

*(Natija: `videos/spot/{uz,en}/spot_<YYYYMMDD_HHMMSS>_<scene>.mp4` va `videos/spot_img/{uz,en}/<№>_<name>.mp4` + `.txt`)*

### 9. Telegram Avto-Post Bot (`make bot-*`)
Sozlamalar `bot/.env` (`bot/.env.example` namunasi asosida) orqali boshqariladi:
- **Bot tokeni va kanal admin huquqini tekshirish:** `make bot-check`
- **Tayyor post matnini (yubormasdan) ko‘rish:** `make bot-preview VIDEO=videos/.../x.mp4`
- **Tayyor videoni qo‘lda kanalga yuborish:** `make bot-send VIDEO=videos/.../x.mp4` *(qayta yuborish uchun `FORCE=1`)*
- **Navbat va oxirgi yuborilgan postlar holati:** `make bot-status`
- **Xatolik bilan qolgan postlarni qayta navbatga qo‘yish:** `make bot-retry`
- **Render paytida avto-postni vaqtincha o‘chirish:** istalgan render buyrug‘iga `BOT=0` qo‘shing *(masalan, `make country BOT=0`)*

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
- **Oflayn `voicebank/` va toza metadata:** `8,100` ta oflayn klip (renderlar `0 online` so‘rovisiz bajariladi), izchil `en-US` talaffuz, qisqa timestamp fayl nomlari (`learn_{colors,animals,fruits}_<timestamp>.mp4/.txt`) hamda `TITLE <= 100` belgi (`#kids #animal #love` / `#fruits #kids #love`).

### C. Dunyo Davlatlari (`projects/world-countries/`)
- **Ma’lumotlar va xaritalar:** [dunyo_davlatlari_statistikasi_195.xlsx](dunyo_davlatlari_statistikasi_195.xlsx) va 2026 statistik yangilanishlari asosida `195` davlatning barcha statistikasi (`countries.json`), `194/195` `world-atlas` `50m` chegaralari va markaziy koordinatalar (`TUV` nuqtali marker bilan); `en` rejimi uchun barcha `195` ta davlatda to‘liq `capitalEn`, `regionEn`, `factEn` hamda AQSh auditoriyasiga mos YouTube `.txt` shabloni.
- **Navbat va 5 bosqich (`worldScene.js`):** `uz` va `en` uchun mustaqil navbat (`queue_state.json`), faqat `.mp4` muvaffaqiyatli eksport bo‘lganda keyingisiga o‘tish. Har bir video `hook` (3D globus) → `location` (xarita zoom + poytaxt) → `stats` (o‘sib boruvchi aholi/maydon va Quruqlik/Suv chizig‘i) → `fact` → `outro` bosqichlaridan iborat; `uz_tts_clean` va `en_tts_clean` orqali sonlar, poytaxtlar va faktlar tabiiy `uz`/`en-US` nutqiga moslanadi.

### D. Eksport Infratuzilmasi (`shared/`)
- **Tezkor parallel eksport:** `exportNodeCanvas.mjs` Chrome’siz `8` ta `worker_threads` + `SharedArrayBuffer` orqali `Node Skia` da chizib, xom `RGBA` kadrlarni to‘g‘ridan-to‘g‘ri `FFmpeg` (`-preset veryfast -crf 18`) ga uzatadi.
- **Avtomatik YouTube `.txt`:** Har bir yaratilgan video yonida [YouTube.md](YouTube.md) asosida sarlavha (`<= 100` belgi), tavsif, hashtaglar va teglar (`<= 500` belgi) saqlanadi.

### E. Matematika Viktorinasi (`projects/math-quiz/`)
- **Deterministik generator (`math_generator.py`):** `0..1000` oralig‘ida `+`, `-` (manfiysiz), `×`, `÷` (faqat qoldiqsiz) va `mixed` misollar, `easy` / `medium` / `hard` darajalar hamda aqlli chalg‘ituvchi variantlar (`A/B/C` yoki `A/B/C/D`).
- **Oflayn audio va `vois/` integratsiyasi:** `build_voicebank.py` orqali operator va javob iboralari oldindan sintez qilinadi (`projects/math-quiz/voicebank/`); sonlar esa `vois/{uz,en}/<voice>/0..1000.mp3` bankidan olinib, `build_audio.py` da auto-ducking va SFX bilan yig‘iladi.
- **Moslashuvchan sahna (`mathScene.js`) va formatlar:** `15s` Shorts (`--mode short`) va `3+ min` darslar (`--mode long`) uchun `9:16` (`1080×1920`) va `16:9` (`1920×1080`) layoutlar, kichik sonlar uchun ko‘rgazmali obyektlar yordami (`--visual-aid`) hamda uzun videolarda `.txt` ichida avtomatik YouTube Chapters.

### F. Realistik 3D "Farqlisini Top" (`projects/odd-one-out-3d/`)
- **100 ta 3D predmet va navbatli tizim:** `projects/odd-one-out-3d/data/catalog.json` asosida turli farq turlari (`diff`) va sirtlar (`surface`) bilan tildan mustaqil vizual boshqotirmalar (`12s..180s`).
- **Ketma-ket render (`--queue`):** `make odd3d-next` / `make odd3d-next-en` orqali navbatdagi predmetni eksport qiladi va `#100` dan keyin `#1` ga qaytadi.

### G. Telegram Kanalga Avto-Post Yuboruvchi Lokal Bot (`bot/`)
- **Bloklamaydigan arxitektura:** Barcha `8` loyihaning `scripts/render.mjs` oxirida `publishVideo()` chaqiriladi; u `bot/outbox/` ga snapshot job yozib, `bot/worker.mjs` fon jarayonini ishga tushiradi (`< 200 ms`, render va navbat holatini to‘xtatmaydi).
- **Nol tashqi `npm` bog‘liqlik:** `Node.js 22` ning ichki `fetch`, `FormData` va `fs.openAsBlob` API lari orqali to‘g‘ridan-to‘g‘ri `api.telegram.org` ga yuboradi; `49 MB` dan katta videolarni `COMPRESS_IF_LARGE=1` bo‘lganda `ffmpeg` bilan vaqtinchalik siqadi.
- **Shablonlar va ishonchlilik:** `bot/templates/{uz,en}.mjs` har bir video tilida (`POST_LANG=match`) HTML caption tayyorlaydi (viktorina javoblarini oshkor qilmasdan, `1024` belgi limitiga moslab), `state/sent.jsonl` orqali dublikatlardan himoyalaydi va xato bo‘lgan joblarni `state/failed/` ga saqlaydi (`make bot-retry`).

### H. 5 ta Farqni Top (`projects/spot-difference/`)
- **Layerli 2.5D Kompozit Studiya (`generate_scene.mjs`):** `7` ta boy fon (`kitchen`, `park`, `bedroom`, `cafe`, `beach`, `study`, `camping`) va `48` ta shaffof fonli prop ([catalog.json](projects/spot-difference/data/catalog.json)) asosida har `--seed` da `1-Asosiy` va `2-5 ta farqli` (`990×636`) rasmlarni yig‘adi (`100` talik master katalog: [themes_100.json](projects/spot-difference/data/themes_100.json)).
- **Muvozanatli `5` ta farq:** Har safar turli zonalarga tarqatilgan `hue` (rang o‘zgarishi), `remove` (yo‘qolish), `add` (qo‘shilish), `flip` (burilish) va `tilt`/`scale`/`swap` farqlari yaratiladi.
- **Javoblarsiz `15s` Shorts (`spotScene.js`):** Videoda javoblar ochilmaydi (*replay* va izoh uchun); farqlar ro‘yxati faqat YouTube `.txt` fayl oxirida *pinned comment* uchun saqlanadi. Marimba + `1 Hz → 2 Hz` taymer SFX (`build_audio.py`), navbat (`queue_state.json`), Studio Hub va `bot/` integratsiyasi bilan tayyor.
