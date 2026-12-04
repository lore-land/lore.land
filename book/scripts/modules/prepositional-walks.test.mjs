import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProseSpw } from './spw-ast.mjs';
import { parse } from '../vendor/spw-seed.mjs';
import { readPrepositionalWalks } from '../../../.spw/tools/prepositional-walks.mjs';

const sample = `^walk[return_trip]{
  &with[@porter]
  ~from[arch_courtesy]{ ~"../chapters/25.spw#chapter_25" }
  ~to[parcel_gate]{ ~"../chapters/15.spw#chapter_15" }
}`;

function read(text) {
  const parsed = parseProseSpw(text, parse);
  assert.ok(parsed.whole);
  return readPrepositionalWalks(parsed.ast);
}

test('walks preserve authored route order and address rooms by signature', () => {
  const { walks, problems } = read(sample);
  assert.deepEqual(problems, []);
  assert.deepEqual(walks[0].stops.map(({ href }) => href), [
    '/book/chapter/25/#room:arch_courtesy',
    '/book/chapter/15/#room:parcel_gate'
  ]);
});

test('a complete workbench parse can still name the wrong chapter anchor or a missing room', () => {
  assert.match(read(sample.replace('#chapter_15', '#chapter_14')).problems.join(), /does not name an anchor/);
  assert.match(read(sample.replace('[parcel_gate]', '[room_moved_away]')).problems.join(), /0 rooms named/);
});

test('a well-formed operation in the wrong order cannot become a walk', () => {
  const result = read(sample.replace('~to[parcel_gate]', '~through[parcel_gate]'));
  assert.deepEqual(result.walks, []);
  assert.match(result.problems.join(), /stop 2 needs ~to/);
});
