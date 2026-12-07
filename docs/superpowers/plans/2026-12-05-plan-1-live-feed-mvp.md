# Backrow — Plan 1: Live Feed MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A host can start a room from a browser in one tap, speak, and 500+ signed-in listeners who join by Live-now list, search, link or code see what the host says appear as live chat bubbles — including people who join late or reconnect.

**Architecture:** TypeScript monorepo. The host's browser publishes mic audio to LiveKit; a transcription worker subscribes to that track, streams it to a speech-to-text provider through an adapter, turns words into chat messages with a splitter, publishes them to Centrifugo (fan-out) and persists finals to Postgres with a Redis hot cache. A Fastify API handles auth, rooms and tokens; a Next.js PWA is both the host and listener UI.

**Tech Stack:** Node 22, TypeScript 5, pnpm workspaces, Fastify 5, Drizzle ORM + PostgreSQL 16, Redis 7 + BullMQ, Centrifugo v6, LiveKit (Cloud for dev; `livekit-server-sdk`, `@livekit/rtc-node`, `livekit-client`), Deepgram + AssemblyAI streaming APIs, Next.js 15 (App Router) PWA, `centrifuge` JS client, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-live-speech-transcription-design.md` (v3)

---

## Plan series (this is Plan 1 of 6)

The spec covers several subsystems. Each plan ships working, testable software on its own:

| Plan | Delivers | Depends on |
|---|---|---|
| **1. Live feed MVP** (this doc) | Accounts, usernames, rooms, start-like-Zoom (web), join by list/search/link/code, live chat-style feed, late-join + reconnect catch-up, STT adapter (Deepgram/AssemblyAI), accuracy bench | — |
| 2. Room interaction | Questions (username + avatar only), upvotes, AI dedupe, raised hands, host locks & room features, remove user, pause/end controls | 1 |
| 3. After the session | Recording (Egress → R2), replay synced to feed, saves, notes (local-first), DOCX/PDF/TXT export | 1 |
| 4. AI (Notetaker-style) | Live notes + summary so far, ask-AI in real time, end-of-session summary/references, AI chat over past sessions, embeddings | 1, 3 |
| 5. Native & audio | Expo speaker app (screen-off mic, Bluetooth, local backup + back-fill), opt-in live audio for listeners, push notifications, channels & follows | 1 |
| 6. Billing hooks & ops | Feature switches, usage meters, Paystack webhooks, observability dashboards, load test at 500 listeners/room | 1–5 |

Plans 2–6 are written when the previous plan lands, so they can use real interfaces.

## Repository

Build in the new private repository **`backrow`**, not in `tigo`. All paths below are relative to that repo's root.

```
apps/api/          Fastify API (auth, rooms, tokens)
apps/worker/       Transcription worker
apps/web/          Next.js PWA (host + listener)
packages/core/     Shared types, message splitter, join codes, username rules
packages/stt/      STT adapter + providers
tools/stt-bench/   Phase-0 accuracy benchmark
infra/             docker-compose, Centrifugo config
```

## Global Constraints

- TypeScript everywhere; Node 22 LTS; pnpm workspaces.
- Transcript latency target: speech → bubble on listener screen p95 < 1.5 s.
- Live message updates throttled to **at most 4 per second per room**.
- Message split: new message after a **pause ≥ 1200 ms**, or when the current message exceeds **40 words** or **3 sentences**.
- Access JWT **15 min**; refresh token **30 days**, rotated on every use.
- Centrifugo `session` namespace: history size **2000**, history TTL **2h**, recovery on; clients can never publish.
- **Only the host publishes audio** (LiveKit `canPublish` only in the host token); listener tokens are subscribe-only. Only the worker publishes to feed channels (server API key).
- Joining never requires host approval. Room visibility: `public` (listed and searchable) or `link_only` (link/QR/code only).
- Join code format `XXX-XXX` from alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0/O/1/I).
- Usernames: `^[a-z0-9_]{3,20}$`, unique, cannot look like an email or phone number. Real name, email and phone are never sent to other users. A host's display name is shown on their own room (hosts are public speakers).
- Sign-in: Google or email 6-digit code. Every user must have a username before joining a room.
- Data saver (default on mobile data): finals only, no live updates.
- Room auto-ends after **10 minutes** with no host audio track.
- Text in the UI says "room" for a live session.

## UI Direction (applies to every web task)

Owner direction: **Wispr Flow's colours and type feel**, with an **opencode-style** site and app (minimal, dense, terminal-flavoured, monospace accents, keyboard-friendly, dark mode first-class). The owner is scouting UI references; all visual values live in **one file** so they can be swapped without touching components.

- `apps/web/src/styles/tokens.css` defines CSS variables; components use only these.
- Starting palette (read from wisprflow.ai's page, 2026-12-05): ink `#1a1a1a`, cream `#ffffeb`, deep teal `#034f46`, lavender `#f0d7ff`, blue `#4d65ff`. Dark mode: background `#1a1a1a`, text `#ffffeb`, accents unchanged.
- Fonts: Wispr's font files could not be read from this environment (their CDN is blocked). Placeholders: **Inter** (UI text) and **JetBrains Mono** (timestamps, codes, metadata, opencode feel), both open licence. Replace once the owner picks; **don't ship Wispr's own font files or logo/illustrations** — use the colour feel, not their brand assets.
- Host bubbles: cream on light / ink on dark, teal speaker name, mono timestamp. Live (typing-in) bubble shows a blinking block cursor `▍`.

