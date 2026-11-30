# Screenshot Memory App — Design

**Status:** Draft for approval · **Date:** 2026-11-30 · **Working name:** _TBD_ (the name "SnapMind" is already taken on the App Store; final name to be checked for availability before launch)

> This document lives in the `tigo` repo only as a planning home. The app itself will be built in its **own new repository** (tigo is an unrelated agent-scripting language project).

---

## 1. Intent — the why

People take lots of screenshots to "remember" things — payment receipts, chats, events, job posts, GitHub repos, tools, websites, notes — and then forget what they saved. Finding one detail later means scrolling through hundreds of images, which is exhausting.

The app **does the remembering**: every screenshot is read, cleaned of irrelevant clutter, classified, and turned into a clean, searchable card. The user can then **find any detail by describing it** and gets **notifications driven by rules they set**.

The founder has this problem personally and wants to **publish the app for others** (Android + iOS) as a paid product.

## 2. Goals

1. **Find any detail fast** — type what you remember ("account number", "that drawing tool", "Friday meeting") and get the right screenshot with the detail highlighted and copyable.
2. **Classify, don't just OCR** — ignore UI clutter (status bar, nav bars, buttons, ads) and understand *what kind* of screenshot it is, extracting the fields that matter for that type.
3. **Rule-based notifications** — per-screenshot and digest notifications according to rules the user configures.
4. **Handle the existing backlog** — import and process screenshots the user already has, without flooding notifications.
5. **Feel lightning fast** — local-first search in milliseconds, 60/120fps UI with spring-physics motion.
6. **Works on Android and iOS** from one codebase.
7. **Sustainable business** — Free + Pro tiers that keep AI costs covered.

## 3. Non-goals (v1)

- Screen recordings (v2) and saved videos with audio/speech-to-text (v3) — designed for, not built in v1.
- Desktop/web clients.
- Sharing/collaboration between users, social features.
- Cloud backup/sync of the user's library across devices (v1 is per-device; see §13 for builder note).
- Editing images.

## 4. Anti-goals (would be failure even if it "works")

- **Notification spam** — especially on backlog import. Old screenshots must never fire one notification each.
- **Slow or janky UI** — search waiting on a network call; dropped frames when scrolling thousands of items.
- **UI blocked on AI** — a new screenshot must appear instantly with OCR text; the AI card fills in later.
- **Surprise data sharing** — screenshots leave the device only after explicit opt-in, clearly explained.
- **Runaway AI costs** — a single user's backlog must not cost more than their plan can absorb.
- **Search polluted by clutter** — searching "Home" or "Share" must not match every screenshot.

## 5. Constraints

- **Platforms:** Android and iOS, one codebase.
- **iOS background limits:** iOS does not let apps watch the photo library in the background. New screenshots on iOS are picked up when the app opens, during OS-scheduled background refresh, or instantly via the **share sheet** / a **Shortcut (Back Tap)** that sends the screenshot to the app. Per-screenshot notifications on iOS are therefore "when processed", not "instant".
- **Android:** can detect new screenshots in the background (MediaStore observer + WorkManager) and notify within seconds. Needs photo/media permission (READ_MEDIA_IMAGES on Android 13+; handle partial/"selected photos" access on Android 14+ and iOS limited library).
- **Privacy:** Cloud AI processing is **opt-in**. The founder accepts the risk; it will be fully disclosed in the privacy policy. An **offline-only mode** must remain fully usable (OCR + keyword search + rules-based classification).
- **Cost:** Cloud AI must be cheap per image (target ≲ $0.001 per screenshot).
- **Store policies:** Subscriptions through App Store / Google Play billing.

## 6. Approaches considered (stack)

| Option | Summary | Trade-off |
|---|---|---|
| **A. Flutter** ✅ *chosen* | One Dart codebase, Impeller renderer, native plugins for OCR/background work | Some native Kotlin/Swift still needed (background detection, share extension, App Intents). Strong for 60/120fps custom motion. |
| B. React Native (Expo) | TS, Reanimated, FlashList | Also viable; heavy image grids + complex motion need more tuning. |
| C. Native Kotlin + Swift | Best OS integration and raw speed | Two apps to build and maintain; ~2× effort, slower launch. |

