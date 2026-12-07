# `vois` — raqam ovozlari bazasi (`0..599`)

Har bir ovoz uchun alohida papka ochilgan va har bir papkada `0.mp3` dan **`599.mp3`** gacha **`600` tadan** raqam MP3 fayllari joylashgan (jami **`16` ta ovoz**, **`9,600` ta raqam MP3** + `48` ta frazalar klipi):

## O‘zbekcha (`vois/uz/` — `9` ta ovoz × `600` = `5,400` ta MP3)
- `01_madina_tabiiy/` — Madina (Tabiiy)
- `02_madina_yosh/` — Madina (Yosh, quvnoq)
- `03_madina_osmir/` — Madina (O‘smir, shodon)
- `04_madina_mayin_sekin/` — Madina (Mayin, sokin)
- `05_madina_quvnoq_tez/` — Madina (Quvnoq, chaqqon)
- `06_sardor_tabiiy/` — Sardor (Tabiiy)
- `07_sardor_yosh/` — Sardor (Yosh, jonli)
- `08_sardor_osmir/` — Sardor (O‘smir, shodon)
- `09_sardor_shodon_tez/` — Sardor (Chaqqon, tez)

## Inglizcha (`vois/en/` — `7` ta ovoz × `600` = `4,200` ta MP3)
- `01_teen_girl_ana_us_warm/` — Ana (US Teen Girl)
- `02_teen_girl_maisie_uk_sweet/` — Maisie (UK Teen Girl)
- `03_teen_girl_ava_us_cheerful/` — Ava (US Cheerful)
- `04_teen_girl_emma_us_clear/` — Emma (US Clear)
- `05_teen_boy_brian_us_chill/` — Brian (US Teen Boy)
- `06_teen_boy_andrew_us_friendly/` — Andrew (US Friendly)
- `07_teen_boy_ryan_uk_energetic/` — Ryan (UK Teen Boy)

*(Eslatma: `edge-tts` tizimida ona tilidagi o‘zbek ovozlari faqat 2 ta — `Madina` va `Sardor`; `uz/` ichidagi 9 ta papka shu ikki ovozning 9 xil ohang va tempdagi variantlaridir, `en/` ichidagi 7 ta papka esa 7 ta mustaqil inglizcha ovozdir.)*

Qayta tekshirish / keyingi bosqichni (`600..699`) yaratish uchun: `python3 vois/generate_vois.py --from 600 --to 699`
