/* ---- Grid and output sizes ----------------------------------------------
 * A cell is one character: `adv` font-size units wide and one font-size tall
 * (the art is drawn with a line height of 1). `adv` is measured from the
 * monospace font at start-up and is about 0.6.
 */
const MIN_COLS = 20;
const MAX_COLS = 800;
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
 * `maxSide` or the area would pass `maxArea` (Safari refuses larger canvases).
 * Width and height are even, which video encoders need.
 */
function naturalSize(cols, rows, adv, maxSide, maxArea) {
  const side = maxSide || 4096, area = maxArea || 16777216;
  let fs = Math.min(16, side / (cols * adv), side / rows, Math.sqrt(area / (cols * adv * rows)));
  /* Rounding up to whole, even pixels can push the area just over the limit. */
  for (;;) {
    const width = even(Math.ceil(cols * adv * fs)), height = even(Math.ceil(rows * fs));
    if (width * height <= area || fs < 1) return { width, height };
    fs *= 0.998;
  }
}

/** Longest side of saved images and of recorded video (encoders often refuse more). */
const IMAGE_MAX_SIDE = 8192;
const VIDEO_MAX_SIDE = 4096;

/**
 * Pixel size of a saved image or video: 'art' (own size) or '1080p'
 * (1920 × 1080, art centred). `maxSide` defaults to the video limit.
 */
function outputSize(mode, cols, rows, adv, maxSide) {
  if (mode === '1080p') return { width: 1920, height: 1080 };
  return naturalSize(cols, rows, adv, maxSide || VIDEO_MAX_SIDE);
}

/* ---- Frame rate --------------------------------------------------------- */
const FPS_CHOICES = ['auto', '60', '30', '24', '15', '10'];

/** Shortest time between drawn frames, in ms. Auto follows the source, capped at 60. */
function frameInterval(setting) {
  const n = parseInt(setting, 10);
  return 1000 / (n > 0 ? n : 60);
}

/** Frame rate of recorded video: the chosen cap, or 30 for Auto. */
function recordFps(setting) {
  const n = parseInt(setting, 10);
  return n > 0 ? n : 30;
}

/**
 * Frame pacing. Returns the new "last drawn" time when a frame may be drawn
 * at `now`, or -1 to skip it. The schedule advances by whole intervals, so a
 * 24 fps cap averages 24 fps on a 60 Hz display rather than rounding down to
 * 20. A 2 ms slack absorbs timer jitter; after a long gap it restarts at `now`.
 */
function paceFrame(last, now, interval) {
  if (now - last < interval - 2) return -1;
  return now - last > interval * 2 ? now : last + interval;
}
