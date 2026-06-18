// 随机事件系统 — 开罗游戏的灵魂
// 每 30-90 秒触发一条，正面/负面各半，文案结合 RunningHub 真实梗

export type EventType = "positive" | "negative" | "neutral" | "milestone"

export interface GameEvent {
  id: string
  type: EventType
  title: string
  body: string
  emoji: string
  prestigeEffect: number   // 正数=加声望，负数=扣声望
  staminaEffect?: number   // 影响所有成员体力 (0-100 scale)
  duration: number         // ms 显示时长
}

// 和当前画布状态相关的动态事件工厂
export function rollRandomEvent(ctx: {
  prestige: number
  activeDeptCount: number
  totalMembers: number
  buffCount: number
  completedProjectCount: number
}): GameEvent | null {
  const rand = Math.random()
  const pool = buildEventPool(ctx)
  if (pool.length === 0) return null
  const idx = Math.floor(Math.random() * pool.length)
  const template = pool[idx]
  return {
    ...template,
    id: `evt-${Date.now()}-${Math.floor(rand * 9999)}`,
    duration: 5000,
  }
}

type EventTemplate = Omit<GameEvent, "id" | "duration">

function buildEventPool(ctx: {
  prestige: number
  activeDeptCount: number
  totalMembers: number
  buffCount: number
  completedProjectCount: number
}): EventTemplate[] {
  const pool: EventTemplate[] = [...BASE_EVENTS]

  // Context-aware extra events
  if (ctx.buffCount >= 3) pool.push(...HIGH_SYNERGY_EVENTS)
  if (ctx.completedProjectCount >= 5) pool.push(...VETERAN_EVENTS)
  if (ctx.prestige >= 1000) pool.push(...FAMOUS_EVENTS)
  if (ctx.totalMembers >= 8) pool.push(...BIG_TEAM_EVENTS)

  return pool
}

