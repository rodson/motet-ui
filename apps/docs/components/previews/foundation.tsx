'use client'

/**
 * Live examples for the foundation component pages. One client module, because
 * most take state or callbacks, which an MDX page (a server component) cannot
 * pass to a client component. Each export sits inside a `<Preview>` on its page.
 *
 * Prose inside the examples follows the page locale; component props and code
 * do not.
 */

import { Bell, Bot, Copy, Pencil, Search, Settings, Trash2, User } from 'lucide-react'
import {
  ApiKeyInput,
  Avatar,
  Badge,
  BrandGlyph,
  Button,
  Checkbox,
  DropdownMenu,
  Input,
  Kbd,
  MotetMark,
  MotetProvider,
  SegmentedControl,
  Skeleton,
  Slider,
  SurfaceCard,
  Switch,
  Tabs,
  Toast,
  ToolApproval,
  Tooltip,
  Typography,
  type DropdownMenuItem,
} from 'motet-ui'
import { useEffect, useState } from 'react'
import { useDocsLang, type DocsLang } from '@/components/docs/strings'

/** Picks the string for the page locale. */
function useText<T>(text: Record<DocsLang, T>): T {
  return text[useDocsLang()]
}

const row = 'flex flex-wrap items-center justify-center gap-3'
const col = 'flex w-full max-w-sm flex-col gap-4'

/* ------------------------------------------------------------------------ */
/* ApiKeyInput                                                               */
/* ------------------------------------------------------------------------ */

const SAMPLE_KEY = 'sk-motet-4f9a1c7e2b8d5036a1e4c9d2'

export function ApiKeyInputDemo() {
  const t = useText({
    en: { label: 'Secret key', hint: 'Shown once', copied: 'Copied to the clipboard.', failed: 'Clipboard unavailable.', idle: 'Reveal the key to edit it.' },
    zh: { label: '密钥', hint: '仅显示一次', copied: '已复制到剪贴板。', failed: '剪贴板不可用。', idle: '点击显示后即可编辑。' },
  })
  const [value, setValue] = useState(SAMPLE_KEY)
  const [status, setStatus] = useState(t.idle)
  return (
    <div className={col}>
      <ApiKeyInput
        label={t.label}
        hint={t.hint}
        value={value}
        onChange={setValue}
        onCopy={() => setStatus(t.copied)}
        onCopyError={() => setStatus(t.failed)}
      />
      <Typography variant="caption" aria-live="polite">
        {status}
      </Typography>
    </div>
  )
}

