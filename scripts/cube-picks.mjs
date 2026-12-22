// Writes the "tonight's movie" list for Ken's holographic desk cube.
// Usage: node scripts/cube-picks.mjs <output file>
// One line per pick, several per day so the cube can deal another one:
//   2026-12-22|TITLE IN CAPITALS|1984|107
// Uses the same picking rules as the app. The list runs 45 days ahead because the
// robot only runs when something changes and on the 1st of each month.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deal, defaultTime, isoDate, mulberry32, nextHoliday } from '../js/picker.js';

export const DAYS = 45;
export const PER_DAY = 6;

// The cube's tiny font has capitals, digits and a little punctuation.
export function cubeTitle(title) {
  return String(title).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/&/g, ' and ')
    .toUpperCase().replace(/[^A-Z0-9.:\-/?!(),' ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function cubePicks({ movies, log, start, days = DAYS, perDay = PER_DAY }) {
  const lines = [];
  const leads = []; // the last week's first picks, so the same movie doesn't lead every night
  for (let d = 0; d < days; d++) {
    const now = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d, 19, 0);
    const date = isoDate(now);
    const rng = mulberry32(Number(date.replace(/-/g, ''))); // same day, same picks
    const today = [];
    const exclude = new Set(leads);
    // Weeknights default to under 90 minutes. On a holiday or its eve, allow a full-length movie.
    const holiday = (nextHoliday(now)?.days ?? 99) <= 1;
    const time = holiday ? 'mid' : defaultTime(now);
    for (let round = 0; today.length < perDay && round < 4; round++) {
      const { picks } = deal({ movies, log, mood: null, time, now, weather: null, exclude, rng });
      for (const p of picks) {
        if (today.length < perDay && !today.includes(p.movie)) today.push(p.movie);
        exclude.add(p.movie.id);
      }
    }
    if (today.length) leads.push(today[0].id);
    if (leads.length > 7) leads.shift();
    for (const m of today) {
      const t = cubeTitle(m.title);
      if (t) lines.push(`${date}|${t}|${m.year || 0}|${m.runtime || 0}`);
    }
  }
  return lines;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
  const start = new Date();
  start.setDate(start.getDate() - 1); // the robot's clock is UTC, so begin a day early
  const lines = cubePicks({ movies: read('movies.json').movies, log: read('watchlog.json').entries, start });
  writeFileSync(process.argv[2], lines.join('\n') + '\n');
  console.log(`Cube list: ${lines.length} picks.`);
}
