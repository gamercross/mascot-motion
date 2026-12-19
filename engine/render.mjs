#!/usr/bin/env node
// render.mjs <film.html> --out film.mp4 [--fps 60] [--size 1920x1080] [--from s --to s] [--draft] [--workers n]
// Calls window.seek(t) for every frame, pipes the frames to ffmpeg, then adds the score at -14 LUFS.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { openChrome } from './lib/chrome.mjs';
import { args, beatMap, beatScript, loudness, run } from './lib/util.mjs';
import { writeMusic } from './music.mjs';

const a = args(process.argv.slice(2), ['draft', 'silent']), film = a._[0];
if (!film || !a.out) { console.error('usage: render.mjs <film.html> --out <film.mp4> [--fps 60] [--size 1920x1080] [--from s] [--to s] [--draft] [--silent]'); process.exit(2); }
const dir = dirname(film), map = beatMap(dir) || {};
const fps = +(a.fps || (a.draft ? 30 : map.fps || 60)), [W, H] = (a.size || (a.draft ? '960x540' : (map.size || [1920, 1080]).join('x'))).split('x').map(Number);
const from = +(a.from || 0), to = +(a.to || map.duration || 10), n = Math.round((to - from) * fps);
const workers = Math.min(n, +(a.workers || Math.max(1, Math.min(6, availableParallelism() >> 1))));
mkdirSync(dirname(a.out) || '.', { recursive: true });
if (map.bpm) writeFileSync(join(dir, 'beats.js'), beatScript(dir));

// 1. Sound. A score next to the film is rendered when the wav is missing or older than its sources.
const score = join(dir, map.score || 'score.json'), wav = join(dirname(score), 'music.wav');
const newest = (...f) => Math.max(...f.filter(existsSync).map((x) => statSync(x).mtimeMs));
if (existsSync(score) && !a.silent && (!existsSync(wav) || statSync(wav).mtimeMs < newest(score, join(dirname(score), 'beats.json'), join(import.meta.dirname, 'music.mjs')))) writeMusic(score, wav);

// 2. Pictures. Worker k draws frames k, k+n, k+2n..., a small buffer puts them back in order.
const silent = a.out + '.video.mp4', t0 = performance.now();
const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv',
  '-c:v', 'libx264', '-preset', a.draft ? 'veryfast' : 'slow', '-crf', a.draft ? '24' : '14', '-maxrate', '24M', '-bufsize', '48M', '-profile:v', 'high', '-bf', '2', '-g', String(Math.round(fps / 2)), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const encoded = new Promise((ok, no) => enc.on('close', (c) => (c ? no(new Error('ffmpeg stopped')) : ok())));
const ready = new Map(); let next = 0, done = 0, flushing = Promise.resolve();
const flush = () => (flushing = flushing.then(async () => {
  while (ready.has(next)) { const b = ready.get(next); ready.delete(next++); if (!enc.stdin.write(b)) await new Promise((r) => enc.stdin.once('drain', r)); }
}));
await Promise.all(Array.from({ length: workers }, async (_, k) => {
  const c = await openChrome();
  try {
    await c.go(film, W, H);
    for (let i = k; i < n; i += workers) {
      await c.seek(from + i / fps); ready.set(i, await c.shot()); await flush();
      while (i - next > workers * 8) await new Promise((r) => setTimeout(r, 5));
      if (++done % 240 === 0) console.log(`  ${done}/${n} frames, ${((performance.now() - t0) / done).toFixed(0)} ms each`);
    }
  } finally { await c.close(); }
}));
await flush(); enc.stdin.end(); await encoded;

// 3. Together. Two passes: measure, then one fixed gain.
if (existsSync(wav) && !a.silent) {
  const cut = `atrim=${from}:${to},asetpts=PTS-STARTPTS`, m = await loudness(wav, `${cut},loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json`);
  const norm = `loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  await run('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `${cut},${norm},aresample=48000`, '-c:a', 'aac', '-b:a', '320k', '-t', String(n / fps), '-movflags', '+faststart', a.out]);
} else await run('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-c', 'copy', a.out]);
rmSync(silent);
console.log(`${a.out}: ${n} frames at ${fps} fps, ${W}x${H}, ${((performance.now() - t0) / 1000).toFixed(0)} s to draw`);
