import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../../content/chapters/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
const chapters = readdirSync(dir).filter(file => /^\d\d\.json$/.test(file)).map(read);
const { tropes } = read('../world/tropes.json');

test('each fork has two distinct playable readings and every link follows a shared trope', () => {
  for (const { chapterNumber: n, crossroads } of chapters) {
    const { choices, question, workings } = crossroads;
    assert.ok(question);
    assert.equal(choices.length, 2);
    assert.equal(new Set(choices.map(c => c.chapter)).size, 2);
    for (const { act, scene, thread, chapter } of choices) {
      const path = tropes.find(t => t.name === thread)?.faces.story.chambers;
      assert.ok(act && scene && chapter !== n && chapters.some(c => c.chapterNumber === chapter));
      assert.ok(path?.includes(n) && path.includes(chapter), n + ' → ' + chapter);
    }
    if (workings) assert.ok(chapters.find(c => c.chapterNumber === workings.chapter)?.crossroads.workings);
  }
});
