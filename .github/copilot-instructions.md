# StreamMyReels

Open-source, self-hosted video downloader, all TypeScript. One container with a web client,
an API and a download worker, storing data in SQLite and videos on local disk.

## Layout

| Path              | What                                                   | Rules to read before editing                  |
| ----------------- | ------------------------------------------------------ | --------------------------------------------- |
| `apps/client`     | Expo app: iOS, Android, web                            | `.github/instructions/client.instructions.md` |
| `apps/server`     | Hono API and worker; `ROLE` = `all`, `api` or `worker` | `.github/instructions/server.instructions.md` |
| `packages/shared` | API schemas (zod) used by client and server            | `.github/instructions/server.instructions.md` |
| `packages/db`     | SQLite and Postgres schemas, migrations                | `.github/instructions/server.instructions.md` |
| `deploy`          | Images and compose files                               | `.github/instructions/deploy.instructions.md` |
| `apps/docs`       | Documentation site (Starlight)                         | `.github/instructions/docs.instructions.md`   |

## Skills

Step-by-step tasks, in GitHub Copilot's format. Read the file before you start such a task.

| Task                              | Skill                                     |
| --------------------------------- | ----------------------------------------- |
| Verify a change before finishing  | `.github/skills/check/SKILL.md`           |
| Add or change an API endpoint     | `.github/skills/add-endpoint/SKILL.md`    |
| Change database tables or columns | `.github/skills/change-database/SKILL.md` |

## Agent instructions

All instructions for agents use GitHub Copilot's format and places, with no alternative, whichever
agent you are:

- Rules for the whole repository: this file.
- Rules for some files: `.github/instructions/<name>.instructions.md`, with `applyTo` in the header.
- Step-by-step tasks: `.github/skills/<name>/SKILL.md`, with `name` and `description` in the header.

Never add instructions, skills, commands or agents to `.claude`, and no `AGENTS.md` or other
`CLAUDE.md`. `.claude` only holds a `CLAUDE.md` that points here and Claude Code's permission settings.

## Commands

- `make setup`: get Node and all other tools into `.tools/`. The machine only has Docker, make, curl and tar; never install anything on it.
- `make check`: lint, typecheck and test what changed. `ARGS=server` for one workspace, `ARGS=--all` for everything.
- `make fix`: format and apply safe lint fixes.
- `make check-docs`: build the documentation; it fails on a broken link.
- `make up`, `make down`, `make clean`: run the app and the docs in containers (ports 9000 and 9001).
- `make clean` also deletes the videos and the database, which a change of the tables needs until the first release. Never run it on the user's stack.
- `make dev-app`, `make dev-docs`: the same with hot reload (ports 9002, API 9003, and 9004).
- `make dev-android`, `make dev-ios`: the app on a phone with Expo Go, or on an emulator (port 9005, API 9003).

The default stack and ports 9000 to 9099 belong to the user. Agents always run a stack of their own, and
clean it up after: `make up STACK=agent PORT_BASE=9100`.

Run `make check` before calling work done. Do not run `tsc`, `biome` or the tests directly
unless you are narrowing down a failure.

## Spend few tokens

- Never read `.tools`, `node_modules`, `dist`, `.expo`, `package-lock.json`, `packages/db/migrations/*/meta` or binary assets.
- `check` prints the first errors. Open a file in `.logs/` only if that is not enough, and then with `grep` or `tail`.
- Send other long output (installs, builds, Docker, CI logs) to a file in `.logs/`; read the exit code, then the tail.
- Search first, then read only the lines you need. Do not re-read a file you just edited.
- Read only the instruction file for the part you are changing.
- Wait for long runs with one blocking command; do not poll.
- Keep reports short: what changed, what was checked, what is left.
- Start the least that proves the change: `check` first, then `make dev-app`, then `make up`. Update
  what is running instead of cleaning and rebuilding.
- Check a running app with `curl`. Use a browser or a screenshot only when the look itself
  matters.

## Which Claude model

Use the cheapest model that can do the job; move up one step if it fails twice.

| Model  | Tasks                                                                                           |
| ------ | ----------------------------------------------------------------------------------------------- |
| Haiku  | Lookups, listing references, renames, exact edits decided beforehand, pulling errors from a log |
| Sonnet | Docs, PR text, sorting CI failures, dependency bumps, reviewing a small follow-up fix           |
| Opus   | Writing and fixing code, design, first full reviews, migrations, anything touching security     |

Use subagents only for independent work, one job each, with a short brief that names the files.

## Conventions

- Files stay under 300 lines, with one class, enum, exported type or component each. `make check` tests this.
- Group code into subpackages (folders) by topic. Code outside imports only from the `index.ts`, which
  exports only what is used outside.
- Use a class when there is state to manage, with private `#fields`; use functions for everything else.
  In the client, state lives in hooks.
- Put an interface between parts that can be swapped or faked in tests (`Store`, `Storage`, `Downloader`), and
  pass implementations in from `main.ts`. Do not add an interface for a single use.
- Keep the root folder small: only files that tools require there.
- Validate everything that enters the system with a schema from `packages/shared`.
- Every stored record has an owner.
- Storage sits behind one interface; only its implementation knows where files are.
- Never send anything from this project to claude.ai or another outside service: no artifacts, docs, uploads or
  cloud sessions. Mocks, plans and reports are files in this repository; UI mocks are in `apps/client/mocks`.
- Small pull requests, one topic each. Never commit secrets or `.env` files.
- Do not copy code from projects whose license does not allow it in an MIT project, such as AGPL ones.
