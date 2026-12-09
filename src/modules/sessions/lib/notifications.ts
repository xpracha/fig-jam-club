import { EMAIL_SIGN_OFF } from "@/lib/constants";

// Emails about changes to a session: cancelled (JAM-9), setlist changed (JAM-8).
// Plain builders; the server decides who gets them and sends them.
import { formatSessionDateTime } from "../format";

/** Someone with a place in a session, as far as an email needs them. */
export interface Recipient {
  userId: string;
  email: string;
  name: string;
}

/**
 * A sign-up taken away from a performer, with the song it was for. With an
 * instrument, the song stayed but its slot was removed or made smaller.
 */
export interface LostSignup extends Recipient {
  songTitle: string;
  sessionTitle: string;
  startsAt: Date;
  instrument?: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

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
      `nothing you need to do.${EMAIL_SIGN_OFF}`,
  }));

const wasOrWere = (count: number) => (count === 1 ? "was" : "were");

/** Performers who lost a sign-up on a setlist, one email per person and session. */
export const setlistChangeEmails = (signups: LostSignup[]): EmailMessage[] => {
  const groups = new Map<string, LostSignup[]>();
  for (const signup of signups) {
    const key = `${signup.userId}\n${signup.sessionTitle}`;
    groups.set(key, [...(groups.get(key) ?? []), signup]);
  }
  return [...groups.values()].map((group) => {
    const [first] = group as [LostSignup, ...LostSignup[]];
    const when = `${first.sessionTitle} on ${formatSessionDateTime(first.startsAt.toISOString())}`;
    const songs = [
      ...new Set(
        group.flatMap((signup) => (signup.instrument ? [] : [signup.songTitle]))
      ),
    ];
    const places = [
      ...new Set(
        group.flatMap(({ instrument, songTitle }) =>
          instrument ? [`${instrument} in “${songTitle}”`] : []
        )
      ),
    ];
    const sentences = [
      songs.length > 0 &&
        `${songs.map((title) => `“${title}”`).join(", ")} ${wasOrWere(songs.length)} ` +
          `taken off the setlist of ${when}, so your sign-up for ` +
          `${songs.length === 1 ? "it" : "them"} was released.`,
      places.length > 0 &&
        `Your place${places.length === 1 ? "" : "s"} for ${places.join(", ")} at ` +
          `${when} ${wasOrWere(places.length)} released: the slot was removed or made smaller.`,
    ].filter(Boolean);
    return {
      to: first.email,
      subject: `Setlist change for ${first.sessionTitle}`,
      text: `Hi ${first.name},\n\n${sentences.join(" ")}${EMAIL_SIGN_OFF}`,
    };
  });
};
