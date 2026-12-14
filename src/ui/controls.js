/* ---- Settings panel --------------------------------------------------------- */

function fmtContrast(v) { return `${Number(v).toFixed(2)}×`; }
function fmtBrightness(v) { return v > 0 ? `+${v}` : String(v); }

/** Puts the settings into the controls. */
function syncControls() {
  $('cols').value = S.cols;
  $('colsNum').value = S.cols;
  $('fps').value = S.fps;
  $('contrast').value = S.contrast;
  $('contrastOut').textContent = fmtContrast(S.contrast);
  $('brightness').value = S.brightness;
  $('brightnessOut').textContent = fmtBrightness(S.brightness);
  $('invert').checked = S.invert;
  $('mirror').checked = S.mirror;
  $('charset').value = S.charset;
  $('custom').value = S.custom;
  $('customWrap').hidden = S.charset !== 'custom';
  $('outSize').value = S.outSize;
  for (const b of document.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed', String(b.dataset.color === S.color));
  updateRamp();
}

function updateRamp() {
  const ramp = $('ramp');
  ramp.textContent = '';
  for (const c of D.chars) {
    const cell = document.createElement('span');
    cell.textContent = c;
    if (c === ' ') cell.className = 'sp';
    ramp.appendChild(cell);
  }
  ramp.title = `${D.chars.length} characters, brightest first`;
}

function bindControls() {
  const range = (id, key, parse, out, fmt, remap) => {
    $(id).addEventListener('input', (e) => {
      S[key] = parse(e.target.value);
      $(out).textContent = fmt(S[key]);
      if (remap) refreshMapping(); else markDirty();
    });
  };
  $('cols').addEventListener('input', (e) => {
    S.cols = parseInt(e.target.value, 10);
    $('colsNum').value = S.cols;
    markDirty();
  });
  /* The number box applies valid widths as you type, and snaps anything else into range when you leave it. */
  const colsNum = $('colsNum');
  const applyCols = (commit) => {
    const v = parseInt(colsNum.value, 10);
    if (!Number.isFinite(v)) { if (commit) colsNum.value = S.cols; return; }
    if (!commit && (v < MIN_COLS || v > MAX_COLS)) return;
    S.cols = clamp(v, MIN_COLS, MAX_COLS);
    if (commit) colsNum.value = S.cols;
    $('cols').value = S.cols;
    markDirty();
  };
  colsNum.addEventListener('input', () => applyCols(false));
  colsNum.addEventListener('change', () => applyCols(true));
  colsNum.addEventListener('keydown', (e) => { if (e.key === 'Enter') { applyCols(true); colsNum.blur(); } });
  $('fps').addEventListener('change', (e) => { S.fps = e.target.value; lastDraw = -1e9; markDirty(); });
  range('contrast', 'contrast', parseFloat, 'contrastOut', fmtContrast, true);
  range('brightness', 'brightness', (v) => parseInt(v, 10), 'brightnessOut', fmtBrightness, true);

  $('invert').addEventListener('change', (e) => { S.invert = e.target.checked; refreshMapping(); });
  $('mirror').addEventListener('change', (e) => { S.mirror = e.target.checked; markDirty(); });

  $('charset').addEventListener('change', (e) => {
    S.charset = e.target.value;
    $('customWrap').hidden = S.charset !== 'custom';
    refreshMapping();
    updateRamp();
    if (S.charset === 'custom') $('custom').focus();
  });
  $('custom').addEventListener('input', (e) => {
    S.custom = e.target.value;
    refreshMapping();
    updateRamp();
  });

  for (const b of document.querySelectorAll('[data-color]')) {
    b.addEventListener('click', () => {
      S.color = b.dataset.color;
      for (const o of document.querySelectorAll('[data-color]')) o.setAttribute('aria-pressed', String(o === b));
      markDirty();
    });
  }

  $('outSize').addEventListener('change', (e) => { S.outSize = e.target.value; });
  $('savePng').addEventListener('click', savePng);
  $('copyText').addEventListener('click', copyText);
  $('saveTxt').addEventListener('click', saveTxt);
  $('recBtn').addEventListener('click', toggleRecording);
  $('exportBtn').addEventListener('click', exportVideo);

  $('resetBtn').addEventListener('click', () => {
    Object.assign(S, DEFAULTS, { mirror: src.kind === 'camera' });
    refreshMapping();
    syncControls();
    toast('Settings reset');
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
    if (e.key === ' ' && src.kind === 'video') { e.preventDefault(); togglePlay(); }
  });
}

/** Shows, hides and enables things to match the source and recording state. */
function updateUI() {
  const kind = src.kind;
  const has = !!src.el;
  const exporting = rec.active && rec.mode === 'export';
  const recordingLive = rec.active && rec.mode === 'live';

  $('start').hidden = has || pending;
  $('view').hidden = !has;

  $('srcInfo').hidden = !has;
  $('srcName').textContent = src.label;
  $('srcInfo').classList.toggle('live', kind === 'camera' || kind === 'screen');
  $('srcInfo').classList.toggle('rec', rec.active);
  $('gridStat').hidden = !has;
  $('fpsStat').hidden = !(kind === 'camera' || kind === 'screen' || (kind === 'video' && !src.el.paused));

  $('segCamera').setAttribute('aria-pressed', String(kind === 'camera'));
  $('segScreen').setAttribute('aria-pressed', String(kind === 'screen'));
  $('segFile').setAttribute('aria-pressed', String(kind === 'image' || kind === 'video'));

  $('transport').hidden = kind !== 'video';
  if (kind === 'video') {
    const paused = src.el.paused || src.el.ended;
    $('transport').classList.toggle('paused', paused);
    $('playBtn').setAttribute('aria-label', paused ? 'Play' : 'Pause');
    $('playBtn').disabled = exporting;
    updateTime(src.el);
  }

  for (const id of ['savePng', 'copyText', 'saveTxt']) $(id).disabled = !has;
  $('recBtn').disabled = !has || kind === 'image' || exporting;
  $('recBtn').classList.toggle('on', recordingLive);
  $('recBtn').title = kind === 'image' ? 'Recording is for moving sources. Use Save PNG for an image.' : '';
  $('recLabel').textContent = recordingLive ? `Stop · ${formatTime((performance.now() - rec.started) / 1000)}` : 'Record';
  $('exportBtn').hidden = kind !== 'video';
  $('exportBtn').disabled = recordingLive;
  $('exportBtn').textContent = exporting ? 'Cancel export' : 'Export whole video';
  $('exportBox').hidden = !exporting;
  $('outSize').disabled = rec.active;
  $('fps').disabled = rec.active;
  $('fps').title = rec.active ? 'Stop recording to change the frame rate.' : '';
}
