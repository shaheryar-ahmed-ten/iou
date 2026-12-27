// One person's account: what they owe you, what you owe them, the overall balance, and every entry
// with a running balance. Opened by choosing someone in the People list.
import type { Contact, Entry } from "../../../shared/types";
import type { Statement } from "../../../shared/ledger";
import { fmt, fmtNumber, settled } from "../api";
import { WaIcon } from "./Brand";
import { entryMessage, statementMessage, waLink } from "../whatsapp";

interface Props {
  name: string;
  stmt: Statement<Entry>;
  contact: Contact | null; // the Google contact this person is, if any
  alsoAs: { name: string; count: number }[]; // other ledger names that look like the same contact
  busy: boolean;
  armed: string | null; // entry waiting for a second "Delete" tap
  onMerge: (from: string) => void;
  onSettle: () => void;
  onEdit: (e: Entry) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return y !== new Date().getFullYear() ? `${s} ${y}` : s;
};
const first = (n: string) => n.trim().split(/\s+/)[0];
const tone = (n: number) => (settled(n) ? "even" : n > 0 ? "get" : "pay");

/** "You lent", "Usama paid you back"…: the entry from the user's side. */
function what(e: Entry, who: string) {
  if (e.kind === "lent") return "You lent";
  if (e.kind === "borrowed") return "You borrowed";
  if (e.kind === "received") return `${who} paid you back`;
  return `You paid ${who} back`;
}

export default function PersonLedger({ name, stmt, contact, alsoAs, busy, armed, onMerge, onSettle, onEdit, onRemove, onClose }: Props) {
  const who = first(name);
  const phone = contact?.phones?.[0];
  const t = tone(stmt.net);
  const rows = stmt.rows.slice().reverse(); // newest first; each row shows the balance after it

  return (
    <section className="card person-ledger" aria-labelledby="pl-h">
      <button type="button" className="back-link" onClick={onClose}>← All people</button>
      <div className="pl-head">
        <div className="pl-title">
          <span className={`avatar ${t}`} aria-hidden="true">{name.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()}</span>
          <div>
            <h2 id="pl-h">Your ledger with {name}</h2>
            <small className="hint">
              {contact ? (phone ? "Google contact · on WhatsApp" : "Google contact · no phone number") : "Not in your Google contacts"} · {stmt.rows.length} {stmt.rows.length === 1 ? "entry" : "entries"}
            </small>
          </div>
        </div>
        <div className="pl-actions">
          {phone && (
            <a className="btn wa" href={waLink(phone, statementMessage(name, stmt))} target="_blank" rel="noopener noreferrer" title={`Open WhatsApp with this statement ready to send to ${name}`}>
              <WaIcon />Send statement
            </a>
          )}
        </div>
      </div>

      {alsoAs.map(a => (
        <div className="pl-merge" key={a.name}>
          <span>Also in your ledger as <b>{a.name}</b> ({a.count} {a.count === 1 ? "entry" : "entries"}). Same person?</span>
          <button type="button" className="mini" disabled={busy} onClick={() => onMerge(a.name)}>Move to {name}</button>
        </div>
      ))}

      <div className="pl-summary">
        <div className="pl-tile">
          <span className="label">{who} owes you</span>
          <span className="num get">{fmt(Math.max(0, stmt.theyOwe))}</span>
          <small>Lent {fmt(stmt.lent)} · paid back {fmt(stmt.received)}</small>
        </div>
        <div className="pl-tile">
          <span className="label">You owe {who}</span>
          <span className="num pay">{fmt(Math.max(0, stmt.youOwe))}</span>
          <small>Borrowed {fmt(stmt.borrowed)} · paid back {fmt(stmt.paid)}</small>
        </div>
        <div className={`pl-tile pl-net ${t}`}>
          <span className="label">Overall</span>
          <span className={`num ${t === "even" ? "" : t}`}>{t === "even" ? "All square" : fmt(stmt.net)}</span>
          <small>{t === "get" ? `${who} should give you this` : t === "pay" ? `You should give ${who} this` : "Nobody owes anything"}</small>
          {t !== "even" && (
            <button type="button" className="mini" disabled={busy} onClick={onSettle}>
              {t === "get" ? `${who} paid ${fmt(stmt.net)}` : `I paid ${fmt(stmt.net)}`}
            </button>
          )}
        </div>
      </div>

      <div className="pl-table-wrap">
        <table className="pl-table">
          <thead>
            <tr><th scope="col">Date</th><th scope="col">Details</th><th scope="col" className="r">You gave</th><th scope="col" className="r">You got</th><th scope="col" className="r">Balance</th><th scope="col"><span className="sr">Actions</span></th></tr>
          </thead>
          <tbody>
            {rows.map(({ entry: e, balance }) => {
              const gave = e.kind === "lent" || e.kind === "paid";
              const bt = tone(balance);
              return (
                <tr key={e.id}>
                  <td className="nowrap">{day(e.date)}</td>
                  <td>{what(e, who)}{e.note && <div className="note">{e.note}</div>}</td>
                  <td className="r num">{gave ? fmt(e.amount) : ""}</td>
                  <td className="r num">{gave ? "" : fmt(e.amount)}</td>
                  <td className={`r num ${bt}`} title={bt === "get" ? `${who} owes you` : bt === "pay" ? `You owe ${who}` : "Square"}>
                    {bt === "even" ? "0" : `${bt === "pay" ? "−" : "+"}${fmtNumber(balance)}`}
                  </td>
                  <td className="pl-row-acts">
                    {phone && <a className="btn mini wa" href={waLink(phone, entryMessage(e, stmt.net))} target="_blank" rel="noopener noreferrer" aria-label={`Send this entry to ${name} on WhatsApp`}><WaIcon /></a>}
                    <button type="button" className="mini" onClick={() => onEdit(e)}>Edit</button>
                    <button type="button" className={`mini${armed === e.id ? " arm" : ""}`} onClick={() => onRemove(e.id)}>{armed === e.id ? "Confirm" : "Delete"}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">Balance: <span className="get">+</span> means {who} owes you, <span className="pay">−</span> means you owe {who}.</p>
    </section>
  );
}