**Founder picked A (Flutter).**

AI provider approaches considered: fully on-device (free, private, but smart features only on high-end phones), fully cloud (smart everywhere, costs money, privacy trade-off), **hybrid** ✅ *chosen* — on-device first for everything that can be done offline, cloud AI (opt-in) for classification/cards.

## 7. Decisions made with the founder

- Problem, audience and features as described in §1–2.
- **Both Android and iOS.**
- **Publish for others**, with Free and Pro plans.
- **Cloud AI is acceptable, opt-in**, disclosed in the privacy policy.
- **Flutter.**
- **Existing screenshots** must be importable (backlog).
- **Videos later** (v2 screen recordings, v3 saved videos with audio).
- **GitHub repos / tools / websites** are a first-class type.
- **UI motion direction** from 60fps.design research (§11) accepted.

## 8. Architecture overview

```
 ┌──────────── Phone (Flutter app) ─────────────────────────────┐
 │ Ingest ─▶ Pass 1 (on-device) ─▶ Local DB ◀─ Search UI         │
 │   │        OCR + layout boxes      SQLite FTS5 + vectors      │
 │   │        clutter filter          cards, rules, settings     │
 │   │        rules classifier                                   │
 │   └──────▶ Pass 2 queue (opt-in) ──HTTPS──┐                    │
 │            Notification rules engine ◀────┼── results          │
 └───────────────────────────────────────────┼──────────────────┘
                                             ▼
                     ┌──── Thin backend (serverless) ────┐
                     │ Cloudflare Workers: auth check,    │
                     │ quota, forward image → Claude API  │
                     │ (Haiku 5.5; Batch API for backlog) │
                     │ Supabase: accounts, usage counters │
                     │ RevenueCat: subscription status    │
                     └────────────────────────────────────┘
```

