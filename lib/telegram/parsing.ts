// Tolerant parsers so the bot doesn't bounce natural French answers.
//
// Time examples that should all parse to "23:30":
//   "23:30", "23h30", "23 h 30", "23.30", "23h 30", "23:30 ou un peu plus"
// Special words: "minuit" → 00:00, "midi" → 12:00.
//
// Number examples that should all parse to 5:
//   "5", "5.0", "5,0", "environ 5", "vers 5", "5 ou 6", "à peu près 5"
// Special words: "rien", "aucun", "aucune", "zéro", "non" → 0.

export function parseTimeLoose(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // Special words
  if (/\bminuit\b/.test(s)) return "00:00";
  if (/\bmidi\b/.test(s)) return "12:00";
  if (/\b(rien|aucun|aucune|jamais|non|zéro|zero|0+)\b/.test(s) && !/\d{1,2}\s*[h:]/.test(s)) {
    return "00:00";
  }

  // Strict canonical "HH:MM"
  let m = s.match(/^\s*(\d{1,2})\s*:\s*(\d{2})\s*$/);
  if (m) return formatHM(m[1], m[2]);

  // "23h30", "23 h 30", "23h 30"
  m = s.match(/(\d{1,2})\s*h\s*(\d{2})/);
  if (m) return formatHM(m[1], m[2]);

  // "23h" alone → 23:00
  m = s.match(/^\s*(\d{1,2})\s*h\s*$/);
  if (m) return formatHM(m[1], "00");

  // "23.30" or "23,30"
  m = s.match(/^\s*(\d{1,2})\s*[.,]\s*(\d{2})\s*$/);
  if (m) return formatHM(m[1], m[2]);

  // First "23h30" or "23:30" anywhere in the string
  m = s.match(/(\d{1,2})\s*[h:]\s*(\d{2})/);
  if (m) return formatHM(m[1], m[2]);

  // "11pm", "11am"
  m = s.match(/^\s*(\d{1,2})\s*(am|pm)\s*$/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const ampm = m[2].toLowerCase();
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    return formatHM(String(h), "00");
  }

  // Bare hour "23"
  m = s.match(/^\s*(\d{1,2})\s*$/);
  if (m) return formatHM(m[1], "00");

  return null;
}

function formatHM(h: string, m: string): string | null {
  const hh = parseInt(h, 10);
  const mm = parseInt(m, 10);
  if (isNaN(hh) || isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function parseNumberLoose(raw: string, min?: number, max?: number): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // Special words for "zero"
  if (/\b(rien|aucun|aucune|jamais|non|zéro|zero|nul|pas)\b/.test(s)) {
    return clampOrNull(0, min, max);
  }

  // Word numbers (just enough to handle "deux", "trois", etc. for log flow)
  const words: Record<string, number> = {
    un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  };
  for (const [w, v] of Object.entries(words)) {
    if (new RegExp(`\\b${w}\\b`).test(s)) return clampOrNull(v, min, max);
  }

  // First numeric token in the string (handles "5 ou 6", "environ 5", "5h" → 5)
  const m = s.match(/-?\d+(?:[.,]\d+)?/);
  if (!m) return null;
  const n = parseFloat(m[0].replace(",", "."));
  if (!Number.isFinite(n)) return null;
  return clampOrNull(Math.round(n), min, max);
}

function clampOrNull(n: number, min?: number, max?: number): number | null {
  if (min !== undefined && n < min) return null;
  if (max !== undefined && n > max) return null;
  return n;
}
