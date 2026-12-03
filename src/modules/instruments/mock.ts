import type { Instrument } from "./types";

export const MOCK_INSTRUMENTS: Instrument[] = [
  { id: "vocals", name: "Vocals", active: true, slotCount: 18 },
  { id: "guitar", name: "Guitar", active: true, slotCount: 22 },
  { id: "bass", name: "Bass", active: true, slotCount: 20 },
  { id: "drums", name: "Drums", active: true, slotCount: 19 },
  { id: "keys", name: "Keys", active: true, slotCount: 15 },
  { id: "sax", name: "Saxophone", active: true, slotCount: 4 },
  { id: "violin", name: "Violin", active: false, slotCount: 3 },
];
