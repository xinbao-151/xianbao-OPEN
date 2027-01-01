# Third-party notices

## Listen 1 engine

This project reuses the music-source engine of [Listen 1](https://github.com/listen1/listen1) verbatim:

- `public/engine/loweb.js`
- `public/engine/lowebutil.js`
- `public/engine/myplaylist.js`
- `public/engine/provider/*.js`
- `public/engine/vendor/{axios,forge_listen1_fork,async,lru-cache}.min.js`

Upstream repositories:

| Repository | Commit | License |
| --- | --- | --- |
| [listen1/listen1_chrome_extension](https://github.com/listen1/listen1_chrome_extension) | `3f24efa045125875a609dcb0f3f3f0be4edb8b37` (v2.33.0) | MIT |
| [listen1/listen1_desktop](https://github.com/listen1/listen1_desktop) | `bbc38654bd593d4ae70143230ea7814b34d09128` (v2.33.0) | MIT |

Files added on top of upstream (not part of Listen 1):

- `public/engine/globals.js` — cookie bridge + defaults for the Electron renderer.
- `public/engine/expose.js` — exposes the engine API to the Vue app.
- `electron/referer.js` — port of the desktop app's Referer/UA rewriting.

The upstream MIT license is reproduced in `LICENSE.md`. All new UI code in
`src/`, `electron/` and build tooling is MIT licensed as well.

## Branding

The application icon in `build/icon.ico` is derived from the Listen 1 project
resources (MIT). The tray and taskbar glyphs in `electron/assets/` come from the
same source.
