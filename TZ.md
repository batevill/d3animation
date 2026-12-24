# Texnik Topshiriq (TZ) — Rejalashtirilgan Ishlar

> [!NOTE]
> Tugallangan barcha tizimlar va imkoniyatlar (`counting-train`, `kids-quiz`, `world-countries`, `odd-one-out-3d`, `math-quiz`, `spot-difference`, `bot/` Telegram avto-post boti) hujjati [README.md](README.md) ga ko‘chirilgan. Ushbu faylda **faqat hali bajarilmagan** ishlar saqlanadi.

---

## 1. 100 talik "Spot the Difference" (`projects/spot-difference/`) — Qolgan Rasmlarni Generatsiya Qilish

> [!IMPORTANT]
> Foydalanuvchi *"100 talik spot differensning qolgan rasmlarini generate qil"* (yoki *"keyingi mavzularni davom ettir"*) deganda, [themes_100.json](projects/spot-difference/data/themes_100.json) ichidagi hali `"ready"` bo‘lmagan (`"bg_ready"` va `"planned"`) mavzular uchun **Nano Banana (`image-generator` subagenti)** orqali fon va `4×2` prop rasmlarini yaratib, tizimga ulash tushuniladi.

### Joriy Holatni Tekshirish (Har Safar Boshlashdan Oldin)
`themes_100.json` dagi haqiqiy holat va keyingi navbatdagi mavzularni terminalda ko‘rish:
```bash
python3 -c 'import json; from collections import Counter; d=json.load(open("projects/spot-difference/data/themes_100.json")); ts=[t for c in d["categories"] for t in c["themes"]]; print(dict(Counter(t["status"] for t in ts))); print("bg_ready:", [t["id"] for t in ts if t["status"]=="bg_ready"]); print("next planned:", [t["id"] for t in ts if t["status"]=="planned"][:10])'
```
*(2026-12-24 holatiga: `12` ta `ready`, `2` ta `bg_ready` (`garage`, `backyard` — faqat proplari kerak), `86` ta `planned` (`balcony`, `pizzeria`, `sushi_bar`, ...)).*

---

### Rasm Generatsiya Qilish va Ulash Qoidalari (Agent Uchun Ko‘rsatma)

1. **Qaysi vositadan foydalaniladi:**
   - Lokal muhitda tashqi rasm-generatsiya API kaliti/CLI yo‘q; barcha rasmlar **o‘rnatilgan `image-generator` subagenti (Nano Banana / `generate_image`)** orqali yaratiladi.
2. **QAT’IY QOIDA — Sekventsial (1 tadan) chaqirish:**
   - `image-generator` subagentini **hech qachon parallel (bir nechta birdaniga) chaqirmang** — parallel so‘rovlar serverda `HTTP 503 UNAVAILABLE` beradi. Har safar **faqat 1 ta** `image-generator` chaqiring; u tugagach keyingisini boshlang.
3. **Kvota limiti (`HTTP 429`):**
   - Nano Banana bitta ~5 soatlik oynada taxminan ~11 ta rasm beradi. Agar `HTTP 429 RESOURCE_EXHAUSTED` chiqsa, darhol to‘xtang, ungacha tayyor bo‘lgan barcha mavzularni saqlab/tekshirib qo‘ying va kvota tiklanish vaqtini foydalanuvchiga ayting.
4. **Navbat tartibi:**
   - Avval `"bg_ready"` mavzularni tugating (`assets/scenes/<id>.png` allaqachon bor, faqat `propsSheetPrompt` kerak — `1` ta rasm bilan mavzu tayyor bo‘ladi), so‘ng `"planned"` mavzularni tartib bilan davom ettiring (`bgPrompt` + `propsSheetPrompt`).
5. **Har bir mavzuni to‘liq integratsiya qilish tartibi (saqlanmasdan keyingi mavzuga o‘tmaslik):**
   - **A. Generatsiya:**
     - Fon (`bgPrompt`): `AspectRatio: 3:2`, matnsiz/odamsiz/bo‘sh yuzali.
     - Proplar (`propsSheetPrompt`): `AspectRatio: 16:9`, `PURE SOLID WHITE (#FFFFFF)` fonda aniq `4×2` jadval (`1-4` yuqorida, `5-8` pastda, soyasiz, chiziqsiz, ustma-ust tushmasdan).
   - **B. Kesish va saqlash ([add_theme_assets.py](projects/spot-difference/scripts/add_theme_assets.py)):**
     ```bash
     python3 projects/spot-difference/scripts/add_theme_assets.py --theme <id> --bg <raw_bg_path> --sheet <raw_sheet_path>
     ```
     - Fon `990×636` PNG bo‘lib `projects/spot-difference/assets/scenes/<id>.png` ga, `8` ta prop esa shaffof RGBA PNG bo‘lib `projects/spot-difference/assets/props/<id>/<prop>.png` ga saqlanadi.
     - Agar tutqich/ramka/shisha ichida yopiq oq fon bo‘laklari qolib ketsa (`lantern_old` kabi), neytral oq piksellarni shaffof qiling.
   - **C. Vizual `slots` kalibrlash ([catalog.json](projects/spot-difference/data/catalog.json)):**
     - `assets/scenes/<id>.png` ustiga koordinata to‘ri chizib `read_file` bilan ko‘ring va barcha sirtlar (tokcha, stol, pol, osmon va h.k.) uchun `x`, `bottomY`, `height`, `maxWidth`, `shadow` (`0` osmon obyektlari uchun), `zone`, `noTilt`, `allow` qiymatlarini `catalog.json` ga qo‘shing (`props` bo‘limida `uz`, `en`, `hue`, `asym`, `tilt` bilan birga).
     - Test render chizib `read_file` orqali hamma prop o‘z yuzasida turganini va bir-birini to‘sib qo‘ymaganini tekshiring.
   - **D. Holatni yangilash va tekshirish:**
     - [themes_100.json](projects/spot-difference/data/themes_100.json) (`status: "ready"`, `readyCount`) va [build_scenarios_100.py](projects/spot-difference/scripts/build_scenarios_100.py) ni sinxron yangilang (agar faqat fon tayyor bo‘lsa `"bg_ready"` qilib belgilang).
     - Yakunda `node projects/spot-difference/scripts/render.mjs --list` va `generateSpotFrames` orqali barcha yangi sahnalar `5` tadan farq yasashini tekshiring.
