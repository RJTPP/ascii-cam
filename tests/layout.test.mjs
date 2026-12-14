import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './helpers.mjs';

const C = loadCore();
const ADV = 0.6;

test('gridSize keeps the source shape with 0.6-wide cells', () => {
  assert.deepEqual(C.gridSize(1280, 720, 150, ADV), { cols: 150, rows: 51 });
  assert.deepEqual(C.gridSize(1000, 1000, 100, ADV), { cols: 100, rows: 60 });
  // The art's own shape (cols * 0.6 : rows) is close to the source's.
  const g = C.gridSize(1920, 1080, 200, ADV);
  assert.ok(Math.abs((g.cols * ADV) / g.rows - 1920 / 1080) < 0.03);
});

test('gridSize clamps columns and rows', () => {
  assert.equal(C.gridSize(100, 100, 5000, ADV).cols, C.MAX_COLS);
  assert.equal(C.gridSize(100, 100, NaN, ADV).cols, C.MIN_COLS);
  assert.equal(C.gridSize(10000, 10, 100, ADV).rows, 1, 'a very wide source still has a row');
  assert.equal(C.gridSize(10, 100000, 400, ADV).rows, C.MAX_ROWS, 'a very tall source is capped');
});

test('fitFont fits the limiting side', () => {
  assert.equal(C.fitFont(100, 50, ADV, 600, 1000), 10, 'width-limited');
  assert.equal(C.fitFont(100, 50, ADV, 6000, 500), 10, 'height-limited');
  assert.equal(C.fitFont(1000, 1000, ADV, 1, 1), 0.5, 'never below 0.5');
});

test('naturalSize uses 16 px characters and even sides', () => {
  const s = C.naturalSize(150, 51, ADV);
  assert.deepEqual(s, { width: 1440, height: 816 });
  const odd = C.naturalSize(151, 51, ADV);
  assert.equal(odd.width % 2, 0);
  assert.equal(odd.height % 2, 0);
});

test('naturalSize stays within the maximum side', () => {
  const s = C.naturalSize(400, 1000, ADV);
  assert.ok(s.width <= 4096 && s.height <= 4096, JSON.stringify(s));
  assert.equal(s.height, 4096);
});

test('outputSize: art or 1080p', () => {
  assert.deepEqual(C.outputSize('1080p', 150, 51, ADV), { width: 1920, height: 1080 });
  assert.deepEqual(C.outputSize('art', 150, 51, ADV), C.naturalSize(150, 51, ADV));
});

test('width goes up to 800 characters', () => {
  assert.equal(C.MAX_COLS, 800);
  assert.equal(C.gridSize(1920, 1080, 800, ADV).cols, 800);
});

test('saved images may be larger than video, within the area limit', () => {
  const img = C.outputSize('art', 800, 270, ADV, C.IMAGE_MAX_SIDE);
  const vid = C.outputSize('art', 800, 270, ADV);
  assert.ok(vid.width <= C.VIDEO_MAX_SIDE && vid.height <= C.VIDEO_MAX_SIDE, JSON.stringify(vid));
  assert.ok(img.width > vid.width, 'image keeps bigger characters than video');
  assert.ok(img.width <= C.IMAGE_MAX_SIDE && img.height <= C.IMAGE_MAX_SIDE, JSON.stringify(img));
  assert.ok(img.width * img.height <= 16777216, `area ${img.width * img.height}`);
  for (const [c, r] of [[800, 271], [800, 450], [640, 1000], [799, 333]]) {
    const s = C.outputSize('art', c, r, ADV, C.IMAGE_MAX_SIDE);
    assert.ok(s.width * s.height <= 16777216, `${c}x${r}: ${s.width}x${s.height}`);
  }
  assert.deepEqual(C.outputSize('art', 150, 51, ADV, C.IMAGE_MAX_SIDE), C.naturalSize(150, 51, ADV), 'small art is unaffected');
});

test('frame rate settings', () => {
  assert.deepEqual(C.FPS_CHOICES, ['auto', '60', '30', '24', '15', '10']);
  assert.equal(C.frameInterval('auto'), 1000 / 60);
  assert.equal(C.frameInterval('15'), 1000 / 15);
  assert.equal(C.recordFps('auto'), 30);
  assert.equal(C.recordFps('60'), 60);
  assert.equal(C.recordFps('10'), 10);
});

/** Drawn frames per second when the loop ticks at `hz` with new source frames every tick. */
function simulate(cap, hz, seconds = 10) {
  const interval = C.frameInterval(cap);
  let last = -1e9, drawn = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const now = (i * 1000) / hz + (i % 3) * 0.7; // a little jitter
    const next = C.paceFrame(last, now, interval);
    if (next >= 0) { last = next; drawn++; }
  }
  return drawn / seconds;
}

test('paceFrame holds the average rate to the cap', () => {
  for (const [cap, hz, want] of [['30', 60, 30], ['24', 60, 24], ['15', 60, 15], ['10', 120, 10], ['60', 120, 60], ['60', 60, 60], ['auto', 144, 60], ['30', 30, 30]]) {
    const got = simulate(cap, hz);
    assert.ok(Math.abs(got - want) <= 0.5, `cap ${cap} at ${hz} Hz: ${got} fps, want ${want}`);
  }
});

test('paceFrame restarts after a long gap instead of bursting', () => {
  const interval = C.frameInterval('30');
  const next = C.paceFrame(0, 5000, interval);
  assert.equal(next, 5000);
  assert.equal(C.paceFrame(next, 5010, interval), -1);
});
