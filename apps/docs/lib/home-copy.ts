import type { ToolApprovalLabels } from 'motet-ui'
import type { DemoPhase } from './demo'
import { NPM_INSTALL, shadcnInstall } from './install'
import { COMPONENT_PAGES } from './page-manifest'

/**
 * Copy for the home page, in both locales. The docs pages themselves are MDX
 * under `content/<lang>/`; the home page is a React page, so its strings live
 * here. Component and theme names stay in English in both.
 */

// The hero shows the same commands as the docs' install tabs (`lib/install.ts`).
export { NPM_INSTALL }
export const SHADCN_INSTALL = shadcnInstall('chat-message')

export interface ComponentGroup {
  id: 'foundation' | 'ai' | 'console'
  title: string
  description: string
  components: string[]
}

export interface HomeCopy {
  eyebrow: string
  title: string
  lede: string
  detail: string
  getStarted: string
  /** Label for the one-click starter, the shortest path to a running app. */
  starter: string
  github: string
  docs: string
  install: { npm: string; shadcn: string; copy: string; copied: string; label: string }
  demo: {
    heading: string
    sub: string
    live: string
    replay: string
    theme: string
    empty: string
    modelName: string
    placeholder: string
    caption: string
    decisionNotice: string
    /** English uses ToolApproval's defaults; Chinese overrides them. */
    approvalLabels: ToolApprovalLabels | undefined
    status: Record<DemoPhase, string>
    scoreTitle: string
    score: { phase: Exclude<DemoPhase, 'idle'>; components: string; text: string }[]
  }
  groups: { heading: string; sub: string; browse: string; items: ComponentGroup[] }
  why: { heading: string; sub: string; link: string; items: { title: string; text: string }[] }
  footer: string
}

/** Card names come from the manifest: adding a component needs no copy edit. */
const namesIn = (group: ComponentGroup['id']): string[] =>
  COMPONENT_PAGES.filter((page) => page.group === group).map((page) => page.name)
const FOUNDATION = namesIn('foundation')
const AI = namesIn('ai')
const CONSOLE = namesIn('console')

const en: HomeCopy = {
  eyebrow: 'MIT · React 18 and 19',
  title: 'The agent turn, and the console around it.',
  lede: 'One turn is a list of typed parts: text, process, plan, artifact, interjection, file and sources. The chat surface and the developer console share one token set.',
  detail:
    'An AI product has two front ends. Motet draws both from one package, one set of --mt-* tokens and one set of keyboard rules. Bring your own runtime; motet-ui/ai-sdk is an optional adapter, and CSS is scoped to .motet.',
  getStarted: 'Get started',
  starter: 'Run the starter',
  github: 'GitHub',
  docs: 'Docs',
  install: { npm: 'npm', shadcn: 'shadcn', copy: 'Copy', copied: 'Copied', label: 'Install' },
  demo: {
    heading: 'A whole turn, built from parts.',
    sub: 'This conversation is scripted and runs in your browser. Every piece of it is a Motet component you can install.',
    live: 'Live demo',
    replay: 'Replay',
    theme: 'Theme',
    empty: 'A scripted turn, rendered with Motet components.',
    modelName: 'DeepSeek V4 Pro',
    placeholder: 'Ask about streaming, tools or citations…',
    caption: 'Scripted demo. Nothing leaves your browser.',
    decisionNotice: 'Decisions are reported only; the turn continues.',
    approvalLabels: undefined,
    status: {
      idle: 'Waiting',
      typing: 'Typing',
      thinking: 'Thinking',
      tool: 'Calling a tool',
      approval: 'Waiting for approval',
      answer: 'Answering',
      done: 'Done',
    },
    scoreTitle: 'What you are watching',
    score: [
      { phase: 'typing', components: 'PromptComposer', text: 'The question is typed and sent.' },
      { phase: 'thinking', components: 'ProcessTimeline', text: 'Reasoning and tool steps stream into one block.' },
      { phase: 'tool', components: 'ProcessStep', text: 'A step expands to show its detail.' },
      {
        phase: 'approval',
        components: 'ToolApproval',
        text: 'A waiting step asks before the subagent writes a file.',
      },
      {
        phase: 'answer',
        components: 'ChatMessage',
        text: 'The answer streams in under the timeline.',
      },
      { phase: 'done', components: 'Markdown · CodeBlock', text: 'The reply settles, its code block included.' },
    ],
  },
  groups: {
    heading: 'Three groups. One visual language.',
    sub: 'Primitives, AI-native widgets and the console around them share the same tokens, spacing and motion.',
    browse: 'Browse the docs',
    items: [
      {
        id: 'foundation',
        title: 'Foundation',
        description: 'Buttons, inputs, tabs, tooltips and toasts: the primitives everything else is built from.',
        components: FOUNDATION,
      },
      {
        id: 'ai',
        title: 'AI',
        description: 'Messages, reasoning steps, code and starters: the surface people talk to.',
        components: AI,
      },
      {
        id: 'console',
        title: 'Console',
        description: 'Usage, quotas, tables and dialogs: the dashboard developers live in.',
        components: CONSOLE,
      },
    ],
  },
  why: {
    heading: 'Why one kit for both front ends',
    sub: 'The chat surface and the console are built from the same primitives, tokens and interaction rules.',
    link: 'Read the scope and trade-offs',
    items: [
      {
        title: 'The turn is a contract',
        text: 'Seven typed parts are the interface between your runtime and the UI. Map your events once; Motet renders them.',
      },
      {
        title: 'The console is part of the kit',
        text: 'Request logs, trace timelines, quotas and tables sit beside the chat on the same token set, so both screens read as one product.',
      },
      {
        title: 'You keep the runtime',
        text: 'Streaming, persistence and agent state stay in your app. The optional ai-sdk entry maps useChat messages; CSS is scoped to .motet.',
      },
    ],
  },
  footer: 'Released under the MIT License.',
}

