# Proposed architecture

The frontend is a static Next.js App Router export. The backend architecture below remains proposed and requires explicit approval before implementation.

## Frontend

Use the Next.js App Router with React, strict TypeScript, and Tailwind CSS. The public entry and route metadata are Server Components evaluated at build time. The arena is a Client Component for state, keyboard input, Web Animations, and Web Audio. Keep configuration and reusable game operations in framework-independent TypeScript. Adopt Zustand only if shared client state warrants it.

Local practice uses a versioned [offline lexicon](DICTIONARY.md) and generated rack signatures. The homepage only imports the shared configuration. The game route loads the lexicon into one Set for expected constant-time membership checks. Rack generation uses a seeded shuffle and a precomputed quality table. Missed words are calculated once after expiry by enumerating the permutations of the six tiles and looking each up locally.

The framework-independent match functions advance idle → ready → countdown → playing → finished from supplied timestamps and enforce the deadline before awarding points. The client owns the clock, preferences, audio, and animations. Each tile has an independent ID, and each accepted word is keyed by its normalized spelling. Future online matches can use the same validation functions and dictionary version inside a Durable Object, supplying a server-owned rack, clock, and match state.

## Static export and discovery

`next build` writes pre-rendered HTML and framework assets to `out/`. The public page includes instructions, canonical and social metadata, WebSite and WebApplication JSON-LD, and the only sitemap entry. The practice route sends a robots `noindex` meta directive. Crawlers can fetch that directive through the rules in `robots.txt`.

Cloudflare maps directory-style URLs to exported index files and uses the exported 404 for unmatched paths. Keep request-time SSR, Server Actions, and dynamic Route Handlers out of the static deployment. Backend services require separate approval.

## Cloudflare services

| Component | Proposed responsibility |
| --- | --- |
| Workers Static Assets | Serve `out/` with trailing-slash HTML routing and the exported 404. The intended production domain is `gramzy.online`. |
| Cloudflare Workers with Hono | Handle HTTP APIs, session and authorization checks, and routing to match services |
| Durable Objects | Coordinate matchmaking and own authoritative state for each live match |
| WebSockets | Carry per-player match events and reconnect snapshots |
| Cloudflare D1 with Drizzle ORM | Persist accounts, sessions, usernames, finalized results, match history, and ranking data |
| Google OAuth / OpenID Connect | Authenticate players through a Worker-managed sign-in flow |
| Wrangler | Configure local development, bindings, migrations, and approved deployments |

Keep production code compatible with the Workers runtime. Discuss any proposed addition of a continuously running Node.js server, Redis, PostgreSQL, or other external infrastructure before adopting it.

## Match lifecycle and data visibility

A matchmaking coordinator pairs available human players and resolves the timeout race so each search receives one assignment. The match object sets a shared rack and authoritative start and end times. It checks submissions against the deadline, player identity, dictionary, tile availability, and that player’s accepted words. The client renders the countdown from the provided deadline. A delayed timer callback must never extend the submission window.

Use explicit per-recipient payloads. During a match, send the player their own accepted-word results and shared match metadata. For an accepted rival word, send only a generic activity event without word or score fields. Apply the same visibility rules to initial state, reconnects, and any match API. Once the match closes, send both players’ complete statistics and the result.

Persist finalized matches idempotently using the match identifier so retries cannot duplicate match history or rating updates. Enforce case-insensitive username uniqueness at the database level. Only finalized, eligible human-versus-human matches feed competitive ratings and leaderboards.
