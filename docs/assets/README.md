# docs/assets

Images for the READMEs. Nothing here ships in the npm package or the docs site.

## Launch drafts

`docs/launch/` holds unpublished technical launch posts (en + zh-CN), one about the scoped-style pipeline and one about the event → part contract. Both attach `demo.gif`; the style post also uses `hero.png`. Neither draft publishes numbers that are not verifiable from the repo.

`hero.png` shows the home headline, so recapture it and `apps/docs/public/og.png` whenever `apps/docs/lib/home-copy.ts` changes the title; the og:image:alt strings in `apps/docs/public/index.html` and `apps/docs/app/[lang]/layout.tsx` must match.

## hero.png

The README hero: the docs home page (`/en/`) in Obsidian, 2880×1800 (a 1440×900 viewport at device scale factor 2). It shows the nav, the headline, the install box and the top of the live demo.

How it was captured, so a new one matches:

1. `pnpm --filter docs build`, then serve `apps/docs/out` under the `/motet-ui` base path on a local port.
2. Headless Playwright Chromium, a new context with `viewport: { width: 1440, height: 900 }`, `deviceScaleFactor: 2`, `colorScheme: 'dark'`, `reducedMotion: 'no-preference'`.
3. Open `/motet-ui/en/` with `waitUntil: 'networkidle'`, await `document.fonts.ready`, and check that `<html>` has `data-mt-theme="obsidian"`.
4. Wait until the live demo's status reads "Calling a tool", plus about 700 ms, so the viewport already shows a user message and the plan list.
5. `page.screenshot({ fullPage: false })`. No post-processing.

## demo.gif

A 13-second loop in two parts, 900×563, 106 frames at 8 fps. The first 70 frames play the scripted agent turn on the docs home page; the last 36 show the exported console component pages — RequestLog (all rows, then the Warning filter), TraceTimeline (chart, then table) and Playground (idle, then Run) — as six frames per state. Both READMEs show it under `hero.png`; the launch drafts can attach it instead of a still.

How it was captured, so a new one matches:

1. `pnpm --filter docs build`, then serve `apps/docs/out` under the `/motet-ui` base path on a local port.
2. Headless Chrome over the DevTools Protocol, `prefers-reduced-motion: no-preference` and `prefers-color-scheme: dark`; device scale factor 1, a 1280×800 viewport for the demo scene and a 900×563 viewport for the console scenes.
3. Open `/motet-ui/en/`, wait for `document.readyState === 'complete'`, check that `<html>` has `data-mt-theme="obsidian"`, scroll `#demo-heading` near the top (`scrollIntoView({ block: 'start' })` then `window.scrollBy(0, -125)`, so the heading sits 125px down and the demo card's status bar is clear of the sticky nav), and click Replay.
4. `Page.startScreencast` (JPEG, quality 80) from the Replay click through the whole scripted turn, now about 11.2 s to "Done". Sample 70 frames evenly across the first 11.6 s so the settled answer and code block fit the ~9 s demo scene.
5. For each of `/motet-ui/en/docs/components/console/{request-log,trace-timeline,playground}/`, collapse the docs sidebar, scroll the `.motet` preview into view (preview document top minus 160px, minus 140px for Playground's first state and minus 100px after Run), and take `Page.captureScreenshot` (JPEG, quality 80) of the two states described above: click the Warning pill, the Table toggle and Run, otherwise leaving the page untouched.
6. Assemble all frames with ffmpeg at 8 fps, scaled to 900×563, a 128-colour palette, looping forever. No post-processing of individual frames.
