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

