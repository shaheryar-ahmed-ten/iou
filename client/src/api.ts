// One place for talking to the Express API.
import { amountStep, currencyLabel, currencyOf, formatMoney, formatNumber, isSettled, roundAmount, type Currency } from "../../shared/currency";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface Options extends Omit<RequestInit, "body"> {
  json?: unknown; // sent as JSON
  body?: BodyInit; // e.g. FormData for recordings
  allow401?: boolean; // don't jump to the login page on 401 (used by the "who am I" check)
}

export async function api<T = any>(path: string, opts: Options = {}): Promise<T> {
  const { json, allow401, headers, ...rest } = opts;
  const res = await fetch(path, {
    ...rest,
    credentials: "same-origin", // send the session cookie
    headers: json !== undefined ? { "Content-Type": "application/json", ...(headers || {}) } : headers,
    body: json !== undefined ? JSON.stringify(json) : opts.body,
  });
  if (res.status === 401 && !allow401) {
    window.location.assign("/login");
    throw new ApiError("Please log in again.", 401);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Something went wrong. Try again.", res.status, data.code);
  return data as T;
}

export const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

// ---- money, in the signed-in user's currency ----
// The whole ledger uses one currency, so it's kept here once App knows it (from /api/me).
let current: Currency = currencyOf();

/** Switches every amount on screen to this currency (null or unknown: rupees). */
export const setCurrency = (code?: string | null) => { current = currencyOf(code); };
export const currency = () => current;

/** "Rs 2,500", "$12.50": always the absolute value; direction is shown in words or with a sign. */
export const fmt = (n: number) => formatMoney(n, current);
/** The same without the currency sign: "2,500", "12.50". */
export const fmtNumber = (n: number) => formatNumber(n, current);
/** True when a balance rounds to zero in this currency (Rs 0.4 is settled; $0.40 is not). */
export const settled = (n: number) => isSettled(n, current);
/** Rounds to the currency's smallest unit. */
export const roundMoney = (n: number) => roundAmount(n, current);
/** Field heading: "Amount (Rs)", "Amount ($)". */
export const amountLabel = () => `Amount (${currencyLabel(current)})`;
/** Props for an amount <input>: whole numbers, or cents where the currency uses them. */
export const amountInputProps = () => ({
  type: "number" as const,
  min: amountStep(current),
  step: amountStep(current),
  inputMode: current.decimals ? ("decimal" as const) : ("numeric" as const),
});
