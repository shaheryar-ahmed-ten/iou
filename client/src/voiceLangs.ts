// Which accent model the microphone listens with. Desi English is usually heard best by en-IN;
// some voices do better with en-US, so it's a choice. Urdu needs AI (the basic rules read English).
// Chosen on the Settings page and remembered in this browser.
export type LangKey = "en" | "us" | "ur";

export const LANGS: Record<LangKey, { code: string; stt: "en" | "ur"; label: string; browserOnly?: boolean; needsAi?: boolean }> = {
  en: { code: "en-IN", stt: "en", label: "English (Pakistan/India)" },
  us: { code: "en-US", stt: "en", label: "English (US)", browserOnly: true },
  ur: { code: "ur-PK", stt: "ur", label: "اردو Urdu", needsAi: true },
};

const KEY = "ledger-voice-lang";

export function savedLang(): LangKey {
  try { const l = localStorage.getItem(KEY); if (l && l in LANGS) return l as LangKey; } catch { /* storage blocked */ }
  return "en";
}

export function saveLang(l: LangKey) {
  try { localStorage.setItem(KEY, l); } catch { /* storage blocked */ }
}
