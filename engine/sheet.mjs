#!/usr/bin/env node
// sheet.mjs <film.mp4|film.html> <sheet.jpg> [--every .5] [--from s --to s] [--cols 8] [--at 1.2,3.4] [--thumb 390] [--covered top,right,bottom]
// A contact sheet with the time on every frame, at most 2000 px wide. --thumb sets the width of each frame (390 is a phone),
// --covered shades the parts of the frame a phone app covers with its buttons, as fractions of the height and width.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { openChrome } from './lib/chrome.mjs';
import { args, beatMap, run } from './lib/util.mjs';

const a = args(process.argv.slice(2)), [src, out] = a._;
if (!src || !out) { console.error('usage: sheet.mjs <film.mp4|film.html> <sheet.jpg> [--every .5] [--from s] [--to s] [--cols n] [--at t,t]'); process.exit(2); }
const html = /\.html?$/.test(src), every = +(a.every || 0.5), from = +(a.from || 0);
const end = +(a.to || (html ? beatMap(dirname(src))?.duration || 10 : (await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src])).out));
const times = a.at ? a.at.split(',').map(Number) : Array.from({ length: Math.ceil((end - from) / every - 1e-6) }, (_, i) => +(from + i * every).toFixed(4));
const fit = Math.floor(1996 / ((+a.thumb || 0) + 4)) || 8, cols = +(a.cols || Math.min(fit, 8, Math.ceil(Math.sqrt(times.length)))), w = +a.thumb || Math.floor(1992 / cols) - 4, tmp = mkdtempSync(join(tmpdir(), 'sheet-'));
const size = (html ? beatMap(dirname(src))?.size : null) || [1920, 1080], [ct, cr, cb] = (a.covered || '0,0,0').split(',').map(Number);
const shade = a.covered ? `<i style="top:0;left:0;right:0;height:${ct * 100}%"></i><i style="bottom:0;left:0;right:0;height:${cb * 100}%"></i><i style="top:${ct * 100}%;bottom:${cb * 100}%;right:0;width:${cr * 100}%"></i>` : '';
const c = await openChrome();
try {
  if (html) { await c.go(src, ...size); for (const [i, t] of times.entries()) { await c.seek(t); writeFileSync(join(tmp, `${i}.jpg`), await c.shot('jpeg', 88)); } }
  else for (const [i, t] of times.entries()) await run('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', src, '-frames:v', '1', '-vf', `scale=in_color_matrix=bt709,format=gbrp,scale=${w * 2}:-2,format=rgb24`, '-c:v', 'png', '-f', 'image2', join(tmp, `${i}.jpg`)]);
  const cells = times.map((t, i) => `<figure><img src="${i}.jpg">${shade}<figcaption>${t.toFixed(2)}</figcaption></figure>`).join('');
  writeFileSync(join(tmp, 'sheet.html'), `<!doctype html><style>body{margin:4px;background:#111;display:flex;flex-wrap:wrap;gap:4px;width:${cols * (w + 4)}px}figure{margin:0;position:relative;width:${w}px}img{width:100%;display:block}i{position:absolute;background:#f0f3;outline:1px solid #f0f8}figcaption{position:absolute;left:0;top:0;background:#000;color:#fff;font:600 13px/1 sans-serif;padding:3px 6px}</style>${cells}`);
  await c.go(join(tmp, 'sheet.html'), cols * (w + 4) + 4, 100);
  const h = await c.evaluate('document.documentElement.scrollHeight');
  await c.send('Emulation.setDeviceMetricsOverride', { width: cols * (w + 4) + 4, height: h, deviceScaleFactor: 1, mobile: false });
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, await c.shot('jpeg', 86));
  console.log(`${out}: ${times.length} frames, ${cols * (w + 4) + 4}x${h}`);
} finally { await c.close(); rmSync(tmp, { recursive: true, force: true }); }
