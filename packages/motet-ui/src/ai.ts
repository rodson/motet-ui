// `motet-ui/ai` entry point.
export { StreamingText, StreamingCursor } from './components/ai/streaming-text'
export type { StreamingTextProps, StreamingCursorProps } from './components/ai/streaming-text'
export { ThinkingAccordion } from './components/ai/thinking-accordion'
export type { ThinkingAccordionProps, ThinkingStep } from './components/ai/thinking-accordion'
export { ProcessTimeline } from './components/ai/process-timeline'
export type { ProcessTimelineProps, ProcessStep, ProcessStepKind, ProcessStepStatus } from './components/ai/process-timeline'
export { ToolCallCard } from './components/ai/tool-call-card'
export type { ToolCallCardProps, ToolCallData } from './components/ai/tool-call-card'
export { CodeBlock } from './components/ai/code-block'
export type { CodeBlockProps } from './components/ai/code-block'
export { SourceCitations, InlineCitation } from './components/ai/source-citations'
export type {
  SourceCitationsProps,
  InlineCitationProps,
  CitationSource,
} from './components/ai/source-citations'
export { VoiceWave } from './components/ai/voice-wave'
export type { VoiceWaveProps, VoiceState } from './components/ai/voice-wave'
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
export { CommandPalette } from './components/ai/command-palette'
export type { CommandPaletteProps, CommandItem } from './components/ai/command-palette'
