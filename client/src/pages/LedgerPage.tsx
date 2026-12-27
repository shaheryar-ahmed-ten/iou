// Home: one balance card, one "add an entry" box, then People | Activity. Everything else lives in Settings.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { KINDS, balances, personKey, statement } from "../../../shared/ledger";
import { looksLikeContact } from "../../../shared/parse";
import type { Contact, Entry, EntryInput, Kind } from "../../../shared/types";
import { amountInputProps, amountLabel, api, currency, fmt, roundMoney, settled, today } from "../api";
import VoiceEntry from "../components/VoiceEntry";
import PersonPicker from "../components/PersonPicker";
import PersonLedger from "../components/PersonLedger";
import { Link, useNavigate } from "react-router-dom";
import { Brand, WaIcon } from "../components/Brand";
import { contactFor, contactNamed, entryMessage, waLink } from "../whatsapp";


const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
// Arrow out of you (you gave money) or into you (you got money).
const Arrow = ({ out }: { out: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d={out ? "M5 11 11 5m0 0H6m5 0v5" : "M11 5 5 11m0 0h5m-5 0V6"} stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const shortDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return y !== new Date().getFullYear() ? `${s} ${y}` : s;
};
// "Settled" means zero in the ledger's smallest unit (Rs 0.4 is settled, $0.40 is not).
const tone = (n: number) => (settled(n) ? "even" : n > 0 ? "get" : "pay");

function Line({ e, onPerson }: { e: Entry; onPerson: () => void }) {
  const p = <button type="button" className="link-name" onClick={onPerson} title={`Open your ledger with ${e.person}`}>{e.person}</button>;
  if (e.kind === "lent") return <>You lent {p}</>;
  if (e.kind === "borrowed") return <>You borrowed from {p}</>;
  if (e.kind === "received") return <>{p} paid you back</>;
  return <>You paid {p} back</>;
}

interface FormState { kind: Kind; person: string; amount: string; date: string; note: string }
const blankForm = (): FormState => ({ kind: "lent", person: "", amount: "", date: today(), note: "" });
type Msg = { text: string; err: boolean };
const NONE: Msg = { text: "", err: false };

export default function LedgerPage({ username }: { username: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [hasDb, setHasDb] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState<FormState>(blankForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(NONE);
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [armed, setArmed] = useState<string | null>(null);
  const [legacy, setLegacy] = useState<{ count: number } | null>(null);
  const [legacyPass, setLegacyPass] = useState("");
  const [legacyMsg, setLegacyMsg] = useState<Msg>(NONE);
  const [contacts, setContacts] = useState<Contact[]>([]); // the user's Google contacts (names + phones)
  const [tab, setTab] = useState<"people" | "activity">("people");
  const [pq, setPq] = useState(""); // filter for the people list beside a person's ledger
  const [showForm, setShowForm] = useState(false); // the manual form instead of "type or speak"
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current?.open && !menuRef.current.contains(e.target as Node)) menuRef.current.open = false; };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const personRef = useRef<HTMLInputElement>(null);
  const armTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function load() {
    try {
      const data = await api<{ entries: Entry[]; hasDatabase: boolean }>("/api/entries");
      setEntries(data.entries);
      setHasDb(data.hasDatabase);
      setLoadError("");
    } catch (e) {
      setLoadError((e as Error).message);
    }
    setLoaded(true);
  }

  useEffect(() => {
    load();
    api<{ contacts: Contact[] }>("/api/contacts").then(d => setContacts(d.contacts)).catch(() => {});
    // Messages handed back after a Google round trip. Settings-related ones belong on the Settings page.
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("import") || qs.get("contacts") || qs.get("connected")) { navigate(`/settings${window.location.search}`, { replace: true }); return; }
    if (qs.get("error")) setMsg({ text: qs.get("error") || "", err: true });
    else if (qs.get("welcome")) setMsg({ text: "Welcome! Your ledger is ready. Add your first entry below.", err: false });
    if (qs.toString()) window.history.replaceState(null, "", window.location.pathname);
    api<{ available: boolean; count: number }>("/api/import-legacy").then(d => { if (d.available) setLegacy({ count: d.count }); }).catch(() => {});
    const onFocus = () => load(); // pick up changes made on another device
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const bal = useMemo(() => balances(entries), [entries]);
  const people = useMemo(() => [...bal.values()].sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.name.localeCompare(b.name)), [bal]);
  let get = 0, pay = 0, ng = 0, np = 0;
  for (const p of people) { const t = tone(p.net); if (t === "get") { get += p.net; ng++; } else if (t === "pay") { pay -= p.net; np++; } }
  const net = get - pay;

  const focused = focus ? bal.get(focus) : undefined;
  const focusedContact = focused ? contactNamed(focused.name, contacts) : null;
  const stmt = useMemo(() => (focus ? statement(entries, focus) : null), [entries, focus]);
  // Other names in the ledger that look like this contact ("Usama" for "Usama Qavi Tech").
  const alsoAs = useMemo(() => (focusedContact ? people.filter(p => p.key !== focus && looksLikeContact(p.name, focusedContact)).map(p => ({ name: p.name, count: p.count })) : []), [people, focus, focusedContact]);

  function openPerson(name: string) {
    setFocus(personKey(name));
    setTimeout(() => document.getElementById("pl-h")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
  }

  /** Renames every entry recorded under `from` to the selected person, so their account is in one place. */
  async function mergeInto(from: string) {
    if (!focused) return;
    const ids = entries.filter(e => personKey(e.person) === personKey(from)).map(e => e.id);
    setBusy(true);
    let moved = 0;
    try {
      for (const id of ids) {
        const { entry } = await api<{ entry: Entry }>(`/api/entries/${id}`, { method: "PATCH", json: { person: focused.name } });
        setEntries(list => list.map(e => (e.id === entry.id ? entry : e)));
        moved++;
      }
      setMsg({ text: `Moved ${moved} ${moved === 1 ? "entry" : "entries"} from ${from} to ${focused.name}.`, err: false });
    } catch (e) {
      setMsg({ text: `Moved ${moved} of ${ids.length}. ${(e as Error).message}`, err: true });
    }
    setBusy(false);
  }

  const shown = useMemo(() => {
    let list = entries.slice();
    if (focus) list = list.filter(e => personKey(e.person) === focus);
    if (q) { const s = q.toLowerCase(); list = list.filter(e => e.person.toLowerCase().includes(s) || (e.note || "").toLowerCase().includes(s)); }
    return list.sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [entries, focus, q]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(f => ({ ...f, [k]: v }));

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const person = form.person.trim().replace(/\s+/g, " ");
    const amount = roundMoney(Number(form.amount));
    if (!person) return setMsg({ text: "Add the person's name.", err: true });
    if (!(amount > 0)) return setMsg({ text: "Enter an amount above zero.", err: true });
    const existing = bal.get(personKey(person));
    const body: EntryInput = { ...form, person: existing ? existing.name : person, amount };
    setBusy(true);
    try {
      if (editing) {
        const { entry } = await api<{ entry: Entry }>(`/api/entries/${editing}`, { method: "PATCH", json: body });
        setEntries(list => list.map(e => (e.id === entry.id ? entry : e)));
        setMsg({ text: "Entry updated.", err: false });
        setEditing(null);
      } else {
        const { entry } = await api<{ entry: Entry }>("/api/entries", { method: "POST", json: body });
        setEntries(list => [...list, entry]);
        setMsg({ text: `Added: ${KINDS[entry.kind].label} · ${fmt(entry.amount)} · ${entry.person}`, err: false });
      }
      setForm(f => ({ ...blankForm(), kind: f.kind, date: editing ? today() : f.date }));
      personRef.current?.focus();
    } catch (e) {
      setMsg({ text: (e as Error).message, err: true });
    }
    setBusy(false);
  }

  function startEdit(e: Entry) {
    setEditing(e.id);
    setShowForm(true);
    setForm({ kind: e.kind, person: e.person, amount: String(e.amount), date: e.date, note: e.note || "" });
    setMsg({ text: `Editing an entry for ${e.person}.`, err: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() { setEditing(null); setForm(blankForm()); setMsg(NONE); setShowForm(false); }

  async function remove(id: string) {
    if (armed !== id) {
      setArmed(id);
      clearTimeout(armTimer.current);
      armTimer.current = setTimeout(() => setArmed(null), 4000);
      return;
    }
    setArmed(null);
    const before = entries;
    setEntries(list => list.filter(e => e.id !== id));
    try { await api(`/api/entries/${id}`, { method: "DELETE" }); }
    catch (e) { setEntries(before); setMsg({ text: (e as Error).message, err: true }); }
  }

  async function settleUp() {
    if (!focused || settled(focused.net)) return;
    setBusy(true);
    try {
      const { entry } = await api<{ entry: Entry }>("/api/entries", {
        method: "POST",
        json: { person: focused.name, amount: roundMoney(Math.abs(focused.net)), kind: focused.net > 0 ? "received" : "paid", note: "Settled up in full", date: today() },
      });
      setEntries(list => [...list, entry]);
      setMsg({ text: `Settled up with ${focused.name}.`, err: false });
    } catch (e) {
      setMsg({ text: (e as Error).message, err: true });
    }
    setBusy(false);
  }

  // Saves reviewed voice drafts one by one; stops at the first failure so the rest stay on screen.
  async function saveMany(list: EntryInput[]): Promise<{ saved: number; error?: string }> {
    let saved = 0;
    for (const body of list) {
      try {
        const { entry } = await api<{ entry: Entry }>("/api/entries", { method: "POST", json: body });
        setEntries(prev => [...prev, entry]);
        saved++;
      } catch (e) {
        return { saved, error: (e as Error).message };
      }
    }
    return { saved };
  }

  async function importLegacy(e: FormEvent) {
    e.preventDefault();
    setLegacyMsg(NONE);
    try {
      const { imported } = await api<{ imported: number }>("/api/import-legacy", { method: "POST", json: { passcode: legacyPass } });
      setLegacy(null);
      setMsg({ text: `Imported ${imported} ${imported === 1 ? "entry" : "entries"} from your old ledger.`, err: false });
      load();
    } catch (err) {
      setLegacyMsg({ text: (err as Error).message, err: true });
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/login";
  }

  const entryRow = (e: Entry) => {
    const amtTone = e.kind === "lent" ? "get" : e.kind === "borrowed" ? "pay" : "even";
    const pill = e.kind === "lent" ? "lent" : e.kind === "borrowed" ? "borrowed" : "back";
    const c = contactFor(e.person, contacts);
    return (
      <li className="entry" key={e.id}>
        <span className={`kind-ic ${pill}`} aria-hidden="true"><Arrow out={e.kind === "lent" || e.kind === "paid"} /></span>
        <div className="what">
          <div><Line e={e} onPerson={() => openPerson(e.person)} /></div>
          <div className="note">{shortDate(e.date)}{e.note ? ` · ${e.note}` : ""}</div>
        </div>
        <div className="right">
          <span className={`amt num ${amtTone}`}>{fmt(e.amount)}</span>
          <span className="acts">
            {c && (
              <a className="btn mini wa" href={waLink(c.phones[0], entryMessage(e, bal.get(personKey(e.person))?.net ?? 0))} target="_blank" rel="noopener noreferrer"
                title={`Open WhatsApp with this record ready to send to ${c.name}`} aria-label={`Send to ${c.name} on WhatsApp`}><WaIcon /></a>
            )}
            <button type="button" className="mini" onClick={() => startEdit(e)}>Edit</button>
            <button type="button" className={`mini${armed === e.id ? " arm" : ""}`} onClick={() => remove(e.id)}>{armed === e.id ? "Sure?" : "Delete"}</button>
          </span>
        </div>
      </li>
    );
  };

  return (
    <main className={`wrap${focused ? " wide" : ""}`}>
      <header className="top">
        <Brand />
        <details className="menu" ref={menuRef}>
          <summary aria-label="Account menu"><span className="avatar sm" aria-hidden="true">{initials(username)}</span><span className="menu-name">{username}</span></summary>
          <div className="menu-pop" role="menu">
            <span className="menu-who">Signed in as <b>{username}</b></span>
            <Link role="menuitem" to="/settings">Settings</Link>
            {/* A plain link: the server answers with a file download. */}
            <a role="menuitem" href="/api/export">Download CSV</a>
            <button role="menuitem" type="button" onClick={logout}>Log out</button>
          </div>
        </details>
      </header>

      {!hasDb && <div className="banner">No database is connected, so entries will be lost. In Vercel, open this project → Storage → connect an Upstash Redis database, then redeploy.</div>}
      {loadError && <div className="banner">{loadError}</div>}
      {legacy && (
        <div className="import">
          <span>Your ledger from the earlier passcode version has <b>{legacy.count}</b> {legacy.count === 1 ? "entry" : "entries"}. Enter that old passcode to move {legacy.count === 1 ? "it" : "them"} into this account. This can only be done once, by one account.</span>
          <form onSubmit={importLegacy}>
            <label htmlFor="legacy-pass" className="sr">Old passcode</label>
            <input id="legacy-pass" type="password" placeholder="Old passcode" value={legacyPass} onChange={e => setLegacyPass(e.target.value)} autoComplete="off" />
            <button type="submit" className="primary" disabled={!legacyPass}>Import</button>
            <button type="button" onClick={() => setLegacy(null)}>Not now</button>
          </form>
          {legacyMsg.text && <p className="msg err">{legacyMsg.text}</p>}
        </div>
      )}

      <div className={focused ? "split" : "solo"}>
          {focused && (
            <nav className="card switcher" aria-label="Switch person">
              <h2>People</h2>
              {people.length > 8 && <input type="search" placeholder="Find a person" aria-label="Find a person" value={pq} onChange={e => setPq(e.target.value)} />}
              <ul>
                {people.filter(p => !pq.trim() || p.name.toLowerCase().includes(pq.trim().toLowerCase())).map(p => {
                  const t = tone(p.net);
                  return (
                    <li key={p.key}>
                      <button type="button" aria-current={p.key === focus ? "true" : undefined} onClick={() => setFocus(p.key)}>
                        <span className={`avatar sm ${t}`} aria-hidden="true">{initials(p.name)}</span>
                        <span className="sw-name" title={p.name}>{p.name}</span>
                        <span className={`num ${t}`}>{t === "even" ? "—" : fmt(Math.abs(p.net))}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        <div className="split-main">
          {!focused && (
            <section className="card balance" aria-label="Your balance">
              <div><span className="label">You'll get</span><span className="num get">{fmt(get)}</span><small>{ng ? `from ${ng} ${ng === 1 ? "person" : "people"}` : "nobody owes you"}</small></div>
              <div><span className="label">You owe</span><span className="num pay">{fmt(pay)}</span><small>{np ? `to ${np} ${np === 1 ? "person" : "people"}` : "you owe nobody"}</small></div>
              <div><span className="label">Overall</span><span className={`num ${tone(net) === "even" ? "" : tone(net)}`}>{tone(net) === "pay" ? "− " : ""}{fmt(net)}</span><small>{tone(net) === "get" ? "in your favour" : tone(net) === "pay" ? "you owe more" : "all square"}</small></div>
            </section>
          )}
        {showForm ? (
          <section className="card add" aria-labelledby="add-h">
            <div className="card-head">
              <h2 id="add-h">{editing ? "Edit entry" : "Add an entry"}</h2>
              {!editing && <button type="button" className="link" onClick={() => setShowForm(false)}>Type or speak instead</button>}
            </div>
            <form className="addform" onSubmit={submit} autoComplete="off">
              <div className="kinds" role="radiogroup" aria-label="What happened">
                {(Object.keys(KINDS) as Kind[]).map(k => (
                  <label key={k}>
                    <input type="radio" name="kind" id={`k-${k}`} value={k} checked={form.kind === k} onChange={() => set("kind", k)} />
                    <span>{KINDS[k].label}</span>
                  </label>
                ))}
              </div>
              <div className="field"><label htmlFor="f-person">Person</label>
                <PersonPicker inputRef={personRef} id="f-person" placeholder="Pick a contact or type a name" required value={form.person} onChange={v => set("person", v)} people={people.map(p => p.name)} contacts={contacts} /></div>
              <div className="field"><label htmlFor="f-amount">{amountLabel()}</label>
                <input id="f-amount" {...amountInputProps()} placeholder={currency().decimals ? "12.50" : "2500"} required value={form.amount} onChange={e => set("amount", e.target.value)} /></div>
              <div className="field"><label htmlFor="f-date">Date</label>
                <input id="f-date" type="date" required value={form.date} onChange={e => set("date", e.target.value)} /></div>
              <div className="field f-note"><label htmlFor="f-note">Note <span className="opt">(optional)</span></label>
                <input id="f-note" type="text" placeholder="Dinner, petrol…" maxLength={200} value={form.note} onChange={e => set("note", e.target.value)} /></div>
              <div className="submit">
                <button className="primary" type="submit" disabled={busy}>{editing ? "Save changes" : "Add entry"}</button>
                {editing && <button type="button" onClick={cancelEdit}>Cancel</button>}
              </div>
            </form>
          </section>
        ) : (
          <VoiceEntry knownPeople={people.map(p => p.name)} contacts={contacts} onSave={saveMany}
            footer={<button type="button" className="link" onClick={() => { setShowForm(true); setMsg(NONE); }}>Fill in a form instead</button>} />
        )}
        {msg.text && <p className={`msg${msg.err ? " err" : ""}`} aria-live="polite">{msg.text}</p>}
          {focused && stmt ? (
          <PersonLedger name={focused.name} stmt={stmt} contact={focusedContact} alsoAs={alsoAs} busy={busy} armed={armed}
            onMerge={mergeInto} onSettle={settleUp} onEdit={startEdit} onRemove={remove} onClose={() => setFocus(null)} />
          ) : (
          <section className="card list">
            <div className="tabs" role="tablist" aria-label="View">
              <button type="button" role="tab" aria-selected={tab === "people"} onClick={() => setTab("people")}>People <span className="count">{people.length}</span></button>
              <button type="button" role="tab" aria-selected={tab === "activity"} onClick={() => setTab("activity")}>Activity <span className="count">{entries.length}</span></button>
            </div>
  
            {tab === "people" ? (
              <ul className="people" role="tabpanel" aria-label="People">
                {!people.length && <li className="empty">{loaded ? "No one yet. Add an entry above and the person shows up here." : "Loading…"}</li>}
                {people.map(p => {
                  const t = tone(p.net);
                  return (
                    <li key={p.key}>
                      <button type="button" onClick={() => openPerson(p.name)}>
                        <span className={`avatar ${t}`} aria-hidden="true">{initials(p.name)}</span>
                        <span className="who"><b>{p.name}</b><small>{t === "get" ? "owes you" : t === "pay" ? "you owe" : "settled"}</small></span>
                        <span className={`num ${t}`}>{t === "even" ? "—" : fmt(Math.abs(p.net))}</span>
                        <span className="chev" aria-hidden="true">›</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div role="tabpanel" aria-label="Activity">
                {entries.length > 5 && <input type="search" className="search" placeholder="Search names or notes" aria-label="Search entries" value={q} onChange={e => setQ(e.target.value.trim())} />}
                <ul className="entries">
                  {!shown.length && <li className="empty">{!loaded ? "Loading your ledger…" : entries.length ? "No entries match." : "No entries yet."}</li>}
                  {shown.map(entryRow)}
                </ul>
              </div>
            )}
          </section>
          )}
        </div>
      </div>
    </main>
  );
}
