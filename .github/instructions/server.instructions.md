---
applyTo: "apps/server/**,packages/**"
---

# Server and package rules

- Node runs the TypeScript files directly, with no build step. Import with the `.ts` extension;
  no enums, namespaces or constructor parameter properties.
- API routes live under `/api`. Request and response schemas live in `packages/shared`.
- All settings come from environment variables through `src/config.ts`, with defaults that suit self-hosting.
- The client and the worker talk only through the database, so they can run separately.
- Every query filters by owner.
- Start programs with `execFile` or `spawn` and an argument list, never a shell string. Put `--`
  before user-supplied values.
- Build file paths from ids the server created, never from user input.
- `packages/db/src/sqlite.ts` and `postgres.ts` change together. There is one migration until
  the first release, made anew on every change. After that, never edit a released migration.
- Keep downloads in a temporary folder and delete them once stored, also when it fails.
- Log JSON lines to stdout. Never log tokens or passwords.
- Tests use `node:test`, in `test/` beside `src/`.
