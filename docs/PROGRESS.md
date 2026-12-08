# Gramzy progress

## Milestone 0 complete

- Recorded the finalized Gramzy brand and owned production domain, `gramzy.online`.
- Documented the rules, competitive suspense, mobile layout, proposed Cloudflare architecture, and roadmap.
- Added repository instructions and development ignore rules.

## Phase 1 approved

- Applied the approved premium tactile board direction and finalized the six-tile rule throughout the product and implementation.
- Migrated the existing Vite arena, tactile styles, local font assets, icon, and deterministic demo data to the Next.js App Router. Removed Vite and React Router from the frontend.
- Added a pre-rendered public entry page, canonical and sharing metadata, WebSite and WebApplication structured data, robots, sitemap, and application icons. The local demo is excluded from indexing.
- Built the interactive arena with fixed sockets, independent tile identities, keyboard shortcuts, available-only shuffle, a local timer, and a single simulated rival notification.
- Configured Wrangler to serve the Next.js export in `out/` with directory-style routing and a real 404.
- The reference directory is still empty. The arena follows the approved tactile board concept and written layout requirements.
- Verified lint, strict TypeScript, production static export, SEO output, and local browser interactions. Checked Chrome screenshots at 320, 375, 390, 430, 768, and 1440 px.

## Phase 2 approved

- Replaced the demo list with a versioned, commercially redistributable [14,466-word lexicon](DICTIONARY.md) and 1,753 eligible six-letter rack signatures.
- Added seeded rack generation, framework-independent validation and scoring, timestamped match transitions, and focused rule tests.
- Connected the practice arena to the engine and added countdown and expiry cues, per-action audio, persistent mute and practice best, and post-round word review.
- Passed ESLint, strict TypeScript, nine engine tests, and the Next.js static export build. Chrome completed a round offline at 320, 390, and 1440 px, including invalid and duplicate feedback, expiry, replay, and preference persistence. The homepage loaded without the dictionary.
- A local Node microbenchmark measured 100,000 mixed validations in 31 ms and 1,000 rack generations in 83 ms. These figures measure isolated engine calls, without browser rendering or audio.
- Published the approved local engine to GitHub in commit `76b250b`.

## Phase 3 ready for review

- Added a labelled local lobby, cancellable ten-second search, computer introduction, and rematch flow.
- Built a seeded rival using the shared rack, clock, dictionary, and scoring. During play the arena receives only the rival’s identity and generic activity.
- Added a staged head-to-head reveal, audio cues, word review, and browser-local computer records. Solo practice remains available.
- Passed 14 engine tests, ESLint, TypeScript, and the Next.js static export build. Verified cancellation, assignment, countdown, generic activity expiry, victory, defeat, draw, rematch, records, route cleanup, and solo practice in Chrome. Inspected the 390 px and 1440 px renders.

## Guest multiplayer preview ready for review

- Added `/online/` with an authoritative FIFO queue, guest versus guest games, and a computer fallback after ten seconds. The earlier solo and local computer modes were still available at this milestone.
- Verified with independent Chrome sessions through local Wrangler that two arrivals pair on one rack and deadline. A third guest waited and paired with a fourth in one run, and received Hazel at timeout in another.
- Verified WebSocket packets for generic live rival activity, recipient-only reconnect state, and both final ledgers released after the deadline. An actual guest submission determined the result.
- Passed 18 tests, ESLint, both TypeScript configurations, and the static export build. This guest-only slice has no accounts, ratings, or production deployment.

## Guest play and homepage refresh

- Made the guest queue the only play flow. Removed the solo practice and local simulation routes.
- Replaced the search timer with a reduced-motion-aware spinner and changed the authoritative fallback to 12 seconds.
- Rebuilt the public homepage around a tactile rack example, clear match entry, short rules, and the scoring table.
- Verified the one-click homepage entry, retired routes returning 404, the responsive homepage at 320, 390, and 1440 px, and the 12-second fallback with three independent Chrome guest sessions. All 16 current tests, lint, both TypeScript checks, and the static export passed.

## Vertical homepage and light match theme

- Centered the homepage around a replayable sample that rearranges the six tiles into STREAM and reveals its score.
- Applied the same ivory background to the guest lobby, matchmaking, active arena, and results. Forest green anchors actions and text, and gold still identifies playable tiles.
- The demo resolves to its final state when reduced motion is enabled.
- Verified replay, reduced motion, and responsive layout in Chrome, then played a full guest round to check the light search, arena, and results screens. All 16 tests, ESLint, TypeScript, and the static build passed.

## Homepage and game contrast refinement

- Removed homepage divider rules and condensed the how-to-play and scoring reference.
- Removed desktop arena side rails, matched construction sockets to the warm-ivory reference, brightened the score surface, and increased matchmaking spinner contrast.
- Visually checked the desktop homepage and active match in Chrome. ESLint, both TypeScript checks, and the static production export passed.

## Homepage guide and display names

- Grouped the concise game rules and scoring table into one centered homepage panel and removed the footer.
- Replaced generic guest labels with stable playful display names assigned by the matchmaking Worker.
- Matched gameplay sockets to the ivory reference and added coverage for stable generated names.
- Verified the centered panel at desktop and mobile sizes, then confirmed the warm sockets and computer match in a 390 px browser round. All 17 tests, ESLint, both TypeScript checks, and the static production export passed.

## Cloudflare production deployment

