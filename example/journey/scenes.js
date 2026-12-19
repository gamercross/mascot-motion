// The making-of film: how one character became a 24-second film, drawn with the same engine, seal and colours.
// Every value, command and number on screen comes from this repository or from a real run of its tools:
// the seal film itself is drawn live through mulgae.frame(t), its beat map is mulgae.beats, the sounds come from SCORE.
(() => {
  'use strict';
  const C = SEAL, TAU = Math.PI * 2, NIGHT = '#03161B', TEAL = '#129A9A', PAPER = '#FFFDF6', MB = mulgae.beats, step = 60 / BEATS.bpm;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, p) => a + (b - a) * p;
  const E = { lin: (x) => x, out: (x) => 1 - (1 - x) ** 3, out5: (x) => 1 - (1 - x) ** 5, in2: (x) => x * x, io: (x) => (x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2) };
  const pr = (b, a, z, e = E.lin) => e(cl((b - a) / (z - a)));
  const spring = (b, at, f = 1.3, d = 5) => (b < at ? 0 : 1 - Math.exp(-d * (b - at)) * Math.cos(TAU * f * (b - at)));
  const ring = (b, at, f = 1.5, d = 6) => (b < at ? 0 : Math.exp(-d * (b - at)) * Math.cos(TAU * f * (b - at)));
  const rn = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const span = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const at = (x, y, k, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${s}</g>`;
  const rect = (c, o = 1) => `<rect x="-600" y="-600" width="3120" height="2280" fill="${c}" opacity="${o}"/>`;
  const dots = (o) => `<g mask="url(#low)"><rect x="-600" y="-600" width="3120" height="2280" fill="url(#dot)" opacity="${o}"/></g>`;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const shut = (b, w) => (b < w - .08 ? 0 : b < w ? (b - w + .08) / .08 : b < w + .08 ? 1 : 1 - pr(b, w + .08, w + .25, E.out));
  const take = (b, w, amt = .2) => ({ squash: b < w ? -.08 * pr(b, w - .2, w, E.in2) : amt * ring(b, w), blink: [shut(b, w), shut(b - .04, w)] });
  // Block lettering, as in the film: offset shade, dark outline, cream face. y is the baseline.
  const word = (s, size, face = C.cream, shade = C.coral) => `<g font-family="Jua" font-size="${size}" text-anchor="middle" stroke-linejoin="round"><text data-decor x="${size * .032}" y="${size * .04}" stroke="${shade}" stroke-width="${size * .132}" fill="${shade}">${s}</text><text stroke="${C.deep}" stroke-width="${size * .1}" fill="${C.deep}">${s}</text><text data-decor fill="${face}" stroke="${face}" stroke-width="${size * .02}">${s}</text></g>`;
  const slam = (b, w, x, y, s, size, face, shade) => {
    if (b < w - .16) return '';
    const p = pr(b, w - .16, w, E.in2), k = b < w ? mix(1.7, 1, p) : 1, q = .12 * ring(b, w, 1.7, 8);
    return `<g opacity="${b < w ? p * .94 : 1}" transform="translate(${x} ${y}) scale(${k * (1 + q)} ${k * (1 - q)})">${word(s, size, face, shade)}</g>`;
  };
  // One line of caption per scene, bottom centre, on a dark pill so it reads over anything.
  const caption = (b, w, s, wide, size = 72) => b < w - .16 ? '' : `<rect x="${960 - wide / 2}" y="${872}" width="${wide}" height="${118}" rx="59" fill="${C.deep}" opacity="${.88 * pr(b, w - .16, w)}"/>` + slam(b, w, 960, 958, s, size);
  const mono = (x, y, s, size, fill, o = 1, anchor = 'start') => `<text style="white-space:pre" x="${x}" y="${y}" font-family="Jua" font-size="${size}" fill="${fill}" opacity="${o}" text-anchor="${anchor}">${esc(s)}</text>`;
  const burst = (b, w, x, y, r0, r1, c, n = 12, wd = 12) => { const p = pr(b, w, w + .55, E.out5); return b < w || p >= 1 ? '' : span(n, (i) => { const a = (i + .5 * rn(i, 9)) / n * TAU, r = mix(r0, r1, p), l = (1 - p) * (60 + 60 * rn(i, 4)); return `<path d="M${x + Math.cos(a) * r} ${y + Math.sin(a) * r}l${Math.cos(a) * l} ${Math.sin(a) * l}" stroke="${c}" stroke-width="${wd}" stroke-linecap="round"/>`; }); };
  const flood = (b, w, x, y, c, r = 2300) => { const p = pr(b, w, w + .6, E.out); return b < w ? '' : p >= 1 ? rect(c) : `<circle cx="${x}" cy="${y}" r="${r * p}" fill="${c}"/>`; };
  // A frame of the seal film, scaled into a rounded screen.
  const screen = (t, x, y, k, extra = '', id = 'scr') => `<g transform="translate(${x} ${y}) scale(${k})"><clipPath id="${id}"><rect width="1920" height="1080" rx="${36 / k}"/></clipPath><g clip-path="url(#${id})"${extra}>${mulgae.frame(t)}</g><rect width="1920" height="1080" rx="${36 / k}" fill="none" stroke="${C.cream}" stroke-width="${8 / k}"/></g>`;
  // Terminal card with the last lines of a session. Lines are [text, colour, beat it appears, typed?].
  const terminal = (b, x, y, w, h, lines, size = 34) => {
    const shown = lines.filter((l) => b >= l[2]).slice(-Math.floor((h - 50) / (size * 1.45)));
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="#062229" stroke="${TEAL}" stroke-width="4"/>` + [0, 1, 2].map((i) => `<circle cx="${x + 40 + i * 34}" cy="${y + 34}" r="10" fill="${[C.coral, C.butter, C.aqua][i]}"/>`).join('') +
      shown.map(([s, c, w0, typed], i) => { const n = typed ? Math.round(s.length * pr(b, w0, w0 + typed, E.lin)) : s.length; return mono(x + 40, y + 96 + i * size * 1.45, s.slice(0, n) + (typed && n < s.length && (b * 4 | 0) % 2 ? '▌' : ''), size, c); }).join('');
  };

  // ---- 0 to 8: the thirty-two seals, slowed down
  const open = (b) => {
    const p = pr(b, 0, 6.6, E.io), k = mix(1, .86, p), iris = pr(b, 6.9, 8, E.in2), r = mix(1300, 165, iris);
    const board = screen(15.56 + b * .042, 960 - 960 * k, mix(540, 490, p) - 540 * k, k), shut = iris > 0 ? `<clipPath id="iris"><circle cx="960" cy="380" r="${r}"/></clipPath>` : '';
    // From beat 6.9 the board closes like an iris onto the circle the next scene starts from.
    return rect(C.deep) + dots(.12) + (iris > 0 ? shut + `<g clip-path="url(#iris)">${board}</g><circle cx="960" cy="380" r="${r}" fill="none" stroke="${C.ink}" stroke-width="${mix(0, 8.4, iris)}"/><circle cx="960" cy="380" r="${r}" fill="${C.fur}" opacity="${pr(iris, .55, 1)}"/>` : board) + (b < 7.6 ? caption(b, 1, '이 영상은 코드로 그렸어요', 960) : '');
  };

  // ---- 8 to 24: one circle, then the seal piece by piece
  const label = (b, w, x, y, tx, ty, s) => b < w ? '' : `<g opacity="${pr(b, w, w + .3)}"><path d="M${x} ${y}L${tx} ${ty}" stroke="${C.aqua}" stroke-width="3" stroke-dasharray="6 8"/><circle cx="${x}" cy="${y}" r="7" fill="${C.aqua}"/>${mono(tx + (tx < x ? -14 : 14), ty + 12, s, 36, C.aqua, 1, tx < x ? 'end' : 'start')}</g>`;
  const build = (b) => {
    const u = b - 8, X = 960, Y = 380, K = 1.2, P = sealPieces({ eye: 'open', mouth: 'smile', body: 1, pose: 'sit', look: [0, .15], blink: [shut(u, 6.5), shut(u - .04, 6.5)] });
    const pop = (w, s, ox = 0, oy = 0) => (u < w ? '' : `<g transform="translate(${ox} ${oy}) scale(${spring(u, w, 1.4, 6)}) translate(${-ox} ${-oy})">${s}</g>`);
    const whole = u >= 12, t = take(u, 12, .24), sq = whole ? 0 : u < 2 ? .07 * ring(u, 0, 1.2, 5) : .1 * ring(u, 2, 1.4, 6) + .06 * ring(u, 3, 1.6, 7);
    const fall = u < 3 ? -420 * (1 - pr(u, 2.6, 3, E.in2)) : 0, rise = 340 * (1 - pr(u, 10.5, 11.2, E.out));
    let s = rect(C.deep) + dots(.12) + `<g opacity=".5" stroke="${C.aqua}" stroke-width="2" fill="none"><circle cx="${X}" cy="${Y}" r="${235}" stroke-dasharray="10 14" transform="rotate(${u * 8} ${X} ${Y})"/><path d="M${X - 300} ${Y}H${X + 300}M${X} ${Y - 300}V${Y + 300}"/></g>`;
    if (!whole) {
      const parts = (u >= 10.5 ? `<g transform="translate(0 ${rise})">${P.body}</g>` : '') + (u < 2 ? `<circle r="${165 * (1 + .1 * ring(u, 0, 1.2, 5))}" fill="${C.fur}" stroke="${C.ink}" stroke-width="7"/>` : (u >= 2.6 ? `<g transform="translate(0 ${fall})">${P.band}</g>` : '') + P.skull + (u >= 2.6 ? `<g transform="translate(0 ${fall})">${P.cups}</g>` : '')) +
        pop(5, P.eyes, 0, -18) + pop(7, P.muzzle, 0, 40) + (u >= 8 ? `<g transform="scale(${pr(u, 8, 8.4, E.out)} 1)">${P.whiskers}</g>` : '') + pop(9, P.cheeks + P.mouth, 0, 80);
      s += at(X, Y, K, `<g transform="translate(0 146) scale(${1 + sq} ${1 - sq}) translate(0 -146)">${parts}</g>`);
    } else {
      const wave = u > 13 ? 128 + 18 * Math.sin((u - 13) * TAU * .75) : mix(18, 128, pr(u, 12.3, 13, E.out));
      s += at(X, Y, K, seal({ eye: u > 14 ? 'happy' : 'open', mouth: 'open', body: 1, pose: 'sit', arms: [mix(18, 60, pr(u, 12.4, 13)), wave], look: [0, .15], ...t, head: [0, 0, 5 * Math.sin(u * 2.4) * pr(u, 13, 14)], gape: mix(.4, 1, spring(u, 12.1, 1.3, 6)) })) + burst(u, 12, X, Y + 100, 280, 520, C.butter, 14, 14);
    }
    s += label(u, 2, X - 150, Y - 70, X - 420, Y - 190, 'skull') + label(u, 3, X + 205, Y + 10, X + 460, Y - 160, 'cups') + label(u, 5, X - 90, Y - 30, X - 430, Y + 10, 'eyes') + label(u, 7, X + 60, Y + 60, X + 470, Y + 60, 'muzzle') + label(u, 8, X - 175, Y + 60, X - 450, Y + 170, 'whiskers') + label(u, 9, X + 20, Y + 130, X + 440, Y + 240, 'mouth') + label(u, 10.5, X - 130, Y + 330, X - 430, Y + 330, 'body');
    return s + caption(u, 1, '캐릭터 하나', 560);
  };

  // ---- 24 to 44: change a value, get a face
  const CHANGES = [[26, 'eye', 'happy'], [28, 'mouth', 'open'], [30, 'eye', 'angry'], [31, 'mouth', 'frown'], [32, 'mark', 'vein'], [34, 'eye', 'cry'], [35, 'mouth', 'wobble'], [36, 'mark', 'tears'], [38, 'look', [-1, 0]], [39, 'look', [1, -.6]], [40, 'eye', 'happy'], [40, 'mouth', 'open'], [40, 'mark', ''], [40, 'look', [0, 0]], [41, 'pose', 'cheer'], [42, 'pose', 'wave']];
  const KEYS = ['eye', 'mouth', 'mark', 'look', 'pose'], START = { eye: 'open', mouth: 'smile', mark: '', look: [0, 0], pose: 'sit' };
  const fmt = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : `'${v}'`);
  const values = (b) => {
    const now = { ...START }, prev = { ...START }, when = {}; for (const [w, k, v] of CHANGES) if (b >= w) { prev[k] = now[k]; now[k] = v; when[k] = w; }
    const last = Math.max(24, ...CHANGES.filter((c) => b >= c[0] && c[1] !== 'look').map((c) => c[0])), x0 = 250, y0 = 300, lh = 84;
    let card = `<rect x="200" y="170" width="720" height="${lh * 7 + 50}" rx="30" fill="#062229" stroke="${TEAL}" stroke-width="4"/>` + mono(x0, y0 - 30, 'seal({', 54, C.cream) + mono(x0, y0 + lh * 5 + 30, '})', 54, C.cream);
    KEYS.forEach((k, i) => {
      const y = y0 + 40 + i * lh, w = when[k] ?? -9, flash = 1 - pr(b, w + .1, w + .9), slide = pr(b, w, w + .18, E.out);
      if (flash > 0 && b >= w - .02) card += `<rect x="226" y="${y - 54}" width="668" height="${lh - 8}" rx="14" fill="${C.butter}" opacity="${.3 * flash}"/>`;
      card += mono(x0 + 34, y, `${k}:`, 50, C.aqua) + `<clipPath id="v${i}"><rect x="${x0 + 210}" y="${y - 62}" width="440" height="${lh}"/></clipPath><g clip-path="url(#v${i})">` +
        (slide < 1 ? mono(x0 + 214, y - 70 * slide, fmt(prev[k]) + ',', 50, C.butter, 1 - slide) : '') + mono(x0 + 214, y + 70 * (1 - slide), fmt(now[k]) + ',', 50, C.butter) + '</g>';
    });
    const t = take(b, last, .2), arms = { sit: [18, 18], cheer: [128, 128], wave: [18, 138] }[now.pose], lift = now.pose === 'wave' ? 12 * Math.sin(b * TAU * .75) * pr(b, 42.2, 42.8) : 0;
    const me = seal({ eye: now.eye, mouth: now.mouth, mark: now.mark, look: [now.look[0], now.look[1]], body: 1, arms: [arms[0] + (now.pose === 'cheer' ? 8 * Math.sin(b * 6) : 0), arms[1] + lift], ...t, markPop: now.mark ? spring(b, when.mark ?? 0, 1.4, 6) : 0, tilt: now.mark === 'vein' ? 2 * Math.sin(b * 40) * pr(b, 32, 32.3) : 0, head: [0, 0, 5 * ring(b, last, 1.1, 4) + now.look[0] * 4] });
    const BG = { open: TEAL, happy: C.butter, angry: C.coral, cry: '#2F8C93' }, wipe = pr(b, when.eye ?? 0, (when.eye ?? 0) + .6, E.out);
    const panel = `<clipPath id="rp"><path d="M1010 -10H1930V1090H1010Z"/></clipPath><g clip-path="url(#rp)"><rect x="1000" y="-10" width="940" height="1100" fill="${BG[prev.eye]}"/><circle cx="1430" cy="300" r="${1300 * wipe}" fill="${BG[now.eye]}"/></g>`;
    return rect(C.deep) + panel + dots(.1) + card + at(1430, 360, 1.12, me) + caption(b, 25, '값을 바꾸면 표정이 바뀌어요', 1060);
  };

  // ---- 44 to 76: the beat map rolls under the ball, the music is built a layer at a time
  // Every sound of a part, from SCORE as the synthesiser plays it: patterns per bar for the layers of each scene, plus the extra hits.
  const hits = (names) => { const o = []; for (const s of BEATS.scenes) { const L = SCORE.layers[s.id] || {}; for (const n of names) if (L[n]) for (let bar = Math.floor(s.from / 4) * 4; bar < s.to; bar += 4) for (const p of SCORE.patterns[n]) if (bar + p >= s.from - 1e-6 && bar + p < s.to - 1e-6) o.push([bar + p, n]); } for (const [n, w] of SCORE.extra) if (names.includes(n)) o.push([w, n]); return o; };
  const DRUMS = hits(['kick', 'clap', 'hat']), BASS = hits(['bass']), chordAt = (w) => SCORE.chords.findLast((c) => c[0] <= w + 1e-6)[1];
  const BLOCK = { bounce: C.butter, catch: C.coral, dive: TEAL, deep: '#2F8C93', dark: NIGHT, juggle: C.coral, many: C.aqua, gather: C.butterD, name: C.cream };
  const ruler = (b, from, px, X, y, extra = () => '') => {
    const mb = b - from, off = X - mb * px, fade = (x) => cl((x - 230) / 50) * cl((1690 - x) / 50);
    let s = `<path d="M150 ${y}H1770" stroke="${C.cream}" stroke-width="4" opacity=".7"/>`;
    for (let i = Math.floor(mb - 14); i <= mb + 22; i++) { if (i < 0) continue; const x = off + i * px; if (x < 120 || x > 1800) continue; s += `<path d="M${x} ${y - (i % 4 ? 12 : 26)}V${y + (i % 4 ? 12 : 26)}" stroke="${C.cream}" stroke-width="${i % 4 ? 3 : 5}" opacity="${.35 + .5 * fade(x)}"/>`; if (i % 4 === 0) s += mono(x, y - 40, String(i), 30, C.cream, fade(x) * .8, 'middle'); }
    return s + extra(mb, off);
  };
  const beat = (b) => {
    const from = 44, px = 72, X = 600, Y = 330, mb = b - from, lanes = [590, 700, 800], come = [44, 51.6, 59.6].map((w) => pr(b, w, w + .4, E.out));
    const blocks = (m, off) => MB.scenes.map((s, i) => {
      const snap = Math.round(1 + i * 3.4), drop = pr(m, snap - .9, snap, E.in2), nudge = m < snap ? .45 * px : 0, sq = .3 * ring(m, snap, 1.5, 6);
      if (m < snap - .9) return ''; const x = off + s.from * px + nudge, w = (s.to - s.from) * px - 6, y = Y + 34 - 260 * (1 - drop), lx = x + 16;
      return `<g transform="translate(0 ${y + 45}) scale(1 ${1 - sq}) translate(0 ${-y - 45})"><rect x="${x + 3}" y="${y}" width="${w}" height="90" rx="16" fill="${BLOCK[s.id]}" stroke="${C.deep}" stroke-width="5"/>${m >= snap ? mono(lx, y + 58, s.id, 40, s.id === 'dark' ? C.cream : C.deep, cl((lx - 230) / 40) * cl((1690 - lx - 120) / 40)) : ''}</g>`;
    }).join('');
    const lane = (m, off) => {
      let s = '';
      const show = (w, i) => { const x = off + (w - from) * px; return x > 150 && x < 1770 ? x : null; }, lit = (w, fade = .5) => (b >= w ? 1 - .45 * pr(b, w, w + fade) : .32);
      s += lanes.map((y, i) => `<path d="M150 ${y + [0, 18, 10][i]}H1770" stroke="${C.cream}" stroke-width="2" opacity="${.18 * come[i]}"/>`).join('');
      DRUMS.forEach(([w, n]) => { if (w < from || w >= 76) return; const x = show(w); if (x == null) return; const o = lit(w) * come[0], pop = b >= w ? 1 + .5 * ring(b, w, 1.5, 8) : 1;
        s += n === 'kick' ? `<circle cx="${x}" cy="${lanes[0]}" r="${21 * pop}" fill="${C.coral}" opacity="${o}"/>` : n === 'clap' ? `<rect x="${x - 14}" y="${lanes[0] - 58}" width="28" height="28" transform="rotate(45 ${x} ${lanes[0] - 44})" fill="${C.butter}" opacity="${o}"/>` : `<circle cx="${x}" cy="${lanes[0] + 44}" r="${8 * pop}" fill="${C.aqua}" opacity="${o}"/>`; });
      BASS.forEach(([w]) => { if (w < 52 || w >= 76 || !come[1]) return; const x = show(w); if (x == null) return; const root = chordAt(w)[0]; s += `<rect x="${x - 4}" y="${lanes[1] + 40 - (root - 36) * 7}" width="${.24 * px}" height="22" rx="11" fill="${C.butter}" opacity="${lit(w) * come[1]}"/>`; });
      SCORE.lead.forEach(([w, n]) => { if (w < 60 || w >= 76 || !come[2]) return; const x = show(w); if (x == null) return; const pop = b >= w ? 1 + .4 * ring(b, w, 1.5, 8) : 1; s += `<circle cx="${x}" cy="${lanes[2] + 46 - (n - 70) * 8}" r="${17 * pop}" fill="${C.cream}" stroke="${C.deep}" stroke-width="4" opacity="${lit(w, .6) * come[2]}"/>`; });
      return s;
    };
    const hop = Math.abs(Math.sin(Math.PI * mb)), bx = X, by = Y - 44 - 130 * hop;
    return rect(C.deep) + dots(.1) + mono(943, 170, 'beats.json', 46, C.aqua) + mono(1205, 170, `"bpm": ${MB.bpm}`, 46, C.cream) + mono(1720, 170, `= ${(60 / MB.bpm).toFixed(5)} s`, 46, C.cream, 1, 'end') +
      ruler(b, from, px, X, Y, (m, off) => blocks(m, off) + lane(m, off)) + `<path d="M${X} ${Y + 140}V${880}" stroke="${C.cream}" stroke-width="3" opacity=".35" stroke-dasharray="4 10"/>` +
      `<ellipse cx="${bx}" cy="${Y - 4}" rx="${34 * (.6 + .4 * (1 - hop))}" ry="8" fill="${NIGHT}" opacity=".5"/>` + `<g transform="translate(${bx} ${by + 34}) scale(${1 + .2 * (1 - hop) ** 6} ${1 - .2 * (1 - hop) ** 6}) translate(0 -34)">${sealBall(0, 0, 34, b * 90, 8)}</g>` + caption(b, 45, '컷은 박자 위에', 680);
  };

  // ---- 76 to 96: one scene as lines, then colour, then motion
  const layers = (b) => {
    const u = b - 76, T = 10.02, k = .74, x = 960 - 960 * k, y = 40, t = u < 12 ? T : T + (u - 12) * step, lines = pr(u, 0, 4, E.out), wipe = pr(u, 6, 7.6, E.io);
    const ball = [1262 * k + x, 566 * k + y], wire = `<g transform="translate(${x} ${y}) scale(${k})"><clipPath id="wclip"><rect width="1920" height="1080" rx="49"/></clipPath><g clip-path="url(#wclip)"><rect width="1920" height="1080" fill="${NIGHT}"/><g class="wire" style="--p:${lines}">${mulgae.frame(T)}</g></g><rect width="1920" height="1080" rx="49" fill="none" stroke="${C.cream}" stroke-width="11"/></g>`;
    const colour = u < 6 ? '' : `<clipPath id="wipe"><circle cx="${ball[0]}" cy="${ball[1]}" r="${1700 * wipe}"/></clipPath><g clip-path="url(#wipe)">${screen(t, x, y, k, '', 'cscr')}</g>`;
    const words = ['뼈대,', '색,', '움직임'], on = [0, 6, 12], xs = [742, 916, 1100], phase = u < 6 ? 0 : u < 12 ? 1 : 2;
    return rect(C.deep) + `<g opacity=".25">${span(30, (i) => `<path d="M${i * 66} 0V1080" stroke="${TEAL}" stroke-width="2"/>`)}${span(17, (i) => `<path d="M0 ${i * 66}H1920" stroke="${TEAL}" stroke-width="2"/>`)}</g>` + (u < 7.6 ? wire : '') + colour +
      `<rect x="580" y="872" width="760" height="118" rx="59" fill="${C.deep}" opacity=".88"/>` + words.map((w, i) => (u < on[i] - .16 ? '' : `<g opacity="${i === phase ? 1 : .5}">${slam(u, on[i] + .5, xs[i], 958, w, 72, C.cream, [C.aqua, C.butter, C.coral][i])}</g>`)).join('');
  };

  // ---- 96 to 120: what went wrong, the fix, and a check that catches a cut 0.1 s off the beat
  const CHECK = '$ node engine/check.mjs example/mulgae', OK = 'ok   cuts   26 scene changes and steps on the 128 BPM grid, 29 contacts on the half beat';
  const FIXLOG = [[CHECK, C.cream, 105.9, 1.1], [OK, C.aqua, 108], [CHECK, C.cream, 111, 1], ['FAIL cuts   beats.json: "juggle" starts at beat 20.213333333333335', C.coral, 112.2], ['             9.483 s: dark -> juggle.0 is 108 ms off the beat', C.coral, 112.4], [CHECK, C.cream, 114.4, 1], [OK, C.aqua, 116]];
  const fix = (b) => {
    const u = b - 96, side = pr(u, 4.6, 5.4, E.io), out = pr(u, 9.3, 9.8, E.in2), W0 = 1280, W1 = 780, w = mix(W0, W1, side), h = w * 9 / 16, x = mix(960 - W0 / 2, 160, side), y = mix(150, 230, side) - 1300 * out, ax = mix(2000, 980, side);
    // Both pictures are cropped to the same part of the sea bed, where the far ground looked cut, and enlarged.
    const img = (id, x, y, w) => `<g transform="translate(${x} ${y}) scale(${w / 960})"><clipPath id="c${id}"><rect width="960" height="540" rx="${26 * 960 / w}"/></clipPath><g clip-path="url(#c${id})"><use href="#${id}" transform="scale(${960 / 560}) translate(-170 -225)"/></g><rect width="960" height="540" rx="${26 * 960 / w}" fill="none" stroke="${C.cream}" stroke-width="${7 * 960 / w}"/></g>`;
    const gap = [x + w * (451 - 170) / 560, y + h * (450 - 225) / 315], r = w * .17, ringP = pr(u, 1.2, 2.2, E.io);
    let s = rect(C.deep) + dots(.1);
    if (u < 9.8) {
      s += img('before', x, y, w) + mono(x + w / 2, y + h + 64, '900a467', 44, C.cream, pr(u, 5, 5.4) * (1 - pr(u, 9.2, 9.3)), 'middle') + (u > 1.2 ? `<circle cx="${gap[0]}" cy="${gap[1]}" r="${r}" fill="none" stroke="${C.coral}" stroke-width="10" stroke-dasharray="${TAU * r * ringP} 9999" transform="rotate(-90 ${gap[0]} ${gap[1]})"/>` : '');
      if (u > 4.4) s += img('after', ax, y, W1) + mono(ax + W1 / 2, y + W1 * 9 / 16 + 64, '5ce40d3', 44, C.cream, pr(u, 5.4, 5.7) * (1 - pr(u, 9.2, 9.3)), 'middle') + (u > 6 ? `<path d="M${ax + W1 * .4} ${y + W1 * .48}l40 40l80 -90" fill="none" stroke="${C.aqua}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${220 * pr(u, 6, 6.6)} 999"/>` : '');
    } else {
      // The terminal, and under it the two scenes either side of the cut on a beat grid; the second one is nudged and put back.
      const nudge = pr(u, 14, 14.5, E.io) * (1 - pr(u, 18, 18.4, E.io)), px = 150, X0 = 960 - 20 * px, gy = 760;
      s += terminal(b, 200, 150 + 1300 * (1 - pr(u, 9.5, 9.9, E.out)), 1520, 470, FIXLOG, 32);
      let g = ''; for (let i = 16; i <= 24; i++) g += `<path d="M${X0 + i * px} ${gy - 70}V${gy + 70}" stroke="${C.cream}" stroke-width="${i % 4 ? 3 : 5}" opacity=".5"/>` + (i % 2 ? '' : mono(X0 + i * px, gy + 110, String(i), 30, C.cream, .7, 'middle'));
      const jx = X0 + (20 + .2133 * nudge) * px, bad = u >= 15 && u < 18.2;
      g += `<rect x="${X0 + 18 * px + 3}" y="${gy - 40}" width="${2 * px - 6 + .2133 * nudge * px}" height="80" rx="14" fill="${NIGHT}" stroke="${C.cream}" stroke-width="4"/>` + mono(X0 + 18 * px + 24, gy + 12, 'dark', 32, C.cream) + `<rect x="${jx + 3}" y="${gy - 40}" width="${3.6 * px}" height="80" rx="14" fill="${C.coral}" stroke="${bad ? C.butter : C.deep}" stroke-width="${bad ? 8 : 5}"/>` + mono(jx + 24, gy + 12, 'juggle', 32, C.deep);
      s += `<g opacity="${pr(u, 10, 10.6)}">${g}</g>`;
    }
    return s + caption(b, 97, '보고, 고치고, 다시 보고', 860);
  };

  // ---- 120 to 128: one command draws every frame; each cell is one frame, coloured like the film at that moment
  const RENDER = '$ node engine/render.mjs example/mulgae/film.html --out out/mulgae.mp4', FRAMES = MB.fps * MB.duration;
  const tint = (i) => { const mb = i / MB.fps / (60 / MB.bpm), s = MB.scenes.findLast((x) => mb >= x.from) || MB.scenes[0]; return s.id === 'bounce' ? [C.deep, C.coral, C.butter, C.cream][cl(Math.floor(mb), 0, 3)] : s.id === 'catch' ? [C.cream, C.coral, C.aqua, C.butter][cl(Math.floor(mb) - 4, 0, 3)] : { dive: TEAL, deep: '#0B4650', dark: NIGHT, juggle: C.coral, many: TEAL, gather: TEAL, name: C.cream }[s.id]; };
  const render = (b) => {
    const u = b - 120, done = Math.round(FRAMES * pr(u, 1.6, 7.2)), cols = 48, cw = 30, ch = 15, x0 = 960 - cols * cw / 2, y0 = 360;
    const lines = [[RENDER, C.cream, 120, 1.4]]; for (let k = 240; k <= FRAMES; k += 240) lines.push([`  ${k}/${FRAMES} frames, 29 ms each`, C.aqua, 120 + 1.6 + 5.6 * k / FRAMES]); lines.push([`out/mulgae.mp4: ${FRAMES} frames at ${MB.fps} fps, 1920x1080, 39 s to draw`, C.butter, 127.3]);
    let cells = ''; for (let i = 0; i < done; i++) { const age = done - i, pop = age < 12 ? 1 + .6 * (1 - age / 12) : 1; cells += `<rect x="${x0 + (i % cols) * cw + 2}" y="${y0 + Math.floor(i / cols) * ch + 1}" width="${(cw - 4) * pop}" height="${(ch - 2) * pop}" rx="3" fill="${tint(i)}"/>`; }
    return rect(C.deep) + terminal(b, 200, 90, 1520, 250, lines, 30) + `<rect x="${x0 - 14}" y="${y0 - 12}" width="${cols * cw + 28}" height="${30 * ch + 22}" rx="18" fill="#062229"/>` + cells + caption(b, 121, '명령 한 줄', 520);
  };

  // ---- 128 to 137: the last seconds of the film; 137 to the end: where to find it
  const finale = (b) => mulgae.frame(MB.duration - (137 - b) * step);
  const end = (b) => {
    const u = b - 137, arms = [mix(130, 118, spring(u, .1, 1, 4)), 128 + 18 * Math.sin(u * TAU * .75)];
    return rect(C.cream) + `<circle cx="960" cy="330" r="${250 * spring(u, 0, 1, 5)}" fill="${C.coral}"/>` +
      at(960, 300, .82, seal({ eye: u > 5 && u < 5.2 ? 'happy' : 'open', mouth: 'open', body: 1, arms, ...take(u, 0, .22), look: [0, .3] })) + at(960 + 14, 300 - 252 * .82 - 4 + 6 * Math.sin(u * 3), 1, sealBall(0, 0, 60, u * 30, 22)) +
      `<g opacity="${pr(u, .5, 1)}">${mono(960, 690, 'github.com/gamercross/mascot-motion', 64, C.deep, 1, 'middle')}</g>` + caption(u, 1.5, 'AI와 함께 만들었어요', 860);
  };

  const stage = document.getElementById('stage'), sceneAt = (b) => BEATS.scenes.findLast((s) => b >= s.from - 1e-6) || BEATS.scenes[0];
  const draw = { open, build, values, kick: beat, bass: beat, tune: beat, full: beat, layers, fix, render, finale, end };
  document.getElementById('defs').innerHTML = mulgae.defs + '<image id="before" href="assets/seabed-900a467.jpg" width="960" height="540"/><image id="after" href="assets/seabed-5ce40d3.jpg" width="960" height="540"/>';
  const pics = ['assets/seabed-900a467.jpg', 'assets/seabed-5ce40d3.jpg'].map((src) => { const i = new Image(); i.src = src; return i.decode(); });
  window.ready = Promise.all([document.fonts.load('40px Jua', '물개 Mulgae'), ...pics]);
  window.seek = (t) => { const b = t / step; sealReset(); stage.innerHTML = draw[sceneAt(b).id](b); };
  window.cutKey = (t) => sceneAt(t / step).id;
})();
