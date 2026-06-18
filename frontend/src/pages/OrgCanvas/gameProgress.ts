import { useMemo } from "react"
import { STAGES, CHAPTER_TITLES } from "@/lib/gameData"

interface MiniGameState {
  stageIndex: number
  gold: number
  gem: number
  exp: number
  level: number
}

export function useGameProgress(): MiniGameState | null {
  return useMemo(() => {
    try {
      const raw = localStorage.getItem("idle-card-save-v2")
      if (!raw) return null
      return JSON.parse(raw) as MiniGameState
    } catch {
      return null
    }
  }, [])
}

export function getStage(index: number) {
  return STAGES[Math.min(index, STAGES.length - 1)]
}

export function getChapterTitle(chapter: number) {
  return CHAPTER_TITLES[chapter - 1] ?? `第 ${chapter} 章`
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`
  return Math.floor(n).toLocaleString("en-US")
}

export { fmt }
