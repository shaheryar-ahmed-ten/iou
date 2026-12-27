// The currencies a ledger can be kept in. Each user picks one at sign-up; every entry is recorded in it.
// Shared by client and server so amounts are rounded and validated the same way everywhere.

export interface Currency {
  code: string; // ISO 4217, e.g. "PKR"
  name: string; // shown in the picker
  decimals: number; // 0 = whole units only (rupees, yen); 2 = cents; 3 = fils/baisa
  display: "narrowSymbol" | "symbol" | "code"; // how Intl shows it: "Rs", "CA$", "AED"
}

export const CURRENCIES: Currency[] = [
  { code: "PKR", name: "Pakistani rupee", decimals: 0, display: "narrowSymbol" },
  { code: "INR", name: "Indian rupee", decimals: 0, display: "narrowSymbol" },
  { code: "BDT", name: "Bangladeshi taka", decimals: 0, display: "narrowSymbol" },
  { code: "LKR", name: "Sri Lankan rupee", decimals: 0, display: "narrowSymbol" },
  { code: "NPR", name: "Nepalese rupee", decimals: 0, display: "narrowSymbol" },
  { code: "AED", name: "UAE dirham", decimals: 2, display: "code" },
  { code: "SAR", name: "Saudi riyal", decimals: 2, display: "code" },
  { code: "QAR", name: "Qatari riyal", decimals: 2, display: "code" },
  { code: "KWD", name: "Kuwaiti dinar", decimals: 3, display: "code" },
  { code: "OMR", name: "Omani rial", decimals: 3, display: "code" },
  { code: "BHD", name: "Bahraini dinar", decimals: 3, display: "code" },
  { code: "USD", name: "US dollar", decimals: 2, display: "narrowSymbol" },
  { code: "EUR", name: "Euro", decimals: 2, display: "narrowSymbol" },
  { code: "GBP", name: "British pound", decimals: 2, display: "narrowSymbol" },
  { code: "CAD", name: "Canadian dollar", decimals: 2, display: "symbol" },
  { code: "AUD", name: "Australian dollar", decimals: 2, display: "symbol" },
  { code: "SGD", name: "Singapore dollar", decimals: 2, display: "code" },
  { code: "MYR", name: "Malaysian ringgit", decimals: 2, display: "narrowSymbol" },
  { code: "TRY", name: "Turkish lira", decimals: 2, display: "narrowSymbol" },
  { code: "CNY", name: "Chinese yuan", decimals: 2, display: "symbol" },
  { code: "JPY", name: "Japanese yen", decimals: 0, display: "narrowSymbol" },
];

/** Accounts made before currencies existed kept their ledgers in rupees. */
export const LEGACY_CURRENCY = "PKR";

const BY_CODE = new Map(CURRENCIES.map(c => [c.code, c]));

export const isCurrency = (code: unknown): code is string => typeof code === "string" && BY_CODE.has(code);

/** The currency for a code; unknown or missing codes fall back to the legacy one (rupees). */
export const currencyOf = (code?: string | null): Currency => BY_CODE.get(code || "") || BY_CODE.get(LEGACY_CURRENCY)!;

/** Rounds to the currency's smallest unit: 12.345 USD -> 12.35, 2500.6 PKR -> 2501. */
export function roundAmount(n: number, c: Currency): number {
  const f = 10 ** c.decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

/** True when a balance is zero once rounded to the smallest unit (sums of decimals drift slightly). */
export const isSettled = (n: number, c: Currency) => Math.abs(n) < 0.5 / 10 ** c.decimals;

/** The input "step" for an amount field: "1", "0.01" or "0.001". */
export const amountStep = (c: Currency) => (c.decimals ? (1 / 10 ** c.decimals).toFixed(c.decimals) : "1");

const formatters = new Map<string, Intl.NumberFormat>();
function formatter(c: Currency, withSymbol: boolean): Intl.NumberFormat {
  const key = `${c.code}:${withSymbol}`;
  let f = formatters.get(key);
  if (!f) {
    const digits = { minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals };
    f = withSymbol
      ? new Intl.NumberFormat("en", { style: "currency", currency: c.code, currencyDisplay: c.display, ...digits })
      : new Intl.NumberFormat("en", digits);
    formatters.set(key, f);
  }
  return f;
}

/** "Rs 2,500", "$12.50", "AED 40.00". Always the absolute value: callers show direction in words or with a sign. */
export const formatMoney = (n: number, c: Currency) => formatter(c, true).format(Math.abs(roundAmount(n, c)));

/** The same number without the currency: "2,500", "12.50". */
export const formatNumber = (n: number, c: Currency) => formatter(c, false).format(Math.abs(roundAmount(n, c)));

/** Short label for field headings and CSV columns: "Rs", "$", "AED". */
export function currencyLabel(c: Currency): string {
  const part = formatter(c, true).formatToParts(0).find(p => p.type === "currency");
  return part?.value || c.code;
}
