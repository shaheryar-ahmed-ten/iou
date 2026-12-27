# IOU architecture

How the app is put together: what runs where, which AI models it uses, where data lives, and what Docker is for.

## The big picture

```
 Browser (React app)                   Server (Express API)                 Outside services
 ─────────────────────                 ─────────────────────                ────────────────
 Home, Settings, Login     ──/api──▶   routes: auth, entries, voice,  ──▶  Groq: Whisper (speech → text)
 Voice panel: records mic              contacts, oauth, google              Groq: gpt-oss-120b (text → entries)
 WhatsApp links (wa.me)                                               ──▶  Google: sign-in, People API
                                       lib/store.ts ──────────────────▶          (contacts), Drive/Sheets
                                                                      ──▶  Redis database
                                                                             • production: Upstash (hosted)
                                                                             • local: Docker
```

| Part | What it is | Where |
|---|---|---|
| Frontend | React 19, built with Vite | `client/` |
| Backend | Express 5 API | `server/` |
| Shared code | Types, the rules-based sentence parser, balance maths | `shared/` |

**Production (Vercel):** the React app is served as static files from `dist/`. The whole Express app runs as one serverless function, `api/index.ts`, and every `/api/*` request is routed to it (see `vercel.json`).

**Local:** `npm run dev` starts Vite on port 5173 and Express on port 3001. Vite forwards `/api` requests to Express and sets `x-forwarded-host`, so Google sign-in redirects come back to the right address. `server/env.ts` loads `.env.local`.

## AI models

The app uses two models, both on Groq (`GROQ_API_KEY`).

| Job | Model | Code | When it runs |
|---|---|---|---|
| Speech → text | `whisper-large-v3-turbo` (`STT_MODEL`) | `server/lib/stt.ts` | The user taps the mic. The browser records the sentence (`client/src/recorder.ts`) and the server sends the audio to Whisper. Contact names and the user's word list go along as hints, so names are spelled right. |
| Text → entries | `openai/gpt-oss-120b` (`AI_MODEL`) | `server/lib/ai.ts` | The user presses Next. The sentence goes to the model with the user's saved contacts and the names already in their ledger. The model returns entries as JSON, and the server keeps only well-formed fields. |

### Fallbacks

- **Retired model.** If a model name returns "not found", `server/lib/models.ts` asks the provider which models exist and switches to the best available one. The code's default chat model is `llama-3.3-70b-versatile`. It isn't available on every Groq account, which is why `AI_MODEL` is set explicitly.
- **No Whisper.** The browser's built-in speech recognition takes over. It's free and needs no key, but it's less accurate.
- **No AI.** The rules parser in `shared/parse.ts` reads simple English sentences. The review screen shows "Basic understanding".
- **Other providers.** `GEMINI_API_KEY`, or `AI_BASE_URL` + `AI_API_KEY` for any OpenAI-compatible service, can replace Groq for chat. `STT_BASE_URL` + `STT_API_KEY` do the same for speech.
- **Usage limit.** Each user gets 100 AI calls per hour (`useAiBudget` in `server/lib/store.ts`), to protect the Groq quota.

### How names are matched

`matchPerson` in `shared/parse.ts` resolves a spoken name in this order:

1. Exact full name in the user's Google contacts.
2. First name or nickname of a contact. If that's ambiguous, prefer whoever is already in the ledger.
3. A close spelling match against contacts.
4. People already in the ledger.

The AI prompt follows the same priority.

## Database: Redis

All storage goes through `server/lib/store.ts`, using the `@upstash/redis` client.

| Key | Holds |
|---|---|
| `users` | One hash field per account: username, password salt and hash, session version, ledger currency |
| `u:<id>:entries` | The user's ledger entries, each with the currency it was recorded in |
| `u:<id>:contacts` | Google contact names and phone numbers, plus when they were synced |
| `u:<id>:dict` | Word list ("it hears X, I said Y") |
| `u:<id>:google-drive` | Short-lived, encrypted Google Drive access for the Sheets import (expires on its own) |
| `identities` | Which Google account (`google:<id>`) is linked to which username |

If no database is configured, or `KV_REST_API_URL` isn't a valid URL, the server keeps data in memory. The app still works, but everything is lost on restart, and the UI shows a warning banner.

