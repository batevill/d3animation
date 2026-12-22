import { buildUzTemplate } from "./templates/uz.mjs";
import { buildEnTemplate } from "./templates/en.mjs";

const TELEGRAM_CAPTION_LIMIT = 1024;

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function interpolateHtml(template, vars = {}) {
  return String(template || "").replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, k) =>
    escapeHtml(vars[k] ?? "")
  );
}

export function visibleLength(html) {
  return String(html || "")
    .replace(/<\/?(?:b|i|u|s|code|pre|a\b[^>]*)>/gi, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .length;
}

function truncateWords(text, maxLen) {
  const s = String(text || "").trim();
  if (s.length <= maxLen) return s;
  if (maxLen <= 1) return "…";
  const cut = s.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const safe = lastSpace > Math.floor(maxLen * 0.4) ? cut.slice(0, lastSpace) : cut;
  return `${safe.replace(/[,;:\s]+$/, "")}…`;
}

function assembleParts({ headerHtml, linesHtml, factLabelHtml, factTextRaw, ctaHtml, hashtags, footerHtml }) {
  const blocks = [headerHtml];
  if (linesHtml.length) blocks.push(linesHtml.join("\n"));
  if (factTextRaw) {
    const escapedFact = escapeHtml(factTextRaw);
    blocks.push(factLabelHtml ? `${factLabelHtml} ${escapedFact}` : escapedFact);
  }
  if (ctaHtml) blocks.push(ctaHtml);
  const bottom = [hashtags.map((h) => escapeHtml(h)).join(" "), footerHtml].filter(Boolean).join("\n");
  if (bottom) blocks.push(bottom);
  return blocks.filter(Boolean).join("\n\n");
}

export function buildCaption(job, config) {
  const lang = job.lang === "en" ? "en" : "uz";
  const handle = config.channelId?.startsWith("@")
    ? config.channelId
    : "@bilasizmi_bu_fakt";

  const tpl = lang === "en" ? buildEnTemplate(job, handle) : buildUzTemplate(job, handle);

  const headerHtml = interpolateHtml(tpl.header, tpl.headerVars);
  let linesHtml = (tpl.lines || []).map((line) => interpolateHtml(line, tpl.vars));
  const factLabelHtml = tpl.factLabel || "";
  let factTextRaw = String(tpl.factText || "").trim();
  const ctaHtml = escapeHtml(tpl.cta || "");
  let hashtags = Array.isArray(tpl.hashtags) ? [...tpl.hashtags] : [];
  const footerHtml = escapeHtml(tpl.footer || handle);

  let caption = assembleParts({
    headerHtml,
    linesHtml,
    factLabelHtml,
    factTextRaw,
    ctaHtml,
    hashtags,
    footerHtml,
  });

  if (visibleLength(caption) > TELEGRAM_CAPTION_LIMIT && factTextRaw) {
    const baseWithoutFact = assembleParts({
      headerHtml,
      linesHtml,
      factLabelHtml,
      factTextRaw: "",
      ctaHtml,
      hashtags,
      footerHtml,
    });
    const overhead = visibleLength(baseWithoutFact) + visibleLength(factLabelHtml) + 4;
    const avail = Math.max(0, TELEGRAM_CAPTION_LIMIT - overhead);
    factTextRaw = avail >= 24 ? truncateWords(factTextRaw, avail) : "";
    caption = assembleParts({
      headerHtml,
      linesHtml,
      factLabelHtml,
      factTextRaw,
      ctaHtml,
      hashtags,
      footerHtml,
    });
  }

  while (visibleLength(caption) > TELEGRAM_CAPTION_LIMIT && hashtags.length > 1) {
    hashtags.pop();
    caption = assembleParts({
      headerHtml,
      linesHtml,
      factLabelHtml,
      factTextRaw,
      ctaHtml,
      hashtags,
      footerHtml,
    });
  }

  while (visibleLength(caption) > TELEGRAM_CAPTION_LIMIT && linesHtml.length > 0) {
    linesHtml.pop();
    caption = assembleParts({
      headerHtml,
      linesHtml,
      factLabelHtml,
      factTextRaw,
      ctaHtml,
      hashtags,
      footerHtml,
    });
  }

  return caption;
}
