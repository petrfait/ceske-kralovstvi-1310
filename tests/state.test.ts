import { describe, expect, it } from 'vitest';
import { formatState, type Known, parseState } from '../src/state.ts';

const known: Known = {
  yearFrom: 1310,
  yearTo: 1330,
  yearDefault: 1310,
  places: ['loket', 'cheb'],
  holders: ['kral', 'cirkev', 'neznamy'],
  types: ['kralovske-mesto', 'hrad'],
};
const parse = (search: string) => parseState(search, known);

describe('stav v adrese', () => {
  it('přečte rok, místo i filtry', () => {
    expect(parse('?rok=1318&misto=loket&drzitel=kral,cirkev&typ=hrad')).toEqual({
      year: 1318,
      place: 'loket',
      holders: ['kral', 'cirkev'],
      types: ['hrad'],
    });
  });

  it('prázdná adresa je výchozí stav a ten se do adresy nevypisuje', () => {
    expect(parse('')).toEqual({ year: 1310, holders: [], types: [] });
    expect(formatState(parse(''), 1310)).toBe('');
  });

  it('rok ořízne na rozsah a nesmysl nahradí výchozím', () => {
    expect(parse('?rok=1200').year).toBe(1310);
    expect(parse('?rok=9999').year).toBe(1330);
    expect(parse('?rok=-5').year).toBe(1310);
    for (const bad of ['abc', '', '1318.5', '1e3', 'NaN']) expect(parse(`?rok=${bad}`).year).toBe(1310);
  });

  it('neznámé hodnoty tiše vynechá a opakované sloučí', () => {
    expect(parse('?misto=vresov&drzitel=kral,nikdo,kral&typ=vesnice')).toEqual({
      year: 1310,
      holders: ['kral'],
      types: [],
    });
  });

  it('zápis a čtení se shodují', () => {
    const search = '?rok=1318&misto=loket&drzitel=kral,neznamy&typ=kralovske-mesto,hrad';
    expect(formatState(parse(search), 1310)).toBe(search);
  });
});
