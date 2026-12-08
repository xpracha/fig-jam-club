# FI-g Jam Club Information System

FI-g Jam Club is a web platform for a student music club that organizes themed jam sessions. Session managers publish a setlist for each session, members sign up to play an instrument on specific songs (or attend as listeners), and the club collects and votes on song suggestions for future jams.

**Tech stack:** full-stack [Next.js](https://nextjs.org/) app (React, TypeScript)

| Area | Tools |
| --- | --- |
| UI | [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) on Base UI, Sonner toasts |
| Data fetching | [TanStack Query](https://tanstack.com/query) |
| Forms | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| Backend | [Drizzle ORM](https://orm.drizzle.team/) on [Turso](https://turso.tech/) (libSQL / SQLite), [Better Auth](https://www.better-auth.com/) |
| Testing | [Vitest](https://vitest.dev/) + Testing Library, [Playwright](https://playwright.dev/) |
| Tooling | Oxlint (ultracite preset), Oxfmt |

## Getting started

Requirements: Node.js 24 (see `.nvmrc`) and the [Turso CLI](https://docs.turso.tech/cli/installation). On Windows the CLI is installed inside WSL; `npm run db:dev` starts it there for you.

Locally the app talks to the Turso dev server (`turso dev --db-file dev.db`, at `http://127.0.0.1:8080`), as in the lecture. Without the Turso CLI, set `TURSO_DATABASE_URL=file:local.db` in `.env` instead: a plain SQLite file, no server. Production uses the Turso cloud database (`libsql://…` URL and `TURSO_AUTH_TOKEN`, set in Vercel).

```bash
npm install
cp .env.example .env              # then fill in BETTER_AUTH_SECRET
npm run db:dev                    # in its own terminal; keep it running
npm run db:migrate                # create the tables in dev.db
npm run db:seed                   # fill it with the seed data (server/db/seed.ts)
npx playwright install chromium   # once, for e2e tests
npm run dev                       # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run lint` | Oxlint (ultracite preset) |
| `npm run format` | formats all files with Oxfmt |
| `npm run format:check` | checks formatting (used in CI) |
| `npm test` | unit tests (Vitest) |
| `npm run test:e2e` | end-to-end tests (Playwright, starts the dev server) |
| `npm run db:dev` | local Turso database server on port 8080, data in `dev.db` (via WSL on Windows) |
| `npm run db:generate` | creates a migration from schema changes |
| `npm run db:migrate` | applies migrations |
| `npm run db:push` | pushes the schema straight to the db (prototyping) |
| `npm run db:studio` | Drizzle Studio, a db browser |
| `npm run db:seed` | replaces everything in the local db with the seed data, dated from today (refuses a Turso URL) |
| `npm run auth:generate` | regenerates the Better Auth tables after config edits |

### Project structure

Code is grouped by feature into `src/modules/`. Code that isn't tied to one feature lives in `components/`, `lib/` and `server/`.

```
src/
├── app/                  routing only: pages, layouts, route handlers (app/api/*)
│                         pages stay thin and compose components from modules
├── modules/              one folder per feature: users, instruments, songs, sessions
│   └── songs/
│       ├── components/   UI for this feature
│       ├── schemas.ts    Zod schemas, shared by forms and server (browser-safe)
│       ├── server.ts     queries and business logic ("server-only")
│       └── actions.ts    server actions ("use server"), called from components
├── components/           shared UI
│   └── ui/               shadcn components (generated: `npx shadcn add <name>`)
├── hooks/                shared client hooks
├── lib/                  shared browser-safe code: utils, query client, auth client
└── server/               shared server infrastructure, never shipped to the browser
    ├── auth/             Better Auth config
    └── db/               Drizzle client and all table definitions
e2e/                      Playwright tests
docs/                     diagrams
.github/                  CI: lint, format, unit tests, build on every PR
```

- **Every module `server.ts` starts with `import "server-only";`.** Module folders mix client and server code, and this guard fails the build if a client component imports server code.
- **Import shared server code only through its entry point:** `@/server/db` and `@/server/auth`. Those files have the same guard. The files next to them (`client.ts`, `config.ts`) leave it out only because the Better Auth CLI can't load files that import it.
- **Drizzle tables stay in `server/db/`, not in modules.** Tables reference each other across features (sign-up → setlist item → song, user), so keeping them together avoids circular imports. Add one file per table in `server/db/schema/` and re-export it from `server/db/schema/index.ts`.
- **Treat every server action as a public endpoint:** validate its input with the module's Zod schema and check the session inside it. Put the real logic in `server.ts`.
- **Modules may import from each other** (e.g. `sessions` uses `songs/server.ts`), but **`lib/` and `components/` never import from modules or `server/`**.
- **Unit tests** go next to the code they test (`*.test.ts(x)`).

## Team

| Member          |
| --------------- |
| Jakub Béreš     |
| Filip Kozik     |
| Boris Lukačovič |
| Nina Prachárová |

## Roles

| Role | Description |
| --- | --- |
| **Guest** | Unauthenticated visitor, or a registered user whose account is pending, rejected or blocked. Browses the public list of upcoming and past jam sessions and their setlists. |
| **Member** | Approved user. Manages their profile, suggests and upvotes songs for future jams, signs up to play an instrument on songs of a session or attends a session as a listener. |
| **Session Manager** | Member who creates and manages jam sessions, their setlists and the instruments offered in them. |
| **Admin** | Member who approves, rejects and blocks accounts, manages roles and manages the club's instruments and equipment. |

Each role includes all permissions of the role above it (Guest ⊂ Member ⊂ Session Manager / Admin).

## Features

### Accounts and profile

- New users register and sign in. A new account is in the `PENDING` state and can only browse (Guest permissions) until an admin approves it.
- An admin can reject a pending account (`REJECTED`) or block an approved one (`BLOCKED`). Rejected and blocked users keep only Guest permissions.
- Each member has a profile with their name and the instruments they play.

### Instruments and equipment

- The admin keeps the list of instruments and equipment the club owns (e.g. drum kit, amps, keyboard, microphones) with the number of available pieces of each.
- Removing an instrument is a **soft delete** (`active = false`) – it can no longer be offered in new sessions, past sessions and their sign-ups stay unaffected.
- The session manager picks which active instruments are offered in each session.

### Songs agenda

- One shared list of songs members would like to play in the future.
- A song is added either by searching an **external music database** or by entering the title and artist manually.
- Members upvote songs – one vote per member per song – and can take their vote back. The list is sorted by the number of votes.
- Song status:
  - `UPCOMING` – the song is on the setlist of at least one session that is not finished or cancelled yet,
  - otherwise `PLAYED` – the song was played at least once at a finished session,
  - otherwise `SUGGESTED`.

  So a song removed from a setlist (or whose session is cancelled) goes back to `PLAYED` if it was played before, and to `SUGGESTED` if it was not.

### Jam sessions

- A session manager creates a session with a title, theme, description, date and time, venue (plus a short venue label such as "A217" for compact views like the calendar), and listener capacity, and builds its setlist.
- Each song on the setlist has its own slots: an instrument and how many people can play it (at least 1). A new song has no slots; the manager adds them per song, or to every song at once with "Add slots to all songs". A song has at most one slot per instrument, so two guitars are one Guitar slot with capacity 2. Lowering a capacity signs out the players over it, and removing a slot signs out everyone in it; they are told by email.
- Session states:

  | State | Meaning | Next states |
  | --- | --- | --- |
  | `DRAFT` | being prepared, visible only to the manager | `SIGNUPS_OPEN`, `CANCELLED` |
  | `SIGNUPS_OPEN` | published, members can sign up | `SIGNUPS_CLOSED`, `FINISHED`, `CANCELLED` |
  | `SIGNUPS_CLOSED` | published, sign-ups closed (can be reopened) | `SIGNUPS_OPEN`, `FINISHED`, `CANCELLED` |
  | `FINISHED` | the session took place, its songs are `PLAYED` | – |
  | `CANCELLED` | the session will not take place | – |

- Publishing a session opens sign-ups. The manager can close sign-ups and reopen them again.
- After the start time the manager marks the session as finished – directly from `SIGNUPS_OPEN` too, sign-ups close automatically.
- Members sign up to play a specific instrument on a specific song of the setlist, or register as listeners (limited by the listener capacity).

## Business rules

1. Only approved members can vote, sign up to play or register as listeners.
2. A member has at most one vote per song.
3. Sign-ups are possible only while the session is in the `SIGNUPS_OPEN` state.
4. The number of performers on one song with the same club instrument cannot exceed the number of available pieces of that instrument.
5. The number of listener registrations cannot exceed the listener capacity of the session.
6. A member can be registered to a session either as a listener or as a performer, not both.
7. Only active (not removed) instruments can be offered in new sessions, and a member can sign up only with an instrument offered in that session.
8. A session can be edited or cancelled only before it takes place (not in `FINISHED`/`CANCELLED`).
9. A session can be finished only after its start time.

## Use case diagram

![Fig Jam Club Use Case Diagram](docs/use-case/use-case-diagram.svg)

## UI design

MVP screens are in [Figma – FI-g Jam Club IS – MVP Screens](https://www.figma.com/design/TmOVlAxKDyQcgFO7PTsjar/FI-g-Jam-Club-IS-%E2%80%93-MVP-Screens?node-id=0-1&p=f).

Every shared component, in all its variants and states, is on [`/kitchen-sink`](http://localhost:3000/kitchen-sink) (dev server only). Check it before building a new component, so you reuse what exists.

## Entity relationship diagram

![Fig Jam Club ERD](docs/erd/erd-diagram.svg)

**Notes on the data model**

- `SETLIST_ITEM` has a unique constraint on `(session_id, song_id)` and on `(session_id, position)`.
- `SLOT` has a unique constraint on `(setlist_item_id, category_id)` – one slot per instrument per song – and `capacity >= 1`.
- `PERFORMER_SIGNUP` has a unique constraint on `(slot_id, user_id)`; the app keeps a member on one instrument per song.
- The vote count of a song is derived from `SONG_VOTE` (`COUNT(*)`), not stored.
- `SONG.status` is updated by the rules in [Songs agenda](#songs-agenda) whenever a setlist changes or a session is finished or cancelled.
- Removing an instrument sets `active = false`; existing `SLOT` and `PERFORMER_SIGNUP` rows keep referencing it, so past sessions are unaffected.

## Design decisions

Decisions on points the assignment does not state explicitly.

- **Instruments are managed by the admin.** They are club property, so one role owns the inventory. The session manager only picks which instruments each song has slots for.
- **Slots belong to setlist songs, not to the session** (`SLOT`). This is what makes the soft delete work – a removed instrument can't get new slots, but the slots that already use it stay.
- **Performers on a song are limited by available pieces** of a club instrument, so the club never promises more equipment than it has.
- **A member is either a listener or a performer** at one session – performers attend anyway, and listener capacity stays free for people who only listen.
- **Sign-ups can be reopened** – useful when a spot frees up after closing.
- **Song status follows its history** – a song removed from a setlist goes back to `PLAYED` if it was played before, otherwise to `SUGGESTED`.
- **A session can be finished from `SIGNUPS_OPEN`** – if the manager forgets to close sign-ups, finishing the session closes them.

## Development workflow

### Branches

`main` is the only shared branch. It is protected: nobody pushes to it directly, every change goes through a pull request, and force pushes and deleting it are not allowed.

- Create a short-lived branch from the latest `main` for each change and open the PR against `main`:

  | Prefix     | Use for                     | Example                       |
  | ---------- | --------------------------- | ----------------------------- |
  | `feature/` | new functionality           | `feature/song-voting`         |
  | `fix/`     | bug fixes                   | `fix/listener-capacity-check` |
  | `docs/`    | documentation only          | `docs/erd-update`             |
  | `chore/`   | build, config, dependencies | `chore/ci-setup`              |

- Keep your branch up to date with `main` (`git pull --rebase origin main`); force pushing your **own** feature branch is fine.
- Branches are deleted automatically after the PR is merged.

### Pull requests

- At least **1 approving review** from another team member is required.
- All review comments (conversations) must be **resolved** before merging.
- A new commit pushed after approval **dismisses the approval** – the PR has to be approved again, and the last push must be approved by someone other than its author.
- PRs into `main` are merged with **squash merge** – one PR = one commit on `main`. The PR title becomes the commit message, so write it as a clear summary, e.g. `Add song upvoting`.
- Keep PRs small and focused; describe what changed and how it was tested (see the PR template).
- A PR that adds a shared component (in `src/components/`, or used on 2+ pages) also adds it to `/kitchen-sink`.
