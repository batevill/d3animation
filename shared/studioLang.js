const STORAGE_LANG_KEY = "d3animation_studio_lang";
const STORAGE_CHOSEN_KEY = "d3animation_studio_lang_chosen";

export function normalizeLang(val) {
  return String(val || "").toLowerCase() === "en" ? "en" : "uz";
}

export function getStudioLang() {
  try {
    return normalizeLang(localStorage.getItem(STORAGE_LANG_KEY) || "uz");
  } catch {
    return "uz";
  }
}

export function hasChosenStudioLang() {
  try {
    return localStorage.getItem(STORAGE_CHOSEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function setStudioLang(lang, markChosen = true) {
  const clean = normalizeLang(lang);
  try {
    localStorage.setItem(STORAGE_LANG_KEY, clean);
    if (markChosen) {
      localStorage.setItem(STORAGE_CHOSEN_KEY, "1");
    }
  } catch {
    // ignore storage failures (private browsing, etc.)
  }
  return clean;
}

/**
 * Resolves active language: explicit `?lang=uz|en` wins (and syncs storage),
 * otherwise falls back to stored studio preference (default: `"uz"`).
 */
export function resolveStudioLang(searchParams = new URLSearchParams(window.location.search)) {
  const q = searchParams.get("lang");
  if (q === "en" || q === "uz") {
    return setStudioLang(q, true);
  }
  return getStudioLang();
}

export function withLangParam(href, lang = getStudioLang()) {
  const url = new URL(href, window.location.href);
  url.searchParams.set("lang", normalizeLang(lang));
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Injects a `<select>` language switcher right next to Categories/Back inside a player `.top-bar`
 * so the user can switch between UZ and EN at any time.
 */
export function mountPlayerLangSwitch(lang, { containerSelector = ".top-bar .bar-group" } = {}) {
  const container = document.querySelector(containerSelector);
  if (!container || container.querySelector(".player-lang-select")) return null;
  const current = normalizeLang(lang);
  const sel = document.createElement("select");
  sel.className = "btn player-lang-select";
  sel.setAttribute("aria-label", current === "en" ? "Language" : "Til");
  sel.innerHTML = [
    `<option value="uz">🇺🇿 UZ</option>`,
    `<option value="en">🇬🇧 EN</option>`,
  ].join("");
  sel.value = current;
  sel.addEventListener("change", () => {
    const nextLang = normalizeLang(sel.value);
    setStudioLang(nextLang, true);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("lang", nextLang);
    window.location.assign(nextUrl.toString());
  });
  const anchor = container.querySelector("#hub-btn, a.btn");
  if (anchor && anchor.nextSibling) {
    container.insertBefore(sel, anchor.nextSibling);
  } else {
    container.appendChild(sel);
  }
  return sel;
}
