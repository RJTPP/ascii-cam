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
