# FI-g Jam Club Platform – Requirements

## 1. Introduction

The platform runs a student music club: managers publish themed jam sessions with a setlist, members sign up to play a specific instrument on a specific song or come as listeners, and a shared song agenda collects suggestions and votes that feed future setlists.

**Goals**

- Let musicians learn songs before the jam by publishing the setlist, keys and materials in advance.
- Keep sign-ups fair and self-running: fixed capacity per slot, substitute queues, automatic promotion.
- Know how many people come, since the meeting room has a fixed capacity.
- Present the club to the public through a gallery of past jams.

**Target users:** primarily Masaryk University students; others can register with email and password. Every new account needs admin approval.

**Technology:** React + Next.js web application. Song search uses the public Deezer API. Communication about keys and arrangements happens on Discord or WhatsApp; the platform stores the outcome.

**Priorities** used below: **PV247** = required for the course project (PV247), **Must** = planned for the MVP, **Should** = planned for the first release if time allows, **Could** = later.

## 2. Roles and permissions

Four roles; a new account is always a Guest until an admin approves it. The session manager helps run jams but cannot manage people or the instrument inventory.

| Permission                                               | Guest | Member                              | Session manager | Admin |
| -------------------------------------------------------- | ----- | ----------------------------------- | --------------- | ----- |
| View sessions, setlists, calendar, song agenda, gallery  | Yes   | Yes                                 | Yes             | Yes   |
| Edit own profile and instruments                         | Yes   | Yes                                 | Yes             | Yes   |
| Sign up for a song slot / join substitute queue          | No    | Yes                                 | Yes             | Yes   |
| RSVP as listener / join listener waitlist                | No    | Yes                                 | Yes             | Yes   |
| Suggest songs and upvote suggestions                     | No    | Yes                                 | Yes             | Yes   |
| Vote in session polls                                    | No    | Yes                                 | Yes             | Yes   |
| Read and upload song materials                           | No    | Signed-up musicians of that session | Yes             | Yes   |
| Create and edit jam sessions, setlists, slots            | No    | No                                  | Yes             | Yes   |
| Set key, tempo and notes per setlist song                | No    | No                                  | Yes             | Yes   |
| Create session polls                                     | No    | No                                  | Yes             | Yes   |
| Upload photos and video links to the gallery             | No    | No                                  | Yes             | Yes   |
| Manage song agenda (edit, remove, move to played)        | No    | No                                  | Yes             | Yes   |
| Approve accounts, assign roles, block users              | No    | No                                  | No              | Yes   |
| Manage instrument inventory                              | No    | No                                  | No              | Yes   |
| Change club settings (room capacity, notification texts) | No    | No                                  | No              | Yes   |

## 3. Functional requirements

### 3.1 Accounts and approval

| ID     | Requirement                                                                                  | Priority |
| ------ | -------------------------------------------------------------------------------------------- | -------- |
| AUTH-1 | Users sign up and log in with MUNI login.                                                    | Must     |
| AUTH-2 | Users sign up with email and password, with email verification and password reset.           | PV247    |
| AUTH-3 | Every new account starts as Guest and can browse content but not interact.                   | PV247    |
| AUTH-4 | Admin sees a queue of pending accounts and approves or rejects each; the user gets an email. | PV247    |
| AUTH-5 | Users can delete their account; their sign-ups are released and substitutes promoted.        | PV247    |

### 3.2 Profile

| ID     | Requirement                                                            | Priority |
| ------ | ---------------------------------------------------------------------- | -------- |
| PROF-1 | Profile holds name, contact email and optional photo.                  | PV247    |
| PROF-2 | User picks the instruments they can play.                              | PV247    |
| PROF-3 | Members can see other members' profiles and filter them by instrument. | Must     |
| PROF-4 | Extended profile (skill level, genres, "open to joining a band").      | Could    |

### 3.3 Instrument inventory

| ID     | Requirement                                                                                   | Priority |
| ------ | --------------------------------------------------------------------------------------------- | -------- |
| INST-1 | Admin adds, renames and removes instruments (e.g. Vocals, Guitar, Bass, Drums, Keys).         | Must     |
| INST-2 | Removing an instrument does not delete it from past sessions; it is only hidden for new ones. | Must     |

