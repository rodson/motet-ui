'use client'

/**
 * Live examples for the guide pages (Introduction, Getting started, Theming,
 * AI SDK). Each sits inside a `<Preview>` on its page. They live in one client
 * module because several take callbacks or state, which an MDX page (a server
 * component) cannot pass to a client component.
 *
 * Prose inside the examples follows the page locale. An example that is the
 * output of a code block on the page (`FirstMessage`) keeps the code's English
 * strings in both locales, so the output always matches the code.
 */

import { RotateCcw } from 'lucide-react'
import {
  Badge,
  Button,
  ChatMessage,
  StreamingText,
  Switch,
  ToolCallCard,
  UsageQuotaBar,
  type ChatMessagePart,
  type ToolCallData,
} from 'motet-ui'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useDocsLang, type DocsLang } from '@/components/docs/strings'
import { splitStreamChunks } from '@/lib/demo'

const DOCS = 'https://rodson.github.io/motet-ui'

/* ------------------------------------------------------------------------ */
/* Introduction                                                              */
/* ------------------------------------------------------------------------ */

const INTRO: Record<DocsLang, { question: string; parts: ChatMessagePart[] }> = {
  en: {
    question: 'Which of our API keys made the most requests this week?',
    parts: [
      {
        type: 'reasoning',
        status: 'done',
        durationSeconds: 1.6,
        steps: [
          { id: 'scope', label: 'Limit to the last 7 days' },
          { id: 'group', label: 'Group requests by key' },
        ],
      },
      {
        type: 'tool',
        tool: {
          id: 'usage',
          name: 'query_usage',
          kind: 'api',
          description: 'requests by key, 7 days',
          status: 'success',
          durationMs: 238,
          input: '{\n  "groupBy": "key",\n  "range": "7d"\n}',
          output: 'production  1,284,019\nstaging       96,442\nci            12,870',
        },
      },
      {
        type: 'text',
        text: 'The production key, by a wide margin: 1.28M requests, about 92% of this week’s traffic. Staging made 96K and CI 13K.',
      },
    ],
  },
  zh: {
    question: '这周我们哪个 API 密钥的请求最多？',
    parts: [
      {
        type: 'reasoning',
        status: 'done',
        durationSeconds: 1.6,
        steps: [
          { id: 'scope', label: '限定在最近 7 天' },
          { id: 'group', label: '按密钥汇总请求' },
        ],
      },
      {
        type: 'tool',
        tool: {
          id: 'usage',
          name: 'query_usage',
          kind: 'api',
          description: '按密钥统计请求，7 天',
          status: 'success',
          durationMs: 238,
          input: '{\n  "groupBy": "key",\n  "range": "7d"\n}',
          output: 'production  1,284,019\nstaging       96,442\nci            12,870',
        },
      },
      {
        type: 'text',
        text: '是 production 密钥，而且遥遥领先：128 万次请求，约占本周流量的 92%。staging 为 9.6 万次，CI 为 1.3 万次。',
      },
    ],
  },
}

