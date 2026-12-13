import { expect, it } from 'vitest';
import { mergePages, parseSourceRef } from '../src/data/sourceRef.ts';

it('rozloží odkaz na zdroj', () => {
  expect(parseSourceRef('src-001')).toEqual({ id: 'src-001' });
  expect(parseSourceRef('src-001:77–79')).toEqual({ id: 'src-001', pages: '77–79' });
});

it('seřadí strany a vynechá zahrnuté', () => {
  expect(mergePages(['82', '36', '81–82', '36'])).toEqual(['36', '81–82']);
});
