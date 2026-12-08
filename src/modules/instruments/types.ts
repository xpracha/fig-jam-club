/** An instrument category (INSTRUMENT_CATEGORY in docs/erd) with how many slots use it. */
export interface InstrumentCategory {
  id: string;
  name: string;
  active: boolean;
  slotCount: number;
}

/** A category on the admin page, with how many profiles list it. */
export interface InstrumentCategoryWithUsage extends InstrumentCategory {
  playerCount: number;
}
