# Zivlo demo: requirements checklist

Taken from the client chat of 17 Dec 2026. Every item marks how the demo covers it.
Prototype only: sample data, no real payments, uploads or accounts.

## Product
| Client said | In the demo |
|---|---|
| Two apps: "Zivlo: Movies & TV" (viewer) and "Zivlo Studios" (creators), on mobile and web | Viewer app and Creator Studio, both work on a phone browser and a laptop |
| Global films, Nigerian first, then USA/Hollywood, India, Asia | Home rows go in that order, and the featured film is Nigerian |
| Cheap but cinema quality | Cinematic dark design and a widescreen player with a quality picker (Auto, 1080p, 720p, 480p data saver) |
| Viewers can comment, but names and profiles are hidden | Comments post as "Anonymous viewer" |
| New users watch 15–20 minutes free, then a plan pop-up | Free preview stops at 20:00 and the plans pop up inside the player (a "jump to 19:50" button saves waiting) |

## Plans and ads
| Plan | Price | Ads |
|---|---|---|
| Starter (new users, first month) | ₦800 | Intro ad plus a mid-roll ad, unlimited viewing |
| Basic | ₦1,500 / $3.99 global | One 15-second ad before the film, then nothing until the end |
| Premium | ₦8,000 (client said 8,000–10,000) | No ads on videos |
| All plans | | Sponsored banner on the homepage (premium too) |

- The client hasn't set dollar prices for Starter and Premium. The demo uses $1.99 and $7.99, which Tigo approved. Confirm them with the client.
- Subscriptions go through Google Play / App Store only. The store keeps 15–30%, and the admin view shows that cut.
- The client hoped for same-day money. Apple and Google pay out monthly, about 30–45 days after the month ends. The admin view says this so it can be raised with him.

## Creator Studio
- Upload a film with a signed rights agreement (anti-piracy). It stays "In review" until admin approves.
- Analytics and revenue that update automatically (live-ticking numbers, charts, earnings formula).
- Verification stage 1, required before upload: a photo of a passport or driver's license, reviewed by admin. No biometrics for now.
- Verification stage 2, required before the first withdrawal: bank account plus tax ID, and the account name must match the verified legal name. "Withdraw" stays locked until then.

## Admin (owner / CEO)
- Approves every film before it goes public. An approved film shows up on the viewer homepage.
- Approves creator IDs and payout details.
- CEO analytics: subscribers by plan and region, gross revenue, store fees, creator pool, net.
- Team roles: CEO, compliance reviewer, finance.
- Edit the homepage sponsor banner.

## My calls (not from the client)
- Fictional film titles. Posters and banners are built from 11 Unsplash photos Tigo supplied (`tools/photos/`). Several films reuse a photo with a different crop and colour grade. `tools/specs.json` sets each film's photo, crop and grade. Photographer names still need to be added to the credits. Swap in the client's real posters file by file when they exist.
- The look follows cinejoy.pk's layout (full-screen hero carousel, frosted pill nav, Top 10 with outlined numbers, poster rails). Only the layout is borrowed: no Cinejoy branding or assets.
- The player plays an animated stand-in scene, not a real film.
- Creator pool shown as 50% of net subscription revenue, as an example to agree on.
- A "Viewing as" switch at the top shows each plan's ad behaviour in seconds.
