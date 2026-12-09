# docs/assets

Images for the READMEs and the launch drafts in `docs/launch/`. Nothing here ships in the npm package or the docs site.

## hero.png

The README hero: the docs home page (`/en/`) in Obsidian, 2880×1800 (a 1440×900 viewport at device scale factor 2). It shows the nav, the headline, the install box and the top of the live demo.

How it was captured, so a new one matches:

1. `pnpm --filter docs build`, then serve `apps/docs/out` under the `/motet-ui` base path on a local port.
2. Headless Playwright Chromium, a new context with `viewport: { width: 1440, height: 900 }`, `deviceScaleFactor: 2`, `colorScheme: 'dark'`, `reducedMotion: 'no-preference'`.
3. Open `/motet-ui/en/` with `waitUntil: 'networkidle'`, await `document.fonts.ready`, and check that `<html>` has `data-mt-theme="obsidian"`.
4. Wait until the live demo's status reads "Calling a tool", plus about 700 ms, so the viewport already shows a user message and a finished reasoning panel.
5. `page.screenshot({ fullPage: false })`. No post-processing.

## Adding a demo GIF

A short GIF or video of the live demo can go here later, for example `docs/assets/demo.gif`. Reference it from `README.md` and `README.zh-CN.md` with a relative path (`./docs/assets/demo.gif`), and from the launch drafts with `../assets/demo.gif`.
