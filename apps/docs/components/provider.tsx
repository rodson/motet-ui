'use client'

import { RootProvider } from 'fumadocs-ui/provider/next'
import type { ComponentProps, ReactNode } from 'react'
import StaticSearchDialog from './search'

type I18nOptions = ComponentProps<typeof RootProvider>['i18n']

/** Fumadocs' RootProvider with Motet's defaults: Obsidian first, static search. */
export function Provider({ i18n, children }: { i18n: I18nOptions; children: ReactNode }) {
  return (
    <RootProvider
      i18n={i18n}
      search={{ SearchDialog: StaticSearchDialog }}
      theme={{ defaultTheme: 'dark', enableSystem: false }}
    >
      {children}
    </RootProvider>
  )
}
