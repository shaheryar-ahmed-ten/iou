// The public home page, shown at "/" to anyone who isn't logged in. It says what IOU is and how it
// uses Google data, and links to the privacy policy (Google's app verification reviews this page).
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";

export default function HomePage() {
  return (
    <main className="wrap home">
      <header className="home-top">
        <Brand />
        <nav className="home-nav" aria-label="Account">
          <Link to="/login" className="btn">Log in</Link>
          <Link to="/signup" className="btn primary-link">Sign up</Link>
        </nav>
      </header>

      <section className="home-hero">
        <h1>Keep track of who owes you, and who you owe.</h1>
        <p className="sub">
          IOU is a simple ledger for money between friends and family. Record what you lent, borrowed or paid back,
          see each person's balance at a glance, and send a friendly record on WhatsApp when it's time to settle up.
        </p>
        <div className="home-cta">
          <Link to="/signup" className="btn primary-link">Create a free account</Link>
          <Link to="/login" className="btn">Log in</Link>
        </div>
      </section>

      <section className="card home-points" aria-labelledby="what-h">
        <h2 id="what-h">What you can do</h2>
        <ul>
          <li><b>Add entries by voice or by hand:</b> say “Ali owes me 2,500 for petrol” in English or Urdu and IOU turns it into an entry for you to check.</li>
          <li><b>See every balance:</b> totals for what you'll get and what you owe, plus a statement for each person.</li>
          <li><b>Your currency:</b> pick it when you sign up; every amount is recorded in it.</li>
          <li><b>Send records on WhatsApp:</b> opens WhatsApp with the message ready. You press Send yourself.</li>
          <li><b>Import and export:</b> bring entries in from a Google Sheet you pick, or download them as a CSV.</li>
        </ul>
      </section>

      <section className="card home-points" aria-labelledby="google-h">
        <h2 id="google-h">How IOU uses your Google account</h2>
        <ul>
          <li><b>Sign in with Google:</b> your name and email are used to create your account.</li>
          <li><b>Google Contacts (optional):</b> if you allow it, IOU keeps your contacts' names and phone numbers so it can recognise the people you mention and open WhatsApp with the right person. You can untick it when you sign in, and remove the saved contacts at any time in Settings.</li>
          <li><b>Google Drive (optional):</b> only the single spreadsheet you pick, and only when you import it.</li>
        </ul>
        <p className="sub">Nothing is sold or used for ads. Read the full <Link to="/privacy">privacy policy</Link>.</p>
      </section>

      <p className="foot"><Link to="/privacy">Privacy policy</Link> · <Link to="/login">Log in</Link> · <Link to="/signup">Sign up</Link></p>
    </main>
  );
}
