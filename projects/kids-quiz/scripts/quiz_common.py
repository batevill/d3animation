"""Shared deterministic cache key and bilingual counting phrase helpers for Kids Quiz."""
import hashlib
from generate_vois import number_to_english, number_to_uzbek


def segment_cache_key(voice_id, text, speed=0.95):
    speed_tag = int(round(speed * 100))
    return hashlib.sha1(f"{voice_id}|{speed_tag}|{text}".encode("utf-8")).hexdigest()[:16]


def uz_count_phrase(n, noun_uz):
    word = "Bitta" if n == 1 else f"{number_to_uzbek(n).capitalize()}ta"
    return f"{word} {noun_uz.lower()}!"


def en_count_phrase(n, fruit):
    noun_en = fruit["en"].lower() if n == 1 else fruit.get("pluralEn", f"{fruit['en']}s").lower()
    return f"{number_to_english(n)} {noun_en}!"
