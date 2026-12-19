#!/usr/bin/env node
// check.mjs <project dir> [--mp4 out/film.mp4] [--only cuts,flash,repeat,text,file]
//   cuts    every scene change, step and sudden jump of the picture sits on a beat, within one frame
//   flash   no more than three flashes in any second over a quarter of the picture
//   repeat  the same time drawn twice gives the same pixels, and the mp4 shows the same pictures
//   text    no two pieces of text overlap; everything meant to be read stays inside the middle 80% of the frame; with "covered" in beats.json (the parts
//           a phone app hides under its buttons, as fractions) words stay out of those parts and no face rests there
//   file    length, size, frame rate and loudness
// Exit code 1 when anything is off.
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { openChrome } from './lib/chrome.mjs';
import { args, beatMap, beatScript, loudness, run } from './lib/util.mjs';

const a = args(process.argv.slice(2)), dir = a._[0];
if (!dir) { console.error('usage: check.mjs <project dir> [--mp4 film.mp4] [--only cuts,flash,repeat,text,file]'); process.exit(2); }
const map = beatMap(dir), film = join(dir, 'film.html'), mp4 = a.mp4 || join('out', `${basename(resolve(dir))}.mp4`), only = (a.only || 'cuts,flash,repeat,text,file').split(',');
const { fps, beat, duration } = map, [W, H] = map.size, frames = Math.round(duration * fps); let failed = 0;
const say = (name, problems, good) => { if (problems.length) failed = 1; console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(7)}${problems.length ? problems.slice(0, 6).join('\n             ') + (problems.length > 6 ? `\n             and ${problems.length - 6} more` : '') : good}`); };
const offBeat = (t) => Math.abs(t - Math.round(t / beat) * beat);
const cov = map.covered, safe = cov ? { l: cov.left ?? 0.05, t: cov.top ?? 0, r: cov.right ?? 0, b: cov.bottom ?? 0 } : { l: 0.1, t: 0.1, r: 0.1, b: 0.1 };
writeFileSync(join(dir, 'beats.js'), beatScript(dir));

const needsFile = only.some((x) => ['flash', 'file'].includes(x));
if (needsFile && !existsSync(mp4)) { console.error(`FAIL ${mp4} is missing. Render it first.`); process.exit(1); }
const SW = 64, SH = 36;
const small = existsSync(mp4) && only.some((x) => x !== 'text') ? (await run('ffmpeg', ['-v', 'error', '-i', mp4, '-vf', `scale=in_color_matrix=bt709,format=gbrp,scale=${SW}:${SH}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'])).out : null;
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const lum = small && Float32Array.from({ length: small.length / 3 }, (_, i) => 0.2126 * lin[small[i * 3]] + 0.7152 * lin[small[i * 3 + 1]] + 0.0722 * lin[small[i * 3 + 2]]);
const cells = SW * SH, shown = lum ? lum.length / cells : 0;

