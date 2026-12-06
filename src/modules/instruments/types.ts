export interface Instrument {
  id: string;
  name: string;
  active: boolean;
  quantityAvailable: number;
  slotCount: number;
}

/** An instrument on the admin inventory page. */
export interface InventoryInstrument extends Instrument {
  playerCount: number;
}
