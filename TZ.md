# Texnik Topshiriq (TZ) — Rejalashtirilgan Ishlar

> [!NOTE]
> Tugallangan barcha tizimlar va imkoniyatlar (`counting-train`, Dinamik Poyezd, `kids-quiz` ranglar/hayvonlar/`fruits` 1..N sanash, `world-countries` navbatli tizim va to‘liq `en` kontent, `Node Skia` eksporti, `Makefile` buyruqlari) hujjati [README.md](README.md) ga ko‘chirilgan. Ushbu faylda **faqat hali bajarilmagan** ishlar saqlanadi.

---

## 1. Variantli Savol-Javobli Matematika Videolari (`projects/math-quiz/`)

### Maqsad
Mavjud `vois/{uz,en}/<voice>/0..1000.mp3` sonlar ovoz bankidan foydalanib, bolalarga matematikani (`+`, `-`, `×`, `÷` va aralash amallar) **variantli savol-javob (`A / B / C` yoki `A / B / C / D`)** ko‘rinishida o‘rgatadigan **deterministik, AI video/rasm generatsiyasisiz** video studiyasini yaratish.

Tizim buyruq orqali tanlanadigan **2 ta format** va **2 ta ekran o‘lchamini** qo‘llab-quvvatlaydi:
- **Video rejimi (`--mode`):**
  1. `short` (`15s`) — bitta amal / bitta variantli savol.
  2. `long` (`>= 180s` / `3+ min`) — bir nechta misol va/yoki aralash amallar ketma-ketligi.
- **Orientatsiya (`--aspect` / `ASPECT`):**
  1. **Vertikal (`9:16` → `1080×1920`)** — YouTube Shorts, Reels, TikTok.
  2. **Gorizontal (`16:9` → `1920×1080`)** — to‘liq YouTube darslari, planshet/TV.

---

### Chiqish Papkalari (`videos/`)
Orientatsiyaga qarab fayllar bir-birini bosib ketmasligi uchun fayl nomida o‘lcham tegi saqlanadi:
- `videos/math/{uz,en}/short_<op>_9x16_<seed>.mp4` + `.txt`
- `videos/math/{uz,en}/short_<op>_16x9_<seed>.mp4` + `.txt`
- `videos/math/{uz,en}/long_<ops>_<dur>s_9x16_<seed>.mp4` + `.txt`
- `videos/math/{uz,en}/long_<ops>_<dur>s_16x9_<seed>.mp4` + `.txt`

---

### Talablar

#### 1. Matematik Misol va Variant Generatorining Qoidalari (`scripts/math_generator.py`)
Barcha sonlar `vois/` bankidagi `0..1000` mp3 fayllariga mos bo‘lishi uchun **operandlar, to‘g‘ri javob va barcha chalg‘ituvchi variantlar `0..1000` oralig‘idagi butun son** bo‘lishi shart:
- **Amallar (`--ops`):** `add` (`+`), `sub` (`-`), `mul` (`×`), `div` (`÷`), `mixed` (aralash) va ixtiyoriy ko‘p amalli ifodalar (masalan `a + b - c`, `a × b + c` — barcha oraliq natijalar ham `0..1000` va `>= 0`).
- **Amal cheklovlari:**
  - `+`: `a + b <= max_val` (maksimum `1000`).
  - `-`: Manfiy natija chiqmaydi (`a >= b`, `a - b >= 0`).
  - `×`: `a * b <= max_val` (maksimum `1000`), `0`/`1` ga ko‘paytirish ulushi cheklangan.
  - `÷`: Faqat **qoldiqsiz butun bo‘lish** (`b >= 1`, `ans` tanlanib `a = b * ans <= max_val`).
- **Qiyinlik darajalari (`--level`):**
  - `easy` (4–6 yosh): `0..10` / `0..20` (kichik sonlarda ko‘rgazmali obyektlar bilan).
  - `medium` (7–9 yosh): `0..100` (karra jadvali `1..10`, ikki xonali `+`/`-`).
  - `hard` (9–12 yosh): `0..1000` (uch xonali sonlar va kattaroq amallar).
