import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER_RULES, chapterRuleFor, listChapterRules, chapterKnockScale } from './chapter-rules.mjs';

test('every Book Two chapter 16..26 has a named chapter rule with Spw notation', () => {
  const list = listChapterRules();
  assert.equal(list.length, 11);
  for (let ch = 16; ch <= 26; ch += 1) {
    const rule = chapterRuleFor(ch);
    assert.ok(rule, `expected rule for chapter ${ch}`);
    assert.equal(rule.chapter, ch);
    assert.ok(rule.spw.length > 0);
    assert.ok(rule.says.length > 0);
  }
  assert.equal(chapterRuleFor(1), null);
});

test('ch19 silver_trail softens Bonk glass pane knocks by half', () => {
  const r19 = chapterRuleFor(19);
  assert.equal(chapterKnockScale(r19, 'pane'), 0.5);
  assert.equal(chapterKnockScale(r19, 'post'), 1);
  assert.equal(chapterKnockScale(CHAPTER_RULES[16], 'pane'), 1);
});
