import { MotetProvider, Tabs, type TabItem } from 'motet-ui'
import { useState } from 'react'
import { ChatView } from './ChatView'
import { ConsoleView } from './ConsoleView'

type View = 'chat' | 'console'

const TABS: TabItem<View>[] = [
  { value: 'chat', label: 'Chat' },
  { value: 'console', label: 'Console' },
]

export function App() {
  const [view, setView] = useState<View>('chat')

  // MotetProvider is the .motet root: one theme, one set of --mt-* tokens,
  // shared by the AI surface and the developer console.
  return (
    <MotetProvider theme="obsidian" className="shell">
      <div className="wrap">
        <header className="header">
          <div>
            <h1 className="title">One kit, two surfaces</h1>
            <p className="subtitle">
              An AI chat and a developer console from the same motet-ui components and tokens.
            </p>
          </div>
          <Tabs items={TABS} value={view} onChange={setView} />
        </header>
        {view === 'chat' ? <ChatView /> : <ConsoleView />}
      </div>
    </MotetProvider>
  )
}
