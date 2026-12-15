// `motet-ui/ai` entry point.
export { ProcessTimeline } from './components/ai/process-timeline'
export type { ProcessTimelineProps, ProcessStep, ProcessStepKind, ProcessStepStatus } from './components/ai/process-timeline'
export { CodeBlock } from './components/ai/code-block'
export type { CodeBlockProps } from './components/ai/code-block'
export { ChatMessage } from './components/ai/chat-message'
export type { ChatMessageProps, ChatMessagePart } from './components/ai/chat-message'
export { PromptComposer } from './components/ai/prompt-composer'
export type {
  PromptComposerProps,
  ComposerModes,
  ComposerAttachment,
} from './components/ai/prompt-composer'
export { ModelSelector, DEFAULT_MODELS } from './components/ai/model-selector'
export type { ModelSelectorProps, AIModelOption } from './components/ai/model-selector'
export { PromptStarterGrid, DEFAULT_STARTERS } from './components/ai/prompt-starter-grid'
export type { PromptStarterGridProps, PromptStarter } from './components/ai/prompt-starter-grid'
