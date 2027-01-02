// Reads the user's Google contacts (People API, contacts.readonly) when they choose Sync in Settings.
// Keeps only names, nicknames and phone numbers: names to recognise who the user is talking about,
// phone numbers for "Send on WhatsApp" links. The access token is used once and not stored.
import type { Contact } from "../../shared/types";

const MAX_CONTACTS = 5000;

interface PeopleResponse {
  connections?: {
    names?: { displayName?: string; givenName?: string; metadata?: { primary?: boolean } }[];
    nicknames?: { value?: string }[];
    phoneNumbers?: { value?: string; canonicalForm?: string; type?: string }[];
  }[];
  nextPageToken?: string;
}

/**
 * A phone number as WhatsApp wants it: country code and number, digits only.
 * Local Pakistani numbers ("0300 1234567") get the 92 country code.
 */
export function waNumber(raw: string | undefined, canonical?: string): string | null {
  const src = canonical || raw || "";
  let d = src.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = `92${d.slice(1)}`;
  else if (/^3\d{9}$/.test(d)) d = `92${d}`; // "3001234567" without the leading 0
  return /^\d{10,15}$/.test(d) ? d : null;
}

export async function fetchContacts(accessToken: string): Promise<Contact[]> {
  const out: Contact[] = [];
  let pageToken = "";
  for (let page = 0; page < MAX_CONTACTS / 1000; page++) {
    const url = new URL("https://people.googleapis.com/v1/people/me/connections");
    url.searchParams.set("personFields", "names,nicknames,phoneNumbers");
    url.searchParams.set("pageSize", "1000");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`People API ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json()) as PeopleResponse;
    for (const p of data.connections || []) {
      const n = p.names?.find(x => x.metadata?.primary) || p.names?.[0];
      const name = (n?.displayName || "").trim().slice(0, 60);
      if (!name) continue;
      const aliases = [n?.givenName, ...(p.nicknames || []).map(x => x.value)]
        .map(a => (a || "").trim().slice(0, 40))
        .filter(a => a && a.toLowerCase() !== name.toLowerCase());
      const phones = [...(p.phoneNumbers || [])]
        .sort((a, b) => Number(b.type === "mobile") - Number(a.type === "mobile"))
        .map(x => waNumber(x.value, x.canonicalForm))
        .filter((x): x is string => Boolean(x));
      out.push({ name, ...(aliases.length ? { aliases: [...new Set(aliases)] } : {}), ...(phones.length ? { phones: [...new Set(phones)].slice(0, 3) } : {}) });
    }
    pageToken = data.nextPageToken || "";
    if (!pageToken) break;
  }
  return out.slice(0, MAX_CONTACTS);
}
