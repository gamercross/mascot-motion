// The film as a function of time: seek(t) draws the whole frame from nothing but t.
// One story: a seal loses its ball, follows it to the bottom of the sea and brings it home.
(() => {
  'use strict';
  const C = SEAL, TAU = Math.PI * 2;
  const NIGHT = '#03161B', TEAL = '#129A9A', PAPER = '#FFFDF6';
  // Upright (9:16): the same world, seen through a frame 1080 wide and 1920 tall whose middle is the middle of the 16:9 frame.
  // Everything is still placed in 1920 x 1080 coordinates; V picks the upright layouts, which keep faces and words out of
  // the parts a phone covers with buttons (see "covered" in beats.json).
  const BM = BEATS, V = BM.size[1] > BM.size[0], FT = V ? -420 : 0, FB = V ? 1500 : 1080, lay = (land, tall) => (V ? tall : land);

  // ---- time helpers. Everything is measured in beats.
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, p) => a + (b - a) * p;
  const E = { lin: (x) => x, out: (x) => 1 - (1 - x) ** 3, out5: (x) => 1 - (1 - x) ** 5, in: (x) => x ** 3, in2: (x) => x * x, io: (x) => (x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2) };
  const pr = (b, a, z, e = E.lin) => e(cl((b - a) / (z - a)));
  const spring = (b, at, f = 1.3, d = 5) => (b < at ? 0 : 1 - Math.exp(-d * (b - at)) * Math.cos(TAU * f * (b - at)));
  const ring = (b, at, f = 1.5, d = 6) => (b < at ? 0 : Math.exp(-d * (b - at)) * Math.cos(TAU * f * (b - at)));
  const rn = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const span = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // A mood change is a take: stretch, squash with the eyes shut, then the new face opens, left eye first.
  const shut = (b, at, w = 1) => (b < at - .1 * w ? 0 : b < at ? (b - at + .1 * w) / (.1 * w) : b < at + .1 * w ? 1 : 1 - pr(b, at + .1 * w, at + .3 * w, E.out));
  const take = (b, at, amt = .26) => ({ squash: b < at ? -.1 * pr(b, at - .22, at, E.in2) : amt * ring(b, at), blink: [shut(b, at), shut(b - .05, at)] });
  const blinkAt = (b, ...ts) => [0, .03].map((o) => Math.max(...ts.map((t) => shut(b - o, t, .7))));

  // ---- picture helpers
  const at = (x, y, k, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`;
  const rect = (c, o = 1) => `<rect x="-600" y="-600" width="3120" height="2280" fill="${c}" opacity="${o}"/>`;
  const dots = (o, mask = '') => `<g${mask && ` mask="url(#${mask})"`}><rect x="-600" y="-600" width="3120" height="2280" fill="url(#dot)" opacity="${o}"/></g>`;
  const star = (x, y, r, c = PAPER, o = 1, rot = 0) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 100})" fill="${c}" opacity="${o}" d="M0 -100Q8 -8 100 0Q8 8 0 100Q-8 8 -100 0Q-8 -8 0 -100Z"/>`;
  const FISH = 'M-64 0C-30 -46 34 -44 60 0L96 -34V34L60 0C34 44 -30 46 -64 0Z';
  const fish = (x, y, k, c, r = 0, f = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k * f} ${k})"><path d="${FISH}" fill="${C.cream}" stroke="${C.cream}" stroke-width="34" stroke-linejoin="round"/><path d="${FISH}" fill="${c}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><circle cx="-30" cy="-8" r="7" fill="${C.ink}"/><path d="M-6 -22Q8 0 -6 22" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/></g>`;
  // Block lettering: offset shade, dark outline, cream face.
  const word = (s, size, face = C.cream, shade = C.coral) => `<g font-family="Jua" font-size="${size}" text-anchor="middle" stroke-linejoin="round"><text data-decor x="${size * .032}" y="${size * .04}" stroke="${shade}" stroke-width="${size * .132}" fill="${shade}">${s}</text><text stroke="${C.deep}" stroke-width="${size * .1}" fill="${C.deep}">${s}</text><text data-decor fill="${face}" stroke="${face}" stroke-width="${size * .02}">${s}</text></g>`;
  // A word or letter that drops onto the page and is dead still afterwards. y is its baseline.
  const slam = (b, when, x, y, s, size, face, shade) => {
    if (b < when - .16) return '';
    const p = pr(b, when - .16, when, E.in2), k = b < when ? mix(1.9, 1, p) : 1, q = .15 * ring(b, when, 1.7, 8);
    return `<g opacity="${b < when ? p * .94 : 1}" transform="translate(${x} ${y}) scale(${k * (1 + q)} ${k * (1 - q)}) ">${word(s, size, face, shade)}</g>`;
  };
  const burst = (b, when, x, y, r0, r1, c, n = 14, w = 12) => { const p = pr(b, when, when + .55, E.out5); return b < when || p >= 1 ? '' : span(n, (i) => { const a = (i + .5 * rn(i, 9)) / n * TAU, r = mix(r0, r1, p), l = (1 - p) * (70 + 70 * rn(i, 4)); return `<path d="M${x + Math.cos(a) * r} ${y + Math.sin(a) * r * .8}l${Math.cos(a) * l} ${Math.sin(a) * l * .8}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; }); };
  const wave = (b, y, amp, c, k = 1, v = 1) => { let d = ''; for (let x = -60; x <= 1980; x += 60) d += `${d ? 'L' : 'M'}${x} ${(y + amp * Math.sin(x * .0062 * k + b * .5 * v) + amp * .5 * Math.sin(x * .0141 * k - b * .33 * v)).toFixed(1)}`; return `<path d="${d}V1700H-60Z" fill="${c}"/>`; };
  const glowBall = (x, y, r, spin, edge = 30) => at(x, y, 1, sealBall(0, 0, r, spin, edge));
  // A ball that stretches along its path and flattens where it lands.
  const rubber = (x, y, r, spin, ang, st) => `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${1 + st} ${1 - st}) rotate(${-ang})">${sealBall(0, 0, r, spin, r * .3)}</g>`;
  // Follows nodes [beat, x, y, lift]: straight across, a parabola up and down.
  const along = (nodes, b) => {
    const i = Math.max(0, nodes.findLastIndex((n) => b >= n[0])), n = nodes[i], m = nodes[i + 1]; if (!m || b < n[0]) return { x: n[1], y: n[2], ang: 0, st: 0, near: 9 };
    const pos = (q) => { const v = (q - n[0]) / (m[0] - n[0]); return [mix(n[1], m[1], v), mix(n[2], m[2], v) - 4 * (n[3] || 0) * v * (1 - v)]; };
    const [x, y] = pos(b), [x2, y2] = pos(b + .01), v = Math.hypot(x2 - x, y2 - y), since = i ? b - n[0] : 9, land = Math.max(0, 1 - Math.min(since, (m[0] - b) * 1.6) / .1);
    return { x, y, ang: land > .01 ? 90 : Math.atan2(y2 - y, x2 - x) * 180 / Math.PI, st: land > .01 ? -.26 * land : cl(v / 130, 0, .16) };
  };
  // Smooth path through keys [beat, ...values].
  const keys = (list, b) => {
    const i = cl(list.findLastIndex((k) => b >= k[0]), 0, list.length - 2), a = list[i], z = list[i + 1], p = list[i - 1] || a, q = list[i + 2] || z, h = z[0] - a[0], v = cl((b - a[0]) / h), v2 = v * v, v3 = v2 * v;
    return a.slice(1).map((_, j) => { const k = j + 1, m0 = (z[k] - p[k]) / (z[0] - p[0] || 1) * h, m1 = (q[k] - a[k]) / (q[0] - a[0] || 1) * h; return (2 * v3 - 3 * v2 + 1) * a[k] + (v3 - 2 * v2 + v) * m0 + (3 * v2 - 2 * v3) * z[k] + (v3 - v2) * m1; });
  };
  // A touch floods the world with colour from the point of contact.
  const flood = (b, when, x, y, c, r = 2300) => { const p = pr(b, when, when + .62, E.out); return b < when ? '' : p >= 1 ? rect(c) : `<circle cx="${x}" cy="${y}" r="${r * p + 60}" fill="${PAPER}" opacity="${.7 * (1 - p)}"/><circle cx="${x}" cy="${y}" r="${r * p}" fill="${c}"/>`; };
  const specks = (b, when, x, y, c, n = 12, s = 1, k = 0) => (b < when || b > when + 1 ? '' : span(n, (i) => { const p = b - when, a = -Math.PI * (.08 + .84 * rn(i, 31 + k)), v = (340 + 620 * rn(i, 32 + k)) * s; return `<circle cx="${x + Math.cos(a) * v * p}" cy="${y + Math.sin(a) * v * p + 900 * s * p * p}" r="${(8 + 20 * rn(i, 33 + k)) * s * (1 - p)}" fill="${c}"/>`; }));
  // A splat of paint that stays: a wobbly blob with drips around it.
  const splat = (b, when, x, y, r, c, k) => {
    const p = spring(b, when, .9, 7); if (b < when) return ''; const N = 22, pt = Array.from({ length: N }, (_, i) => { const a = i / N * TAU, q = r * p * (i % 2 ? .62 + .2 * rn(i, k) : .9 + .55 * rn(i, k + 1)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
    let d = ''; pt.forEach((q, i) => { const z = pt[(i + 1) % N], m = [(q[0] + z[0]) / 2, (q[1] + z[1]) / 2]; d += i ? `Q${q} ${m}` : `M${m}`; });
    return `<path d="${d}Q${pt[0]} ${[(pt[0][0] + pt[1][0]) / 2, (pt[0][1] + pt[1][1]) / 2]}Z" fill="${c}"/>` + span(9, (i) => { const a = rn(i, k + 5) * TAU, q = r * p * (1.35 + .6 * rn(i, k + 6)); return `<circle cx="${x + Math.cos(a) * q}" cy="${y + Math.sin(a) * q}" r="${r * (.05 + .11 * rn(i, k + 7)) * p}" fill="${c}"/>`; });
  };

  const M = { joy: { eye: 'open', mouth: 'open', mark: 'burst' }, mad: { eye: 'angry', mouth: 'frown', mark: 'vein' }, sad: { eye: 'cry', mouth: 'wobble', mark: 'tears' }, smug: { eye: 'smug', mouth: 'smug', mark: 'crown' }, happy: { eye: 'happy', mouth: 'shout' } };

  // ---- beats 0 to 18: one world, one camera. It stands still, then falls after the ball.
  const SEA = 1480, BED = 5600;
  const drop = lay([[0, 300, 330, 120], [1, 480, 830, 560], [2, 1270, 830, 620], [3, 700, 830, 700], [4, 960, 228, 330], [5, 975, 228, 330], [6, 950, 228, 330], [7, 985, 228, 150], [7.5, 1140, 262, 120], [8, 1330, SEA, 0]],
    [[0, 760, 230, 160], [1, 600, 830, 760], [2, 1230, 830, 820], [3, 760, 830, 900], [4, 960, 228, 330], [5, 975, 228, 330], [6, 950, 228, 330], [7, 985, 228, 150], [7.5, 1140, 262, 120], [8, 1250, SEA, 0]]), [, D1, D2, D3] = drop;
  const camY = (b) => 760 * pr(b, 7.55, 8.15, E.io) + 90 * pr(b, 8.1, 9) + (BED - 850) * pr(b, 8.7, 14.5, (x) => x * x * (3 - 2 * x));
  const lead = lay([[8, 1330, 720], [8.5, 1350, 830], [9.3, 1330, 860], [10.5, 1180, 840], [11.7, 1010, 850], [12.8, 1180, 840], [14, 1390, 806], [14.5, 1400, 812], [18, 1400, 812]],
    [[8, 1250, 720], [8.5, 1260, 900], [9.3, 1230, 1000], [10.5, 1110, 1020], [11.7, 1000, 1050], [12.8, 1100, 1000], [14, 1170, 806], [14.5, 1180, 812], [18, 1180, 812]]);
  const ballAt = (b) => { if (b < 8) { const p = along(drop, b); return { ...p, sy: p.y - camY(b) }; } const [x, sy] = keys(lead, b); return { x, sy, y: sy + camY(b), ang: 0, st: 0 }; };
  // The seal on screen: x, y, size, heading in degrees.
  const swim = lay([[8, 930, -380, .95, 74], [8.35, 945, 60, .95, 78], [8.95, 1010, 620, .95, 80], [9.6, 1010, 520, .95, 62], [10.6, 900, 440, .9, 42], [11.6, 720, 450, .8, 60], [12.8, 430, 390, .6, 50], [14, 260, 300, .44, 26], [15, 480, 330, .42, 12], [16, 800, 500, .46, 34], [16.6, 1040, 650, .51, 26], [17, 1130, 704, .54, 14], [18, 1138, 712, .54, 8]],
    [[8, 930, -800, 1.05, 74], [8.35, 945, -200, 1.05, 78], [8.95, 1000, 520, 1.05, 80], [9.6, 1000, 420, 1.05, 62], [10.6, 900, 300, 1, 42], [11.6, 760, 260, .92, 60], [12.8, 640, 260, .78, 60], [14, 600, 330, .66, 40], [15, 650, 470, .64, 34], [16, 760, 600, .66, 30], [16.6, 860, 660, .7, 26], [17, 900, 690, .72, 14], [18, 905, 696, .72, 8]]);
  const light = (b) => (b < 17 ? 1 : b < 17.1 ? .35 : b < 17.2 ? .8 : .8 * (1 - pr(b, 17.2, 17.42)));

  // Each mood brings its own weather to the empty ground: confetti, zigzags, rain, stars. Rain first, confetti last.
  const [WX, WW, WN, WS, WO, WR] = lay([60, 1300, 560, 138, 0, 1150], [440, 1220, 260, 240, -420, 1960]);
  const weather = (b, i) => { const v = b - 4 - i; return v < .12 || v > 1.7 ? '' : `<g opacity="${pr(v, .12, .4)}">${span(16, (n) => { const left = n % 2, x = left ? WX + WN * rn(n, 90 + i) : WW + WN * rn(n, 90 + i), y = ((n >> 1) + .7 * rn(n, 95 + i)) * WS + WO, s = .6 + .8 * rn(n, 97 + i), c = [C.aqua, C.coralD, PAPER, PAPER][i];
    if (i === 3) return `<circle cx="${x}" cy="${y - 26 * v}" r="${26 * s}" fill="none" stroke="${n % 3 ? c : C.coral}" stroke-width="${12 * s}"/>`;
    if (i === 1) return `<path transform="translate(${x + 7 * Math.sin(b * 40 + n)} ${y}) scale(${s})" d="M-60 22L-30 -22L0 22L30 -22L60 22" fill="none" stroke="${c}" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (i === 0) return `<path transform="translate(${x} ${(y - WO + v * 420 * s) % WR + WO - 40}) scale(${s})" d="M0 -44C22 -6 28 8 28 22A28 28 0 0 1 -28 22C-28 8 -22 -6 0 -44Z" fill="${c}" opacity=".75"/>`;
    return star(x, y, 62 * s * (.75 + .25 * Math.sin(b * 6 + n * 2)), c, 1, 20 * v); })}</g>`; };
  const stand = (b) => { // the seal under the bouncing ball, one long take
    const i = cl(Math.floor(b) - 4, 0, 3), v = b - 4 - i, ball = ballAt(Math.min(b, 8)), miss = b >= 7.5, mood = b < 4 ? { eye: 'open', mouth: 'smile' } : miss ? { eye: 'open', mouth: 'wobble' } : [M.sad, M.mad, M.smug, M.joy][i]; // it hurts, it annoys, it gets the knack, it is fun, and then it is gone
    const up = spring(b, 3.3, .95, 5.5), t = take(b, miss ? 7.5 : cl(Math.round(b), 4, 7), miss ? .1 : .2), crouch = .2 * pr(b, 7.72, 7.92, E.out) * (1 - pr(b, 7.96, 8.06)) - .18 * pr(b, 8, 8.2);
    const lag = spring(v, .05, 1.2, 4.5), lag2 = spring(v, .12, 1.1, 4), arms = b < 4 ? [60 + 40 * up, 60 + 40 * up] : miss ? [20 + 60 * pr(b, 7.5, 7.7), 60 + 80 * pr(b, 7.55, 7.75, E.out)] : [[-78 * lag, -84 * lag2 + 4 * Math.sin(v * 30)], [-48 * lag, -48 * lag2], [18 + 8 * Math.sin(b * 3), mix(40, 112, lag) + 8 * Math.sin(v * 9)], [mix(30, 128, lag), mix(30, 124, lag2)]][i];
    if (i === 1) t.squash += .01 * Math.sin(v * 55) * pr(v, .3, .5) * (1 - pr(v, .7, .9)); // the sulk trembles
    const tilt = miss ? 15 * spring(b, 7.5, .9, 5) : [-3, 4, -4, 5][i] * (b < 4 ? 0 : spring(v, 0, 1, 5)), lx = cl((ball.x - 960) / 260, -1, 1), ly = miss ? pr(b, 7.55, 7.8) : mix(-.9, [.5, .1, 0, -.5][i], b < 4 ? 0 : 1 - pr(v, .5, .85));
    return at(960 - 6 * (miss ? 1 : 0), mix(1330 + FB - 1080, 530, up) - (900 - FT) * pr(b, 8, 8.35, E.in2), 1.12, seal({ ...mood, ...t, body: 1, pose: b >= 4 && i < 2 ? 'cross' : 'sit', arms, tilt, squash: t.squash + crouch + (b < 3.8 ? -.12 * (1 - up) : 0), look: [lx, ly], gape: miss ? spring(v, .5, 1.3, 6) * 1.3 : mix(.4, 1, spring(v, .1, 1.3, 6)), markPop: miss ? 0 : spring(v, .16, 1.4, 6), head: [0, 0, lx * 5 + (b < 4 ? 0 : 3 * ring(v, 0, 1.1, 4))] }));
  };
  const swimmer = (b) => {
    const [x, y, k, head] = keys(swim, b), flipTo = (w) => Math.cos(Math.PI * pr(b, w - .16, w + .16, E.io)), side = b < 11.5 ? flipTo(10.05) : -flipTo(14.15), L = light(b), reach = pr(b, 16.4, 17, E.io), beat = b * (b < 14 ? 1.5 : 1), kick = 24 * Math.sin(beat * TAU * .75);
    const pose = { swim: [kick, reach ? mix(-20 * Math.cos(beat * TAU * .75), -112, reach) : -34 * Math.cos(beat * TAU * .75) + 8], eye: 'open', mouth: b < 15 ? 'open' : 'smile', gape: b > 9 && b < 14 ? .6 : 1, turn: .9, look: [.8, .5], blink: blinkAt(b, 9.02, 11.6, 14.15, 15.6), head: [0, 0, -head * .55 + 4 * Math.sin(beat * TAU * .75 - .8)], edge: b < 13 ? 34 : mix(34, 22, pr(b, 13, 14)) };
    const inner = `<g transform="rotate(${head + 5 * Math.sin(beat * TAU * .75)})">${seal(pose)}${b > 12.6 ? `<g mask="url(#lit)" opacity="${mix(0, .82, pr(b, 12.6, 14.2))}">${seal({ ...pose, skin: 'shadow', colour: '#06262E', rim: pose.edge })}</g>` : ''}</g>`;
    return `<g transform="translate(${x} ${y}) scale(${k * (Math.abs(side) < .06 ? .06 : side)} ${k})">${inner}</g>`;
  };
  const bubbles = [[9.75, lay(330, 620), 185, C.coral, 'joy', -8], [10.7, lay(1500, 1190), 150, '#12303A', 'mad', 7], [11.9, lay(1330, 1110), 225, C.butter, 'happy', 9], [13, lay(820, 1150), 165, C.cream, 'sad', -6]];
  const bubble = (b, [when, x, r, bg, mood, rot], i) => {
    const y = 540 + (when - b) * 830; if (y < -r - 160 || y > 1080 + r + 60) return ''; const w = .035 * Math.sin(b * 5 + i);
    return `<g transform="translate(${x + 26 * Math.sin(b * 2 + i)} ${y}) scale(${1 + w} ${1 - w})"><circle r="${r}" fill="${bg}"/><g transform="rotate(${rot + 8 * Math.sin(b * 1.6 + i)}) translate(0 ${r * .1}) scale(${r / 258})">${seal({ ...M[mood], ...take(b, when + .1, .14), look: [(960 - x) / 800, .1] })}</g><circle r="${r}" fill="none" stroke="${C.cream}" stroke-width="14"/><path d="M${-r * .74} ${-r * .36}A${r * .82} ${r * .82} 0 0 1 ${-r * .3} ${-r * .76}" fill="none" stroke="${PAPER}" stroke-width="17" stroke-linecap="round"/><circle cx="${-r * .12}" cy="${-r * .83}" r="9" fill="${PAPER}"/></g>`;
  };
  const BR = FB - FT + 320;
  const bedrock = (b, front) => { // sea bed with weeds that lean in the current; the lamp lights the back, the front stays a silhouette
    const weed = (x, y, h, n, k) => span(n, (i) => { const s = 18 * Math.sin(b * 1.1 + i + k), X = x + (i - n / 2) * 30, H = h * (.6 + .5 * rn(i, k)); return `<path d="M${X - 9} ${y}Q${X - 20 + s * .4} ${y - H * .5} ${X + s} ${y - H}Q${X + 22 + s * .4} ${y - H * .5} ${X + 11} ${y}Z"/>`; });
    return !front ? `<g id="bed" fill="#0B4650" opacity=".75"><path d="M-600 960C-300 800 60 930 330 880S760 990 1040 930S1560 820 1900 900S2300 860 2600 920V1700H-600Z"/>${weed(lay(250, 560), 920, 260, 5, 3)}${weed(lay(1690, 1420), 915, 220, 4, 5)}</g>` : `<g id="reef" fill="#031C23"><path d="M-600 1010C-200 930 300 1020 700 985S1250 890 1500 905S2000 1010 2600 960V1700H-600Z"/>${weed(lay(620, 640), 1010, 190, 4, 8)}${weed(lay(1870, 1480), 985, 230, 4, 11)}</g>`;
  };
  const world = (b) => {
    const cy = camY(b), ball = ballAt(b), L = light(b), wet = SEA - cy < FB - 20;
    const lift = (x) => (x ? `<g transform="translate(0 ${-cy})">${x}</g>` : '');
    let s = '';
    if (cy + FT < 1500) s += rect(C.deep) + flood(b, 1, D1[1], D1[2], C.coral) + flood(b, 2, D2[1], D2[2], C.butter) + flood(b, 3, D3[1], D3[2], C.cream) + lift(weather(b, 0)) + flood(b, 5, 975, 300, C.coral) + lift(weather(b, 1)) + flood(b, 6, 950, 300, C.aqua) + lift(weather(b, 2)) + flood(b, 7, 985, 300, C.butter) + lift(weather(b, 3)) + `<g transform="translate(0 ${-cy * .25})">${dots(.16, 'low')}</g>`;
    if (b < 4.6) { const floor = b < 3.4 ? cl(1 - (840 - ball.y) / 760) : 0; s += floor ? `<ellipse cx="${ball.x}" cy="952" rx="${60 + 90 * floor}" ry="${9 + 9 * floor}" fill="${C.ink}" opacity="${.3 * floor}"/>` : ''; }
    s += [[1, D1[1], C.coral], [2, D2[1], C.butter], [3, D3[1], C.cream]].map(([w, x], i) => specks(b, w, x, 930, [C.butter, C.cream, C.coral][i], 13, 1, i) + burst(b, w, x, 880, 130, 520, [C.cream, C.deep, C.deep][i], 12, 14)).join('');
    if (b > 3.3 && b < 8.5) s += `<g transform="translate(0 ${-cy})">${b > 3.5 ? `<ellipse cx="960" cy="926" rx="${215 * spring(b, 3.5, 1, 6) * (1 - pr(b, 7.96, 8.2))}" ry="20" fill="${C.ink}" opacity=".2"/>` : ''}${[4, 5, 6, 7].map((w, i) => burst(b, w, 965, 300, 210, 640, [C.coral, C.butter, C.deep, C.coral][i], 14, 16)).join('')}${stand(b)}</g>`;
    if (wet) {
      const top = SEA - cy; let d = 'M-600 4200'; for (let x = -600; x <= 2520; x += 60) d += `L${x} ${(top + 18 * Math.sin(x * .007 + b * 2) + 9 * Math.sin(x * .017 - b * 3)).toFixed(1)}`;
      s += `<linearGradient id="deepening" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${BED + 1000 - cy}"><stop stop-color="#48CFC2"/><stop offset=".22" stop-color="${TEAL}"/><stop offset=".6" stop-color="${C.deep}"/><stop offset=".86" stop-color="#062C35"/></linearGradient><path d="${d}V4200Z" fill="url(#deepening)"/>`;
      const shine = cl(1 - (cy - 900) / 2400); if (shine > 0) s += `<g opacity="${.2 * shine}" fill="${PAPER}">${span(6, (i) => { const x = 120 + i * 340 + 30 * Math.sin(b + i), w = 50 + 70 * rn(i, 60); return `<path d="M${x} ${top + 20}h${w}l${-330} 1500h${-w * 2.4}Z"/>`; })}</g>`;
      if (top > FT - 80) s += burst(b, 8, drop[9][1], top - 20, 90, 330, C.cream, 9, 14) + specks(b, 8, drop[9][1], top, C.aqua, 12, .8, 4) + specks(b, 8.8, 985, top, C.aqua, 20, 1.15, 5) + specks(b, 8.8, 985, top, PAPER, 12, .9, 6);
      s += span(44, (i) => { const f = .45 + .75 * rn(i, 3), y = ((rn(i, 2) * 1400 - cy * f - b * 60) % BR + BR) % BR - 140 + FT; return y + 20 < top ? '' : `<circle cx="${rn(i) * 1960 - 20 + 14 * Math.sin(b * 2 + i)}" cy="${y}" r="${5 + rn(i, 1) * 24 * f}" fill="none" stroke="#D9FFF7" stroke-width="4" opacity="${(.2 + .45 * rn(i, 4)) * mix(1, .35, pr(b, 12.5, 14.5)) * L}"/>`; });
      // A school of fish opens to let the seal through.
      if (b > 10 && b < 14) { const [sx, sy] = keys(swim, b); s += span(13, (i) => { const x0 = 230 + (i % 5) * 250 + 120 * rn(i, 41) + (b - 12) * 60, y0 = 540 + (12.1 - b) * 800 + (Math.floor(i / 5) - 1) * 150 + 60 * rn(i, 42), dx = x0 - sx, dy = y0 - sy, d = Math.hypot(dx, dy) || 1, push = 250 * Math.exp(-((d / 300) ** 2)); return fish(x0 + dx / d * push, y0 + dy / d * push, .62 + .4 * rn(i, 43), [C.butter, C.coral, C.aqua][i % 3], 10 * Math.sin(b * 3 + i) - push * .08, dx > 0 ? -1 : 1); }); }
      if (b > 12.5) s += `<g transform="translate(0 ${(BED - cy) * .8})">${bedrock(b)}</g>`;
      const glow = pr(b, 11.5, 14, E.io) * L, beatLight = 1 + .05 * Math.sin(b * Math.PI);
      if (glow > 0) s += `<circle cx="${ball.x}" cy="${ball.sy}" r="${760 * beatLight}" fill="url(#lamp)" opacity="${glow}"/>`;
      if (b > 12.5) s += `<g transform="translate(0 ${(BED - cy) * .8})">${bedrock(b, true)}</g>`;
      if (b >= 8) s += `<circle cx="${ball.x}" cy="${ball.sy + 8 * Math.sin(b * 2)}" r="${88 * glow}" fill="${C.cream}" opacity=".9"/>` + glowBall(ball.x, ball.sy + 8 * Math.sin(b * 2) * (1 - pr(b, 16, 17)), mix(72, 58, pr(b, 9, 14)), b * 46 * (1 - pr(b, 14, 14.5)) + 14.2 * 46 * pr(b, 14, 14.5), 24);
      s += bubbles.map((q, i) => bubble(b, q, i)).join('');
      if (b > 8) s += swimmer(b);
      if (b >= 17) s += rect(NIGHT, 1 - L) + specks(b, 17, lay(1330, 1110), 800, C.butter, 8, .35, 9);
    }
    if (b < 8) s += rubber(ball.x, ball.sy, b < 4 ? mix(132, 80, pr(b, 3, 4)) : 80, ball.x * .7 + b * 90, ball.ang, ball.st);
    return s;
  };

  // ---- beats 17.3 to 20: nothing but two eyes. They grow from where the seal was to the middle of the frame.
  const eyes = (b) => {
    const go = pr(b, 17.45, 18.2, E.io), [x, y, k] = keys(swim, b), X = mix(x + 12, 960, go), Y = mix(y - 4, 500, go), K = mix(k, 2.1, go);
    const lx = mix(.8, 0, pr(b, 17.5, 17.8)) - .9 * pr(b, 18.35, 18.5, E.io) + 1.8 * pr(b, 18.85, 19.0, E.io) - .9 * pr(b, 19.4, 19.5, E.io), ly = .75 * pr(b, 19.4, 19.55, E.io), wide = .1 * spring(b, 19.5, 1.4, 6);
    return at(X + lx * 26 * go, Y + ly * 10, K * (1 + wide), sealEyes({ look: [lx, ly], blink: blinkAt(b, 17.8, 18.65, 19.2) }));
  };

  // ---- the grid for one to thirty-two seals: columns, rows, size
  // Upright, the board is four across and eight down, inside the part of the frame no button covers.
  const [GX0, GX1, TOP, BOT] = lay([0, 1920, 304, 1080], [440, 1350, 96, 1104]), GRID = lay([[1, 1, .84], [2, 1, .84], [4, 1, .8], [4, 2, .6], [8, 2, .46], [8, 4, .315]], [[1, 1, .84], [1, 2, .8], [2, 2, .8], [2, 4, .44], [4, 4, .44], [4, 8, .22]]), TILES = [TEAL, C.coral, C.butter, C.deep, '#2BBDB4', C.butterD, '#2F8C93', C.coralD];
  const cell = (l, c, r) => { const [cols, rows] = GRID[l], w = (GX1 - GX0) / cols, h = (BOT - TOP) / rows; return [GX0 + w * (c + .5), TOP + h * (r + .5), w, h]; };
  // Upright, tiles on the outside of the board stretch to the edges of the frame. The last 100 px before an edge
  // are stretched smoothly, so a tile that grows towards the edge never jumps.
  const tile = (x, y, w, h, rx, fill) => { if (V) { const L = x < GX0 + 100 ? GX0 + 100 - (GX0 + 100 - x) * (GX0 + 100 - 420) / 100 : x, R = x + w > GX1 - 100 ? GX1 - 100 + (x + w - GX1 + 100) * (1500 - GX1 + 100) / 100 : x + w, B = y + h > BOT - 100 ? BOT - 100 + (y + h - BOT + 100) * (FB - BOT + 100) / 100 : y + h; x = L; w = R - L; h = B - y; } return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`; };
  const seat = (l, c, r) => { const [x, y] = cell(l, c, r), k = GRID[l][2]; return [x, y - 78 * k, k]; };

  // ---- beats 20 to 28: one stage, the ball never stops
  const [SX, SY] = seat(0, 0, 0), [WL, WRt, CEIL] = lay([0, 1920, 0], [420, 1500, FT + 120]);
  const rally = [[20, 960, 742, 0], [20.2, 960, 742, 520], [21, 960, 236, 30], [21.5, WRt - 74, 420, 40], [22, 1262, 566, 60], [22.5, lay(1560, 1300), CEIL + 76, 0], [23, 966, 742, 0], [23.5, WL + 74, 500, 0], [24, 960, 250, 130], [25, 960, 236, 420], [25.5, WL + 74, 380, 40], [26, 658, 566, 60], [26.5, lay(360, 600), CEIL + 76, 0], [27, 960, 236, 330], [28, SX, SY - 186 * .84 - 53, 0]];
  const paint = [[21, 960, 300, 250, C.butter], [22, 1262, 566, 300, C.aqua], [23, 960, 742, 330, C.cream], [24, 960, 270, 300, TEAL], [25, 960, 280, 270, C.butter], [26, 658, 566, 300, C.deep]];
  const shots = [[21, 960, 330, .16], [22, 1180, 560, .75], [23, 960, 690, .8], [24, 960, 330, .62], [26, 740, 560, .75]]; // the camera rushes to the touching part and out again
  const juggle = (b) => {
    const ball = along(rally, b), hit = cl(Math.round(b), 21, 27), open = pr(b, 20, 20.5, E.out), t = b < 20.5 ? { squash: .16 * ring(b, 20, 1.2, 5), blink: 0 } : take(b, hit, [.2, .09, .16, .14, .2, .09, .24][hit - 21]);
    let z = 0, fx = 960, fy = 540; for (const [w, x, y, a] of shots) { const p = b < w ? pr(b, w - .3, w - .02, E.io) : 1 - pr(b, w + .07, w + .42, E.io); if (p > z) { z = p; fx = x; fy = y; z = p; } } const amt = shots.reduce((m, [w, , , a]) => (Math.abs(b - w) < .45 ? a : m), 0), zoom = 1 + amt * z;
    const spin = 180 * pr(b, 23.4, 23.94, E.io) + 180 * pr(b, 24.14, 24.8, E.io), reach = (w) => (b < w ? pr(b, w - .4, w, E.in2) : 1 - pr(b, w + .15, w + .7, E.io)), rest = 34 + 10 * Math.sin(b * 2.4);
    const cheer = 88 * spring(b, 27.06, 1.1, 5) + (b > 27 ? 14 * Math.sin((b - 27) * 13) * (1 - pr(b, 27.7, 28)) : 0), armR = mix(rest, 112, reach(22)) + 26 * ring(b, 22, 1.4, 5) + 70 * reach(24) + 60 * ring(b, 21, 1, 4) + cheer, armL = mix(44 - 10 * Math.sin(b * 2.1), 112, reach(26)) + 26 * ring(b, 26, 1.4, 5) + 80 * reach(24.05) + 50 * ring(b, 21.05, 1, 4) + cheer * 1.05;
    const belly = b < 23 ? .1 * pr(b, 22.7, 22.98, E.io) : -.12 * ring(b, 23, 1.6, 6), lx = cl((ball.x - 960) / 420, -1, 1), ly = cl((ball.y - 430) / 320, -1, 1), up = spin % 360 > 90 && spin % 360 < 270;
    const k = mix(2.1, 1.1, pr(b, 20, 20.45, E.out5)), end = pr(b, 27.2, 28, E.io), faces = [M.joy, { eye: 'open', mouth: 'smile' }, { eye: 'happy', mouth: 'open' }, M.happy, { eye: 'open', mouth: 'shout' }, { eye: 'open', mouth: 'open' }, M.happy], mood = b < 21 ? { eye: 'open', mouth: 'open' } : faces[cl(Math.floor(b), 21, 27) - 21];
    const me = seal({ ...mood, ...t, body: 1, arms: [armL, armR], breath: belly, look: up ? [-lx, -ly] : [lx, ly], turn: up ? 0 : lx * .55, gape: b < 21 ? pr(b, 20, 20.4, E.out) : mix(.5, 1, spring(b, Math.floor(b) + .1, 1.3, 6)), markPop: spring(b, 21.16, 1.4, 6) * (1 - pr(b, 21.8, 21.95)), head: [0, 0, 7 * lx + 6 * ring(b, hit, 1.1, 4) * (hit % 2 ? 1 : -1)], tilt: b > 22.6 && b < 23.5 ? -8 * pr(b, 22.6, 22.9, E.io) + 8 * pr(b, 23, 23.3, E.io) : 0 });
    const hop = 70 * Math.sin(Math.PI * pr(b, 23.4, 24)) + 90 * Math.sin(Math.PI * pr(b, 24.1, 24.85)), y = mix(520, SY, end) - hop, X = mix(960, SX, end), scale = mix(k, .84, end), cyl = 99 * scale / 1.1;
    const wall = [[21.5, WRt, 420, -1, 0], [22.5, lay(1560, 1300), CEIL, 0, 1], [23.5, WL, 500, 1, 0], [25.5, WL, 380, 1, 0], [26.5, lay(360, 600), CEIL, 0, 1]].map(([w, x, Y]) => burst(b, w, x, Y, 110, 330, PAPER, 14, 14)).join('');
    return (open < 1 ? rect(NIGHT) : '') + `<g transform="translate(960 540) scale(${zoom}) translate(${-mix(960, fx, z)} ${-mix(540, fy, z)})">${open < 1 ? `<circle cx="960" cy="742" r="${1900 * open}" fill="${PAPER}"/><circle cx="960" cy="742" r="${1780 * open}" fill="${C.coral}"/>` : rect(C.coral)}${open >= 1 ? dots(.16, 'low') : ''}${paint.map((q, i) => splat(b, ...q, 70 + i * 9)).join('')}${flood(b, 27, 960, 300, TEAL)}${b > 27 ? dots(.16 * pr(b, 27.2, 27.6), 'low') : ''}${burst(b, 27, 960, 300, 230, 820, C.butter, 22, 20)}${specks(b, 27, 960, 300, C.butter, 18, 1.35, 40)}${specks(b, 27.05, 960, 300, C.coral, 14, 1.1, 41)}
      <ellipse cx="${X}" cy="${mix(902, lay(990, SY + 363.5), end)}" rx="${(225 - hop * 1.1) * pr(b, 20.2, 20.6)}" ry="20" fill="${C.ink}" opacity=".26"/><g transform="rotate(${spin} 960 ${y + cyl})">${at(X, y, scale, me)}</g>${paint.map(([w, x, Y, , c], i) => specks(b, w, x, Y, i === 1 || i === 4 ? C.deep : c === C.cream ? C.butter : C.cream, 12, .8, 20 + i) + burst(b, w, x, Y, 100, 330, i % 2 ? C.cream : C.deep, 12, 13)).join('')}${wall}${rubber(ball.x, ball.y, mix(74, 62, end), b * 210, ball.ang, ball.st)}</g>`;
  };

  // ---- beats 28 to 36: one becomes thirty-two, then everything goes back into the ball
  const casts = [{ ...M.joy }, { ...M.mad }, { ...M.happy }, { ...M.smug }, { ...M.sad }, { eye: 'open', mouth: 'smile' }, { eye: 'happy', mouth: 'smile' }, { eye: 'angry', mouth: 'shout' }, { eye: 'smug', mouth: 'open' }, { eye: 'open', mouth: 'shout' }, { eye: 'cry', mouth: 'frown' }];
  const posesOf = [[128, 124], [-48, -48], [20, 132], [-78, -84], [120, 22], [60, 60], [18, 18]];
  const who = (id) => ({ mood: casts[id === 0 ? 0 : (id * 4 + (id >> 3)) % 11], arms: posesOf[(id * 3 + (id >> 2)) % 7], lean: id ? (rn(id, 80) - .5) * 16 : 0 });
  // Each split turns one column (or row) into two; the first child keeps its parent's face, the second gets a new one.
  const tree = (l, c, r) => { if (!l) return 0; const wide = GRID[l][0] !== GRID[l - 1][0], odd = wide ? c % 2 : r % 2, [pc, pr_] = wide ? [c >> 1, r] : [c, r >> 1]; return odd ? (1 << (l - 1)) + slot(l - 1, pc, pr_) : tree(l - 1, pc, pr_); };
  const slot = (l, c, r) => r * GRID[l][0] + c;
  const bonks = lay([[0, 0, 0], [0, 0, 0], [1, 1, 0], [2, 1, 0], [3, 2, 1], [4, 5, 1]], [[0, 0, 0], [0, 0, 0], [1, 0, 1], [2, 1, 0], [3, 0, 2], [4, 2, 1]]); // which seal, in the layout before the split, is hit on beats 28 to 33
  const headTop = (l, c, r, rad) => { const [x, y, k] = seat(l, c, r); return [x, y - 186 * k - rad * .86]; };
  const radius = (b) => keys([[28, 62], [30, 58], [32, 44], [33, 36], [34, 36], [36, 36]], b);
  const [ROLL, ROW] = lay([2010, 660], [1620, 600]);
  const tour = [...bonks.map(([l, c, r], i) => [28 + i, ...headTop(l, c, r, radius(28 + i)[0]), [66, 66, 70, 50, 150, 90][i]]), [33.5, ROLL, ROW + 40, 0]];
  const HOME = lay([1410, 520, 450], [960, 850, 380]);
  const many = (b) => {
    const l = cl(Math.floor(b) - 28, 0, 5), [cols, rows] = GRID[l], born = 28 + l, suck = b >= 34, [R] = radius(b);
    // After the last split the ball rolls back between the rows and the crowd rises as it passes.
    const roll = pr(b, 33.36, 34.1, (x) => x), ball = b < 33.36 ? along(tour, b) : { x: mix(ROLL, HOME[0], pr(b, 33.9, 34.3, E.out)), y: 0, ang: 0, st: 0 };
    const sweep = b >= 33.2 ? mix(ROLL + 40, lay(-250, 250), pr(b, 33.2, 34.05, E.io)) : 9999, grow = pr(b, 34.15, 35.7, E.io), bx = b < 33.36 ? ball.x : b < 34.05 ? sweep : mix(lay(-250, 250), HOME[0], pr(b, 34.02, 34.42, E.out)), by = b < 33.36 ? ball.y : b < 34.05 ? ROW : mix(ROW, HOME[1], pr(b, 34.02, 34.42, E.out)), br = b < 34.02 ? R : mix(46, HOME[2], grow);
    let floor = ''; const list = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) list.push([c, r]);
    const [hc, hr] = [bonks[l][1], bonks[l][2]], [hx, hy] = l ? seat(l - 1, hc, hr) : seat(0, 0, 0);
    const heads = list.map(([c, r]) => {
      const [X, Y, K] = seat(l, c, r), id = tree(l, c, r), me = who(id), wide = l && GRID[l][0] !== GRID[l - 1][0], [PX, PY, PK] = l ? seat(l - 1, wide ? c >> 1 : c, wide ? r : r >> 1) : [X, Y, K];
      const wait = Math.hypot(PX - hx, PY - hy) / 5200, p = l ? spring(b, born + wait, .95, 6.5) : 1, x = mix(PX, X, p), y0 = mix(PY, Y, p), k = mix(PK, K, cl(p)), v = b - born - wait, wave = Math.exp(-(((sweep - x) / 170) ** 2)), old = !l || id < (1 << (l - 1));
      const sq = (v < 0 ? 0 : .22 * ring(v, 0, 1.5, 7)) - .1 * wave, next = l < 5 ? -.07 * pr(b, born + .8, born + 1, E.in2) : 0, close = old ? shut(b, born + wait + .02, .8) : 1 - pr(v, .1, .3, E.out);
      let late = false, sx = x, sy = y0 - 46 * wave * (k / .33), sk = k, turn = 0, gone = 0;
      if (suck) { const d = Math.hypot(x - HOME[0], y0 - HOME[1]) / 1500, from = 34.12 + d * .95, q = pr(b, from, from + .66, E.in2), a = .9 * q; late = b > from - .1; const dx = (x - HOME[0]) * (1 - q), dy = (y0 - HOME[1]) * (1 - q); sx = HOME[0] + dx * Math.cos(a) - dy * Math.sin(a); sy = HOME[1] + dx * Math.sin(a) + dy * Math.cos(a); sk = k * (1 - .9 * q); turn = 200 * q * (id % 2 ? 1 : -1); gone = q >= 1; }
      const [cx, cyy, cw, ch] = cell(l, c, r), [ox, oy, ow, oh] = l ? cell(l - 1, wide ? c >> 1 : c, wide ? r : r >> 1) : [cx, cyy, cw, ch], g = cl(p), w = mix(old ? ow : 0, cw, g), h = mix(old || wide ? oh : 0, ch, g), keep = suck ? Math.max(0, sk / k * 1.12 - .12) : 1;
      if (id && keep > .01) floor += tile(mix(wide || old ? ox + (old ? 0 : ow / 4) : ox, cx, g) - w / 2 * keep, mix(oy, cyy, g) - h / 2 * keep, w * keep + 1, h * keep + 1, suck ? 40 * (1 - keep) : 0, TILES[(id * 3 + (id >> 3)) % 8]);
      if (gone) return '';
      const look = suck ? [cl((HOME[0] - x) / 300, -1, 1), cl((HOME[1] - y0) / 300, -1, 1)] : [cl((bx - x) / 340, -1, 1), cl((by - y0) / 340, -1, 1)], front = me.arms[0] < 0 && !late, sway = 7 * Math.sin(b * 2.6 + id * 1.7);
      return at(sx, sy, sk, seal({ ...me.mood, ...(late ? { eye: 'open', mouth: 'shout', mark: '' } : {}), body: 1, pose: front ? 'cross' : 'sit', arms: late ? [110 + sway, 110 - sway] : front ? me.arms : [me.arms[0] + sway + 40 * wave, me.arms[1] - sway + 40 * wave], squash: sq + next, blink: [close, shut(b - .04, born + wait + .02, .8) * (old ? 1 : 0) + (old ? 0 : close)], look, tilt: me.lean * p + 1.6 * Math.sin(b * 1.4 + id) + turn, head: [0, 0, 4 * Math.sin(b * 1.9 + id * 2.1)], markPop: me.mood.mark ? cl(spring(v, .2, 1.3, 6), 0, 1.2) : 0, edge: mix(34, 44, l / 5) }));
    }).join('');
    const out = pr(b, 34.1, 34.7, E.in2), word1 = out < 1 ? `<g transform="translate(${mix(lay(960, 895), HOME[0], out)} ${mix(lay(258, 22), HOME[1], out)}) scale(${1 - .95 * out}) rotate(${-30 * out})">${slam(b, 28, 0, 0, '캐릭터 하나', lay(168, 150), C.cream, C.coral)}</g>` : '';
    const cream = pr(b, 35.25, 35.95, E.io), coral = pr(b, 35.3, 35.98, E.io);
    return rect(TEAL) + dots(.16, 'low') + (cream ? `<circle cx="${HOME[0]}" cy="${HOME[1]}" r="${1700 * cream}" fill="${C.cream}"/>` : '') + floor + word1 + heads + [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = tour[i].slice(1); return burst(b, 28 + i, x, y + 30, 70, 260, [C.butter, C.cream][i % 2], 10, 12); }).join('') +
      (suck ? at(bx, by, 1, `<circle r="${br * 1.06 + 12 * (1 - coral)}" fill="${C.cream}"/>` + at(0, 0, br / 100 * (1 + .05 * Math.sin(b * 22) * (1 - pr(b, 35, 35.4)) * pr(b, 34.4, 34.7)), sealBall(0, 0, 100, b * 260)) + (coral ? `<clipPath id="whole"><circle r="${br * 1.07}"/></clipPath><g clip-path="url(#whole)"><circle cx="${-.75 * br * Math.cos(b * 260 * Math.PI / 180)}" cy="${-.75 * br * Math.sin(b * 260 * Math.PI / 180)}" r="${1.9 * br * coral}" fill="${C.coral}"/></g>` : '')) : rubber(bx, by, br, b * 260 + bx * .5, ball.ang, ball.st));
  };

  // ---- beats 36 to the end: the title card
  // Upright, the name sits on top and the seal stands on its disc below it.
  const NL = lay({ x: 1410, y: 470, k: 1.24, y0: -470, reach: 300, r: 102, from: -200, splash: [190, 880], waves: [905, 1000], ring: 385, word: 'translate(232 570) rotate(-5)', rib: 'translate(232 660)', url: [236, 826, 48], stars: [[1000, 205, 84], [1795, 190, 58]] },
    { x: 960, y: 862, k: 1, y0: -900, reach: 242, r: 84, from: -640, splash: [160, 1190], waves: [1212, 1306], ring: 325, word: 'translate(642 214) rotate(-5) scale(.8)', rib: 'translate(592 272)', url: [478, 418, 44], stars: [[1300, 560, 70], [610, 520, 52]] });
  const name = (u) => {
    const land = 1, fall = pr(u, -.05, land, (x) => .45 * x + .55 * x * x), disc = 1 + .06 * Math.exp(-4 * u) * Math.sin(u * 9), idle = pr(u, 6, 8, E.io), br = Math.sin((u - 6) * TAU / 4.2) * idle;
    const ballDown = pr(u, .9, 1.6, E.in2), hop = u > 1.6 ? 90 * Math.max(0, Math.sin(Math.PI * cl((u - 1.6) / .42))) + 26 * Math.max(0, Math.sin(Math.PI * cl((u - 2.02) / .26))) : 0, sway = Math.sin((u - 2.3) * .62) * pr(u, 2.3, 4, E.io);
    const sq = u < land ? -.14 * fall : .3 * ring(u, land, 1.25, 4.6) + .07 * ring(u, 1.6, 1.6, 6) * (u >= 1.6 ? 1 : 0) + .012 * br, y = mix(NL.y0, NL.y, fall);
    const bl = blinkAt(u, 1.02, 4.6, 7.3, 9.6, 9.95, 13), eyeTo = u < 1.5 ? [0, .4] : u < 2 ? [.1, -1] : u < 5 ? [-1, .1] : u < 7.3 ? [0, 0] : u < 9.7 ? [.5 * sway, -.8] : [0, 0];
    const me = at(NL.x, y, NL.k, seal({ eye: 'open', mouth: 'open', body: 1, squash: sq, blink: bl, look: eyeTo, gape: u < 1 ? 1.15 : mix(.4, 1, spring(u, 1.1, 1.2, 5)) + .06 * br, breath: .035 * br, tilt: -3 * pr(u, 1, 1.5, E.out), head: [0, 2 * br, 4.5 * sway - 5 * ring(u, 1.6, 1, 4) * (u >= 1.6 ? .6 : 0)], arms: [mix(138, 122, spring(u, 1.06, 1, 4)) + 7 * Math.sin(u * 1.15) * idle, mix(138, 126, spring(u, 1.14, 1, 4)) + 8 * Math.sin(u * 1.15 - .9) * idle] }));
    const th = (4.5 * sway - 3) * Math.PI / 180, top = NL.y - 252 * NL.k * (1 - sq * 1.9), ball = u < .9 ? '' : glowBall(NL.x + Math.sin(th) * NL.reach + 22 * sway, mix(NL.from, top, ballDown) - hop + 4 * Math.abs(sway), NL.r, 24 + 34 * sway + 60 * (1 - ballDown), 34);
    const splash = u > land && u < 2 ? span(10, (i) => { const p = (u - land), s = i % 2 ? 1 : -1, vx = s * (190 + 330 * rn(i, 2)), vy = 420 + 460 * rn(i, 3); return `<circle cx="${NL.x + s * NL.splash[0] + vx * p}" cy="${NL.splash[1] - vy * p + 900 * p * p}" r="${(10 + 20 * rn(i, 4)) * (1 - p * .7)}" fill="${C.aqua}" stroke="${C.deep}" stroke-width="5"/>`; }) : '';
    const roll = pr(u, 4, 4.5, E.out5), by = -5, url = pr(u, 6, 6.3, E.out), sink = 40 * ring(u, land, 1, 3) * (u >= land ? 1 : 0), rise = mix(230, 0, pr(u, -.1, .9, E.out));
    return rect(C.cream) + `<g mask="url(#right)"><rect x="${lay(-60, 360) + (u * 5) % 51}"${lay('', ' y="-420"')} width="${lay(2040, 1200)}" height="${lay(1080, 1920)}" fill="url(#dotTeal)" opacity="${.62 * pr(u, 0, .5)}"/></g><circle cx="${HOME[0]}" cy="${HOME[1]}" r="${HOME[2] * disc}" fill="${C.coral}"/><circle cx="${HOME[0]}" cy="${HOME[1]}" r="${NL.ring * disc}" fill="none" stroke="${C.cream}" stroke-width="10" stroke-dasharray="4 34" stroke-linecap="round" transform="rotate(${u * 4} ${HOME[0]} ${HOME[1]})"/>` +
      star(NL.stars[0][0], NL.stars[0][1], NL.stars[0][2] * spring(u, 3.1, 1, 5) * (1 + .06 * Math.sin(u * 1.3)), C.butter, 1, 6 * Math.sin(u * .5)) + star(NL.stars[1][0], NL.stars[1][1], NL.stars[1][2] * spring(u, 2.2, 1, 5) * (1 + .08 * Math.sin(u * 1.1 + 2)), C.butter) +
      wave(u, NL.waves[0] + rise + sink, 22, C.aqua) + me + ball + splash + wave(u + 3, NL.waves[1] + rise * .8 + sink * .6, 15, C.deep, 1.1, -1) +
      `<g transform="${NL.word}">${burst(u, 2, 190, -150, 220, 420, C.coral, 12, 14)}${burst(u, 3, 560, -150, 220, 420, C.coral, 12, 14)}${slam(u, 2, 190, 0, '물', 430, C.cream, C.butter)}${slam(u, 3, 560, 0, '개', 430, C.cream, C.butter)}${u > 3.2 ? fish(120, -395 - 3 * Math.sin(u), .85 * spring(u, 3.2, 1.2, 5), C.aqua, -10 + 3 * Math.sin(u * .9)) : ''}</g>
      <clipPath id="rib"><rect x="-40" y="-40" width="${800 * roll}" height="200"/></clipPath><g transform="${NL.rib} rotate(${by})"><g clip-path="url(#rib)"><path d="M-20 0H690L660 46L690 92H-20L10 46Z" fill="${C.coral}"/><text x="46" y="64" font-family="Jua" font-size="52" fill="${C.cream}">캐릭터 하나로 시작하는 모션</text></g></g>
      <text x="${NL.url[0] - 16 * (1 - url)}" y="${NL.url[1]}" opacity="${url}" font-family="Jua" font-size="${NL.url[2]}" fill="${C.deep}">github.com/gamercross/mascot-motion</text>`;
};

  const stage = document.getElementById('stage'), step = 60 / BM.bpm, sceneAt = (b) => BM.scenes.findLast((s) => b >= s.from - 1e-6) || BM.scenes[0];
  const draw = { bounce: world, catch: world, dive: world, deep: (b) => world(b) + (b > 17.2 ? eyes(b) : ''), dark: (b) => rect(NIGHT) + eyes(b), juggle, many, gather: many, name: (b) => name(b - 36) };
  const defs = `<pattern id="dot" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="18" cy="18" r="7" fill="#fff"/></pattern><pattern id="dotTeal" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="18" cy="18" r="7" fill="${TEAL}"/></pattern>
    <linearGradient id="dn" x2="0" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fff"/></linearGradient><mask id="low" maskUnits="userSpaceOnUse" x="-600" y="-600" width="3120" height="2280"><rect x="-600" y="-600" width="3120" height="2280" fill="url(#dn)"/></mask>
    ${lay('<linearGradient id="rt">', '<linearGradient id="rt" x2="0" y2="1">')}<stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="right">${lay('<rect width="1920" height="1080" fill="url(#rt)"/>', '<rect x="420" y="-420" width="1080" height="1920" fill="url(#rt)"/>')}</mask>
    <radialGradient id="lamp"><stop stop-color="#FFE7A6" stop-opacity=".95"/><stop offset=".12" stop-color="#FFC93C" stop-opacity=".6"/><stop offset=".38" stop-color="#27C7B4" stop-opacity=".34"/><stop offset="1" stop-color="#27C7B4" stop-opacity="0"/></radialGradient>
    <linearGradient id="litside" gradientUnits="userSpaceOnUse" x1="-420" x2="190" y1="-60" y2="60"><stop offset=".2" stop-color="#fff"/><stop offset=".78" stop-color="#000"/></linearGradient><mask id="lit" maskUnits="userSpaceOnUse" x="-800" y="-600" width="1400" height="1200"><rect x="-800" y="-600" width="1400" height="1200" fill="url(#litside)"/></mask>`;

  // Another film can show this one inside its own frames: set window.MOUNT before loading this file, then call mulgae.frame(t).
  window.mulgae = { defs, beats: BM, frame: (t) => draw[sceneAt(t / step).id](t / step) };
  if (window.MOUNT) return;
  document.getElementById('defs').innerHTML = defs;
  window.ready = document.fonts.load('40px Jua', '물개 Mulgae');
  window.seek = (t) => { const b = t / step; sealReset(); const s = draw[sceneAt(b).id](b); stage.innerHTML = V ? `<g transform="translate(-420 420)">${s}</g>` : s; };
  // For check.mjs: where scenes and their steps change, and every beat on which the ball touches something.
  window.cutKey = (t) => { const b = t / step, s = sceneAt(b); return s.steps ? `${s.id}.${Math.floor((b - s.from) / s.steps + 1e-6)}` : s.id; };
  window.touches = [...drop.slice(1), ...rally.filter((n) => n[0] !== 20.2), ...tour.slice(0, 6)].map((n) => n[0]);
})();