## Review Focus

1. **Listener offline for 30 s then back** → sees every message missed, in order, with no duplicates (Task 6, Task 10 tests).
2. **Join while a message is mid-"typing in"** → the live bubble appears once and becomes final in place, never duplicated (Task 6, Task 10).
3. **Typed join code variations** (`k7q219`, `K7Q 219`, `k7q-219 `) → all resolve to the same room (Task 2).
4. **Host's network blips for 20 s** → room stays live, worker re-attaches when the track returns; only 10 min without audio ends it (Task 8).
5. **A listener tries to publish** (to the feed channel or LiveKit audio) → rejected by the server (Task 6, Task 5).

---

### Task 1: Phase-0 STT accuracy bench

Picks the provider before anything depends on it.

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.github/workflows/ci.yml` (lint, typecheck, test)
- Create: `tools/stt-bench/src/wer.ts`, `tools/stt-bench/src/run.ts`, `tools/stt-bench/README.md`
- Test: `tools/stt-bench/test/wer.test.ts`

**Interfaces:**
- Produces: `wordErrorRate(reference: string, hypothesis: string): number` (0..1); CLI `pnpm bench --dir <audio dir> --providers deepgram,assemblyai` reading `<name>.wav` + `<name>.ref.txt` pairs and printing a table of WER, cost estimate and latency per provider.

- [ ] **Step 1: Write failing tests**
```ts
expect(wordErrorRate("the cat sat", "the cat sat")).toBe(0);
expect(wordErrorRate("the cat sat", "the bat sat")).toBeCloseTo(1/3);
expect(wordErrorRate("the cat sat", "the cat")).toBeCloseTo(1/3);
expect(wordErrorRate("The, cat. SAT!", "the cat sat")).toBe(0); // case & punctuation ignored
```
- [ ] **Step 2:** Run `pnpm -F stt-bench test` → FAIL (not defined).
- [ ] **Step 3:** Implement `wordErrorRate` (normalise: lowercase, strip punctuation, split on whitespace; Levenshtein over words). Implement `run.ts` using each provider's **pre-recorded** API with keyterms from optional `<name>.terms.txt`.
- [ ] **Step 4:** Run tests → PASS.
- [ ] **Step 5:** README: how to record 5–10 real sessions (lectures, a church service, a seminar), how to write reference transcripts, keys via `DEEPGRAM_API_KEY` / `ASSEMBLYAI_API_KEY`.
- [ ] **Step 6:** Commit `feat(bench): STT accuracy benchmark`.

Owner action after this task: record sessions, run the bench, choose the default provider (`STT_PROVIDER` env).

### Task 2: Core package — splitter, join codes, usernames

**Files:**
- Create: `packages/core/src/types.ts`, `packages/core/src/splitter.ts`, `packages/core/src/joinCode.ts`, `packages/core/src/username.ts`, `packages/core/src/index.ts`
- Test: `packages/core/test/splitter.test.ts`, `packages/core/test/joinCode.test.ts`, `packages/core/test/username.test.ts`

**Interfaces:**
- Produces (`@app/core`):
  - `type Word = { text: string; startMs: number; endMs: number }`
  - `type SttResult = { words: Word[]; isFinal: boolean }` — `isFinal` means these words will not change.
  - `type FeedMessage = { msgId: string; seq: number; speakerId: string; tStartMs: number; tEndMs: number; text: string; final: boolean; rev: number }`
  - `class MessageSplitter { constructor(speakerId: string, opts?: { pauseMs?: number; maxWords?: number; maxSentences?: number; startSeq?: number }); push(r: SttResult): FeedMessage[]; flush(): FeedMessage[] }` — defaults 1200 / 40 / 3.
  - `generateJoinCode(): string`, `normalizeJoinCode(input: string): string | null`
  - `validateUsername(u: string): { ok: true } | { ok: false; reason: 'format' | 'looks_like_email' | 'looks_like_phone' | 'reserved' }`

- [ ] **Step 1: Write failing splitter tests**
```ts
// non-final words produce an update for the open message
s.push({ words:[w("Good",0,200),w("morning.",250,600)], isFinal:false })
  → [{ final:false, rev:1, text:"Good morning.", seq:1 }]
