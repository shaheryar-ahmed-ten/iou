// Everything that isn't day-to-day: accounts, Google contacts, voice language, word list, import and export.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { currencyOf } from "../../../shared/currency";
import type { Provider } from "../../../shared/types";
import { api } from "../api";
import { Brand } from "../components/Brand";
import CurrencySelect from "../components/CurrencySelect";
import SheetImport from "../components/SheetImport";
import WordList from "../components/WordList";
import { LANGS, savedLang, saveLang, type LangKey } from "../voiceLangs";

type Msg = { text: string; err: boolean };

export default function SettingsPage({ username, currency, onCurrency }: { username: string; currency: string | null; onCurrency: (code: string) => void }) {
  const [signin, setSignin] = useState<{ providers: Provider[]; connected?: string[]; hasPassword?: boolean } | null>(null);
  const [entryCount, setEntryCount] = useState<number | null>(null); // the currency is locked once there are entries
  const [pick, setPick] = useState(currency || "");
  const [count, setCount] = useState(0);
  const [synced, setSynced] = useState<string | null>(null);
  const [lang, setLang] = useState<LangKey>(savedLang);
  const [msg, setMsg] = useState<Msg | null>(null);
  // Back from allowing Google Drive access: open the sheet picker straight away (read before the URL is tidied).
  const [importOnLoad] = useState(() => new URLSearchParams(window.location.search).get("import") === "sheets");

  useEffect(() => {
    api("/api/oauth/status").then(setSignin).catch(() => {});
    api<{ entries: unknown[] }>("/api/entries").then(d => setEntryCount(d.entries.length)).catch(() => {});
    api<{ contacts: unknown[]; syncedAt: string | null }>("/api/contacts").then(d => { setCount(d.contacts.length); setSynced(d.syncedAt); }).catch(() => {});
    // Messages handed back after a Google round trip.
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("error")) setMsg({ text: qs.get("error") || "", err: true });
    else if (qs.get("connected")) setMsg({ text: "Google is connected. You can use it to log in.", err: false });
    else if (qs.get("contacts")) setMsg({ text: `Synced ${qs.get("contacts")} Google contacts.`, err: false });
    if (qs.toString()) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function removeContacts() {
    try { await api("/api/contacts", { method: "DELETE" }); setCount(0); setSynced(null); setMsg({ text: "Removed your Google contacts from IOU.", err: false }); }
    catch (e) { setMsg({ text: (e as Error).message, err: true }); }
  }

  async function saveCurrency() {
    try {
      const res = await api<{ currency: string }>("/api/me/currency", { method: "POST", json: { currency: pick } });
      onCurrency(res.currency);
      setMsg({ text: `Your ledger now uses ${currencyOf(res.currency).name} (${res.currency}).`, err: false });
    } catch (e) {
      setMsg({ text: (e as Error).message, err: true });
    }
  }

  const hasGoogle = !!signin?.providers.some(p => p.key === "google");
  const cur = currencyOf(currency);
  const currencyLocked = (entryCount ?? 0) > 0;

  return (
    <main className="wrap">
      <header className="top">
        <Link to="/" className="brand-link" aria-label="Back to your ledger"><Brand /></Link>
        <Link to="/" className="btn">← Back to ledger</Link>
      </header>

      <h1 className="page-h">Settings</h1>
      {msg && <p className={`msg banner-msg${msg.err ? " err" : ""}`} role="status">{msg.text}</p>}

      <section className="card set">
        <h2>Account</h2>
        <ul className="rows">
          <li><span>Username<small>{signin?.hasPassword ? "You can log in with your username and password." : "Used to identify you in IOU."}</small></span><b>{username}</b></li>
          <li>
            <span><label htmlFor="currency">Currency</label>
              <small>{currencyLocked
                ? "Locked: your ledger has entries in this currency, so amounts in two currencies are never mixed."
                : "Every amount is recorded in this currency. You can change it until you add your first entry."}</small>
            </span>
            {currencyLocked || entryCount === null
              ? <b>{cur.name} ({cur.code})</b>
              : <span className="acts">
                  <CurrencySelect id="currency" value={pick} onChange={setPick} />
                  <button type="button" className="mini" onClick={saveCurrency} disabled={pick === currency}>Save</button>
                </span>}
          </li>
          {signin?.providers.map(p => (
            <li key={p.key}>
              <span>{p.name}<small>Log in with your {p.name} account.</small></span>
              {signin.connected?.includes(p.key) ? <span className="pill lent">Connected</span>
                : <a className="btn mini" href={`/api/oauth/${p.key}/start?mode=link`}>Connect</a>}
            </li>
          ))}
        </ul>
      </section>

      {hasGoogle && (
        <section className="card set">
          <h2>Google contacts</h2>
          <ul className="rows">
            <li>
              <span>{synced ? `${count} contacts` : "Not synced"}
                <small>{synced
                  ? `Last synced ${new Date(synced).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. Names you say are matched to these first, and you can send records on WhatsApp.`
                  : "Sync to match names to your contacts and send records on WhatsApp."}</small>
              </span>
              <span className="acts">
                <a className="btn mini" href="/api/oauth/google/start?mode=contacts">{synced ? "Sync again" : "Sync"}</a>
                {synced && <button type="button" className="mini" onClick={removeContacts}>Remove</button>}
              </span>
            </li>
          </ul>
        </section>
      )}

      <section className="card set">
        <h2>Voice</h2>
        <ul className="rows">
          <li>
            <span><label htmlFor="voice-lang">Language you speak in</label><small>Pick the accent the microphone hears best. Urdu needs AI to be on.</small></span>
            <select id="voice-lang" value={lang} onChange={e => { const l = e.target.value as LangKey; setLang(l); saveLang(l); }}>
              {(Object.keys(LANGS) as LangKey[]).map(k => <option key={k} value={k}>{LANGS[k].label}</option>)}
            </select>
          </li>
        </ul>
        <WordList />
      </section>

      <section className="card set">
        <h2>Your data</h2>
        <ul className="rows">
          <li><span>Download<small>All your entries as a CSV file you can open in Excel or Sheets.</small></span><a className="btn mini" href="/api/export">Download CSV</a></li>
        </ul>
      </section>

      <SheetImport autoStart={importOnLoad} onImported={() => setMsg({ text: "Imported. Go back to your ledger to see the entries.", err: false })} />

      <p className="foot"><Link to="/privacy">Privacy</Link></p>
    </main>
  );
}
