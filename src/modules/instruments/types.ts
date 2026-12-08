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

/** A category the club owns, and how many pieces (CLUB_INSTRUMENT, INST-3). */
export interface ClubInstrument {
  id: string;
  categoryId: string;
  name: string;
  /** false: the category was removed, the club may still own the pieces. */
  active: boolean;
  quantity: number;
}
