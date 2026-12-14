/* ---- Recording ------------------------------------------------------------
 * The art is drawn onto a fixed-size canvas whose stream goes to a
 * MediaRecorder. 'live' records until stopped; 'export' plays a video file
 * once from the start and stops at its end.
 * While recording, a timer also drives the loop, because animation frames
 * stop when the tab is in the background (e.g. while sharing another window).
 * The video's frame rate follows the frame rate setting (30 for Auto).
 */
const rec = {
  active: false, mode: null, recorder: null, session: null,
  cv: document.createElement('canvas'), ctx: null, size: null, key: '', L: null,
  timer: 0, started: 0, video: null, onTime: null, onEnded: null
};
rec.ctx = rec.cv.getContext('2d');

function canRecord() {
  return typeof MediaRecorder !== 'undefined' && typeof rec.cv.captureStream === 'function';
}

function drawRecording() {
  const key = `${art.cols}x${art.rows}`;
  if (key !== rec.key) {
    rec.key = key;
    rec.L = fitCells(art.cols, art.rows, rec.size.width, rec.size.height);
  }
  paintArt(rec.ctx, rec.size.width, rec.size.height, art, rec.L);
}

function startRecording(mode) {
  if (!art || rec.active) return false;
  if (!canRecord()) { toast('Recording isn\'t supported in this browser.', 'error'); return false; }
  const type = pickRecordType((t) => MediaRecorder.isTypeSupported(t));
  rec.size = outputSize(S.outSize, art.cols, art.rows, ADV);
  rec.cv.width = rec.size.width;
  rec.cv.height = rec.size.height;
  rec.key = '';
  drawRecording();

  let recorder;
  try {
    const stream = rec.cv.captureStream(recordFps(S.fps));
    recorder = new MediaRecorder(stream, type ? { mimeType: type.mime, videoBitsPerSecond: 8000000 } : undefined);
  } catch (err) {
    toast(`Recording couldn't start: ${err.message || err}`, 'error');
    return false;
  }
  const actual = recorder.mimeType || (type && type.mime) || 'video/webm';
  const session = {
    chunks: [], cancelled: false, name: src.name,
    mime: actual.split(';')[0], ext: /mp4/i.test(actual) ? 'mp4' : 'webm'
  };
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) session.chunks.push(e.data); };
  recorder.onstop = () => {
    if (session.cancelled) return;
    if (!session.chunks.length) { toast('Nothing was recorded.', 'error'); return; }
    const name = outputName(session.name, session.ext, new Date());
    download(new Blob(session.chunks, { type: session.mime }), name);
    toast(`Saved ${name}`);
  };
  recorder.onerror = (e) => {
    toast(`Recording failed: ${(e.error && e.error.message) || 'unknown error'}`, 'error');
    if (rec.recorder === recorder) stopRecording(true);
  };

  Object.assign(rec, { active: true, mode, recorder, session, started: performance.now() });
  recorder.start(1000);
  rec.timer = setInterval(() => { step(); updateRecLabel(); }, frameInterval(S.fps));
  updateUI();
  return true;
}

/** Stops recording. With cancel, nothing is saved. */
function stopRecording(cancel) {
  if (!rec.active) return;
  rec.session.cancelled = !!cancel;
  clearInterval(rec.timer);
  if (rec.mode === 'export') endExport();
  const recorder = rec.recorder;
  Object.assign(rec, { active: false, mode: null, recorder: null, session: null });
  try { if (recorder.state !== 'inactive') recorder.stop(); } catch { /* already stopped */ }
  updateUI();
}

function toggleRecording() {
  if (rec.active) { if (rec.mode === 'live') stopRecording(false); return; }
  startRecording('live');
}

function seekTo(v, t) {
  return new Promise((resolve) => {
    if (Math.abs(v.currentTime - t) < 0.001) { resolve(); return; }
    v.addEventListener('seeked', () => resolve(), { once: true });
    v.currentTime = t;
  });
}

async function exportVideo() {
  if (rec.active) { if (rec.mode === 'export') { stopRecording(true); toast('Export cancelled.'); } return; }
  if (src.kind !== 'video') return;
  const v = src.el;
  v.pause();
  v.loop = false;
  await seekTo(v, 0);
  if (src.el !== v) return;
  dirty = true;
  step();
  if (!startRecording('export')) { v.loop = true; return; }
  rec.video = v;
  rec.onTime = () => setExportProgress(v.duration ? v.currentTime / v.duration : 0);
  rec.onEnded = () => { setExportProgress(1); stopRecording(false); };
  v.addEventListener('timeupdate', rec.onTime);
  v.addEventListener('ended', rec.onEnded);
  setExportProgress(0);
  try {
    await v.play();
  } catch {
    stopRecording(true);
    toast('The video couldn\'t play, so nothing was exported.', 'error');
  }
}

function endExport() {
  const v = rec.video;
  if (v) {
    v.removeEventListener('timeupdate', rec.onTime);
    v.removeEventListener('ended', rec.onEnded);
    const atEnd = v.ended;  // read before setting loop: a looping video never reports ended
    v.loop = true;
    if (atEnd) v.currentTime = 0;
  }
  Object.assign(rec, { video: null, onTime: null, onEnded: null });
}

function setExportProgress(f) {
  const pct = Math.round(Math.max(0, Math.min(1, f)) * 100);
  $('exportBar').style.width = `${pct}%`;
  $('exportPct').textContent = `Exporting… ${pct}%`;
}

function updateRecLabel() {
  if (rec.active && rec.mode === 'live') {
    $('recLabel').textContent = `Stop · ${formatTime((performance.now() - rec.started) / 1000)}`;
  }
}
