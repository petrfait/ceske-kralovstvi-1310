import { describe, expect, it } from 'vitest';
import { loadDataset, loadSchemas } from '../scripts/loadData.ts';
import { validateData, type Dataset } from '../scripts/validateData.ts';

const schemas = loadSchemas();
const errorsAfter = (change: (data: Dataset) => void) => {
  const data = loadDataset();
  change(data);
  return validateData(data, schemas).errors.join('\n');
};

describe('validace dat', () => {
  it('skutečná data projdou', () => {
    expect(errorsAfter(() => {})).toBe('');
  });

  it('odhalí překryv období', () => {
    expect(errorsAfter((d) => { d.places[0]!.periods.push({ ...d.places[0]!.periods[0]!, from: 1320 }); })).toContain('překrývá');
  });

  it('odhalí neznámého držitele, zdroj a opakované id', () => {
    expect(errorsAfter((d) => { d.places[0]!.periods[0]!.holder = 'nikdo'; })).toContain('neznámý držitel');
    expect(errorsAfter((d) => { d.places[0]!.periods[0]!.sources = ['src-999']; })).toContain('neznámý zdroj');
    expect(errorsAfter((d) => { d.places.push(d.places[0]!); })).toContain('opakované id');
  });

  it('nedovolí vyšší jistotu bez zdroje nebo jen s encyklopedií', () => {
    expect(errorsAfter((d) => { d.places[0]!.periods[0]!.sources = []; })).toContain('nejiste');
    expect(errorsAfter((d) => { d.places[0]!.periods[0]!.sources = ['src-012']; })).toContain('nejiste');
  });

  it('událost má buď místo, nebo souřadnice se jménem', () => {
    const byId = (d: Dataset, id: string) => d.events.find((e) => e.id === id)!;
    expect(errorsAfter((d) => { delete byId(d, 'domazlicky-smir').place; })).toContain('buď „place“');
    expect(errorsAfter((d) => { Object.assign(byId(d, 'domazlicky-smir'), { coords: [49, 13], placeName: 'X' }); })).toContain('buď „place“');
    expect(errorsAfter((d) => { delete byId(d, 'bitva-u-muhldorfu').placeName; })).toContain('placeName');
    expect(errorsAfter((d) => { byId(d, 'domazlicky-smir').place = 'vresov'; })).toContain('neznámé místo');
  });

  it('událost má skutečné datum ve sledovaném rozsahu', () => {
    expect(errorsAfter((d) => { d.events[0]!.date = '1318-04-31'; })).toContain('neexistuje');
    expect(errorsAfter((d) => { d.events[0]!.date = '1346-08-26'; })).toContain('mimo sledovaný rozsah');
  });

  it('odhalí chybu tvaru proti schématu', () => {
    expect(errorsAfter((d) => { d.places[0]!.type = 'vesnice' as never; })).toContain('/type');
  });
});