**Local-first principle:** the library, search index and rules live on the device. The backend never stores screenshots; it forwards the image to the AI provider and returns structured JSON. (Retention at the AI provider follows that provider's policy — to be stated in the privacy policy.)

### 8.1 Client stack (Flutter)

- **State/DB:** SQLite via `drift` with **FTS5** for full-text search; a vector extension (e.g. `sqlite-vec`) or a simple on-device vector index for semantic search. *(Exact packages are the builder's call.)*
- **OCR (on-device, free):** Google ML Kit Text Recognition (Android), Apple Vision `VNRecognizeTextRequest` (iOS) — via platform channels / existing plugins. OCR must return **text with bounding boxes** (needed for clutter filtering and highlight-in-image).
- **Embeddings for semantic search:** on-device small text-embedding model (TFLite/Core ML) so search-by-meaning works offline and costs nothing. Embed the card summary + key fields + cleaned OCR text.
- **Background work:** Android `ContentObserver` on MediaStore screenshots + `WorkManager`; iOS `BGAppRefreshTask`/`BGProcessingTask`, **Share Extension**, and an **App Intent** usable from Shortcuts/Back Tap.
- **Notifications:** local notifications scheduled on-device by the rules engine.
- **Images:** generate and cache thumbnails; lists render thumbnails only.

### 8.2 Backend

- **Cloudflare Workers** endpoint `POST /classify` (single image) and `POST /classify-batch` (backlog). Validates the user's session token, checks plan quota, downsizes/forwards to Claude, returns the card JSON.
- **AI model:** **Claude Haiku 5.5** (`claude-haiku-5-5`, $0.10 / $0.50 per 1M tokens in/out) with **structured outputs** (`output_config.format` JSON schema) so the response is always a valid card. **Message Batches API (50% off)** for backlog imports. Estimated ~$0.0004 per screenshot standard, ~$0.0002 batched.
- **Supabase:** auth (email / Apple / Google sign-in), per-user usage counters. No screenshot storage.
- **RevenueCat:** subscription status for both stores, read by app and Worker.

## 9. Processing pipeline

### 9.1 Ingest
- **New screenshots:** auto-detected (Android background; iOS on open / background refresh / share sheet / Shortcut).
- **Backlog import:** first-run choice — *all*, *last 3/6/12 months*, or *chosen albums*. Resumable, survives app restarts.
- Deduplicate by perceptual hash.

### 9.2 Pass 1 — on-device (always, free, fast)
1. OCR with bounding boxes.
2. **Clutter filter:** drop text in the top status-bar band and bottom nav-bar band (device-relative heights); drop common UI-chrome words (Back, Share, Reply, Like, Download, Home, …) when they appear as short isolated labels; drop detected ad/promo banners (heuristics, e.g. "Sponsored", "Tap here", "% cashback").
3. **Rules classifier** → provisional type using patterns (currency + "Ref"/"Transaction" → receipt; `github.com/…` or "Star/Fork" → repo; chat bubble layout + timestamps → chat; date/time patterns → event; etc.).
4. Extract obvious entities with regex: URLs, emails, phone numbers, amounts, dates, account-number-like strings, `npm install …`-style commands.
5. Write to DB + FTS index + embedding → **screenshot is searchable within seconds**.

### 9.3 Pass 2 — cloud AI (opt-in)
- Input: the image (downscaled) + cleaned OCR text.
- Output (JSON schema): `type`, `title` (one line), `summary`, `fields` (type-specific, §10), `tags[]`, `dates[]` (ISO, with what they refer to), `links[]`, `is_sensitive` flag, `confidence`.
- **Hybrid routing:** offline-only users never reach Pass 2. For opted-in users, Pass 2 runs on every new screenshot within quota; **backlog** goes through the Batch API, by default **only on Wi-Fi + charging** (user can override).
- **Resource enrichment (🔗 type):** if a repo/tool/site is detected but the URL is cut off, the backend resolves it (e.g. GitHub search API for `owner/repo`) and optionally fetches live description/stars. *(Builder: rate-limit and cache.)*
- On failure/timeout: card stays at Pass 1 quality; retry later with backoff.

### 9.4 Performance budgets
- New screenshot visible in app: **< 1 s** after detection.
- Searchable (Pass 1 complete): **< 3 s** per screenshot on a mid-range phone.
- Search results: **< 50 ms** for keyword, **< 150 ms** for semantic, on a 10,000-item library.
- Scrolling: no dropped frames at 60fps (120fps on capable devices).
- Backlog OCR throughput: target ≥ 5 screenshots/sec on mid-range Android while app is foreground.

## 10. Screenshot types (v1)

| Type | Fields extracted |
|---|---|
| 🧾 Payment / Receipt | amount, currency, sender, recipient, bank/app, reference, date, status |
| 💬 Chat | app, people, key message(s), any date/agreement |
| 🛍️ Product | item, price, store, link |
| 📅 Event / Ticket | name, date, time, venue, booking ref |
| 📚 Study / Notes | topic, key points |
| 💼 Job post | role, company, deadline, how to apply, link |
| 🔢 Contact / Info | phone numbers, emails, addresses, account numbers |
| 🔗 Resource — GitHub repo | owner/name, URL, description, language, stars, license |
| 🔗 Resource — Tool / App / Website | name, what it does, URL, free/paid |
| 🔗 Resource — Library / Package | name, install command, purpose |
| 💻 Code / Error | language, code or error text, source |
| 😂 Meme / Other | short description only |

Users can **re-type** a card manually and add a **"why I saved this" note** (optional quick prompt after a screenshot, off by default).

## 11. Notification rules

A rule = **which screenshots** × **when** × **how often**.

- **Which:** all · by type(s) · contains a keyword · has a detected date · sensitive only / exclude sensitive.
- **When:** immediately after processing · after N hours · on the detected date (with lead time) · in a daily/weekly digest at a chosen time.
- **How often:** once · repeat until opened (max N times).

**Default rules (shipped on):** daily digest at 8pm; "date detected → offer reminder"; "receipts → notify immediately". Users can edit/delete.

**Backlog rule:** import never triggers per-item notifications. It produces **one completion summary** ("Found 214 receipts, 37 repos & tools, 12 upcoming dates…"), and only **future** dates found in old screenshots are offered as reminders. Optional **"Rediscover"** digest (off by default).

## 12. Screens & UI

1. **Onboarding** — value-prop animation (raw screenshot → clean card), permission requests (photos, notifications) with a live notification preview, AI opt-in explained in plain language, backlog import choice.
2. **Home feed** — cards (not a photo grid) with type icon, one-line title, key field, time; type filter chips at top; new items show shimmer until Pass 2 completes.
3. **Search** — pull-down-anywhere or tap; results as-you-type; matched detail highlighted in the card *and* on the image (using OCR boxes).
4. **Card detail** — full screenshot (pinch-zoom), extracted fields as tappable chips (tap = copy / open link / call / add to calendar), summary, note, re-type, delete.
5. **Resources library** — all 🔗 items as a bookmark list, filterable by tag.
6. **Rules** — list of rules with toggles; rule editor; time picker.
7. **Import / processing** — progress, counts per type, pause/resume, Wi-Fi/charging toggle.
8. **Cleanup** — duplicates, blurry, expired (past events, OTPs, memes); bulk delete.
9. **Paywall / account / settings** — plans, privacy & AI toggle, offline-only mode, export/delete my data.

### 12.1 Motion system (from 60fps.design research)

House style: **spring physics everywhere** (slight overshoot, quick settle); motion never blocks input.

| Moment | Pattern | Reference |
|---|---|---|
| Backlog import | Screenshots float up and fly into type bubbles whose counters tick up | finma-transactions-sorting-onboarding-animation; pool-importing-screenshots-animation |
| Explaining the AI (onboarding) | Raw screenshot passes through a "reading" divider and emerges as a clean card | finma-auto-categorize-transactions-onboarding-animation |
| Card processing | Shimmer sweep over placeholder → fields fade in | family-stealth-mode-shimmer-effect-interaction |
| Open card | Spring morph list → full screen; swipe down returns to exact position | pool-grid-to-screenshot-morph-interaction; days-event-card-morph |
| Search | Pull down to search; sheet + keyboard arrive together, tight spring | bear-pull-down-to-search-interaction; amie-search-sheet |
| Search placeholder | Cycling real examples | recollect-logo-morph-to-features-animation |
| Card swipe actions | Right = remind, left = archive; colored reveal, list reflows | clear-swipe-right-to-check-interaction |
| Copy detail | Springy toast "Copied" | telegram-copy-link-toast |
| Notification permission | Live notification preview springs into phone frame | runmo-enable-notifications-nudge-animation |
| Reminder prompt | Bottom sheet, buttons stagger in | supersonic-set-reminder-sheet |
| Rule time picker | Drag along a day curve | lookup-notification-time-curve-picker |
| Paywall | Small sheet expands to full page; plan accordion | recollect-pro-bottom-sheet-to-page-interaction; joi-pricing-plan-accordion-scale-interaction |
| Empty state | Staggered friendly text + arrow | riveo-projects-empty-state |
| Background progress | Wiggly circular progress | google-photos-wiggly-circular-progress |

(All references at `https://60fps.design/shots/<slug>`.) These are **motion references, not looks to copy** — the app's visual identity is its own.

**Mascot / signature shape:** *my call, optional* — a small character or shape used in import, empty states and loaders, for memorability. Builder may ship v1 without it; design system should leave room for it.

Haptics on swipe thresholds, copy, and reminder set. Respect "reduce motion" accessibility setting (fall back to fades).

## 13. Plans & pricing (proposal)

| | Free | Pro (~$2–3/month or yearly) |
|---|---|---|
| On-device OCR + keyword & semantic search | Unlimited | Unlimited |
| Notification rules | Basic (3 rules) | Unlimited |
| AI cards (Pass 2) | ~100 / month | Unlimited (fair use) |
| Backlog AI processing | Last 30 days | Full history |
| Resource link resolution | ✓ | ✓ |
| Video support (v2/v3) | — | ✓ |

Cost check: a heavy user at 1,000 screenshots/month ≈ $0.40 AI cost → healthy margin at $2–3. Exact numbers and regional pricing are open (§15).

## 14. Privacy & security

- AI opt-in during onboarding and changeable anytime; offline-only mode fully functional.
- Images sent over TLS to our Worker → AI provider; **not stored** by our backend; no logging of image content.
- Library stored on-device; DB encrypted at rest using platform keystore (*builder's call on mechanism*).
- `is_sensitive` cards (bank, IDs) can be hidden behind biometric lock (Pro or Free — open, §15).
- "Delete all my data" and "Export my data" in settings.
- Privacy policy written before launch describing exactly the above.

## 14a. Calls made by the designer (not decided by the founder — open to correction)

- **Storage:** the app does **not** duplicate full images from the photo library. It stores a reference (asset ID / MediaStore URI), a thumbnail, OCR text + boxes, and the card. Share-sheet / Shortcut imports arrive as files and **are** copied into app storage. If the original photo disappears, the card stays (marked "original deleted") with its thumbnail.
- **Delete:** deleting a card removes the card only. The Cleanup screen additionally offers "also delete from Photos", which uses the system delete-confirmation flow (Android `MediaStore.createDeleteRequest`, iOS `PHAssetChangeRequest`) — requested only at that moment.
- **Accounts:** none required for offline-only use (anonymous). **Sign-in (Apple / Google one-tap) is required to enable cloud AI**, so the free AI quota is tied to an account and can't be farmed by reinstalling. RevenueCat uses the signed-in user ID; anonymous purchases are aliased on sign-in.
- **Sensitive screenshots:** Pass 1 runs an **on-device sensitivity check before upload**. Screenshots that look like OTP/verification codes, full card numbers/CVV, passwords, or ID documents are **kept on the phone by default** (setting: "Keep highly sensitive screenshots on this phone", default ON). Ordinary payment receipts are not in this category and are processed normally.
- **Minimum OS:** iOS 16+ (App Intents), Android 8.0 (API 26)+, handling Android 13/14 photo-permission changes. **Reference mid-range devices** for performance budgets: iPhone 12 and a ~2024 mid-range Android (Galaxy A35-class). On devices below that, semantic search may fall back to keyword-only.
- **Default rules do not count** toward the Free plan's rule limit.

## 15. Open items (founder to decide later; not blocking v1 build)

- Final app name and branding.
- Final price points and regional pricing.
- Whether biometric lock is Free or Pro.
- Whether cross-device sync/backup comes in v2.

## 16. Phases

- **v1 (this design):** screenshots on Android + iOS; backlog import; Pass 1 + Pass 2; types in §10; search; rules; resources library; cleanup; Free/Pro; motion system.
- **v2:** screen recordings — key-frame extraction on scene change, OCR per frame, dedupe, timestamped cards, "jump to moment" in search.
- **v3:** saved videos/reels with speech-to-text (on-device Whisper or opt-in cloud), chaptered summaries; heavy processing on Wi-Fi + charging.

## 17. Left to the builder

- Exact Flutter packages (DB, vector index, notifications, background tasks, image hashing).
- Clutter-filter heuristics tuning and the rules-classifier patterns.
- Prompt and JSON schema wording for Pass 2 (must match §9.3 / §10 fields).
- Embedding model choice and size (must run on mid-range phones).
- Backend API shape details, auth token flow, quota enforcement mechanics.
- Test strategy (unit tests for pipeline, golden tests for UI, integration tests on real devices).
- Visual design system (colors, type, iconography) within the motion system in §12.1.
