.PHONY: help dev build \
	country country-en country-status country-reset country-voicebank extract-countries \
	animals animals-en animals-all animal-sfx animal-sfx-force voicebank-quiz \
	colors colors-en colors-all \
	fruits fruits-en fruits-all \
	counting counting-en voicebank-numbers \
	map-facts map-facts-audio road-rules road-rules-audio \
	odd3d odd3d-en odd3d-auto odd3d-list odd3d-pens odd3d-pens-en \
	odd3d-next odd3d-next-en odd3d-status odd3d-reset \
	odd3d-12 odd3d-15 odd3d-30 odd3d-45 odd3d-60 odd3d-90 odd3d-120 odd3d-180 \
	math-short math-short-v math-short-h math-long math-long-v math-long-h math-voicebank \
	spot-next spot-next-en \
	spot-img spot-img-en spot-img-all \
	bot-check bot-preview bot-send bot-status bot-retry

# Default parameters (override on command line, e.g. make animals L=en COUNT=10)
L ?= uz
STEP ?= 1
SPEED ?= 0.84
GAP ?= 0.55
MIN_BEAT ?= 1.40

help:
	@echo "============================================================="
	@echo "  d3animation (Shorts Animation Studio) — Make Buyruqlari"
	@echo "============================================================="
	@echo ""
	@echo "Umumiy:"
	@echo "  make dev                 Brauzer Studio Hub (http://localhost:5173)"
	@echo "  make build               Barcha loyihalarni build qilish (Vite)"
	@echo ""
	@echo "1. Dunyo Davlatlari (195 davlat navbati):"
	@echo "  make country             Navbatdagi 1 ta davlat videosi (L=uz|en)"
	@echo "  make country-en          Navbatdagi 1 ta davlat videosi (EN)"
	@echo "  make country COUNTRY=UZB Navbatni buzmasdan aniq davlat (№ / ISO-3)"
	@echo "  make country-status      Navbat holatini ko'rish (L=uz|en)"
	@echo "  make country-reset       Navbatni #1 ga qaytarish (L=uz|en)"
	@echo "  make country-voicebank   Barcha 195 davlat ovozini oldindan keshlash (L=all|uz|en)"
	@echo "  make extract-countries   Excel dan countries.json ni qayta yig'ish"
	@echo ""
	@echo "2. Hayvonlar Viktorinasi (34 ta hayvon):"
	@echo "  make animals             Tasodifiy hayvonlar (COUNT=5 L=uz|en|all)"
	@echo "  make animals-en          Inglizcha hayvonlar (COUNT=10)"
	@echo "  make animals-all         Ham UZ, ham EN (COUNT=5)"
	@echo "  make animal-sfx          CC0 hayvon ovozlarini tayyorlash/tekshirish"
	@echo "  make animal-sfx-force    Barcha 34 ta hayvon WAV SFX ni qayta yig'ish"
	@echo "  make voicebank-quiz      Oflayn TTS voicebank yaratish (TOPIC=animals|colors|fruits|all)"
	@echo ""
	@echo "3. Mevalar va Sanash Viktorinasi (32 ta meva, 1..N sanash):"
	@echo "  make fruits              Tasodifiy mevalar + sanash (COUNT=4 L=uz|en|all)"
	@echo "  make fruits-en           Inglizcha mevalar + sanash (COUNT=4)"
	@echo "  make fruits-all          Ham UZ, ham EN (COUNT=4)"
	@echo ""
	@echo "4. Ranglar Viktorinasi (10 ta rang):"
	@echo "  make colors              Tasodifiy ranglar (COUNT=4 L=uz|en|all)"
	@echo "  make colors-en           Inglizcha ranglar (COUNT=7)"
	@echo "  make colors-all          Ham UZ, ham EN (COUNT=4)"
	@echo ""
	@echo "5. Sonlar Poyezdi (0..1000):"
	@echo "  make counting            Sonlar videosi (FROM=0 TO=5 L=uz STEP=1)"
	@echo "  make counting-en         Inglizcha sonlar videosi (FROM=0 TO=10)"
	@echo "  make voicebank-numbers   vois/ son ovoz bankini yaratish"
	@echo ""
	@echo "6. Boshqa Loyihalar:"
	@echo "  make map-facts           Map Facts audio + video eksport"
	@echo "  make road-rules          Road Rules audio + video eksport"
	@echo "  make odd3d               Realistik 3D 'Farqlisini Top' (100 ta predmet, ITEM=auto|caps|... ODD_DUR=15)"
	@echo "  make odd3d-next          Ketma-ket navbatdan keyingi 15s video (L=uz|en, #100 dan keyin #1 ga qaytadi)"
	@echo "  make odd3d-next-en       Navbatdagi keyingi 15s video (EN)"
	@echo "  make odd3d-status        3D predmetlar navbati holatini ko'rish (L=uz|en)"
	@echo "  make odd3d-reset         3D predmetlar navbatini #1 ga qaytarish (L=uz|en)"
	@echo "  make odd3d-12|15|30|45|60|90|120|180  Belgilangan sekundlik (12..180s) takrorlanuvchi musiqa bilan video"
	@echo "  make odd3d-auto          Tasodifiy 3D predmet va tasodifiy farq bilan video"
	@echo "  make odd3d-list          Mavjud 3D predmetlar va farq turlari ro'yxati"
	@echo "  make odd3d-en            Inglizcha yakuniy izoh bilan (ITEM=auto|caps|...)"
	@echo "  make odd3d-pens          Realistik 3D Ruchkalar testi (L=uz|en)"
	@echo ""
	@echo "7. Matematika Viktorinasi (0..1000, Variantli A/B/C/D, 9:16 va 16:9):"
	@echo "  make math-voicebank      Matematika iboralari oflayn voicebankini yaratish (L=all|uz|en)"
	@echo "  make math-short          15s bitta amalli video (ASPECT=9:16|16:9 OPS=mixed|add|sub|mul|div LEVEL=medium CHOICES=3 L=uz|en|all)"
	@echo "  make math-short-v        15s vertikal (9:16, 1080x1920) video UZ"
	@echo "  make math-short-v L=en   15s vertikal (9:16, 1080x1920) video EN"
	@echo "  make math-short-h        15s gorizontal (16:9, 1920x1080) video"
	@echo "  make math-long           3+ min ko'p amalli video (MIN_DUR=180 ASPECT=16:9|9:16 OPS=mixed LEVEL=medium CHOICES=3 READ_OPT=0|1)"
	@echo "  make math-long-v         3+ min vertikal (9:16) video"
	@echo "  make math-long-h         3+ min gorizontal (16:9) video"
	@echo ""
	@echo "8. 5 ta Farqni Top (2.5D Layerli Shorts, 15s, javoblarsiz):"
	@echo "  make spot-next           Navbatdagi keyingi sahna videosi (L=uz|en|all)"
	@echo "  make spot-next-en        Navbatdagi keyingi sahna videosi (EN)"
	@echo "  make spot-img            'spot differense image/' rasmlaridan navbatdagi 15s video (UZ)"
	@echo "  make spot-img-en         Rasmlar papkasidan navbatdagi 15s video (EN)"
	@echo "  make spot-img-all        Rasmlar papkasidan ham UZ, ham EN video"
	@echo ""
	@echo "9. Telegram Avto-Post Bot (@Yordamchi_Postchi_Bot -> @bilasizmi_bu_fakt):"
	@echo "  make bot-check           Bot tokeni va kanal admin huquqini tekshirish"
	@echo "  make bot-preview VIDEO=... Tayyor post matnini (yubormasdan) ko'rish"
	@echo "  make bot-send VIDEO=...  Tayyor videoni kanalga yuborish (FORCE=1)"
	@echo "  make bot-status          Bot navbati va oxirgi yuborilgan postlar"
	@echo "  make bot-retry           Xatolik bilan qolgan postlarni qayta yuborish"
	@echo "  (Render paytida avto-postni vaqtincha o'chirish: BOT=0)"

