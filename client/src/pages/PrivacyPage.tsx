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
          <li>When you sign in with Google, Google asks whether IOU may read your contacts. You can untick that box and still sign in.</li>
          <li>If you allow it, IOU keeps only each contact's name, first name, nicknames and phone numbers. It doesn't keep emails, addresses or anything else, and doesn't keep Google access afterwards: the list is refreshed the next time you sign in with Google or press “Sync again”.</li>
          <li>Names are used to recognise who you mean when you add an entry, and to suggest people as you type. Phone numbers are used only for the “Send” links, which open WhatsApp with a message for you to send yourself; IOU never sends anything on its own.</li>
          <li>When you add an entry by voice or typed sentence with AI turned on, the names of contacts that sound like a word you said (not your whole contact list) are sent with the sentence to Groq, the AI service that turns it into an entry, so it can spell the person's name correctly. Phone numbers are never sent.</li>
          <li>Your contacts are never shown to other users, sold, shared with advertisers, or used to train AI models.</li>
          <li>You can remove the saved contacts at any time with “Remove” under Google contacts in Settings, and revoke the permission in your Google Account under Security → Your connections to third-party apps &amp; services.</li>
        </ul>
        <h2>Importing from Google Sheets</h2>
        <ul>
          <li>If you choose “Import from Google Sheets”, Google asks you to allow access to Google Drive. That permission only covers files you pick in Google's file picker: IOU can't see anything else in your Drive.</li>
          <li>IOU reads the sheet you pick and saves only the rows you choose to import, as normal ledger entries. The sheet itself isn't copied or kept.</li>
          <li>The Google access this gives lasts about an hour and is stored encrypted. No long-term access is kept, so IOU can't open your Drive when you aren't using it.</li>
          <li>You can end it at any time with “Disconnect Google Drive” in IOU’s settings, or in your Google Account under Security → Your connections to third-party apps &amp; services.</li>
        </ul>
        <h2>What's sent elsewhere</h2>
        <ul>
          <li>When you use voice entry, the recording and the sentence are sent to Groq to be turned into text and entries (with matching contact names, as described above). Recordings aren't kept by this app.</li>
          <li>Nothing is sold or shared with advertisers.</li>
        </ul>
        <h2>Google user data</h2>
        <p>IOU's use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements. Google data is used only to provide the features described on this page, is not used for advertising, is not sold, and is not used to develop, improve or train AI or machine-learning models.</p>
        <h2>Deleting your data</h2>
        <p>Email <b>shaheryar.ahmed.ten@gmail.com</b> to have your account and everything in it deleted. You can remove your saved Google contacts yourself at any time in Settings, download your entries as a CSV, and revoke IOU's access in your Google Account under Security → Your connections to third-party apps &amp; services.</p>
      </section>
      <p><Link to="/">Back to IOU</Link></p>
    </main>
  );
}
