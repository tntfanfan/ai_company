import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import 'animal-island-ui/dist/index.css'
import App from './App.tsx'

if (import.meta.env.DEV) import('./_rh_inspect')

// 计算 BrowserRouter basename: VibeX 预览态/发布态把整个 SPA 挂在 /app-preview/<id>/ 或 /p/<id>/ 下,
// 直接用 "/" 作为 basename 会导致路由全部失配 → 白屏。
function getBasename() {
  if (typeof window === "undefined") return "/"
  const m = window.location.pathname.match(/^\/(?:app-preview|p)\/app-[0-9a-f]{32}(?=\/|$)/)
  return m ? m[0] : "/"
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={getBasename()}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