### 3.4 Song agenda

One global list where members collect songs they would like to play or hear.

| ID     | Requirement                                                                                                                                                                                                       | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SONG-1 | Members suggest a song by searching Deezer; title, artist, cover, preview and Deezer ID are saved. They can also delete their suggestion (if there are no upvotes yet, or if the only upvote is from themselves). | PV247    |
| SONG-2 | Members can add a song manually (title, artist, optional link) when it is not on Deezer.                                                                                                                          | PV247    |
| SONG-3 | Duplicate suggestions of the same song are prevented; the user is pointed to the existing one.                                                                                                                    | PV247    |
| SONG-4 | Members upvote suggestions, one vote per member per song, and can take the vote back.                                                                                                                             | PV247    |
| SONG-5 | The list is sorted by votes by default and can be searched and sorted by other parameters (genre, artist, etc.).                                                                                                  | PV247    |
| SONG-6 | Songs already on an upcoming setlist are marked "on setlist" with a link to the session.                                                                                                                          | PV247    |
| SONG-7 | After a session is archived, its songs move to a separate "Played" list showing when they were played.                                                                                                            | PV247    |
| SONG-8 | Each song has a 30-second preview player (from Deezer).                                                                                                                                                           | Could    |
| SONG-9 | Managers can edit or remove suggestions.                                                                                                                                                                          | PV247    |

### 3.5 Jam sessions and setlist

| ID     | Requirement                                                                                                                            | Priority |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| JAM-1  | A manager creates a session with title, theme, date and time, venue, description and listener capacity.                                | PV247    |
| JAM-2  | A manager builds the setlist for the session by chosing songs from song agenda (most-voted first), by Deezer search, or manually.      | PV247    |
| JAM-3  | Each setlist song gets one slot per inventory instrument by default; the manager removes slots, adds slots and sets capacity per slot. | PV247    |
| JAM-4  | The manager orders the setlist.                                                                                                        | Must     |
| JAM-5  | Per setlist song, the manager sets key and tempo.                                                                                      | PV247    |
| JAM-6  | Publishing the setlist opens sign-ups (see section 4).                                                                                 | PV247    |
| JAM-7  | The session page shows a "Full" indicator when all slots, or all listener places, are taken.                                           | PV247    |
| JAM-8  | Removing a song or slot after sign-ups opened notifies the people signed up for it.                                                    | Must     |
| JAM-9  | A manager can cancel a session; everyone signed up is notified.                                                                        | Must     |
| JAM-10 | A manager can set a custom list of instrument slots for all setlist songs at once by a quick action.                                   | Could    |

### 3.6 Musician sign-ups and substitutes

| ID     | Requirement                                                                                                                   | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | -------- |
| SIGN-1 | Members sign up for a song × instrument slot while the slot has free capacity.                                                | PV247    |
| SIGN-2 | When a slot is full, the member joins that slot's substitute queue (first come, first served).                                | PV247    |
| SIGN-3 | When someone signs out, the first substitute is promoted automatically and notified by email.                                 | PV247    |
| SIGN-4 | The session page lists everyone signed up and the substitute queue per slot.                                                  | PV247    |
| SIGN-5 | An overview shows open slots across the setlist ("still needed: drums on songs 2 and 5").                                     | Should   |
| SIGN-6 | "My jam" page shows all sessions the user is signed up for, with songs and instruments they play, with an option to sign out. | Must     |
| SIGN-7 | A manager can add, remove or reorder people in a slot manually.                                                               | Should   |

### 3.7 Listeners

| ID     | Requirement                                                                                                      | Priority |
| ------ | ---------------------------------------------------------------------------------------------------------------- | -------- |
| LIST-1 | Members RSVP to a session as listeners.                                                                          | Must     |
| LIST-2 | Listener RSVPs cannot exceed the listener capacity set for the session (based on the room size).                 | Must     |
| LIST-3 | When full, members join a listener waitlist; cancellations promote the next person automatically, with an email. | Must     |
| LIST-4 | The session page shows the number of places left.                                                                | Must     |

### 3.8 Song materials

