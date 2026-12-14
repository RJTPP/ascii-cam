import { coreSource } from '../build.mjs';

const EXPORTS = [
  'CHAR_SETS', 'parseCustomChars', 'charsFor',
  'luma', 'charLookup', 'asciiIndexes', 'asciiLines', 'asciiText',
  'MIN_COLS', 'MAX_COLS', 'MAX_ROWS', 'gridSize', 'fitFont', 'naturalSize', 'outputSize',
  'IMAGE_MAX_SIDE', 'VIDEO_MAX_SIDE', 'FPS_CHOICES', 'frameInterval', 'recordFps', 'paceFrame',
  'pickRecordType', 'mediaKind', 'formatTime', 'baseName', 'outputName'
];

/** The functions in src/core/, evaluated the same way the page runs them. */
export function loadCore() {
  // eslint-disable-next-line no-new-func
  return new Function(`'use strict';\n${coreSource()}\nreturn { ${EXPORTS.join(', ')} };`)();
}

/** RGBA pixels for a cols × rows image where every pixel has the grey level fn(x, y). */
export function greyImage(cols, rows, fn) {
  const data = new Uint8ClampedArray(cols * rows * 4);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = fn(x, y), i = (y * cols + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return data;
}
