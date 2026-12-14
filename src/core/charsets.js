/* ---- Character sets -------------------------------------------------------
 * Each ramp is ordered from the densest character to the lightest. The art is
 * drawn light on a dark background, so the brightest pixels get the first
 * character and the darkest get the last (usually a space).
 */
const CHAR_SETS = {
  simple: { label: 'Simple', chars: Array.from('@%#*+=-;:,. ') },
  standard: {
    label: 'Standard',
    chars: Array.from(" .-'`:_,^=;><+!rc*/z?sLTv)J7(|Fi{C}fI31tlu[neoZ5Yxjya]2ESwqkP6h9d4VpOGbUAKXHm8RD#$Bg0MNWQ%&@").reverse()
  },
  pixel: { label: 'Pixel', chars: ['█', '▓', '▒', '░', ' '] },
  ternary: { label: 'Ternary', chars: ['.', '.', ',', ',', ' '] },
  bw: { label: 'Black & white', chars: ['#', '#', '.', ' ', ' '] }
};

/** Splits custom text into characters (whole code points), dropping line breaks and tabs. */
function parseCustomChars(text) {
  return Array.from(String(text == null ? '' : text)).filter((c) => c !== '\n' && c !== '\r' && c !== '\t');
}

/** The ramp to use for a set id. Custom text with no characters falls back to Simple. */
function charsFor(setId, customText) {
  if (setId === 'custom') {
    const chars = parseCustomChars(customText);
    return chars.length ? chars : CHAR_SETS.simple.chars;
  }
  return (CHAR_SETS[setId] || CHAR_SETS.simple).chars;
}