- **Variantlar generatori (`--choices-count 3|4`, default `3` (`A/B/C`), `16:9` da `4` (`A/B/C/D`) ham qulay):**
  - Har bir savolda barcha variantlar **takrorlanmas**, `>= 0` va `<= 1000` bo‘lishi shart.
  - **Aqlli chalg‘ituvchilar (distractors):** tasodifiy uzoq sonlar emas, bolani o‘ylantiradigan yaqin xatolar:
    - `±1`, `±2`, `±10` siljish (`27 + 15 = 42` → variantlar: `32`, `42`, `44`).
    - Karra/o‘nlik xatosi (`6 × 7 = 42` → `36`, `42`, `48`).
    - Noto‘g‘ri amal natijasi (masalan `+` o‘rniga `-` qilib qo‘yish xatosi, agar `>= 0` bo‘lsa).
  - To‘g‘ri javob harfi (`A`, `B`, `C`, `D`) `--seed` asosida muvozanatli va deterministik taqsimlanadi.
- **Takrorlanmaslik:** Bitta `long` video ichida aynan bir xil misol qayta tushmaydi.

#### 2. Audio va Oflayn Voicebank (`vois/` + `projects/math-quiz/voicebank/`)
- **Raqamlar:** Tayyor `vois/{uz,en}/<voice>/<n>.mp3` (`0..1000`) bankidan bevosita olinadi.
- **Operator va variant iboralari uchun oflayn `voicebank` (`build_voicebank.py`):**
  - `9` ta `uz` va `7` ta `en` ovozda bir marta sintez qilinadi (`render` paytida `0` onlayn so‘rov):
    - Operatorlar: `+` (*"qo‘shilgan"* / *"plus"*), `-` (*"ayirilgan"* / *"minus"*), `×` (*"ko‘paytirilgan"* / *"times"*), `÷` (*"bo‘lingan"* / *"divided by"*).
    - Savol yakuni: *"necha bo‘ladi?"* / *"equals what?"*, *"Qaysi variant to‘g‘ri?"* / *"Which option is correct?"*.
    - Variant javobi: *"To‘g‘ri javob — A!"*, *"To‘g‘ri javob — B!"*, *"To‘g‘ri javob — C!"*, *"To‘g‘ri javob — D!"* (va `en`: *"The correct answer is A!"* ...).
    - Kirish, rag‘bat (*"Barakalla!"*, *"Zo‘r!"*, *"Awesome!"*) va yakun iboralari.
- **Audio ketma-ketlik (`build_audio.py`):**
  - **Savol:** `[a.mp3] + [amal.mp3] + [b.mp3] + [savol_oxiri]` (+ ixtiyoriy `--read-options` yoqilganda variantlarni o‘qish, asosan `long` rejimda).
  - **Kutish:** `3-2-1` (yoki `5..1`) yumshoq *tik-tik* SFX.
  - **Javob:** `[tada/pop SFX] + ["To‘g‘ri javob — B!"] + [ans.mp3] + [qisqa rag‘bat]`.
  - Uzun videolarda har `1–3` misolda ovoz (`Madina` ↔ `Sardor`, `en` `7` ovoz) almashadi; fon musiqasi nutq paytida avtomatik pasayadi (*auto-ducking*).

#### 3. Vaqt Ritmi (`timeline.json`)
- **A) `15s` Bitta Amalli Video (`--mode short --duration 15`):**
  - `0.0s – 0.9s`: Tez kirish + misol kartochkasi va `A / B / C` variant kartochkalari *pop* bilan chiqadi.
  - `0.9s – 4.3s`: Ovoz misolni o‘qiydi (aytilayotgan son va amal ekranda ajralib turadi). `15s` rejimida vaqtni tejash uchun variantlar ekranda aniq ko‘rinib turadi, ovoz esa savolni o‘qib *"Qaysi biri to‘g‘ri?"* bilan yakunlaydi.
  - `4.3s – 10.3s`: O‘ylash taymeri (`5` yoki `3-2-1` halqa + tik-tik SFX); kichik sonlarda ko‘rgazmali obyektlar animatsiyasi.
  - `10.3s – 13.8s`: **Javob ochilishi:** noto‘g‘ri variantlar xiralashadi, to‘g‘ri variant kartochkasi yashil/oltin rangda kattalashib tasdiq belgisi va konfetti chiqadi; misoldagi `?` o‘rniga javob yoziladi; ovoz *"To‘g‘ri javob — B, <ans>!"* deydi.
  - `13.8s – 15.0s`: Qisqa rag‘bat + yakuniy CTA.
  - Uzun aytiladigan uch xonali sonlarda ham umumiy davomiylik dinamik muvozanat bilan qat’iy `15.0s` da ushlab turiladi.
