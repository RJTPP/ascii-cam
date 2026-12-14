/* ---- Settings and shared state ------------------------------------------ */
const DEFAULTS = Object.freeze({
  cols: 150,
  contrast: 1,
  brightness: 0,      // slider value, -100 to 100
  invert: false,
  charset: 'simple',
  custom: '',
  color: 'white',     // 'full', 'white', 'green' or 'amber'
  fps: 'auto',        // frame rate cap: 'auto' or one of FPS_CHOICES
  outSize: 'art'      // 'art' or '1080p'
});

/** Current settings. `mirror` is set per source (on for the camera, off otherwise). */
const S = Object.assign({ mirror: false }, DEFAULTS);

const MONO = { white: '#ececec', green: '#39ff7a', amber: '#ffb52e' };
const ART_BG = '#000000';

/** Derived from the settings by refreshMapping(). */
const D = { chars: CHAR_SETS.simple.chars, lut: null, uniform: true };

/** Width of one monospace character per font-size unit; measured at start-up. */
let ADV = 0.6;

/** The current source. kind: null, 'camera', 'screen', 'image' or 'video'. */
const src = { kind: null, el: null, stream: null, url: null, name: '', label: '', frameCb: false, lastCb: 0 };

/** The latest rendered frame (see renderFrame), or null. */
let art = null;
