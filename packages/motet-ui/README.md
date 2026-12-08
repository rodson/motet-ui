# motet-ui

Monochrome React components for AI chat surfaces and the developer console around them.

```sh
pnpm add motet-ui
```

```tsx
import 'motet-ui/styles.css'
import { ChatMessage, MotetProvider } from 'motet-ui'
```

Render the components inside `MotetProvider` or an element with `className="motet"`. React 18 or 19; Tailwind is not needed, and if your app uses it, it must be v4.

- [Getting started](https://rodson.github.io/motet-ui/en/docs/getting-started/): install, the Motet root, and the shadcn route that copies the source instead.
- [Components](https://rodson.github.io/motet-ui/en/docs/#whats-included): 37 in three groups, Foundation, AI and Console, also importable from `motet-ui/foundation`, `motet-ui/ai` and `motet-ui/console`.
- Documentation in [English](https://rodson.github.io/motet-ui/en/docs/) and [简体中文](https://rodson.github.io/motet-ui/zh/docs/).
- Source and issues: [github.com/rodson/motet-ui](https://github.com/rodson/motet-ui)

MIT license, © Rodson Luo.
