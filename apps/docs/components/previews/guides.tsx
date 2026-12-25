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

import {
  Badge,
  Button,
  ChatMessage,
  Switch,
  UsageQuotaBar,
  type ChatMessagePart,
} from 'motet-ui'
import { toMotetParts, type ChatUIMessage } from 'motet-ui/ai-sdk'
import type { CSSProperties } from 'react'
import { useDocsLang, type DocsLang } from '@/components/docs/strings'

/* ------------------------------------------------------------------------ */
/* Introduction                                                              */
/* ------------------------------------------------------------------------ */

const INTRO: Record<DocsLang, { question: string; parts: ChatMessagePart[] }> = {
  en: {
    question: 'Which of our API keys made the most requests this week?',
    parts: [
      {
        type: 'plan',
        steps: [
          { id: 'p1', label: 'Limit the query to the last 7 days', status: 'completed', assignee: 'researcher' },
          { id: 'p2', label: 'Rank keys by request count', status: 'completed', assignee: 'analyst' },
          { id: 'p3', label: 'Cite the weekly usage report', status: 'completed' },
        ],
      },
      {
        type: 'process',
        status: 'done',
        durationSeconds: 1.6,
        steps: [
          { id: 'scope', kind: 'thinking', label: 'Limit to the last 7 days' },
          { id: 'group', kind: 'thinking', label: 'Group requests by key' },
          {
            id: 'query',
            kind: 'command',
            label: 'Ran query_usage for 7 days, grouped by key',
            detail: 'production  1,284,019\nstaging       96,442\nci            12,870',
          },
          {
            id: 'check',
            kind: 'agent',
            label: 'Researcher',
            badge: 'subagent',
            meta: '2 steps',
            children: [
              { id: 'check-1', kind: 'search', label: 'Searched the weekly usage report' },
              { id: 'check-2', kind: 'toolCall', badge: 'readFile', meta: 'usage-report.md' },
            ],
          },
        ],
      },
      {
        type: 'sources',
        sources: [
          { id: 'weekly', title: 'Weekly API usage', url: 'https://example.com/reports/weekly-usage' },
          { id: 'keys', title: 'API keys and environments', url: 'https://example.com/docs/api-keys' },
        ],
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
        type: 'plan',
        steps: [
          { id: 'p1', label: '把查询限定在最近 7 天', status: 'completed', assignee: 'researcher' },
          { id: 'p2', label: '按请求数给密钥排序', status: 'completed', assignee: 'analyst' },
          { id: 'p3', label: '引用每周用量报告', status: 'completed' },
        ],
      },
      {
        type: 'process',
        status: 'done',
        durationSeconds: 1.6,
        steps: [
          { id: 'scope', kind: 'thinking', label: '限定在最近 7 天' },
          { id: 'group', kind: 'thinking', label: '按密钥汇总请求' },
          {
            id: 'query',
            kind: 'command',
            label: '运行 query_usage：7 天，按密钥分组',
            detail: 'production  1,284,019\nstaging       96,442\nci            12,870',
          },
          {
            id: 'check',
            kind: 'agent',
            label: '研究员',
            badge: '子代理',
            meta: '2 个步骤',
            children: [
              { id: 'check-1', kind: 'search', label: '已搜索每周用量报告' },
              { id: 'check-2', kind: 'toolCall', badge: 'readFile', meta: 'usage-report.md' },
            ],
          },
        ],
      },
      {
        type: 'sources',
        sources: [
          { id: 'weekly', title: '每周 API 用量', url: 'https://example.com/reports/weekly-usage' },
          { id: 'keys', title: 'API 密钥与环境', url: 'https://example.com/docs/api-keys' },
        ],
      },
      {
        type: 'text',
        text: '是 production 密钥，而且遥遥领先：128 万次请求，约占本周流量的 92%。staging 为 9.6 万次，CI 为 1.3 万次。',
      },
    ],
  },
}

/** A finished turn: a plan, nested tool steps, citations, then the answer. */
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

const AI_SDK: Record<DocsLang, { question: string; message: ChatUIMessage }> = {
  en: {
    question: 'How do I switch Motet to the light theme?',
    message: {
      id: 'sdk-answer',
      role: 'assistant',
      metadata: { thoughtFor: 1.2 },
      parts: [
        {
          type: 'reasoning',
          text: 'The theme is set on the Motet root, so look up how the root is themed.',
          state: 'done',
        },
        {
          type: 'dynamic-tool',
          toolName: 'searchDocs',
          toolCallId: 'call_1',
          state: 'output-available',
          input: { query: 'light theme' },
          output: [
            { title: 'Theming', path: '/docs/theming' },
            { title: 'Getting started', path: '/docs/getting-started' },
          ],
        },
        {
          type: 'text',
          text: 'Set data-mt-theme="paper" on the element with the motet class, or pass theme="paper" to MotetProvider. In a shadcn install the theme follows your app’s .dark class instead.',
        },
      ],
    },
  },
  zh: {
    question: '怎么把 Motet 切换成浅色主题？',
    message: {
      id: 'sdk-answer',
      role: 'assistant',
      metadata: { thoughtFor: 1.2 },
      parts: [
        {
          type: 'reasoning',
          text: '主题设置在 Motet 根元素上，先查根元素怎么设置主题。',
          state: 'done',
        },
        {
          type: 'dynamic-tool',
          toolName: 'searchDocs',
          toolCallId: 'call_1',
          state: 'output-available',
          input: { query: '浅色主题' },
          output: [
            { title: '主题', path: '/docs/theming' },
            { title: '快速开始', path: '/docs/getting-started' },
          ],
        },
        {
          type: 'text',
          text: '在带 motet 类名的元素上设置 data-mt-theme="paper"，或者给 MotetProvider 传 theme="paper"。如果是用 shadcn 安装的，主题则跟随应用的 .dark 类名。',
        },
      ],
    },
  },
}

/** A finished assistant message: an AI SDK `UIMessage` put through `toMotetParts`. */
export function AiSdkMessage() {
  const turn = AI_SDK[useDocsLang()]
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <ChatMessage id="sdk-question" role="user" content={turn.question} />
      <ChatMessage id="sdk-answer" role="assistant" parts={toMotetParts(turn.message)} />
    </div>
  )
}
