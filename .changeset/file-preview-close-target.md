---
'motet-ui': patch
---

Make `FilePreviewPane` tab close buttons large enough to read and hit on desktop.

- The × grows from 10px to 16px and its hit area from 12px to 24px on every pointer type, so the touch-only 24px fallback is no longer a special case. The label's hover/focus padding reserve grows from 16px to 28px to match the 24px button inset by 2px, so the larger × still never covers the name.
- Hover-only reveal, instant fade-out, roving keyboard behaviour and `Close <name>` semantics are unchanged.

Includes a unit test and en/zh docs updates.