// final words then a ≥1200ms gap close the message and open seq 2
s.push({ words:[w("Good",0,200),w("morning.",250,600)], isFinal:true })
s.push({ words:[w("Today",1900,2100)], isFinal:false })
  → [{ seq:1, final:true, text:"Good morning." }, { seq:2, final:false, text:"Today" }]
// 41st final word closes the message at 40 words
// 4th sentence end closes after 3 sentences
// same msgId across all revs of one message; rev strictly increases
// flush() finalises the open message; flush() on empty returns []
```
- [ ] **Step 2: Write failing join-code and username tests**
```ts
expect(generateJoinCode()).toMatch(/^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
for (const v of ["k7q219","K7Q 219","k7q-219 ","K7Q-219"]) expect(normalizeJoinCode(v)).toBe("K7Q-219");
expect(normalizeJoinCode("K7Q-21")).toBeNull();
expect(validateUsername("quietfox")).toEqual({ ok:true });
expect(validateUsername("Quiet Fox").ok).toBe(false);
expect(validateUsername("ada_gmail_com")).toEqual({ ok:true });
expect(validateUsername("08031234567")).toEqual({ ok:false, reason:"looks_like_phone" });
expect(validateUsername("admin")).toEqual({ ok:false, reason:"reserved" });
```
(`looks_like_email` is unreachable with the format regex but kept for API inputs that pass `@`; test `validateUsername("a@b.co")` → `format`.)
- [ ] **Step 3:** Run `pnpm -F @app/core test` → FAIL.
- [ ] **Step 4:** Implement. `msgId` = `m_` + ULID. Phone rule: 10+ digits after stripping `+`/`_`. Reserved: `admin, host, support, system, moderator, me, root`.
- [ ] **Step 5:** Run tests → PASS. Commit `feat(core): splitter, join codes, username rules`.

### Task 3: Database schema and local infra

**Files:**
- Create: `infra/docker-compose.yml` (postgres:16, redis:7, centrifugo/centrifugo:v6), `infra/centrifugo.json`
- Create: `apps/api/src/db/schema.ts`, `apps/api/src/db/client.ts`, `apps/api/drizzle.config.ts`, migration via `drizzle-kit generate`
- Test: `apps/api/test/db.test.ts`

**Interfaces:**
- Produces tables (Drizzle): `users(id uuid pk, email text unique, name text, username text unique null, avatar_key text null, google_id text unique null, created_at, banned_at null)`, `refresh_tokens(id, user_id, token_hash, expires_at, replaced_by null)`, `email_codes(email, code_hash, expires_at, attempts)`, `sessions(id uuid pk, host_id, title, status enum scheduled|live|paused|ended, visibility enum public|link_only, join_code text unique, livekit_room text, started_at, ended_at, stt_provider)`, `messages(session_id, seq int, msg_id text, speaker_id, t_start_ms int, t_end_ms int, text text, recovered bool default false, pk(session_id, seq))` with GIN full-text index on `text`; GIN trigram index on `sessions.title` for search.
- Produces: `db` (Drizzle client) from `apps/api/src/db/client.ts`.
- `infra/centrifugo.json`: namespace `session` with `history_size: 2000`, `history_ttl: "2h"`, `force_recovery: true`, `allow_publish_for_client: false`; JWT HMAC secret from `CENTRIFUGO_TOKEN_SECRET`; HTTP API key from `CENTRIFUGO_API_KEY`.

- [ ] **Step 1:** Write `db.test.ts`: inserting two sessions with the same `join_code` throws unique violation; inserting messages with duplicate `(session_id, seq)` throws.
- [ ] **Step 2:** `docker compose -f infra/docker-compose.yml up -d`; run test → FAIL (no tables).
- [ ] **Step 3:** Write schema + migration; CI job starts the same compose services.
- [ ] **Step 4:** Run `pnpm -F api test db` → PASS. Commit `feat(api): schema and local infra`.

### Task 4: Auth — email code, Google, JWT, username

**Files:**
- Create: `apps/api/src/app.ts` (`buildApp(): FastifyInstance`), `apps/api/src/auth/routes.ts`, `apps/api/src/auth/tokens.ts`, `apps/api/src/auth/guard.ts`, `apps/api/src/mail.ts` (interface + console/dev implementation + Resend implementation)
- Test: `apps/api/test/auth.test.ts`

**Interfaces:**
- Produces routes:
  - `POST /auth/email/start {email}` → 204 (sends 6-digit code, 10-min expiry, max 5 attempts)
  - `POST /auth/email/verify {email, code}` → `{ accessToken, refreshToken, user: Me }`
  - `POST /auth/google {idToken}` → same shape
  - `POST /auth/refresh {refreshToken}` → new pair; old token invalid afterwards
  - `PUT /me/username {username}` → `Me` or 409 taken / 422 `{reason}`
  - `GET /me` → `Me = { id, email, name, username: string|null, avatarUrl: string|null }`
- Produces: `requireUser` Fastify preHandler setting `req.user = { id }`; `requireUsername` (403 `{error:"username_required"}` if null).

- [ ] **Step 1: Failing tests** — verify with wrong code 5× then right code → 429; right code → tokens; reusing a refresh token after refresh → 401; `PUT /me/username` with `"08031234567"` → 422 `{reason:"looks_like_phone"}`; second user taking same username → 409; `GET /me` with expired access token → 401.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement (`jose` for JWT HS256, `argon2` for code/refresh hashes, `google-auth-library` for ID tokens).
- [ ] **Step 4:** Run → PASS. Commit `feat(api): auth and usernames`.

### Task 5: Rooms API and LiveKit tokens

**Files:**
- Create: `apps/api/src/rooms/routes.ts`, `apps/api/src/rooms/service.ts`, `apps/api/src/livekit.ts`, `apps/api/src/queue.ts`
- Test: `apps/api/test/rooms.test.ts`

**Interfaces:**
- Consumes: `generateJoinCode`, `normalizeJoinCode` (Task 2); `requireUsername` (Task 4).
- Produces routes (all require username):
  - `POST /rooms {title, visibility}` → `Room = { id, title, visibility, status, joinCode, link, host: { id, name, avatarUrl } , listenerCount }`
  - `POST /rooms/:id/start` (host only) → `{ room: Room, livekit: { url, token } }`; token: identity = host user id, `canPublish: true`, `canSubscribe: false`; enqueues BullMQ job `transcribe` `{ sessionId, hostId }`; sets status `live`.
  - `POST /rooms/:id/end` (host only) → `Room`; enqueues `transcribe:stop`.
  - `GET /rooms/live?q=` → `Room[]` public + live, title/host search (trigram), max 50, ordered by listenerCount.
  - `GET /rooms/by-code/:code` → `Room` (works for `link_only`); 404 if unknown.
- Produces: `livekitListenerToken(roomName, userId)` with `canPublish: false, canPublishData: false` (used by Plan 5).

- [ ] **Step 1: Failing tests** — non-host calling start/end → 403; start returns token whose decoded grant has `canPublish:true` and identity = host; `livekitListenerToken` grant has `canPublish:false`; `link_only` live room absent from `/rooms/live` but found by `/rooms/by-code/k7q219` style input; search `"cse"` finds `"CSE 312 Lecture"`; `transcribe` job enqueued exactly once on start (start twice → 409).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): rooms and LiveKit tokens`.

### Task 6: Realtime fan-out, feed cache and join snapshot

**Files:**
- Create: `apps/api/src/realtime/centrifugo.ts`, `apps/api/src/realtime/feedStore.ts`, `apps/api/src/rooms/join.ts`
- Test: `apps/api/test/feed.test.ts` (Redis + Centrifugo from compose)

**Interfaces:**
- Produces (`feedStore.ts`, used by the worker via `@app/api/feed` export):
  - `feedChannel(sessionId: string): string` → `session:${sessionId}:feed`
  - `publishFeed(sessionId: string, msg: FeedMessage): Promise<void>` — publishes via Centrifugo HTTP API, then in one Redis `MULTI`: if `msg.final`, `RPUSH feed:{id}` and `DEL live:{id}`; else `SET live:{id}`; and `SET pos:{id}` to the `{offset, epoch}` returned by Centrifugo.
  - `getSnapshot(sessionId: string): Promise<{ messages: FeedMessage[]; live: FeedMessage | null; position: { offset: number; epoch: string } | null }>` — Redis first; if `feed:{id}` missing (expired), load finals from Postgres `messages` ordered by `seq`.
  - `persistFinal(sessionId, msg)` — insert into `messages` (idempotent on `(session_id, seq)`).
- Produces route `GET /rooms/:id/join` → `{ room: Room, snapshot, centrifugo: { url, connectionToken, subscriptionToken } }`; connection token sub = user id, 15 min; subscription token for `feedChannel(id)` only, 15 min, and `POST /rooms/:id/tokens` to renew.

- [ ] **Step 1: Failing tests**
  - publish update(rev1), update(rev2), final(rev3) → snapshot `messages` has 1 item (rev3), `live` null.
  - publish final seq1 then update seq2 → snapshot has seq1 in `messages`, seq2 in `live` (Review Focus 2).
  - client subscribes with snapshot `position` after 3 more publishes → receives exactly those 3, in order (Review Focus 1).
  - Redis flushed → snapshot rebuilt from Postgres finals.
  - 500 parallel `GET /rooms/:id/join` → Postgres query count for `messages` = 0 while Redis is warm (spy on db client).
  - a client connection attempting `publish` to the feed channel → error 103 permission denied (Review Focus 5).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): realtime fan-out and join snapshot`.

### Task 7: STT adapter and providers

**Files:**
- Create: `packages/stt/src/types.ts`, `packages/stt/src/fake.ts`, `packages/stt/src/deepgram.ts`, `packages/stt/src/assemblyai.ts`, `packages/stt/src/failover.ts`, `packages/stt/src/index.ts`
- Test: `packages/stt/test/fake.test.ts`, `packages/stt/test/failover.test.ts`, `packages/stt/test/deepgram.contract.test.ts` (skipped without `DEEPGRAM_API_KEY`)

**Interfaces:**
- Consumes: `SttResult` (Task 2).
- Produces (`@app/stt`):
```ts
interface SttStream { send(pcm16k: Int16Array): void; close(): Promise<void>;
  onResult(cb: (r: SttResult) => void): void; onError(cb: (e: Error) => void): void }
