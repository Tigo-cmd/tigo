# Backrow — Live Speech Transcription for Large Audiences: System Design

Name: **Backrow** — "Even the back row gets every word." Status: draft v3 for review. Last updated: 2026-12-05.

> This product is unrelated to the `tigo` language in this repository. The document lives here only
> until the product gets its own repository.

**v2 changes:** the product is for **any public speaker** (lecturers, preachers, conference and seminar
speakers, event hosts), not only lecturers; the session screen is a **group-chat style feed**; joining
is **instant, with no approval**; **export** (DOCX/PDF) and **AI chat** over past transcripts are core;
**pricing is deferred**; Wispr Flow findings updated from its official site; Mixlr added as prior art.

**v3 changes:** **only the host speaks** — the audience can only ask questions and raise a hand;
questions show the asker's **username and profile picture only** (never real identity); the host can
**lock/open questions** and turn room features on/off; **anyone with an account can create a room**;
the in-room AI experience is modelled on **Wispr Flow's Notetaker** (live notes, live summary, ask the
AI in real time). In the app, a live session is called a **room**.

---

## 1. Intent — why this exists

Whenever one person speaks to a big crowd — a lecture hall of 400, a church service, a conference, a
seminar, a town hall — most of the audience cannot hear clearly, cannot keep up, and cannot take good
notes, even with a speaker system.

The app lets **any speaker start a live session in one tap, like starting a Zoom meeting**, and tell the
crowd: *"To follow along and take notes, open the app and join this session."* Everyone in the
audience joins instantly on their own phone and sees **everything the speaker says appear as messages
in a group-chat style feed**, like a WhatsApp or Telegram group where only the speaker is talking. Each
listener can read, save messages, ask the host questions (shown by username only), raise a hand, take notes, get AI summaries, chat with
an AI about what was said, and export it all as a document. After the session, the full transcript and
recording stay available.

The key insight that makes it work economically: **the speech is transcribed once, at the speaker's
microphone, and the text is fanned out to everyone.** 500 listeners cost the same to transcribe as 1,
and the audio is clean because it is captured at the source, not by 500 phones far from the speaker.

### Who it's for
- **Speakers (hosts):** lecturers, preachers, conference and seminar speakers, trainers, event MCs, public officials — anyone addressing a crowd.
- **Audience (listeners):** students, congregations, attendees — anyone in the crowd, or following remotely.

### What success looks like
- A listener at the back of the hall can follow every sentence in real time (text appears < 1.5 s after it is said).
- A speaker can go live in one tap with a Bluetooth/lapel mic.
- 300–500+ concurrent listeners in one session, many sessions at once, with no degradation.
- It works on cheap Android phones on weak, expensive mobile data.
- Listeners come back session after session.

### Prior art
- **Mixlr** (mixlr.com): one-to-many live **audio** broadcasting, used by sports, radio, events and churches (including Nigerian ones, e.g. Dominion City Lagos). Broadcaster pays ($49–$150/month; Enterprise from $199/month); listening is free. It has channel pages, go-live alerts, access codes, recordings and co-hosts — but **no live transcript, AI, notes or anonymous questions.** That gap is this product.
- **Wispr Flow Notetaker** (meetings): the model for the **in-room AI experience** — it records a meeting, identifies who is speaking, writes notes and a summary as it goes, and lets you **ask questions about the conversation in real time**. We bring that experience to every member of a large audience, from one host's microphone.
- **Zoom:** the model for how a speaker *starts* a session (one tap, share a link).
- **WhatsApp / Telegram groups and channels:** the model for how the audience *experiences* it.
- Single-user lecture recorders (LecturePro AI, Lecture Mate): each listener records on their own phone — poor audio far from the speaker, no shared feed.

## 2. Goals, non-goals, anti-goals

