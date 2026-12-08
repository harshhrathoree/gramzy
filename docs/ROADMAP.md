# Gramzy roadmap

Approve each milestone before implementation. Complete the frontend milestones before starting backend implementation, which requires explicit approval.

| Milestone | Scope and exit criteria | Status |
| --- | --- | --- |
| 0. Project foundation | Document requirements, design constraints, architecture, milestones, and repository conventions. | Complete |
| 1. Frontend and visual direction | Ship the approved tactile arena, interactive demo, indexable Next.js entry page, and Cloudflare static export configuration. | Approved |
| 2. Local gameplay | Replace the demo validator with a versioned offline lexicon and a shared game engine. Verify solo practice, scoring, duplicate handling, the deadline, and results. | Approved |
| 3. Matchmaking simulation | Built the computer rival, generic activity events, and head-to-head results. The guest queue superseded the simulation lobby. | Superseded by guest play |
| 4. Authentication and persistence | Add Google sign-in, sessions, and unique case-insensitive public usernames using the approved Cloudflare backend. Verify account and username handling. | Planned |
| 5. Real-time multiplayer | Guest-only FIFO matchmaking and server-authoritative matches are implemented ahead of login. Expand to authenticated production play, sharding, and operational validation in a later milestone. | Guest slice in review |
| 6. Player records and rankings | Add profiles, match history, separate human and computer statistics, rematches, competitive ratings, and global and weekly leaderboards. Verify ranking eligibility and retry safety. | Planned |
| 7. Deployment | Verify staging, production bindings, static assets, authentication configuration, and operational checks. Obtain explicit approval before provisioning, deployment, or DNS changes for `gramzy.online`. | Planned |
| Private friend matches | Shareable invite links, host-controlled starts, and final standings for two to six players in an isolated room. | Implemented |
