#!/usr/bin/env node
// music.mjs <score.json> <out.wav>   A small synthesiser: the score plus the beat map in, 48 kHz stereo out.
// Every noise source is seeded, so the same score always gives the same file.
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from './lib/util.mjs';

const SR = 48000, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// State-variable filter that stays stable while its cutoff moves.
function filter() {
  let a = 0, b = 0; const o = { lp: 0, bp: 0, hp: 0 };
  return (x, f, q = 0.7) => { const g = Math.tan(Math.PI * Math.min(f, 20000) / SR), k = 1 / q, d = 1 / (1 + g * (g + k)), v1 = d * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; o.lp = v2; o.bp = v1 * k; o.hp = x - k * v1 - v2; return o; };
}
const saw = (p, dt) => { p -= Math.floor(p); let v = 2 * p - 1; if (p < dt) { const t = p / dt; v -= t + t - t * t - 1; } else if (p > 1 - dt) { const t = (p - 1) / dt; v -= t * t + t + t + 1; } return v; };

export function synth(score, map) {
  const beat = 60 / map.bpm, N = Math.round(map.duration * SR), rnd = random(score.seed || 1), noise = () => rnd() * 2 - 1;
  const bus = () => [new Float32Array(N), new Float32Array(N)], drums = bus(), tonal = bus(), bells = bus(), fx = bus(), send = bus();
  // Draw one voice: fn(time, sample index) -> sample, placed at a beat with gain, pan and reverb send.
  const play = (out, at, len, gain, pan, wet, fn) => {
    const s = Math.round(at * beat * SR), L = Math.min(N - s, Math.round(len * SR)), l = gain * Math.cos((pan + 1) * Math.PI / 4) * 1.414, r = gain * Math.sin((pan + 1) * Math.PI / 4) * 1.414, tail = Math.round(0.004 * SR);
    for (let i = 0; i < L; i++) { let v = fn(i / SR, i); if (L - i < tail) v *= (L - i) / tail; const j = s + i; if (j < 0) continue; out[0][j] += v * l; out[1][j] += v * r; send[0][j] += v * l * wet; send[1][j] += v * r * wet; }
  };
  const kicks = [];
  const V = {
    kick(at, g) { kicks.push([at, g]); const f = filter(); play(drums, at, 0.34, 0.95 * g, 0, 0.02, (t) => Math.tanh(1.7 * Math.sin(TAU * (47 * t + 5.4 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9.5)) * 0.85 + f(noise(), 3200).bp * Math.exp(-t * 260) * 0.5); },
    clap(at, g) { const f = filter(), h = filter(); play(drums, at, 0.28, 0.72 * g, 0.06, 0.28, (t) => { const e = t < 0.03 ? Math.exp(-(t % 0.0105) * 260) : Math.exp(-(t - 0.03) * 19); return h(f(noise(), 1750, 1.1).bp, 600).hp * e * 1.5; }); },
    hat(at, g) { const f = filter(); play(drums, at, 0.12, 0.34 * g, 0.22, 0.05, (t) => f(noise(), 8800, 0.9).hp * Math.exp(-t * 34)); },
    shaker(at, g) { const f = filter(), acc = [1, 0.4, 0.7, 0.45][Math.round(at * 4) % 4]; play(drums, at + (Math.round(at * 4) % 2 ? 0.02 : 0), 0.07, 0.2 * g * acc, -0.35, 0.06, (t) => f(noise(), 6200, 1.3).bp * Math.min(1, t * 160) * Math.exp(-t * 52)); },
    bass(at, g, c) { const n = hz(c[0] + (Math.round(at * 4) % 4 === 3 ? 12 : 0)), f = filter(), d = n / SR; play(tonal, at, 0.21, 0.42 * g, 0, 0, (t) => { const e = Math.min(1, t * 400) * Math.exp(-t * 5); return Math.tanh(1.4 * (f(saw(n * t, d), 240 + 1500 * Math.exp(-t * 22), 1.3).lp + 0.8 * Math.sin(TAU * n * t))) * e * 0.8; }); },
    stab(at, g, c) { c.slice(1).forEach((m, k) => { const n = hz(m + (m < 57 ? 12 : 0)), f = filter(), h = filter(), u = rnd(); play(tonal, at, 0.24, 0.085 * g, (k % 2 ? 1 : -1) * (0.35 + k * 0.1), 0.22, (t) => h(f(saw(n * 1.004 * t + u, n / SR) + saw(n * 0.996 * t, n / SR), 700 + 3600 * Math.exp(-t * 16), 1.1).lp, 260).hp * Math.min(1, t * 300) * Math.exp(-t * 11)); }); },
    arp(at, g, c) { const i = Math.round(at * 4), o = [1, 3, 2, 4, 3, 2, 4, 3], n = hz(c[o[i % 8]] + 24), f = filter(); play(bells, at, 0.3, 0.07 * g * (i % 4 ? 0.7 : 1), i % 2 ? 0.6 : -0.6, 0.5, (t) => f(Math.sin(TAU * n * t) + 0.3 * saw(n * t, n / SR), 5200).lp * Math.min(1, t * 400) * Math.exp(-t * 13)); },
    // A struck bar: fundamental, the fourth and tenth partials of a marimba, and a soft mallet knock.
    lead(at, m, g) { const n = hz(m), dec = 5.5 + (m - 60) * 0.11, f = filter(), p = ((m * 7) % 11) / 11 - 0.5; play(bells, at, 0.95, 0.3 * g, p * 0.5, 0.3, (t) => (Math.sin(TAU * n * t) * Math.exp(-t * dec) + 0.34 * Math.sin(TAU * n * 3.93 * t) * Math.exp(-t * dec * 3.4) + 0.12 * Math.sin(TAU * n * 9.6 * t) * Math.exp(-t * 60) + f(noise(), 1900, 1).bp * Math.exp(-t * 190) * 0.4) * Math.min(1, t * 1500)); },
    pad(from, len, g, c) { c.slice(1).forEach((m, k) => [-1, 1].forEach((s) => { const n = hz(m) * (1 + s * 0.0032), f = filter(), u = rnd(), T = len * beat; play(tonal, from, T + 0.35, 0.05 * g, s * (0.45 + k * 0.1), 0.45, (t) => f(saw(n * t + u, n / SR), 900 + 500 * Math.sin(TAU * 0.13 * (t + from * beat) + k), 0.8).lp * Math.min(1, t / 0.22) * Math.min(1, Math.max(0, (T + 0.35 - t) / 0.35))); })); },
    impact(at, g) { const f = filter(); play(fx, at, 1.3, 0.6 * g, 0, 0.3, (t) => Math.sin(TAU * (34 * t + 3.2 * (1 - Math.exp(-t * 12)))) * Math.exp(-t * 4.2) + f(noise(), 300 + 4200 * Math.exp(-t * 15), 0.8).lp * Math.exp(-t * 7) * 0.5); },
    whoosh(at, g) { for (const s of [-1, 1]) { const f = filter(); play(fx, at - 0.25, 0.5, 0.34 * g, s * 0.5, 0.25, (t) => { const u = t / 0.5, e = Math.sin(Math.PI * u) ** 2; return f(noise(), 500 + 3800 * e, 1.6).bp * e * (s < 0 ? 1 - u * 0.7 : 0.3 + u * 0.7) * 1.3; }); } },
    riser(at, g, len) { const T = len * beat; for (const s of [-1, 1]) { const f = filter(); play(fx, at, T, 0.2 * g, s * 0.7, 0.3, (t) => { const u = t / T, e = u * u * Math.min(1, (T - t) * 60); return (f(noise(), 400 * 18 ** u, 2.2).bp * 1.1 + 0.25 * Math.sin(TAU * 220 * T / 1.386 * (4 ** u - 1) * (1 + s * 0.002))) * e; }); } },
    drop(at, g) { const b = 480 + rnd() * 320, p = rnd() - 0.5; play(fx, at, 0.22, 0.26 * g, p, 0.6, (t) => Math.sin(TAU * (b * t + b * 5 * t * t)) * Math.min(1, t * 500) * Math.exp(-t * 21)); },
    pop(at, g) { const f = filter(); play(fx, at, 0.14, 0.4 * g, 0, 0.22, (t) => Math.sin(TAU * (260 * t + 1900 * t * t)) * Math.min(1, t * 900) * Math.exp(-t * 32) + f(noise(), 2600, 1).bp * Math.exp(-t * 200) * 0.5); },
  };
  const chord = (b) => score.chords.findLast((c) => c[0] <= b + 1e-6)[1];
  for (const s of map.scenes) {
    const L = score.layers[s.id] || {};
    for (const [name, g] of Object.entries(L)) {
      if (name === 'pad') { score.chords.forEach((c, i) => { const a = Math.max(c[0], s.from), z = Math.min(score.chords[i + 1]?.[0] ?? s.to, s.to); if (z > a) V.pad(a, z - a, g, c[1]); }); continue; }
      for (let bar = Math.floor(s.from / 4) * 4; bar < s.to; bar += 4) for (const p of score.patterns[name]) if (bar + p >= s.from - 1e-6 && bar + p < s.to - 1e-6) V[name](bar + p, g, chord(bar + p));
    }
  }
  for (const [name, at, g] of score.extra || []) V[name](at, g, chord(at));
  for (const [at, m, g] of score.lead) V.lead(at, m, g);
  for (const [id, off, kind, g, , len] of score.effects) V[kind](map.scenes.find((s) => s.id === id).from + off, g, len);

  // Side-chain: everything tonal ducks under the kick and swells back within half a beat.
  const duck = new Float32Array(N).fill(1);
  for (const [at, g] of kicks) { const s = Math.round(at * beat * SR), L = Math.round(beat * 0.62 * SR); for (let i = 0; i < L && s + i < N; i++) { const u = i / L; duck[s + i] = Math.min(duck[s + i], 1 - 0.68 * Math.min(1, g) * (1 - u * u * (3 - 2 * u))); } }
  // Reverb: eight damped combs a side, then all-passes; different lengths left and right give it width.
  const verb = [0, 1].map((ch) => {
    const x = send[ch], out = new Float32Array(N), hp = filter();
    for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const D = Math.round((d + ch * 37) * 1.15), buf = new Float32Array(D); let lp = 0, p = 0; for (let i = 0; i < N; i++) { const y = buf[p]; lp = y * 0.68 + lp * 0.32; buf[p] = x[i] + lp * 0.82; out[i] += y * 0.125; if (++p === D) p = 0; } }
    for (const d of [225, 556, 441, 341]) { const D = d + ch * 23, buf = new Float32Array(D); let p = 0; for (let i = 0; i < N; i++) { const y = buf[p], v = out[i]; buf[p] = v + y * 0.5; out[i] = y - v * 0.5; if (++p === D) p = 0; } }
    for (let i = 0; i < N; i++) out[i] = hp(out[i], 240).hp; return out;
  });
  const mix = [new Float32Array(N), new Float32Array(N)]; let peak = 0;
  for (const ch of [0, 1]) { const hp = filter(); for (let i = 0; i < N; i++) { const d = duck[i], v = drums[ch][i] * 0.62 + tonal[ch][i] * d * 1.45 + bells[ch][i] * (0.45 + 0.55 * d) * 1.6 + fx[ch][i] + verb[ch][i] * (0.3 + 0.7 * d) * 0.9; const y = Math.tanh(hp(v, 28).hp * 0.9), out = Math.min(1, (N - i) / (SR * 0.5)) * y; mix[ch][i] = out; peak = Math.max(peak, Math.abs(out)); } }
  const k = 0.84 / peak; for (const ch of mix) for (let i = 0; i < N; i++) ch[i] *= k;
  return mix;
}
export function writeMusic(scoreFile, out) {
  const score = readJson(scoreFile), [l, r] = synth(score, readJson(join(dirname(scoreFile), score.beats || 'beats.json'))), n = l.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(l[i] * 32767), 44 + i * 4); b.writeInt16LE(Math.round(r[i] * 32767), 46 + i * 4); }
  writeFileSync(out, b); console.log(`${out}: ${(n / SR).toFixed(2)} s`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [s, o] = process.argv.slice(2); if (!s || !o) { console.error('usage: music.mjs <score.json> <out.wav>'); process.exit(2); }
  writeMusic(s, o);
}
