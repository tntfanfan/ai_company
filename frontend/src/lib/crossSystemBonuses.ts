/**
 * 双向飞轮桥接层
 * 战场 ↔ 组织画布 跨系统加成计算
 *
 * 战场 → 画布: 挂机金币速率越高，画布声望产出加速
 * 画布 → 战场: 声望越高，战场挂机金币/经验倍率越强
 */

const IDLE_SAVE_KEY = "idle-card-save-v2"
const STUDIO_SAVE_KEY = "rh-studio-game-v1"

export interface CrossSystemStatus {
  // 战场 → 画布
  battleToCanvasBonus: number       // 额外声望倍率, e.g. 0.15 = +15%
  battleGoldRate: number            // 战场估算金币/s (用于显示)
  battleLevel: number               // 战场当前等级

  // 画布 → 战场
  canvasToBattleBonus: number       // 额外挂机收益倍率, e.g. 0.2 = +20%
  canvasPrestige: number            // 当前声望
  canvasDeptCount: number           // 活跃部门数

  // 合并状态
  synergyActive: boolean            // 两端都有内容才触发协同
}

/** 读取战场存档快照 */
function readIdleSave() {
  try {
    const raw = localStorage.getItem(IDLE_SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as {
      stageIndex?: number
      gold?: number
      level?: number
      speed?: number
    }
  } catch { return null }
}

/** 读取画布存档快照 */
function readStudioSave() {
  try {
    const raw = localStorage.getItem(STUDIO_SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as {
      prestige?: number
      activeTasks?: unknown[]
    }
  } catch { return null }
}

/** 读取画布布局快照（估算活跃部门数） */
function readCanvasLayout() {
  try {
    const raw = localStorage.getItem("rh-canvas-v4")
    if (!raw) return { deptCount: 0 }
    const s = JSON.parse(raw) as { nodes?: Array<{ data?: { memberIds?: string[]; isCEO?: boolean } }> }
    const activeDepts = (s.nodes ?? []).filter(
      (n) => !n.data?.isCEO && (n.data?.memberIds?.length ?? 0) > 0,
    ).length
    return { deptCount: activeDepts }
  } catch { return { deptCount: 0 } }
}

/**
 * 计算当前跨系统加成状态。
 * 轻量读取 localStorage，不产生副作用。
 */
export function calcCrossSystemStatus(): CrossSystemStatus {
  const idle = readIdleSave()
  const studio = readStudioSave()
  const canvas = readCanvasLayout()

  // ── 战场数据 ──────────────────────────────────────────
  const stageIndex = idle?.stageIndex ?? 0
  const battleLevel = idle?.level ?? 1
  // 估算金币/s: 每个 stage 约 2+(stage*0.8+i*0.4)
  const estimatedGoldRate = Math.round(2 + stageIndex * 0.9)

  // ── 战场 → 画布加成 ───────────────────────────────────
  // 公式: 每 5 金币/s 给 +3% 声望加速，上限 +60%
  const battleToCanvasBonus = Math.min(0.60, Math.floor(estimatedGoldRate / 5) * 0.03)

  // ── 画布数据 ──────────────────────────────────────────
  const prestige = studio?.prestige ?? 0
  const deptCount = canvas.deptCount

  // ── 画布 → 战场加成 ───────────────────────────────────
  // 公式: 每 500 声望给 +5% 挂机收益，上限 +80%
  const canvasToBattleBonus = Math.min(0.80, Math.floor(prestige / 500) * 0.05)

  const synergyActive = estimatedGoldRate > 0 && prestige > 0

  return {
    battleToCanvasBonus,
    battleGoldRate: estimatedGoldRate,
    battleLevel,
    canvasToBattleBonus,
    canvasPrestige: prestige,
    canvasDeptCount: deptCount,
    synergyActive,
  }
}

/** 格式化加成百分比显示，例如 0.15 → "+15%" */
export function fmtBonus(rate: number): string {
  if (rate <= 0) return "+0%"
  return `+${Math.round(rate * 100)}%`
}