interface SttProvider { name: string; open(opts: { sampleRate: 16000; language: 'en'; keyterms: string[] }): Promise<SttStream> }
createProvider(name: 'deepgram' | 'assemblyai' | 'fake', env: NodeJS.ProcessEnv): SttProvider
class FailoverProvider implements SttProvider { constructor(primary: SttProvider, secondary: SttProvider, opts?: { maxErrors?: number /* default 3 */ }) }
class FakeProvider implements SttProvider { constructor(script: SttResult[], opts?: { intervalMs?: number }) }
```
- [ ] **Step 1: Failing tests** — FakeProvider emits scripted results in order after `send`; FailoverProvider switches to secondary after 3 primary errors and keeps emitting without the consumer re-subscribing; Deepgram contract test streams `test/fixtures/hello.wav` and gets a final result containing "hello".
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement Deepgram (Nova-3 live WebSocket, `interim_results=true`, `keyterm` params) and AssemblyAI (Universal-Streaming WebSocket); both map to `SttResult` with word timings in ms. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(stt): provider adapter with failover`.

### Task 8: Transcription worker

**Files:**
- Create: `apps/worker/src/main.ts`, `apps/worker/src/roomTranscriber.ts`, `apps/worker/src/throttle.ts`, `apps/worker/src/audioSource.ts`
- Test: `apps/worker/test/roomTranscriber.test.ts`, `apps/worker/test/throttle.test.ts`

