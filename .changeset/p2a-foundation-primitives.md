---
'motet-ui': minor
---

Add four foundation primitives to `motet-ui/foundation` (and the root entry): `Checkbox`, `DropdownMenu`, `Skeleton` and `Avatar`, bringing the library to 39.

- `Checkbox` is a `<button role="checkbox">` for checked or mixed choices with an optional label and description; the host owns the state.
- `DropdownMenu` renders a portalled `role="menu"` of host-supplied actions and owns opening, positioning, focus and keyboard behaviour.
- `Skeleton` is a decorative loading placeholder for text rows, rectangles and circles, with no timers or network code.
- `Avatar` shows initials derived from `name` or a host-supplied `icon` in a monochrome circle; it has no URL prop and never renders an `<img>`.
- All four are presentation-only on the existing `--mt-*` tokens: no runtime, state manager, network layer, AI SDK dependency or adapter change is added to the core entries.
