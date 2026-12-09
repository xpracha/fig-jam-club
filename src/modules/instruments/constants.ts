// Constants of the instruments module.

export const CATEGORY_NAME_MAX = 50;

export const CLUB_INSTRUMENT_QUANTITY_MAX = 99;

export const NAME_TAKEN = {
  ok: false,
  error: "An instrument with this name already exists",
} as const;

export const ALREADY_IN_INVENTORY =
  "This instrument is already in the inventory";
