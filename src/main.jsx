import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './install.js'
import App from './App.jsx'
import { LangProvider } from './i18n.jsx'
import { MusicProvider } from './Music.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <MusicProvider>
          <App />
        </MusicProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>
)
