---
'motet-ui': minor
---

The AI surfaces are trimmed to the parts a host really needs. This is a breaking change relative to 0.5.0 in several places.

- `CommandPalette`, `SourceCitations`, `InlineCitation`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave` are removed from the public API and from the shadcn registry.
- `ChatMessagePart` is reduced to `'text' | 'process'`. Reasoning and tool steps belong in one `process` part rendered by `ProcessTimeline`, and sources are no longer a part type. `ChatMessage` loses `renderData`, `vote` / `onVoteChange`, `reasoningLabels`, `onRegenerate`, `onSpeak` and `speaking`; the process labels now use `processLabels`.
- `PromptComposer` no longer accepts `visibleModes`; its two mode chips are `think` and `web` (`ComposerModes.deepSearch` is gone), and `attachments` / `onAddAttachment` / `onRemoveAttachment` / `onVoiceTrigger` / `ComposerAttachment` / `compact` are removed. The `toolbar` slot remains available for one more control of your own, alongside the new declarative props.
- The optional `motet-ui/ai-sdk` adapter now exports only `toMotetParts`. `toToolCall`, `ToolKinds` / `ToolKindOptions` / `ToMotetPartsOptions` and the `mapData`, `toolKinds`, `thoughtFor` options are gone; the mapper returns text and process parts only.
