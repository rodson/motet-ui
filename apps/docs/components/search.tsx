'use client'

import { useStaticSearch } from 'fumadocs-core/search/client'
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search'
import { useI18n } from 'fumadocs-ui/contexts/i18n'

/**
 * Static search: the index is exported at build time by `app/api/search/route.ts`
 * (`staticGET`) and searched in the browser. The URL is built by hand, so it
 * needs the base path.
 */
export const SEARCH_INDEX_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/api/search`

export default function StaticSearchDialog(props: SharedProps) {
  const { locale } = useI18n()
  const search = useStaticSearch({ from: SEARCH_INDEX_URL, locale })

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  )
}
