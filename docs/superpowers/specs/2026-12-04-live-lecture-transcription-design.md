# Live Lecture Transcription — System Design

Working name: **LectureLive** (placeholder). Status: draft for review. Date: 2026-12-04.

> This product is unrelated to the `tigo` language in this repository. The document lives here only
> until the product gets its own repository.

---

## 1. Intent — why this exists

In Nigerian universities a single lecturer often teaches 150–500 students in one hall. Even with a
speaker system, most students cannot hear clearly, cannot keep up, and cannot take good notes.

LectureLive lets a lecturer **broadcast a lecture into a room**. Students open the room on their own
phones and see the lecture as **live text** (and can optionally hear the live audio). Afterwards the
recording and transcript stay in the room. Around the transcript, students can take notes, get AI
summaries and references, chat with an AI about the lecture, and ask the lecturer questions
**anonymously**.

The key insight that makes it work economically: **the lecture is transcribed once, at the
lecturer's microphone, and the text is fanned out to everyone.** 500 listeners cost the same to
transcribe as 1, and the audio is clean because it is captured at the source, not by 500 phones at
the back of the hall.

### What success looks like
- A student in row 30 can follow every sentence in real time (text appears < 1.5 s after it is said).
- A lecturer can start a broadcast in one tap with a Bluetooth/lapel mic.
- 300–500+ concurrent listeners in one room, many rooms at once, with no degradation.
- It works on cheap Android phones on weak, expensive mobile data.
- Students come back lecture after lecture, and some pay.

## 2. Goals, non-goals, anti-goals

