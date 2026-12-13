export type Certainty = 'jiste' | 'pravdepodobne' | 'nejiste';
export type PlaceType = 'kralovske-mesto' | 'poddanske-mesto' | 'cirkevni' | 'hrad';

export interface Holder {
  id: string;
  name: string;
  short: string;
  color: string;
  note?: string;
  fictional?: boolean;
}

export interface Period {
  from: number;
  /** `null` = trvá přes konec sledovaného rozsahu. */
  to: number | null;
  holder: string;
  certainty: Certainty;
  sources: string[];
  note?: string;
}

export interface Place {
  id: string;
  name: string;
  historicalName?: string;
  type: PlaceType;
  coords: [number, number];
  region: string;
  /** 1 = popisek vždy, 2 = i při malém přiblížení, jinak až zblízka. */
  labelPriority?: 1 | 2;
  periods: Period[];
  description: string;
  highlights: string[];
  sources?: string[];
  inBooks?: string;
  plan?: string;
  fictional?: boolean;
}

export interface Source {
  id: string;
  kind: string;
  author?: string;
  title: string;
  publisher?: string;
  year?: number;
  pages?: string;
  url?: string;
  note?: string;
}

export interface HistoricalEvent {
  id: string;
  date: string;
  title: string;
  /** Místo z places.json. Když v mapě není, má událost místo něj `coords` a `placeName`. */
  place?: string;
  coords?: [number, number];
  placeName?: string;
  description: string;
  certainty: Certainty;
  sources: string[];
  fictional?: boolean;
}

export interface River {
  name: string;
  rank: 1 | 2 | 3;
  lines: [number, number][][];
}

export interface Borders {
  note: string;
  bounds: [[number, number], [number, number]];
  regions: { id: string; from?: number; to?: number; ring: [number, number][] }[];
}