**Goals (v1)**
1. **Start like Zoom:** a speaker taps *Start session*, names it ("CSE 312 Lecture", "Sunday Service", "Fintech Panel"), and is live. Link and QR code shown immediately to share or project.
2. **Join instantly, no approval:** listeners find the session in **Live now**, by **search**, by **link**, or by **QR code**, and are in. The speaker never has to accept anyone.
3. **Group-chat feed:** speaker's photo and name at the top; what they say pops in as message bubbles in real time.
4. Live transcript fan-out to 500+ listeners per session, with instant catch-up for late joiners.
5. Optional live audio for listeners (sub-second delay, so people in the room with earphones don't get an echo).
6. **Only the host speaks and is transcribed.** The audience cannot talk, post or chat in the room. Their only actions in the room are **ask a question** and **raise a hand**.
7. Private listener actions on any message (only they see these): **save**, copy, share, add to notes, ask the AI about it.
8. **Questions** pop up for the host (and the room) showing only the asker's **username and profile picture** — never their real name, email or phone. Upvotes; the host marks questions answered.
9. **Host controls:** lock/open questions, lock/open raised hands, turn room features on/off, remove a disruptive user, pause, end.
10. **Past sessions:** full transcript + recording available afterwards; searchable.
11. **Export** transcript, saved messages and notes as **DOCX** and **PDF** (plus TXT).
12. **AI, Wispr-Notetaker style:** live notes and "summary so far", ask the AI about what has been said **in real time**, end-of-session notes and references, and AI chat about any past session.
13. Mandatory accounts for everyone; **anyone with an account can create a room and broadcast.**

**Non-goals (v1)**
- Video. Slides can come later (speaker uploads a PDF; not streamed video).
- Translation into Igbo/Yoruba/Hausa/French (strong v2 feature; design leaves room for it).
- Listener-to-listener chat, or any way for the audience to post in the feed. The feed is the host's words only.
- Audience voice of any kind (no unmuting, no "bring on stage"). A raised hand is answered in the physical room.
- **Pricing** — deferred; the design only provides the switches (§10).

**Anti-goals (would be failure even if it "works")**
- Starting a session takes a speaker more than a few seconds → they stop using it → no sessions exist.
- Speakers have to approve or manage listeners.
- Questions that reveal who really asked them (real name, email, phone).
- The audience being able to disrupt the room (spam, abuse) with no way for the host to shut it down instantly.
- Listeners burning large amounts of mobile data just to read text.
- Transcripts so inaccurate on Nigerian-accented English that people stop trusting them.

## 3. Constraints

- **Network:** listeners mostly on mobile data of variable quality; venue Wi-Fi can't be assumed. Data costs money → text-first, audio opt-in.
- **Devices:** many low/mid-range Android phones. Must work as a web app (open from a link/QR with no install) and as an installable app.
- **Speaker device:** a phone or laptop with a Bluetooth or wired lapel mic. Phone must keep broadcasting with the screen off → speakers need the **native app** (mobile browsers stop the mic when the screen locks or the tab is in the background). Laptop speakers can use the web app.
- **Accent accuracy:** no public benchmark exists for Nigerian-English speech in halls/churches. Must be tested on our own recordings before choosing a provider.
- **Payments:** Nigerian cards, bank transfer, USSD → Paystack (primary) / Flutterwave (backup).
- **Team:** small team → prefer managed services and one language (TypeScript) where possible.

## 4. Approaches considered

The hard part is not transcription; it is **fanning out text and audio to hundreds of listeners per session**.
In all options the transcript goes through our own real-time text channel (cheap, works on weak data).
The options differ in how **live audio** reaches listeners.

| | Live audio | Delay | Cost at 300 listeners/hr | Ops work |
|---|---|---|---|---|
| **A. Hosted WebRTC (LiveKit Cloud)** | WebRTC SFU | < 1 s | ≈ $9–10 per session-hour (≈ $0.0005 per listener-minute + bandwidth; verify current pricing) | Lowest |
| **B. CDN streaming (LL-HLS)** | Audio chunks via CDN | 2–6 s | Cheapest | Medium |
| **C. Self-hosted LiveKit (open source)** | WebRTC SFU | < 1 s | Server cost only (a few VMs) | Highest |

**Chosen:** **text-first**, with **LiveKit** for audio.
- Every session always has the live transcript feed (near-zero cost per listener).
- Live audio is **opt-in per listener**.
- Start on **LiveKit Cloud** (free tier covers the pilot), move to **self-hosted LiveKit (C)** once usage grows — same SDKs, same app code, only the server URL changes.
- B rejected: the 2–6 s delay causes an echo for the main users, people sitting in the room.

## 5. The experience

### 5.1 Speaker: start like Zoom
```
┌──────────────────────────────┐      ┌──────────────────────────────┐
│  Home                        │      │  ● LIVE  CSE 312 Lecture     │
│                              │      │  00:12:41   👥 342 listening  │
│  [ ● Start session ]         │ ───▶ │                              │
│                              │      │  ┌────────┐  Link: app.x/k7Q │
│  Title: CSE 312 Lecture      │      │  │ QR     │  Code: K7Q-219   │
│  Mic:   🎧 Lapel (BT) ▮▮▮▮▯  │      │  │ code   │  [Share] [Show   │
│  Who can find it:            │      │  └────────┘   on projector]  │
│   ◉ Public  ○ Link only      │      │                              │
│                              │      │  ❓ Questions (12)  [Open ▾]  │
│                              │      │  ✋ Hands (3)       [Open ▾]  │
│                              │      │  ⚙ Room features            │
│  My channels: CSE 312 ▾      │      │  ⏸ Pause    ■ End session     │
└──────────────────────────────┘      └──────────────────────────────┘
```
- **Anyone with an account** can do this — no verification or approval needed to broadcast.
- One tap to go live; title and mic remembered from last time. Can be **scheduled** in advance too.
- **Public** sessions appear in *Live now* and search. **Link only** sessions are reached only by link/QR/code. Neither requires approval. Optional passcode for link-only sessions (spoken aloud or shown on screen) — still no approval step.
- **Pause** stops transcription (e.g. private remarks, breaks) without ending the session.
- A **channel** is a speaker's recurring series ("CSE 312", "Sunday Service", "Tech Talks Lagos"). Listeners follow a channel once and are notified every time it goes live.

### 5.2 Listener: find and join, no approval
```
┌──────────────────────────────┐
│ 🔍 Search sessions, speakers  │
│ [ Scan QR ]  [ Enter code ]  │
│                              │
│ LIVE NOW                     │
│ ● CSE 312 Lecture   342 👥   │
│   Dr. Okafor · Hall B        │
│ ● Sunday Service    1.2k 👥  │
│   Pastor Ade · Main Church   │
│                              │
│ FROM CHANNELS YOU FOLLOW     │
│ ○ Fintech Panel – Fri 4pm    │
│                              │
│ RECENT SESSIONS              │
│   CSE 312 – Tue  (transcript)│
└──────────────────────────────┘
```
Tap a session → you're in. First-time visitors from a link/QR sign up in a few seconds (Google or email code) and land straight in the session.

### 5.3 The session screen: a group chat where the speaker talks
```
┌──────────────────────────────────┐
│ ←  (👤) Dr. Okafor          ● LIVE │
│        CSE 312 Lecture · 342 👥   │
│        Summary so far ▾   🔊 off  │
├──────────────────────────────────┤
│ (👤) Dr. Okafor          10:02    │
│ ┌──────────────────────────────┐ │
│ │ Good morning. Today we're     │ │
│ │ covering merge sort.          │ │
│ └──────────────────────────────┘ │
│ (👤) Dr. Okafor          10:03    │
│ ┌──────────────────────────────┐ │
│ │ The time complexity of merge  │ │
│ │ sort is n log n, and this is  │ │
│ │ important for your exam. ⭐    │ │  ← saved by me
│ └──────────────────────────────┘ │
│ (👤) Dr. Okafor          10:05    │
│ ┌──────────────────────────────┐ │
│ │ Now let me show you why…▍     │ │  ← live, still typing in
│ └──────────────────────────────┘ │
├──────────────────────────────────┤
│ [❓ Ask] [✋ Hand] [📝 Notes] [✨ AI] │
└──────────────────────────────────┘
```
- There is **no text box for posting into the feed**. Only the host's words appear there.
- Each **message** is one chunk of speech (a sentence or a few, split at natural pauses). The newest message "types in" live, then settles when the speaker pauses.
- The feed auto-scrolls while you're at the bottom; scroll up to re-read and it stops, with a "↓ 12 new" button to jump back.
- **Long-press a message:** ⭐ Save · 📝 Add to notes · ✨ Ask AI about this · ❓ Ask the host about this · 📋 Copy · ↗ Share.
- **Header:** speaker photo, name, title, listener count, rolling "summary so far", audio toggle.
- **Bottom bar:** ask the host a question, raise/lower hand, open notes, open the AI panel. Ask and Hand are greyed out with "Questions are locked" / "Hands are locked" when the host locks them.

### 5.3a Questions and raised hands
```
┌──────────────────────────────────┐
│ Questions (12)        🔓 Open     │
│                                  │
│ (🖼) @tobi_cs           ▲ 24      │
│ Will merge sort be in the exam?  │
│                                  │
│ (◯) @quietfox           ▲ 9       │  ← no profile picture: default icon
│ Can you repeat the base case?    │
│                       ✓ Answered │
├──────────────────────────────────┤
│ ✋ Raised hands (3)    🔓 Open     │
│ @ada_o · @kelechi · @user4821    │
│ [Lower all]                      │
└──────────────────────────────────┘
```
- Each question pops up showing **only the asker's username and profile picture** (or a default icon). No real name, email or phone is ever shown — so nobody knows who really asked unless the username gives it away.
- Everyone in the room sees the question list and can upvote; the host sees it sorted by votes.
- Raised hands are a signal only: the host sees who has a hand up (by username) and calls on them in the physical room. Remote listeners can't be heard; their hand simply tells the host they have something to ask.

### 5.3b The AI panel (Wispr Notetaker style)
```
┌──────────────────────────────────┐
│ ✨ AI · live                       │
│ Notes so far                     │
│ • Merge sort = divide & conquer  │
│ • Complexity: O(n log n)         │
│ • Exam hint at 10:03 ▸           │
│                                  │
│ Ask about this room…             │
│ > What did he say about exams?   │
│ He said merge sort complexity is │
│ "important for your exam" (10:03 ▸)│
└──────────────────────────────────┘
```
- **Live notes** that update every few minutes (key points, definitions, anything the speaker flags as important).
- **Ask in real time:** any listener can ask the AI about what has been said so far; answers quote the transcript with tappable timestamps. Private to that listener — never shown to the host or room.
- System markers in the feed: "Session started", "Speaker paused", "Question answered ▸", "Session ended".

### 5.4 After the session
- The session page keeps the **full feed**, **audio player synced to it** (tap a message → audio jumps there), **AI summary & key points**, **references**, the **answered questions**, and **my saved messages and notes**.
- **Export:** full transcript, my saved messages, my notes, or the AI summary → **DOCX**, **PDF**, or TXT.
- **Chat with AI** about this session ("What did he say about exam questions?", "Explain merge sort more simply") — and, later, across all sessions in a channel.
- Search across every session I've joined.

## 6. Architecture overview

```mermaid
flowchart LR
  subgraph Speaker["Speaker device (native app)"]
    MIC[Bluetooth / lapel mic] --> SAPP[Speaker app]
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
    ING[Transcription worker<br/>per live session]
    AIW[AI worker<br/>summaries, Q&A dedupe,<br/>embeddings]
    EXP[Export worker<br/>DOCX / PDF]
    RT[Centrifugo<br/>real-time text fan-out]
  end

  subgraph Data["Data"]
    PG[(PostgreSQL + pgvector)]
    RD[(Redis)]
    R2[(Object storage<br/>Cloudflare R2)]
    Q[[Job queue<br/>BullMQ on Redis]]
  end

  STT[(Speech-to-text provider<br/>Deepgram / AssemblyAI<br/>via adapter)]
  LLM[(LLM: Claude)]
  PAY[(Paystack)]

  SAPP -- WebRTC audio --> LK
  LK -- subscribed audio track --> ING
  ING -- streaming audio --> STT
  STT -- partial/final text --> ING
  ING -- publish messages --> RT
  ING -- persist finals --> PG
  ING -- hot transcript cache --> RD
  LK --> EGR --> R2
  RT -- WebSocket / SSE --> LST[Listener apps<br/>300–500+ per session]
  LK -- opt-in audio --> LST
  LST -- HTTPS --> CDN --> API
  API --> PG & RD & Q
  Q --> AIW --> LLM
  Q --> EXP --> R2
  AIW --> RT
  API --> PAY
```

Three planes, deliberately separated so each scales on its own:

1. **Media plane (LiveKit):** carries audio. One publisher per speaker; listeners subscribe only if they turn audio on.
2. **Text plane (Centrifugo):** carries feed messages, question-queue updates, summaries, session events. Tiny messages, huge fan-out.
3. **App plane (API + Postgres):** accounts, sessions, channels, saves, notes, questions, exports, AI chat, history.

## 7. Technology choices

| Concern | Choice | Why |
|---|---|---|
| Listener app (web) | **Next.js PWA** (React, TypeScript) | Opens from a link/QR with no install; installable; service worker caches the app shell so it loads on bad networks. |
| Speaker app + native listener app | **React Native (Expo)** with LiveKit RN SDK | Keeps mic alive with screen off; handles Bluetooth audio routing; same TS codebase as web. |
| API | **Node.js + TypeScript (Fastify)** | One language across the stack; fast; simple. |
| Real-time text fan-out | **Centrifugo** (Go, open source) | Built for this: channels, 100k+ connections per node, Redis-backed scaling, **history + automatic recovery on reconnect** (late joiners and dropped connections catch up without custom code), WebSocket with SSE/HTTP-streaming fallback, JWT auth. |
| Live audio + recording | **LiveKit** (Cloud → self-hosted) + **LiveKit Egress** | Sub-second WebRTC, adapts to poor networks, Opus audio at low bitrates, server-side recording to object storage. |
| Transcription | **Adapter** over **Deepgram (Nova-3)** / **AssemblyAI (Universal-Streaming)**; others pluggable | Real-time streaming APIs with published pricing (~$0.15–0.46/hour), no session-length cap, keyterm prompting. Pick by measured accuracy on Nigerian-English audio. See §15 for Wispr Flow. |
| LLM | **Claude** (Haiku 5.5 for rolling summaries, message splitting help, question dedupe; Sonnet 5.5 for AI chat and end-of-session notes) | Strong summarisation; prompt caching makes "chat with the session" cheap. |
| Export | **`docx`** (npm) for Word; **HTML → PDF via headless Chromium** for PDF | Clean, styled documents with speaker names and timestamps; generated server-side once and cached. |
| Database | **PostgreSQL** (managed: Supabase/Neon/RDS) + **pgvector** + Postgres full-text search | One database for relational data, search and embeddings. |
| Cache, presence, rate limits, queue | **Redis** (+ **BullMQ** jobs) | Hot transcript cache, counters, background jobs. |
| Object storage | **Cloudflare R2** | S3-compatible, **no egress fees** → cheap replays and export downloads. |
| CDN / WAF | **Cloudflare** | Caches static assets, finished transcripts and exports; DDoS protection. |
| Auth | Own auth in API: **Google sign-in + email one-time code**; phone OTP optional later | SMS OTP is expensive in Nigeria. JWT access + refresh tokens. |
| Payments | **Paystack** (cards, bank transfer, USSD) | Standard for Nigeria; webhooks for subscriptions. Plans TBD (§10). |
| Push notifications | **Firebase Cloud Messaging** | "Dr. Okafor is live: CSE 312 Lecture." |
| Hosting | Containers on a managed platform (Fly.io / AWS ECS / Render), region **Europe-West** (London/Frankfurt) initially; LiveKit Cloud picks edges automatically | ~80–120 ms from Lagos; Africa's cloud regions (Cape Town) are farther from West Africa than London. Revisit later. |
| Observability | Sentry, Grafana + Prometheus, structured logs | Watch transcript latency, connection counts, STT errors. |

## 8. Core flows

### 8.1 Sign-up and login (mandatory for everyone)
1. User opens the app — or scans a QR / taps a link → sign-in screen → straight back into that session.
2. Sign in with Google, or email + 6-digit code.
3. Profile: name, photo (shown on speakers' messages), optional organisation (university, church, company).
4. API issues JWT (15 min) + refresh token (30 days, rotated). Device stays signed in.
5. Every account gets a set of **feature switches** (§10) — all on during the pilot.

### 8.2 Start a session (speaker)
```mermaid
sequenceDiagram
  participant S as Speaker app
  participant API
  participant LK as LiveKit
  participant ING as Transcription worker
  participant STT
  participant RT as Centrifugo
  S->>API: POST /sessions {title, visibility, channel_id?}
  API->>LK: create LiveKit room, publisher token
  API->>ING: assign worker (transcribe session :id)
  API-->>S: session_id, link, QR, join code, tokens
  API->>RT: publish session.live; push to channel followers
  S->>LK: publish mic audio (Opus)
  ING->>LK: subscribe to speaker audio track
  ING->>STT: open streaming session (16 kHz mono PCM)
  loop every ~100–300 ms
    STT-->>ING: partial / final text
    ING->>RT: publish to session:{id}:feed
  end
```
All of this happens behind a single *Start session* tap; the speaker sees "LIVE" in about 1–2 seconds.

### 8.3 Join (listener) — no approval
```mermaid
sequenceDiagram
  participant L as Listener app
  participant API
  participant RD as Redis
  participant RT as Centrifugo
  participant LK as LiveKit
  L->>API: GET /sessions/:id (auth)
  API->>RD: feed snapshot (all messages so far) + session state
  API-->>L: snapshot + Centrifugo token (+ stream position)
  L->>RT: subscribe session:{id}:feed (recover from position)
  RT-->>L: anything missed since snapshot, then live
  opt Listener turns audio on
    L->>API: POST /sessions/:id/audio-token
    API-->>L: LiveKit subscriber token
    L->>LK: subscribe audio
  end
```
No speaker action is ever needed. Someone joining 40 minutes late sees the whole feed instantly: the snapshot comes from Redis (one cached read), and Centrifugo's history fills the gap between the snapshot and "now".

### 8.4 From speech to chat messages
The STT provider returns a stream of words with timestamps. The transcription worker turns them into **messages**:
- A new message starts after a **pause ≥ ~1.2 s**, or when the current one passes **~3 sentences / ~40 words**, or when the **speaker changes**.
- While speech continues, the current message is sent as **live updates** (`final:false`, same `msg_id`, higher `rev`) so it "types in". Updates are throttled to at most ~4 per second per session.
- When the message closes, a **final** version is sent and stored.
- **Only the host's audio track is accepted.** LiveKit tokens give publish rights to the host alone; every listener token is subscribe-only, so no one else can send audio even with a modified app.
- If the host's mic picks up another voice (e.g. someone in the hall asking a question aloud), speaker diarization labels it as "Voice 2" instead of putting it under the host's name — like Wispr Notetaker identifying speakers in a meeting.

Message format on the wire:
```json
{
  "seq": 512,
  "msg_id": "m_01J...",
  "speaker": { "id": "u_123", "name": "Dr. Okafor", "avatar": "https://cdn.../u_123.webp" },
  "t_start_ms": 1834200,
  "t_end_ms": 1846900,
  "text": "The time complexity of merge sort is n log n, and this is important for your exam.",
  "final": true,
  "rev": 7
}
```
Avatars are sent once in the session snapshot; feed messages carry only the speaker id in practice (shown expanded above for clarity).

Data use: ~150 words/minute ≈ a few hundred bytes/second even with live updates; **a listener uses roughly 1–3 MB per hour in text-only mode.**

### 8.5 Ending a session
1. Speaker taps End (or it auto-ends after N minutes of silence/disconnection).
2. Worker flushes the last messages and closes the STT stream.
3. Egress finalises the recording → R2.
4. The speaker's local backup recording is uploaded if the live audio had gaps (§9).
5. Job queue runs the **end-of-session pipeline**: tidy transcript (punctuation, paragraphs), AI summary and key points, references, embeddings for AI chat, pre-built full-transcript export (DOCX + PDF). Results appear on the session page; followers get a push notification.

### 8.6 Questions (username-only)
- A listener submits a question (optionally attached to a specific message: "❓ Ask the host about this").
- The question is published to everyone in the room (Centrifugo channel `session:{id}:questions`) with **only `username` and `avatar_url`**. The API never sends real name, email or phone for an asker to anyone, including the host.
- Usernames are chosen by the user at sign-up (e.g. `@quietfox`), are unique, and can't be an email or phone number. Profile pictures are optional.
- Others **upvote**; the host sees the queue sorted by votes.
- AI **groups duplicates** ("12 people asked something similar") so the host sees 5 questions, not 80.
- Host marks *answered*; a marker appears in the feed at that moment so listeners can jump to the answer.
- Rate limits (e.g. 1 question / 30 s per person), abuse word filter, report button.

### 8.6a Raised hands
- A listener taps ✋; the host's hand list updates live (`session:{id}:hands`), showing username + picture.
- The listener can lower their hand; the host can lower one or all hands.
- Hands auto-lower after a set time (e.g. 10 min) so the list stays current.

### 8.6b Host controls (anti-abuse)
| Control | Effect |
|---|---|
| Lock / open questions | Locked: the Ask button is disabled for everyone; existing questions stay visible (or can be hidden). |
| Lock / open hands | Same for raised hands. |
| Room features on/off | Per room: questions, hands, live audio for listeners, AI panel, exports, replay afterwards. |
| Hide a question | Removes it for everyone. |
| Remove a user | Kicks them from the room and blocks rejoining that room; they can be blocked from the host's channel. |
| Pause / End | Pause stops transcription; End closes the room. |

All controls are enforced **on the server** (the API and Centrifugo reject actions from locked rooms), not just hidden in the app.

### 8.7 Save, notes and export
- **Save** (⭐) any message; saved messages collect in "My saves" for that session.
- **Notes:** a personal notes panel beside the feed; "Add to notes" pastes the message as a quote with speaker and time. Notes save **on the device first** (IndexedDB / SQLite) and sync in the background, so nothing is lost on a bad connection.
- **Export** options for any session:
  - Full transcript (with speaker names and times)
  - My saved messages
  - My notes (with quoted messages)
  - AI summary and key points
  - Formats: **DOCX**, **PDF**, TXT
- Export runs as a background job; the full-transcript export is built once per session and cached on R2/CDN for everyone. Personal exports (notes, saves) are built per user and cached until they change.

### 8.8 AI features
| Feature | When it runs | Shared or per-person | Cost control |
|---|---|---|---|
| "Summary so far" + live notes | Every ~3–5 min during the session | **Shared** — computed once per session, sent to all | One LLM call per session per few minutes regardless of audience size |
| Ask the AI in real time | On demand during the session | Per person | Transcript-so-far as a cached prompt prefix, extended as the session grows; common questions cached |
| End-of-session summary, key points, references | Once, after the session | **Shared** | Cached forever |
| "Explain this message" | On demand | Per person, **cached by (message, prompt)** | Second person asking the same thing gets the cached answer |
| Chat with the session (and later, a whole channel) | On demand | Per person | Transcript in a **cached prompt prefix**; long channels use pgvector retrieval |
| Question dedupe | On each new question | Shared | Small fast model |

References are labelled "suggested — verify", because AI can produce wrong citations. Later, speakers can attach their own reading list or sermon notes to ground them.

### 8.9 Replays and history
- Audio player synced to the feed; tap a message → audio jumps there.
- Recordings served from R2 through the CDN. Audio at 24–32 kbps Opus ≈ 11–14 MB per hour.
- Speaker controls: keep the replay public, link-only, or hide it; delete a session.

## 9. Reliability and poor-network behaviour

**Speaker side (most important — if the broadcast dies, everyone loses):**
- The speaker app **records locally** at all times.
- If the network drops, LiveKit reconnects automatically; the app uploads the missed audio when back, and the worker **back-fills** the missing messages (marked "recovered").
- Audio-only; screen can be off; warns at < 20% battery.
- Quick mic check before going live (level meter + 3-second test line in the feed).

**Listener side:**
- Text over WebSocket; automatic fallback to SSE/HTTP-streaming where WebSocket is blocked.
- Reconnect with Centrifugo recovery → no gaps.
- **Data-saver mode** (default on mobile data): finished messages only (no "typing in"), no audio.
- Audio adapts bitrate (Opus 16–32 kbps).

**Server side:**
- One transcription worker per live session, supervised: if it dies, another resumes from Redis state within seconds.
- STT failover: if the primary provider errors repeatedly, the adapter switches to the secondary mid-session.
- Centrifugo and API are stateless behind a load balancer; scale horizontally.
- Postgres: managed, daily backups + point-in-time recovery.

## 10. Accounts and billing hooks (pricing deferred)

Everyone must have an account. **Pricing is not decided yet**; the design only makes sure any pricing model can be switched on later without rebuilding:

- **Feature switches per account** (e.g. `live_audio`, `export_docx_pdf`, `ai_chat`, `replay_days`, `max_listeners`, `channels`, `analytics`). Plans are bundles of switches stored in the database; changing a plan never needs a code change.
- **Usage meters** per account and per session (listening minutes, audio minutes, AI requests, exports, broadcast hours) — collected from day one so pricing can be based on real data.
- **Paystack** integration with webhook-driven plan changes; plans can belong to a person or an organisation (university, church, company).
- Both directions stay possible: **speakers/organisations pay** (Mixlr's model) and/or **listeners pay** for extras.
- During the pilot, every switch is on for everyone.

## 11. Data model (core tables)

```
users(id, email, name /* private */, username UNIQUE /* public */, avatar_key NULL,
      google_id, org_id NULL, created_at, banned_at)
orgs(id, name, kind[university|church|company|other], domain)
channels(id, owner_id, org_id NULL, name, handle, avatar_key, visibility)     -- "CSE 312", "Sunday Service"
channel_follows(user_id, channel_id)
sessions(id, channel_id NULL, title, host_id, status[scheduled|live|paused|ended],
         visibility[public|link_only], passcode_hash NULL, join_code, livekit_room,
         started_at, ended_at, stt_provider, recording_key, replay_visibility,
         questions_open bool, hands_open bool, features jsonb)     -- host controls
session_bans(session_id, user_id, created_at)
raised_hands(session_id, user_id, raised_at, lowered_at NULL)
session_listeners(session_id, user_id, first_joined_at, last_seen_at)          -- "recent sessions"
messages(session_id, seq, msg_id, speaker_id, t_start_ms, t_end_ms, text, recovered bool)
   -- partitioned by month; full-text index on text
message_saves(user_id, session_id, msg_id, created_at)
transcript_chunks(session_id, chunk_no, text, embedding vector)               -- AI chat retrieval
summaries(session_id, kind[rolling|final|key_points|references], content, model, created_at)
questions(id, session_id, msg_id NULL, author_id /* only username+avatar exposed */, text, cluster_id,
          upvotes, status[open|answered|hidden], answered_at_ms)
question_votes(question_id, user_id)
notes(id, user_id, session_id, body, anchors jsonb, updated_at)
exports(id, owner_id NULL /* NULL = shared full transcript */, session_id,
        kind[transcript|saves|notes|summary], format[docx|pdf|txt], source_version, r2_key, created_at)
ai_chats(id, user_id, session_id|channel_id, created_at)
ai_messages(chat_id, role, content, created_at)
plans(id, name, features jsonb)                         -- prices TBD
subscriptions(id, user_id|org_id, plan_id, status, paystack_ref, current_period_end)
usage(subject_id, period, metric, amount)
payments_events(paystack_event_id PK, payload, processed_at)
```

## 12. Caching strategy

| What | Where | TTL / invalidation | Why |
|---|---|---|---|
| App shell (JS/CSS/fonts) | Service worker + CDN | Versioned per deploy | Opens instantly even on very weak networks |
| Live feed (current session) | **Redis list** `feed:{session}` (finals) + current live message | While live + 1 h after; then Postgres is the source | Late joiners get the whole feed in one cached read; Postgres isn't hit by 500 joins at once |
| Missed messages on reconnect | **Centrifugo history** (e.g. last 2,000 messages / 2 h) | Rolling | Phones that drop off for 30 s recover exactly what they missed |
| Finished session feed & summary | **CDN-cached JSON**, signed URL | Immutable once finalised (versioned URL) | Thousands of re-reads (e.g. before exams) hit the CDN, not the database |
| Full-transcript exports (DOCX/PDF) | **R2 + CDN** | Built once per transcript version | One file served to everyone who downloads it |
| Personal exports (notes, saves) | R2 | Rebuilt only when notes/saves change | Repeated downloads cost nothing |
| Live now / search results | Redis, 10–30 s | Invalidated on session start/end | Hottest page at the top of each hour / start of services |
| Speaker avatars | CDN (WebP, small sizes) | Versioned by upload | Sent once per session, not per message |
| Listener counts, upvotes | Redis counters | Flushed to Postgres every few seconds | Avoid write storms |
| Feature switches | Redis + JWT claims | Refreshed on plan change | Every feature check is free |
| AI answers ("explain this") | Redis/Postgres keyed by hash(message, prompt, model) | Permanent | Same request from many people costs once |
| LLM prompt prefix (transcript) | Provider prompt caching | Provider-managed | Cuts AI chat cost/latency |
| On device | IndexedDB / SQLite: joined sessions' feeds, saves, notes | Until cleared | Re-read sessions offline without data |

## 13. Capacity estimates

Planning case: peak hour = 100 concurrent live sessions × 400 listeners (e.g. one large university, or several churches on a Sunday).

| Resource | Estimate | Notes |
|---|---|---|
| Concurrent text connections | 40,000 | Centrifugo: 2–3 nodes with headroom |
| Text egress | ≤ ~100 MB/s peak worst case with live updates; far less with data-saver | Fine for a Centrifugo cluster |
| STT streams | 100 (one per speaker track) | ≈ $15–46 per peak hour at $0.15–0.46/h |
| Audio listeners (if 25% opt in) | 10,000 | ≈ $300/h on LiveKit Cloud → the point to self-host (C) |
| Postgres writes | ~100 sessions × 1 message / ~5 s ≈ 20 writes/s | Trivial; batched |
| LLM calls (shared) | 100 sessions × 1 summary / 5 min | Trivial |
| Exports | Shared transcript export built once per session | Personal exports on demand, cached |
| Storage | ~14 MB audio + ~50 KB text per session-hour | 1,000 session-hours/week ≈ 14 GB/week on R2 |

The **only cost that grows with listeners is live audio**. Text, transcription and shared AI stay roughly flat per session.

## 14. Security and privacy

- All traffic over TLS; LiveKit media encrypted (DTLS-SRTP).
- Short-lived tokens: Centrifugo and LiveKit tokens per session per user (15 min, renewable).
- No approval step, but: link-only sessions aren't listed; optional passcode; host controls in §8.6b; sessions can be ended or replays hidden at any time.
- **Publish rights:** only the host's LiveKit token can publish audio; only the transcription worker can publish to the feed channel. Listener tokens are subscribe-only, so the "only the host speaks" rule can't be bypassed.
- **Identity in questions and hands:** only username + profile picture are ever sent to other users. Real name, email and phone stay private to the account and platform administrators (for abuse reports and legal requests).
- Recording consent: speakers accept terms that sessions are recorded and transcribed; listeners see "This session is being transcribed and recorded".
- NDPA (Nigeria Data Protection Act 2023): privacy policy, data export/delete, processing agreements with STT/LLM providers (no training on our data).
- Abuse: rate limits, word filters, report/hide, bans.

## 15. Speech-to-text provider and Wispr Flow

- **Wispr Flow** is a dictation app (hold a key, speak, it types into any app), with a free tier ("weekly dictation allowance") and Pro at $15/month ($12 billed annually). Its **official site (checked 2026-12-04) lists no public speech-to-text API**: the "Developers" page is about programmers using the dictation app, `wisprflow.ai/api` returns 404, and the only API listed is a **Meetings API** in paid Notetaker team plans for retrieving meeting notes — not live streaming to an audience. Third-party pages describing a Wispr WebSocket API could not be verified.
- **Therefore:** v1 plans on **Deepgram** or **AssemblyAI** (real-time streaming, published pricing, no session-length cap, keyterm prompting). Wispr stays a candidate if they confirm a streaming API for continuous 1–2 hour sessions that may be used inside our product.
- Adapter interface (any provider plugs in):
  ```
  interface SttProvider {
    open(session, {sampleRate:16000, language:"en", keyterms[]}): Stream
    send(stream, pcmChunk)
    onPartial(cb), onFinal(cb), onError(cb)
    close(stream)
  }
  ```
- **Key terms:** speakers can add vocabulary for a channel (course terms, names, places, scripture books) — improves accuracy a lot.

## 16. Observability — key metrics

- **Transcript latency** (speech → message on listener's screen), p50/p95. Target p95 < 1.5 s.
- Speaker connection drops per session; back-filled minutes.
- Concurrent listeners per session; joins per minute at session start.
- STT error rate + **measured word error rate** on a weekly sample.
- Product: joins per session, return rate to a channel's next session, saves/exports/AI chats per listener.

## 17. Delivery phases

| Phase | Scope | Exit criterion |
|---|---|---|
| **0. Accuracy test (1–2 weeks)** | Record 5–10 real sessions (lectures, a church service, a seminar; different speakers/accents/venues); run through Deepgram and AssemblyAI (and Wispr if an API is confirmed); hand-check word error rate | Pick provider; know realistic accuracy |
| **1. Pilot MVP (6–8 weeks)** | Accounts, start-like-Zoom, Live now/search/link/QR, chat-style feed, late-join catch-up, save, questions + raised hands with host lock controls, notes, past sessions, DOCX/PDF export, live AI notes + ask-AI, end-of-session AI summary, AI chat. Free for everyone. | 2–3 real speakers (e.g. 2 large courses + 1 church/seminar), 3–4 weeks |
| **2. Monetise** | Decide pricing from pilot data; switch on plans, Paystack, live audio limits | First paying customers |
| **3. Scale** | Self-hosted LiveKit, organisation plans, analytics, slides upload, translation | Multiple organisations |

## 18. Left to the builder

- Exact message-splitting thresholds, Centrifugo history sizes, throttle rates and TTLs (tune from pilot).
- Visual design (the sketches in §5 define layout and behaviour, not look).
- Container platform choice (Fly.io / ECS / Render).
- Prompts for summaries, references and AI chat.
- Export document templates (cover page, fonts).
- Abuse/profanity filter library.

## 19. Open questions for the owner

- ~~Q1. How anonymous is anonymous?~~ **Decided:** questions and hands show username + profile picture only (§8.6).
- ~~Q2. Who may create rooms?~~ **Decided:** anyone with an account.
- **Q3. Pricing** — deferred by the owner; to be decided from pilot data (§10).
