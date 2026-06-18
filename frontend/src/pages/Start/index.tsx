import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button, Typewriter, Icon } from "animal-island-ui"
import footerSea from "animal-island-ui/items/item-022.png"

const SAVE_KEY = "idle-card-save-v2"
const TAGLINE = "从一句 Prompt 出发，创造属于你的 AI 应用帝国"

export default function StartPage() {
  const navigate = useNavigate()
  const [hasSave, setHasSave] = useState(false)
  const [in_, setIn] = useState(false)

  useEffect(() => {
    setHasSave(!!(localStorage.getItem(SAVE_KEY) || localStorage.getItem("rh-canvas-v13") || localStorage.getItem("rh-studio-game-v1")))
    const t = window.setTimeout(() => setIn(true), 60)
    return () => window.clearTimeout(t)
  }, [])

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center font-sans px-4 relative overflow-hidden bg-background"
    >
      {/* Background dot grid */}
      <div className="absolute inset-0 pointer-events-none opacity-15"
        style={{ backgroundImage: "radial-gradient(circle, hsl(176 50% 60%) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />

      {/* Floating AC item decorations */}
      <img src={footerSea} className="absolute top-12 left-10 w-12 opacity-30 select-none pointer-events-none"
        style={{ animation: "float-y 4s ease-in-out infinite" }} alt="" />
      <div className="absolute top-20 right-14 text-4xl opacity-25 select-none pointer-events-none"
        style={{ animation: "float-y 5s ease-in-out infinite 1.2s" }}>🍃</div>
      <div className="absolute bottom-32 right-12 text-3xl opacity-20 select-none pointer-events-none"
        style={{ animation: "float-y 3.5s ease-in-out infinite 0.6s" }}>🌸</div>

      {/* Footer sea wave */}
      <div className="absolute bottom-0 left-0 right-0 pointer-events-none overflow-hidden" style={{ height: 90 }}>
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="w-full h-full">
          <path d="M0,60 C360,15 720,90 1080,45 C1260,22 1380,68 1440,60 L1440,90 L0,90 Z"
            fill="hsl(176 79% 44% / 0.15)" />
          <path d="M0,75 C240,45 600,82 900,60 C1080,45 1320,75 1440,68 L1440,90 L0,90 Z"
            fill="hsl(176 79% 44% / 0.08)" />
        </svg>
      </div>

      {/* Title block */}
      <div
        className={`relative flex flex-col items-center gap-8 transition-all duration-700 ${
          in_ ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        {/* Brand */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-4" style={{ fontSize: "clamp(2rem, 6vw, 3rem)", lineHeight: 1 }}>
            <span className="font-bold uppercase inline-block"
              style={{ letterSpacing: "0.06em", color: "hsl(176 79% 44%)" }}>
              RunningHub
            </span>
            <span style={{ color: "hsl(28 30% 65%)", lineHeight: 1 }}>·</span>
            <h1 className="font-display font-extrabold m-0 inline-block text-foreground"
              style={{ letterSpacing: "0.04em", lineHeight: 1 }}>
              浮生记
            </h1>
          </div>

          {/* AC-style divider — leaf icon centered */}
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-16 rounded-full" style={{ background: "hsl(176 79% 44% / 0.4)" }} />
            <Icon name="icon-miles" size={20} bounce />
            <div className="h-0.5 w-16 rounded-full" style={{ background: "hsl(176 79% 44% / 0.4)" }} />
          </div>

          <p className="text-sm text-center mt-1 text-muted-foreground" style={{ minHeight: 22 }}>
            <Typewriter speed={55}>{TAGLINE}</Typewriter>
          </p>
        </div>

        {/* CTA buttons */}
        <div className="flex flex-col gap-3 w-full max-w-xs">
          {/* 主按钮 — 自定义绿色，最醒目 */}
          <button
            onClick={() => navigate("/game")}
            className="w-full h-14 rounded-full font-black text-base text-white transition-all active:translate-y-0.5"
            style={{
              background: "hsl(176 65% 42%)",
              border: "2px solid hsl(176 65% 35%)",
              boxShadow: "0 5px 0 hsl(176 65% 28%), 0 8px 20px hsl(176 65% 42% / 0.3)",
              letterSpacing: "0.04em",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "hsl(176 65% 46%)")}
            onMouseLeave={e => (e.currentTarget.style.background = "hsl(176 65% 42%)")}
          >
            {hasSave ? "继续冒险 →" : "开始冒险 →"}
          </button>

          {hasSave && (
            <Button type="default" size="large" block onClick={() => navigate("/game")}>
              加载存档
            </Button>
          )}

          {hasSave && (
            <Button
              type="dashed"
              size="middle"
              block
              onClick={() => {
                const allKeys = Object.keys(localStorage)
                allKeys.forEach(k => {
                  if (k.startsWith("rh-canvas") || k.startsWith("rh-studio") || k === "idle-card-save-v2") {
                    localStorage.removeItem(k)
                  }
                })
                navigate("/game")
              }}
            >
              重新开始
            </Button>
          )}
        </div>

        <div className="flex flex-col items-center gap-1 mt-1">
          <p className="text-[10px] text-muted-foreground">RunningHub AI 工作室模拟经营</p>
          <p className="text-[9px]" style={{ color: "hsl(176 40% 55%)" }}>感谢 RunningHub 支持</p>
        </div>
      </div>

      {/* Version badge */}
      <div className="absolute left-4 bottom-4 pointer-events-none">
        <span className="text-[11px] font-bold" style={{ letterSpacing: "0.1em", color: "hsl(176 55% 48%)" }}>
          VER: ALPHA 0.1
        </span>
      </div>
    </div>
  )
}
