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

  it('odhalí chybu tvaru proti schématu', () => {
    expect(errorsAfter((d) => { d.places[0]!.type = 'vesnice' as never; })).toContain('/type');
  });
});
