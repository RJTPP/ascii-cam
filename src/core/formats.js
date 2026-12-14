/* ---- Files, names and formats ------------------------------------------ */

/** Video types to record in, best first. MP4 plays almost everywhere; WebM is the fallback. */
const RECORD_TYPES = [
  ['video/mp4;codecs=avc1', 'mp4'],
  ['video/mp4', 'mp4'],
  ['video/webm;codecs=vp9', 'webm'],
  ['video/webm;codecs=vp8', 'webm'],
  ['video/webm', 'webm']
];

/** First supported recording type, or null. `isSupported` is MediaRecorder.isTypeSupported. */
function pickRecordType(isSupported) {
  for (const [mime, ext] of RECORD_TYPES) {
    try { if (isSupported(mime)) return { mime, ext }; } catch { /* treat as unsupported */ }
  }
  return null;
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif|svg|ico|heic|heif)$/i;
const VIDEO_EXT = /\.(mp4|m4v|webm|mov|ogv|ogg|mkv)$/i;

/** 'image', 'video' or null, from the MIME type, else the file name. */
function mediaKind(type, name) {
  if (/^image\//i.test(type || '')) return 'image';
  if (/^video\//i.test(type || '')) return 'video';
  if (IMAGE_EXT.test(name || '')) return 'image';
  if (VIDEO_EXT.test(name || '')) return 'video';
  return null;
}

/** m:ss, or h:mm:ss for an hour or more. */
function formatTime(sec) {
  const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const ss = String(r).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** A file name without its extension, made safe to download under. */
function baseName(fileName) {
  const base = String(fileName || '').replace(/\.[^./\\]*$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim();
  return base || 'ascii-cam';
}

function pad2(n) { return String(n).padStart(2, '0'); }

/**
 * Download name for saved output: "photo-ascii.png" for a file source,
 * "ascii-cam-20261214-153012.png" for the camera or screen.
 */
function outputName(sourceName, ext, date) {
  if (sourceName) return `${baseName(sourceName)}-ascii.${ext}`;
  const d = date || new Date();
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
  return `ascii-cam-${stamp}.${ext}`;
}