export function ApiKeyInputReadOnly() {
  return (
    <div className={col}>
      <ApiKeyInput value={SAMPLE_KEY} />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Avatar                                                                    */
/* ------------------------------------------------------------------------ */

export function AvatarDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: { caption: 'Initials, a host icon and a named icon', assistant: 'Assistant', bot: 'Bot' },
    zh: { caption: '缩写、宿主图标与带名称的图标', assistant: '助手', bot: '机器人' },
  })
  // English keeps the name as the accessible label; Chinese overrides it.
  const named = lang === 'zh' ? { ada: '阿达·洛芙莱斯', grace: '格蕾丝·霍珀', bot: t.bot } : undefined
  const userIcon = <User className="h-4 w-4" aria-hidden="true" />
  return (
    <div className="flex flex-col items-center gap-3">
      <div className={row}>
        <Avatar name="Ada Lovelace" size="sm" label={named?.ada} />
        <Avatar name="Grace Hopper" label={named?.grace} />
        <Avatar
          name="Rodson Luo"
          size="lg"
          icon={<Bot className="h-4 w-4" aria-hidden="true" />}
          label={named?.bot}
        />
        <Avatar icon={userIcon} label={t.assistant} />
        <Avatar icon={userIcon} />
      </div>
      <Typography variant="caption">{t.caption}</Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Badge                                                                     */
/* ------------------------------------------------------------------------ */

const BADGE_VARIANTS = ['default', 'solid', 'outline', 'success', 'warning', 'danger', 'reasoning'] as const

export function BadgeVariants() {
  return (
    <div className={row}>
      {BADGE_VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  )
}

export function BadgeStatus() {
  const t = useText({
    en: { live: 'Live', degraded: 'Degraded', down: 'Down', idle: 'Idle' },
    zh: { live: '运行中', degraded: '性能下降', down: '已中断', idle: '空闲' },
  })
  return (
    <div className={row}>
      <Badge variant="success" dot pulse>
        {t.live}
      </Badge>
      <Badge variant="warning" dot>
        {t.degraded}
      </Badge>
      <Badge variant="danger" dot>
        {t.down}
      </Badge>
      <Badge dot>{t.idle}</Badge>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* BrandGlyph                                                                */
/* ------------------------------------------------------------------------ */

export function BrandGlyphDemo() {
  const t = useText({ en: { spin: 'Spinning' }, zh: { spin: '旋转' } })
  const [spinning, setSpinning] = useState(false)
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-end gap-6 text-[var(--mt-text-primary)]">
        <BrandGlyph size={16} spinning={spinning} />
        <BrandGlyph size={24} spinning={spinning} />
        <BrandGlyph size={40} spinning={spinning} />
        <BrandGlyph size={64} spinning={spinning} />
      </div>
      <div className="w-48">
        <Switch size="sm" label={t.spin} checked={spinning} onCheckedChange={setSpinning} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Button                                                                    */
/* ------------------------------------------------------------------------ */

const BUTTON_VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const
const BUTTON_SIZES = ['xs', 'sm', 'md', 'lg'] as const

export function ButtonDemo() {
  const t = useText({
    en: { clicked: (n: number) => (n === 0 ? 'Click me' : `Clicked ${n}×`) },
    zh: { clicked: (n: number) => (n === 0 ? '点我' : `已点击 ${n} 次`) },
  })
  const [count, setCount] = useState(0)
  return <Button onClick={() => setCount((c) => c + 1)}>{t.clicked(count)}</Button>
}

export function ButtonVariants() {
  return (
    <div className={row}>
      {BUTTON_VARIANTS.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  )
}

export function ButtonSizes() {
  return (
    <div className={row}>
      {BUTTON_SIZES.map((size) => (
        <Button key={size} size={size} variant="outline">
          {size}
        </Button>
      ))}
      <Button size="icon" variant="outline" aria-label="Settings">
        <Settings className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button pill>pill</Button>
    </div>
  )
}

export function ButtonSlots() {
  const t = useText({
    en: { search: 'Search', notify: 'Notifications', save: 'Save', saving: 'Saving…' },
    zh: { search: '搜索', notify: '通知', save: '保存', saving: '保存中…' },
  })
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!loading) return
    const id = setTimeout(() => setLoading(false), 1600)
    return () => clearTimeout(id)
  }, [loading])
  return (
    <div className={row}>
      <Button variant="outline" leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />} shortcut="⌘K">
        {t.search}
      </Button>
      <Button variant="secondary" rightIcon={<Bell className="h-3.5 w-3.5" aria-hidden="true" />}>
        {t.notify}
      </Button>
      <Button loading={loading} onClick={() => setLoading(true)}>
        {loading ? t.saving : t.save}
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Checkbox                                                                  */
/* ------------------------------------------------------------------------ */

export function CheckboxDemo() {
  const t = useText({
    en: {
      controlled: 'Archive logs',
      desc: 'Keep the last 30 days of requests.',
      uncontrolled: 'Email me about failures',
      mixed: 'Select all',
      mixedDesc: 'The host clears the mixed state.',
      state: (on: boolean) => (on ? 'Checked' : 'Unchecked'),
    },
    zh: {
      controlled: '归档日志',
      desc: '保留最近 30 天的请求。',
      uncontrolled: '失败时给我发邮件',
      mixed: '全选',
      mixedDesc: '混合状态由宿主清除。',
      state: (on: boolean) => (on ? '已勾选' : '未勾选'),
    },
  })
  const [checked, setChecked] = useState(false)
  const [mixed, setMixed] = useState(true)
  return (
    <div className={col}>
      <Checkbox
        label={t.controlled}
        description={t.desc}
        checked={checked}
        onCheckedChange={setChecked}
      />
      <Checkbox label={t.uncontrolled} defaultChecked />
      <Checkbox
        label={t.mixed}
        description={t.mixedDesc}
        checked={false}
        indeterminate={mixed}
        onCheckedChange={() => setMixed(false)}
      />
      <Typography variant="caption" aria-live="polite">
        {t.state(checked)}
      </Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* DropdownMenu                                                              */
/* ------------------------------------------------------------------------ */

export function DropdownMenuDemo() {
  const t = useText({
    en: {
      label: 'Actions',
      rename: 'Rename',
      duplicate: 'Duplicate',
      archive: 'Archive (soon)',
      del: 'Delete',
      idle: 'Nothing chosen yet.',
      picked: (id: string) => `Selected: ${id}`,
      hint: 'Arrow keys, Home / End, Enter, Escape.',
    },
    zh: {
      label: '操作',
      rename: '重命名',
      duplicate: '创建副本',
      archive: '归档（即将支持）',
      del: '删除',
      idle: '尚未选择。',
      picked: (id: string) => `已选择：${id}`,
      hint: '方向键、Home / End、Enter、Escape。',
    },
  })
  const [selected, setSelected] = useState<string | null>(null)
  const items: DropdownMenuItem[] = [
    {
      id: 'rename',
      label: t.rename,
      shortcut: '⌘R',
      icon: <Pencil className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'duplicate',
      label: t.duplicate,
      shortcut: '⌘D',
      icon: <Copy className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    { id: 'archive', label: t.archive, disabled: true },
    {
      id: 'delete',
      label: t.del,
      tone: 'danger',
      shortcut: '⌫',
      icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ]
  return (
    <div className="flex flex-col items-center gap-3">
      <DropdownMenu items={items} label={t.label} onSelect={setSelected} />
      <Typography variant="caption" aria-live="polite">
        {selected ? t.picked(selected) : t.idle}
      </Typography>
      <Typography variant="caption">{t.hint}</Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Input                                                                     */
/* ------------------------------------------------------------------------ */

export function InputDemo() {
  const t = useText({
    en: { label: 'Project name', hint: 'Lowercase, no spaces', ph: 'my-project', err: 'Use lowercase letters, digits and dashes only.' },
    zh: { label: '项目名称', hint: '小写字母，不含空格', ph: 'my-project', err: '只能使用小写字母、数字和连字符。' },
  })
  const [value, setValue] = useState('My Project')
  const invalid = !/^[a-z0-9-]*$/.test(value)
  return (
    <div className={col}>
      <Input
        label={t.label}
        hint={t.hint}
        placeholder={t.ph}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        error={invalid ? t.err : undefined}
      />
    </div>
  )
}

export function InputSlots() {
  const t = useText({
    en: { search: 'Search', ph: 'Search the docs', port: 'Port', unit: 'tcp' },
    zh: { search: '搜索', ph: '搜索文档', port: '端口', unit: 'tcp' },
  })
  return (
    <div className={col}>
      <Input
        aria-label={t.search}
        placeholder={t.ph}
        leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
        rightSlot={<Kbd>/</Kbd>}
      />
      <Input label={t.port} mono defaultValue="8080" rightSlot={<Badge>{t.unit}</Badge>} />
      <Input label="Disabled" disabled defaultValue="read-only value" />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Kbd                                                                       */
/* ------------------------------------------------------------------------ */

export function KbdDemo() {
  const t = useText({
    en: { open: 'Open the search dialog', save: 'Save' },
    zh: { open: '打开搜索面板', save: '保存' },
  })
  return (
    <div className="flex flex-col items-center gap-3 text-sm text-[var(--mt-text-secondary)]">
      <span>
        {t.open} <Kbd>⌘</Kbd> <Kbd>K</Kbd>
      </span>
      <span>
        {t.save} <Kbd>Ctrl</Kbd> + <Kbd>S</Kbd>
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* MotetMark                                                                 */
/* ------------------------------------------------------------------------ */

export function MotetMarkDemo() {
  return (
    <div className="flex items-end gap-8 text-[var(--mt-text-primary)]">
      <MotetMark size={24} />
      <MotetMark size={40} />
      <MotetMark size={72} title="Motet" />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* MotetProvider                                                             */
/* ------------------------------------------------------------------------ */

export function MotetProviderDemo() {
  const t = useText({
    en: { title: 'Scoped theme', body: 'This card is its own Motet root.', next: 'Continue' },
    zh: { title: '作用域主题', body: '这张卡片是一个独立的 Motet 根。', next: '继续' },
  })
  const [theme, setTheme] = useState<'obsidian' | 'paper'>('paper')
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl
        aria-label="Theme"
        value={theme}
        onChange={setTheme}
        options={[
          { value: 'obsidian', label: 'Obsidian' },
          { value: 'paper', label: 'Paper' },
        ]}
      />
      <MotetProvider theme={theme} className="rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-canvas)] p-5">
        <div className="flex w-64 flex-col gap-3">
          <Typography variant="subtitle">{t.title}</Typography>
          <Typography>{t.body}</Typography>
          <Button size="sm">{t.next}</Button>
        </div>
      </MotetProvider>
    </div>
  )
}

export function MotetProviderLabelsDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: { title: 'Deploy to staging', caption: 'English defaults: no labels passed' },
    zh: { title: '部署到预发布环境', caption: '中文文案由 MotetProvider 的 labels 提供' },
  })
  // English keeps the built-in strings; Chinese supplies a few keys at the root.
  const labels = lang === 'zh' ? { approve: '批准', deny: '拒绝', arguments: '参数' } : undefined
  return (
    <div className={col}>
      <MotetProvider labels={labels}>
        <ToolApproval title={t.title} args={{ region: 'us-east-1' }} />
      </MotetProvider>
      <Typography variant="caption">{t.caption}</Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* SegmentedControl                                                          */
/* ------------------------------------------------------------------------ */

export function SegmentedDemo() {
  const t = useText({
    en: { day: 'Day', week: 'Week', month: 'Month', range: 'Range', selected: 'Selected' },
    zh: { day: '日', week: '周', month: '月', range: '时间范围', selected: '已选' },
  })
  const [range, setRange] = useState<'day' | 'week' | 'month'>('week')
  return (
    <div className="flex flex-col items-center gap-3">
      <SegmentedControl
        aria-label={t.range}
        value={range}
        onChange={setRange}
        options={[
          { value: 'day', label: t.day },
          { value: 'week', label: t.week },
          { value: 'month', label: t.month },
        ]}
      />
      <Typography variant="caption">
        {t.selected}: <code>{range}</code>
      </Typography>
    </div>
  )
}

export function SegmentedSizes() {
  const sizes = ['xs', 'sm', 'md'] as const
  return (
    <div className="flex flex-col items-center gap-3">
      {sizes.map((size) => (
        <SegmentedControl
          key={size}
          size={size}
          aria-label={size}
          defaultValue="b"
          options={[
            { value: 'a', label: 'Auto' },
            { value: 'b', label: 'Light' },
            { value: 'c', label: 'Dark' },
          ]}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Skeleton                                                                  */
/* ------------------------------------------------------------------------ */

export function SkeletonDemo() {
  const t = useText({
    en: {
      reload: 'Reload',
      ready: 'Request list ready.',
      hint: 'The host decides when the placeholder appears and disappears.',
    },
    zh: {
      reload: '重新加载',
      ready: '请求列表已就绪。',
      hint: '占位何时出现与消失由宿主决定。',
    },
  })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!loading) return
    const id = setTimeout(() => setLoading(false), 2400)
    return () => clearTimeout(id)
  }, [loading])
  return (
    <div className={col}>
      {loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton variant="circle" width={36} height={36} />
          <Skeleton lines={3} />
          <Skeleton variant="rect" height={64} />
        </div>
      ) : (
        <Typography variant="caption" aria-live="polite">
          {t.ready}
        </Typography>
      )}
      <div className="flex items-center justify-between gap-3">
        <Button size="sm" variant="outline" disabled={loading} onClick={() => setLoading(true)}>
          {t.reload}
        </Button>
        <Typography variant="caption">{t.hint}</Typography>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Slider                                                                    */
/* ------------------------------------------------------------------------ */

export function SliderDemo() {
  const t = useText({ en: { label: 'Temperature' }, zh: { label: '温度' } })
  const [value, setValue] = useState(0.7)
  return (
    <div className={col}>
      <Slider label={t.label} min={0} max={2} step={0.05} value={value} onChange={setValue} />
    </div>
  )
}

export function SliderFormatted() {
  const t = useText({ en: { label: 'Max tokens', vol: 'Volume' }, zh: { label: '最大 Token 数', vol: '音量' } })
  return (
    <div className={col}>
      <Slider
        label={t.label}
        min={256}
        max={8192}
        step={256}
        defaultValue={2048}
        formatValue={(n) => n.toLocaleString('en-US')}
      />
      <Slider label={t.vol} defaultValue={40} formatValue={(n) => `${n}%`} />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Switch                                                                    */
/* ------------------------------------------------------------------------ */

export function SwitchDemo() {
  const t = useText({
    en: { label: 'Stream responses', desc: 'Show the reply as it is written.', on: 'On', off: 'Off' },
    zh: { label: '流式输出', desc: '边生成边显示回复。', on: '已开启', off: '已关闭' },
  })
  const [on, setOn] = useState(true)
  return (
    <div className={col}>
      <Switch label={t.label} description={t.desc} checked={on} onCheckedChange={setOn} />
      <Typography variant="caption" aria-live="polite">
        {on ? t.on : t.off}
      </Typography>
    </div>
  )
}

export function SwitchSizes() {
  const t = useText({
    en: { sm: 'Small', md: 'Medium', dis: 'Disabled' },
    zh: { sm: '小号', md: '中号', dis: '已禁用' },
  })
  return (
    <div className={col}>
      <Switch size="sm" label={t.sm} defaultChecked />
      <Switch size="md" label={t.md} />
      <Switch label={t.dis} disabled defaultChecked />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* SurfaceCard                                                               */
/* ------------------------------------------------------------------------ */

export function SurfaceCardDemo() {
  const t = useText({
    en: { a: 'Surface', ad: 'The default background.', b: 'Elevated', bd: 'A raised background.', c: 'Interactive', cd: (n: number) => `Clicked ${n}×` },
    zh: { a: 'Surface', ad: '默认背景。', b: 'Elevated', bd: '抬升的背景。', c: 'Interactive', cd: (n: number) => `已点击 ${n} 次` },
  })
  const [count, setCount] = useState(0)
  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
      <SurfaceCard className="p-4">
        <Typography variant="subtitle" className="!text-base">
          {t.a}
        </Typography>
        <Typography variant="caption">{t.ad}</Typography>
      </SurfaceCard>
      <SurfaceCard elevated className="p-4">
        <Typography variant="subtitle" className="!text-base">
          {t.b}
        </Typography>
        <Typography variant="caption">{t.bd}</Typography>
      </SurfaceCard>
      <SurfaceCard
        interactive
        className="p-4"
        role="button"
        tabIndex={0}
        onClick={() => setCount((c) => c + 1)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setCount((c) => c + 1)
          }
        }}
      >
        <Typography variant="subtitle" className="!text-base">
          {t.c}
        </Typography>
        <Typography variant="caption">{t.cd(count)}</Typography>
      </SurfaceCard>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Tabs                                                                      */
/* ------------------------------------------------------------------------ */

export function TabsDemo() {
  const t = useText({
    en: { label: 'Project sections', overview: 'Overview', keys: 'API keys', logs: 'Logs', body: { overview: 'Usage and status at a glance.', keys: 'Create and revoke keys.', logs: 'Recent requests.' } },
    zh: { label: '项目分区', overview: '概览', keys: 'API 密钥', logs: '日志', body: { overview: '用量与状态一目了然。', keys: '创建与吊销密钥。', logs: '最近的请求。' } },
  })
  const [tab, setTab] = useState<'overview' | 'keys' | 'logs'>('overview')
  return (
    <div className="w-full max-w-md">
      <Tabs
        aria-label={t.label}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'overview', label: t.overview },
          { value: 'keys', label: t.keys, count: 3 },
          { value: 'logs', label: t.logs },
        ]}
      />
      <div role="region" aria-label={t[tab]} className="pt-4">
        <Typography>{t.body[tab]}</Typography>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Toast                                                                     */
/* ------------------------------------------------------------------------ */

export function ToastDemo() {
  const t = useText({
    en: { show: 'Delete the draft', msg: 'Draft deleted', undo: 'Undo', restored: 'Restored' },
    zh: { show: '删除草稿', msg: '草稿已删除', undo: '撤销', restored: '已恢复' },
  })
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => {
    if (message === null) return
    const id = setTimeout(() => setMessage(null), 3500)
    return () => clearTimeout(id)
  }, [message])
  return (
    <>
      <Button variant="outline" onClick={() => setMessage(t.msg)}>
        {t.show}
      </Button>
      <Toast
        open={message !== null}
        message={message ?? ''}
        actionLabel={message === t.msg ? t.undo : undefined}
        onAction={() => setMessage(t.restored)}
      />
    </>
  )
}

/* ------------------------------------------------------------------------ */
/* Tooltip                                                                   */
/* ------------------------------------------------------------------------ */

export function TooltipDemo() {
  const t = useText({
    en: { settings: 'Open settings', search: 'Search', notify: 'Notifications' },
    zh: { settings: '打开设置', search: '搜索', notify: '通知' },
  })
  return (
    <div className={row}>
      <Tooltip content={t.settings} shortcut="⌘,">
        <Button size="icon" variant="outline" aria-label={t.settings}>
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Button>
      </Tooltip>
      <Tooltip content={t.search} side="bottom">
        <Button size="icon" variant="outline" aria-label={t.search}>
          <Search className="h-4 w-4" aria-hidden="true" />
        </Button>
      </Tooltip>
      <Tooltip content={t.notify} side="right">
        <Button size="icon" variant="outline" aria-label={t.notify}>
          <Bell className="h-4 w-4" aria-hidden="true" />
        </Button>
      </Tooltip>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Typography                                                                */
/* ------------------------------------------------------------------------ */

export function TypographyDemo() {
  const t = useText({
    en: { display: 'Display', title: 'Title', subtitle: 'Subtitle', body: 'Body text sits at 14px in the secondary colour.', caption: 'Caption for hints and metadata' },
    zh: { display: '展示标题', title: '标题', subtitle: '副标题', body: '正文为 14px，使用次要文字色。', caption: '用于提示与元信息的说明文字' },
  })
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Typography variant="display">{t.display}</Typography>
      <Typography variant="title">{t.title}</Typography>
      <Typography variant="subtitle">{t.subtitle}</Typography>
      <Typography variant="body">{t.body}</Typography>
      <Typography variant="caption">{t.caption}</Typography>
    </div>
  )
}

export function TypographyAs() {
  const t = useText({
    en: { page: 'Page heading', section: 'Section styled as a title' },
    zh: { page: '页面标题', section: '外观为标题的小节' },
  })
  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <Typography variant="title" as="h1">
        {t.page}
      </Typography>
      <Typography variant="title" as="h3">
        {t.section}
      </Typography>
    </div>
  )
}
