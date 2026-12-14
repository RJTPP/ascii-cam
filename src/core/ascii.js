/* ---- Pixels to characters ---------------------------------------------- */

/** Perceived brightness of a pixel, 0–255 (integer Rec. 601 weights). */
function luma(r, g, b) { return (r * 77 + g * 150 + b * 29) >> 8; }

/**
 * Lookup table from brightness (0–255) to an index into a ramp of `count` characters.
 *   contrast    multiplier around mid-grey (1 = unchanged)
 *   brightness  shift, -0.5 to 0.5 (0 = unchanged)
 *   invert      when true, the brightest pixels get the lightest character
 */
function charLookup(count, contrast, brightness, invert) {
  const lut = new Uint16Array(256);
  const last = Math.max(0, count - 1);
  for (let i = 0; i < 256; i++) {
    let t = (i / 255 - 0.5) * contrast + 0.5 + brightness;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    lut[i] = Math.round((invert ? t : 1 - t) * last);
  }
  return lut;
}

/**
 * Maps RGBA pixel data (cols × rows) to ramp indexes.
 * Reuses `out` when it has the right length.
 */
function asciiIndexes(rgba, cols, rows, lut, out) {
  const n = cols * rows;
  const idx = out && out.length === n ? out : new Uint16Array(n);
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    idx[p] = lut[(rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8];
  }
  return idx;
}

/** One string per row. */
function asciiLines(idx, cols, rows, chars) {
  const lines = new Array(rows);
  for (let y = 0, o = 0; y < rows; y++, o += cols) {
    let s = '';
    for (let x = 0; x < cols; x++) s += chars[idx[o + x]];
    lines[y] = s;
  }
  return lines;
}

/** Plain text of the art: rows joined by newlines, trailing spaces removed. */
function asciiText(idx, cols, rows, chars) {
  return asciiLines(idx, cols, rows, chars).map((line) => line.replace(/ +$/, '')).join('\n');
}
