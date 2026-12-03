import "server-only";
import { MOCK_INSTRUMENTS } from "./mock";
import type { Instrument } from "./types";

export const listInstruments = async (): Promise<Instrument[]> => {
  await Promise.resolve();
  return MOCK_INSTRUMENTS;
};

/** Instruments that can be offered in a session or picked on a profile (business rule 7). */
export const listActiveInstruments = async (): Promise<Instrument[]> => {
  const instruments = await listInstruments();
  return instruments.filter((i) => i.active);
};