### Production: Upstash

Upstash is a hosted Redis, connected through Vercel's storage integration (`KV_REST_API_URL`, `KV_REST_API_TOKEN`).

### Local: Docker

`docker-compose.yml` runs two containers, so development never touches production data:

1. **`redis`**: a real Redis 7. Its data is kept in the `redis-data` volume, so it survives restarts.
2. **`redis-http`**: SRH (serverless-redis-http) on `localhost:8079`.

Start them with `npm run db:up` and stop them with `npm run db:down`. Then set this in `.env.local`:

```
KV_REST_API_URL=http://localhost:8079
KV_REST_API_TOKEN=local-dev-token
```

### Why SRH is needed

There are two ways to talk to Redis:

| | Normal Redis | Upstash |
|---|---|---|
| How | A long-lived TCP connection on port 6379, using Redis's own protocol | Plain HTTPS requests with JSON |
| Client | `ioredis`, `node-redis` | `@upstash/redis` (this app) |

The app uses the HTTP style because production runs on serverless functions. Each request may start a fresh, short-lived function, so keeping a TCP connection open isn't practical: opening a new one on almost every request is slow and can hit the database's connection limit. HTTP requests need no open connection.

A plain Redis server doesn't understand HTTP. SRH accepts the same HTTP requests Upstash does and translates them into normal Redis commands:

```
App (@upstash/redis) ──HTTP──▶ SRH :8079 ──Redis protocol──▶ Redis :6379
```

To the app, local Docker looks exactly like Upstash, and only the URL and token differ. Without SRH, the options would be to develop against the real Upstash database, to maintain a second database client just for local use, or to lose data on every restart.

## Google integration

All Google access is set up in Google Cloud project `lena-dena-ledger`.

- **Sign-in** uses `openid-client` with PKCE and a state cookie (`server/lib/oauth.ts`, `server/routes/oauth.ts`). See `docs/oauth-google-signin.md`.
- **Contacts** come from the People API with the read-only `contacts.readonly` scope (`server/lib/contacts.ts`). Only names, nicknames and up to three phone numbers are kept. They are synced at sign-in or from Settings, and no long-term Google access is stored. Contact sync never blocks sign-in.
- **Sheets import** uses `drive.file` access, which covers only files the user picks in Google's picker. See `docs/google-sheets-import.md`.

## WhatsApp

There's no WhatsApp API. `client/src/whatsapp.ts` builds a click-to-chat link, `https://wa.me/<number>?text=<message>`, from the contact's phone number. Pakistani numbers starting with `0` become `92…`. WhatsApp opens with the message typed, and the user presses Send. Nothing is sent automatically.

## Accounts and sessions

- Passwords are stored only as salted hashes (`server/lib/auth.ts`).
- The session is a signed, httpOnly cookie (`SESSION_SECRET`). Raising a user's `sessionVersion` logs out all their sessions.
- `SIGNUP_CODE`, if set, makes sign-up require an invite code.
- Each account has one currency (`currency` on the user record), picked at sign-up. For "Continue with Google" it travels to the callback inside the signed `ledger_oauth` cookie. It's `null` for accounts made with Google from the login page: the app asks for one before the first entry, and the entries API refuses to save until then (`409`, code `no_currency`). Accounts with no `currency` field predate the feature and are treated as PKR.
- `POST /api/me/currency` sets or changes it; it refuses once the ledger has entries. The session (`currentUser`) carries the currency, so every route rounds and records amounts with it. Rules and formatting: `shared/currency.ts`.

## Environment variables

| Variable | Used for |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Database (Upstash, or SRH locally) |
| `APP_URL` | Public address, used for OAuth redirects |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in, contacts, Drive |
| `GOOGLE_API_KEY`, `GOOGLE_PROJECT_NUMBER` | Google file picker (Sheets import) |
| `GROQ_API_KEY` | Whisper and the chat model |
| `AI_MODEL`, `STT_MODEL` | Pin specific models |
| `SESSION_SECRET` | Signs session cookies |
| `SIGNUP_CODE` | Optional invite code for sign-up |
| `LEDGER_PASSCODE` | One-time import from the old passcode-based version |

See `.env.example` for the full list with comments.
