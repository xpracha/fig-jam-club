# FI-g Jam Club Platform – Requirements

## 1. Introduction

The platform runs a student music club: managers publish themed jam sessions with a setlist, members sign up to play a specific instrument on a specific song or come as listeners, and a shared song agenda collects suggestions and votes that feed future setlists.

**Goals**

- Let musicians learn songs before the jam by publishing the setlist, keys and materials in advance.
- Keep sign-ups fair and self-running: fixed capacity per slot, substitute queues, automatic promotion.
- Know how many people come, since the meeting room has a fixed capacity.
- Present the club to the public through a gallery of past jams (later, not in the current scope).

**Target users:** primarily Masaryk University students; others can register with email and password. Every new account needs admin approval.

**Technology:** React + Next.js web application. Song search uses the public Deezer API. Communication about keys and arrangements happens on Discord or WhatsApp; the platform stores the outcome.

**Priorities** used below: **PV247** = required for the course project (PV247), **Must** = planned for the MVP, **Should** = planned for the first release if time allows, **Could** = later.

**Current scope:** the PV247 course project. Requirements marked **PV247** are in scope, including the features already in progress that were moved up from Must, Should or Could (instrument inventory, setlist ordering, cancelling sessions, My jams, My sessions, listeners, open-slot overview, quick slot setup for all songs). Requirements marked Must, Should or Could are planned for later and are not implemented now, e.g. MUNI login, member directory, song materials, gallery, session polls, .ics export, reminders and club settings. Rows of the permission table that belong to later features are marked _(later)_.

## 2. Roles and permissions

An account has one of two statuses:

- **Pending** – a new account waiting for admin approval. After logging in it sees only a "waiting for approval" page and its own profile. It has no role yet.
- **Approved** – the admin approved it; it acts according to its role.

There is no rejected or blocked status: rejecting an account and removing a user both delete the account.

Three roles, for approved accounts only:

- **Member** (the default on approval) – signs up to play or listen, suggests and upvotes songs.
- **Session manager** – creates jam sessions and manages **only the sessions they manage**, from the My sessions page; also manages the song agenda. Has no access to the admin section and cannot manage people, instrument categories or the club's inventory.
- **Admin** – everything, including every session (from My sessions and Admin → Sessions), users, instrument categories and the club's inventory.

Only approved accounts use the app. A signed-out visitor sees the landing page, logging in and signing up; every other page sends them to the login page. A pending account sees the landing page, the waiting page and its profile; every other page sends it to the waiting page. Session and song data are checked on the server too, not only hidden in the UI. The public gallery (GAL-2) is the only planned exception.

| Permission | Signed out | Pending | Member | Session manager | Admin |
| --- | --- | --- | --- | --- | --- |
| Open the landing page (next session, past sessions) | Yes | Yes | Yes | Yes | Yes |
| View sessions, setlists, calendar, song agenda | No | No | Yes | Yes | Yes |
| Edit own profile and instruments | No | Yes | Yes | Yes | Yes |
| Sign up for a song slot / join substitute queue | No | No | Yes | Yes | Yes |
| RSVP as listener / join listener waitlist | No | No | Yes | Yes | Yes |
| Suggest songs and upvote suggestions | No | No | Yes | Yes | Yes |
| Create jam sessions | No | No | No | Yes | Yes |
| Edit, publish and cancel own sessions (setlist, slots, key, tempo, notes) | No | No | No | Yes | Yes |
| Edit, publish and cancel any session; open the admin section | No | No | No | No | Yes |
| Manage song agenda (edit, remove, move to played) | No | No | No | Yes | Yes |
| Approve or reject accounts, assign roles, delete users | No | No | No | No | Yes |
| Manage instrument categories and the club's inventory | No | No | No | No | Yes |
| View gallery _(later)_ | Yes (GAL-2) | Yes | Yes | Yes | Yes |
| Vote in session polls _(later)_ | No | No | Yes | Yes | Yes |
| Read and upload song materials _(later)_ | No | No | Signed-up musicians of that session | Yes | Yes |
| Create session polls _(later)_ | No | No | No | Yes | Yes |
| Upload photos and video links to the gallery _(later)_ | No | No | No | Yes | Yes |
| Change club settings (room capacity, notification texts) _(later)_ | No | No | No | No | Yes |

## 3. Functional requirements

### 3.1 Accounts and approval

| ID | Requirement | Priority |
| --- | --- | --- |
| AUTH-1 | Users sign up and log in with MUNI login. | Must |
| AUTH-2 | Users sign up with email and password, with email verification and password reset. | PV247 |
| AUTH-3 | Every new account starts as Pending. Until approved it sees only a "waiting for approval" page and its own profile. | PV247 |
| AUTH-4 | Admin sees a queue of pending accounts and approves or rejects each; the user gets an email. Rejecting deletes the account. | PV247 |
| AUTH-5 | Users can delete their account; their sign-ups are released and substitutes promoted. | PV247 |

### 3.2 Profile

