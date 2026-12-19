// The character: one seal, drawn in code. Every look is a function of its parameters, so any frame can be redrawn.
//   seal({ eye, mouth, brow, pose, look:[x,y], blink, tilt, squash, body, ball, mark })  ->  SVG markup centred on the head
//   joints for acting: head:[x,y,deg] moves the head on the neck, arms:[l,r] sets flipper angles (18 rest .. 138 up),
//   blink may be [left,right], gape opens the mouth (1 = as drawn), breath swells the chest, markPop scales the emotion mark,
//   turn (-1 .. 1) turns the head to one side, swim:[tail,flipper] swaps the standing body for one that swims to the right
//   sealEyes({ look, blink }) draws the eyes alone, for the dark
//   skin: 'sticker' (cream cut-out edge) | 'plain' | 'shadow' (one flat silhouette colour)
(function (g) {
  'use strict';
  var C = { ink: '#12303A', fur: '#86B2CC', furD: '#5F8CAB', furL: '#B5D6E6', cream: '#FFF3DC', coral: '#FF6250', coralD: '#D8432F', butter: '#FFC93C', butterD: '#F29F1B', aqua: '#7BE3D6', deep: '#0B3A43', blush: '#FF9C86' };
  var LW = 7;
  function shape(d, fill, o) { o = o || {}; return { d: d, fill: fill, line: o.line === undefined ? LW : o.line, t: o.t || '', out: o.out !== false, op: o.op, cap: o.cap, stroke: o.stroke }; }
  function ell(cx, cy, rx, ry) { return 'M' + (cx - rx) + ' ' + cy + 'a' + rx + ' ' + ry + ' 0 1 0 ' + 2 * rx + ' 0a' + rx + ' ' + ry + ' 0 1 0 ' + -2 * rx + ' 0Z'; }
  function flip(list) { return list.map(function (s) { return Object.assign({}, s, { t: 'scale(-1 1) ' + (s.t || '') }); }); }

  function ball(x, y, r, spin) {
    var t = 'translate(' + x + ' ' + y + ') rotate(' + (spin || 0) + ') scale(' + r / 100 + ')';
    return [shape(ell(0, 0, 100, 100), C.butter, { t: t }), shape('M-100 0A100 100 0 0 1 0 -100Q-34 -48 -34 0T0 100A100 100 0 0 1 -100 0Z', C.coral, { t: t, line: 0, out: false }), shape('M0 -100Q62 -50 62 0T0 100Q18 50 18 0T0 -100Z', C.cream, { t: t, line: 0, out: false }), shape(ell(0, 0, 100, 100), 'none', { t: t, out: false }), shape('M30 -72Q58 -60 70 -32', 'none', { t: t, out: false, stroke: '#fff', line: 12, op: .85 })];
  }

  function swimmer(p) {
    return { back: [shape('M6 -20C-40 -66 -104 -92 -150 -78C-146 -34 -128 -6 -138 46C-100 62 -40 48 4 20Z', C.furD, { t: 'translate(-392 34) rotate(' + p.swim[0] + ')' }), shape('M10 -24C-10 20 -20 90 -60 130C-84 140 -104 122 -100 98C-92 50 -60 -10 -34 -40Z', C.furD, { t: 'translate(20 130) rotate(' + (-18 - p.swim[1] * .6) + ')' })],
      mid: [shape('M0 -128C-150 -138 -300 -62 -404 12C-420 34 -412 58 -388 62C-280 118 -120 168 10 142Z', C.fur), shape('M10 138C-110 160 -250 116 -352 70C-240 62 -110 66 10 96Z', C.cream, { line: 0, out: false })],
      front: [shape('M14 -26C0 24 -14 96 -58 142C-82 154 -106 134 -102 108C-94 56 -66 -8 -38 -42Z', C.furD, { t: 'translate(-128 92) rotate(' + (24 + p.swim[1]) + ')' })] };
  }

  function body(p) {
    var pose = p.pose || 'sit', L = { sit: 18, cheer: 128, wave: 18, cross: -48, shy: -78 }[pose] + (p.armL || 0), R = { sit: 18, cheer: 128, wave: 138, cross: -48, shy: -78 }[pose] + (p.armR || 0);
    if (p.arms) { L = p.arms[0]; R = p.arms[1]; }
    var fin = function (a) { return [shape('M0 -20C44 -34 96 -10 118 44C124 62 106 74 90 64C58 46 24 44 -6 32Z', C.furD, { t: 'translate(104 160) rotate(' + (70 - a) + ')' })]; };
    var front = pose === 'cross' || pose === 'shy';
    var br = 'translate(0 290) scale(' + (1 + (p.breath || 0)) + ' ' + (1 + (p.breath || 0) * .5) + ') translate(0 -290)';
    return { back: [shape('M-18 292C-92 280 -152 306 -172 342C-120 360 -50 356 0 328C50 356 120 360 172 342C152 306 92 280 18 292Z', C.furD)].concat(front ? [] : fin(R), front ? [] : flip(fin(L))),
      mid: [shape('M-96 90C-138 150 -158 218 -132 274C-108 326 108 326 132 274C158 218 138 150 96 90Z', C.fur, { t: br }), shape('M-60 140C-94 186 -102 234 -80 274C-60 306 60 306 80 274C102 234 94 186 60 140Z', C.cream, { line: 0, out: false, t: br })],
      front: front ? fin(R).concat(flip(fin(L))) : [] };
  }

  function head(turn) {
    var cup = [shape('M150 -54C192 -62 214 -26 212 22C210 70 184 100 148 88Z', C.coral), shape('M176 -20C190 -20 194 4 192 24C190 44 184 56 174 56Z', C.butter, { line: 0, out: false })];
    // Turned to the right, the right cup slips behind the skull and the left one slides round to the front.
    var slide = function (list, dx) { return turn ? list.map(function (s) { return Object.assign({}, s, { t: 'translate(' + dx + ' 0) ' + s.t }); }) : list; };
    var right = slide(cup, turn > 0 ? -26 * turn : 64 * turn), left = slide(flip(cup), turn > 0 ? 64 * turn : -26 * turn), hidden = turn > .2 ? right : turn < -.2 ? left : [], shown = turn > .2 ? left : turn < -.2 ? right : right.concat(left);
    return hidden.concat([shape('M-168 -40C-166 -206 166 -206 168 -40', 'none', { line: 34, stroke: C.ink }), shape('M-168 -40C-166 -206 166 -206 168 -40', 'none', { line: 20, stroke: C.coral, out: false })],
      [shape('M0 -164C112 -164 176 -92 178 -2C180 92 110 146 0 146C-110 146 -180 92 -178 -2C-176 -92 -112 -164 0 -164Z', C.fur), shape('M0 -164C60 -164 106 -144 136 -110C92 -126 44 -128 0 -128S-92 -126 -136 -110C-106 -144 -60 -164 0 -164Z', C.furL, { line: 0, out: false, op: .75 }),
        shape('M-172 30C-158 106 -98 146 0 146S158 106 172 30C150 92 92 116 0 116S-150 92 -172 30Z', C.furD, { line: 0, out: false, op: .55 })], shown);
  }

  function eye(x, kind, p) {
    var s = x > 0 ? 1 : -1, lk = p.look || [0, 0], open = 1 - ((p.blink && p.blink.length ? p.blink[x > 0 ? 1 : 0] : p.blink) || 0), o = [], k = { out: false };
    if (kind === 'happy' || open < .18) return [shape(kind === 'happy' ? 'M' + (x - 34) + ' -8Q' + x + ' -54 ' + (x + 34) + ' -8' : 'M' + (x - 34) + ' -16Q' + x + ' 8 ' + (x + 34) + ' -16', 'none', { line: 13, out: false })];
    var ry = 44 * open, id = 'e' + (x > 0 ? 'r' : 'l') + p.id;
    o.push({ raw: '<clipPath id="' + id + '"><path d="' + ell(x, -18, 38, ry) + '"/></clipPath>' });
    o.push(shape(ell(x, -18, 38, ry), C.ink, k));
    var px = x + lk[0] * 10, py = -18 + lk[1] * 10, clip = function (inner) { o.push({ raw: '<g clip-path="url(#' + id + ')">' + inner + '</g>' }); };
    clip('<ellipse cx="' + px + '" cy="' + (py + 22) + '" rx="30" ry="24" fill="#2F8C93"/><circle cx="' + px + '" cy="' + (py + 2) + '" r="17" fill="none" stroke="' + C.butter + '" stroke-width="5.5"/><circle cx="' + (px - 13) + '" cy="' + (py - 18) + '" r="12" fill="#FFFDF6"/><circle cx="' + (px + 14) + '" cy="' + (py + 17) + '" r="6" fill="#FFFDF6"/>' +
      (kind === 'angry' ? '<path d="M' + (x - s * 50) + ' -84L' + (x + s * 54) + ' -84V-58L' + (x - s * 50) + ' -18Z" fill="' + C.fur + '" stroke="' + C.ink + '" stroke-width="12"/>' : '') + (kind === 'smug' ? '<path d="M' + (x - 60) + ' -90H' + (x + 60) + 'V-24H' + (x - 60) + 'Z" fill="' + C.fur + '" stroke="' + C.ink + '" stroke-width="12"/>' : '') + (kind === 'cry' ? '<ellipse cx="' + x + '" cy="26" rx="40" ry="18" fill="' + C.aqua + '"/>' : ''));
    return o;
  }
  function brow(kind) {
    var d = { angry: 'M34 -84L96 -110', cry: 'M38 -104Q66 -100 92 -78', smug: 'M40 -86Q68 -104 96 -92', open: 'M44 -96Q68 -110 92 -98', happy: 'M44 -92Q68 -108 92 -94' }[kind]; if (kind === 'angry') d = 'M36 -66L92 -92';
    var a = [shape(d, 'none', { line: 10, out: false })]; return a.concat(flip(a));
  }
  function face(p) {
    var e = p.eye || 'open', m = p.mouth || 'smile', gp = p.gape === undefined ? 1 : p.gape, gt = 'translate(0 70) scale(' + (1.12 - .12 * gp) + ' ' + gp + ') translate(0 -70)', puff = [shape('M0 22C26 12 82 22 80 62C78 98 28 100 0 80Z', C.cream, { line: 0, out: false })], k = { out: false }, o = [];
    o = o.concat(eye(-74, e, p), eye(74, e, p), brow(p.brow || e), [shape(ell(-122, 42, 26, 15), C.blush, { line: 0, out: false, op: .8 }), shape(ell(122, 42, 26, 15), C.blush, { line: 0, out: false, op: .8 })]);
    if (m === 'open' || m === 'shout') o.push(shape(m === 'open' ? 'M-34 72Q0 88 34 72C36 112 22 130 0 130S-36 112 -34 72Z' : 'M-46 70Q0 84 46 70C52 124 32 140 0 140S-52 124 -46 70Z', '#8E2B2B', { out: false, t: gt }), shape('M-22 112Q0 96 22 112Q14 130 0 130T-22 112Z', C.coral, { line: 0, out: false, t: gt }));
    if (m === 'wobble') o.push(shape('M-36 98C-34 80 34 80 36 98C40 124 -40 124 -36 98Z', '#8E2B2B', k));
    o = o.concat(puff, flip(puff), [shape('M-22 26C-12 14 12 14 22 26C24 42 10 50 0 50S-24 42 -22 26Z', C.ink, k)]);
    if (m === 'smile' || m === 'smug') o.push(shape(m === 'smile' ? 'M-38 72Q-20 92 0 70Q20 92 38 72' : 'M-30 78Q-8 92 10 78Q30 74 42 58', 'none', { line: 9, out: false })); else if (m === 'frown') o.push(shape('M-26 88Q0 66 26 88', 'none', { line: 9, out: false })); else o.push(shape('M0 48V70', 'none', { line: 8, out: false }));
    var w = function (d) { return shape(d, 'none', { line: 5, out: false, op: .9 }); }, ws = [w('M86 52Q124 48 158 36'), w('M88 66Q124 70 154 72')]; o = o.concat(ws, flip(ws));
    [[40, 48], [56, 62], [36, 66]].forEach(function (q) { [1, -1].forEach(function (s) { o.push(shape(ell(s * q[0], q[1], 3.4, 3.4), C.furD, { line: 0, out: false })); }); });
    return o;
  }
  function marks(kind) { // emotion marks
    if (kind === 'burst') return [[-58, -226, -24], [-104, -196, -44], [-10, -240, -4]].map(function (a) { return shape('M-11 -30H11L7 26H-7Z', C.butter, { t: 'translate(' + a[0] + ' ' + a[1] + ') rotate(' + a[2] + ')' }); });
    if (kind === 'vein') return [0, 90, 180, 270].map(function (a) { return shape('M8 -30Q8 -8 30 -8', 'none', { t: 'translate(104 -122) rotate(' + a + ')', line: 11, stroke: C.coralD, out: false }); });
    if (kind === 'tears') return [-1, 1].map(function (s) { return shape('M0 -30C18 -4 22 8 22 18A22 22 0 0 1 -22 18C-22 8 -18 -4 0 -30Z', C.aqua, { t: 'translate(' + s * 118 + ' 66)' }); });
    if (kind === 'crown') return [shape('M-52 18L-62 -36L-28 -12L0 -52L28 -12L62 -36L52 18Z', C.butter, { t: 'translate(24 -196) rotate(9)' })];
    return [];
  }
  function draw(list, mode, colour, w) {
    return list.map(function (s) {
      if (s.raw) return mode ? '' : s.raw; if (mode && !s.out) return '';
      var t = s.t ? ' transform="' + s.t + '"' : '', scale = (s.t.match(/scale\(([\d.]+)\)/) || [])[1] || 1;
      if (mode) return '<path d="' + s.d + '"' + t + ' fill="' + (s.fill === 'none' ? 'none' : colour) + '" stroke="' + colour + '" stroke-width="' + ((s.fill === 'none' ? s.line : LW) + w) / scale + '" stroke-linejoin="round" stroke-linecap="round"/>';
      return '<path d="' + s.d + '"' + t + ' fill="' + s.fill + '"' + (s.line ? ' stroke="' + (s.stroke || C.ink) + '" stroke-width="' + s.line / scale + '" stroke-linejoin="round" stroke-linecap="round"' : '') + (s.op ? ' opacity="' + s.op + '"' : '') + '/>';
    }).join('');
  }
  var n = 0;
  g.sealReset = function () { n = 0; }; // call once per frame: clip ids restart, so equal frames give equal markup
  g.seal = function (p) {
    p = Object.assign({ skin: 'sticker', edge: 34, id: ++n }, p); var b = p.swim ? swimmer(p) : p.body ? body(p) : { back: [], mid: [], front: [] }, h = p.head || [0, 0, 0], mk = marks(p.mark);
    var neck = 'translate(' + h[0] + ' ' + h[1] + ') rotate(' + h[2] + ' 0 130)', pop = p.markPop === undefined ? 1 : p.markPop;
    var parts = [[b.back.concat(b.mid), ''], [head(p.turn || 0), neck], [face(p), neck + (p.turn ? ' translate(' + 48 * p.turn + ' 0) scale(' + (1 - .1 * Math.abs(p.turn)) + ' 1)' : ''), 1], pop > .02 ? [mk, neck + (pop === 1 ? '' : ' translate(0 -60) scale(' + pop + ') translate(0 60)')] : [[], ''], [b.front, ''], [p.ball ? ball.apply(null, p.ball) : [], '']];
    var layer = function (mode, colour, w) { return parts.map(function (q) { return q[0].length ? '<g' + (q[2] && !mode ? ' data-face=""' : '') + (q[1] ? ' transform="' + q[1] + '"' : '') + '>' + draw(q[0], mode, colour, w) + '</g>' : ''; }).join(''); };
    var sq = p.squash || 0, foot = p.body ? 340 : 146; // squash against the ground, not the middle
    var tr = 'translate(0 ' + foot + ') rotate(' + (p.tilt || 0) + ' 0 ' + -foot + ') scale(' + (1 + sq) + ' ' + (1 - sq) + ') translate(0 ' + -foot + ')';
    if (p.skin === 'shadow') return '<g transform="' + tr + '">' + layer(1, p.colour || C.ink, p.rim || 0) + '</g>';
    return '<g transform="' + tr + '">' + (p.skin === 'sticker' ? layer(1, p.colour || C.cream, p.edge) : '') + layer() + '</g>';
  };
  // The seal in pieces, for showing how it is put together: each value is SVG markup in the same place as in seal().
  g.sealPieces = function (p) {
    p = Object.assign({ id: ++n, eye: 'open', mouth: 'smile' }, p); var h = head(0), f = face(p), b = body(p), e = p.eye, ink = function (s) { return s.fill === C.ink; };
    var eyes = eye(-74, e, p).concat(eye(74, e, p)), whisk = f.filter(function (s) { return s.line === 5; }), dots = f.filter(function (s) { return s.fill === C.furD; });
    return { band: draw(h.filter(function (s) { return s.fill === 'none'; })), skull: draw(h.filter(function (s) { return [C.fur, C.furL, C.furD].indexOf(s.fill) >= 0; })), cups: draw(h.filter(function (s) { return s.fill === C.coral || s.fill === C.butter; })),
      eyes: draw(eyes.concat(brow(e))), cheeks: draw(f.filter(function (s) { return s.fill === C.blush; })), muzzle: draw(f.filter(function (s) { return s.fill === C.cream || ink(s) && s.d.indexOf('M-22 26') === 0; })), whiskers: draw(whisk.concat(dots)),
      mouth: draw(f.filter(function (s) { return s.fill === '#8E2B2B' || (s.fill === C.coral && !s.line) || (s.fill === 'none' && [9, 8].indexOf(s.line) >= 0); })), body: draw(b.back.concat(b.mid, b.front)) };
  };
  g.sealEyes = function (p) { p = Object.assign({ id: ++n }, p); return draw(eye(-74, 'open', p).concat(eye(74, 'open', p))); };
  g.sealBall = function (x, y, r, spin, edge) { var b = ball(x, y, r, spin); return (edge ? draw(b, 1, C.cream, edge) : '') + draw(b); };
  g.SEAL = C;
})(typeof window === 'undefined' ? globalThis : window);
