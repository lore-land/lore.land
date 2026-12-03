// @ts-check

const EPISODES = Object.freeze([
  Object.freeze({
    id: 'warm-furrow',
    chapter: 1,
    title: 'The warm furrow',
    opening: 'You ask Boof, “Do we have to hurry?”',
    continuation: 'She noses the frost. “No. The thaw comes with us.”'
  }),
  Object.freeze({
    id: 'missing-thursday',
    chapter: 14,
    title: 'The missing Thursday',
    opening: 'You ask Boof, “Can you find the day they left out?”',
    continuation: 'She follows its scent to the edge of the frost. “I can find where it still belongs.”'
  }),
  Object.freeze({
    id: 'great-table',
    chapter: 26,
    title: 'A place at the Great Table',
    opening: 'You ask Boof, “When is the table ready?”',
    continuation: 'She settles by the open place. “When someone arrives at their own pace.”'
  })
]);

/** A small optional exchange at three turns in the book. @param {number} chapter */
export function wonderEpisodeFor(chapter) {
  return EPISODES.find((episode) => episode.chapter === Math.round(Number(chapter))) || null;
}

export { EPISODES as WONDER_EPISODES };