// Checks the movie list for the desk cube. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cubePicks, cubeTitle, DAYS, PER_DAY } from '../scripts/cube-picks.mjs';

const movies = JSON.parse(fs.readFileSync(new URL('../data/movies.json', import.meta.url))).movies;
const start = new Date(2026, 11, 20);
const lines = cubePicks({ movies, log: [], start });
const on = (d, list = lines) => list.filter((l) => l.startsWith(d));

test('cube list: every line has a date, a printable title, a year and a length', () => {
  for (const l of lines) assert.match(l, /^\d{4}-\d{2}-\d{2}\|[A-Z0-9.:\-/?!(),' ]{1,60}\|\d{1,4}\|\d{1,3}$/, l);
});
test('cube list: a full set for each day, no movie twice in a day', () => {
  assert.equal(lines.length, DAYS * PER_DAY);
  for (let d = 20; d <= 31; d++) assert.equal(new Set(on(`2026-12-${d}`)).size, PER_DAY);
});
test('cube list: the same movie does not lead two nights in a week', () => {
  const leads = [];
  for (let d = 0; d < DAYS; d++) leads.push(lines[d * PER_DAY].split('|')[1]);
  for (let i = 0; i < leads.length; i++) assert.ok(!leads.slice(Math.max(0, i - 6), i).includes(leads[i]), leads[i]);
});
test('cube list: Christmas Eve leads with a Christmas movie', () => {
  const xmas = movies.filter((m) => (m.vibes || []).includes('christmas')).map((m) => cubeTitle(m.title));
  assert.ok(xmas.includes(on('2026-12-24')[0].split('|')[1]), on('2026-12-24')[0]);
});
test('cube list: same day gives the same picks, and a watched movie drops out', () => {
  assert.deepEqual(cubePicks({ movies, log: [], start }), lines);
  const lead = lines[0].split('|')[1];
  const id = movies.find((m) => cubeTitle(m.title) === lead).id;
  const after = cubePicks({ movies, log: [{ movieId: id, date: '2026-12-19' }], start });
  assert.ok(!after.some((l) => l.includes(`|${lead}|`)));
});
test('cube titles: accents and symbols become plain letters', () => {
  assert.equal(cubeTitle('Amélie & Léon — Director’s Cut'), "AMELIE AND LEON - DIRECTOR'S CUT");
});
