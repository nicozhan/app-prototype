import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"

// 嵌入主入口（?embed=1）时仅通知中心内容区固定暗色，外壳保持现有浅色后台；
// 独立预览壳仍跟随系统偏好，可在顶栏手动切换亮暗主题。
const EMBED = new URLSearchParams(window.location.search).get("embed") === "1"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider forcedTheme={EMBED ? "dark" : undefined}>
      <App />
    </ThemeProvider>
  </StrictMode>
)