**Goals (v1)**
1. Rooms: create, list/discover, join (in-app list, link, or QR code), live → ended → archived.
2. Live transcript fan-out to 500+ listeners per room, with instant catch-up for late joiners.
3. Optional live audio for listeners (sub-second delay, so in-hall students with earphones don't get an echo).
4. Recording + full transcript available after the lecture.
5. Multiple speakers per room (e.g. lecturer + co-lecturer), each labelled.
6. Anonymous questions to the speaker, with upvotes; speaker sees a live question queue.
7. Personal notes linked to transcript timestamps.
8. AI: rolling live summary, end-of-lecture summary, references/further reading, chat with the lecture.
9. Mandatory accounts for everyone; paid plans per user; institution plans later.

**Non-goals (v1)**
- Video. Slides can come later (lecturer uploads a PDF; not streamed video).
- Translation into Igbo/Yoruba/Hausa (good v2 feature; design leaves room for it).
- Grading, attendance-for-credit, LMS integration (v2+).
- Two-way voice (students speaking into the broadcast).

**Anti-goals (would be failure even if it "works")**
- A lecturer needs more than ~1 minute of setup per lecture → they stop using it → no rooms exist.
- Anonymous questions that are not actually anonymous to the lecturer and classmates.
- Students burning large amounts of mobile data just to read text.
- Transcript so inaccurate on Nigerian-accented English that students stop trusting it.

## 3. Constraints

- **Network:** students mostly on mobile data (MTN, Airtel, Glo, 9mobile) of variable quality; hall Wi-Fi can't be assumed. Data costs money → text-first, audio opt-in.
- **Devices:** many low/mid-range Android phones. Must run as a web app (no install required to try) and as an installable app.
- **Lecturer device:** a phone or laptop with a Bluetooth or wired lapel mic. Phone must keep broadcasting with the screen off → needs a **native app** for the broadcaster (mobile browsers kill the mic when the screen locks or the tab is backgrounded).
- **Accent accuracy:** no public benchmark exists for Nigerian English lecture audio. Must be tested on our own recordings before choosing a provider.
- **Payments:** Nigerian cards, bank transfer, USSD → Paystack (primary) / Flutterwave (backup).
- **Team:** small team, so prefer managed services and one language (TypeScript) where possible.
- **Wispr Flow API:** availability, terms and suitability for 1–2 hour continuous audio are **unconfirmed** (see §15). Transcription must be behind a swappable adapter.

## 4. Approaches considered

The hard part is not transcription; it is **fanning out text and audio to hundreds of listeners per room**.
In all options the transcript goes through our own real-time text channel (cheap, works on weak data).
The options differ in how **live audio** reaches listeners.

| | Live audio | Delay | Cost at 300 listeners/hr | Ops work |
|---|---|---|---|---|
| **A. Hosted WebRTC (LiveKit Cloud)** | WebRTC SFU | < 1 s | ≈ $9–10 per lecture-hour (≈ $0.0005 per listener-minute + bandwidth; verify current pricing) | Lowest |
| **B. CDN streaming (LL-HLS)** | Audio chunks via CDN | 2–6 s | Cheapest | Medium |
| **C. Self-hosted LiveKit (open source)** | WebRTC SFU | < 1 s | Server cost only (a few VMs) | Highest |

**Chosen (my call, correct me):** **text-first**, with **LiveKit** for audio.
- Every room always has the live transcript (free, near-zero cost).
- Live audio is **opt-in per listener** and, in the business model, a paid or limited feature.
- Start on **LiveKit Cloud** (free tier covers the pilot), switch to **self-hosted LiveKit (C)** once usage grows — same SDKs, same app code, only the server URL changes.
- B rejected: the 2–6 s delay causes an echo for the main users, students sitting in the hall.

## 5. Architecture overview

```mermaid
flowchart LR
  subgraph Speaker["Lecturer device (native app)"]
    MIC[Bluetooth / lapel mic] --> SAPP[Broadcaster app]
    SAPP --> LOCAL[(Local backup recording)]
  end

  subgraph Edge["Edge"]
    CDN[Cloudflare CDN + WAF]
  end

  subgraph Media["Media plane"]
    LK[LiveKit SFU]
    EGR[LiveKit Egress<br/>recorder]
  end

  subgraph Core["Core services"]
    API[API service<br/>REST, auth, billing]
    ING[Transcription worker<br/>per live room]
    AIW[AI worker<br/>summaries, Q&A dedupe,<br/>embeddings]
    RT[Centrifugo<br/>real-time text fan-out]
  end

  subgraph Data["Data"]
    PG[(PostgreSQL + pgvector)]
    RD[(Redis)]
    R2[(Object storage<br/>Cloudflare R2)]
    Q[[Job queue<br/>BullMQ on Redis]]
  end

  STT[(Speech-to-text provider<br/>Deepgram / AssemblyAI / Wispr<br/>via adapter)]
  LLM[(LLM: Claude)]
  PAY[(Paystack)]

  SAPP -- WebRTC audio --> LK
  LK -- subscribed audio track --> ING
  ING -- streaming audio --> STT
  STT -- partial/final text --> ING
  ING -- publish segments --> RT
  ING -- persist finals --> PG
  ING -- hot transcript cache --> RD
  LK --> EGR --> R2
  RT -- WebSocket / SSE --> STU[Student apps<br/>300–500+ per room]
  LK -- opt-in audio --> STU
  STU -- HTTPS --> CDN --> API
  API --> PG & RD & Q
  Q --> AIW --> LLM
  AIW --> RT
  API --> PAY
```

Three planes, deliberately separated so each scales on its own:

1. **Media plane (LiveKit):** carries audio. 1 publisher per speaker; listeners subscribe only if they turn audio on.
2. **Text plane (Centrifugo):** carries transcript segments, question-queue updates, summaries, room events. Tiny messages, huge fan-out.
3. **App plane (API + Postgres):** accounts, rooms, notes, questions, billing, history, AI chat.

## 6. Technology choices

| Concern | Choice | Why |
|---|---|---|
| Student app | **Next.js PWA** (React, TypeScript) | Opens from a link/QR with no install; installable; service worker caches the app shell so it loads on bad networks. |
| Broadcaster app (+ student native app) | **React Native (Expo)** with LiveKit RN SDK | Keeps mic alive with screen off; handles Bluetooth audio routing; same TS codebase as web. |
| API | **Node.js + TypeScript (Fastify)** | One language across the stack; fast; simple. |
| Real-time text fan-out | **Centrifugo** (Go, open source) | Built for exactly this: channels, 100k+ connections per node, Redis-backed scaling, **channel history + automatic recovery on reconnect** (late joiners and dropped connections catch up without custom code), WebSocket with SSE/HTTP-streaming fallback, JWT auth. |
| Live audio + recording | **LiveKit** (Cloud → self-hosted) + **LiveKit Egress** | Sub-second WebRTC, adaptive to poor networks, Opus audio at low bitrates, server-side recording to object storage. |
| Transcription | **Adapter** over Deepgram (Nova-3) / AssemblyAI (Universal-Streaming) / Wispr (if usable) | Pick by measured accuracy on Nigerian lecture audio + price; switchable per room. |
| LLM | **Claude** (Haiku 5.5 for rolling summaries & question dedupe; Sonnet 5.5 for chat & end-of-lecture notes) | Strong summarisation; prompt caching makes "chat with the lecture" cheap. |
| Database | **PostgreSQL** (managed: Supabase/Neon/RDS) + **pgvector** + Postgres full-text search | One database for relational data, search and embeddings. |
| Cache, presence, rate limits, queue | **Redis** (+ **BullMQ** jobs) | Hot transcript cache, counters, background jobs. |
| Object storage | **Cloudflare R2** | S3-compatible, **no egress fees** → cheap replays of recordings. |
| CDN / WAF | **Cloudflare** | Caches static assets and public recordings; DDoS protection. |
| Auth | Own auth in API: **email OTP + Google sign-in**, phone OTP optional later | SMS OTP is expensive in Nigeria; email + Google covers students. JWT access + refresh tokens. |
| Payments | **Paystack** (cards, bank transfer, USSD) | Standard for Nigeria; webhooks for subscriptions. |
| Push notifications | **Firebase Cloud Messaging** | "CSE 312 is live now." |
| Hosting | Containers on a managed platform (Fly.io / AWS ECS / Render), region **Europe-West** (London/Frankfurt) initially; LiveKit Cloud picks edges automatically | ~80–120 ms from Lagos; Africa regions (af-south-1) are farther from West Africa than London. Revisit with Lagos-hosted providers later. |
| Observability | Sentry (errors), Grafana + Prometheus (metrics), structured logs | Watch transcript latency, connection counts, STT errors. |

## 7. Core flows

### 7.1 Sign-up and login (mandatory for everyone)
1. User opens app (or scans QR → lands on room link → redirected to sign-in, then back to the room).
2. Sign in with Google, or email + 6-digit OTP.
3. Profile: name, institution, department, level, role (student / lecturer). Lecturers can request verification (institution email or admin approval) to get a "verified" badge.
4. API issues JWT (15 min) + refresh token (30 days, rotated). Device stays signed in.
5. Every user gets a plan (Free by default) stored as **entitlements** (see §10).

### 7.2 Create and start a room (lecturer)
```mermaid
sequenceDiagram
  participant L as Lecturer app
  participant API
  participant LK as LiveKit
  participant ING as Transcription worker
  participant STT
  participant RT as Centrifugo
  L->>API: POST /rooms {title:"CSE 312 Lecture", visibility, course}
  API-->>L: room_id, join code, QR link
  L->>API: POST /rooms/:id/start
  API->>LK: create LiveKit room, publisher token for lecturer
  API->>ING: assign worker (job: transcribe room :id)
  API->>RT: publish room.live event; push notification to followers
  L->>LK: publish mic audio (Opus)
  ING->>LK: subscribe to lecturer audio track
  ING->>STT: open streaming session (16 kHz mono PCM)
  loop every ~100–300 ms
    STT-->>ING: partial / final text
    ING->>RT: publish segment to channel room:{id}:transcript
  end
```

- Visibility: **public** (listed under the institution/department), **unlisted** (link/QR/code only), **private** (approved list only).
- Rooms can be **scheduled** ahead of time; followers of a course get a push when it goes live.
- **Recurring rooms:** "CSE 312" is a *course*; each lecture is a *session* inside it. Students follow the course once and see every session.

### 7.3 Join and listen (student)
```mermaid
sequenceDiagram
  participant S as Student app
  participant API
  participant RD as Redis
  participant RT as Centrifugo
  participant LK as LiveKit
  S->>API: GET /sessions/:id (auth)
  API->>RD: transcript snapshot (last N segments) + room state
  API-->>S: snapshot + Centrifugo token (+ stream position)
  S->>RT: subscribe room:{id}:transcript (recover from position)
  RT-->>S: any segments missed since snapshot, then live
  opt Student turns audio on (entitlement checked)
    S->>API: POST /sessions/:id/audio-token
    API-->>S: LiveKit subscriber token
    S->>LK: subscribe audio
  end
```

A student who joins 40 minutes late sees the full transcript so far instantly: the snapshot comes from Redis (one cached read), and Centrifugo's history fills the gap between the snapshot and "now".

### 7.4 Transcript segment format
```json
{
  "seq": 1842,
  "seg_id": "s_01J...",
  "speaker": { "id": "u_123", "label": "Dr. Okafor" },
  "t_start_ms": 1834200,
  "t_end_ms": 1837900,
  "text": "so the time complexity of merge sort is n log n",
  "final": false,
  "rev": 3
}
```
- **Partials** (`final:false`) update the current line in place (same `seg_id`, higher `rev`). Throttled to at most ~4 per second per room so weak phones aren't flooded.
- **Finals** are stored permanently. Only finals go to Postgres.
- Speaker labels are free and exact: each speaker publishes their **own** audio track, and the worker runs one STT stream per track. No guessing who is speaking. (Diarization is only needed if two people share one mic — optional add-on.)
- Text volume: ~150 words/minute ≈ a few hundred bytes/second even with partials. 500 listeners ≈ < 1 MB/s per room on the server; **a student uses roughly 1–3 MB per hour in text-only mode.**

### 7.5 Ending a session
1. Lecturer taps End (or the room auto-ends after N minutes of silence/disconnection).
2. Worker flushes the last finals and closes the STT stream.
3. Egress finalises the recording → R2 (`/recordings/{session_id}.ogg` + HLS for scrubbing).
4. Lecturer's local backup recording is uploaded if the live audio had gaps (see §9).
5. Job queue: **end-of-lecture pipeline** → clean transcript (punctuation/paragraphs), AI summary, key terms, references, practice questions, embeddings for chat. Results published to the room; students get a push notification.

### 7.6 Anonymous questions
- A student submits a question → API stores it with `author_id` (needed for bans/abuse) but **never returns the author to anyone** — not to the lecturer, not to classmates. API responses for questions have no author field at all.
- Other students **upvote**; the lecturer sees a live queue sorted by votes (Centrifugo channel `room:{id}:questions`).
- AI (Haiku) **groups duplicates** ("12 students asked something similar") so the lecturer sees 5 questions, not 80.
- Lecturer marks *answered*; the transcript gets a marker at that moment so students can jump to the answer.
- Rate limits per user (e.g. 1 question / 30 s) + profanity/abuse filter + report button.
- Optional "AI first": before posting, the student can see if the lecture already answered it.

### 7.7 Notes
- Notes are private to each student, written beside the transcript; tapping a transcript line inserts a timestamped quote.
- Saved **locally first** (IndexedDB / SQLite on device) and synced to the API in the background — notes survive dropped connections.
- Export to PDF/DOCX (paid feature).

### 7.8 AI features
| Feature | When it runs | Shared or per-student | Cost control |
|---|---|---|---|
| Rolling live summary ("what's happened so far") | Every ~5 min during the lecture | **Shared** — computed once per room, broadcast to all | One LLM call per room per 5 min regardless of listeners |
| End-of-lecture notes, key terms, references, practice questions | Once, after the lecture | **Shared** | Cached in Postgres forever |
| "Explain this" on a transcript line | On demand | Per student, but **cached by (segment, prompt)** | Second student asking the same thing gets the cached answer |
| Chat with the lecture | On demand | Per student | Transcript placed in a **cached prompt prefix**; long courses use pgvector retrieval across sessions |
| Question dedupe | On each new question | Shared | Small fast model |

References are generated from the transcript and labelled "suggested reading — verify", because LLMs can produce wrong citations. Later: let lecturers attach the real course reading list, and ground references in it.

### 7.9 Replays
- After the lecture: audio player synced to the transcript (tap a line → audio jumps there), searchable.
- Recordings are served from R2 through the CDN (no egress fees). Audio at 24–32 kbps Opus ≈ 11–14 MB per hour.

## 8. Caching strategy

| What | Where | TTL / invalidation | Why |
|---|---|---|---|
| App shell (JS/CSS/fonts) | Service worker + CDN | Versioned per deploy | App opens instantly even on 2G-level networks |
| Live transcript (current session) | **Redis list** `tx:{session}` (finals) + current partial | Kept while live + 1 hour after; then Postgres is the source | Late joiners get the whole transcript in one cached read; Postgres not hit by 500 joins at 8:00 am |
| Missed messages on reconnect | **Centrifugo channel history** (e.g. last 2,000 messages / 2 h) | Rolling | Phones that drop off for 30 s recover exactly what they missed |
| Ended-session transcript & summary | **CDN-cached JSON** (`/sessions/:id/transcript.json`), auth via signed URL | Immutable once finalised (versioned URL) | Thousands of revision reads before exams hit the CDN, not the database |
| Room lists / course pages | Redis, 10–30 s | Invalidated on room start/end | "What's live now" is the hottest page at the start of each hour |
| Live listener counts, upvote counts | Redis counters | Flushed to Postgres every few seconds | Avoid write storms on Postgres |
| Entitlements (plan, features) | Redis + inside the JWT claims | Refreshed on payment webhook | Every feature check is free; no DB call |
| AI answers ("explain this") | Redis/Postgres keyed by hash(segment, prompt, model) | Permanent | Same question from many students costs once |
| LLM prompt prefix (transcript) | Provider prompt caching | Provider-managed | Cuts chat cost/latency per student |
| On-device | IndexedDB / SQLite: transcripts of followed sessions, notes | Until user clears | Read lectures offline; revise without data |

## 9. Reliability and poor-network behaviour

**Lecturer side (most important — if the broadcast dies, everyone loses):**
- The broadcaster app **records locally** at all times (Opus file on the phone).
- If the network drops, LiveKit reconnects automatically; during the gap, the app keeps the audio and **uploads the missing chunk** when back. The worker transcribes the gap in batch and **back-fills** the transcript (segments marked "recovered").
- Battery/heat: audio-only, screen can be off; warn at < 20% battery.
- Mic check screen before start (level meter + 5-second test transcript).

**Listener side:**
- Text over WebSocket; automatic fallback to SSE/HTTP-streaming where WebSocket is blocked.
- Reconnect with Centrifugo recovery → no gaps.
- **Data-saver mode** (default on mobile data): finals only (no partials), no audio.
- Audio adapts bitrate (Opus 16–32 kbps) via LiveKit.

**Server side:**
- Transcription worker per live room, supervised: if a worker dies, another picks the job up from Redis state and reconnects to the LiveKit room within seconds.
- STT provider failover: if the primary errors repeatedly, the adapter switches to the secondary provider mid-session.
- Centrifugo and API are stateless behind a load balancer; scale horizontally.
- Postgres: managed with daily backups + point-in-time recovery.

## 10. Accounts, plans and billing

Everyone must have an account (needed for billing, abuse control, and following courses).

**Entitlement model** — features are flags, plans are bundles of flags, so pricing can change without code changes:

| Feature flag | Free | Student Pro (semester pass) | Lecturer | Institution |
|---|---|---|---|---|
| Join rooms, live transcript, anonymous questions | ✅ | ✅ | ✅ | ✅ |
| Notes during lecture | ✅ | ✅ | ✅ | ✅ |
| Live audio | Limited (e.g. 2 h/week) | ✅ | ✅ | ✅ |
| Rolling summary during lecture | ✅ | ✅ | ✅ | ✅ |
| Replays (audio + transcript) after lecture | Last 7 days | Full semester | ✅ | ✅ |
| AI chat, "explain this", practice questions | Few per week | ✅ | ✅ | ✅ |
| Export notes/transcript (PDF/DOCX) | — | ✅ | ✅ | ✅ |
| Create/broadcast rooms | ✅ (limits) | ✅ | ✅ unlimited | ✅ |
| Analytics (attendance, top questions) | — | — | Basic | Full |

Proposals (to be validated in the pilot, not fixed):
- **Broadcasting is free for lecturers.** Lecturers are the supply; without rooms there is nothing to sell.
- **Students pay per semester**, not monthly — matches how students budget.
- **Class pass:** a course rep can buy passes for a whole class in one payment.
- **Institution plan:** department/university pays per course or per student per year.

Billing implementation: Paystack transactions + Paystack subscriptions/plans; webhook → API updates entitlements in Postgres → Redis cache + new JWT claims. Idempotent webhook handling (store Paystack event IDs).

## 11. Data model (core tables)

```
users(id, email, name, google_id, role, institution_id, department, level, created_at, banned_at)
institutions(id, name, domain, plan_id)
courses(id, institution_id, code, title, owner_id, visibility)          -- "CSE 312"
course_follows(user_id, course_id)
sessions(id, course_id NULL, title, host_id, status[scheduled|live|ended|archived],
         visibility, join_code, livekit_room, started_at, ended_at, stt_provider, recording_key)
session_speakers(session_id, user_id, label)
transcript_segments(session_id, seq, speaker_id, t_start_ms, t_end_ms, text, recovered bool)
   -- partitioned by month; full-text index on text
transcript_chunks(session_id, chunk_no, text, embedding vector)          -- for AI chat retrieval
summaries(session_id, kind[rolling|final|key_terms|references|practice], content, model, created_at)
questions(id, session_id, author_id /* never exposed */, text, cluster_id, upvotes,
          status[open|answered|hidden], answered_at_ms)
question_votes(question_id, user_id)
notes(id, user_id, session_id, body, anchors jsonb, updated_at)
plans(id, name, features jsonb, price_kobo, period)
subscriptions(id, user_id|institution_id, plan_id, status, paystack_ref, current_period_end)
usage(user_id, period, audio_minutes, ai_requests)                       -- enforce free-tier limits
payments_events(paystack_event_id PK, payload, processed_at)
```

## 12. Capacity estimates

Assumptions for planning: one university, peak hour = 100 concurrent live sessions × 400 listeners.

| Resource | Estimate | Notes |
|---|---|---|
| Concurrent text connections | 40,000 | Centrifugo: 2–3 nodes with headroom |
| Text egress | 100 sessions × ~1 MB/s ≈ 100 MB/s peak worst case with partials; much less with data-saver | Fine for Centrifugo cluster |
| STT streams | 100 (one per speaker track) | ≈ $15–46 per peak hour at $0.15–0.46/h |
| Audio listeners (if 25% opt in) | 10,000 | LiveKit Cloud ≈ $300/h at that scale → this is the point to self-host (C) |
| Postgres writes | ~100 sessions × ~1 final segment/3 s ≈ 35 writes/s | Trivial; batched |
| LLM calls (shared) | 100 sessions × 1 rolling summary / 5 min | Trivial |
| Storage | ~14 MB audio + ~50 KB text per lecture-hour | 1,000 lecture-hours/week ≈ 14 GB/week on R2 |

The **only cost that grows with listeners is live audio**. Text, transcription and shared AI stay roughly flat per lecture.

## 13. Security and privacy

- All traffic over TLS; LiveKit media encrypted (DTLS-SRTP).
- Short-lived tokens: Centrifugo and LiveKit tokens issued per session per user (15 min, renewable), so leaked links don't grant access.
- Private rooms: join requires approval or membership.
- Anonymity: author IDs on questions live only in the `questions` table; no API, log line, analytics event or admin dashboard shows them by default. Revealing an author requires an explicit abuse process (see open question Q1).
- Recording consent: lecturers agree to terms that their sessions are recorded and transcribed; room banner shows "This lecture is being recorded".
- NDPA (Nigeria Data Protection Act 2023) compliance: privacy policy, data export/delete for users, data processing agreements with STT/LLM providers (no training on our data).
- Abuse: rate limits, word filters, report/hide, bans.

## 14. Observability — key metrics

- **Transcript latency** (speech end → text on student screen), p50/p95. Target p95 < 1.5 s.
- Broadcaster connection drops per session; back-filled minutes.
- Concurrent listeners per session; joins per minute at hour boundaries.
- STT error rate + **measured word error rate** on a weekly sample (accuracy watch).
- Product: joins per lecture, return rate next lecture, free→paid conversion.

## 15. Wispr Flow — what it is and how it fits

- **What it is:** a dictation app. You hold a key, speak, and it types cleaned-up text into whatever app you're in. It is built for **short bursts** of personal dictation, not hour-long broadcasts.
- **How it's "free":** freemium. Third-party reviews report a free tier of about **2,000 words/week** on desktop and **Pro at $15/month ($12/month billed yearly)** with no word cap. Free users are a marketing funnel paid for by Pro subscribers and venture funding. Consumer "free" does not mean free API use.
- **API:** third-party pages describe a developer API (WebSocket streaming, REST batch, 16 kHz mono PCM). I could not reach wisprflow.ai from this environment to confirm it, so access terms, pricing, session-length limits and whether resale/broadcast use is allowed are **unconfirmed**.
- **Design decision:** transcription goes through an adapter interface:
  ```
  interface SttProvider {
    open(session, {sampleRate:16000, language:"en-NG", keyterms[]}): Stream
    send(stream, pcmChunk)
    onPartial(cb), onFinal(cb), onError(cb)
    close(stream)
  }
  ```
  Implementations: `deepgram`, `assemblyai`, `wispr` (if the API qualifies). Provider chosen per session; failover built in.
- **Key terms:** lecturers can add course vocabulary ("Dijkstra", "eigenvalue", local names) — both Deepgram and AssemblyAI support keyterm prompting, which matters a lot for accuracy.

## 16. Delivery phases

| Phase | Scope | Exit criterion |
|---|---|---|
| **0. Accuracy test (1–2 weeks)** | Record 5–10 real lectures (different lecturers/accents/halls); run through Deepgram, AssemblyAI, Wispr (if accessible); hand-check word error rate | Pick provider; know realistic accuracy |
| **1. Pilot MVP (6–8 weeks)** | Accounts, rooms, broadcaster app, live transcript fan-out, late-join catch-up, anonymous questions, notes, replays, end-of-lecture summary. Free for everyone. | 2 courses, 3–4 weeks of real lectures |
| **2. Monetise** | Entitlements, Paystack, semester pass, class pass, live audio, AI chat | First paying students |
| **3. Scale** | Self-hosted LiveKit, institution plans, analytics, slides upload, translation | Multiple departments/universities |

## 17. Left to the builder

- Exact Centrifugo history sizes, throttle rates and TTLs (tune from pilot data).
- UI layouts and visual design.
- Choice between Fly.io / ECS / Render for containers.
- Exact prompts for summaries, references and practice questions.
- Choice of abuse/profanity filter library.

## 18. Open questions for the owner

- **Q1. How anonymous is anonymous?** Proposed: hidden from lecturer and classmates always; platform admins can reveal an author only through a formal abuse report. Alternative: nobody, ever (stronger trust, harder moderation).
- **Q2. Who may create rooms?** Proposed: anyone with an account can broadcast (as you said), but rooms by verified lecturers get a badge and appear first in listings.
- **Q3. Where the free/paid line sits** (table in §10) — to be set from pilot data.
