# Proposed architecture

The frontend is a static Next.js App Router export. The approved guest multiplayer slice adds a Worker WebSocket endpoint and one Durable Object. The remaining backend services are proposals.

## Frontend

Use the Next.js App Router with React, strict TypeScript, and Tailwind CSS. The public entry and route metadata are Server Components evaluated at build time. The arena is a Client Component for state, keyboard input, Web Animations, and Web Audio. Keep configuration and reusable game operations in framework-independent TypeScript. Adopt Zustand only if shared client state warrants it.

Guest matches use a versioned [lexicon](DICTIONARY.md) and generated rack signatures. The homepage only imports the shared configuration. The authoritative match engine uses a Set for expected constant-time membership checks. Rack generation uses a seeded shuffle and a precomputed quality table. Missed words are calculated once after expiry by enumerating the permutations of the six tiles and looking each up locally.

The framework-independent match functions advance idle → ready → countdown → playing → finished from supplied timestamps and enforce the deadline before awarding points. The client owns the clock, preferences, audio, and animations. Each tile has an independent ID, and each accepted word is keyed by its normalized spelling. Future online matches can use the same validation functions and dictionary version inside a Durable Object, supplying a server-owned rack, clock, and match state.

## Guest multiplayer

`/play/` uses a same-origin WebSocket at `/api/guest-match`. The Worker routes socket upgrades to one Durable Object for the guest preview. The object orders eligible search requests by server arrival, matches the first two, and keeps an unmatched request's original 22-second deadline. Timeout is evaluated before a new entrant can take an expired ticket. A connected guest can have one ticket or one active match. Cancel or disconnect removes a waiting ticket.

The object owns the shared rack, start time, deadline, dictionary, and both score ledgers. A live snapshot includes the recipient’s own word ledger, rack, clock, and rival display identity. The rival receives only the generic accepted-word event. Full results are generated at or after the authoritative deadline. The browser saves the server-issued capability in tab storage and, during an active round, saves an expiring copy in browser storage so reopening Gramzy in the same profile can resume the seat. The capability stays out of URLs and opponent messages. A resumed connection takes over the seat from its previous tab. Finished matches are retained for two minutes to allow a short reconnect; they are not permanent match history.

The Worker uses hibernatable WebSockets, persists the queue and private ledgers in the Durable Object’s SQLite-backed storage, and uses alarms for search timeouts, computer actions, result reveal, and retention. Server-created bot moves have fixed scheduled timestamps before the deadline. A late alarm may process a previously scheduled move but never accepts a new player submission after expiry. This preview uses a single coordination object and shared state snapshot. Queue sharding, per-match objects, accounts, ratings, and production load validation remain future work.

See the [load test results](LOAD-TEST.md) for measured concurrency and the path to 5,000 players.

To test locally, run `npm run build` and `npm run preview:cloudflare`, then open `http://localhost:8787/play/` in independent tabs or browser profiles. Next.js dev alone serves the frontend and does not run the Worker. Cloudflare redirects old `/online/` links to `/play/`. The lobby shows a spinner while the Worker owns the search deadline.

## Private friend rooms

`/play/friends/` creates an unlisted room. Invite URLs carry only a random room ID. The Worker routes same-origin sockets at `/api/friend-room` to one SQLite-backed `FriendRoom` Durable Object per ID. The room keeps the host and seat credentials server-side. Each browser receives only its own seat credential, and the server uses it to check host-only start and resume a disconnected player. The public queue uses its existing binding and protocol.

A room accepts up to six players, starts only on a request from its connected host with at least two connected players, and accepts reconnects from assigned seats after it starts. The lobby expires after 30 minutes. The server sends players the common rack and deadline and their own ledger. Rival activity packets carry no player, word, or point details. Room alarms reveal all standings at the deadline and close the room two minutes later.

## Static export and discovery

`next build` writes pre-rendered HTML and framework assets to `out/`. The public page includes instructions, canonical and social metadata, WebSite and WebApplication JSON-LD, and the only sitemap entry. The guest match route sends a robots `noindex` meta directive. Crawlers can fetch that directive through the rules in `robots.txt`.

Cloudflare maps directory-style URLs to exported index files and uses the exported 404 for unmatched paths. Keep request-time SSR, Server Actions, and dynamic Route Handlers out of the static deployment. Additional backend services require separate approval.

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
