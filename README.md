# FI-g Jam Club Information System

FI-g Jam Club is a web platform for a student music club that organizes themed jam sessions.
Session managers publish a setlist for each session, members sign up to play an instrument on
specific songs (or attend as listeners), and the club collects and votes on song suggestions
for future jams.

**Tech stack:** [Turborepo](https://turborepo.com/) monorepo (npm workspaces),
frontend in [Next.js](https://nextjs.org/) (React, TypeScript, TailwindCSS).

## Getting started

Requirements: Node.js ≥ 20.9 (see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command                | What it does                    |
| ---------------------- | ------------------------------- |
| `npm run dev`          | dev servers of all workspaces   |
| `npm run build`        | production build                |
| `npm run lint`         | ESLint                          |
| `npm run format`       | formats all files with Prettier |
| `npm run format:check` | checks formatting (used in CI)  |

```
frontend/        @fig-jam-club/frontend – Next.js app (src/app = routes)
turbo.json       Turborepo tasks
.github/         CI pipeline: lint, format, build on every PR
```

## Team

| Member          |
| --------------- |
| Jakub Béreš     |
| Filip Kozik     |
| Boris Lukačovič |
| Nina Prachárová |

## Roles

| Role                | Description                                                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Guest**           | Unauthenticated visitor, or a registered user whose account is pending, rejected or blocked. Browses the public list of upcoming and past jam sessions and their setlists. |
| **Member**          | Approved user. Manages their profile, suggests and upvotes songs for future jams, signs up to play an instrument on songs of a session or attends a session as a listener. |
| **Session Manager** | Member who creates and manages jam sessions, their setlists and the instruments offered in them.                                                                           |
| **Admin**           | Member who approves, rejects and blocks accounts, manages roles and manages the club's instruments and equipment.                                                          |

Each role includes all permissions of the role above it (Guest ⊂ Member ⊂ Session Manager / Admin).

## Features

### Accounts and profile

- New users register and sign in. A new account is in the `PENDING` state and can only browse
  (Guest permissions) until an admin approves it.
- An admin can reject a pending account (`REJECTED`) or block an approved one (`BLOCKED`).
  Rejected and blocked users keep only Guest permissions.
- Each member has a profile with their name and the instruments they play.

### Instruments and equipment

- The admin keeps the list of instruments and equipment the club owns (e.g. drum kit, amps,
  keyboard, microphones) with the number of available pieces of each.
- Removing an instrument is a **soft delete** (`active = false`) – it can no longer be offered in
  new sessions, past sessions and their sign-ups stay unaffected.
- The session manager picks which active instruments are offered in each session.

### Songs agenda

- One shared list of songs members would like to play in the future.
- A song is added either by searching an **external music database** or by entering the title
  and artist manually.
- Members upvote songs – one vote per member per song – and can take their vote back.
  The list is sorted by the number of votes.
- Song status:
  - `UPCOMING` – the song is on the setlist of at least one session that is not finished or
    cancelled yet,
  - otherwise `PLAYED` – the song was played at least once at a finished session,
  - otherwise `SUGGESTED`.

  So a song removed from a setlist (or whose session is cancelled) goes back to `PLAYED` if it
  was played before, and to `SUGGESTED` if it was not.

### Jam sessions

- A session manager creates a session with a title, theme, description, date and time, venue,
  listener capacity and the offered instruments, and builds its setlist.
- Session states:

  | State            | Meaning                                        | Next states                               |
  | ---------------- | ---------------------------------------------- | ----------------------------------------- |
  | `DRAFT`          | being prepared, visible only to the manager    | `SIGNUPS_OPEN`, `CANCELLED`               |
  | `SIGNUPS_OPEN`   | published, members can sign up                 | `SIGNUPS_CLOSED`, `FINISHED`, `CANCELLED` |
  | `SIGNUPS_CLOSED` | published, sign-ups closed (can be reopened)   | `SIGNUPS_OPEN`, `FINISHED`, `CANCELLED`   |
  | `FINISHED`       | the session took place, its songs are `PLAYED` | –                                         |
  | `CANCELLED`      | the session will not take place                | –                                         |

- Publishing a session opens sign-ups. The manager can close sign-ups and reopen them again.
- After the start time the manager marks the session as finished – directly from
  `SIGNUPS_OPEN` too, sign-ups close automatically.
- Members sign up to play a specific instrument on a specific song of the setlist, or register
  as listeners (limited by the listener capacity).

## Business rules

1. Only approved members can vote, sign up to play or register as listeners.
2. A member has at most one vote per song.
3. Sign-ups are possible only while the session is in the `SIGNUPS_OPEN` state.
4. The number of performers on one song with the same club instrument cannot exceed the number
   of available pieces of that instrument.
5. The number of listener registrations cannot exceed the listener capacity of the session.
6. A member can be registered to a session either as a listener or as a performer, not both.
7. Only active (not removed) instruments can be offered in new sessions, and a member can sign up
   only with an instrument offered in that session.
8. A session can be edited or cancelled only before it takes place (not in `FINISHED`/`CANCELLED`).
9. A session can be finished only after its start time.

## Use case diagram

![Fig Jam Club Use Case Diagram](docs/use-case/use-case-diagram.svg)

## UI design

MVP screens are in [Figma – FI-g Jam Club IS – MVP Screens](https://www.figma.com/design/TmOVlAxKDyQcgFO7PTsjar/FI-g-Jam-Club-IS-%E2%80%93-MVP-Screens?node-id=0-1&p=f).

## Entity relationship diagram

![Fig Jam Club ERD](docs/erd/erd-diagram.svg)

**Notes on the data model**

- `SETLIST_ITEM` has a unique constraint on `(session_id, song_id)` and on `(session_id, position)`.
- `PERFORMER_SIGNUP` has a unique constraint on `(setlist_item_id, user_id)` – one instrument per
  member per song. The instrument must be one of the session's `SESSION_INSTRUMENT`s.
- The vote count of a song is derived from `SONG_VOTE` (`COUNT(*)`), not stored.
- `SONG.status` is updated by the rules in [Songs agenda](#songs-agenda) whenever a setlist
  changes or a session is finished or cancelled.
- Removing an instrument sets `active = false`; existing `SESSION_INSTRUMENT` and
  `PERFORMER_SIGNUP` rows keep referencing it, so past sessions are unaffected.

## Design decisions

Decisions on points the assignment does not state explicitly.

- **Instruments are managed by the admin.** They are club property, so one role owns the
  inventory. The session manager only picks which instruments are offered in a session.
- **Each session has its own offered instruments** (`SESSION_INSTRUMENT`). This is what makes the
  soft delete work – a removed instrument disappears from new sessions only.
- **Performers on a song are limited by available pieces** of a club instrument, so the club
  never promises more equipment than it has.
- **A member is either a listener or a performer** at one session – performers attend anyway,
  and listener capacity stays free for people who only listen.
- **Sign-ups can be reopened** – useful when a spot frees up after closing.
- **Song status follows its history** – a song removed from a setlist goes back to `PLAYED` if it
  was played before, otherwise to `SUGGESTED`.
- **A session can be finished from `SIGNUPS_OPEN`** – if the manager forgets to close sign-ups,
  finishing the session closes them.

## Development workflow

### Branches

There are two shared, protected branches. Nobody pushes to them directly, every change goes
through a pull request, and force pushes and deleting them are not allowed.

| Branch    | Purpose                      | Gets changes from                | Merge method |
| --------- | ---------------------------- | -------------------------------- | ------------ |
| `develop` | integration of finished work | PRs from `feature/*`, `fix/*`, … | squash merge |
| `main`    | stable, released version     | release PRs from `develop`       | merge commit |

`develop` → `main` uses a merge commit (not squash) so the two branches keep a common history
and the next release PR does not show old commits again or end in conflicts.

- Create a short-lived branch from the latest `develop` for each change and open the PR
  against `develop`:

  | Prefix     | Use for                     | Example                       |
  | ---------- | --------------------------- | ----------------------------- |
  | `feature/` | new functionality           | `feature/song-voting`         |
  | `fix/`     | bug fixes                   | `fix/listener-capacity-check` |
  | `docs/`    | documentation only          | `docs/erd-update`             |
  | `chore/`   | build, config, dependencies | `chore/ci-setup`              |

- Keep your branch up to date with `develop` (`git pull --rebase origin develop`); force pushing
  your **own** feature branch is fine.
- Branches are deleted automatically after the PR is merged.

### Pull requests

- At least **1 approving review** from another team member is required.
- All review comments (conversations) must be **resolved** before merging.
- A new commit pushed after approval **dismisses the approval** – the PR has to be approved again,
  and the last push must be approved by someone other than its author.
- PRs into `develop` are merged only with **squash merge** – one PR = one commit on `develop`.
  The PR title becomes the commit message, so write it as a clear summary, e.g. `Add song upvoting`.
- Release PRs `develop` → `main` are merged with a **merge commit**.
- Keep PRs small and focused; describe what changed and how it was tested
  (see the PR template).
