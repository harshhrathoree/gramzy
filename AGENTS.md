# Gramzy engineering instructions

- Work on one approved milestone at a time. Build the frontend first and obtain explicit approval before backend implementation or major architectural changes.
- Read the relevant project docs before changing behavior. Ask before changing approved requirements. Keep product rules in [PRODUCT.md](docs/PRODUCT.md) and update [PROGRESS.md](docs/PROGRESS.md) at milestone handoffs.
- Inspect only relevant files, reuse existing code, and preserve unrelated changes. Prefer strict TypeScript, simple implementations, and justified dependencies.
- Preserve Cloudflare Workers compatibility. Discuss any need for infrastructure outside the agreed stack before introducing it.
- Validate external input, protect credentials, and account for concurrency and retries where state changes. Clearly label mock data and simulations.
- Favor accessible, mobile-first interactions and a distinctive game aesthetic. Get visual direction approved before implementing it and verify important UI changes with browser screenshots.
- Run focused checks and report only what was verified. Explain significant technical decisions and tradeoffs.
- Obtain explicit approval before committing, pushing, deploying, provisioning cloud resources, modifying DNS, deleting important files, or resetting databases.
- The project owner has given standing approval to deploy verified Gramzy fixes to the existing Cloudflare production deployment at `gramzy.online`. No separate deployment approval is needed for those fixes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
