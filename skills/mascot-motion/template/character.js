// The character as one function of its values, so every frame can be drawn again from numbers alone.
//   blob({ mood: 'calm' | 'glad', look: [x, y], blink: 0..1, squash: -0.3..0.3, wave: 0..1 })  ->  SVG, centred on the body
// Replace this with your own character. Keep it a pure function: no clocks, no Math.random.
(function (g) {
  'use strict';
  var C = { ink: '#12303A', body: '#FFC93C', shade: '#F29F1B', cheek: '#FF9C86', cream: '#FFF3DC' };
  g.blob = function (p) {
    p = Object.assign({ mood: 'calm', look: [0, 0], blink: 0, squash: 0, wave: 0 }, p);
    var s = p.squash, eyeH = 26 * (1 - p.blink), lx = p.look[0] * 10, ly = p.look[1] * 8;
    var eye = function (x) { return eyeH < 4 ? '<path d="M' + (x - 18) + ' -20Q' + x + ' -8 ' + (x + 18) + ' -20" fill="none" stroke="' + C.ink + '" stroke-width="9" stroke-linecap="round"/>' : '<ellipse cx="' + (x + lx) + '" cy="' + (-20 + ly) + '" rx="17" ry="' + eyeH + '" fill="' + C.ink + '"/><circle cx="' + (x + lx - 6) + '" cy="' + (-28 + ly) + '" r="6" fill="' + C.cream + '"/>'; };
    var mouth = p.mood === 'glad' ? '<path d="M-26 30Q0 62 26 30Z" fill="' + C.ink + '"/>' : '<path d="M-20 34Q0 48 20 34" fill="none" stroke="' + C.ink + '" stroke-width="8" stroke-linecap="round"/>';
    var arm = '<path transform="translate(118 10) rotate(' + (-60 * p.wave) + ')" d="M0 0C30 -10 52 0 60 20" fill="none" stroke="' + C.ink + '" stroke-width="12" stroke-linecap="round"/>';
    return '<g transform="translate(0 130) scale(' + (1 + s) + ' ' + (1 - s) + ') translate(0 -130)">' + arm +
      '<path d="M0 -150C90 -150 140 -40 140 40C140 110 80 130 0 130S-140 110 -140 40C-140 -40 -90 -150 0 -150Z" fill="' + C.body + '" stroke="' + C.ink + '" stroke-width="9"/>' +
      '<path d="M-110 70C-80 118 80 118 110 70" fill="none" stroke="' + C.shade + '" stroke-width="14" stroke-linecap="round"/>' +
      eye(-48) + eye(48) + '<ellipse cx="-86" cy="22" rx="20" ry="12" fill="' + C.cheek + '"/><ellipse cx="86" cy="22" rx="20" ry="12" fill="' + C.cheek + '"/>' + mouth + '</g>';
  };
  g.BLOB = C;
})(window);
