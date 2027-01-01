import test from 'node:test'; import assert from 'node:assert';
import { check, split, tidyScan, expandUpcE } from '../lib/rules.ts';
const v = (t, x = {}) => check({ name: '', ingredients: split(t), packaging: [], complete: true, ...x }).verdict;
test('verdicts', () => {
  for (const t of ['Aqua, Propylparaben', 'Agua, propilparabeno', 'Diethyl phthalate', 'Oxybenzone (6%)', 'PTFE nonstick coating', 'Isobutylparaben']) assert.equal(v(t), 'avoid', t);
  for (const t of ['Water, Methylparaben', 'Water, parfum', 'Pork, salt (sodium nitrite)', 'Red No. 3']) assert.equal(v(t), 'care', t);
  for (const t of ['Water, 1,2-Hexanediol', 'polyethylene terephthalate', 'Paraben-free, water', 'Benzophenone-4', 'Red 30']) assert.equal(v(t), 'ok', t);
});
test('missing or partial lists are never called clear', () => { assert.equal(v(''), 'na'); assert.equal(v('eau', { complete: false }), 'na'); });
test('additive codes and nutrition', () => { assert.equal(v('viande', { complete: false, additives: ['E250'] }), 'care'); assert.equal(v('sugar', { nutri: 'e' }), 'care'); });
test('helpers', () => {
  assert.deepEqual(split(tidyScan('Hair care\nINGREDIENTS: Water, Propyl-\nparaben,\nCitric acid.')), ['Water', 'Propylparaben', 'Citric acid']);
  assert.equal(expandUpcE('04252614'), '042100005264'); assert.equal(expandUpcE('01234565'), '012345000065');
});