**Interfaces:**
- Consumes: `MessageSplitter` (Task 2), `SttProvider` (Task 7), `publishFeed`, `persistFinal` (Task 6), BullMQ jobs `transcribe` / `transcribe:stop` (Task 5).
- Produces:
  - `interface AudioSource { frames(): AsyncIterable<Int16Array>; onTrackGone(cb: () => void): void; onTrackBack(cb: () => void): void; close(): Promise<void> }` with `LiveKitAudioSource(roomName, hostId)` (joins via `@livekit/rtc-node` as hidden subscriber, resamples to 16 kHz mono) and `FileAudioSource(path)` for tests.
  - `class RoomTranscriber { constructor(deps: { sessionId; hostId; source: AudioSource; stt: SttProvider; publish: typeof publishFeed; persist: typeof persistFinal; endRoom: (id: string) => Promise<void>; clock?: Clock; noAudioEndMs?: number /* 600_000 */ }); start(): Promise<void>; stop(): Promise<void> }`
  - `throttleUpdates(maxPerSec: 4)` — passes every `final`; for non-final, emits at most 4/s per room and always the latest rev.

- [ ] **Step 1: Failing tests** (fake clock, FakeProvider, FileAudioSource)
  - scripted speech → `publish` called with finals in seq order and `persist` called once per final.
  - 20 non-final results in 1 s → ≤ 4 non-final publishes; final always published.
  - track gone 20 s then back → room not ended; transcription continues with next seq (Review Focus 4).
  - track gone 600 s → `endRoom` called once; splitter flushed first.
  - `stop()` flushes open message as final.
  - worker restart mid-room: new `RoomTranscriber` with `startSeq` = last persisted seq + 1 continues numbering without gaps.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; `main.ts` consumes BullMQ jobs, one `RoomTranscriber` per session, concurrency 50 per process. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(worker): room transcriber`.

### Task 9: Web app shell, tokens, sign-in and home

**Files:**
- Create: `apps/web/` (Next.js App Router, PWA manifest + service worker caching the app shell), `apps/web/src/styles/tokens.css`, `apps/web/src/lib/api.ts`, `apps/web/src/app/login/page.tsx`, `apps/web/src/app/onboarding/username/page.tsx`, `apps/web/src/app/page.tsx` (home), `apps/web/src/app/r/[code]/page.tsx`
- Test: `apps/web/e2e/auth-home.spec.ts` (Playwright, API running with dev mailer)

**Interfaces:**
- Consumes: auth + rooms routes (Tasks 4–5).
- Produces: `api` client with automatic refresh; route `/r/[code]` → resolves via `/rooms/by-code/:code` → redirects to `/s/[id]` (through login + username onboarding if needed, then back).
- Home sections per spec §5.2: search box, **Scan QR** (camera via `BarcodeDetector`, fallback `jsqr`), **Enter code**, **Live now** (polls `/rooms/live` every 15 s), **Start a room** button.

- [ ] **Step 1: Failing e2e** — new email → code from dev mailer → username screen → `08031234567` shows "Usernames can't be phone numbers" → `quietfox` → home shows Live now; visiting `/r/k7q219` signed-out → login → lands on `/s/<id>`; typing `k7q 219` in Enter code opens the same room.
- [ ] **Step 2:** Run `pnpm -F web e2e` → FAIL. **Step 3:** Implement using UI Direction tokens. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(web): shell, sign-in, home`.

