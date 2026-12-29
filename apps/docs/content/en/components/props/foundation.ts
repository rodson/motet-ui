import type { PropDoc } from '@/components/docs/props-table'

/**
 * Foundation props, English. Names, types, defaults and `required` must match
 * the zh module and `packages/motet-ui/src/components/foundation/*.tsx`;
 * `tests/props-sources.test.tsx` enforces both. Only descriptions are prose.
 */
export const PROPS: Record<string, PropDoc[]> = {
  ApiKeyInput: [
    { name: 'value', type: 'string', required: true, description: 'The key. Shown masked (first 7 and last 4 characters) until revealed; always the real value when copied.' },
    { name: 'onChange', type: '(value: string) => void', description: 'Makes the field editable while the key is revealed. Without it the field is read-only.' },
    { name: 'onCopy', type: '() => void', description: 'Called after each successful copy.' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: 'Called when the clipboard is unavailable or the write is rejected.' },
    { name: 'copiedResetMs', type: 'number', default: '1800', description: 'How long the copy button shows its "copied" state before resetting.' },
    { name: 'label', type: 'string', default: "'API key'", description: 'Visible label, tied to the field.' },
    { name: 'hint', type: 'string', description: 'Small text on the right of the label row.' },
    { name: 'error', type: 'string', description: 'Error message shown under the field. Marks the field invalid and is announced as its description.' },
    { name: 'leftIcon', type: 'ReactNode', description: 'Icon at the start of the field.' },
  ],
  Avatar: [
    { name: 'name', type: 'string', description: 'Display name. Initials come from it and it is the default accessible name.' },
    { name: 'icon', type: 'ReactNode', description: 'Decorative node shown instead of initials. It takes precedence over the initials from `name`.' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Circle size. `md` matches the 28px avatar slot in `ChatMessage`.' },
    { name: 'label', type: 'string', description: 'Overrides the accessible name. `label ?? name` is literal, so an empty string gives an empty name.' },
  ],
  Badge: [
    { name: 'variant', type: "'default' | 'solid' | 'outline' | 'success' | 'warning' | 'danger' | 'reasoning'", default: "'default'", description: 'Colour treatment.' },
    { name: 'dot', type: 'boolean', default: 'false', description: 'Shows a status dot before the content.' },
    { name: 'pulse', type: 'boolean', default: 'false', description: 'Animates the dot. Has no effect without `dot`.' },
  ],
  BrandGlyph: [
    { name: 'size', type: 'number', default: '20', description: 'Width and height in px.' },
    { name: 'spinning', type: 'boolean', default: 'false', description: 'Rotates the glyph continuously.' },
  ],
  Button: [
    { name: 'variant', type: "'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'", default: "'primary'", description: 'Visual emphasis.' },
    { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'icon'", default: "'md'", description: 'Height and padding. `icon` is a square for a single icon.' },
    { name: 'pill', type: 'boolean', default: 'false', description: 'Fully rounded corners.' },
    { name: 'loading', type: 'boolean', default: 'false', description: 'Shows a spinner in place of `leftIcon`, disables the button and sets `aria-busy`.' },
    { name: 'leftIcon', type: 'ReactNode', description: 'Icon before the label.' },
    { name: 'rightIcon', type: 'ReactNode', description: 'Icon after the label. Hidden while loading.' },
    { name: 'shortcut', type: 'string', description: 'Keyboard hint rendered as a `<kbd>` inside the button. Display only; it does not bind the key.' },
  ],
  Checkbox: [
    { name: 'checked', type: 'boolean', description: 'Checked state, for controlled use.' },
    { name: 'defaultChecked', type: 'boolean', default: 'false', description: 'Initial state when uncontrolled.' },
    { name: 'onCheckedChange', type: '(checked: boolean) => void', description: 'Called with the new state after a click.' },
    { name: 'indeterminate', type: 'boolean', default: 'false', description: 'Host-owned mixed state: sets `aria-checked="mixed"` and stays mixed until the host stops passing it.' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Mark size; sm is smaller than md.' },
    { name: 'label', type: 'string', description: 'Visible label; it is the checkbox’s accessible name.' },
    { name: 'description', type: 'string', description: 'Secondary text under the label, linked through `aria-describedby`.' },
  ],
  DropdownMenu: [
    { name: 'items', type: 'DropdownMenuItem[]', required: true, description: 'The rows, each `{ id, label, shortcut?, icon?, disabled?, tone? }`. `shortcut` is a hint only.' },
    { name: 'label', type: 'string', description: 'Visible label above the trigger; it also names the trigger and the menu.' },
    { name: 'trigger', type: 'ReactNode', description: 'Replaces the trigger’s text. The chevron stays.' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: 'Which edge of the trigger the menu lines up with.' },
    { name: 'onSelect', type: '(id: string) => void', description: 'Called with the chosen id. The host owns the action.' },
    { name: 'open', type: 'boolean', description: 'Open state, for controlled use.' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Initial open state when uncontrolled.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when the menu opens or closes.' },
  ],
  Input: [
    { name: 'label', type: 'string', description: 'Visible label, tied to the field with `htmlFor`.' },
    { name: 'hint', type: 'string', description: 'Small text on the right of the label row. Shown only when there is a `label`.' },
    { name: 'error', type: 'string', description: 'Error message under the field. Turns the border red, sets `aria-invalid` and is linked through `aria-describedby`.' },
    { name: 'leftIcon', type: 'ReactNode', description: 'Icon at the start of the field.' },
    { name: 'rightSlot', type: 'ReactNode', description: 'Content at the end of the field, such as a button or a unit.' },
    { name: 'mono', type: 'boolean', default: 'false', description: 'Uses the monospace font for the value.' },
  ],
  Kbd: [],
  MotetMark: [
    { name: 'size', type: 'number', default: '24', description: 'Width and height in px.' },
    { name: 'title', type: 'string', description: 'Accessible name. Without one the mark is decorative and hidden from assistive technology.' },
  ],
  MotetProvider: [
    { name: 'theme', type: "'obsidian' | 'paper'", default: "'obsidian'", description: 'Sets `data-mt-theme` on the root: Obsidian is dark, Paper is light.' },
    { name: 'labels', type: 'MotetLabels', description: 'Optional key-value overrides for the short built-in copy and `aria-label`s of components in this subtree. Keys you omit keep their English defaults; each component’s own label prop still wins.' },
  ],
  SegmentedControl: [
    { name: 'options', type: 'SegmentedOption<T>[]', required: true, description: 'The segments, each `{ value, label, icon? }`. `value` must be unique.' },
    { name: 'value', type: 'T', description: 'Selected value, for controlled use.' },
    { name: 'defaultValue', type: 'T', description: 'Initial value when uncontrolled. Defaults to the first option.' },
    { name: 'onChange', type: '(value: T) => void', description: 'Called with the new value when the selection changes.' },
    { name: 'size', type: "'xs' | 'sm' | 'md'", default: "'sm'", description: 'Padding and text size.' },
  ],
  Skeleton: [
    { name: 'variant', type: "'text' | 'rect' | 'circle'", default: "'text'", description: 'Shape: text, rect or circle.' },
    { name: 'lines', type: 'number', default: '1', description: 'Number of text rows. Only the `text` variant draws more than one.' },
    { name: 'width', type: 'number | string', description: 'Root width. A number becomes px, a string is used as written.' },
    { name: 'height', type: 'number | string', description: 'Box height. A number becomes px, a string is used as written.' },
  ],
  Slider: [
    { name: 'label', type: 'string', description: 'Accessible name of the range input, also shown as the on-screen label.' },
    { name: 'value', type: 'number', description: 'Current value, for controlled use.' },
    { name: 'defaultValue', type: 'number', description: 'Initial value when uncontrolled. Defaults to `min`.' },
    { name: 'min', type: 'number', default: '0', description: 'Lowest value.' },
    { name: 'max', type: 'number', default: '100', description: 'Highest value.' },
    { name: 'step', type: 'number', default: '1', description: 'Increment for the keyboard and the pointer.' },
    { name: 'onChange', type: '(value: number) => void', description: 'Called with the new value when it changes.' },
    { name: 'formatValue', type: '(value: number) => string', description: 'Formats the readout and supplies `aria-valuetext`.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the native range input, dims the control and blocks keyboard and pointer changes.' },
    { name: 'marks', type: 'readonly SliderMark[]', description: 'Decorative tick markers on the track and labels below it, each `{ value, label }`, positioned by `((value - min) / (max - min)) * 100%` with the first label flush left and the last flush right. Reached stops are filled and the active label is highlighted unless `disabled`; the labels carry `aria-hidden` because the readout and `aria-valuetext` already convey the value.' },
  ],
  Switch: [
    { name: 'checked', type: 'boolean', description: 'On state, for controlled use.' },
    { name: 'defaultChecked', type: 'boolean', default: 'false', description: 'Initial state when uncontrolled.' },
    { name: 'onCheckedChange', type: '(checked: boolean) => void', description: 'Called with the new state after a click.' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Track size.' },
    { name: 'label', type: 'string', description: 'Text on the left; it is the switch’s accessible name.' },
    { name: 'description', type: 'string', description: 'Secondary text under the label; part of the accessible name.' },
  ],
  SurfaceCard: [
    { name: 'interactive', type: 'boolean', default: 'false', description: 'Adds a pointer cursor and hover styling. It does not add a role or keyboard handling.' },
    { name: 'elevated', type: 'boolean', default: 'false', description: 'Uses the raised background instead of the surface background.' },
  ],
  Tabs: [
    { name: 'items', type: 'TabItem<T>[]', required: true, description: 'The tabs, each `{ value, label, count? }`. `count` shows a small badge.' },
    { name: 'value', type: 'T', description: 'Selected tab, for controlled use.' },
    { name: 'defaultValue', type: 'T', description: 'Initial tab when uncontrolled. Defaults to the first item.' },
    { name: 'onChange', type: '(value: T) => void', description: 'Called with the new value when the selection changes.' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Tab density. `sm` uses tighter padding and font so more tabs fit in a narrow row.' },
  ],
  Toast: [
    { name: 'message', type: 'ReactNode', required: true, description: 'The text of the toast.' },
    { name: 'open', type: 'boolean', required: true, description: 'Whether the toast is shown. There are no timers: you flip it.' },
    { name: 'actionLabel', type: 'string', description: 'Label of an inline action button. The button is rendered only when this is set.' },
    { name: 'onAction', type: '() => void', description: 'Called when the action button is clicked.' },
    { name: 'icon', type: 'ReactNode', description: 'Replaces the default check icon.' },
  ],
  Tooltip: [
    { name: 'content', type: 'ReactNode', required: true, description: 'The tooltip text.' },
    { name: 'children', type: 'ReactNode', required: true, description: 'The trigger. A single element receives `aria-describedby`; anything else is described through the wrapper.' },
    { name: 'side', type: "'top' | 'bottom' | 'left' | 'right'", default: "'top'", description: 'Preferred placement. It flips when there is no room.' },
    { name: 'shortcut', type: 'string', description: 'Keyboard hint shown after the content.' },
  ],
  Typography: [
    { name: 'variant', type: "'display' | 'title' | 'subtitle' | 'body' | 'caption'", default: "'body'", description: 'Type style. It also picks the default element.' },
    { name: 'as', type: 'ElementType', description: 'The element to render. Defaults to `h1`, `h2`, `h3`, `p` and `span` for the variants in order. Styles do not depend on it.' },
  ],
}
