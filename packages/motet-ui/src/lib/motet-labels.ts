'use client'

import { createContext, useContext, type ReactNode } from 'react'

/** Host-supplied labels for the short built-in copy and `aria-label`s. */
export interface MotetLabels {
  // Message actions
  copy?: ReactNode
  copied?: ReactNode
  regenerate?: ReactNode
  edit?: ReactNode
  save?: ReactNode
  cancel?: ReactNode
  goodResponse?: ReactNode
  badResponse?: ReactNode
  previousBranch?: ReactNode
  nextBranch?: ReactNode
  // Error and sources
  error?: ReactNode
  retry?: ReactNode
  sources?: ReactNode
  // Process timeline
  copyStep?: ReactNode
  copiedStep?: ReactNode
  // Tool approval
  approve?: ReactNode
  deny?: ReactNode
  approved?: ReactNode
  denied?: ReactNode
  arguments?: ReactNode
  // Other aria labels
  scrollToBottom?: ReactNode
  menu?: ReactNode
  copyApiKey?: ReactNode
  clearSearch?: ReactNode
  previousPage?: ReactNode
  nextPage?: ReactNode
  // Composer aria labels
  message?: ReactNode
  attachFiles?: ReactNode
  stopGenerating?: ReactNode
  sendMessage?: ReactNode
  // Other aria labels
  messageActions?: ReactNode
  closePreview?: ReactNode
  hideApiKey?: ReactNode
  revealApiKey?: ReactNode
  // Visible words and templated aria-label prefixes
  previewAttachment?: ReactNode
  removeAttachment?: ReactNode
  selectAllRowsOnPage?: ReactNode
  selectRow?: ReactNode
  rowSelected?: ReactNode
  rowsSelected?: ReactNode
  sourceOne?: ReactNode
  sourcesMany?: ReactNode
  waiting?: ReactNode
  resetFilters?: ReactNode
  // Empty state
  noMatchingRecords?: ReactNode
}

/** English defaults, identical to the strings the components render today. */
export const DEFAULT_MOTET_LABELS = {
  copy: 'Copy',
  copied: 'Copied',
  regenerate: 'Regenerate',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  goodResponse: 'Good response',
  badResponse: 'Bad response',
  previousBranch: 'Previous branch',
  nextBranch: 'Next branch',
  error: 'Error',
  retry: 'Retry',
  sources: 'Sources',
  copyStep: 'Copy step',
  copiedStep: 'Copied',
  approve: 'Approve',
  deny: 'Deny',
  approved: 'Approved',
  denied: 'Denied',
  arguments: 'Arguments',
  scrollToBottom: 'Scroll to bottom',
  menu: 'Menu',
  copyApiKey: 'Copy API key',
  clearSearch: 'Clear search',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  message: 'Message',
  attachFiles: 'Attach files',
  stopGenerating: 'Stop generating',
  sendMessage: 'Send message',
  messageActions: 'Message actions',
  closePreview: 'Close preview',
  hideApiKey: 'Hide API key',
  revealApiKey: 'Reveal API key',
  previewAttachment: 'Preview',
  removeAttachment: 'Remove',
  selectAllRowsOnPage: 'Select all rows on this page',
  selectRow: 'Select row',
  rowSelected: 'row selected',
  rowsSelected: 'rows selected',
  sourceOne: 'source',
  sourcesMany: 'sources',
  waiting: 'Waiting',
  resetFilters: 'Reset Filters',
  noMatchingRecords: 'No matching records',
} satisfies Required<MotetLabels>

/** Internal context. Components read it as their default, behind their own label props. */
export const MotetLabelsContext = createContext<MotetLabels>(DEFAULT_MOTET_LABELS)

/** Internal hook for components; not part of the public API. */
export function useMotetLabels(): MotetLabels {
  return useContext(MotetLabelsContext)
}

/**
 * Internal helper for components; not part of the public API. `aria-label`, `title`
 * and the empty-state title need a string; non-text provider labels or overrides
 * keep the English name.
 */
export function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}
