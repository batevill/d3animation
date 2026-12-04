/**
 * Clean vector icons for the 5 progress badges + original illustrated speaker avatars.
 */

export const STEP_DEFS = [
  { key: "intersection", label: "INTERSECTION", short: "Intersection" },
  { key: "crosswalk", label: "CROSSWALK", short: "Crosswalk" },
  { key: "bridge", label: "BRIDGE", short: "Bridge" },
  { key: "railway", label: "RAILWAY", short: "Railway" },
  { key: "blind_hill", label: "BLIND CURVE", short: "Blind Curve" },
];

export function getStepIconSvg(key, color = "currentColor") {
  switch (key) {
    case "intersection":
      return `<svg viewBox="0 0 64 64" width="54" height="54" fill="${color}">
        <rect x="25" y="10" width="14" height="44" rx="4"/>
        <rect x="10" y="25" width="44" height="14" rx="4"/>
      </svg>`;
    case "crosswalk":
      return `<svg viewBox="0 0 64 64" width="54" height="54" fill="${color}">
        <rect x="12" y="16" width="6" height="32" rx="2"/>
        <rect x="23" y="16" width="6" height="32" rx="2"/>
        <rect x="34" y="16" width="6" height="32" rx="2"/>
        <rect x="45" y="16" width="6" height="32" rx="2"/>
      </svg>`;
    case "bridge":
      return `<svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round">
        <path d="M10 22 H54"/>
        <path d="M12 22 V44"/>
        <path d="M52 22 V44"/>
        <path d="M18 44 A14 14 0 0 1 46 44"/>
      </svg>`;
    case "railway":
      return `<svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round">
        <path d="M18 12 V52 M46 12 V52"/>
        <path d="M11 20 H53 M11 32 H53 M11 44 H53"/>
      </svg>`;
    case "blind_hill":
      return `<svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 32 C18 20, 46 20, 54 32 C46 44, 18 44, 10 32 Z"/>
        <circle cx="32" cy="32" r="5" fill="${color}"/>
        <path d="M14 50 L50 14"/>
      </svg>`;
    default:
      return `?`;
  }
}

export const INSTRUCTOR_AVATAR_SVG = `
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <rect width="120" height="120" fill="#dbeafe"/>
  <!-- Shoulders -->
  <path d="M18 120 C20 92, 100 92, 102 120 Z" fill="#334155"/>
  <path d="M46 94 L60 112 L74 94 Z" fill="#f8fafc"/>
  <!-- Neck & Head -->
  <rect x="50" y="76" width="20" height="22" rx="8" fill="#f3c5a2"/>
  <ellipse cx="60" cy="56" rx="26" ry="30" fill="#fbd3b6"/>
  <!-- Cap -->
  <path d="M33 44 C34 22, 86 22, 87 44 Z" fill="#1e293b"/>
  <path d="M32 42 Q60 36 92 44 L86 48 Q60 44 33 46 Z" fill="#0f172a"/>
  <!-- Eyes & Brows -->
  <path d="M43 50 Q49 46 54 50" stroke="#334155" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M66 50 Q71 46 77 50" stroke="#334155" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="49" cy="56" r="3.5" fill="#1e293b"/>
  <circle cx="71" cy="56" r="3.5" fill="#1e293b"/>
  <!-- Mustache & Smile -->
  <path d="M44 70 Q52 64 60 69 Q68 64 76 70 Q68 74 60 71 Q52 74 44 70 Z" fill="#475569"/>
  <path d="M53 76 Q60 80 67 76" stroke="#9a3412" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>`;

export const ALEX_AVATAR_SVG = `
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <rect width="120" height="120" fill="#fef3c7"/>
  <!-- Hoodie -->
  <path d="M18 120 C22 92, 98 92, 102 120 Z" fill="#ea580c"/>
  <!-- Neck & Head -->
  <rect x="50" y="76" width="20" height="22" rx="8" fill="#f3c5a2"/>
  <ellipse cx="60" cy="56" rx="25" ry="29" fill="#fde0c8"/>
  <!-- Hair -->
  <path d="M34 48 C34 22, 86 20, 86 48 C78 36, 46 36, 34 48 Z" fill="#292524"/>
  <!-- Eyes & Surprised/Curious Mouth -->
  <circle cx="49" cy="56" r="3.6" fill="#1c1917"/>
  <circle cx="71" cy="56" r="3.6" fill="#1c1917"/>
  <path d="M43 48 Q49 45 55 48" stroke="#292524" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M65 48 Q71 45 77 48" stroke="#292524" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="72" rx="6" ry="5" fill="#9a3412"/>
</svg>`;

