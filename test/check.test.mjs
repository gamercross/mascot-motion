import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
// A copy of the example with one scene change moved by the given number of seconds.
function check(shift) {
  const dir = mkdtempSync(join(tmpdir(), 'off-beat-'));
  try {
    cpSync(join(root, 'example/mulgae'), dir, { recursive: true });
    const f = join(dir, 'beats.json'), m = JSON.parse(readFileSync(f, 'utf8')), d = shift * m.bpm / 60, i = m.scenes.findIndex((s) => s.id === 'juggle');
    m.scenes[i].from += d; m.scenes[i - 1].to += d; writeFileSync(f, JSON.stringify(m));
    return spawnSync('node', [join(root, 'engine/check.mjs'), dir, '--only', 'cuts', '--mp4', join(dir, 'none.mp4')], { encoding: 'utf8' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('cuts on the beat pass', () => { const r = check(0); assert.equal(r.status, 0, r.stdout + r.stderr); });
test('a cut 0.1 s off the beat fails', () => { const r = check(0.1); assert.equal(r.status, 1); assert.match(r.stdout, /ms off the beat/); });
test('the score is the same every time', async () => {
  const { synth } = await import('../engine/music.mjs'), read = (n) => JSON.parse(readFileSync(join(root, 'example/mulgae', n), 'utf8')), one = synth(read('score.json'), read('beats.json')), two = synth(read('score.json'), read('beats.json'));
  assert.deepEqual(Buffer.from(one[0].buffer), Buffer.from(two[0].buffer));
});
test('the upright cut borrows scenes and music from the wide one', async () => {
  const { loadBeats } = await import('../engine/lib/util.mjs'), wide = loadBeats(join(root, 'example/mulgae')), tall = loadBeats(join(root, 'example/mulgae-shorts'));
  assert.deepEqual(tall.scenes, wide.scenes); assert.equal(tall.bpm, wide.bpm); assert.deepEqual(tall.size, [1080, 1920]);
  assert.equal(join(root, 'example/mulgae-shorts', tall.score), join(root, 'example/mulgae/score.json'));
});
test('the journey film shows only real commands and real output', () => {
  const src = readFileSync(join(root, 'example/journey/scenes.js'), 'utf8'), readme = readFileSync(join(root, 'README.md'), 'utf8');
  const shown = (name) => src.match(new RegExp(`${name} = '([^']+)'`))[1];
  for (const cmd of [shown('CHECK'), shown('RENDER')]) assert.ok(readme.includes(cmd.slice(2)), `${cmd} is not in the README`);
  assert.ok(check(0).stdout.includes(shown('OK')), 'the ok line differs from a real run');
  const fail = check(0.1).stdout;
  assert.ok(fail.includes('beats.json: "juggle" starts at beat 20.213333333333335') && fail.includes('9.483 s: dark -> juggle.0 is 108 ms off the beat'), 'the FAIL lines differ from a real run');
});
// The smallest film there is: two words, the second one starting at the given x.
function words(x) {
  const dir = mkdtempSync(join(tmpdir(), 'overlap-'));
  try {
    writeFileSync(join(dir, 'beats.json'), JSON.stringify({ bpm: 120, fps: 60, duration: 0.5, size: [640, 360], scenes: [{ id: 'one', from: 0, to: 1, cause: 'two words' }] }));
    writeFileSync(join(dir, 'film.html'), `<!doctype html><svg id="stage" width="640" height="360" style="display:block"></svg><script>window.ready = Promise.resolve(); window.cutKey = () => 'one'; window.seek = () => { document.getElementById('stage').innerHTML = '<text x="100" y="180" font-size="40">first</text><text x="${x}" y="180" font-size="40">second</text>'; };</script>`);
    return spawnSync('node', [join(root, 'engine/check.mjs'), dir, '--only', 'text', '--mp4', join(dir, 'none.mp4')], { encoding: 'utf8' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('words apart from each other pass', () => { const r = words(300); assert.equal(r.status, 0, r.stdout + r.stderr); });
test('words on top of each other fail', () => { const r = words(130); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stdout, /"first" over "second" overlap/); });
