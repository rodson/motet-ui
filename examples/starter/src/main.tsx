import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'motet-ui/styles.css' // once: scopes tokens + the library's utilities to .motet
import './app.css' // a few plain-CSS layout rules (no Tailwind config needed)
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
