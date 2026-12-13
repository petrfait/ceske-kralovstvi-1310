import { readFileSync } from 'node:fs';
import type { Dataset, Schemas } from './validateData.ts';

const read = (path: string) =>
  JSON.parse(readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8'));

const KEYS = ['holders', 'places', 'events', 'sources'] as const;

export const loadDataset = () =>
  Object.fromEntries(KEYS.map((k) => [k, read(`${k}.json`)])) as unknown as Dataset;
export const loadSchemas = () =>
  Object.fromEntries(KEYS.map((k) => [k, read(`schema/${k}.schema.json`)])) as Schemas;
