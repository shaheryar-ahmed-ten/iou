// The user's word list (Settings): "when the mic hears X, I said Y". Used before every sentence is read.
import { useEffect, useState } from "react";
import type { WordPair } from "../../../shared/types";
import { api } from "../api";

export default function WordList() {
  const [dict, setDict] = useState<WordPair[]>([]);
  const [heard, setHeard] = useState("");
  const [meant, setMeant] = useState("");
  const [msg, setMsg] = useState({ text: "", err: false });

  useEffect(() => { api<{ pairs: WordPair[] }>("/api/dictionary").then(d => setDict(d.pairs || [])).catch(() => {}); }, []);

  async function save(pairs: WordPair[], ok: string) {
    const before = dict;
    setDict(pairs);
    try {
      const data = await api<{ pairs: WordPair[] }>("/api/dictionary", { method: "PUT", json: { pairs } });
      setDict(data.pairs);
      setMsg({ text: ok, err: false });
    } catch {
      setDict(before);
      setMsg({ text: "Couldn't update your word list. Try again.", err: true });
    }
  }

  function add() {
    const h = heard.trim(), m = meant.trim();
    if (!h || !m) return;
    save([{ heard: h, meant: m }, ...dict.filter(p => p.heard.toLowerCase() !== h.toLowerCase())], `“${h}” will be read as “${m}”.`);
    setHeard(""); setMeant("");
  }

  return (
    <div className="stack">
      <p className="hint">If the mic keeps mishearing a word, add it here. Names work too, e.g. “Bill all” → “Bilal”.</p>
      <form className="pair-form" onSubmit={e => { e.preventDefault(); add(); }}>
        <div className="field"><label htmlFor="wl-heard">It hears</label>
          <input id="wl-heard" type="text" value={heard} maxLength={40} placeholder="holds" onChange={e => setHeard(e.target.value)} /></div>
        <div className="field"><label htmlFor="wl-meant">I said</label>
          <input id="wl-meant" type="text" value={meant} maxLength={40} placeholder="owes" onChange={e => setMeant(e.target.value)} /></div>
        <button type="submit" disabled={!heard.trim() || !meant.trim()}>Add</button>
      </form>
      {dict.length > 0 && (
        <ul className="pairs">
          {dict.map(p => (
            <li key={p.heard}><span>“{p.heard}” → “{p.meant}”</span>
              <button type="button" className="mini" onClick={() => save(dict.filter(x => x.heard !== p.heard), `Removed “${p.heard}”.`)}>Remove</button></li>
          ))}
        </ul>
      )}
      {msg.text && <p className={`msg${msg.err ? " err" : ""}`} aria-live="polite">{msg.text}</p>}
    </div>
  );
}
