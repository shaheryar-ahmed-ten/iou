// Routes, and the "am I logged in?" check that decides which page to show.
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, setCurrency } from "./api";
import AuthPage from "./pages/AuthPage";
import ChooseCurrencyPage from "./pages/ChooseCurrencyPage";
import HomePage from "./pages/HomePage";
import LedgerPage from "./pages/LedgerPage";
import PrivacyPage from "./pages/PrivacyPage";
import SettingsPage from "./pages/SettingsPage";

// currency: the ledger's ISO code, or null when the account still has to choose one.
type Me = { username: string; currency: string | null } | null | undefined; // undefined = still checking

const TITLES: Record<string, string> = { "/login": "Log in · IOU", "/signup": "Sign up · IOU", "/privacy": "Privacy · IOU", "/settings": "Settings · IOU" };

export default function App() {
  const [me, setMe] = useState<Me>(undefined);
  const location = useLocation();

  useEffect(() => {
    // The session cookie is httpOnly, so the page can't read it; ask the server instead.
    api<{ username: string; currency: string | null }>("/api/me", { allow401: true }).then(setMe).catch(() => setMe(null));
  }, []);

  // Every amount on screen follows the user's currency. Set before the pages below render.
  if (me) setCurrency(me.currency);
  const changeCurrency = (currency: string) => setMe(m => (m ? { ...m, currency } : m));

  useEffect(() => {
    document.title = TITLES[location.pathname] || "IOU";
  }, [location.pathname]);

  if (me === undefined && location.pathname !== "/privacy") {
    return <main className="login"><p className="sub">Loading…</p></main>;
  }

  // No currency yet (account made with Google from the login page): ask before anything else.
  if (me && !me.currency && location.pathname !== "/privacy") {
    return <ChooseCurrencyPage onChosen={changeCurrency} />;
  }

  return (
    <Routes>
      {/* Logged out: the public home page, unless a Google round trip handed back an error to show on the login page. */}
      <Route path="/" element={me ? <LedgerPage username={me.username} /> : new URLSearchParams(location.search).get("error") ? <Navigate to={`/login${location.search}`} replace /> : <HomePage />} />
      <Route path="/settings" element={me ? <SettingsPage username={me.username} currency={me.currency} onCurrency={changeCurrency} /> : <Navigate to="/login" replace />} />
      <Route path="/login" element={me ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
      <Route path="/signup" element={me ? <Navigate to="/" replace /> : <AuthPage mode="signup" />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
