// A <select> of the currencies a ledger can use, plus a best guess for a new user.
import { CURRENCIES, LEGACY_CURRENCY, isCurrency } from "../../../shared/currency";

// Time zones say where someone is more reliably than browser languages (many people in Pakistan use en-US).
const BY_TIME_ZONE: Record<string, string> = {
  "Asia/Karachi": "PKR", "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Asia/Dhaka": "BDT", "Asia/Colombo": "LKR",
  "Asia/Kathmandu": "NPR", "Asia/Dubai": "AED", "Asia/Riyadh": "SAR", "Asia/Qatar": "QAR", "Asia/Kuwait": "KWD",
  "Asia/Muscat": "OMR", "Asia/Bahrain": "BHD", "Europe/London": "GBP", "Asia/Singapore": "SGD", "Asia/Kuala_Lumpur": "MYR",
  "Europe/Istanbul": "TRY", "Asia/Shanghai": "CNY", "Asia/Tokyo": "JPY",
};
const BY_REGION: Record<string, string> = {
  PK: "PKR", IN: "INR", BD: "BDT", LK: "LKR", NP: "NPR", AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", OM: "OMR", BH: "BHD",
  US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", SG: "SGD", MY: "MYR", TR: "TRY", CN: "CNY", JP: "JPY",
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", IE: "EUR", AT: "EUR", BE: "EUR", PT: "EUR", FI: "EUR", GR: "EUR",
};

/** A sensible default to pre-select; the user always confirms it. Rupees when nothing fits (the app started in Karachi). */
export function guessCurrency(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (BY_TIME_ZONE[zone]) return BY_TIME_ZONE[zone];
    if (zone.startsWith("Australia/")) return "AUD";
  } catch { /* no Intl time zone */ }
  for (const lang of navigator.languages || [navigator.language]) {
    const region = lang.split("-")[1]?.toUpperCase();
    if (region && BY_REGION[region]) return BY_REGION[region];
  }
  return LEGACY_CURRENCY;
}

export default function CurrencySelect({ id, value, onChange, disabled }: { id: string; value: string; onChange: (code: string) => void; disabled?: boolean }) {
  return (
    <select id={id} value={isCurrency(value) ? value : ""} onChange={e => onChange(e.target.value)} disabled={disabled} required>
      {!isCurrency(value) && <option value="" disabled>Choose a currency</option>}
      {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
    </select>
  );
}
