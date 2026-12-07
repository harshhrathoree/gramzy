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

## Phase 2 ready for review

- Replaced the demo list with a versioned, commercially redistributable [14,466-word lexicon](DICTIONARY.md) and 1,753 eligible six-letter rack signatures.
- Added seeded rack generation, framework-independent validation and scoring, timestamped match transitions, and focused rule tests.
- Connected the practice arena to the engine and added countdown and expiry cues, per-action audio, persistent mute and practice best, and post-round word review.
- Passed ESLint, strict TypeScript, nine engine tests, and the Next.js static export build. Chrome completed a round offline at 320, 390, and 1440 px, including invalid and duplicate feedback, expiry, replay, and preference persistence. The homepage loaded without the dictionary.
- A local Node microbenchmark measured 100,000 mixed validations in 31 ms and 1,000 rack generations in 83 ms. These figures measure isolated engine calls, without browser rendering or audio.
- Solo practice has no opponent. Phase 3 matchmaking and opponent results require separate approval. No deployment or DNS changes were made.
