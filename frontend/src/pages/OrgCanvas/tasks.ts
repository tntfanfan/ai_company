import type { Node, Edge } from "@xyflow/react"
import type { DeptNodeData } from "./canvasTypes"
import type { BuffResult } from "./canvasTypes"

export interface TaskDef {
  id: string
  name: string
  desc: string
  icon: string
  category: "人员" | "连线" | "相性" | "声望"
  targetFn: (state: TaskCheckState) => { progress: number; target: number }
  rewardPrestige: number
}

export interface ActiveTask {
  defId: string
  progress: number
  target: number
  completed: boolean
  completedAt: number | null
}

export interface TaskCheckState {
  nodes: Node<DeptNodeData>[]
  edges: Edge[]
  buffs: BuffResult[]
  prestige: number
  totalMembers: number   // total unique members placed
  totalNodes: number     // total non-CEO nodes
}

export const TASK_DEFS: TaskDef[] = [
  // ── 人员类 ─────────────────────────────────────────────
  {
    id: "t-member-1",
    name: "招募入职",
    desc: "在画布上放置 2 名成员",
    icon: "👤",
    category: "人员",
    targetFn: (s) => ({ progress: Math.min(s.totalMembers, 2), target: 2 }),
    rewardPrestige: 30,
  },
  {
    id: "t-member-3",
    name: "小团队",
    desc: "某部门放入 3 名成员",
    icon: "👥",
    category: "人员",
    targetFn: (s) => {
      const max = Math.max(0, ...s.nodes.map((n) => (n.data.isCEO ? 0 : n.data.memberIds.length)))
      return { progress: Math.min(max, 3), target: 3 }
    },
    rewardPrestige: 60,
  },
  {
    id: "t-member-5",
    name: "满编作战",
    desc: "任意部门达到 5 人满员",
    icon: "🏆",
    category: "人员",
    targetFn: (s) => {
      const has5 = s.nodes.some((n) => !n.data.isCEO && n.data.memberIds.length >= 5)
      return { progress: has5 ? 1 : 0, target: 1 }
    },
    rewardPrestige: 120,
  },
  {
    id: "t-member-spread",
    name: "分工明确",
    desc: "让 3 个部门都至少有 1 名成员",
    icon: "📋",
    category: "人员",
    targetFn: (s) => {
      const filled = s.nodes.filter((n) => !n.data.isCEO && n.data.memberIds.length >= 1).length
      return { progress: Math.min(filled, 3), target: 3 }
    },
    rewardPrestige: 80,
  },
  {
    id: "t-all-members",
    name: "全员出动",
    desc: "把所有已收集成员都安排到部门中",
    icon: "✅",
    category: "人员",
    targetFn: (s) => {
      const placed = new Set(s.nodes.flatMap((n) => n.data.memberIds)).size
      return { progress: placed, target: Math.max(placed, 6) }
    },
    rewardPrestige: 200,
  },

  // ── 连线类 ─────────────────────────────────────────────
  {
    id: "t-edge-1",
    name: "建立连接",
    desc: "在两个部门之间建立能量连线",
    icon: "⚡",
    category: "连线",
    targetFn: (s) => ({ progress: Math.min(s.edges.length, 1), target: 1 }),
    rewardPrestige: 25,
  },
  {
    id: "t-edge-3",
    name: "能量网络",
    desc: "建立 3 条能量连线",
    icon: "🔗",
    category: "连线",
    targetFn: (s) => ({ progress: Math.min(s.edges.length, 3), target: 3 }),
    rewardPrestige: 75,
  },
  {
    id: "t-ceo-connect",
    name: "垂直管理",
    desc: "总经理室直接连接至少 2 个部门",
    icon: "👑",
    category: "连线",
    targetFn: (s) => {
      const ceoEdges = s.edges.filter((e) => e.source === "ceo-office" || e.target === "ceo-office").length
      return { progress: Math.min(ceoEdges, 2), target: 2 }
    },
    rewardPrestige: 100,
  },
  {
    id: "t-all-connected",
    name: "全员联网",
    desc: "所有有成员的部门都连入能量网络",
    icon: "🌐",
    category: "连线",
    targetFn: (s) => {
      const activeNodes = s.nodes.filter((n) => !n.data.isCEO && n.data.memberIds.length > 0)
      if (activeNodes.length === 0) return { progress: 0, target: 1 }
      const connectedIds = new Set(s.edges.flatMap((e) => [e.source, e.target]))
      const connected = activeNodes.filter((n) => connectedIds.has(n.id)).length
      return { progress: connected, target: activeNodes.length }
    },
    rewardPrestige: 150,
  },

  // ── 相性类 ─────────────────────────────────────────────
  {
    id: "t-buff-1",
    name: "初现相性",
    desc: "激活第 1 个相性 Buff",
    icon: "✨",
    category: "相性",
    targetFn: (s) => ({ progress: Math.min(s.buffs.length, 1), target: 1 }),
    rewardPrestige: 50,
  },
  {
    id: "t-buff-3",
    name: "三重共鸣",
    desc: "同时激活 3 个相性 Buff",
    icon: "💥",
    category: "相性",
    targetFn: (s) => ({ progress: Math.min(s.buffs.length, 3), target: 3 }),
    rewardPrestige: 150,
  },
  {
    id: "t-founder",
    name: "创始人链路",
    desc: "让 T8-STAR 和温总所在部门连上线",
    icon: "🤝",
    category: "相性",
    targetFn: (s) => {
      const has = s.buffs.some((b) => b.name === "创始人链路")
      return { progress: has ? 1 : 0, target: 1 }
    },
    rewardPrestige: 200,
  },
  {
    id: "t-fullteam",
    name: "精锐满编",
    desc: "激活「满编冲锋」相性",
    icon: "🎖️",
    category: "相性",
    targetFn: (s) => {
      const has = s.buffs.some((b) => b.name === "满编冲锋")
      return { progress: has ? 1 : 0, target: 1 }
    },
    rewardPrestige: 120,
  },
  {
    id: "t-buff-5",
    name: "五星协同",
    desc: "同时激活 5 个相性 Buff",
    icon: "🌟",
    category: "相性",
    targetFn: (s) => ({ progress: Math.min(s.buffs.length, 5), target: 5 }),
    rewardPrestige: 300,
  },

  // ── 声望类 ─────────────────────────────────────────────
  {
    id: "t-prestige-100",
    name: "初出茅庐",
    desc: "工作室声望达到 100",
    icon: "📈",
    category: "声望",
    targetFn: (s) => ({ progress: Math.min(s.prestige, 100), target: 100 }),
    rewardPrestige: 20,
  },
  {
    id: "t-prestige-500",
    name: "小有名气",
    desc: "工作室声望达到 500",
    icon: "⭐",
    category: "声望",
    targetFn: (s) => ({ progress: Math.min(s.prestige, 500), target: 500 }),
    rewardPrestige: 50,
  },
  {
    id: "t-prestige-2000",
    name: "业界认可",
    desc: "工作室声望达到 2000",
    icon: "🏅",
    category: "声望",
    targetFn: (s) => ({ progress: Math.min(s.prestige, 2000), target: 2000 }),
    rewardPrestige: 100,
  },
  {
    id: "t-dept-2",
    name: "双部门运营",
    desc: "同时运营 2 个部门（含成员）",
    icon: "🏢",
    category: "人员",
    targetFn: (s) => {
      const active = s.nodes.filter((n) => !n.data.isCEO && n.data.memberIds.length > 0).length
      return { progress: Math.min(active, 2), target: 2 }
    },
    rewardPrestige: 60,
  },
]

export const STUDIO_SAVE_KEY = "rh-studio-game-v1"

export interface StudioSave {
  prestige: number
  activeTasks: ActiveTask[]
  completedTaskIds: string[]
  lastTickAt: number
}

export function makeDefaultStudio(): StudioSave {
  return {
    prestige: 0,
    activeTasks: pickInitialTasks(),
    completedTaskIds: [],
    lastTickAt: Date.now(),
  }
}

function pickInitialTasks(): ActiveTask[] {
  const easy = ["t-member-1", "t-edge-1", "t-buff-1"]
  return easy.map((id) => ({ defId: id, progress: 0, target: 1, completed: false, completedAt: null }))
}

export function pickNextTask(completedIds: string[], currentIds: string[]): string | null {
  const available = TASK_DEFS.filter(
    (d) => !completedIds.includes(d.id) && !currentIds.includes(d.id),
  )
  if (available.length === 0) return null
  const idx = Math.floor(Math.random() * Math.min(available.length, 4))
  return available[idx].id
}