### Task 10: Listener room screen (chat-style feed)

**Files:**
- Create: `apps/web/src/app/s/[id]/page.tsx`, `apps/web/src/features/feed/useFeed.ts`, `apps/web/src/features/feed/Feed.tsx`, `apps/web/src/features/feed/Bubble.tsx`, `apps/web/src/features/feed/reduceFeed.ts`
- Test: `apps/web/src/features/feed/reduceFeed.test.ts` (Vitest), `apps/web/e2e/room.spec.ts`

**Interfaces:**
- Consumes: `GET /rooms/:id/join`, `POST /rooms/:id/tokens` (Task 6), `FeedMessage` (Task 2), `centrifuge` client.
- Produces: `reduceFeed(state: { finals: FeedMessage[]; live: FeedMessage | null }, msg: FeedMessage, opts: { dataSaver: boolean }) => state` — drops any msg with `seq` ≤ last final seq or `rev` ≤ current live rev for the same `msgId`; with `dataSaver`, ignores non-finals.
- Screen per spec §5.3: header (host photo, name, title, listener count), bubbles with host name + mono timestamp, live bubble with `▍`, auto-scroll only when at bottom, "↓ N new" pill otherwise, "Session ended" marker, data-saver toggle (default on when `navigator.connection.type === 'cellular'` or `saveData`). No text box for posting.

