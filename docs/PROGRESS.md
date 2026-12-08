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
