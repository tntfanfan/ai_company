// 人物属性 — 新五维系统
// 体力/技术/创意/服务/学习，最大值 1000，初始 10~50

export interface CharStats {
  stamina:    number  // 体力   — 工作耐力，耗尽后产出-50%
  tech:       number  // 技术   — 技术部/AI研究院/数据分析/开放实验室产出加成
  creativity: number  // 创意   — 设计部/媒体工作室/市场部产出加成
  service:    number  // 服务   — 运营部/用户研究所/产品部产出加成
  learning:   number  // 学习   — 在培训教室成长速度加成；在任意部门增长最慢
}

export const STAT_MAX = 1000

export interface CharProfile {
  id: string
  name: string
  title: string
  bio: string
  stats: CharStats
  specialty: string[]  // 擅长部门类型（专长部门工作能力增长更快）
}

// 部门 → 主要关联能力
export const ROOM_PRIMARY_STAT: Record<string, keyof CharStats | null> = {
  engineering:   "tech",
  ai_lab:        "tech",
  data_analysis: "tech",
  open_lab:      "tech",
  design:        "creativity",
  media_studio:  "creativity",
  marketing:     "creativity",
  ops:           "service",
  user_research: "service",
  product:       "service",
  training:      "learning",
  rest:          null,
  outdoor_pr:    "service",  // 户外宣传部：服务能力驱动
}

// 计算角色在某部门的产出倍率（基于对应属性值）
// ability 0→1.0x  500→1.5x  1000→2.0x
export function abilityMult(statValue: number): number {
  return 1 + (statValue / STAT_MAX)
}

// 计算每秒能力 XP 增长（乘以 1/10 后累加）
// 每个项目周期（约20秒）约获得 1-2 点属性
export function calcStatGrowth(statKey: keyof CharStats, roomType: string, isSpecialty: boolean): number {
  if (statKey === "stamina") return 0
  const primaryStat = ROOM_PRIMARY_STAT[roomType]
  if (roomType === "training") return 60   // 培训教室: 每周期 +2 点（快）
  if (primaryStat === statKey) {
    return isSpecialty ? 50 : 25           // 专长匹配: 每周期 +1 点；非专长: 每2周期 +1 点
  }
  return 0
}

export const CHAR_PROFILES: Record<string, CharProfile> = {
  "t8-star": {
    id: "t8-star",
    name: "T8-STAR",
    title: "AI 领域领航者",
    bio: "战略眼光极强，从不满足于现状，总在突破 AI 的边界。",
    stats: { stamina: 100, tech: 50, creativity: 35, service: 40, learning: 45 },
    specialty: ["ai_lab", "engineering"],
  },
  "wen-zong": {
    id: "wen-zong",
    name: "温总",
    title: "运营全局把控者",
    bio: "深谙组织运营之道，调度资源信手拈来，团队稳定性的基石。",
    stats: { stamina: 100, tech: 30, creativity: 25, service: 50, learning: 35 },
    specialty: ["ops", "product"],
  },
  "smile": {
    id: "smile",
    name: "Smile",
    title: "社区温度维护者",
    bio: "永远乐观，笑容有感染力，擅长凝聚团队，触发相性加成的关键人物。",
    stats: { stamina: 100, tech: 20, creativity: 35, service: 48, learning: 40 },
    specialty: ["ops", "user_research"],
  },
  "penguin": {
    id: "penguin",
    name: "企鹅",
    title: "系统稳定守护者",
    bio: "沉默可靠，处理高并发毫不慌张，是团队的稳定器。",
    stats: { stamina: 100, tech: 45, creativity: 15, service: 30, learning: 30 },
    specialty: ["engineering", "data_analysis"],
  },
  "nana": {
    id: "nana",
    name: "NANA",
    title: "创意审美先锋",
    bio: "对视觉语言极度敏感，生成的图像总让人眼前一亮，是图像室的灵魂人物。",
    stats: { stamina: 100, tech: 25, creativity: 50, service: 20, learning: 45 },
    specialty: ["design", "media_studio"],
  },
  "cross-fish": {
    id: "cross-fish",
    name: "十字鱼",
    title: "节点图连接专家",
    bio: "思维逻辑清晰，擅长复杂工作流拼接，节点图一眼便知哪里断了链。",
    stats: { stamina: 100, tech: 48, creativity: 20, service: 18, learning: 38 },
    specialty: ["engineering", "ai_lab"],
  },
  "prompt-novice": {
    id: "prompt-novice",
    name: "Prompt 见习生",
    title: "Prompt 初学者",
    bio: "刚入门 AI 生图，热情满满，成长空间巨大。",
    stats: { stamina: 100, tech: 15, creativity: 25, service: 18, learning: 50 },
    specialty: ["design", "training"],
  },
  "pixel-archer": {
    id: "pixel-archer",
    name: "像素学徒",
    title: "像素艺术探索者",
    bio: "对低分辨率美学着迷，专注于像素风格的 AI 出图研究。",
    stats: { stamina: 100, tech: 18, creativity: 38, service: 15, learning: 40 },
    specialty: ["design", "media_studio"],
  },
  "sketch-smith": {
    id: "sketch-smith",
    name: "草图工匠",
    title: "手绘转 AI 专家",
    bio: "擅长把手稿转换成 AI 可识别的高质量提示词，连接人类创意与机器生成的桥梁。",
    stats: { stamina: 100, tech: 22, creativity: 40, service: 28, learning: 35 },
    specialty: ["design", "product"],
  },
  "workflow-craft": {
    id: "workflow-craft",
    name: "工作流匠人",
    title: "ComfyUI 老司机",
    bio: "摸索出一套高效的工作流搭建方法论，节点组合随心所欲。",
    stats: { stamina: 100, tech: 42, creativity: 22, service: 20, learning: 32 },
    specialty: ["engineering", "ai_lab"],
  },
  "lora-tuner": {
    id: "lora-tuner",
    name: "Lora 调音师",
    title: "模型微调专家",
    bio: "精通 LoRA 训练，擅长为团队提供定制化模型支持，是炼丹的灵魂。",
    stats: { stamina: 100, tech: 38, creativity: 30, service: 28, learning: 42 },
    specialty: ["ai_lab", "training"],
  },
  "agent-smith": {
    id: "agent-smith",
    name: "Agent 锻造师",
    title: "AI Agent 铸造大师",
    bio: "能把多个 AI 能力焊接成一个自动化 Agent，是工作室最强的工程化力量。",
    stats: { stamina: 100, tech: 50, creativity: 18, service: 28, learning: 38 },
    specialty: ["ai_lab", "open_lab"],
  },
}

export const STAT_LABELS: Record<keyof CharStats, { label: string; icon: string; color: string }> = {
  stamina:    { label: "体力",  icon: "💪", color: "hsl(352 72% 52%)" },
  tech:       { label: "技术",  icon: "⚙",  color: "hsl(217 82% 55%)" },
  creativity: { label: "创意",  icon: "✦",  color: "hsl(280 70% 58%)" },
  service:    { label: "服务",  icon: "🤝", color: "hsl(142 55% 45%)" },
  learning:   { label: "学习",  icon: "📚", color: "hsl(185 65% 45%)" },
}

// 旧接口兼容（calcRoomOutput 仍在 useOrgCanvas tick 里用到）
export function calcRoomOutput(memberIds: string[], roomType: string): number {
  if (memberIds.length === 0) return 0
  return memberIds.length * 1.0  // simplified, real output via canvasTypes produces
}

export const ROOM_BASE_RATE: Record<string, number> = {}
