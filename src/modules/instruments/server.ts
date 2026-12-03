import "server-only";
import { MOCK_INSTRUMENTS } from "./mock";
import type {
  AddInstrumentInput,
  RenameInstrumentInput,
  SetInstrumentActiveInput,
} from "./schemas";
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

export const getInstrument = async (
  id: string
): Promise<Instrument | undefined> => {
  const instruments = await listInstruments();
  return instruments.find((i) => i.id === id);
};

/** Names are unique (ERD), compared case-insensitively. */
export const isInstrumentNameTaken = async (
  name: string,
  exceptId?: string
) => {
  const instruments = await listInstruments();
  return instruments.some(
    (i) => i.id !== exceptId && i.name.toLowerCase() === name.toLowerCase()
  );
};

export const addInstrument = async (
  input: AddInstrumentInput
): Promise<void> => {
  await Promise.resolve();
  MOCK_INSTRUMENTS.push({
    id: crypto.randomUUID(),
    active: true,
    slotCount: 0,
    ...input,
  });
};

export const renameInstrument = async ({
  id,
  name,
}: RenameInstrumentInput): Promise<void> => {
  const instrument = await getInstrument(id);
  if (instrument) {
    instrument.name = name;
  }
};

export const setInstrumentActive = async ({
  id,
  active,
}: SetInstrumentActiveInput): Promise<void> => {
  const instrument = await getInstrument(id);
  if (instrument) {
    instrument.active = active;
  }
};