| ID    | Requirement                                                                                                         | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------- | -------- |
| MAT-1 | Each setlist song has a materials folder with links and uploaded files (tabs, chords, sheet music as PDF or image). | Could    |
| MAT-2 | Musicians signed up for the session, managers and admins can read and upload materials.                             | Could    |
| MAT-3 | Uploaders and managers can delete materials.                                                                        | Could    |
| MAT-4 | File types and size are limited (e.g. PDF/images, max size TBD).                                                    | Could    |

### 3.9 Calendar

| ID    | Requirement                                                                                                                    | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | -------- |
| CAL-1 | A calendar page shows upcoming and past sessions by month.                                                                     | PV247    |
| CAL-2 | Each session offers an "Add to calendar" .ics download (Google, Apple, Outlook).                                               | Could    |
| CAL-3 | Each user has a personal calendar feed URL with the sessions they signed up for, updated automatically when a session changes. | Could    |

### 3.10 Gallery

A public showcase of the club, separate from sessions.

| ID    | Requirement                                                                        | Priority |
| ----- | ---------------------------------------------------------------------------------- | -------- |
| GAL-1 | Managers and admins upload photos and add YouTube video links to promote the club. | Could    |
| GAL-2 | The gallery is visible to the public without logging in.                           | Could    |
| GAL-3 | Managers can remove items and edit captions.                                       | Could    |

### 3.11 User management (admin)

| ID    | Requirement                                                                         | Priority |
| ----- | ----------------------------------------------------------------------------------- | -------- |
| ADM-1 | Admin lists users, filters by role and status, changes roles, approves guests, etc. | PV247    |
| ADM-2 | Blocking a user releases their sign-ups and promotes substitutes.                   | Should   |
| ADM-3 | Key admin actions (role changes, deletions) are logged.                             | Could    |

## 4. Jam session lifecycle

1. **Created** – draft visible to managers only: basic info, capacity, setlist being built.
2. **Sign-ups open** – setlist published; members sign up for song slots, join substitute queues and RSVP as listeners. The "Full" indicator appears when slots run out.
3. **Event** – the jam takes place on the scheduled date.
4. **Archived** – setlist and lineup stay readable; played songs move to the "Played" list in the song agenda.
5. **Cancelled** - is a possible end state from any stage before Event (JAM-9).

"Full" is only an indicator shown during sign-ups, not a stage.

## 5. Email notifications

All notifications are sent by email; users can turn off the optional ones in their settings.

| Event                                               | Recipients                   | Can be turned off |
| --------------------------------------------------- | ---------------------------- | ----------------- |
| Account approved or rejected                        | The user                     | No                |
| New account waiting for approval                    | Admins                       | Yes               |
| Sign-ups opened for a new session                   | All members                  | Yes               |
| Promoted from substitute queue or listener waitlist | The promoted user            | No                |
| Someone signed out of a song you play               | Other musicians on that song | Yes               |
| Your song or slot was removed from the setlist      | Affected musicians           | No                |
| Session changed (date, time, venue) or cancelled    | Everyone signed up           | No                |
| Reminder 24 h before the session                    | Everyone signed up           | Yes               |

## 6. Non-functional requirements

| ID     | Requirement                                                                                                                    | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | -------- |
| NFR-1  | Responsive UI usable on phones, since people check the setlist at the jam.                                                     | Must     |
| NFR-2  | Deezer is called only from the server; song data is copied into the club's database so the app works if Deezer is unavailable. | Must     |
| NFR-3  | Sign-ups and promotions are handled in database transactions so two people cannot take the last place in a slot.               | Must     |
| NFR-4  | Permissions are checked on the server for every action, not only hidden in the UI.                                             | Must     |
| NFR-5  | GDPR: consent at sign-up (including being photographed at jams), privacy notice, account deletion.                             | Must     |
| NFR-6  | Uploaded files are stored in external file storage with size and type limits.                                                  | Must     |
| NFR-7  | Dates and times are stored in UTC and shown in Europe/Prague time; .ics files carry the correct time zone.                     | Must     |
| NFR-8  | Deadlines (reminders) run as scheduled jobs.                                                                                   | Must     |
| NFR-9  | Interface language: English and Slovak (or Czech).                                                                             | Should   |
| NFR-10 | Basic accessibility: keyboard navigation, alt texts, sufficient contrast.                                                      | Should   |
