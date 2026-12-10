# Shorts Animation Studio (`d3animation`)

Kod asosida YouTube Shorts va bolalar uchun ta’limiy videolar (`1080×1920`, `30 fps`) yaratuvchi ko‘p yo‘nalishli studiya.

## Papkalar Tuzilmasi
- `projects/kids-quiz/` — **Ranglar va Hayvonlar viktorinasi (`Learn Colors` & `Learn Animals`):** `Learn Colors` (`10` ta rang, `25` ta obyekt) hamda `Learn Animals` (`34` ta hayvon — `9` ta klassik + `25` ta qiziqarli faktli hayvon, sirli siluet + audio SFX) `5` xil jonli tabiat sahnasi (`lake_fishing`, `mountain_river`, `waterfall_valley`, `rainbow_pond`, `sunset_valley`), `3-2-1` taymer va `uz` versiyada inglizcha nomlar talaffuzi bilan
- `projects/counting-train/` — **Sonlar poyezdi (`Counting Train`):** `uz`/`en` tillarida `0..1000` sonlar, qadamlab sanash, almashuvchi random ovozlar, kun/tun sikli, bayram konfettisi
- `projects/map-facts/` — **Geografiya va faktlar:** `d3-geo` + `world-atlas` xaritalari, animatsiyali grafiklar, Atlas personaji va inglizcha ovoz
- `projects/road-rules/` — **Yo‘l harakati qoidalari:** yuqoridan ko‘rinishdagi 2D simulyator, ikki ovozli suhbat va karaoke subtitrlar
- `shared/exportNodeCanvas.mjs` — Chrome’siz tezkor `Node Skia` (`@napi-rs/canvas`) parallel `RGBA` + `FFmpeg` (`-preset veryfast -crf 18`) eksport dvigateli (`counting-train` va `kids-quiz` uchun)
- `shared/exportVideo.mjs` — Headless Chrome + `FFmpeg` MP4 eksport dvigateli (`map-facts`, `road-rules` hamda `--chrome` / `--png` zaxira rejimlari)
- `videos/colors/{uz,en}/`, `videos/animals/{uz,en}/`, `videos/numbers/{uz,en}/`, `videos/facts/`, `videos/auto/` — Eksport qilingan `.mp4` videolar va tayyor YouTube metadata `.txt` fayllari
- `YouTube.md` — Video yonida qisqa `.txt` metadata (sarlavha, tavsif, hashtag va teglar) yaratish shabloni
- `.agents/skills/` — O‘rnatilgan Antigravity ko‘nikmalari (`threejs-*`, `watch`, `rea-video`, `shot-director`)

## Buyruqlar

### Umumiy
- **Brauzerda jonli ko‘rish (Studio Hub):** `npm run dev` (`http://localhost:5173`)
- **Barcha loyihalarni yig‘ish (build):** `npm run build`

### 1. Ranglar Viktorinasi (`render:colors`)
Har safar ranglar, obyektlar va tabiat manzarasi **avtomatik tasodifiy** tanlanadi. Shunchaki ranglar soni (`1`–`10`) va tilni (`uz`, `en`, `all`) yozasiz:
- **O‘zbekcha (`4` ta tasodifiy rang):** `npm run render:colors 4 uz`
- **Inglizcha (`7` ta tasodifiy rang):** `npm run render:colors 7 en`
- **Barcha `10` ta rang bilan (qora va oq ham):** `npm run render:colors 10 uz`
- **Ham `uz`, ham `en` ni bittada chiqarish:** `npm run render:colors 4 all`

*(Tayyor `.mp4` va `.txt` fayllar `videos/colors/uz/` hamda `videos/colors/en/` papkasiga tushadi.)*

### 2. Hayvonlar Viktorinasi (`render:animals`)
`34` ta hayvon (`9` ta klassik + `25` ta qiziqarli faktli hayvon) ichidan har safar tasodifiy tanlanadi, sirli siluet + audio SFX + `3-2-1` taymerda ochiladi:
- **O‘zbekcha (`5` ta tasodifiy hayvon):** `npm run render:animals 5 uz`
- **Inglizcha (`5` ta tasodifiy hayvon):** `npm run render:animals 5 en`
- **Ham `uz`, ham `en` ni bittada chiqarish:** `npm run render:animals 5 all`
- **Maxsus ro‘yxat / guruh / aniq fayl nomi:** `npm run render:animals -- 25 uz --pool wonder` yoki `npm run render:animals -- --animals cat,giraffe,dolphin,panda,chameleon --lang all --out-name learn_animals`

- **Hayvonlar ovoz bankini oldindan tayyorlash (`voicebank/`):** `npm run voicebank:quiz` (`34` ta hayvon va `16` ta ovoz uchun `2,292` ta offline klip)

*(Tayyor `.mp4` va `.txt` fayllar `videos/animals/uz/` hamda `videos/animals/en/` papkasiga tushadi.)*

### 3. Sonlar Poyezdi (`render:counting`)
- **O‘zbekcha MP4 + YouTube `.txt`:** `npm run render:counting -- 0 5 uz` → `videos/numbers/uz/count_0_5.mp4` + `count_0_5.txt`
- **Inglizcha MP4 + YouTube `.txt`:** `npm run render:counting -- 0 5 en` → `videos/numbers/en/count_0_5.mp4` + `count_0_5.txt`
- **Qadamlab sanash (`2`, `5`, `10` tadan):** `npm run render:counting -- 0 100 en --step 5` → `videos/numbers/en/count_0_100_step5.mp4` + `count_0_100_step5.txt`
- **Qo‘shimcha misollar:** `npm run render:counting -- 0 30 uz --speed 0.84 --gap 0.55 --min-beat 1.40 --encourage-every 25 --no-animal-sfx` (`--chrome` yoki `--png` — brauzer orqali zaxira eksport)

### 4. Boshqa Loyihalar
- **Map Facts MP4:** `npm run render:map-facts` → `videos/facts/uzbekistan_facts.mp4`
- **Road Rules MP4:** `npm run render:road-rules` → `videos/auto/traffic.mp4`

## Ovoz Banki (`vois/`)
- **Ovozlar:** jami `16` ta (`9` ta o‘zbekcha `vois/uz/` papkasida, `7` ta inglizcha `vois/en/` papkasida)
- **Tayyor sonlar oralig‘i:** `0` .. `1000` (har bir ovoz uchun `1,001` tadan son)
- **Audio fayllar:** `16,016` ta son klipi (`9,009` UZ + `7,007` EN), `48` ta ibora klipi (`16` ta `outro` + `32` ta rag‘bat) va `marimba_loop.mp3` (`projects/counting-train/phrases/`)
- **Qayta yaratish / yangilash:** `python3 vois/generate_vois.py --from 0 --to 1000`
