import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './helpers.mjs';

const C = loadCore();

test('pickRecordType prefers MP4, falls back to WebM, else null', () => {
  assert.deepEqual(C.pickRecordType(() => true), { mime: 'video/mp4;codecs=avc1', ext: 'mp4' });
  assert.deepEqual(C.pickRecordType((t) => t.startsWith('video/webm')), { mime: 'video/webm;codecs=vp9', ext: 'webm' });
  assert.deepEqual(C.pickRecordType((t) => t === 'video/webm'), { mime: 'video/webm', ext: 'webm' });
  assert.equal(C.pickRecordType(() => false), null);
  assert.equal(C.pickRecordType(() => { throw new Error('x'); }), null);
});

test('mediaKind from type, then file name', () => {
  assert.equal(C.mediaKind('image/png', 'a.png'), 'image');
  assert.equal(C.mediaKind('video/quicktime', 'a.mov'), 'video');
  assert.equal(C.mediaKind('', 'clip.MP4'), 'video');
  assert.equal(C.mediaKind('', 'photo.JPEG'), 'image');
  assert.equal(C.mediaKind('application/pdf', 'doc.pdf'), null);
  assert.equal(C.mediaKind('', ''), null);
});

test('formatTime', () => {
  assert.equal(C.formatTime(0), '0:00');
  assert.equal(C.formatTime(5.9), '0:05');
  assert.equal(C.formatTime(65), '1:05');
  assert.equal(C.formatTime(3725), '1:02:05');
  assert.equal(C.formatTime(NaN), '0:00');
  assert.equal(C.formatTime(Infinity), '0:00');
});

test('output names', () => {
  const d = new Date(2026, 11, 14, 9, 5, 7);
  assert.equal(C.outputName('', 'png', d), 'ascii-cam-20261214-090507.png');
  assert.equal(C.outputName('Holiday photo.jpeg', 'png', d), 'Holiday photo-ascii.png');
  assert.equal(C.outputName('clip.final.mp4', 'webm', d), 'clip.final-ascii.webm');
  assert.equal(C.baseName('a/b:c?.png'), 'a-b-c-');
  assert.equal(C.baseName('.png'), 'ascii-cam');
});
