// Shapes shared by the React client and the Express server.

export type Kind = "lent" | "borrowed" | "received" | "paid";

/** One saved ledger row. */
export interface Entry {
  id: string;
  person: string;
  amount: number; // in the ledger's currency, rounded to its smallest unit (whole rupees, cents, …)
  currency?: string; // ISO code it was recorded in; missing on entries saved before currencies existed (rupees)
  kind: Kind;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
  updatedAt?: string;
}

/** Someone from the user's Google contacts: name and phone numbers only (no emails, addresses, etc.). */
export interface Contact {
  name: string; // display name, e.g. "Usama Khan"
  aliases?: string[]; // first name and nicknames, e.g. ["Usama", "Sami"]
  phones?: string[]; // international digits for WhatsApp links, mobile first, e.g. ["923001234567"]
}

/** What the client sends to create or edit an entry. */
export type EntryInput = Pick<Entry, "person" | "amount" | "kind" | "note" | "date">;

/** An entry being reviewed before saving (fields may still be missing). */
export interface Draft {
  kind: Kind | null;
  person: string;
  amount: number | string | null;
  date: string;
  note: string;
  raw?: string;
  hint?: string;
  fixPair?: WordPair | null;
  issues?: string[];
}

/** One word-list rule: when the mic hears `heard`, read it as `meant`. */
export interface WordPair {
  heard: string;
  meant: string;
}

export interface Provider {
  key: string;
  name: string;
}

/** One data row of a Google Sheet being imported (`line` is the row number shown in Sheets). */
export interface ImportRow {
  line: number;
  entry?: EntryInput;
  error?: string;
  duplicate?: boolean; // already in the ledger
}

export interface ImportPreview {
  title: string; // spreadsheet name
  sheetName: string; // the tab that was read (always the first one)
  rows: ImportRow[];
}
