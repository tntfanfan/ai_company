export type RoomType =
  | "engineering"    // 技术部
  | "product"        // 产品部
  | "design"         // 设计部
  | "ai_lab"         // AI 研究院
  | "ops"            // 运营部
  | "marketing"      // 市场部
  | "rest"           // 休息室
  | "data_analysis"  // 数据分析部
  | "user_research"  // 用户研究所
  | "media_studio"   // 媒体工作室
  | "training"       // 培训教室
  | "open_lab"       // 开放实验室
  | "outdoor_pr"     // 户外宣传部 ★新

export interface DeptNodeData extends Record<string, unknown> {
  label: string
  memberIds: string[]
  color: string
  roomType: RoomType
  level?: number      // 1 | 2 | 3，默认 1
  isCEO?: boolean
  gridIndex?: number  // position index inside HQ grid
}

export const ROOM_DEFS: Record<RoomType, {
  label: string
  icon: string
  emoji: string
  desc: string
  color: string
  bgPattern: string
  specialty: string[]
  // which resources this room produces each tick
  produces: Partial<Record<ResourceType, number>>
}> = {
  engineering: {
    label: "技术部",
    icon: "🖥️",
    emoji: "⚙",
    desc: "底层架构 · API 开发",
    color: "#2563eb",
    bgPattern: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
    specialty: ["tech"],
    produces: { prestige: 0.83, compute: 0.4 },
  },
  product: {
    label: "产品部",
    icon: "📋",
    emoji: "◈",
    desc: "需求分析 · 功能规划",
    color: "#7c3aed",
    bgPattern: "linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)",
    specialty: ["learning", "service"],
    produces: { prestige: 0.6, creativity: 0.27 },
  },
  design: {
    label: "设计部",
    icon: "🎨",
    emoji: "✦",
    desc: "UI/UX · 视觉创作",
    color: "#db2777",
    bgPattern: "linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)",
    specialty: ["aesthetics"],
    produces: { prestige: 0.67, creativity: 0.5 },
  },
  ai_lab: {
    label: "AI 研究院",
    icon: "🤖",
    emoji: "◉",
    desc: "模型调研 · 前沿探索",
    color: "#d97706",
    bgPattern: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
    specialty: ["tech", "learning"],
    produces: { prestige: 1.2, compute: 0.67 },
  },
  ops: {
    label: "运营部",
    icon: "📢",
    emoji: "★",
    desc: "社区维护 · 用户增长",
    color: "#059669",
    bgPattern: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
    specialty: ["service", "fortune"],
    produces: { prestige: 0.53, funds: 0.33 },
  },
  marketing: {
    label: "市场部",
    icon: "📈",
    emoji: "⬡",
    desc: "品牌推广 · 内容营销",
    color: "#ea580c",
    bgPattern: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
    specialty: ["aesthetics", "fortune"],
    produces: { prestige: 0.47, funds: 0.6, creativity: 0.17 },
  },
  rest: {
    label: "休息室",
    icon: "☕",
    emoji: "♡",
    desc: "团队休息 · 体力恢复",
    color: "#64748b",
    bgPattern: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
    specialty: ["stamina"],
    produces: {},
  },
  data_analysis: {
    label: "数据分析部",
    icon: "📊",
    emoji: "∑",
    desc: "数据洞察 · 决策支撑",
    color: "#0891b2",
    bgPattern: "linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)",
    specialty: ["tech", "learning"],
    produces: { prestige: 0.73, compute: 0.27, funds: 0.17 },
  },
  user_research: {
    label: "用户研究所",
    icon: "👥",
    emoji: "◎",
    desc: "用户访谈 · 需求挖掘",
    color: "#7c3aed",
    bgPattern: "linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%)",
    specialty: ["service", "learning"],
    produces: { prestige: 0.63, creativity: 0.33 },
  },
  media_studio: {
    label: "媒体工作室",
    icon: "🎬",
    emoji: "▶",
    desc: "内容创作 · 视频直播",
    color: "#e11d48",
    bgPattern: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)",
    specialty: ["aesthetics", "fortune"],
    produces: { prestige: 0.93, creativity: 0.4, funds: 0.27 },
  },
  training: {
    label: "培训教室",
    icon: "📚",
    emoji: "◆",
    desc: "内部培训 · 属性加速",
    color: "#16a34a",
    bgPattern: "linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)",
    specialty: ["learning"],
    produces: { prestige: 0.17, creativity: 0.1 },
  },
  open_lab: {
    label: "开放实验室",
    icon: "🔬",
    emoji: "✸",
    desc: "尖端研究 · 仅限精英",
    color: "#9333ea",
    bgPattern: "linear-gradient(135deg, #faf5ff 0%, #e9d5ff 100%)",
    specialty: ["tech", "learning", "fortune"],
    produces: { prestige: 1.5, compute: 1, creativity: 0.67 },
  },
  outdoor_pr: {
    label: "户外宣传部",
    icon: "📣",
    emoji: "◈",
    desc: "线下推广 · 品牌落地",
    color: "#f97316",
    bgPattern: "linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)",
    specialty: ["service", "fortune"],
    produces: { prestige: 1.2, funds: 0.9, creativity: 0.4 },
  },
}

