// Emails about changes to a session: cancelled (JAM-9), song removed (JAM-8).
// Plain builders; the server decides who gets them and sends them.
import { formatSessionDateTime } from "../format";

/** Someone with a place in a session, as far as an email needs them. */
export interface Recipient {
  userId: string;
  email: string;
  name: string;
}

/** A sign-up taken away from a performer, with the song it was for. */
export interface LostSignup extends Recipient {
  songTitle: string;
  sessionTitle: string;
  startsAt: Date;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

const SIGN_OFF = "\n\nFI-g Jam Club";

/** One person once, even when they held several places. */
const uniqueByUser = <T extends Recipient>(people: T[]): T[] => [
  ...new Map(people.map((person) => [person.userId, person])).values(),
];

/** Everyone signed up for a cancelled session, signed out of it. */
export const cancelledSessionEmails = (
  session: { title: string; startsAt: Date },
  people: Recipient[]
): EmailMessage[] =>
  uniqueByUser(people).map((person) => ({
    to: person.email,
    subject: `${session.title} is cancelled`,
    text:
      `Hi ${person.name},\n\n` +
      `${session.title} on ${formatSessionDateTime(session.startsAt.toISOString())} ` +
      "has been cancelled. Your sign-ups for it were released, so there is " +
      `nothing you need to do.${SIGN_OFF}`,
  }));

/** Performers whose song was taken off a setlist, one email per person and session. */
export const removedSongEmails = (signups: LostSignup[]): EmailMessage[] => {
  const groups = new Map<string, LostSignup[]>();
  for (const signup of signups) {
    const key = `${signup.userId}\n${signup.sessionTitle}`;
    groups.set(key, [...(groups.get(key) ?? []), signup]);
  }
  return [...groups.values()].map((group) => {
    const [first] = group as [LostSignup, ...LostSignup[]];
    const songs = [...new Set(group.map((signup) => signup.songTitle))];
    const list = songs.map((title) => `“${title}”`).join(", ");
    return {
      to: first.email,
      subject: `Setlist change for ${first.sessionTitle}`,
      text:
        `Hi ${first.name},\n\n` +
        `${list} ${songs.length === 1 ? "was" : "were"} taken off the setlist of ` +
        `${first.sessionTitle} on ${formatSessionDateTime(first.startsAt.toISOString())}, ` +
        `so your sign-up for ${songs.length === 1 ? "it" : "them"} was released.${SIGN_OFF}`,
    };
  });
};