dev:
	npx vite --port 5173

build:
	npx vite build

# --- 1. World Countries (195) ---
country:
	node projects/world-countries/scripts/render.mjs --lang $(L) $(if $(COUNTRY),--country "$(COUNTRY)",)

country-en:
	node projects/world-countries/scripts/render.mjs --lang en $(if $(COUNTRY),--country "$(COUNTRY)",)

country-status:
	node projects/world-countries/scripts/render.mjs --lang $(L) --status

country-reset:
	node projects/world-countries/scripts/render.mjs --lang $(L) --reset

COUNTRY_VB_LANG := $(if $(filter command line,$(origin L)),$(L),all)
country-voicebank:
	python3 projects/world-countries/scripts/build_audio.py --precache --lang $(COUNTRY_VB_LANG)

extract-countries:
	python3 projects/world-countries/scripts/extract_countries.py

# --- 2. Kids Quiz: Animals ---
ANIMAL_COUNT ?= 5
animals:
	node projects/kids-quiz/scripts/render.mjs --topic animals --count $(or $(COUNT),$(ANIMAL_COUNT)) --lang $(L) \
		$(if $(POOL),--pool "$(POOL)",) \
		$(if $(ANIMALS),--animals "$(ANIMALS)",) \
		$(if $(SCENE),--scene "$(SCENE)",) \
		$(if $(SEED),--seed "$(SEED)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

animals-en:
	@$(MAKE) animals L=en COUNT=$(or $(COUNT),10)

animals-all:
	@$(MAKE) animals L=all COUNT=$(or $(COUNT),5)

animal-sfx:
	python3 projects/kids-quiz/scripts/build_animal_sfx.py

animal-sfx-force:
	python3 projects/kids-quiz/scripts/build_animal_sfx.py --force

TOPIC ?= animals
voicebank-quiz:
	python3 projects/kids-quiz/scripts/build_voicebank.py --topic $(TOPIC)

# --- 3. Kids Quiz: Colors ---
COLOR_COUNT ?= 4
colors:
	node projects/kids-quiz/scripts/render.mjs --topic colors --count $(or $(COUNT),$(COLOR_COUNT)) --lang $(L) \
		$(if $(POOL),--pool "$(POOL)",) \
		$(if $(COLORS),--colors "$(COLORS)",) \
		$(if $(SCENE),--scene "$(SCENE)",) \
		$(if $(SEED),--seed "$(SEED)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

colors-en:
	@$(MAKE) colors L=en COUNT=$(or $(COUNT),7)

colors-all:
	@$(MAKE) colors L=all COUNT=$(or $(COUNT),4)

# --- 4. Kids Quiz: Fruits & Counting ---
FRUIT_COUNT ?= 4
fruits:
	node projects/kids-quiz/scripts/render.mjs --topic fruits --count $(or $(COUNT),$(FRUIT_COUNT)) --lang $(L) \
		$(if $(POOL),--pool "$(POOL)",) \
		$(if $(FRUITS),--fruits "$(FRUITS)",) \
		$(if $(SCENE),--scene "$(SCENE)",) \
		$(if $(SEED),--seed "$(SEED)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

fruits-en:
	@$(MAKE) fruits L=en COUNT=$(or $(COUNT),4)

fruits-all:
	@$(MAKE) fruits L=all COUNT=$(or $(COUNT),4)

# --- 5. Counting Train (0..1000) ---
counting:
	node projects/counting-train/scripts/render.mjs --from $(or $(FROM),0) --to $(or $(TO),5) --lang $(L) --step $(STEP) --speed $(SPEED) --gap $(GAP) --min-beat $(MIN_BEAT) \
		$(if $(VOICE),--voice "$(VOICE)",) \
		$(if $(NO_ANIMAL_SFX),--no-animal-sfx,) \
		$(if $(CHROME),--chrome,) \
		$(if $(PNG),--png,)

counting-en:
	@$(MAKE) counting L=en FROM=$(or $(FROM),0) TO=$(or $(TO),10)

VB_LANG ?= both
voicebank-numbers:
	python3 vois/generate_vois.py --from $(or $(FROM),0) --to $(or $(TO),1000) --lang $(VB_LANG)

# --- 6. Map Facts & Road Rules ---
map-facts-audio:
	python3 projects/map-facts/scripts/build_audio.py

map-facts: map-facts-audio
	node projects/map-facts/scripts/render.mjs

road-rules-audio:
	python3 projects/road-rules/scripts/build_audio.py

road-rules: road-rules-audio
	node projects/road-rules/scripts/render.mjs

# --- 7. Odd One Out 3D ---
ITEM ?= caps
DIFF ?= auto
SURFACE ?= auto
ODD_DUR ?= 15
ODD_SEED_VAL := $(or $(ODD_SEED),$(SEED))
odd3d:
	node projects/odd-one-out-3d/scripts/render.mjs --item $(ITEM) --diff $(DIFF) --surface $(SURFACE) --lang $(L) --duration $(ODD_DUR) \
		$(if $(ODD_SEED_VAL),--seed "$(ODD_SEED_VAL)",) \
		$(if $(COLS),--cols $(COLS),) \
		$(if $(ROWS),--rows $(ROWS),) \
		$(if $(REVEAL_TEXT),--reveal-text "$(REVEAL_TEXT)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

odd3d-auto:
	@$(MAKE) odd3d ITEM=auto

odd3d-list:
	node projects/odd-one-out-3d/scripts/render.mjs --list

odd3d-en:
	@$(MAKE) odd3d L=en

odd3d-pens:
	@$(MAKE) odd3d ITEM=pens

odd3d-pens-en:
	@$(MAKE) odd3d ITEM=pens L=en

odd3d-next:
	node projects/odd-one-out-3d/scripts/render.mjs --queue --lang $(L) --duration 15

odd3d-next-en:
	@$(MAKE) odd3d-next L=en

odd3d-status:
	node projects/odd-one-out-3d/scripts/render.mjs --status --lang $(L)

odd3d-reset:
	node projects/odd-one-out-3d/scripts/render.mjs --reset --lang $(L)

odd3d-12:
	@$(MAKE) odd3d ODD_DUR=12

odd3d-15:
	@$(MAKE) odd3d ODD_DUR=15

odd3d-30:
	@$(MAKE) odd3d ODD_DUR=30

odd3d-45:
	@$(MAKE) odd3d ODD_DUR=45

odd3d-60:
	@$(MAKE) odd3d ODD_DUR=60

odd3d-90:
	@$(MAKE) odd3d ODD_DUR=90

odd3d-120:
	@$(MAKE) odd3d ODD_DUR=120

odd3d-180:
	@$(MAKE) odd3d ODD_DUR=180

# --- 8. Math Quiz (Multiple Choice, 0..1000, 9:16 & 16:9) ---
ASPECT ?= 9:16
OPS ?= mixed
LEVEL ?= medium
CHOICES ?= 3
MATH_DUR ?= 15
MIN_DUR ?= 180
VISUAL ?= auto
READ_OPT ?= 0

MATH_VB_LANG := $(if $(filter command line,$(origin L)),$(L),all)
math-voicebank:
	python3 projects/math-quiz/scripts/build_voicebank.py --lang $(MATH_VB_LANG)

math-short:
	node projects/math-quiz/scripts/render.mjs --mode short --aspect $(ASPECT) --ops $(OPS) --level $(LEVEL) --choices-count $(CHOICES) --duration $(MATH_DUR) --visual-aid $(VISUAL) --lang $(L) \
		$(if $(filter 1 true,$(READ_OPT)),--read-options,) \
		$(if $(MIN_VAL),--min-val $(MIN_VAL),) \
		$(if $(MAX_VAL),--max-val $(MAX_VAL),) \
		$(if $(VOICE),--voice "$(VOICE)",) \
		$(if $(SEED),--seed "$(SEED)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

math-short-v:
	@$(MAKE) math-short ASPECT=9:16

math-short-h:
	@$(MAKE) math-short ASPECT=16:9

math-long:
	node projects/math-quiz/scripts/render.mjs --mode long --aspect $(if $(filter command line,$(origin ASPECT)),$(ASPECT),16:9) --ops $(OPS) --level $(LEVEL) --choices-count $(CHOICES) --min-duration $(MIN_DUR) --visual-aid $(VISUAL) --lang $(L) \
		$(if $(filter 1 true,$(READ_OPT)),--read-options,) \
		$(if $(COUNT),--count $(COUNT),) \
		$(if $(MIN_VAL),--min-val $(MIN_VAL),) \
		$(if $(MAX_VAL),--max-val $(MAX_VAL),) \
		$(if $(VOICE),--voice "$(VOICE)",) \
		$(if $(SEED),--seed "$(SEED)",) \
		$(if $(OUT_NAME),--out-name "$(OUT_NAME)",)

math-long-v:
	@$(MAKE) math-long ASPECT=9:16

math-long-h:
	@$(MAKE) math-long ASPECT=16:9

# --- 9. Spot the Difference (2.5D Layered Shorts) ---
SPOT_DUR ?= 15
spot-next:
	node projects/spot-difference/scripts/render.mjs --queue --lang $(L) --duration $(SPOT_DUR)

spot-next-en:
	@$(MAKE) spot-next L=en

# --- 9b. Spot the Difference from user folder (`spot differense image/`) ---
spot-img:
	node projects/spot-difference/scripts/render.mjs --packs --lang $(L) --duration 15

spot-img-en:
	@$(MAKE) spot-img L=en

spot-img-all:
	@$(MAKE) spot-img L=all

# --- 10. Telegram Local Auto-Post Bot ---
bot-check:
	node bot/cli.mjs check

bot-preview:
	node bot/cli.mjs preview --video "$(VIDEO)" $(if $(PROJECT),--project "$(PROJECT)",) $(if $(filter command line,$(origin L)),--lang "$(L)",)

bot-send:
	node bot/cli.mjs send --video "$(VIDEO)" $(if $(PROJECT),--project "$(PROJECT)",) $(if $(filter command line,$(origin L)),--lang "$(L)",) $(if $(filter 1 true,$(FORCE)),--force,)

bot-status:
	node bot/cli.mjs status

bot-retry:
	node bot/cli.mjs retry