- **B) `>= 3 min` Ko‘p Misolli / Ko‘p Amalli Video (`--mode long --min-duration 180`):**
  - `Intro (4–5s)` → ketma-ket `18–25+` ta variantli savol-javob raundi (`~10–13s` dan) → `Outro (5s)`.
  - `--read-options` bayrog‘i orqali uzun videoda variantlarni ham ovozda o‘qish (`"A: 18, B: 20, C: 22"`) va o‘qilayotgan kartochkani navbat bilan yoritish imkoniyati.
  - Har `5` misolda qiyinchilik bosqichi yoki amal turi (`+` → `-` → `×` → `÷`) almashishi, marra rag‘bati va fon palitrasi o‘zgarishi.

#### 4. Moslashuvchan Deterministik Canvas Sahna (`src/mathScene.js`)
- `renderMathFrame(ctx, t, timeline)` `Math.random()` ishlatmasdan brauzer va `Node Skia` da bir xil kadr chizadi.
- **Ikki xil Layout (to‘liq moslashuvchan koordinatalar):**
  - **Vertikal (`1080×1920`, `9:16`):** Yuqorida raund indikatori (`1 / 20`) + taymer halqasi; markazda misol kartochkasi (`a ○ b = ?`) va ko‘rgazmali obyektlar; pastki qismda `A / B / C` ustma-ust yoki `A / B / C / D` `2×2` kartochkalar (YouTube Shorts tugmalari yopib qo‘ymaydigan xavfsiz chekinish bilan).
  - **Gorizontal (`1920×1080`, `16:9`):** Yuqori/chap maydonda keng misol kartochkasi + ko‘rgazmali obyektlar, o‘ng burchakda taymer va ball progressi, pastki qismda yonma-yon (`1×3` yoki `1×4`) katta variant kartochkalari (`A`, `B`, `C`, `D`).
- **Ko‘rgazmali yordam (`--visual-aid`, kichik sonlar `<= 20` uchun):**
  - `+`: ikki guruh obyekt birlashishi; `-`: xiralashib chiqib ketishi; `×`: katak matritsa; `÷`: teng savatchalarga taqsimlash.
- **Variant kartochkasi holatlari:** `idle` (yumshoq soya effektli tugma) → `highlight` (ovoz o‘qiyotganda) → `correct` (yashil + vektor `checkmark` + konfetti) / `wrong` (xiralashgan).

#### 5. Buyruqlar (`Makefile`), CLI, Studio Hub va YouTube Metadata
- **Buyruqda orientatsiya va parametrlarni tanlash ([Makefile](Makefile)):**
  - `ASPECT ?= 9:16` (qabul qilinadigan qiymatlar: `9:16` / `vertical` / `v` → `1080×1920` va `16:9` / `horizontal` / `h` → `1920×1080`).
  - `CHOICES ?= 3` (`3` yoki `4` variant).
  - `make math-short` (`15s`, default `ASPECT=9:16`; `make math-short ASPECT=16:9 OP=mul L=en` ham ishlaydi).
  - `make math-long` (`>= 180s`, `MIN_DUR=180`, `OPS=mixed`; masalan `make math-long ASPECT=16:9 MIN_DUR=200 CHOICES=4 L=uz` yoki `make math-long ASPECT=9:16`).
  - Qulay qisqa targetlar: `make math-short-v`, `make math-short-h`, `make math-long-v`, `make math-long-h`, `make math-voicebank`.
- **Parallel eksport ([exportNodeCanvas.mjs](shared/exportNodeCanvas.mjs)):** `width` va `height` `timeline.json` dan olinadi (`1080×1920` yoki `1920×1080`), `8` worker bilan `Node Skia` → `FFmpeg`.
- **YouTube `.txt` ([YouTube.md](YouTube.md) standartida):** Sarlavha (`<= 100` belgi), tavsif, teglar (`<= 500` belgi); `long` videolarda `.txt` ichida avtomatik **YouTube Chapters / Vaqt kodlari** (`00:00 Kirish`, `00:05 1-misol: ...`).
- **Studio Hub ([index.html](index.html)):** `projects/math-quiz/index.html` va `player.html` da rejim, orientatsiya (`9:16` / `16:9`), amal, daraja va variant sonini tanlab jonli ko‘rish.

---