| ID | Requirement | Priority |
| --- | --- | --- |
| PROF-1 | Profile holds name, contact email and optional photo. | PV247 |
| PROF-2 | User picks the instruments they can play. | PV247 |
| PROF-3 | Members can see other members' profiles and filter them by instrument. | Must |
| PROF-4 | Extended profile (skill level, genres, "open to joining a band"). | Could |

### 3.3 Instruments and club inventory

Instrument categories are the instruments the app knows: members pick them in their profile and setlist slots are for them. The club's inventory is separate: which of them the club owns, and how many.

| ID | Requirement | Priority |
| --- | --- | --- |
| INST-1 | Admin adds, renames and removes instrument categories (e.g. Vocals, Guitar, Bass, Drums, Keys). | PV247 |
| INST-2 | Removing a category does not delete it from past sessions; it is hidden for new sessions and profiles and removed from members' profiles. | PV247 |
| INST-3 | Admin keeps the club's inventory: which categories the club owns and how many pieces (e.g. 2 guitars). Removing an item from the inventory does not affect profiles or sessions. The quantity is informational for now. | PV247 |

### 3.4 Song agenda

One global list where members collect songs they would like to play or hear.

| ID | Requirement | Priority |
| --- | --- | --- |
| SONG-1 | Members suggest a song by searching Deezer; title, artist, cover, preview and Deezer ID are saved. They can also delete their suggestion (if there are no upvotes yet, or if the only upvote is from themselves). | PV247 |
| SONG-2 | Members can add a song manually (title, artist, optional link) when it is not on Deezer. | PV247 |
| SONG-3 | Duplicate suggestions of the same song are prevented; the user is pointed to the existing one. | PV247 |
| SONG-4 | Members upvote suggestions, one vote per member per song, and can take the vote back. | PV247 |
| SONG-5 | The list is sorted by votes by default and can be searched and sorted by other parameters (genre, artist, etc.). | PV247 |
| SONG-6 | Publishing a session removes the suggestions of its setlist songs, with their votes. Songs on the setlist of a published upcoming session are listed in an "On setlist" tab with links to their sessions, and can't be suggested until then. | PV247 |
| SONG-7 | After a session takes place, its songs are listed in a separate "Played" list showing when they were played (see section 4). A played song can be suggested again; it starts with the new author's vote. | PV247 |
| SONG-8 | Each song has a 30-second preview player (from Deezer). | Could |
| SONG-9 | Managers can edit or remove suggestions. | PV247 |

### 3.5 Jam sessions and setlist

| ID | Requirement | Priority |
| --- | --- | --- |
| JAM-1 | A manager creates a session with title, theme, date and time, venue, description and listener capacity. The creator becomes the session's manager. | PV247 |
| JAM-2 | A manager builds the setlist for the session by chosing songs from song agenda (most-voted first), by Deezer search, or manually. | PV247 |
| JAM-3 | The manager sets the slots of each setlist song separately: a new song has no slots; "Add slot" picks an active instrument category and a capacity (at least 1). A song has at most one slot per category (two guitars = one Guitar slot with capacity 2). The manager can change a slot's capacity or remove it; lowering the capacity signs out the players over it, removing a slot signs out everyone in it (JAM-8). | PV247 |
| JAM-4 | The manager orders the setlist. | PV247 |
| JAM-5 | Per setlist song, the manager sets key and tempo. | PV247 |
| JAM-6 | Publishing the setlist opens sign-ups (see section 4). | PV247 |
| JAM-7 | The session page shows a "Full" indicator when all slots, or all listener places, are taken. | PV247 |
| JAM-8 | Removing a song or slot after sign-ups opened notifies the people signed up for it. | PV247 |
| JAM-9 | A manager can cancel a session; everyone signed up is notified. | PV247 |
| JAM-10 | A quick action adds a list of slots (category and capacity) to all setlist songs at once; songs that already have a slot for a category keep it unchanged. Nothing is stored for the session itself. | PV247 |
| JAM-11 | A "My sessions" page lists the upcoming sessions the user manages (for an admin: every session), including drafts, with links to edit them. A session manager can open, edit, publish and cancel only the sessions they manage; the server checks this for every action. | PV247 |

### 3.6 Musician sign-ups and substitutes

| ID | Requirement | Priority |
| --- | --- | --- |
| SIGN-1 | Members sign up for a song × instrument slot while the slot has free capacity. | PV247 |
| SIGN-2 | When a slot is full, the member joins that slot's substitute queue (first come, first served). | PV247 |
| SIGN-3 | When someone signs out, the first substitute is promoted automatically and notified by email. | PV247 |
| SIGN-4 | The session page lists everyone signed up and the substitute queue per slot. | PV247 |
| SIGN-5 | An overview shows open slots across the setlist ("still needed: drums on songs 2 and 5"). | PV247 |
| SIGN-6 | "My jam" page shows all sessions the user is signed up for, with songs and instruments they play, with an option to sign out. | PV247 |
| SIGN-7 | A manager can add, remove or reorder people in a slot manually. | Should |

### 3.7 Listeners

