/* ---- Sources: camera, screen, image and video files ----------------------
 * A new source replaces the old one only once it is ready, so a cancelled
 * permission prompt or a broken file leaves the current picture as it was.
 */
let sourceToken = 0;
let pending = false;

function setStatus(text) {
  pending = !!text;
  $('status').hidden = !text;
  $('statusText').textContent = text || '';
  updateUI();
}

/** Stops and forgets the current source. */
function clearSource() {
  if (rec.active) stopRecording(rec.mode === 'export');
  const { el, stream, url } = src;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  if (el && el.tagName === 'VIDEO') {
    el.pause();
    el.srcObject = null;
    el.removeAttribute('src');
    el.load();
  }
  if (el) el.remove();
  if (url) URL.revokeObjectURL(url);
  Object.assign(src, { kind: null, el: null, stream: null, url: null, name: '', label: '', frameCb: false, lastCb: 0 });
  art = null;
  viewKey = '';
  lastVideoTime = -1;
  updateGridStat();
}

function useSource(next) {
  clearSource();
  Object.assign(src, next);
  $('media').appendChild(next.el);
  if (next.kind !== 'image') src.frameCb = watchFrames(next.el);
  S.mirror = next.kind === 'camera';
  $('mirror').checked = S.mirror;
  fpsFrames = 0;
  fpsSince = performance.now();
  dirty = true;
  updateUI();
}

/** Resolves once a video element knows its size, or rejects on error. */
function videoReady(v) {
  return new Promise((resolve, reject) => {
    if (v.readyState >= 1 && v.videoWidth) { resolve(); return; }
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error('unreadable')); };
    const cleanup = () => { v.removeEventListener('loadedmetadata', done); v.removeEventListener('error', fail); };
    v.addEventListener('loadedmetadata', done);
    v.addEventListener('error', fail);
  });
}

function makeVideo() {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  return v;
}

function mediaError(kind, err) {
  const name = err && err.name;
  if (kind === 'screen') {
    if (name === 'NotAllowedError' || name === 'AbortError') return 'Screen sharing was cancelled or blocked.';
    return 'Screen sharing could not start.';
  }
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera access is blocked. Allow it in your browser\'s site settings, then try again.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found.';
  if (name === 'NotReadableError') return 'The camera is in use by another app.';
  return 'The camera could not start.';
}

async function startStream(kind) {
  const md = navigator.mediaDevices;
  const supported = md && (kind === 'camera' ? md.getUserMedia : md.getDisplayMedia);
  if (!supported) {
    toast(kind === 'camera'
      ? 'This browser can\'t use a camera here. It needs a secure page, such as https.'
      : 'This browser can\'t share the screen.', 'error');
    return;
  }
  if (src.kind === kind) return;
  const token = ++sourceToken;
  setStatus(kind === 'camera' ? 'Waiting for the camera…' : 'Choose a screen, window or tab to share…');
  let stream;
  try {
    stream = kind === 'camera'
      ? await md.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      : await md.getDisplayMedia({ video: true, audio: false });
  } catch (err) {
    if (token === sourceToken) { setStatus(null); toast(mediaError(kind, err), 'error'); }
    return;
  }
  if (token !== sourceToken) { stream.getTracks().forEach((t) => t.stop()); return; }

  const v = makeVideo();
  v.srcObject = stream;
  try {
    await v.play();
    await videoReady(v);
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    if (token === sourceToken) { setStatus(null); toast(mediaError(kind), 'error'); }
    return;
  }
  if (token !== sourceToken) { stream.getTracks().forEach((t) => t.stop()); return; }

  const track = stream.getVideoTracks()[0];
  const label = kind === 'camera' ? (track && track.label) || 'Camera' : 'Screen';
  useSource({ kind, el: v, stream, name: '', label });
  setStatus(null);
  if (track) {
    track.addEventListener('ended', () => {
      if (src.stream !== stream) return;
      clearSource();
      updateUI();
      toast(kind === 'screen' ? 'Screen sharing stopped.' : 'The camera stopped.');
    });
  }
}

async function openFile(file) {
  if (!file) return;
  const kind = mediaKind(file.type, file.name);
  if (!kind) { toast(`"${file.name || 'That file'}" isn't an image or video.`, 'error'); return; }
  const token = ++sourceToken;
  setStatus(`Opening ${file.name || kind}…`);
  const url = URL.createObjectURL(file);
  let el;
  try {
    if (kind === 'image') {
      el = new Image();
      el.decoding = 'async';
      el.src = url;
      await el.decode();
      if (!el.naturalWidth) throw new Error('empty');
    } else {
      el = makeVideo();
      el.loop = true;
      el.preload = 'auto';
      el.src = url;
      await videoReady(el);
      if (!el.videoWidth) throw new Error('no video track');
    }
  } catch {
    URL.revokeObjectURL(url);
    if (token === sourceToken) {
      setStatus(null);
      toast(`Couldn't open "${file.name || 'this file'}". Your browser may not support its format.`, 'error');
    }
    return;
  }
  if (token !== sourceToken) { URL.revokeObjectURL(url); return; }
  useSource({ kind, el, url, name: file.name || (kind === 'image' ? 'image' : 'video'), label: file.name || 'Pasted image' });
  setStatus(null);
  if (kind === 'video') el.play().catch(() => updateUI());
}

function chooseFile() {
  const input = $('fileInput');
  input.value = '';
  input.click();
}

function togglePlay() {
  if (src.kind !== 'video' || (rec.active && rec.mode === 'export')) return;
  const v = src.el;
  if (v.paused || v.ended) v.play().catch(() => {}); else v.pause();
}

function bindSources() {
  $('fileInput').addEventListener('change', (e) => openFile(e.target.files && e.target.files[0]));
  for (const [id, action] of [
    ['startCamera', () => startStream('camera')], ['segCamera', () => startStream('camera')],
    ['startScreen', () => startStream('screen')], ['segScreen', () => startStream('screen')],
    ['startFile', chooseFile], ['segFile', chooseFile]
  ]) $(id).addEventListener('click', action);

  /* Drag and drop anywhere on the page. */
  let depth = 0;
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  window.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; $('drop').hidden = false; });
  window.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  window.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) $('drop').hidden = true; });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    $('drop').hidden = true;
    openFile(e.dataTransfer.files[0]);
  });

  /* Paste an image (or a copied image/video file). */
  window.addEventListener('paste', (e) => {
    if (isTyping(e.target) && e.target.tagName !== 'BUTTON') return;
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
    const item = items.find((it) => it.kind === 'file' && mediaKind(it.type, ''));
    if (!item) return;
    e.preventDefault();
    openFile(item.getAsFile());
  });

  const v = () => src.el;
  $('playBtn').addEventListener('click', togglePlay);
  $('media').addEventListener('play', () => updateUI(), true);
  $('media').addEventListener('pause', () => updateUI(), true);
  $('media').addEventListener('timeupdate', () => { if (src.kind === 'video') updateTime(v()); }, true);
}

function updateTime(el) {
  $('timeOut').textContent = `${formatTime(el.currentTime)} / ${formatTime(el.duration)}`;
}