### Tekshiruv Mezonlari
- [ ] Har bir savolda aniq `3` yoki `4` ta takrorlanmas variant (`A/B/C[/D]`) bo‘lishi, barcha sonlar va variantlar `0..1000` butun son oralig‘idan chiqmasligi, bo‘lish faqat qoldiqsiz bo‘lishi.
- [ ] Buyruqda `ASPECT=9:16` (`1080×1920`) va `ASPECT=16:9` (`1920×1080`) tanlanganda video o‘lchami, elementlar joylashuvi va kesilmaslik to‘g‘ri ishlashi.
- [ ] `make math-short` (ikkalasida ham `9:16` / `16:9`) aniq `15.0s` MP4 video chiqarishi.
- [ ] `make math-long MIN_DUR=180` kamida `3` minut (`>= 180s`) davom etadigan, takrorlanmas variantli savollar va `.txt` vaqt kodlari bilan eksport qilishi.
- [ ] `0` onlayn so‘rov bilan oflayn render va `make build` xatosiz yakunlanishi.

---

## 2. Telegram Kanalga Avto-Post Yuboruvchi Lokal Bot (`bot/`)

### Maqsad
Video generatsiyasi muvaffaqiyatli tugagach, **bitta funksiya chaqiruvi** orqali `bot/` papkasidagi jarayon ishga tushadi: u video ma’lumotlaridan tayyor shablon asosida o‘zbekcha / inglizcha post matnini yozadi va MP4 videoni Telegram kanalga yuboradi.

