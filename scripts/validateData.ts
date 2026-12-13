import { Ajv } from 'ajv';
import { YEAR_FROM, YEAR_TO } from '../src/config.ts';
import { eventYear, isRealDate } from '../src/data/events.ts';
import { rowsInRange } from '../src/data/ownership.ts';
import { parseSourceRef } from '../src/data/sourceRef.ts';
import type { HistoricalEvent, Holder, Place, Source } from '../src/data/types.ts';

export interface Dataset {
  holders: Holder[];
  places: Place[];
  events: HistoricalEvent[];
  sources: Source[];
}
export type Schemas = Record<keyof Dataset, object>;
export interface Report {
  errors: string[];
  warnings: string[];
}

export function validateData(data: Dataset, schemas: Schemas): Report {
  const errors: string[] = [];
  const warnings: string[] = [];

  const ajv = new Ajv({ allErrors: true, allowUnionTypes: true, strictTuples: false });
  for (const key of Object.keys(schemas) as (keyof Dataset)[]) {
    const check = ajv.compile(schemas[key]);
    if (check(data[key])) continue;
    for (const e of check.errors ?? []) {
      const index = Number(e.instancePath.split('/')[1]);
      const id = (data[key] as { id?: string }[])[index]?.id ?? '?';
      errors.push(`${key}.json [${id}] ${e.instancePath}: ${e.message}`);
    }
  }
  // Další kontroly spoléhají na správný tvar dat.
  if (errors.length > 0) return { errors, warnings };

  for (const key of Object.keys(data) as (keyof Dataset)[]) {
    const seen = new Set<string>();
    for (const { id } of data[key]) {
      if (seen.has(id)) errors.push(`${key}.json: opakované id „${id}“`);
      seen.add(id);
    }
  }

  const holderIds = new Set(data.holders.map((h) => h.id));
  const placeIds = new Set(data.places.map((p) => p.id));
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const usedHolders = new Set<string>();
  const usedSources = new Set<string>();

  const checkSources = (where: string, refs: string[]) => {
    for (const ref of refs) {
      const { id } = parseSourceRef(ref);
      usedSources.add(id);
      if (!sources.has(id)) errors.push(`${where}: neznámý zdroj „${ref}“`);
    }
  };
  /** Bez zdroje, nebo jen s encyklopedií, smí být údaj nanejvýš „nejiste“. */
  const checkCertainty = (where: string, certainty: string, refs: string[]) => {
    const solid = refs.some((r) => {
      const source = sources.get(parseSourceRef(r).id);
      return source !== undefined && source.kind !== 'encyklopedie';
    });
    if (!solid && certainty !== 'nejiste') {
      errors.push(`${where}: bez samostatného zdroje musí být certainty „nejiste“`);
    }
  };

  for (const place of data.places) {
    const at = `places.json [${place.id}]`;
    checkSources(at, place.sources ?? []);

    const sorted = [...place.periods].sort((a, b) => a.from - b.from);
    sorted.forEach((period, i) => {
      const where = `${at} období ${period.from}–${period.to ?? '…'}`;
      if (period.to !== null && period.to < period.from) errors.push(`${where}: konec je před začátkem`);
      const previous = sorted[i - 1];
      if (previous && (previous.to === null || previous.to >= period.from)) {
        errors.push(`${where}: překrývá se s obdobím ${previous.from}–${previous.to ?? '…'}`);
      }
      if (!holderIds.has(period.holder)) errors.push(`${where}: neznámý držitel „${period.holder}“`);
      usedHolders.add(period.holder);
      checkSources(where, period.sources);
      checkCertainty(where, period.certainty, period.sources);
    });

    for (const row of rowsInRange(place, YEAR_FROM, YEAR_TO)) {
      if (!row.period) warnings.push(`${at}: v letech ${row.from}–${row.to} chybí držitel (zobrazí se šedě)`);
    }
  }

  for (const event of data.events) {
    const at = `events.json [${event.id}]`;
    if (event.place !== undefined && !placeIds.has(event.place)) {
      errors.push(`${at}: neznámé místo „${event.place}“`);
    }
    if ((event.place === undefined) === (event.coords === undefined)) {
      errors.push(`${at}: má mít buď „place“, nebo „coords“ s „placeName“`);
    }
    if (!isRealDate(event.date)) errors.push(`${at}: datum „${event.date}“ neexistuje`);
    const year = eventYear(event);
    if (year < YEAR_FROM || year > YEAR_TO) errors.push(`${at}: rok ${year} je mimo sledovaný rozsah`);
    checkSources(at, event.sources);
    checkCertainty(at, event.certainty, event.sources);
  }

  const colors = new Map<string, string>();
  for (const holder of data.holders) {
    const twin = colors.get(holder.color);
    if (twin) errors.push(`holders.json [${holder.id}]: stejná barva jako „${twin}“`);
    colors.set(holder.color, holder.id);
    if (!usedHolders.has(holder.id)) warnings.push(`holders.json [${holder.id}]: držitel se nikde nepoužívá`);
  }
  for (const id of sources.keys()) {
    if (!usedSources.has(id)) warnings.push(`sources.json [${id}]: zdroj se nikde nepoužívá`);
  }
  return { errors, warnings };
}
