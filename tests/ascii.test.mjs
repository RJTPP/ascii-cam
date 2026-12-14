import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, greyImage } from './helpers.mjs';

const C = loadCore();

test('luma weighs green most and covers 0–255', () => {
  assert.equal(C.luma(0, 0, 0), 0);
  assert.equal(C.luma(255, 255, 255), 255);
  assert.ok(C.luma(0, 255, 0) > C.luma(255, 0, 0));
  assert.ok(C.luma(255, 0, 0) > C.luma(0, 0, 255));
});

test('charLookup maps bright to the first (densest) character and dark to the last', () => {
  const lut = C.charLookup(10, 1, 0, false);
  assert.equal(lut[255], 0);
  assert.equal(lut[0], 9);
  for (let i = 1; i < 256; i++) assert.ok(lut[i] <= lut[i - 1], `not monotonic at ${i}`);
});

test('charLookup invert reverses the mapping', () => {
  const lut = C.charLookup(10, 1, 0, true);
  assert.equal(lut[255], 9);
  assert.equal(lut[0], 0);
});

test('charLookup contrast and brightness', () => {
  const flat = C.charLookup(11, 1, 0, false);
  const high = C.charLookup(11, 2, 0, false);
  assert.equal(high[200], 0, 'high contrast pushes light greys to the brightest character');
  assert.equal(high[55], 10, 'and dark greys to the darkest');
  assert.equal(flat[128], high[128], 'mid-grey stays put');
  const brighter = C.charLookup(11, 1, 0.25, false);
  assert.ok(brighter[100] < flat[100]);
  const full = C.charLookup(11, 1, 0.5, false);
  assert.equal(full[128], 0);
  assert.equal(C.charLookup(11, 1, -0.5, false)[128], 10);
});

test('charLookup with one character always gives index 0', () => {
  const lut = C.charLookup(1, 1.5, 0.2, false);
  assert.ok(lut.every((v) => v === 0));
});

test('asciiIndexes, asciiLines and asciiText on a horizontal gradient', () => {
  const chars = Array.from('@#. ');
  const lut = C.charLookup(chars.length, 1, 0, false);
  const cols = 4, rows = 2;
  const rgba = greyImage(cols, rows, (x) => [255, 170, 85, 0][x]);
  const idx = C.asciiIndexes(rgba, cols, rows, lut);
  assert.deepEqual(Array.from(idx), [0, 1, 2, 3, 0, 1, 2, 3]);
  assert.deepEqual(C.asciiLines(idx, cols, rows, chars), ['@#. ', '@#. ']);
  assert.equal(C.asciiText(idx, cols, rows, chars), '@#.\n@#.');
});

test('asciiIndexes reuses an output buffer of the right size', () => {
  const lut = C.charLookup(4, 1, 0, false);
  const rgba = greyImage(3, 3, () => 0);
  const out = new Uint16Array(9);
  assert.equal(C.asciiIndexes(rgba, 3, 3, lut, out), out);
  assert.notEqual(C.asciiIndexes(rgba, 3, 3, lut, new Uint16Array(4)).length, 4);
});

test('character sets are dense to light and non-empty', () => {
  for (const [id, set] of Object.entries(C.CHAR_SETS)) {
    assert.ok(set.chars.length >= 2, id);
    assert.ok(set.label, id);
  }
  assert.equal(C.CHAR_SETS.standard.chars[0], '@');
  assert.equal(C.CHAR_SETS.standard.chars.at(-1), ' ');
  assert.equal(C.CHAR_SETS.simple.chars.at(-1), ' ');
});

test('custom characters', () => {
  assert.deepEqual(C.parseCustomChars('ab\n\tc '), ['a', 'b', 'c', ' ']);
  assert.deepEqual(C.parseCustomChars('😀█'), ['😀', '█'], 'keeps characters outside the basic plane whole');
  assert.deepEqual(C.parseCustomChars(null), []);
  assert.deepEqual(C.charsFor('custom', '#.'), ['#', '.']);
  assert.equal(C.charsFor('custom', ''), C.CHAR_SETS.simple.chars, 'empty custom falls back to Simple');
  assert.equal(C.charsFor('nope'), C.CHAR_SETS.simple.chars);
  assert.equal(C.charsFor('pixel'), C.CHAR_SETS.pixel.chars);
});
