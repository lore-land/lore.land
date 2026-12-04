import { withSiteBase } from '../modules/spw-routing.mjs?v=2026_03_02.A';

export const spwPrelude = `#[canon]{
  ~[series]{ title: "Lore.Land" chapters: 26 }
  ^[intent]{ "publish the world so it can be returned to" }
  ![pillars]{ worldbuilding | code-craft | marketing | intrigue }
}`;

/* The chapter list lives in each chapter's JSON and is written into index.html and catalog.json by
 * build-chapters.mjs; this module keeps only what the home script uses. */

export function chapterHref(number) {
  return withSiteBase(`/book/chapter/${String(number).padStart(2, '0')}`);
}