| ID | Requirement | Priority |
| --- | --- | --- |
| LIST-1 | Members RSVP to a session as listeners. | PV247 |
| LIST-2 | Listener RSVPs cannot exceed the listener capacity set for the session (based on the room size). | PV247 |
| LIST-3 | When full, members join a listener waitlist; cancellations promote the next person automatically, with an email. | PV247 |
| LIST-4 | The session page shows the number of places left. | PV247 |

### 3.8 Song materials

| ID | Requirement | Priority |
| --- | --- | --- |
| MAT-1 | Each setlist song has a materials folder with links and uploaded files (tabs, chords, sheet music as PDF or image). | Could |
| MAT-2 | Musicians signed up for the session, managers and admins can read and upload materials. | Could |
| MAT-3 | Uploaders and managers can delete materials. | Could |
| MAT-4 | File types and size are limited (e.g. PDF/images, max size TBD). | Could |

### 3.9 Calendar

| ID | Requirement | Priority |
| --- | --- | --- |
| CAL-1 | A calendar page shows upcoming and past sessions by month. | PV247 |
| CAL-2 | Each session offers an "Add to calendar" .ics download (Google, Apple, Outlook). | Could |
| CAL-3 | Each user has a personal calendar feed URL with the sessions they signed up for, updated automatically when a session changes. | Could |

### 3.10 Gallery

A public showcase of the club, separate from sessions.

| ID | Requirement | Priority |
| --- | --- | --- |
| GAL-1 | Managers and admins upload photos and add YouTube video links to promote the club. | Could |
| GAL-2 | The gallery is visible to the public without logging in. | Could |
| GAL-3 | Managers can remove items and edit captions. | Could |

### 3.11 User management (admin)

| ID | Requirement | Priority |
| --- | --- | --- |
| ADM-1 | Admin lists users, filters by role and status, changes roles, approves pending accounts, etc. | PV247 |
| ADM-2 | Admin can delete a user's account; their sign-ups are released and substitutes promoted (same as AUTH-5). | PV247 |
| ADM-3 | Key admin actions (role changes, deletions) are logged. | Could |

## 4. Jam session lifecycle

The stored state is `jam_session.status`; the stage it shows as is in brackets.

1. **Created** (`DRAFT`) – draft visible only to its manager and admins: basic info, capacity, setlist being built.
2. **Sign-ups open** (`SIGNUPS_OPEN`) – setlist published; members sign up for song slots, join substitute queues and RSVP as listeners. The "Full" indicator appears when slots run out.
3. **Sign-ups closed** (`SIGNUPS_CLOSED`) – still published, but nobody can sign up or out; the manager can reopen sign-ups.
4. **Event** – the jam takes place on the scheduled date. Not a stored state: it is the session's start time.
5. **Finished** (`FINISHED`) – the manager marks the session finished after its start time, from Sign-ups open or Sign-ups closed (finishing closes sign-ups). Setlist and lineup stay readable; the session can no longer be edited.
6. **Cancelled** (`CANCELLED`) – a possible end state from any stage before Finished (JAM-9).

Publishing a session (Sign-ups open) moves its songs from Suggestions to the "On setlist" list of the song agenda, removing their suggestions and votes. Once the session's start time has passed they are listed as "Played", whether or not the manager has marked it finished; a cancelled or draft session plays nothing (SONG-6, SONG-7).

"Full" is only an indicator shown during sign-ups, not a stage.

## 5. Email notifications

All notifications are sent by email; users can turn off the optional ones in their settings.

| Event | Recipients | Can be turned off |
| --- | --- | --- |
| Account approved or rejected | The user | No |
| New account waiting for approval | Admins | Yes |
| Sign-ups opened for a new session | All members | Yes |
| Promoted from substitute queue or listener waitlist | The promoted user | No |
| Someone signed out of a song you play | Other musicians on that song | Yes |
| Your song or slot was removed from the setlist | Affected musicians | No |
| Session changed (date, time, venue) or cancelled | Everyone signed up | No |
| Reminder 24 h before the session | Everyone signed up | Yes |

## 6. Non-functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| NFR-1 | Responsive UI usable on phones, since people check the setlist at the jam. | PV247 |
| NFR-2 | Deezer is called only from the server; song data is copied into the club's database so the app works if Deezer is unavailable. | PV247 |
| NFR-3 | Sign-ups and promotions are handled in database transactions so two people cannot take the last place in a slot. | PV247 |
| NFR-4 | Permissions are checked on the server for every action, not only hidden in the UI. | PV247 |
| NFR-5 | GDPR: consent at sign-up (including being photographed at jams), privacy notice, account deletion. | PV247 |
| NFR-6 | Uploaded files are stored in external file storage with size and type limits. | Must |
| NFR-7 | Dates and times are stored in UTC and shown in Europe/Prague time; .ics files carry the correct time zone. | PV247 |
| NFR-8 | Deadlines (reminders) run as scheduled jobs. | Must |
| NFR-9 | Interface language: English and Slovak (or Czech). | Should |
| NFR-10 | Basic accessibility: keyboard navigation, alt texts, sufficient contrast. | PV247 |