/** A short finished turn: reasoning, a tool call and the answer. */
export function IntroTurn() {
  const turn = INTRO[useDocsLang()]
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <ChatMessage id="intro-question" role="user" content={turn.question} />
      <ChatMessage id="intro-answer" role="assistant" parts={turn.parts} />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Getting started                                                           */
/* ------------------------------------------------------------------------ */

/** Exactly what the "Render a component" code block on Getting started renders. */
export function FirstMessage() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <ChatMessage id="q1" role="user" content="What does Motet cover?" />
      <ChatMessage
        id="a1"
        role="assistant"
        content="Both halves of an AI product: the chat surface and the console around it."
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Theming                                                                   */
/* ------------------------------------------------------------------------ */

const SAMPLER: Record<
  DocsLang,
  { deploy: string; preview: string; cancel: string; live: string; streaming: string; hint: string; tokens: string }
> = {
  en: {
    deploy: 'Deploy',
    preview: 'Preview',
    cancel: 'Cancel',
    live: 'Live',
    streaming: 'Stream responses',
    hint: 'Send tokens as they are generated.',
    tokens: 'Tokens this month',
  },
  zh: {
    deploy: '部署',
    preview: '预览',
    cancel: '取消',
    live: '运行中',
    streaming: '流式响应',
    hint: '生成一个 token 就发送一个。',
    tokens: '本月 token 用量',
  },
}

/** A few components that show most tokens at once: accent, surfaces, text, status. */
export function ThemeSampler({ style }: { style?: CSSProperties }) {
  const c = SAMPLER[useDocsLang()]
  return (
    <div className="flex w-full max-w-md flex-col gap-6" style={style}>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">{c.deploy}</Button>
        <Button size="sm" variant="secondary">
          {c.preview}
        </Button>
        <Button size="sm" variant="ghost">
          {c.cancel}
        </Button>
        <Badge variant="success" dot className="ms-auto">
          {c.live}
        </Badge>
      </div>
      <Switch defaultChecked label={c.streaming} description={c.hint} />
      <UsageQuotaBar label={c.tokens} used={1_240_000} limit={2_000_000} />
    </div>
  )
}

/**
 * The sampler with the accent overridden. In an app the override goes in
 * unlayered CSS on `.motet` (see the page); here it is set on a wrapper inside
 * the preview, which the tokens reach the same way, by inheritance.
 */
export function TokenOverride() {
  return (
    <ThemeSampler
      style={
        {
          '--mt-accent-solid': '#5b5bd6',
          '--mt-accent-solid-hover': '#4c4cc4',
          '--mt-accent-solid-fg': '#ffffff',
        } as CSSProperties
      }
    />
  )
}

/* ------------------------------------------------------------------------ */
/* AI SDK                                                                    */
/* ------------------------------------------------------------------------ */

const AI_SDK: Record<DocsLang, { question: string; parts: ChatMessagePart[] }> = {
  en: {
    question: 'How do I switch Motet to the light theme?',
    parts: [
      {
        type: 'reasoning',
        status: 'done',
        durationSeconds: 1.2,
        text: 'The theme is set on the Motet root, so look up how the root is themed.',
      },
      {
        type: 'tool',
        tool: {
          id: 'call_1',
          name: 'searchDocs',
          kind: 'search',
          status: 'success',
          input: '{\n  "query": "light theme"\n}',
          output: '[\n  { "title": "Theming", "path": "/docs/theming" },\n  { "title": "Getting started", "path": "/docs/getting-started" }\n]',
        },
      },
      {
        type: 'text',
        text: 'Set data-mt-theme="paper" on the element with the motet class, or pass theme="paper" to MotetProvider. In a shadcn install the theme follows your app’s .dark class instead.',
      },
      {
        type: 'sources',
        sources: [
          { id: 'theming', title: 'Theming', url: `${DOCS}/en/docs/theming/` },
          { id: 'start', title: 'Getting started', url: `${DOCS}/en/docs/getting-started/` },
        ],
      },
    ],
  },
  zh: {
    question: '怎么把 Motet 切换成浅色主题？',
    parts: [
      {
        type: 'reasoning',
        status: 'done',
        durationSeconds: 1.2,
        text: '主题设置在 Motet 根元素上，先查根元素怎么设置主题。',
      },
      {
        type: 'tool',
        tool: {
          id: 'call_1',
          name: 'searchDocs',
          kind: 'search',
          status: 'success',
          input: '{\n  "query": "浅色主题"\n}',
          output: '[\n  { "title": "主题", "path": "/docs/theming" },\n  { "title": "快速开始", "path": "/docs/getting-started" }\n]',
        },
      },
      {
        type: 'text',
        text: '在带 motet 类名的元素上设置 data-mt-theme="paper"，或者给 MotetProvider 传 theme="paper"。如果是用 shadcn 安装的，主题则跟随应用的 .dark 类名。',
      },
      {
        type: 'sources',
        sources: [
          { id: 'theming', title: '主题', url: `${DOCS}/zh/docs/theming/` },
          { id: 'start', title: '快速开始', url: `${DOCS}/zh/docs/getting-started/` },
        ],
      },
    ],
  },
}

/** A finished assistant message, as `toMotetParts` maps an AI SDK `UIMessage`. */
export function AiSdkMessage() {
  const turn = AI_SDK[useDocsLang()]
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <ChatMessage id="sdk-question" role="user" content={turn.question} />
      <ChatMessage id="sdk-answer" role="assistant" parts={turn.parts} />
    </div>
  )
}

