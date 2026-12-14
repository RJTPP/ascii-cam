/* ---- Render loop ---------------------------------------------------------
 * The source is drawn into a tiny canvas with one pixel per character, read
 * back, mapped to characters and painted on the preview (and on the recording
 * canvas while recording). A still image is drawn again only when a setting
 * changes; video is drawn on each new frame.
 */
const sampleCv = document.createElement('canvas');
const sctx = sampleCv.getContext('2d', { willReadFrequently: true });
const view = $('view');
const vctx = view.getContext('2d');

let dirty = true;
let lastDraw = -1e9;  // time of the last drawn frame, for the frame rate cap
let lastVideoTime = -1;
let viewKey = '';
let viewL = null;
let fpsFrames = 0;
let fpsSince = performance.now();

function markDirty() { dirty = true; }

/** Recomputes the ramp and lookup table from the settings. */
function refreshMapping() {
  D.chars = charsFor(S.charset, S.custom);
  D.lut = charLookup(D.chars.length, S.contrast, S.brightness / 200, S.invert);
  D.uniform = charsUniform(D.chars);
  dirty = true;
}

function sourceSize() {
  const el = src.el;
  if (!el) return null;
  const w = src.kind === 'image' ? el.naturalWidth : el.videoWidth;
  const h = src.kind === 'image' ? el.naturalHeight : el.videoHeight;
  return w && h ? { w, h } : null;
}

function renderFrame() {
  const size = sourceSize();
  if (!size) return false;
  const g = gridSize(size.w, size.h, S.cols, ADV);
  if (sampleCv.width !== g.cols || sampleCv.height !== g.rows) {
    sampleCv.width = g.cols;
    sampleCv.height = g.rows;
  }
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, g.cols, g.rows);
  if (S.mirror) sctx.setTransform(-1, 0, 0, 1, g.cols, 0);
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  try {
    sctx.drawImage(src.el, 0, 0, g.cols, g.rows);
  } catch {
    return false;
  } finally {
    sctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const data = sctx.getImageData(0, 0, g.cols, g.rows).data;
  const idx = asciiIndexes(data, g.cols, g.rows, D.lut, art && art.idx);
  const sizeChanged = !art || art.cols !== g.cols || art.rows !== g.rows;
  art = {
    cols: g.cols, rows: g.rows, idx, chars: D.chars, color: S.color, sample: sampleCv,
    lines: D.uniform ? asciiLines(idx, g.cols, g.rows, D.chars) : null
  };
  drawView();
  if (rec.active) drawRecording();
  if (sizeChanged) updateGridStat();
  countFrame();
  return true;
}

function drawView() {
  const wrap = $('canvasWrap');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const bw = Math.max(1, wrap.clientWidth), bh = Math.max(1, wrap.clientHeight);
  const key = `${art.cols}x${art.rows}@${bw}x${bh}x${dpr}`;
  if (key !== viewKey) {
    viewKey = key;
    const L = fitCells(art.cols, art.rows, bw * dpr, bh * dpr);
    const W = Math.max(1, Math.ceil(art.cols * L.cw));
    const H = Math.max(1, Math.ceil(art.rows * L.ch));
    view.width = W;
    view.height = H;
    view.style.width = `${W / dpr}px`;
    view.style.height = `${H / dpr}px`;
    viewL = { fs: L.fs, cw: L.cw, ch: L.ch, ox: 0, oy: 0, W, H };
  }
  paintArt(vctx, viewL.W, viewL.H, art, viewL);
}

function countFrame() {
  fpsFrames++;
  const now = performance.now();
  if (now - fpsSince >= 1000) {
    const fps = Math.round((fpsFrames * 1000) / (now - fpsSince));
    $('fpsStat').textContent = `${fps} fps`;
    fpsFrames = 0;
    fpsSince = now;
  }
}

function updateGridStat() {
  $('gridStat').textContent = art ? `${art.cols} × ${art.rows}` : '';
}

/** One step of the loop: draws if a setting changed or the video has a new frame. */
function step() {
  if (!src.el) return;
  if (src.kind !== 'image') {
    const v = src.el;
    /* New frames are signalled by requestVideoFrameCallback where it works;
       otherwise (or when it stops firing, e.g. in a background tab) the
       playback time is watched instead. */
    if (!src.frameCb || performance.now() - src.lastCb > 250) {
      if (v.currentTime !== lastVideoTime) { lastVideoTime = v.currentTime; dirty = true; }
    }
  }
  if (!dirty) return;
  /* Moving sources are held to the frame rate cap. A still image, or a paused
     video after a setting changes, is drawn straight away. */
  const moving = src.kind !== 'image' && !src.el.paused;
  if (moving) {
    const now = performance.now();
    const next = paceFrame(lastDraw, now, frameInterval(S.fps));
    if (next < 0) return;
    lastDraw = next;
  }
  dirty = false;
  if (!renderFrame()) dirty = true;
}

function loop() {
  requestAnimationFrame(loop);
  step();
}

/** Marks a frame as new whenever the browser presents one from this video element. */
function watchFrames(v) {
  if (typeof v.requestVideoFrameCallback !== 'function') return false;
  const onFrame = () => {
    if (src.el !== v) return;
    src.lastCb = performance.now();
    dirty = true;
    v.requestVideoFrameCallback(onFrame);
  };
  v.requestVideoFrameCallback(onFrame);
  return true;
}
