/* ---- Saving: PNG, text ---------------------------------------------------- */
const outCv = document.createElement('canvas');
const octx = outCv.getContext('2d');

/** Paints the current frame onto a canvas of the chosen output size. */
function paintToSize(cv, ctx, size) {
  if (cv.width !== size.width || cv.height !== size.height) {
    cv.width = size.width;
    cv.height = size.height;
  }
  const L = fitCells(art.cols, art.rows, size.width, size.height);
  paintArt(ctx, size.width, size.height, art, L);
  return L;
}

function savePng() {
  if (!art) return;
  paintToSize(outCv, octx, outputSize(S.outSize, art.cols, art.rows, ADV, IMAGE_MAX_SIDE));
  const name = outputName(src.name, 'png', new Date());
  outCv.toBlob((blob) => {
    if (!blob) { toast('Couldn\'t create the image.', 'error'); return; }
    download(blob, name);
    toast(`Saved ${name}`);
  }, 'image/png');
}

function currentText() {
  return art ? asciiText(art.idx, art.cols, art.rows, art.chars) : '';
}

async function copyText() {
  if (!art) return;
  const text = currentText();
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    /* Older browsers, or no clipboard permission: copy through a hidden text box. */
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  toast(ok ? `Copied ${art.cols} × ${art.rows} characters` : 'Couldn\'t copy. Try "Save .txt" instead.', ok ? undefined : 'error');
}

function saveTxt() {
  if (!art) return;
  const name = outputName(src.name, 'txt', new Date());
  download(new Blob([currentText() + '\n'], { type: 'text/plain;charset=utf-8' }), name);
  toast(`Saved ${name}`);
}
