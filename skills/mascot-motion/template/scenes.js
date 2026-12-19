// The film as a function of time: seek(t) draws the whole frame from t alone. Times are counted in beats.
(() => {
  'use strict';
  const C = BLOB, step = 60 / BEATS.bpm, FLOOR = 820;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, p) => a + (b - a) * p, pr = (b, a, z) => cl((b - a) / (z - a));
  const ring = (b, at, f = 1.5, d = 6) => (b < at ? 0 : Math.exp(-d * (b - at)) * Math.cos(2 * Math.PI * f * (b - at)));
  const shut = (b, at) => Math.max(0, 1 - Math.abs(b - at) / .12);
  const COLOURS = ['#0B3A43', '#129A9A', '#FF6250', '#7BE3D6', '#FFF3DC'];
  // Every landing is a cause: the floor takes a new colour from the point of contact.
  const floor = (b) => { const k = cl(Math.floor((b - 4) / 2) + 1, 0, 4), p = b < 4 ? 1 : pr(b, 4 + (k - 1) * 2, 4 + (k - 1) * 2 + .5);
    return `<rect width="1920" height="1080" fill="${COLOURS[Math.max(0, k - 1)]}"/><circle cx="960" cy="${FLOOR}" r="${2300 * p}" fill="${COLOURS[k]}"/>`; };
  const seek = (b) => {
    // Drop: fall with ease-in, land on beat 3 with a squash that rings out. Hop: one hop per two beats. Wave: settle.
    const fall = b < 3 ? -400 + (FLOOR - 130 + 400) * pr(b, 0, 3) ** 2 : FLOOR - 130, hop = b >= 4 && b < 12 ? Math.sin(Math.PI * ((b - 4) % 2) / 2) * 220 : 0;
    const land = b < 4 ? .25 * ring(b, 3) : b < 12 ? .2 * ring((b - 4) % 2, 0) : .15 * ring(b, 12);
    const me = blob({ mood: b >= 12 ? 'glad' : 'calm', look: [b >= 12 ? .4 : 0, b < 3 ? -1 : 0], blink: shut(b, 14.5) + shut(b, 18), squash: land, wave: b >= 12.5 ? .5 + .5 * Math.sin((b - 12.5) * 3) : 0 });
    return floor(b) + `<ellipse cx="960" cy="${FLOOR + 6}" rx="${120 - hop * .2}" ry="18" fill="${C.ink}" opacity=".25"/><g transform="translate(960 ${fall - hop})">${me}</g>`;
  };
  const stage = document.getElementById('stage');
  window.ready = Promise.resolve();
  window.seek = (t) => { stage.innerHTML = seek(t / step); };
  // For check.mjs: which scene (and step) a time is in, and the beats on which something touches the floor.
  window.cutKey = (t) => { const b = t / step, s = BEATS.scenes.findLast((x) => b >= x.from - 1e-6); return s.steps ? `${s.id}.${Math.floor((b - s.from) / s.steps + 1e-6)}` : s.id; };
  window.touches = [3, 4, 6, 8, 10, 12];
})();
