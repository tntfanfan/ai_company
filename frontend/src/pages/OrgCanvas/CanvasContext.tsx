import { createContext, useContext } from "react"
import type { ActiveProject } from "./projectSystem"
import type { AdjBuffDef } from "./canvasTypes"

export interface CanvasGameContext {
  activeProjects: Record<string, ActiveProject>
  stamina: Record<string, number>
  charBonus: Record<string, Record<string, number>>
  startProject: (nodeId: string) => void
  upgradeDept: (nodeId: string) => void
  deptProjectCounts: Record<string, number>
  prestige: number
  adjBuffs: Array<AdjBuffDef & { nodeIdA: string; nodeIdB: string }>
}

export const CanvasCtx = createContext<CanvasGameContext>({
  activeProjects: {},
  stamina: {},
  charBonus: {},
  startProject: () => undefined,
  upgradeDept: () => undefined,
  deptProjectCounts: {},
  prestige: 0,
  adjBuffs: [],
})

export function useCanvasGame() {
  return useContext(CanvasCtx)
}
