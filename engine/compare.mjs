#!/usr/bin/env node
// compare.mjs <a.mp4> <b.mp4> [--every .5] [--limit 1]
// Are two renders the same film? Takes a frame every half second from both and reports the mean pixel difference
// (0 to 255) per frame. Use it after changing the engine or the scenes of a film that is already finished.
// Exit code 1 when any frame differs by more than the limit.
import { args, run } from './lib/util.mjs';

const a = args(process.argv.slice(2)), [one, two] = a._;
if (!one || !two) { console.error('usage: compare.mjs <a.mp4> <b.mp4> [--every .5] [--limit 1]'); process.exit(2); }
const every = +(a.every || 0.5), limit = +(a.limit ?? 1), W = 480;
const length = async (f) => +(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])).out;
const [la, lb] = [await length(one), await length(two)];
// Every frame at the chosen times, small, as raw RGB.
const grab = async (f) => (await run('ffmpeg', ['-v', 'error', '-i', f, '-vf', `fps=1/${every},scale=in_color_matrix=bt709,format=gbrp,scale=${W}:-2:flags=area,format=rgb24`, '-f', 'rawvideo', '-'])).out;
const [pa, pb] = await Promise.all([grab(one), grab(two)]);
const size = pa.length === pb.length ? null : `${pa.length} vs ${pb.length} bytes`;
const frames = Math.min(pa.length, pb.length), per = frames / Math.max(1, Math.round(Math.min(la, lb) / every));
const bad = []; let worst = 0, worstAt = 0;
for (let f = 0, t = 0; (f + 1) * per <= frames + 1; f++, t += every) {
  let s = 0; const o = Math.round(f * per), n = Math.round(per);
  for (let k = 0; k < n; k++) s += Math.abs(pa[o + k] - pb[o + k]);
  s /= n; if (s > worst) { worst = s; worstAt = t; }
  if (s > limit) bad.push(`${t.toFixed(2)} s differs by ${s.toFixed(2)}`);
}
if (Math.abs(la - lb) > 0.02) bad.unshift(`lengths ${la.toFixed(2)} s and ${lb.toFixed(2)} s`);
if (size) bad.unshift(`frame sizes differ: ${size}`);
console.log(bad.length ? `FAIL ${bad.slice(0, 8).join('\n     ')}` : `ok   ${Math.round(Math.min(la, lb) / every)} frames, worst ${worst.toFixed(2)} of 255 at ${worstAt.toFixed(2)} s (limit ${limit})`);
process.exit(bad.length ? 1 : 0);
