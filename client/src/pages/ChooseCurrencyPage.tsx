// Shown once to accounts that don't have a currency yet: made with "Continue with Google" from the login
// page, where there's nothing to pick it on. The ledger opens after a currency is saved.
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { Brand } from "../components/Brand";
import CurrencySelect, { guessCurrency } from "../components/CurrencySelect";

export default function ChooseCurrencyPage({ onChosen }: { onChosen: (code: string) => void }) {
  const [currency, setCurrency] = useState(guessCurrency);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api<{ currency: string }>("/api/me/currency", { method: "POST", json: { currency } });
      onChosen(res.currency);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="auth">
        <Brand />
        <form className="auth-card" onSubmit={save}>
          <div>
            <h1>Choose your currency</h1>
            <p className="sub">Every amount in your ledger is recorded in this currency. You can change it until you add your first entry.</p>
          </div>
          <div className="field">
            <label htmlFor="currency">Currency</label>
            <CurrencySelect id="currency" value={currency} onChange={setCurrency} />
          </div>
          <button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Continue to your ledger"}</button>
          {error && <p className="msg err" role="alert">{error}</p>}
        </form>
      </div>
    </main>
  );
}
