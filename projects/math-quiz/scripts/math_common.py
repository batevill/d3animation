"""Shared bilingual phrases, cache key, and aspect helpers for Math Quiz."""
import hashlib

LETTERS = ["A", "B", "C", "D"]

OP_SYMBOLS = {
    "add": "+",
    "sub": "-",
    "mul": "×",
    "div": "÷",
}

OP_NAMES = {
    "uz": {
        "add": "Qoʻshish",
        "sub": "Ayirish",
        "mul": "Koʻpaytirish",
        "div": "Boʻlish",
        "mixed": "Aralash",
        "multi": "Koʻp amalli",
    },
    "en": {
        "add": "Addition",
        "sub": "Subtraction",
        "mul": "Multiplication",
        "div": "Division",
        "mixed": "Mixed Math",
        "multi": "Multi-Step",
    },
}

OP_SPOKEN = {
    "uz": {
        "add": "qoʻshilgan",
        "sub": "ayirilgan",
        "mul": "koʻpaytirilgan",
        "div": "boʻlingan",
    },
    "en": {
        "add": "plus",
        "sub": "minus",
        "mul": "times",
        "div": "divided by",
    },
}

QUESTION_END_SPOKEN = {
    "uz": [
        "necha boʻladi?",
        "nechaga teng?",
    ],
    "en": [
        "equals what?",
        "what is the answer?",
    ],
}

REVEAL_LETTER_PHRASES = {
    "uz": {ch: f"Toʻgʻri javob, {ch}!" for ch in LETTERS},
    "en": {ch: f"Correct answer, {ch}!" for ch in LETTERS},
}

OPTION_PREFIX_SPOKEN = {
    "uz": {ch: f"{ch} varianti:" for ch in LETTERS},
    "en": {ch: f"Option {ch}:" for ch in LETTERS},
}

HOOK_PHRASES = {
    "uz": {
        "short": "Tez hisobla! Qaysi variant toʻgʻri?",
        "long": "Keling, matematika oʻynaymiz! Toʻgʻri javobni toping!",
    },
    "en": {
        "short": "Quick math! Which answer is right?",
        "long": "Let's play a math quiz! Find the correct answer!",
    },
}

ENCOURAGEMENTS = {
    "uz": ["Barakalla!", "Zoʻr!", "Ajoyib!", "Toʻgʻri!"],
    "en": ["Awesome!", "Great job!", "Correct!", "Well done!"],
}

MILESTONE_PHRASES = {
    "uz": ["Ajoyib natija! Davom etamiz!", "Juda zoʻr! Keyingi savollar!"],
    "en": ["Awesome progress! Keep going!", "You are doing great! Next round!"],
}

OUTRO_PHRASES = {
    "uz": "Barakalla! Bugungi mashqlar tugadi!",
    "en": "Great job! You solved them all!",
}


def segment_cache_key(voice_id, text, speed=0.95):
    speed_tag = int(round(speed * 100))
    return hashlib.sha1(f"{voice_id}|{speed_tag}|{text}".encode("utf-8")).hexdigest()[:16]


def resolve_aspect(aspect_arg):
    raw = str(aspect_arg or "9:16").strip().lower()
    if raw in ("16:9", "16x9", "horizontal", "h", "landscape", "wide"):
        return {"aspect": "16:9", "tag": "16x9", "width": 1920, "height": 1080}
    return {"aspect": "9:16", "tag": "9x16", "width": 1080, "height": 1920}


def collect_voicebank_texts():
    """Returns sorted unique phrase lists for UZ and EN offline voicebank."""
    uz = set(OP_SPOKEN["uz"].values())
    uz.update(QUESTION_END_SPOKEN["uz"])
    uz.update(REVEAL_LETTER_PHRASES["uz"].values())
    uz.update(OPTION_PREFIX_SPOKEN["uz"].values())
    uz.update(HOOK_PHRASES["uz"].values())
    uz.update(ENCOURAGEMENTS["uz"])
    uz.update(MILESTONE_PHRASES["uz"])
    uz.add(OUTRO_PHRASES["uz"])

    en = set(OP_SPOKEN["en"].values())
    en.update(QUESTION_END_SPOKEN["en"])
    en.update(REVEAL_LETTER_PHRASES["en"].values())
    en.update(OPTION_PREFIX_SPOKEN["en"].values())
    en.update(HOOK_PHRASES["en"].values())
    en.update(ENCOURAGEMENTS["en"])
    en.update(MILESTONE_PHRASES["en"])
    en.add(OUTRO_PHRASES["en"])

    return sorted(uz), sorted(en)
