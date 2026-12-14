import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rememberLine } from './reread.mjs';
import { narrate, createPacer } from '../../pie-pacing.mjs';
import { handleVector } from '../tune/scene.mjs';

test('rereading keeps distinct versions of the same event, up to twelve per stream', () => {
  const entries = [];
  const line = { chapter: 1, title: 'Door', text: 'It opens.' };
  rememberLine(entries, line);
  rememberLine(entries, { ...line });
  assert.equal(entries.length, 1);
  rememberLine(entries, { ...line, text: 'Again.' });
  rememberLine(entries, { ...line, chapter: 2, text: 'Again.' });
  assert.equal(entries.length, 3);
  for (let i = 1; i <= 12; i++) rememberLine(entries, { ...line, text: String(i) });
  assert.equal(entries.length, 12);
  assert.equal(entries[0].text, '1');
});

test('reduced narration preserves urgent cues and an optional layer of story beats', () => {
  const note = { title: 'A meeting', kind: 'meeting' };
  for (const mode of ['all', 'key', 'pause']) assert.ok(narrate(mode, { ...note, urgent: true }));
  assert.ok(narrate('key', note));
  assert.ok(narrate('key', { ...note, kind: 'note', weight: 2 }));
  assert.ok(!narrate('pause', note));
  assert.ok(!narrate('key', { ...note, kind: 'note' }));
  assert.ok(narrate('all', { ...note, kind: 'note' }));
});

test('a fresh carry starts without a prior hold or folded notes', () => {
  const pacer = createPacer();
  pacer.hold(40);
  for (let i = 0; i < 12; i++) pacer.offer({ title: String(i) }, 1);
  pacer.startCarry(2);
  assert.equal(pacer.offer({ title: 'Opening' }, 2)?.title, 'Opening');
  assert.deepEqual(pacer.drain(), []);
});

test('reading and mixing preferences leave the shelf balance alone', () => {
  assert.deepEqual(handleVector({ master: 0, score: 0.5, signals: 1, effects: 1, ambience: 0.25, focus: 'strong', narration: 'key' }), handleVector({}));
});
