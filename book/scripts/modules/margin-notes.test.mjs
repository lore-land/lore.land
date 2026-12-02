// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOSPITALITY_MOVES,
  inspectMarginSlip,
  buildMarginSlipUrl,
  readIncomingMarginSlip
} from './margin-notes.mjs';

test('all six hospitality grammar moves validate and round-trip through #spw64=', () => {
  assert.equal(HOSPITALITY_MOVES.length, 6);
  for (const move of HOSPITALITY_MOVES) {
    const built = buildMarginSlipUrl(move.spw, 'https://lore.land/book/chapter/23/');
    assert.equal(built.ok, true, `expected ${move.id} to build`);
    assert.match(built.url, /^https:\/\/lore\.land\/book\/chapter\/23\/#spw64=/);
    const incoming = readIncomingMarginSlip(built.url);
    assert.ok(incoming);
    assert.equal(incoming.spw, move.spw);
    assert.ok(incoming.roles.length >= 1);
  }
});

test('margin slips refuse =audience[pg13], withheld names, compass words, and plain unmarked chat', () => {
  assert.equal(inspectMarginSlip('=audience[pg13] *voucher{ warm }').ok, false);
  assert.equal(inspectMarginSlip('*voucher{ WAPboy }').ok, false);
  assert.equal(inspectMarginSlip('~intro{ walk northward }').ok, false);
  assert.equal(inspectMarginSlip('just plain words without any sigil').ok, false);
  assert.equal(readIncomingMarginSlip('#spw64=not_valid_$$$'), null);
});
