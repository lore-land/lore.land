import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readLevels } from './level-sheet.mjs';

test('a chapter level puts its multiline score and road under one numeric key', () => {
  const sheet = (head) => `!levels{
  #>level_16
  ${head}{
    %tempo[104] ~motif[0 4 7] *rhythm[scullery] .room["scullery_steam"] ~way["> . ^ *"]
    &kinds[pile, table] @cast[boof, boonwap] %egg[0]
  }
}
!rhythms{
  *scullery{ .steps["X...x...X...x..."] #says["A stray } from the score."] }
}`;

  const indexed = readLevels(sheet('^chapter[16]'));
  assert.deepEqual(indexed, readLevels(sheet('*ch16')));
  assert.deepEqual(indexed, readLevels(sheet('^chapter [ 16 ]')));
  assert.deepEqual(indexed.problems, []);
  const level = indexed.levels[16];
  assert.equal(level.tempo, 104);
  assert.equal(level.room, 'scullery_steam');
  assert.deepEqual(level.motif, [0, 4, 7]);
  assert.deepEqual(level.way, ['>', '.', '^', '*']);
  assert.deepEqual(level.leg.kinds, ['pile', 'table']);
  assert.deepEqual(level.leg.cast, ['boof', 'boon']);
  assert.equal(level.leg.egg, 0);
  assert.deepEqual(indexed.rhythms[level.rhythm].hits, [0, 4, 8, 12]);
});

test('chapter keys reject aliases and report duplicate levels before they can overwrite a score', () => {
  for (const key of ['"16"', '016', '16.0', '16, 17', 'n: 16', '0', '9007199254740992']) {
    const sheet = readLevels(`!levels{ ^chapter[${key}]{ %tempo[104] } }`);
    assert.deepEqual(sheet.levels, {});
    assert.equal(sheet.problems.length, 1, key);
  }

  const duplicate = readLevels('!levels{ ^chapter[16]{ %tempo[104] } *ch16{ %tempo[90] } }');
  assert.equal(duplicate.levels[16].tempo, 104);
  assert.deepEqual(duplicate.problems, ['Chapter 16 has more than one level.']);
});

test('an incomplete rain check cannot replace the live scene', () => {
  const scene = '!raincheck{ *clerk{ #offer["Under a roof."] } }';
  const { problems } = readLevels(scene);
  assert.ok(problems.some(line => line.includes('both speakers')));
  assert.ok(problems.some(line => line.includes('#answer')));
});
