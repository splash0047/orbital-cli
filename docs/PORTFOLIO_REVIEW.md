# Portfolio reliability review — 9 December 2026

## Changes
- Replace the syntactically invalid token helper with one shared token implementation used by login and existing callers.
- Write credentials atomically through a unique temporary file with owner-only permissions on POSIX; clean up failed writes.
- Reject malformed credentials and treat missing/invalid expiration dates as expired.
- Remove raw access-token output from the device authorization flow.
- Add dependency-free token regression tests and CI with JavaScript syntax checks.

## Validation
`npm test` from `server`: **3 passed**. All `server/src` JavaScript files pass
`node --check`. Tests use a temporary `ORBITAL_CONFIG_DIR` and synthetic tokens;
no real account token was accessed. OAuth/Prisma/Gemini flows and client build
were not tested against live services. File mode checks are POSIX-specific.

## Portfolio wording and remaining work
“Built a Node.js AI CLI with device-flow authentication, a Next.js authorization
interface and Gemini chat integration.”
The supplied resume instead describes GitHub repository creation/scaffolding and
a 70% setup-time reduction; this review found no basis to claim that benchmark.
Complete device-code expiry/network retry handling, remove direct database
coupling from CLI identity lookup, test authorization end-to-end, and review tool
execution permissions before presenting this as a production developer tool.
