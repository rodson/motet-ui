# docs/assets

Images for the READMEs. Nothing here ships in the npm package or the docs site.

## hero.png

The README hero: the docs home page (`/en/`) in Obsidian, 2880×1800 (a 1440×900 viewport at device scale factor 2). It shows the nav, the headline, the install box and the top of the live demo.

How it was captured, so a new one matches:

1. `pnpm --filter docs build`, then serve `apps/docs/out` under the `/motet-ui` base path on a local port.
2. Headless Playwright Chromium, a new context with `viewport: { width: 1440, height: 900 }`, `deviceScaleFactor: 2`, `colorScheme: 'dark'`, `reducedMotion: 'no-preference'`.
3. Open `/motet-ui/en/` with `waitUntil: 'networkidle'`, await `document.fonts.ready`, and check that `<html>` has `data-mt-theme="obsidian"`.
4. Wait until the live demo's status reads "Calling a tool", plus about 700 ms, so the viewport already shows a user message and a finished reasoning panel.
5. `page.screenshot({ fullPage: false })`. No post-processing.

## demo.gif

A nine-second recording of the live demo on the docs home page, 900×563, 70 frames at 8 fps. Both READMEs show it under `hero.png`; the launch drafts can attach it instead of a still.

How it was captured, so a new one matches:

1. `pnpm --filter docs build`, then serve `apps/docs/out` under the `/motet-ui` base path on a local port.
2. Headless Chrome over the DevTools Protocol, a 1280×800 viewport at device scale factor 1, `prefers-reduced-motion: no-preference` and `prefers-color-scheme: dark`.
3. Open `/motet-ui/en/`, wait for `document.readyState === 'complete'`, check that `<html>` has `data-mt-theme="obsidian"`, scroll `#demo-heading` near the top (`scrollIntoView({ block: 'start' })` then `window.scrollBy(0, -125)`, so the heading sits 125px down and the demo card's status bar is clear of the sticky nav), and click Replay.
4. `Page.startScreencast` (JPEG, quality 80) for the whole scripted turn; sample the frames evenly and assemble them with ffmpeg at 8 fps, an 900 px scale and a 128-colour palette, looping forever. No post-processing of individual frames.