export const DEPT_COLORS: Record<RoomType, string> = Object.fromEntries(
  Object.entries(ROOM_DEFS).map(([k, v]) => [k, v.color])
) as Record<RoomType, string>

export const DEPT_COLOR_LIST = Object.values(DEPT_COLORS)

// ── Resource system ────────────────────────────────────────
export type ResourceType = "prestige" | "compute" | "funds" | "creativity"

export const RESOURCE_DEFS: Record<ResourceType, {
  label: string
  icon: string
  color: string
  desc: string
}> = {
  prestige:   { label: "声望",  icon: "⭐", color: "#d97706", desc: "品牌影响力，部门产出" },
  compute:    { label: "算力",  icon: "⚡", color: "#2563eb", desc: "AI 算力，技术部门产出" },
  funds:      { label: "资金",  icon: "💰", color: "#059669", desc: "运营收入 + 战场金币" },
  creativity: { label: "创意值", icon: "💡", color: "#db2777", desc: "设计创新，创意部门产出" },
}

// ── HQ level system ───────────────────────────────────────
export const HQ_LEVELS = [
  { level: 1, slots: 6,  upgradeCost: null },
  { level: 2, slots: 12, upgradeCost: { prestige: 500,   compute: 50,   funds: 200,  creativity: 30  } },
  { level: 3, slots: 20, upgradeCost: { prestige: 2000,  compute: 200,  funds: 800,  creativity: 120 } },
  { level: 4, slots: 36, upgradeCost: { prestige: 6000,  compute: 600,  funds: 3000, creativity: 400 } },
  { level: 5, slots: 64, upgradeCost: { prestige: 20000, compute: 2000, funds: 10000,creativity: 1500} },
] as const

export function hqSlotsForLevel(level: number): number {
  return HQ_LEVELS.find((l) => l.level === level)?.slots ?? 6
}

export function hqUpgradeCost(currentLevel: number): Record<ResourceType, number> | null {
  const next = HQ_LEVELS.find((l) => l.level === currentLevel + 1)
  return next?.upgradeCost ?? null
}

// ── Adjacency buff system ─────────────────────────────────
export interface AdjBuffDef {
  id: string
  name: string
  icon: string
  desc: string
  effect: string
  // which resource rate gets multiplied (1.0 = no bonus, 1.15 = +15%)
  outputMult: Partial<Record<ResourceType, number>>
  // both rooms must be one of these types (order doesn't matter)
  roomPair: [RoomType, RoomType]
}

