/* ---- Start-up ------------------------------------------------------------------ */
ADV = measureAdvance();
initTheme();
refreshMapping();
syncControls();
bindControls();
bindSources();

if (!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)) {
  for (const id of ['startScreen', 'segScreen']) {
    $(id).disabled = true;
    $(id).title = 'Screen sharing isn\'t available in this browser.';
  }
}
if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
  for (const id of ['startCamera', 'segCamera']) $(id).title = 'The camera needs a secure page, such as https.';
}

if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => { viewKey = ''; dirty = true; }).observe($('canvasWrap'));
} else {
  window.addEventListener('resize', () => { viewKey = ''; dirty = true; });
}
window.addEventListener('beforeunload', () => { if (src.stream) src.stream.getTracks().forEach((t) => t.stop()); });

updateUI();
requestAnimationFrame(loop);
