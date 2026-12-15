---
'motet-ui': minor
---

Add `disabled` to `SelectOption` so a host can show an unavailable choice without letting the reader pick it.

- A disabled option stays in the listbox with `aria-disabled`, is dimmed, and is skipped by Arrow keys, Home/End and hover; clicks and Enter/Space cannot choose it.
- When the menu opens the highlight starts on the selected option if it is enabled, otherwise the first enabled option. With every option disabled there is no `aria-activedescendant` and nothing can be chosen.
- Useful for host-owned model pickers where some models have no API key configured.
