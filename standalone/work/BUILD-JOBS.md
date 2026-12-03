# Isolated builds in AIGZT

Settings → Isolated build tasks uses the existing GitHub Actions workflow on public repository slq520168-creator/aigzt. This is the fixed AIGZT main build only, not a general-purpose terminal, scanner, write bot, or deployment tool. The workflow builds tracked sources in a pinned Docker image, with no network, no privileges, no GitHub credential, read-only source, and a private temporary filesystem.

- Import an actual run from this workflow with its GitHub run ID or link. The site checks its repo/workflow identity and records the actual build status and result. A successful isolated build requires a successful offline job **and** its named isolation/build step.
- To submit, use a user-controlled fine-grained GitHub token selected for this public repository with **Actions: write** only. The site sends it once to the exact GitHub dispatch endpoint, with explicit user approval. It does not store the token or reuse it for refreshes. Do not provide a GitHub password or a general account token.
- If delivery to GitHub is uncertain, refresh the saved receipt. Never automatically replay the dispatch or infer success from a queued/requested result. Refreshes are on demand; no periodic polling.
- Stored job summaries are scoped to the signed-in AIGZT owner. Public GitHub run metadata is used without a credential for import/refresh. No raw logs, command inputs, patches, or private repository data are collected by this route.
- You.com calls, add/probe and recheck stay paused after the production upstream returned 402. Removal still works. There is no paid fallback and no guessed reset time.
