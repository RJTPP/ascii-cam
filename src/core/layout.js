/* ---- Grid and output sizes ----------------------------------------------
 * A cell is one character: `adv` font-size units wide and one font-size tall
 * (the art is drawn with a line height of 1). `adv` is measured from the
 * monospace font at start-up and is about 0.6.
 */
const MIN_COLS = 20;
const MAX_COLS = 400;
const MAX_ROWS = 1000;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/** Rows needed so the art keeps the source's shape. */
function gridSize(srcW, srcH, cols, adv) {
  const c = clamp(Math.round(cols) || MIN_COLS, 1, MAX_COLS);
  const rows = clamp(Math.round((srcH / srcW) * c * adv), 1, MAX_ROWS);
  return { cols: c, rows };
}

/** Largest font size at which a cols × rows grid fits in a box. */
function fitFont(cols, rows, adv, boxW, boxH) {
  return Math.max(0.5, Math.min(boxW / (cols * adv), boxH / rows));
}

function even(n) { return n + (n & 1); }

/**
 * The art at its own size: 16 px characters, scaled down if a side would pass
 * `maxSide`. Width and height are even, which video encoders need.
 */
function naturalSize(cols, rows, adv, fontSize, maxSide) {
  const fs = Math.min(fontSize || 16, (maxSide || 4096) / (cols * adv), (maxSide || 4096) / rows);
  return { width: even(Math.ceil(cols * adv * fs)), height: even(Math.ceil(rows * fs)) };
}

/** Pixel size of a saved image or video: 'art' (own size) or '1080p' (1920 × 1080, art centred). */
function outputSize(mode, cols, rows, adv) {
  if (mode === '1080p') return { width: 1920, height: 1080 };
  return naturalSize(cols, rows, adv);
}