const c = await openChrome(), c2 = only.includes('repeat') ? await openChrome() : null;
try {
  await c.go(film, W, H);
  if (only.includes('cuts')) {
    const bad = []; for (const s of map.scenes.slice(1)) if (Math.abs(s.from - Math.round(s.from)) * beat > 1 / fps) bad.push(`beats.json: "${s.id}" starts at beat ${s.from}`);
    map.scenes.forEach((s, i) => { if (!s.cause) bad.push(`beats.json: "${s.id}" has no cause`); if (i && map.scenes[i - 1].to !== s.from) bad.push(`beats.json: gap before "${s.id}"`); });
    const keys = await c.evaluate(`Array.from({length:${frames}},(_,i)=>cutKey(i/${fps}))`), cuts = [];
    for (let i = 1; i < frames; i++) if (keys[i] !== keys[i - 1]) { cuts.push(i); const d = offBeat(i / fps); if (d > 1 / fps + 1e-6) bad.push(`${(i / fps).toFixed(3)} s: ${keys[i - 1]} -> ${keys[i]} is ${(d * 1000).toFixed(0)} ms off the beat`); }
    // Independent of what the film says about itself: sudden whole-picture changes in the mp4.
    let jumps = 0;
    if (lum) {
      const diff = [0]; for (let f = 1; f < shown; f++) { let s = 0; for (let k = 0; k < cells * 3; k++) s += Math.abs(small[f * cells * 3 + k] - small[(f - 1) * cells * 3 + k]); diff.push(s / cells / 765); }
      for (let f = 3; f < shown - 3; f++) { const near = Math.max(diff[f - 2], diff[f - 1], diff[f + 1], diff[f + 2]); if (diff[f] > 0.1 && diff[f] > near * 2.5) { jumps++; if (offBeat(f / fps) > 1 / fps + 1e-6) bad.push(`${(f / fps).toFixed(3)} s: the picture jumps off the beat`); } }
    }
    // Contacts the film declares (a ball that lands, say) belong on the beat or half-way between two.
    const touches = await c.evaluate('window.touches || []'); for (const b of touches) if (Math.abs(b * 2 - Math.round(b * 2)) * beat / 2 > 1 / fps) bad.push(`contact at beat ${b} is off the half-beat grid`);
    say('cuts', bad, `${cuts.length} scene changes and steps on the ${map.bpm} BPM grid, ${touches.length} contacts on the half beat${lum ? `, ${jumps ? `${jumps} hard cuts in the mp4, all on a beat` : 'no hard cuts in the mp4'}` : ''}`);
  }
  if (only.includes('flash')) {
    // After WCAG 2.3.1: a flash is a pair of opposing jumps in luminance of 0.1 or more (darker side under 0.8),
    // made by over a quarter of the picture together, within three frames. Things that merely move do not count.
    const turns = []; let last = 0;
    for (let f = 3; f < shown; f++) {
      let up = 0, down = 0; for (let k = 0; k < cells; k++) { const p = lum[(f - 3) * cells + k], q = lum[f * cells + k]; if (Math.min(p, q) < 0.8) { if (q - p >= 0.1) up++; else if (p - q >= 0.1) down++; } }
      const net = (up - down) / cells, dir = net > 0.25 ? 1 : net < -0.25 ? -1 : 0; if (dir && dir !== last) { turns.push(f); last = dir; }
    }
    const bad = []; let worst = 0, worstAt = 0;
    for (let f = 0; f + fps <= shown; f++) { const n = turns.filter((x) => x >= f && x < f + fps).length / 2; if (n > worst) { worst = n; worstAt = f / fps; } if (n > 3 && !bad.length) bad.push(`${(f / fps).toFixed(2)} s: ${n} flashes within one second`); }
    say('flash', bad, `at most ${worst} flashes in any second (from ${worstAt.toFixed(2)} s), limit 3`);
  }
  if (only.includes('repeat')) {
    await c2.go(film, W, H); const at = Array.from({ length: 24 }, (_, i) => Math.round((i + 0.37) * frames / 24) / fps), h = (b) => createHash('sha1').update(b).digest('hex'), one = new Map(), bad = [];
    for (const t of at) { await c.seek(t); one.set(t, h(await c.shot())); }
    for (const t of [...at].reverse()) { await c2.seek(t); if (h(await c2.shot()) !== one.get(t)) bad.push(`${t.toFixed(3)} s: two drawings differ`); }
    let worst = 0;
    if (small) for (const t of at) { await c.seek(t); const px = (await run('ffmpeg', ['-v', 'error', '-f', 'image2pipe', '-i', '-', '-vf', `scale=${SW}:${SH}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], await c.shot())).out, f = Math.round(t * fps); let s = 0; for (let k = 0; k < px.length; k++) s += Math.abs(px[k] - small[f * cells * 3 + k]); s /= px.length; worst = Math.max(worst, s); if (s > 4) bad.push(`${t.toFixed(3)} s: the mp4 is not this film (difference ${s.toFixed(1)} of 255), render again`); }
    say('repeat', bad, `24 times drawn twice in two browsers, same pixels${small ? `; mp4 within ${worst.toFixed(1)} of 255` : ''}`);
  }
  if (only.includes('text')) {
    // Measured on the ink of the glyphs plus their outline. Text marked data-decor (flowing ribbons, shade copies) is not for reading.
    const r = await c.evaluate(`(()=>{const bad=[],hit=new Map(),seen=new Set(),ctx=document.createElement('canvas').getContext('2d');for(let t=0;t<${duration};t+=.05){seek(t);const now=[];for(const e of document.querySelectorAll('#stage text:not([data-decor])')){let o=1;for(let p=e;p&&p.getAttribute;p=p.parentNode)o*=+(p.getAttribute('opacity')??1);if(o<.5)continue;const m=e.getScreenCTM(),g=getComputedStyle(e),b=((x,y)=>{ctx.font=g.fontSize+' '+g.fontFamily;ctx.textAlign={middle:'center',end:'right'}[g.textAnchor]||'left';const i=ctx.measureText(e.textContent),q=[[x-i.actualBoundingBoxLeft,y-i.actualBoundingBoxAscent],[x+i.actualBoundingBoxRight,y-i.actualBoundingBoxAscent],[x-i.actualBoundingBoxLeft,y+i.actualBoundingBoxDescent],[x+i.actualBoundingBoxRight,y+i.actualBoundingBoxDescent]].map(([X,Y])=>[m.a*X+m.c*Y+m.e,m.b*X+m.d*Y+m.f]),X=q.map(p=>p[0]),Y=q.map(p=>p[1]);return{left:Math.min(...X),right:Math.max(...X),top:Math.min(...Y),bottom:Math.max(...Y)}})(+(e.getAttribute('x')||0),+(e.getAttribute('y')||0)),w=(+e.getAttribute('stroke-width')||0)/2*Math.hypot(m.a,m.b),s=e.textContent;const seenBox={...b};for(let p=e;p&&p.getAttribute;p=p.parentNode){const id=(p.getAttribute('clip-path')||'').match(/#([^)]+)/)?.[1],shape=id&&document.getElementById(id)?.firstElementChild;if(!shape)continue;const r=shape.getBBox(),n=p.getScreenCTM(),q=[[r.x,r.y],[r.x+r.width,r.y],[r.x,r.y+r.height],[r.x+r.width,r.y+r.height]].map(([X,Y])=>[n.a*X+n.c*Y+n.e,n.b*X+n.d*Y+n.f]),X=q.map(p=>p[0]),Y=q.map(p=>p[1]);seenBox.left=Math.max(seenBox.left,Math.min(...X));seenBox.right=Math.min(seenBox.right,Math.max(...X));seenBox.top=Math.max(seenBox.top,Math.min(...Y));seenBox.bottom=Math.min(seenBox.bottom,Math.max(...Y))}for(const p of now){const tol=.1*Math.min(p.b.bottom-p.b.top,seenBox.bottom-seenBox.top);if(Math.min(p.b.right,seenBox.right)-Math.max(p.b.left,seenBox.left)>tol&&Math.min(p.b.bottom,seenBox.bottom)-Math.max(p.b.top,seenBox.top)>tol){const k=p.s+'" over "'+s,h=hit.get(k)||hit.set(k,[t,t]).get(k);h[1]=t}}now.push({s,b:seenBox});if(o<.95)continue;seen.add(s);if(b.left-w<innerWidth*${safe.l}||b.right+w>innerWidth*${1 - safe.r}||b.top-w<innerHeight*${safe.t}||b.bottom+w>innerHeight*${1 - safe.b})bad.push([+t.toFixed(2),s,[b.left-w,b.top-w,b.right+w,b.bottom+w].map(Math.round)])}}return{bad,hit:[...hit],seen:[...seen]}})()`);
    const where = cov ? 'clear of the covered parts' : 'inside the middle 80%', bad = [...r.hit.map(([k, [a, z]]) => `${a.toFixed(2)} to ${z.toFixed(2)} s: "${k}" overlap`), ...r.bad.map(([t, s, b]) => `${t} s: "${s}" reaches ${b}`)];
    if (cov) {
      // A face rests in a covered part when over half of it is there for longer than 0.3 s. Faces passing through do not count.
      const hid = await c.evaluate(`(()=>{const o=[],W=innerWidth,H=innerHeight,z=[[0,0,W,H*${safe.t}],[0,H*${1 - safe.b},W,H],[W*${1 - safe.r},0,W,H]];for(let t=0;t<${duration};t+=.05){seek(t);let n=0;for(const e of document.querySelectorAll('[data-face]')){let op=1;for(let p=e;p&&p.getAttribute;p=p.parentNode)op*=+(p.getAttribute('opacity')??1);const r=e.getBoundingClientRect(),a=r.width*r.height;if(op<.5||!a||r.right<0||r.left>W||r.bottom<0||r.top>H)continue;let s=0;for(const[x0,y0,x1,y1]of z)s+=Math.max(0,Math.min(r.right,x1)-Math.max(r.left,x0))*Math.max(0,Math.min(r.bottom,y1)-Math.max(r.top,y0));if(s/a>.5)n++}o.push(n)}return o})()`);
      let run0 = -1; const rest = []; hid.forEach((n, i) => { if (n && run0 < 0) run0 = i; if ((!n || i === hid.length - 1) && run0 >= 0) { if ((i - run0) * 0.05 > 0.3) rest.push(`${(run0 * 0.05).toFixed(2)} to ${(i * 0.05).toFixed(2)} s: a face rests where the phone covers it`); run0 = -1; } }); bad.unshift(...rest);
    }
    say('text', bad, `${r.seen.length} pieces of text ${where}, none on top of another${cov ? ', no face rests there' : ''}`);
  }
  if (only.includes('file')) {
    const p = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4])).out), v = p.streams.find((s) => s.codec_type === 'video'), s = p.streams.find((x) => x.codec_type === 'audio'), bad = [];
    const len = +v.duration, rate = v.r_frame_rate.split('/').reduce((x, y) => x / y);
    if (Math.abs(len - duration) > 1 / fps) bad.push(`length ${len} s, wanted ${duration}`);
    if (v.width !== W || v.height !== H) bad.push(`size ${v.width}x${v.height}, wanted ${W}x${H}`);
    if (Math.abs(rate - fps) > 0.01) bad.push(`${rate} fps, wanted ${fps}`); if (v.pix_fmt !== 'yuv420p') bad.push(`pixel format ${v.pix_fmt}`);
    let l; if (!s) bad.push('no sound'); else { l = await loudness(mp4); if (Math.abs(+l.input_i + 14) > 1) bad.push(`loudness ${l.input_i} LUFS, wanted -14`); if (+l.input_tp > -1) bad.push(`true peak ${l.input_tp} dBTP, limit -1`); }
    say('file', bad, `${len.toFixed(2)} s, ${v.width}x${v.height}, ${rate} fps, ${l?.input_i} LUFS, peak ${l?.input_tp} dBTP`);
  }
} finally { await c.close(); await c2?.close(); }
process.exit(failed);
