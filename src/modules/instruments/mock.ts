import type { Instrument } from "./types";

export const MOCK_INSTRUMENTS: Instrument[] = [
  {
    id: "vocals",
    name: "Vocals",
    active: true,
    quantityAvailable: 3,
    slotCount: 18,
  },
  {
    id: "guitar",
    name: "Guitar",
    active: true,
    quantityAvailable: 2,
    slotCount: 22,
  },
  {
    id: "bass",
    name: "Bass",
    active: true,
    quantityAvailable: 1,
    slotCount: 20,
  },
  {
    id: "drums",
    name: "Drums",
    active: true,
    quantityAvailable: 1,
    slotCount: 19,
  },
  {
    id: "keys",
    name: "Keys",
    active: true,
    quantityAvailable: 1,
    slotCount: 15,
  },
  {
    id: "sax",
    name: "Saxophone",
    active: true,
    quantityAvailable: 1,
    slotCount: 4,
  },
  {
    id: "violin",
    name: "Violin",
    active: false,
    quantityAvailable: 1,
    slotCount: 3,
  },
];
