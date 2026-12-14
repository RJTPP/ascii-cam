# 🎥 ASCII Cam

[▶ Live Demo](https://rjtpp.github.io/ascii-cam/)

Turn your **camera**, **screen**, **images** and **videos** into ASCII art, live in your browser.
It's a single HTML file with no dependencies. It works offline and nothing is uploaded.

## Features

- **One HTML file.** No build step, no libraries, no network calls. Save `index.html` and open it.
- **Sources**
  - Camera, mirrored by default.
  - Screen: share a screen, window or tab.
  - Image or video files: open, drag and drop onto the page, or paste an image. Videos loop, with play/pause.
- **Controls**
  - Width: 20 to 800 characters. Drag the slider or type a number.
  - Frame rate: Auto follows the source (up to 60 fps), or cap it at 60, 30, 24, 15 or 10 fps to save power or for a choppier look.
  - Contrast and brightness.
  - Invert and mirror.
- **Characters.** Simple, Standard, Pixel (`█▓▒░`), Ternary and Black & white, or type your own set.
- **Color.** Full color from the source, or single-color white, green or amber.
- **Save**
  - PNG at the art's own size (up to 8192 px on a side and about 16.7 million pixels, the most Safari allows), or centred in a 1920 × 1080 frame.
  - The art as text: copy it, or save it as `.txt`.
  - Record any moving source to video (MP4 where the browser supports it, otherwise WebM). Videos use the frame rate setting, or 30 fps for Auto, and are at most 4096 px on a side.
  - Export a whole video file. It plays once from the start, with a progress bar.
- **Fast.** The art is drawn on a canvas rather than as page text. In testing on a Mac, 800 × 271 characters in full color kept up with a 60 fps source. Very wide art costs more on slower devices: doubling the width roughly quadruples the work, and the FPS counter in the top bar shows the result.
- **Light and dark mode.** Dark by default, with a switch. On narrow screens the settings move below the preview.

## Usage

1. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari), or use the [live demo](https://rjtpp.github.io/ascii-cam/).
2. Pick **Camera**, **Screen** or **Open file**, or drop or paste a file.
3. Adjust the settings on the right, then save or record with the buttons under **Save**.

Press `Space` to play or pause a video file.

## Notes

- Everything runs in your browser. Nothing is uploaded. Only your theme choice is saved, in `localStorage`.
- The camera and screen sharing need a secure page, such as the live demo (https) or `localhost`. Browsers differ on whether they allow them for `index.html` opened straight from your computer. Your browser asks for permission the first time.
- Screen sharing isn't available in most mobile browsers.
- Recording and video export run in real time. Keep the tab visible while exporting, because browsers slow down background tabs.
- Color emoji in a custom character set keep their own colors in the single-color modes. In full color they take the source's color.

## 🛠️ Development

The `index.html` you download is generated. The source lives in `src/` and is split into small files. A build script with no dependencies joins them back into the one self-contained file. You need Node.js 20 or newer. There is nothing to install.

```
src/
  index.html      page markup, with {{css}} and {{code}} placeholders
  styles.css
  core/           pure functions, tested in Node: character sets, pixel-to-character mapping, sizes, file names
  ui/             page code: drawing, render loop, sources, saving, recording, settings
tests/            node:test tests for the core and the built file
build.mjs         joins src/ into index.html
```

| Command | What it does |
| --- | --- |
| `npm run build` | Build `index.html` from `src/` |
| `npm run watch` | Rebuild whenever a file in `src/` changes |
| `npm test` | Run the tests, including a check that `index.html` matches `src/` |
| `npm run check` | Only check that `index.html` is up to date |

How the build works:

- **Shared scope.** The files in `src/core/` and then `src/ui/` are joined in order inside one function, so they share variables and functions without `import`/`export`. `src/core/` must not touch the page, so the tests can run it in Node.
- **Adding a file.** List it in `CORE_FILES` or `UI_FILES` in `build.mjs`.
- **Safety checks.** The build stops with an error on a syntax error, or if a source file contains `</script`, which would break the page.
- **Commit the build.** After changing `src/`, run `npm run build` and commit the rebuilt `index.html` as well. The live demo and the download link use that file.

## Related

This project replaces [ascii-pic](https://github.com/RJTPP/ascii-pic), whose image and video conversion is now built in.

## 📄 License

This project is released under the [MIT License](LICENSE).
