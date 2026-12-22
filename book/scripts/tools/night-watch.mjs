// @ts-check
// node book/scripts/tools/night-watch.mjs glommbgo     → preview all eight turns
// node book/scripts/tools/night-watch.mjs '<watch URL>' [ISO time] → resolve only due turns
import { readWatch, watchAt, validPlan, TURN_MS } from '../home/night-watch.mjs';

const [input = '', at] = process.argv.slice(2);
const params = new URL(input, 'https://lore.land').searchParams;
const plan = params.get('plan') || input;
const live = readWatch(params.get('watch'));
const preview = !live && validPlan(plan);
const watch = preview ? { plan, start: 0 } : live;
if (!watch) throw new Error('Provide a watch link or eight orders (g r m z o b l n).');
const now = preview ? 8 * TURN_MS : at ? Date.parse(at) : Date.now();
console.log(JSON.stringify(watchAt(watch, now), null, 2));
