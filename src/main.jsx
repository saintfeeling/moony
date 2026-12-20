import "./devmock.js" // dev-only sample data, must load before anything reads window.orbit
import "./host/tauri.js";
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/creepster/latin-400.css'
import '@fontsource/orbitron/latin-700.css'
import '@fontsource/mountains-of-christmas/latin-700.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import '@fontsource/pacifico/latin-400.css'
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource-variable/sora'
import '@fontsource-variable/outfit'
import '@fontsource-variable/rubik'
import '@fontsource/unbounded/latin-700.css'
import '@fontsource/unbounded/latin-800.css'
import './design/rework.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