export const ADJ_BUFF_DEFS: AdjBuffDef[] = [
  {
    id: "design_product",
    name: "创意共鸣",
    icon: "✦",
    desc: "设计部 × 产品部",
    effect: "创意值 +20%, 声望 +10%",
    outputMult: { creativity: 1.2, prestige: 1.1 },
    roomPair: ["design", "product"],
  },
  {
    id: "engineering_ai_lab",
    name: "算力突破",
    icon: "⚡",
    desc: "技术部 × AI 研究院",
    effect: "算力 +25%, 声望 +15%",
    outputMult: { compute: 1.25, prestige: 1.15 },
    roomPair: ["engineering", "ai_lab"],
  },
  {
    id: "ops_marketing",
    name: "增长飞轮",
    icon: "🚀",
    desc: "运营部 × 市场部",
    effect: "资金 +20%, 声望 +12%",
    outputMult: { funds: 1.2, prestige: 1.12 },
    roomPair: ["ops", "marketing"],
  },
  {
    id: "design_media_studio",
    name: "内容爆发",
    icon: "🎬",
    desc: "设计部 × 媒体工作室",
    effect: "创意值 +25%, 资金 +10%",
    outputMult: { creativity: 1.25, funds: 1.1 },
    roomPair: ["design", "media_studio"],
  },
  {
    id: "ai_lab_open_lab",
    name: "前沿突破",
    icon: "🔬",
    desc: "AI 研究院 × 开放实验室",
    effect: "算力 +30%, 声望 +20%",
    outputMult: { compute: 1.3, prestige: 1.2 },
    roomPair: ["ai_lab", "open_lab"],
  },
  {
    id: "product_user_research",
    name: "用户洞察",
    icon: "👥",
    desc: "产品部 × 用户研究所",
    effect: "声望 +18%, 创意值 +12%",
    outputMult: { prestige: 1.18, creativity: 1.12 },
    roomPair: ["product", "user_research"],
  },
  {
    id: "training_any",
    name: "全员培训",
    icon: "📚",
    desc: "培训教室 × 任意部门",
    effect: "相邻部门产出 +10%",
    outputMult: { prestige: 1.1, compute: 1.1, funds: 1.1, creativity: 1.1 },
    roomPair: ["training", "engineering"], // handled specially in calcAdjBuffs
  },
  {
    id: "data_analysis_product",
    name: "数据驱动",
    icon: "∑",
    desc: "数据分析部 × 产品部",
    effect: "声望 +15%, 资金 +8%",
    outputMult: { prestige: 1.15, funds: 1.08 },
    roomPair: ["data_analysis", "product"],
  },
  {
    id: "engineering_data_analysis",
    name: "技术洞察",
    icon: "📊",
    desc: "技术部 × 数据分析部",
    effect: "算力 +15%, 声望 +10%",
    outputMult: { compute: 1.15, prestige: 1.1 },
    roomPair: ["engineering", "data_analysis"],
  },
  {
    id: "rest_any",
    name: "充能恢复",
    icon: "☕",
    desc: "休息室 × 任意部门",
    effect: "相邻部门体力恢复 +50%",
    outputMult: {},
    roomPair: ["rest", "engineering"], // handled specially
  },
]

// Check which adj buffs are active given a list of adjacent room-type pairs
export function calcAdjBuffs(
  adjPairs: Array<{ nodeIdA: string; nodeIdB: string; typeA: RoomType; typeB: RoomType }>
): Array<AdjBuffDef & { nodeIdA: string; nodeIdB: string }> {
  const results: Array<AdjBuffDef & { nodeIdA: string; nodeIdB: string }> = []
  const seen = new Set<string>()
  for (const pair of adjPairs) {
    for (const def of ADJ_BUFF_DEFS) {
      const key = `${def.id}-${pair.nodeIdA}-${pair.nodeIdB}`
      if (seen.has(key)) continue
      // training and rest match any adjacent dept
      if (def.id === "training_any") {
        if (pair.typeA === "training" || pair.typeB === "training") {
          seen.add(key)
          results.push({ ...def, nodeIdA: pair.nodeIdA, nodeIdB: pair.nodeIdB })
        }
        continue
      }
      if (def.id === "rest_any") {
        if (pair.typeA === "rest" || pair.typeB === "rest") {
          seen.add(key)
          results.push({ ...def, nodeIdA: pair.nodeIdA, nodeIdB: pair.nodeIdB })
        }
        continue
      }
      const [r1, r2] = def.roomPair
      if (
        (pair.typeA === r1 && pair.typeB === r2) ||
        (pair.typeA === r2 && pair.typeB === r1)
      ) {
        seen.add(key)
        results.push({ ...def, nodeIdA: pair.nodeIdA, nodeIdB: pair.nodeIdB })
      }
    }
  }
  return results
}

export interface BuffResult {
  id: string
  name: string
  description: string
  effect: string
  icon: string
  sourceNodeIds: string[]
}

export const CANVAS_SAVE_KEY = "rh-canvas-v14"