| Parametr | Qiymat |
| :--- | :--- |
| Kanal | `@bilasizmi_bu_fakt` (https://t.me/bilasizmi_bu_fakt) |
| Bot | `@Yordamchi_Postchi_Bot` (kanalda admin, **«Post Messages»** huquqi bilan) |
| Muhit | To‘liq lokal: server, webhook, `polling` yo‘q — faqat chiquvchi `HTTPS` so‘rovlar `api.telegram.org` ga |
| Texnologiya | `Node.js 22` (mavjud `render.mjs` lar bilan bir xil), **qo‘shimcha `npm` paketlarsiz**: `fetch`, `FormData`, `fs.openAsBlob` |

### Qamrov
- **Kiradi (barcha 7 ta mavjud video yo‘nalish):** `world-countries`, `math-quiz`, `kids-quiz` (`animals` / `colors` / `fruits`), `odd-one-out-3d`, `counting-train`, `map-facts`, `road-rules`.
- **Kirmaydi:** video uchun alohida `thumbnail` yasash, rejalashtirilgan (`scheduled`) postlar, lokal Telegram Bot API server.

---

### Papka Tuzilishi

```text
bot/
├── index.mjs           # publishVideo() — tashqaridan chaqiriladigan YAGONA funksiya
├── worker.mjs          # Fon jarayoni: outbox navbatini ketma-ket Telegramga yuboradi
├── cli.mjs             # make bot-* buyruqlari uchun CLI (check / preview / send / retry / status)
├── config.mjs          # bot/.env ni o‘qish va default qiymatlar
├── caption.mjs         # Shablon tanlash, HTML escape, 1024 belgi limitiga moslash
├── telegram.mjs        # getMe, getChatMember, sendVideo (+ 429 / tarmoq xatosida retry)
├── templates/
│   ├── uz.mjs          # Har bir loyiha uchun o‘zbekcha shablon funksiyalari
│   └── en.mjs          # Har bir loyiha uchun inglizcha shablon funksiyalari
├── .env.example        # Namuna (gitga tushadi, token YO‘Q)
├── .env                # Haqiqiy token (gitignored)
├── outbox/             # Yuborilishi kutilayotgan job fayllar (gitignored)
├── state/              # sent.jsonl, failed/, worker.lock (gitignored)
└── logs/               # worker.log (gitignored)
```

---

### 1. Yagona Chaqiruv Funksiyasi — `publishVideo()`

```js
import { publishVideo } from "../../../bot/index.mjs";

await publishVideo({
  project: "world-countries",      // world-countries | math-quiz | kids-quiz | odd-one-out-3d | counting-train | map-facts | road-rules
  lang: "uz",                      // uz | en
  videoPath,                       // videos/countries/uz/043_UZB_ozbekiston.mp4
  metaPath,                        // ixtiyoriy; berilmasa videoPath dagi .mp4 → .txt
  timeline,                        // timeline.json ning O‘ZI (obyekt), yo‘li emas
});
```

**Qayerdan chaqiriladi:** har bir loyihaning `scripts/render.mjs` faylining **eng oxirida** — video eksporti va (bo‘lsa) navbat `--commit` i muvaffaqiyatli tugagandan **keyin**.
- `world-countries`, `odd-one-out-3d`: `--commit` dan keyin (navbat siljimagan video kanalga ketib qolmasligi uchun).
- `math-quiz`, `kids-quiz`: `for (const lang of langs)` sikli ichida, har bir til videosi uchun alohida (`L=all` da 2 ta post).
- Umumiy eksportchilar ([exportNodeCanvas.mjs](shared/exportNodeCanvas.mjs), [exportVideo.mjs](shared/exportVideo.mjs)) ichiga **qo‘yilmaydi**: ularda `project` / `lang` / `.txt` ma’lumoti yo‘q va ular snapshot / preview rejimlarida ham ishlatiladi.

**Funksiya nima qiladi (bloklamaydi, `< 200 ms`):**
1. `BOT=0` yoki `AUTO_POST_ENABLED=0` yoki `.env` da token yo‘q bo‘lsa → bitta qator xabar chiqarib qaytadi, render jarayoni davom etadi.
2. **Snapshot job yaratadi:** `bot/outbox/<YYYYMMDD_HHMMSS>_<project>_<lang>_<fileStem>.json` ichiga `project`, `lang`, `videoPath` (absolyut), `.txt` matni, `timeline` nusxasi, `width` / `height` / `duration`, `sha256`, `createdAt` yoziladi.
   > `projects/*/assets/timeline.json` har renderda ustidan yoziladi, shuning uchun bot uni keyinroq qayta o‘qimaydi — barcha kerakli ma’lumot job ichida saqlanadi.
3. **`bot/worker.mjs` ni alohida fon jarayoni sifatida ishga tushiradi** (`spawn(..., { detached: true, stdio: "ignore" }).unref()`, `cwd: bot/`). Worker allaqachon ishlayotgan bo‘lsa (`state/worker.lock` + PID tekshiruvi) yangisi ochilmaydi — mavjud worker yangi jobni ham oladi.
4. Hech qachon `throw` qilmaydi: bot qismidagi har qanday xato video generatsiyasini yiqitmaydi.

---

### 2. Fon Jarayoni — `bot/worker.mjs`
- `outbox/` dagi joblarni **yaratilish tartibida, birma-bir** yuboradi (parallel yuklash yo‘q).
- **Dublikat himoyasi:** `state/sent.jsonl` da shu `sha256` bor bo‘lsa job yuborilmaydi (`make bot-send ... FORCE=1` bilan majburlash mumkin). Fakt tuzatilib qayta render qilingan video yangi `sha256` ga ega bo‘lgani uchun qayta yuboriladi.
- **Postlar oralig‘i:** `0` — video tayyor bo‘lishi bilan darhol yuboriladi (ixtiyoriy `POST_MIN_INTERVAL_SEC` sozlamasi orqali kechiktirish mumkin, default `0`).
- **Xatolar:**
  - `429 Too Many Requests` → `retry_after` soniya kutib qayta urinadi.
  - Tarmoq / `5xx` → `5s`, `30s`, `120s` kutib jami `3` urinish.
  - `400` / `403` (noto‘g‘ri kanal, bot admin emas, caption xato) → qayta urinmaydi.
  - Muvaffaqiyatsiz job `state/failed/` ga ko‘chiriladi va xato sababi bilan saqlanadi; `make bot-retry` ularni `outbox/` ga qaytaradi.
- Muvaffaqiyatli yuborilgach: `state/sent.jsonl` ga `{ sha256, videoPath, project, lang, message_id, postUrl, sentAt }` yoziladi, job fayli o‘chiriladi, terminal logiga `https://t.me/bilasizmi_bu_fakt/<message_id>` chiqadi.
- Outbox bo‘shagach worker o‘zi yopiladi va `worker.lock` ni o‘chiradi.

---

### 3. Post Matni: Tayyor Shablonlar (`uz` / `en`)

**Tilni tanlash (`POST_LANG=match`):**
- Har bir video qat’iy **o‘z tilida** post qilinadi: `uz` video → o‘zbekcha shablon (`templates/uz.mjs`), `en` video → inglizcha shablon (`templates/en.mjs`). `map-facts` va `road-rules` hozirda inglizcha (`lang: "en"`) bo‘lgani uchun inglizcha shablondan foydalanadi.

**Ma’lumot manbai (ustuvorlik tartibida):**
1. Job ichidagi `timeline` (aniq tuzilgan maydonlar).
2. `.txt` metadata — faqat shablonda maydon yetishmasa zaxira sifatida; undagi YouTube’ga xos qismlar (`#shorts`, *«Like and subscribe»*, *«Shorts»*, *«obuna bo‘ling»*) olib tashlanadi.

| Loyiha | `timeline` dan olinadigan maydonlar | Post mazmuni |
| :--- | :--- | :--- |
| `world-countries` | `country.{flag, uz, en, capitalUz, capitalEn, continentUz, regionUz, regionEn, pop, popRank, area, areaRank, factUz, factEn}` | Sarlavha, poytaxt, qit’a / mintaqa, aholi (`#o‘rin`), maydon, qiziqarli fakt, savol-CTA |
| `math-quiz` | `mode`, `opsArg`, `level`, `problems[]`, `duration` | Mavzu (`+ − × ÷`), daraja, *«Javobni videoda ko‘rishdan oldin izohga yozing!»* — **to‘g‘ri javob postda oshkor qilinmaydi** |
| `kids-quiz` | `topic`, `picks[]` (nomlar) | Mavzu (hayvonlar / ranglar / mevalar), ro‘yxat (`5` tadan ko‘p bo‘lsa `… +N`), ota-onalar uchun 1 qator |
| `odd-one-out-3d` | `item`, `diffType`, `rows × cols` | *«20 ta … orasidan bittasi boshqacha!»*, *«Necha soniyada topdingiz?»* — **javob (qator / ustun) oshkor qilinmaydi** |
| `counting-train` | `from`, `to`, `step` | *«1 dan 100 gacha sanaymiz»*, maqsadli yosh |
| `map-facts` | `duration`, `cues[]` (`badge`, `text`) | *«5 Wild Facts About Uzbekistan»* — asosiy faktlar xulosasi va savol-CTA |
| `road-rules` | `duration`, `cues[]` (`scene`, `text`) | *«5 Places Where Overtaking Is Forbidden»* — yo‘l qoidalari xulosasi va CTA |

**Namuna (`world-countries`, `uz`):**
```html
🇺🇿 <b>O‘zbekiston</b>

🏛 Poytaxti: Toshkent
📍 Osiyo • Markaziy Osiyo
👥 Aholisi: 37 724 223 (dunyoda 43-o‘rin)
🗺 Maydoni: 448 978 km²

💡 <b>Bilasizmi?</b> Dunyodagi ikki karra dengizga chiqish imkoni yo‘q ikki davlatdan biri.

👇 Keyingi davlatni izohda yozing!

#dunyo_davlatlari #geografiya #ozbekiston
@bilasizmi_bu_fakt
```

**Namuna (`world-countries`, `en`):**
```html
🇺🇿 <b>Uzbekistan</b>

🏛 Capital: Tashkent
📍 Asia • Central Asia
👥 Population: 37.7 million (#43 in the world)
🗺 Area: 448,978 km²

💡 <b>Did you know?</b> Uzbekistan is one of only two double-landlocked countries in the world.

👇 Which country should we explore next?

#countries #geography #uzbekistan
@bilasizmi_bu_fakt
```

**Formatlash qoidalari:**
- `parse_mode: "HTML"`; barcha dinamik qiymatlarda `&`, `<`, `>` escape qilinadi.
- **`1024` belgi limiti** HTML teglarsiz ko‘rinadigan matnga nisbatan hisoblanadi. Oshsa, qisqartirish tartibi: (1) `kids-quiz` ro‘yxati → (2) fakt matni gap chegarasida `…` bilan → (3) xeshteglar soni. Sarlavha va `@bilasizmi_bu_fakt` imzosi hech qachon kesilmaydi.
- Sonlar: `uz` da bo‘sh joy bilan (`37 724 223`), `en` da vergul bilan (`448,978`) yoki `million` / `billion`.
- O‘zbekcha matnlarda `o‘`, `g‘` uchun yagona belgi (`‘`) ishlatiladi.

---

### 4. Telegram API (`bot/telegram.mjs`)
- `sendVideo`: `chat_id`, `video` (`fs.openAsBlob` orqali `multipart/form-data`), `caption`, `parse_mode`, `width`, `height`, `duration` (`Math.round(timeline.duration)`), `supports_streaming: true`, `disable_notification` (`POST_SILENT`).
- **Fayl hajmi:** Bot API `50 MB` gacha qabul qiladi (Shorts odatda `1–30 MB`).
  - `> 49 MB` va `COMPRESS_IF_LARGE=1` bo‘lsa — `ffmpeg` bilan `bot/state/tmp/` ga davomiylikka qarab bitreyti hisoblangan `<= 48 MB` nusxa yaratiladi, yuborilgach o‘chiriladi (asl fayl o‘zgarmaydi).
  - Aks holda job aniq sabab bilan (`file too large: 63.2 MB`) `failed/` ga tushadi.
- Token loglarda, xato xabarlarida va job fayllarida **hech qachon** ko‘rinmaydi (URL maskalanadi).

---

### 5. Sozlamalar (`bot/.env`)

```env
TELEGRAM_BOT_TOKEN=            # @Yordamchi_Postchi_Bot tokeni (@BotFather dan)
TELEGRAM_CHANNEL_ID=@bilasizmi_bu_fakt
AUTO_POST_ENABLED=1            # 0 = render tugaganda yubormaydi
POST_LANG=match                # har bir video o‘z tilida (uz -> uz, en -> en)
POST_MIN_INTERVAL_SEC=0        # 0 = video tayyor bo‘lishi bilan darhol yuboriladi
POST_SILENT=0                  # 1 = obunachilarga ovozsiz bildirishnoma
COMPRESS_IF_LARGE=1
DRY_RUN=0                      # 1 = yubormaydi, caption ni worker.log ga yozadi
```

**`.gitignore` ga qo‘shiladi:** `bot/outbox/`, `bot/state/`, `bot/logs/` va **`!bot/.env.example`** (hozirgi `.env.*` qoidasi namuna faylni ham yashirib qo‘yadi).

---

### 6. `Makefile` Buyruqlari

| Buyruq | Vazifasi |
| :--- | :--- |
| `make country`, `make math-short-v`, `make fruits-en`, … | Odatdagidek ishlaydi; oxirida avtomatik post navbatga qo‘yiladi |
| `make country BOT=0` | Shu bitta render uchun avto-postni o‘chiradi |
| `make bot-check` | Token (`getMe`), kanal va botning `can_post_messages` huquqini (`getChatMember`) tekshiradi |
| `make bot-preview VIDEO=videos/.../x.mp4` | Yubormasdan tayyor caption va belgilar sonini ko‘rsatadi |
| `make bot-send VIDEO=videos/.../x.mp4 [FORCE=1]` | Tayyor videoni qo‘lda navbatga qo‘yadi (`project` / `lang` papka yo‘lidan, ma’lumot `.txt` dan) |
| `make bot-status` | `outbox` / `failed` soni, oxirgi `5` ta yuborilgan post havolasi |
| `make bot-retry` | `failed/` dagi joblarni qayta navbatga qo‘yadi |

---

### Tekshiruv Mezonlari
- [ ] `make bot-check` bot va kanal huquqlarini to‘g‘ri aniqlaydi (bot admin bo‘lmasa tushunarli xato chiqaradi).
- [ ] Barcha `7` ta loyihaning (`world-countries`, `math-quiz`, `kids-quiz`, `odd-one-out-3d`, `counting-train`, `map-facts`, `road-rules`) har biri uchun o‘z tilida `DRY_RUN=1` caption to‘g‘ri chiqadi, ko‘rinadigan matn `<= 1024` belgi, HTML Telegram tomonidan qabul qilinadi.
- [ ] `make country` / `make math-short-v L=en` tugagach video darhol (`30–60 s` ichida) kanalda paydo bo‘ladi, `1080×1920` nisbat va davomiylik to‘g‘ri ko‘rinadi.
- [ ] `publishVideo()` render jarayonini `200 ms` dan ortiq ushlab turmaydi; internet o‘chiq bo‘lsa ham render va navbat (`queue_state.json`) buzilmaydi, job `failed/` ga tushadi va `make bot-retry` bilan yuboriladi.
- [ ] Ketma-ket `3` ta render qilinganda postlar aynan shu tartibda, dublikatsiz chiqadi.
- [ ] Token gitga tushmaydi (`git status` da `bot/.env` ko‘rinmaydi), loglarda token yo‘q.
