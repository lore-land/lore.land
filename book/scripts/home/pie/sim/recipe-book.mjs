// @ts-check

import { RECIPES } from './recipes.mjs';

export const RECIPE_BOOK_KEY = 'lore.pie.recipes.v1';
export const RECIPE_LEDGER_THRESHOLD = 3;

const localStore = () => {
  try { return typeof window === 'undefined' ? null : window.localStorage; }
  catch { return null; }
};

/** @typedef {{ chapter: number, at: string }} RecipeDiscovery */

/** @param {Pick<Storage, 'getItem' | 'setItem'> | null} [storage] @returns {Record<string, RecipeDiscovery>} */
export function readRecipeDiscoveries(storage = localStore()) {
  try {
    const parsed = JSON.parse(storage?.getItem(RECIPE_BOOK_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([id, value]) => {
      if (!/^[a-z][a-z0-9_-]{0,39}$/.test(id) || !value || typeof value !== 'object') return [];
      return [[id, {
        chapter: Math.max(0, Number(value.chapter) || 0),
        at: typeof value.at === 'string' ? value.at : ''
      }]];
    }));
  } catch {
    return {};
  }
}

/**
 * Keep the first bake of a recipe. Re-baking it never changes its original discovery or adds progress.
 * @param {string} id
 * @param {number} chapter
 * @param {{ storage?: Pick<Storage, 'getItem' | 'setItem'> | null, at?: string }} [options]
 */
export function keepRecipeDiscovery(id, chapter, { storage = localStore(), at = new Date().toISOString().slice(0, 10) } = {}) {
  const discoveries = readRecipeDiscoveries(storage);
  if (!RECIPES[id]) return { newlyDiscovered: false, count: Object.keys(discoveries).length, discoveries };
  if (discoveries[id]) return { newlyDiscovered: false, count: Object.keys(discoveries).length, discoveries };

  discoveries[id] = { chapter: Math.max(0, Number(chapter) || 0), at };
  try { storage?.setItem(RECIPE_BOOK_KEY, JSON.stringify(discoveries)); } catch { /* the bake still happened */ }
  return { newlyDiscovered: true, count: Object.keys(discoveries).length, discoveries };
}