const BASE_EVENTS: EventTemplate[] = [
  // ── 正面事件 ──────────────────────────────────────────
  {
    type: "positive",
    title: "灵感爆发！",
    body: "团队昨晚讨论到深夜，今天产出翻倍！",
    emoji: "💡",
    prestigeEffect: 80,
  },
  {
    type: "positive",
    title: "Sora 发布新版本",
    body: "业界震动，AI 研究院斗志高昂，主动加班！",
    emoji: "🚀",
    prestigeEffect: 150,
    staminaEffect: -5,
  },
  {
    type: "positive",
    title: "开源模型突破",
    body: "Llama 新版发布，技术部立刻 PR 接入，效率+20%！",
    emoji: "⚡",
    prestigeEffect: 120,
  },
  {
    type: "positive",
    title: "社区爆款帖子",
    body: "运营部发的一条内容意外上了热搜！",
    emoji: "🔥",
    prestigeEffect: 200,
  },
  {
    type: "positive",
    title: "用户自发安利",
    body: "一位 KOL 主动推荐了咱们的 AI 应用，声望涌入！",
    emoji: "📣",
    prestigeEffect: 180,
  },
  {
    type: "positive",
    title: "DeepSeek 开源冲击",
    body: "全球 AI 圈震动，工作室正好专注这个方向，声望大涨！",
    emoji: "🌊",
    prestigeEffect: 250,
  },
  {
    type: "positive",
    title: "ComfyUI 新版特性",
    body: "技术部第一时间适配，被官方 GitHub 点了赞！",
    emoji: "✅",
    prestigeEffect: 130,
  },
  {
    type: "positive",
    title: "AI 绘图出圈",
    body: "设计部的作品被大号转发，涨粉 10 万！",
    emoji: "🎨",
    prestigeEffect: 160,
  },
  {
    type: "positive",
    title: "大厂来拜访",
    body: "某大厂团队参观工作室，双方聊得很投机！",
    emoji: "🤝",
    prestigeEffect: 300,
  },
  {
    type: "positive",
    title: "被行业报告引用",
    body: "工作室的 AI 应用被年度报告列为典型案例！",
    emoji: "📋",
    prestigeEffect: 220,
  },
  {
    type: "positive",
    title: "员工自发学习",
    body: "大家下班后主动研究新模型，学习力集体提升！",
    emoji: "📚",
    prestigeEffect: 60,
    staminaEffect: 5,
  },
  // ── 负面事件 ──────────────────────────────────────────
  {
    type: "negative",
    title: "服务器故障",
    body: "GPU 集群掉了 3 小时，项目进度延误……",
    emoji: "💥",
    prestigeEffect: -80,
  },
  {
    type: "negative",
    title: "竞品突然发布",
    body: "对面刚发了相似功能，市场部压力山大。",
    emoji: "😰",
    prestigeEffect: -60,
  },
  {
    type: "negative",
    title: "爆显存了！",
    body: "技术部同学跑模型把 VRAM 全占满，大家只能等……",
    emoji: "🖥️",
    prestigeEffect: -40,
    staminaEffect: -10,
  },
  {
    type: "negative",
    title: "提示词踩雷",
    body: "生成的内容被审核拦截，运营部被迫下架帖子。",
    emoji: "🚫",
    prestigeEffect: -50,
  },
  {
    type: "negative",
    title: "API 涨价通知",
    body: "主要依赖的接口突然涨价，预算吃紧！",
    emoji: "💸",
    prestigeEffect: -70,
  },
  {
    type: "negative",
    title: "熬夜过度",
    body: "连续加班，全员体力告急，需要好好休息！",
    emoji: "😴",
    prestigeEffect: -30,
    staminaEffect: -20,
  },
  {
    type: "negative",
    title: "炼丹失败了",
    body: "LoRA 训练跑崩了，辛苦三天的成果……白费。",
    emoji: "💀",
    prestigeEffect: -100,
  },
  {
    type: "negative",
    title: "PR 被拒绝",
    body: "技术部辛苦写的代码被 review 打回，重新来过。",
    emoji: "❌",
    prestigeEffect: -40,
    staminaEffect: -8,
  },
  // ── 中性/趣味事件 ─────────────────────────────────────
  {
    type: "neutral",
    title: "下午茶福利",
    body: "温总请大家喝奶茶，全员体力恢复！",
    emoji: "🧋",
    prestigeEffect: 20,
    staminaEffect: 15,
  },
  {
    type: "neutral",
    title: "圈内争论激烈",
    body: "「AI 会取代程序员吗」话题又上热搜，办公室热议……",
    emoji: "🗣️",
    prestigeEffect: 30,
  },
  {
    type: "neutral",
    title: "T8-STAR 发了长文",
    body: "大佬在朋友圈发了一篇 AI 观察，引发大量讨论。",
    emoji: "✍️",
    prestigeEffect: 100,
  },
  {
    type: "neutral",
    title: "AGI 又近了?",
    body: "OpenAI 发了神秘推文，全体员工去猜测含义……",
    emoji: "🔮",
    prestigeEffect: 0,
    staminaEffect: -5,
  },
]

const HIGH_SYNERGY_EVENTS: EventTemplate[] = [
  {
    type: "positive",
    title: "相性共鸣爆发",
    body: "多个部门同时协作，触发了罕见的全局共鸣！",
    emoji: "✨",
    prestigeEffect: 400,
  },
]

const VETERAN_EVENTS: EventTemplate[] = [
  {
    type: "positive",
    title: "老司机效应",
    body: "完成项目多了，团队默契度大幅提升，产出加速！",
    emoji: "🏅",
    prestigeEffect: 200,
  },
]

const FAMOUS_EVENTS: EventTemplate[] = [
  {
    type: "positive",
    title: "声名大噪",
    body: "工作室已是业内知名，合作邀约不断涌来！",
    emoji: "🌟",
    prestigeEffect: 500,
  },
  {
    type: "negative",
    title: "质疑声音出现",
    body: "知名度高了，批评也来了。要用作品说话！",
    emoji: "🎯",
    prestigeEffect: -150,
  },
]

const BIG_TEAM_EVENTS: EventTemplate[] = [
  {
    type: "positive",
    title: "大团队协同",
    body: "人多力量大！成员之间形成了有机协作网络。",
    emoji: "🤝",
    prestigeEffect: 300,
  },
  {
    type: "negative",
    title: "沟通成本上升",
    body: "人越来越多，开会开到崩溃，效率有所下降。",
    emoji: "📅",
    prestigeEffect: -80,
    staminaEffect: -12,
  },
]
