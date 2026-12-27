// "Send on WhatsApp": a click-to-chat link (wa.me) that opens WhatsApp with the contact's chat and
// the message already typed. The user presses Send in WhatsApp; nothing is sent automatically.
import type { Contact, Entry } from "../../shared/types";
import { personKey } from "../../shared/ledger";
import { fmt, settled } from "./api";

/** The contact a ledger name belongs to (exact name), with or without a phone number. */
export function contactNamed(person: string, contacts: Contact[]): Contact | null {
  const key = personKey(person);
  return contacts.find(x => personKey(x.name) === key) || null;
}

/** The contact a ledger name belongs to, if that contact has a phone number. */
export function contactFor(person: string, contacts: Contact[]): (Contact & { phones: string[] }) | null {
  const key = personKey(person);
  const c = contacts.find(x => personKey(x.name) === key && x.phones?.length);
  return c ? (c as Contact & { phones: string[] }) : null;
}

export const waLink = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** What the balance means for the other person, in the user's words. */
function balanceLine(net: number): string {
  if (!settled(net) && net > 0) return `Balance: you owe me ${fmt(net)}.`;
  if (!settled(net) && net < 0) return `Balance: I owe you ${fmt(net)}.`;
  return "We're all square now.";
}

/** One entry, written to the other person: "I lent you Rs 500 on 14 Dec 2026 (lunch)." */
export function entryMessage(e: Entry, net: number): string {
  const amt = fmt(e.amount);
  const what = e.kind === "lent" ? `I lent you ${amt}`
    : e.kind === "borrowed" ? `I borrowed ${amt} from you`
    : e.kind === "received" ? `You paid me back ${amt}`
    : `I paid you back ${amt}`;
  const note = e.note ? ` (${e.note})` : "";
  return `Hi ${firstName(e.person)}, noting this in my ledger: ${what} on ${longDate(e.date)}${note}.\n${balanceLine(net)}`;
}

/** The running balance only. */
export function balanceMessage(name: string, net: number): string {
  return `Hi ${firstName(name)}, from my ledger: ${balanceLine(net).replace(/^Balance: /, "")}`;
}

const shortDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** The whole account with one person: totals, the latest entries, and the balance. */
export function statementMessage(name: string, s: { lent: number; received: number; borrowed: number; paid: number; net: number; rows: { entry: Entry }[] }): string {
  const lines = [`Hi ${firstName(name)}, here's our account from my ledger:`];
  if (s.lent || s.received) lines.push(`• I lent you ${fmt(s.lent)}, you paid back ${fmt(s.received)}`);
  if (s.borrowed || s.paid) lines.push(`• I borrowed ${fmt(s.borrowed)}, I paid back ${fmt(s.paid)}`);
  const recent = s.rows.slice(-10);
  if (recent.length) {
    lines.push("", s.rows.length > recent.length ? `Latest ${recent.length} of ${s.rows.length} entries:` : "Entries:");
    for (const { entry: e } of recent) {
      const what = e.kind === "lent" ? "I lent you" : e.kind === "borrowed" ? "I borrowed" : e.kind === "received" ? "You paid back" : "I paid back";
      lines.push(`${shortDay(e.date)}: ${what} ${fmt(e.amount)}${e.note ? ` (${e.note})` : ""}`);
    }
  }
  lines.push("", balanceLine(s.net));
  return lines.join("\n");
}
