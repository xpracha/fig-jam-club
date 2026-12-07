/**
 * Compact venue for tight spaces, derived from the full one: the part after
 * the last comma, without a leading "Room". "FI MUNI, Room A217" → "A217".
 */
export const toVenueShort = (venue: string): string => {
  const last = venue.split(",").at(-1)?.trim() ?? "";
  const short = last.replace(/^room\s+/iu, "").trim();
  return (short || venue.trim()).slice(0, 30);
};
