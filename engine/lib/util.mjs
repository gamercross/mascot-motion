import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

// "file --name value --flag" -> { _: [file], name: value, flag: true }
export function args(argv, flags = []) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { o._.push(argv[i]); continue; }
    const k = argv[i].slice(2); o[k] = flags.includes(k) ? true : argv[++i];
  }
  return o;
}
export function run(cmd, list, input) {
  return new Promise((ok, no) => {
    const p = spawn(cmd, list, { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] }), out = []; let err = '';
    p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => { err = (err + d).slice(-20000); });
    p.on('error', no); p.on('close', (c) => (c ? no(new Error(`${cmd} failed\n${err.slice(-1500)}`)) : ok({ out: Buffer.concat(out), err })));
    if (input) p.stdin.end(input);
  });
}
export const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
// A beat map may start from another one ("extends": "../film/beats.json") and change only what differs,
// such as the size of an upright cut. Its score then comes from the map it extends.
export function loadBeats(dir) {
  const f = join(dir, 'beats.json'); if (!existsSync(f)) return null;
  const m = readJson(f); if (!m.extends) return m;
  const base = join(dir, m.extends), parent = loadBeats(dirname(base)), { extends: _, ...own } = m;
  return { ...parent, score: relative(dir, join(dirname(base), parent.score || 'score.json')), ...own };
}
// The beat map next to a film, with every time worked out from its beat index.
export function beatMap(dir) { const m = loadBeats(dir); if (m) m.beat = 60 / m.bpm; return m; }
// Pages opened from disk cannot read JSON, so beats.js carries the same data as a script, and the score with it,
// so that a film can draw exactly what is heard.
export function beatScript(dir) {
  const m = loadBeats(dir), s = join(dir, m.score || 'score.json');
  return `// Generated from beats.json and the score. Edit those files instead.\nwindow.BEATS = ${JSON.stringify(m)};\n${existsSync(s) ? `window.SCORE = ${JSON.stringify(readJson(s))};\n` : ''}`;
}
export async function loudness(file, filter = 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json') {
  const { err } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', filter, '-f', 'null', '-']);
  return JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1));
}
