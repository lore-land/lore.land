import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChamberSeedSpw, matchCastId } from './chamber-seed.mjs';

test('builds portable Spw chamber seed from chapter table data', () => {
  const spw = buildChamberSeedSpw({
    chapterNumber: 16,
    mood: 'boon',
    table: {
      bracework: { spw: '.{long_table & cold_sink}' },
      finds: [{ wonder: 'stacked-plate' }, { wonder: 'pie-dividers' }]
    }
  });
  assert.ok(spw.includes('chapter_16[boon]'));
  assert.ok(spw.includes('.{long_table & cold_sink}'));
  assert.ok(spw.includes('*stacked-plate'));
  assert.ok(spw.includes('(ch16)<chamber_seed>'));
});

test('matches Book One and Book Two cast names cleanly', () => {
  assert.equal(matchCastId('the washer-up (guest of honour)'), 'washer');
  assert.equal(matchCastId('Clem Furrow'), 'clem');
  assert.equal(matchCastId('Mr. BoonWAP'), 'boon');
  assert.equal(matchCastId('the canal lockkeeper'), 'lockkeeper');
  assert.equal(matchCastId('an anonymous bystander'), null);
});
