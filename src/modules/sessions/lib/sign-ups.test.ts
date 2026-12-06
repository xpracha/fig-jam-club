import { describe, expect, it } from "vitest";

import type { SessionDetail, SessionState } from "../types";
import { joinQueue, leaveQueue, signOut, signUp } from "./sign-ups";

const lucie = { id: "lucie", name: "Lucie", surname: "Pokorná" };
const tomas = { id: "tomas", name: "Tomáš", surname: "Kovář" };
const me = { id: "me", name: "Demo", surname: "Demovič" };

const session = (status: SessionState = "SIGNUPS_OPEN"): SessionDetail => ({
  id: "britpop-night",
  title: "Britpop Night",
  startsAt: "2026-12-02T19:00:00+01:00",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status,
  theme: null,
  description: null,
  setlist: [
    {
      id: "1",
      position: 1,
      song: { id: "1", title: "Wonderwall", artist: "Oasis" },
      slots: [
        {
          instrument: "Microphone",
          capacity: 1,
          players: [lucie],
          queue: [tomas],
        },
        { instrument: "Drums", capacity: 1, players: [], queue: [] },
      ],
    },
  ],
});

const MIC = { itemId: "1", instrument: "Microphone" };
const DRUMS = { itemId: "1", instrument: "Drums" };
const queueOf = (s: SessionDetail) => s.setlist[0]?.slots[0]?.queue;
const playersOf = (s: SessionDetail, index = 0) =>
  s.setlist[0]?.slots[index]?.players;

describe("signUp", () => {
  it("takes a free place", () => {
    const s = session();

    expect(signUp(s, DRUMS, me)).toEqual({ ok: true });
    expect(playersOf(s, 1)).toEqual([me]);
  });

  it("refuses a full slot", () => {
    expect(signUp(session(), MIC, me)).toEqual({ ok: false, reason: "full" });
  });

  it("refuses someone who already plays another instrument of the song", () => {
    expect(signUp(session(), DRUMS, lucie)).toEqual({
      ok: false,
      reason: "otherInstrument",
    });
  });

  it("refuses someone who waits in another instrument's queue of the song", () => {
    expect(signUp(session(), DRUMS, tomas)).toEqual({
      ok: false,
      reason: "otherInstrument",
    });
  });

  it("refuses when sign-ups aren't open", () => {
    expect(signUp(session("DRAFT"), DRUMS, me)).toEqual({
      ok: false,
      reason: "closed",
    });
  });
});

describe("signOut", () => {
  it("gives the place to the first substitute", () => {
    const s = session();

    expect(signOut(s, MIC, lucie.id)).toEqual({ ok: true });
    expect(playersOf(s)).toEqual([tomas]);
    expect(queueOf(s)).toEqual([]);
  });

  it("leaves the place free when nobody waits", () => {
    const s = session();
    signUp(s, DRUMS, me);

    expect(signOut(s, DRUMS, me.id)).toEqual({ ok: true });
    expect(playersOf(s, 1)).toEqual([]);
  });

  it("refuses someone who doesn't play in the slot", () => {
    expect(signOut(session(), MIC, tomas.id)).toEqual({
      ok: false,
      reason: "notPlaying",
    });
  });
});

describe("joinQueue", () => {
  it("adds the person to the end of a full slot's queue", () => {
    const s = session();

    expect(joinQueue(s, MIC, me)).toEqual({ ok: true });
    expect(queueOf(s)).toEqual([tomas, me]);
  });

  it("refuses a slot that still has a free place", () => {
    expect(
      joinQueue(session(), { itemId: "1", instrument: "Drums" }, me)
    ).toEqual({ ok: false, reason: "notFull" });
  });

  it("refuses someone who already plays or waits in the slot", () => {
    expect(joinQueue(session(), MIC, lucie)).toEqual({
      ok: false,
      reason: "alreadyIn",
    });
    expect(joinQueue(session(), MIC, tomas)).toEqual({
      ok: false,
      reason: "alreadyIn",
    });
  });

  it("refuses someone who already plays another instrument of the song", () => {
    const s = session();
    signUp(s, DRUMS, me);

    expect(joinQueue(s, MIC, me)).toEqual({
      ok: false,
      reason: "otherInstrument",
    });
    expect(queueOf(s)).toEqual([tomas]);
  });

  it("refuses when sign-ups aren't open", () => {
    expect(joinQueue(session("SIGNUPS_CLOSED"), MIC, me)).toEqual({
      ok: false,
      reason: "closed",
    });
  });

  it("refuses an unknown slot", () => {
    expect(
      joinQueue(session(), { itemId: "9", instrument: "Bass" }, me)
    ).toEqual({ ok: false, reason: "notFound" });
  });
});

describe("leaveQueue", () => {
  it("takes the person out of the queue", () => {
    const s = session();

    expect(leaveQueue(s, MIC, tomas.id)).toEqual({ ok: true });
    expect(queueOf(s)).toEqual([]);
  });

  it("refuses someone who isn't in the queue", () => {
    expect(leaveQueue(session(), MIC, me.id)).toEqual({
      ok: false,
      reason: "notQueued",
    });
  });

  it("refuses when sign-ups aren't open", () => {
    expect(leaveQueue(session("FINISHED"), MIC, tomas.id)).toEqual({
      ok: false,
      reason: "closed",
    });
  });
});