const STREAM: Record<DocsLang, { text: string; replay: string }> = {
  en: {
    text: 'Streaming text arrives in pieces. StreamingText renders whatever has arrived so far and keeps a cursor at the end until the stream is done, so the reader can tell a pause from a finished answer.',
    replay: 'Replay',
  },
  zh: {
    text: '流式文本是一段一段到达的。StreamingText 渲染目前已到达的内容，并在末尾保留一个光标，直到流结束，读者因此能分清是暂停还是已经答完。',
    replay: '重播',
  },
}

/**
 * `StreamingText` fed a chunk at a time. It starts complete (that is also the
 * static HTML) and streams again on Replay.
 */
export function StreamingTextDemo() {
  const { text, replay } = STREAM[useDocsLang()]
  const chunks = useMemo(() => splitStreamChunks(text), [text])
  const [count, setCount] = useState(chunks.length)
  const streaming = count < chunks.length

  useEffect(() => {
    if (!streaming) return
    const timer = setTimeout(() => setCount((n) => n + 1), 55)
    return () => clearTimeout(timer)
  }, [streaming, count])

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <StreamingText
        text={chunks.slice(0, count).join('')}
        streaming={streaming}
        className="min-h-[5.25rem] text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]"
      />
      <Button
        size="xs"
        variant="secondary"
        onClick={() => setCount(0)}
        disabled={streaming}
        leftIcon={<RotateCcw className="size-3" aria-hidden="true" />}
      >
        {replay}
      </Button>
    </div>
  )
}

const TOOLS: Record<DocsLang, ToolCallData[]> = {
  en: [
    {
      id: 'running',
      name: 'searchDocs',
      kind: 'search',
      description: 'input-available',
      status: 'running',
      input: '{\n  "query": "rate limits"\n}',
    },
    {
      id: 'success',
      name: 'runQuery',
      kind: 'code',
      description: 'output-available',
      status: 'success',
      input: '{\n  "sql": "select count(*) from requests"\n}',
      output: '[\n  { "count": 1393331 }\n]',
    },
    {
      id: 'error',
      name: 'getWeather',
      kind: 'api',
      description: 'output-error',
      status: 'error',
      input: '{\n  "city": "Atlantis"\n}',
      output: 'City not found: Atlantis',
    },
  ],
  zh: [
    {
      id: 'running',
      name: 'searchDocs',
      kind: 'search',
      description: 'input-available',
      status: 'running',
      input: '{\n  "query": "速率限制"\n}',
    },
    {
      id: 'success',
      name: 'runQuery',
      kind: 'code',
      description: 'output-available',
      status: 'success',
      input: '{\n  "sql": "select count(*) from requests"\n}',
      output: '[\n  { "count": 1393331 }\n]',
    },
    {
      id: 'error',
      name: 'getWeather',
      kind: 'api',
      description: 'output-error',
      status: 'error',
      input: '{\n  "city": "亚特兰蒂斯"\n}',
      output: '找不到城市：亚特兰蒂斯',
    },
  ],
}

/** One card per ToolCallCard status, labelled with the AI SDK state behind it. */
export function ToolStates() {
  const tools = TOOLS[useDocsLang()]
  return (
    <div className="flex w-full max-w-xl flex-col gap-2.5">
      {tools.map((tool) => (
        <ToolCallCard key={tool.id} tool={tool} defaultOpen={tool.status === 'error'} />
      ))}
    </div>
  )
}
