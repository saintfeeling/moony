import "./devmock.js" // dev-only sample data, must load before anything reads window.orbit
import "./host/tauri.js";
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource-variable/outfit'
import './design/rework.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
