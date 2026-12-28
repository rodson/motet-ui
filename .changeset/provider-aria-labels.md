---
'motet-ui': minor
---

Let `MotetProvider.labels` override aria-labels that were previously hardcoded. `MotetLabels` gains `message`, `attachFiles`, `stopGenerating`, `sendMessage`, `messageActions`, `closePreview`, `hideApiKey` and `revealApiKey`; the composer's input and action buttons, the message action group, the attachment preview close button and the API key reveal/hide button read them behind their own override props. Leaving a key out keeps its English default, and a non-string ReactNode keeps the English accessible name through the existing `labelText` fallback.