const zh: HomeCopy = {
  eyebrow: 'MIT · React 18 / 19',
  title: '一轮 agent 回合，和它旁边的控制台。',
  lede: '一轮回合是一组带类型的片段：text、process、plan、artifact、interjection、file 和 sources。聊天界面与开发者控制台共用同一组令牌。',
  detail: 'AI 产品有两个前端。Motet 用同一个包、同一组 --mt-* 令牌和同一套键盘规则把它们都画出来。运行时由你自带；motet-ui/ai-sdk 是可选适配入口，样式限定在 .motet 内。',
  getStarted: '开始使用',
  starter: '运行示例',
  github: 'GitHub',
  docs: '文档',
  install: { npm: 'npm', shadcn: 'shadcn', copy: '复制', copied: '已复制', label: '安装' },
  demo: {
    heading: '一轮完整对话，由组件拼成。',
    sub: '这段对话是预先编排的脚本，完全在你的浏览器里运行。其中每一部分都是可以直接安装的 Motet 组件。',
    live: '实时演示',
    replay: '重播',
    theme: '主题',
    empty: '一段预先编排的对话，由 Motet 组件渲染。',
    modelName: 'DeepSeek V4 Pro',
    placeholder: '问问流式输出、工具调用或引用…',
    caption: '脚本演示，数据不会离开你的浏览器。',
    decisionNotice: '决定仅作记录，回合仍会继续。',
    approvalLabels: {
      approve: '批准',
      deny: '拒绝',
      approved: '已批准',
      denied: '已拒绝',
      arguments: '参数',
    },
    status: {
      idle: '等待中',
      typing: '输入中',
      thinking: '思考中',
      tool: '调用工具',
      approval: '等待审批',
      answer: '回答中',
      done: '完成',
    },
    scoreTitle: '你正在看到的',
    score: [
      { phase: 'typing', components: 'PromptComposer', text: '输入并发送问题。' },
      { phase: 'thinking', components: 'ProcessTimeline', text: '推理与工具步骤逐条进入同一个过程块。' },
      { phase: 'tool', components: 'ProcessStep', text: '展开某一步可看到详细说明。' },
      { phase: 'approval', components: 'ToolApproval', text: '等待中的步骤在子 agent 写入文件前请求批准。' },
      { phase: 'answer', components: 'ChatMessage', text: '回答在过程块下方流式输出。' },
      { phase: 'done', components: 'Markdown · CodeBlock', text: '回复定型，代码块一并呈现。' },
    ],
  },
  groups: {
    heading: '三组组件，一套视觉语言。',
    sub: '基础组件、AI 原生组件和围绕它们的控制台组件，共享同一套设计令牌、间距与动效。',
    browse: '浏览文档',
    items: [
      {
        id: 'foundation',
        title: '基础',
        description: '按钮、输入框、标签页、提示与通知：其余一切都建立在这些基础组件之上。',
        components: FOUNDATION,
      },
      {
        id: 'ai',
        title: 'AI',
        description: '消息、推理步骤、代码与起点提示：用户与模型对话的界面。',
        components: AI,
      },
      {
        id: 'console',
        title: '控制台',
        description: '用量、配额、数据表格与对话框：开发者每天打交道的后台。',
        components: CONSOLE,
      },
    ],
  },
  why: {
    heading: '为什么两半要用同一套组件',
    sub: '聊天界面与控制台出自同一组基础组件、令牌和交互规则。',
    link: '读定位、边界与取舍',
    items: [
      {
        title: '一轮回合是契约',
        text: '七种带类型的片段是运行时与界面之间的接口：把事件映射一次，Motet 负责渲染。',
      },
      {
        title: '控制台也在套件里',
        text: '请求日志、链路时间线、配额与数据表格和聊天界面共用同一组令牌，两块屏幕读起来像同一个产品。',
      },
      {
        title: '运行时仍归你',
        text: '流式输出、持久化和 agent 状态留在你的应用里；可选的 ai-sdk 入口映射 useChat 消息，样式限定在 .motet 内。',
      },
    ],
  },
  footer: '基于 MIT 许可证发布。',
}

export function getHomeCopy(lang: string): HomeCopy {
  return lang === 'zh' ? zh : en
}
