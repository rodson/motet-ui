---
'motet-ui': minor
---

`SlideOverDrawer` can anchor to either edge and render a headerless panel.

- `side` anchors the panel and its backdrop to the left or right edge; the panel border follows the same side. Defaults to `right`, so existing drawers are unchanged.
- `hideHeader` removes the built-in title row, close button and body padding, leaving the host's content to fill the panel. `title` is still required and becomes the dialog's `aria-label`, so focus trapping and Escape keep working; the host supplies its own close control or relies on Escape and the backdrop.
- `backdropClassName` merges extra classes into the portalled backdrop, so a responsive drawer can hide its backdrop and panel together.
