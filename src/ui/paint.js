/* ---- Drawing the art onto a canvas ---------------------------------------
 * Monochrome: each row is drawn as one string, which is fast. Full color: the
 * characters are drawn white, then the small sampled image (one pixel per
 * cell) is stretched over them with 'source-in', so each character takes its
 * cell's color in a single draw. Ramps whose characters are not all the width
 * of the font's cell (emoji, some symbols) are drawn one cell at a time.
 */
const measureCtx = document.createElement('canvas').getContext('2d');

function fontAt(px) { return `${px}px ${FONT_STACK}`; }

function measureAdvance() {
  measureCtx.font = fontAt(100);
  return measureCtx.measureText('M'.repeat(20)).width / 2000 || 0.6;
}

/** Actual cell width at a font size (fonts can round advances at small sizes). */
function cellWidth(fs) {
  measureCtx.font = fontAt(fs);
  return measureCtx.measureText('M'.repeat(50)).width / 50;
}

/** True when every character is exactly one cell wide, so rows can be drawn as strings. */
function charsUniform(chars) {
  measureCtx.font = fontAt(100);
  const w = measureCtx.measureText('M').width;
  return chars.every((c) => Math.abs(measureCtx.measureText(c).width - w) < w * 0.01);
}

/** Font size, cell size and offset that fit a cols × rows grid centred in a box (canvas pixels). */
function fitCells(cols, rows, boxW, boxH) {
  let fs = fitFont(cols, rows, ADV, boxW, boxH);
  let cw = cellWidth(fs);
  if (cols * cw > boxW) { fs *= boxW / (cols * cw); cw = cellWidth(fs); }
  return { fs, cw, ch: fs, ox: Math.round((boxW - cols * cw) / 2), oy: Math.round((boxH - rows * fs) / 2) };
}

function paintArt(ctx, W, H, frame, L) {
  const { cols, rows, idx, chars, lines } = frame;
  const full = frame.color === 'full';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  ctx.font = fontAt(L.fs);
  if ('fontKerning' in ctx) ctx.fontKerning = 'none';
  ctx.textBaseline = 'top';
  ctx.fillStyle = full ? '#ffffff' : MONO[frame.color] || MONO.white;

  if (lines) {
    ctx.textAlign = 'left';
    for (let y = 0; y < rows; y++) ctx.fillText(lines[y], L.ox, L.oy + y * L.ch);
  } else {
    ctx.textAlign = 'center';
    for (let y = 0, o = 0; y < rows; y++, o += cols) {
      const ty = L.oy + y * L.ch;
      for (let x = 0; x < cols; x++) {
        const c = chars[idx[o + x]];
        if (c !== ' ') ctx.fillText(c, L.ox + (x + 0.5) * L.cw, ty);
      }
    }
  }

  if (full) {
    ctx.globalCompositeOperation = 'source-in';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame.sample, 0, 0, cols, rows, L.ox, L.oy, cols * L.cw, rows * L.ch);
  }
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = ART_BG;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
}