- [ ] **Step 1: Failing unit tests for `reduceFeed`** — duplicate final ignored; older rev ignored; final replaces live with same `msgId`; dataSaver ignores non-final.
- [ ] **Step 2: Failing e2e** (worker with FakeProvider script) — listener sees bubbles appear in order; second listener joining late sees all earlier bubbles immediately; listener goes offline (`context.setOffline(true)`) for 30 s while 5 finals publish → back online shows all 5 once, in order (Review Focus 1); joining mid-message shows a single live bubble that turns final in place (Review Focus 2).
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement. **Step 5:** Run → PASS.
- [ ] **Step 6:** Commit `feat(web): live chat-style room feed`.

### Task 11: Host start screen (browser mic, start like Zoom)

**Files:**
- Create: `apps/web/src/app/host/new/page.tsx`, `apps/web/src/app/host/[id]/page.tsx`, `apps/web/src/features/host/useBroadcast.ts`, `apps/web/src/features/host/MicMeter.tsx`
- Test: `apps/web/e2e/host.spec.ts` (Chromium with `--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=fixtures/lecture.wav`, worker on Deepgram if key present else FakeProvider)

**Interfaces:**
- Consumes: `POST /rooms`, `/rooms/:id/start`, `/rooms/:id/end` (Task 5); `livekit-client`.
- Produces: `useBroadcast(roomId) => { state: 'idle'|'connecting'|'live'|'reconnecting'|'ended'; start(): Promise<void>; end(): Promise<void>; level: number }` — publishes mic with `echoCancellation:false, noiseSuppression:true, autoGainControl:true`, Opus mono.
- Screens per spec §5.1: title (remembered in localStorage), mic picker + level meter, Public / Link only, one **Start room** button; live screen with timer, listener count, big QR (`qrcode` lib) + link + join code, "Show on projector" (full-screen QR + code), End button with confirm. Wake Lock API to keep laptop/phone screen on.

- [ ] **Step 1: Failing e2e** — host fills title, taps Start → "LIVE" within 3 s; QR decodes to `/r/<joinCode>`; a listener page opened from that link shows bubbles from the fake audio; host taps End → listener sees "Session ended"; network drop of 20 s on host (`setOffline`) → state `reconnecting` then `live`, room still live for listener.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(web): host start-like-Zoom flow`.

### Task 12: Deploy the pilot stack and smoke-test

**Files:**
- Create: `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile`, `infra/deploy/README.md`, `infra/deploy/fly.*.toml` (or platform equivalent), `tools/load/feed-load.ts`
- Test: `tools/load/feed-load.ts` run against staging

**Interfaces:**
- Consumes: everything above.
- Produces: staging + pilot environments (Europe-West region), managed Postgres and Redis, Centrifugo (2 nodes, Redis engine), LiveKit Cloud project; `feed-load.ts --room <id> --listeners 500` opens 500 Centrifugo subscribers and reports delivery latency p50/p95 and missed messages.

- [ ] **Step 1:** Deploy staging; run `feed-load.ts` with 500 listeners while the FakeProvider script plays for 10 min. Expected: p95 publish→receive < 300 ms, 0 missed, 0 duplicates.
- [ ] **Step 2:** Run the Task 11 e2e against staging. Expected: PASS.
- [ ] **Step 3:** Write `infra/deploy/README.md` (env vars, secrets, rollback). Commit `chore: pilot deployment`.

---

## Self-review notes

- Spec coverage for Plan 1: §2 goals 1–4, 6 (host-only publish), 10 (history via Postgres), 13; §5.1–5.3 layout; §7 stack; §8.1–8.5; §9 listener reconnect + data saver + worker restart; §12 caching rows for live feed, reconnect, Live-now; §14 publish rights; §15 adapter; §17 Phase 0. Everything else is assigned to Plans 2–6 in the series table.
- Decisions made here that the spec left open: Drizzle ORM, Resend for email, `jose`/`argon2`, join-code alphabet, username reserved list, worker concurrency 50, 10-min no-audio auto-end, placeholder fonts.
