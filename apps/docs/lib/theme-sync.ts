/**
 * Keeps `data-mt-theme` in step with the site theme.
 *
 * `next-themes` (inside Fumadocs' RootProvider) owns the theme and writes it as
 * the `dark` / `light` class on `<html>`, which Fumadocs' chrome keys off. Motet
 * keys off `data-mt-theme="obsidian" | "paper"`. This script mirrors one onto
 * the other, on `<html>` and on every Motet surface that follows the site
 * theme (`[data-mt-follow]`, see `components/motet-surface.tsx`).
 *
 * It runs inline in `<head>`, before first paint, so a static page that was
 * pre-rendered as Obsidian never flashes Obsidian for a Paper reader: the
 * surfaces are patched as the parser adds them, before React hydrates.
 *
 * The function is serialised with `toString()`, so it must be self-contained.
 */
export function syncMotetTheme(doc: Document): void {
  const root = doc.documentElement
  const apply = () => {
    const theme = root.classList.contains('light') ? 'paper' : 'obsidian'
    if (root.getAttribute('data-mt-theme') !== theme) root.setAttribute('data-mt-theme', theme)
    doc.querySelectorAll('[data-mt-follow]').forEach((el) => {
      if (el.getAttribute('data-mt-theme') !== theme) el.setAttribute('data-mt-theme', theme)
    })
  }
  apply()
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['class'] })
  if (doc.readyState === 'loading') {
    const parsing = new MutationObserver(apply)
    parsing.observe(root, { childList: true, subtree: true })
    doc.addEventListener(
      'DOMContentLoaded',
      () => {
        apply()
        parsing.disconnect()
      },
      { once: true },
    )
  }
}

export const themeSyncScript = `(${syncMotetTheme.toString()})(document)`
