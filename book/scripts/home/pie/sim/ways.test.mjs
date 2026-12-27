import test from 'node:test';
import assert from 'node:assert/strict';
import { WAYS, WAY_IDS, THING_IDS, PAIRS, HANDS, BOTH, LINE, takeUp, tickHands, waysNow, nameWith, together, catchPays, gridOf, pairId, stayOf, sliceOf, chargesWith, bowlWays, madeWays, waysMarks } from './ways.mjs';
import { SEQUENCES, bowlAfter } from './sequences.mjs';

test('two hands hold two ways: a third puts down the oldest, and the same one again is only held afresh', () => {
  let h = takeUp([], 'toss');
  h = tickHands(h, 1);
  h = takeUp(h, 'turn');
  h = takeUp(h, 'toss');
  assert.deepEqual(h.map((x) => x.id), ['toss', 'turn']);
  assert.equal(h[0].t, WAYS.toss.hold);
  h = takeUp(h, 'slow', { seconds: 7 });
  assert.equal(h.length, HANDS);
  assert.deepEqual(h.map((x) => x.id), ['slow', 'toss']);
  assert.equal(h[0].t, 7);
  assert.deepEqual(takeUp([], 'held'), [], 'held is how the pie is, not something to pick up');
  assert.deepEqual(takeUp(h, 'sideways').map((x) => x.id), ['slow', 'toss']);
  assert.deepEqual(tickHands(h, 5).map((x) => x.id), ['slow']);
  assert.deepEqual(waysNow(h, { poised: true }), ['held', 'toss', 'slow']);
});

test('a pie is named by how it was made', () => {
  assert.equal(nameWith('set jam', []), 'set jam');
  assert.equal(nameWith('set jam', ['time', 'toss', 'slow']), 'slow tossed set jam in time');
  assert.equal(waysMarks(['toss', 'nothing', 'time']), '^♪');
});

test('variety pays more than a habit, two ways more than two apart, and nothing pays for no way', () => {
  const first = catchPays('berry', ['toss']);
  const again = catchPays('berry', ['toss'], { seen: { 'berry:toss': 3 } });
  const both = catchPays('berry', ['toss', 'time']);
  assert.ok(first.filling > 0 && first.crust === 0);
  assert.ok(again.filling < first.filling && again.filling > 0);
  assert.ok(Math.abs(both.filling - first.filling * 2 * BOTH) < 1e-6);
  assert.deepEqual(catchPays('berry', []).pairs, []);
  assert.deepEqual(catchPays('gravel', ['toss']).pairs, []);
  THING_IDS.forEach((thing) => WAY_IDS.forEach((way) => {
    const p = catchPays(thing, [way]);
    assert.ok(p.crust + p.filling + p.slice + p.steady + p.heart > 0, `${thing} ${way} pays something`);
  }));
});

test('the grid counts what is stamped and says when a line is whole', () => {
  assert.equal(PAIRS.length, 25);
  assert.equal(gridOf({}).made, 0);
  const flour = Object.fromEntries(WAY_IDS.map((w) => [pairId('flour', w), 1]));
  const tossed = Object.fromEntries(THING_IDS.map((t) => [pairId(t, 'toss'), 2]));
  const g = gridOf({ ...flour, ...tossed });
  assert.deepEqual([g.things, g.ways, g.made], [['flour'], ['toss'], 9]);
  assert.equal(stayOf('toss', tossed), LINE.way);
  assert.equal(stayOf('turn', tossed), 1);
  assert.ok(catchPays('flour', ['turn'], { kept: flour }).crust > catchPays('flour', ['turn']).crust);
  assert.deepEqual(catchPays('flour', ['turn'], { kept: flour }).fresh, []);
  assert.deepEqual(catchPays('flour', ['turn']).fresh, ['flour:turn']);
});

test('how it is made is how it flies: every way changes something about a slice or how many there are', () => {
  const plain = sliceOf([]);
  WAY_IDS.forEach((way) => assert.notDeepEqual(sliceOf([way]), plain, way));
  assert.equal(chargesWith(3, []), 3);
  assert.equal(chargesWith(3, ['toss', 'time']), 5);
  assert.equal(chargesWith(3, ['slow']), 5);
});

test('the bowl keeps the ways of just what is still in it, and a recipe takes the ways of its own catches', () => {
  let bowl = []; let ways = [];
  const put = (item, how) => {
    const got = bowlAfter(bowl, item);
    if (got.made) { const made = madeWays(ways, how, SEQUENCES[got.made].length); bowl = []; ways = bowlWays(ways, how, 0); return { made: got.made, ways: made }; }
    bowl = got.bowl; ways = bowlWays(ways, how, bowl.length); return null;
  };
  put('berry', ['toss']); put('flour', ['slow']); put('flour', []);
  assert.deepEqual(bowl, ['flour', 'flour']);
  assert.deepEqual(ways, [['slow'], []], 'the berry went, and its toss with it');
  assert.deepEqual(put('berry', ['time']), { made: 'tempered', ways: ['slow', 'time'] });
  assert.deepEqual([bowl, ways], [[], []]);
  assert.deepEqual(together([['time'], ['toss', 'time'], []]), ['toss', 'time']);
});
