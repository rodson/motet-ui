---
"motet-ui": minor
---

Add an optional `motet-ui/ai-sdk` entry so `useChat` messages no longer need a copy-pasted mapper. It exports `toMotetParts(message, options?)`, `toToolCall(part, options?)` and the `ChatUIMessage` type, with `toolKinds` for tool icons and `thoughtFor` for reasoning duration. `ai` is an optional peer needed only by that entry: the core `motet-ui` entries keep their existing dependencies, and `ChatMessagePart` is unchanged.
