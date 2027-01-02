import { Link } from "react-router-dom";

export default function PrivacyPage() {
  return (
    <main className="wrap" style={{ maxWidth: 720 }}>
      <h1>Privacy policy</h1>
      <p className="sub">IOU (iou.codeforge.uk.com) is a small app for keeping track of money between friends. This page explains what it stores, what it gets from your Google account, and what you can do about it. Questions or deletion requests: <b>shaheryar.ahmed.ten@gmail.com</b>.</p>
      <section className="panel">
        <h2>What's stored</h2>
        <ul>
          <li>Your username, and a hashed password if you sign up with one.</li>
          <li>If you sign in with Google: an ID from Google that links it to your account. Your name and email from Google are only used to suggest a username and are not stored.</li>
          <li>The ledger entries and word list you create.</li>
        </ul>
        <h2>Google contacts</h2>
        <ul>
          <li>Google sign-in asks only for the identity information needed to sign in. To let IOU read your contacts, open Settings → Google contacts → Sync. You can use IOU without granting contact access.</li>
          <li>If you allow it, IOU keeps each contact's display name, given name, nicknames and phone numbers. It doesn't keep contact emails or addresses. The list is refreshed when you choose Sync in Settings. The Google access token used for this request is not stored.</li>
          <li>Names are used to recognise who you mean when you add an entry, and to suggest people as you type. Phone numbers are used only for the “Send” links, which open WhatsApp with a message for you to send yourself; IOU never sends anything on its own.</li>
          <li>When you use AI entry, Groq receives your sentence or transcript, names already in your ledger, and Google contact names that match words in the sentence. This helps it identify the person you mean. The whole contact list and phone numbers are not sent.</li>
          <li>For accurate voice recognition, the recording is sent to Groq with ledger names and saved word-list terms as recognition hints. IOU doesn't store the recording. If you use AI entry after transcription, the transcript and matching Google contact names are sent to Groq to prepare entry drafts.</li>
          <li>Google contact data is sent to Groq only to provide these user-facing entry features. It is not used to train or improve general AI models, sold, or used for advertising.</li>
          <li>You can remove the saved contacts at any time with “Remove” under Google contacts in Settings, and revoke the permission in your Google Account under Security → Your connections to third-party apps &amp; services.</li>
        </ul>
        <h2>Importing from Google Sheets</h2>
        <ul>
          <li>If you choose “Import from Google Sheets”, Google asks you to allow access to Google Drive. That permission only covers files you pick in Google's file picker: IOU can't see anything else in your Drive.</li>
          <li>IOU reads the sheet you pick and saves only the rows you choose to import, as normal ledger entries. The sheet itself isn't copied or kept.</li>
          <li>The Google access this gives lasts about an hour and is stored encrypted. No long-term access is kept, so IOU can't open your Drive when you aren't using it.</li>
          <li>You can end it at any time with “Disconnect Google Drive” in IOU’s settings, or in your Google Account under Security → Your connections to third-party apps &amp; services.</li>
        </ul>
        <h2>Who processes your data (service providers)</h2>
        <ul>
          <li><b>Vercel</b> hosts the website and the server that runs IOU. All requests pass through it.</li>
          <li><b>Upstash</b> provides the database (Redis) where your account, ledger entries, word list and saved Google contacts are stored.</li>
          <li><b>Groq</b> provides voice transcription and AI entry processing. It receives the audio or text needed for those features and the names described above. Groq says inference data is not retained by default; its reliability and abuse monitoring may retain inputs and outputs for up to 30 days unless Zero Data Retention is enabled. Groq says customer data is not used to train its models.</li>
          <li>Google contact names may be sent to Groq only when needed for AI entry. Other contact fields, including phone numbers, are not sent. Google data is never sold, given to advertisers, data brokers or information resellers, or shown to other IOU users.</li>
        </ul>
        <h2>How your data is protected</h2>
        <ul>
          <li>All traffic between your browser, IOU's server, Google, the database and Groq uses HTTPS/TLS encryption.</li>
          <li>Google Drive access tokens are stored encrypted (AES-256-GCM) and expire after about an hour. IOU never stores Google refresh tokens or keeps long-term access to your Google account.</li>
          <li>Passwords are stored only as salted hashes (scrypt). Login sessions use signed, HTTP-only, secure cookies.</li>
          <li>Every piece of data is stored under your own account ID, and the server only returns data belonging to the signed-in user.</li>
          <li>Only the app's server can access the database, using credentials that are not in the app's code. No person reads your contacts or entries unless you explicitly allow us to inspect specific information for support, or where required for security or by law.</li>
        </ul>
        <h2>How long data is kept</h2>
        <ul>
          <li><b>Saved Google contacts:</b> until you press “Remove” in Settings or delete your account. Each sync replaces the previous list, so contacts you've deleted in Google disappear from IOU at the next sync.</li>
          <li><b>Google Drive access:</b> about one hour, or until you press “Disconnect Google Drive”. Imported sheets aren't kept; only the rows you choose to import become ledger entries.</li>
          <li><b>Your name and email from Google:</b> not stored; they are only used once to suggest a username.</li>
          <li><b>Account, ledger entries and word list:</b> until you delete them or ask for your account to be deleted.</li>
          <li><b>Voice recordings:</b> not stored by IOU.</li>
        </ul>
        <h2>Google user data</h2>
        <p>IOU's use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements. Google data is used only to provide the features described on this page, is not used for advertising, is not sold, and is not used to develop, improve or train AI or machine-learning models.</p>
        <h2>Deleting your data</h2>
        <p>Email <b>shaheryar.ahmed.ten@gmail.com</b> from the email address or account you use with IOU to have your account and everything in it (entries, word list and saved Google contacts) permanently deleted. Requests are handled within 30 days, and you'll get a reply when it's done. You can remove your saved Google contacts yourself at any time in Settings, download your entries as a CSV, and revoke IOU's access in your Google Account under Security → Your connections to third-party apps &amp; services.</p>
      </section>
      <p className="sub">Last updated: 2 January 2027.</p>
      <p><Link to="/">Back to IOU</Link></p>
    </main>
  );
}
