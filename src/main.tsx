import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initLanguage } from './i18n'
import './index.css'

void initLanguage().catch(() => undefined).then(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>))
