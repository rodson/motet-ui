import type { PropDoc } from '@/components/docs/props-table'

/**
 * Foundation 组件属性表（中文）。属性名、类型、默认值与 `required` 必须与 en 模块
 * 以及 `packages/motet-ui/src/components/foundation/*.tsx` 一致，由
 * `tests/props-sources.test.tsx` 校验；只有 description 是译文。
 */
export const PROPS: Record<string, PropDoc[]> = {
  ApiKeyInput: [
    { name: 'value', type: 'string', required: true, description: '密钥。显示为掩码（保留前 7 位与后 4 位），点击显示后才露出全文；复制的始终是真实值。' },
    { name: 'onChange', type: '(value: string) => void', description: '传入后，密钥处于显示状态时输入框可编辑；不传则始终只读。' },
    { name: 'onCopy', type: '() => void', description: '每次复制成功后调用。' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: '剪贴板不可用或写入被拒绝时调用。' },
    { name: 'copiedResetMs', type: 'number', default: '1800', description: '复制按钮“已复制”状态保持多久后自动复原。' },
    { name: 'label', type: 'string', default: "'API key'", description: '可见标签，与输入框关联。' },
    { name: 'hint', type: 'string', description: '标签行右侧的小字提示。' },
    { name: 'error', type: 'string', description: '显示在输入框下方的错误信息；同时将输入框标记为无效，并作为其描述被朗读。' },
    { name: 'leftIcon', type: 'ReactNode', description: '输入框起始处的图标。' },
  ],
  Avatar: [
    { name: 'name', type: 'string', description: '显示名称。缩写由它生成，默认无障碍名称也取自它。' },
    { name: 'icon', type: 'ReactNode', description: '代替缩写显示的装饰节点，优先于 `name` 生成的缩写。' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '圆形尺寸。`md` 与 `ChatMessage` 中 28px 的头像槽位一致。' },
    { name: 'label', type: 'string', description: '覆盖无障碍名称。`label ?? name` 是字面取值，因此空字符串会得到空名称。' },
  ],
  Badge: [
    { name: 'variant', type: "'default' | 'solid' | 'outline' | 'success' | 'warning' | 'danger' | 'reasoning'", default: "'default'", description: '配色样式。' },
    { name: 'dot', type: 'boolean', default: 'false', description: '在内容前显示状态圆点。' },
    { name: 'pulse', type: 'boolean', default: 'false', description: '让圆点呈呼吸动画。未设置 `dot` 时无效。' },
  ],
  BrandGlyph: [
    { name: 'size', type: 'number', default: '20', description: '宽高，单位 px。' },
    { name: 'spinning', type: 'boolean', default: 'false', description: '让图形持续旋转。' },
  ],
  Button: [
    { name: 'variant', type: "'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'", default: "'primary'", description: '视觉强调程度。' },
    { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'icon'", default: "'md'", description: '高度与内边距。`icon` 是用于单个图标的正方形按钮。' },
    { name: 'pill', type: 'boolean', default: 'false', description: '使用完全圆角。' },
    { name: 'loading', type: 'boolean', default: 'false', description: '用加载转圈替换 `leftIcon`，同时禁用按钮并设置 `aria-busy`。' },
    { name: 'leftIcon', type: 'ReactNode', description: '标签前的图标。' },
    { name: 'rightIcon', type: 'ReactNode', description: '标签后的图标。加载中不显示。' },
    { name: 'shortcut', type: 'string', description: '以 `<kbd>` 形式显示在按钮内的快捷键提示。仅用于展示，不会绑定按键。' },
  ],
  Checkbox: [
    { name: 'checked', type: 'boolean', description: '勾选状态，用于受控模式。' },
    { name: 'defaultChecked', type: 'boolean', default: 'false', description: '非受控模式下的初始状态。' },
    { name: 'onCheckedChange', type: '(checked: boolean) => void', description: '点击后以新状态调用。' },
    { name: 'indeterminate', type: 'boolean', default: 'false', description: '宿主持有的混合状态：设置 `aria-checked="mixed"`，宿主不再传入该属性前会一直保持混合。' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: '勾选标记尺寸；sm 比 md 更小。' },
    { name: 'label', type: 'string', description: '可见标签，也是复选框的无障碍名称。' },
    { name: 'description', type: 'string', description: '标签下方的补充说明，通过 `aria-describedby` 关联。' },
  ],
  DropdownMenu: [
    { name: 'items', type: 'DropdownMenuItem[]', required: true, description: '各个菜单项，每项为 `{ id, label, shortcut?, icon?, disabled?, tone? }`。`shortcut` 仅是提示。' },
    { name: 'label', type: 'string', description: '触发器上方的可见标签，同时作为触发器与菜单的名称。' },
    { name: 'trigger', type: 'ReactNode', description: '替换触发器的文字，箭头仍然保留。' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: '菜单与触发器哪一侧对齐。' },
    { name: 'onSelect', type: '(id: string) => void', description: '以选中项的 id 调用，动作由宿主负责。' },
    { name: 'open', type: 'boolean', description: '展开状态，用于受控模式。' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: '非受控模式下的初始展开状态。' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: '菜单展开或收起时调用。' },
  ],
  Input: [
    { name: 'label', type: 'string', description: '可见标签，通过 `htmlFor` 与输入框关联。' },
    { name: 'hint', type: 'string', description: '标签行右侧的小字提示。仅在设置了 `label` 时显示。' },
    { name: 'error', type: 'string', description: '输入框下方的错误信息。边框变红、设置 `aria-invalid`，并通过 `aria-describedby` 关联。' },
    { name: 'leftIcon', type: 'ReactNode', description: '输入框起始处的图标。' },
    { name: 'rightSlot', type: 'ReactNode', description: '输入框末尾的内容，例如按钮或单位。' },
    { name: 'mono', type: 'boolean', default: 'false', description: '用等宽字体显示输入值。' },
  ],
  Kbd: [],
  MotetMark: [
    { name: 'size', type: 'number', default: '24', description: '宽高，单位 px。' },
    { name: 'title', type: 'string', description: '无障碍名称。不设置时标志仅作装饰，会对辅助技术隐藏。' },
  ],
  MotetProvider: [
    { name: 'theme', type: "'obsidian' | 'paper'", default: "'obsidian'", description: '在根元素上设置 `data-mt-theme`：Obsidian 为深色，Paper 为浅色。' },
    { name: 'labels', type: 'MotetLabels', description: '可选的键值覆盖，用于子树内组件自带的简短文案与 `aria-label`。未提供的键保留英文默认值；组件自身的标签属性仍然优先。' },
  ],
  SegmentedControl: [
    { name: 'options', type: 'SegmentedOption<T>[]', required: true, description: '各个分段，每项为 `{ value, label, icon? }`。`value` 不可重复。' },
    { name: 'value', type: 'T', description: '当前选中的值，用于受控模式。' },
    { name: 'defaultValue', type: 'T', description: '非受控模式下的初始值，默认为第一项。' },
    { name: 'onChange', type: '(value: T) => void', description: '选择变化时以新值调用。' },
    { name: 'size', type: "'xs' | 'sm' | 'md'", default: "'sm'", description: '内边距与文字大小。' },
  ],
  Skeleton: [
    { name: 'variant', type: "'text' | 'rect' | 'circle'", default: "'text'", description: '形状：text、rect 或 circle。' },
    { name: 'lines', type: 'number', default: '1', description: '文本行数。只有 `text` 变体会绘制多于一行。' },
    { name: 'width', type: 'number | string', description: '根元素宽度。数字会转成 px，字符串按原样使用。' },
    { name: 'height', type: 'number | string', description: '占位块高度。数字会转成 px，字符串按原样使用。' },
  ],
  Slider: [
    { name: 'label', type: 'string', description: '滑块输入框的无障碍名称，同时作为屏幕上的标签显示。' },
    { name: 'value', type: 'number', description: '当前值，用于受控模式。' },
    { name: 'defaultValue', type: 'number', description: '非受控模式下的初始值，默认为 `min`。' },
    { name: 'min', type: 'number', default: '0', description: '最小值。' },
    { name: 'max', type: 'number', default: '100', description: '最大值。' },
    { name: 'step', type: 'number', default: '1', description: '键盘与指针操作的步长。' },
    { name: 'onChange', type: '(value: number) => void', description: '值变化时以新值调用。' },
    { name: 'formatValue', type: '(value: number) => string', description: '格式化读数，并提供 `aria-valuetext`。' },
    { name: 'disabled', type: 'boolean', default: 'false', description: '禁用原生 range 输入框，使控件变暗并阻止键盘与指针交互。' },
    { name: 'marks', type: 'readonly SliderMark[]', description: '轨道上的档位圆点与下方的刻度标签，每项为 `{ value, label }`，按 `((value - min) / (max - min)) * 100%` 定位，首项标签左对齐、末项右对齐；非 `disabled` 时已到达档位实心、当前标签高亮。刻度带 `aria-hidden`，当前值由读数与 `aria-valuetext` 表达。' },
  ],
  Switch: [
    { name: 'checked', type: 'boolean', description: '开关状态，用于受控模式。' },
    { name: 'defaultChecked', type: 'boolean', default: 'false', description: '非受控模式下的初始状态。' },
    { name: 'onCheckedChange', type: '(checked: boolean) => void', description: '点击后以新状态调用。' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: '轨道尺寸。' },
    { name: 'label', type: 'string', description: '左侧文字，也是开关的无障碍名称。' },
    { name: 'description', type: 'string', description: '标签下方的补充说明，同属无障碍名称的一部分。' },
  ],
  SurfaceCard: [
    { name: 'interactive', type: 'boolean', default: 'false', description: '增加指针光标与悬停样式。不会添加 role 或键盘处理。' },
    { name: 'elevated', type: 'boolean', default: 'false', description: '使用抬升背景，而非普通表面背景。' },
  ],
  Tabs: [
    { name: 'items', type: 'TabItem<T>[]', required: true, description: '各个标签页，每项为 `{ value, label, count? }`。设置 `count` 会显示一个小计数。' },
    { name: 'value', type: 'T', description: '当前选中的标签页，用于受控模式。' },
    { name: 'defaultValue', type: 'T', description: '非受控模式下的初始标签页，默认为第一项。' },
    { name: 'onChange', type: '(value: T) => void', description: '选择变化时以新值调用。' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: '标签密度。`sm` 采用更紧凑的内边距与字号，让窄容器里容纳更多标签。' },
  ],
  Toast: [
    { name: 'message', type: 'ReactNode', required: true, description: '提示的文字内容。' },
    { name: 'open', type: 'boolean', required: true, description: '是否显示。组件内部没有计时器，由你来切换。' },
    { name: 'actionLabel', type: 'string', description: '行内操作按钮的文字。仅在设置后才渲染该按钮。' },
    { name: 'onAction', type: '() => void', description: '点击操作按钮时调用。' },
    { name: 'icon', type: 'ReactNode', description: '替换默认的对勾图标。' },
  ],
  Tooltip: [
    { name: 'content', type: 'ReactNode', required: true, description: '提示文字。' },
    { name: 'children', type: 'ReactNode', required: true, description: '触发元素。单个元素会获得 `aria-describedby`；其他情况则由外层包裹元素承担描述。' },
    { name: 'side', type: "'top' | 'bottom' | 'left' | 'right'", default: "'top'", description: '首选方位。空间不足时会翻转。' },
    { name: 'shortcut', type: 'string', description: '显示在内容之后的快捷键提示。' },
  ],
  Typography: [
    { name: 'variant', type: "'display' | 'title' | 'subtitle' | 'body' | 'caption'", default: "'body'", description: '文字样式，同时决定默认渲染的元素。' },
    { name: 'as', type: 'ElementType', description: '要渲染的元素。各变体默认依次为 `h1`、`h2`、`h3`、`p` 和 `span`；样式不依赖它。' },
  ],
}
