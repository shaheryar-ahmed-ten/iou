// The Person field: type any name, or pick from Google contacts and people already in the ledger.
// Opening it on a filled-in guess lists look-alikes first (e.g. every "Usama"), so a wrong guess is one tap to fix.
import { useId, useMemo, useRef, useState, type Ref } from "react";
import type { Contact } from "../../../shared/types";
import { personKey } from "../../../shared/ledger";

interface Option { name: string; contact: boolean; ledger: boolean; phone: boolean; keys: string[] }

interface Props {
  id: string;
  value: string;
  onChange: (name: string) => void;
  people: string[]; // names already in the ledger
  contacts: Contact[];
  placeholder?: string;
  invalid?: boolean;
  required?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

const MAX = 50;
const low = (s: string) => s.toLowerCase().trim();

export default function PersonPicker({ id, value, onChange, people, contacts, placeholder, invalid, required, inputRef }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false); // false right after focus: show alternatives to the current value
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  // Everyone the user might mean: contacts (with their first names and nicknames) and ledger people.
  const all = useMemo(() => {
    const map = new Map<string, Option>();
    for (const c of contacts) {
      const k = personKey(c.name);
      const prev = map.get(k);
      map.set(k, { name: c.name, contact: true, ledger: prev?.ledger || false, phone: Boolean(c.phones?.length) || Boolean(prev?.phone), keys: [low(c.name), ...(c.aliases || []).map(low)] });
    }
    for (const p of people) {
      const k = personKey(p);
      const prev = map.get(k);
      map.set(k, prev ? { ...prev, ledger: true } : { name: p, contact: false, ledger: true, phone: false, keys: [low(p)] });
    }
    return [...map.values()];
  }, [people, contacts]);

  const options = useMemo(() => {
    const q = low(value);
    if (!q) return all.slice().sort((a, b) => Number(b.ledger) - Number(a.ledger) || a.name.localeCompare(b.name)).slice(0, MAX);
    // Just opened on a guess: match on its first word, so "Usama Qavi Tech" also offers the other Usamas.
    const needle = typed ? q : q.split(/\s+/)[0];
    const rank = (o: Option) => {
      if (o.keys.some(k => k === needle)) return 0;
      if (o.keys.some(k => k.startsWith(needle) || k.split(/\s+/).some(w => w.startsWith(needle)))) return 1;
      if (o.keys.some(k => k.includes(needle))) return 2;
      return 9;
    };
    const hits = all.map(o => ({ o, r: rank(o) })).filter(x => x.r < 9)
      .sort((a, b) => a.r - b.r || Number(b.o.ledger) - Number(a.o.ledger) || a.o.name.localeCompare(b.o.name))
      .map(x => x.o);
    if (typed) return hits.slice(0, MAX);
    // Not typed yet: look-alikes first, then everyone else to browse.
    const seen = new Set(hits.map(h => h.name));
    return [...hits, ...all.filter(o => !seen.has(o.name)).sort((a, b) => a.name.localeCompare(b.name))].slice(0, MAX);
  }, [all, value, typed]);

  const exact = all.some(o => low(o.name) === low(value));
  const showNew = typed && value.trim() !== "" && !exact; // "Use “Fahad”": a person who isn't in contacts
  const rows = (showNew ? 1 : 0) + options.length;

  // Closing on blur waits a moment so a click on an option still lands.
  function choose(name: string) {
    onChange(name);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      const next = rows ? (active + (e.key === "ArrowDown" ? 1 : -1) + rows) % rows : -1;
      setActive(next);
      listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      choose(showNew && active === 0 ? value.trim() : options[active - (showNew ? 1 : 0)].name);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  const optId = (i: number) => `${listId}-o${i}`;

  return (
    <div className="picker">
      <input ref={inputRef} id={id} type="text" value={value} placeholder={placeholder} maxLength={60} required={required} autoComplete="off"
        role="combobox" aria-expanded={open && rows > 0} aria-controls={listId} aria-autocomplete="list" aria-invalid={invalid || undefined}
        aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
        onFocus={() => { setOpen(true); setTyped(false); setActive(-1); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={e => { onChange(e.target.value); setTyped(true); setOpen(true); setActive(-1); }}
        onKeyDown={onKeyDown} />
      {open && rows > 0 && (
        <ul className="picker-list" id={listId} role="listbox" ref={listRef}>
          {showNew && (
            <li id={optId(0)} role="option" aria-selected={active === 0} className={`picker-new${active === 0 ? " on" : ""}`}
              onMouseDown={e => e.preventDefault()} onClick={() => choose(value.trim())}>
              Use “{value.trim()}” <small>new person, not in your contacts</small>
            </li>
          )}
          {options.map((o, i) => {
            const n = i + (showNew ? 1 : 0);
            return (
              <li key={o.name} id={optId(n)} role="option" aria-selected={active === n} className={active === n ? "on" : ""}
                onMouseDown={e => e.preventDefault()} onClick={() => choose(o.name)}>
                <span className="picker-name">{o.name}</span>
                <span className="picker-tags">
                  {o.ledger && <small className="tag">In ledger</small>}
                  {o.contact && <small className="tag">{o.phone ? "Contact · WhatsApp" : "Contact"}</small>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