- Activated the Cloudflare zone after the registrar delegated `gramzy.online` to `bruce.ns.cloudflare.com` and `pola.ns.cloudflare.com`.
- Deployed Worker `gramzy` with Workers Static Assets and the guest matchmaking Durable Object. The apex custom domain is configured in `wrangler.jsonc`; `workers_dev` is disabled.
- Cloudflare deployment version: `130dee5d-7d28-4507-8a30-e62aa970a602`.
- Confirmed the homepage, `/online/`, and `robots.txt` return HTTP 200 through Cloudflare. The matchmaking endpoint accepts a same-origin WebSocket upgrade with HTTP 101.
- Public resolvers now return Cloudflare addresses. This machine’s resolver still reached Hostinger’s parked page during verification, indicating its local DNS cache has not refreshed yet.

## Match entry and browser resume

- Open matchmaking on the search view and check for an existing round before sending a new queue request.
- Resume an active match after reopening the site in the same browser profile, using the original server deadline, rack, and accepted words.
- Shorten the landing animation, tighten hero spacing, prefetch the match route, and defer the dictionary download until results.
- Verified the search transition and browser restart in Chrome using the local Cloudflare preview of the production export. ESLint, TypeScript, and the static build passed.
- Deployed Cloudflare version `b21f4197-b5a4-46c6-9ca1-d499989b49da`. Chrome verified that the live homepage opens directly into search and that reopening the site resumes the same rack with 57 seconds left. The live check used the public Cloudflare address to bypass this machine's cached parking response.

## Tile response and mobile rack placement

- Shortened tile motion, kept tap targets stable during movement, and raised the mobile rack above the bottom safe area.
- Let players start the next word immediately after submission. The server still owns validation and scoring.
- Verified rapid taps, acceptance, invalid and duplicate submissions, and the raised rack in the 390 px Chrome preview with validation replies delayed by 700 ms. ESLint, TypeScript, and the static build passed.
- Deployed Cloudflare version `b2e4db16-e615-4315-a60f-44856f55ff51` and confirmed the same interaction checks in a live match. The rack sat 38 px above the bottom of the 390 × 844 viewport.

## Rack controls and word feedback

- Moved Shuffle above Enter word, removed the redundant match label, and replaced inline submission messages with brief notifications above the rack. Rejected submissions leave the rack clear for the next word.
- Deployed Cloudflare version `3b7fbcff-1a84-47ce-a26c-9acdc8325320`. Verified Shuffle placement, popup dismissal, and accepted, invalid, and duplicate submissions in a live 390 px Chrome match with validation replies delayed by 700 ms.

## Homepage guide and concurrency check

- Removed the public scoring table and centered the remaining game guide. Deployed Cloudflare version `4604a70d-7030-4ec2-b906-02c8e386801c` and verified the live layout at 390 and 1440 px.
- Exercised the local Wrangler preview with simultaneous bursts of 20, 50, and 100 WebSocket clients. Each player submitted three distinct valid words in a human match. All 510 submissions were accepted across the successful runs. The 100-client tier was rerun after an export rebuild interrupted the first attempt. All 100 clients in the rerun received correct final results.
- At 20, 50, and 100 clients, p95 join-to-match latency was 26, 27, and 97 ms. P95 submission round-trip latency was 17, 36, and 56 ms. These are machine-local measurements for a single run at each tier and do not establish production capacity.

## Match search copy and capacity notes

- Removed the advance computer notice from the homepage and search screen. Hazel is identified as a computer once assigned.
- Deployed Cloudflare version `ede03630-403f-4e8d-ad7c-7a0cac9c439d`.
- Recorded the full measurements, test scope, and proposed route to 5,000 players in [LOAD-TEST.md](LOAD-TEST.md).

## Stable matchmaking search screen

- Removed the initial connection message from the normal search path. Connection errors can still appear without moving the spinner, heading, or cancel button.
- Deployed Cloudflare version `9cad0a61-37e7-4526-bce7-b21da251dfea`. Verified in Chrome that the heading and cancel button stayed fixed with WebSocket responses held until after the search rendered.

## Search and link sharing

- Improved the homepage title, description, and visible anagrams copy. The homepage and match route now share the same branded Open Graph and X card. The homepage remains the sole sitemap entry, and the match route remains excluded from indexing.
- Deployed Cloudflare version `06a929eb-8b9a-4d19-9f25-7281d88a5d27`. Verified canonical URLs, indexing directives, structured data, sitemap, preview tags and the 1200 × 630 PNG in the static export and over HTTPS using Facebook, WhatsApp, X, and Google crawler user-agent strings.

## Longer search and Meta preview check

- Extended the server’s matchmaking fallback to 22 seconds. All five queue tests passed, including assignment at the deadline. A live unmatched search assigned Hazel after about 22 seconds.
- Published a fresh 1200 × 630 JPEG at `/gramzy-preview.jpg` and added the explicit secure image URL to the Open Graph tags. A request using Meta’s documented crawler headers fetched both the homepage and the new image successfully.
- Deployed Cloudflare version `d5fd70f9-73f6-4a7f-885b-d734f8c7baa7`.

## Play URL

- Moved matchmaking, gameplay, and home-to-match resume to `/play/`. Old `/online` and `/online/` links redirect permanently and keep the search query.
- Deployed Cloudflare version `154c995d-159f-4ec7-8491-458b01cde0a4`. Verified the redirects and `/play/` canonical and noindex metadata over HTTPS.

## Private friend rooms

- Added Play with Friends, copyable invites, a live lobby for two to six players including the host, and host-only round start. Each room runs in its own Durable Object and all players get the same rack and 60-second deadline.
- A full six-player local round verified the room cap, rejected non-host starts and late joins, reconnects, hidden rival data, and all final result payloads. Logged tied scores placed both leaders first. Chrome verified the room lobby, invite copy, host refresh and standings. Public matchmaking, all 17 existing tests, lint, TypeScript and the static build passed.
- Deployed Cloudflare version `e8e55f67-4e25-4c0e-b6db-689baa9c4319`. Verified the live homepage entry, copyable invite, guest join, host refresh, and a shared rack in Chrome.
