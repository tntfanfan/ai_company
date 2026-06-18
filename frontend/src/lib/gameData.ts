import type { CardDef, StageDef } from "@/types/game"

// RunningHub 历险记 卡池
export const CARD_POOL: CardDef[] = [
  { id: "t8-star",        name: "T8-STAR",       role: "Agent 训师",   symbol: "T8", rarity: "UR",  hue: 35,  atk: 95, hp: 380 },
  { id: "wen-zong",       name: "温总",            role: "调度师",       symbol: "温", rarity: "UR",  hue: 220, atk: 42, hp: 620 },
  { id: "smile",          name: "Smile",          role: "炼丹师",       symbol: ":)", rarity: "SSR", hue: 50,  atk: 28, hp: 320 },
  { id: "penguin",        name: "企鹅",            role: "工作流师",     symbol: "企", rarity: "SSR", hue: 200, atk: 32, hp: 540 },
  { id: "nana",           name: "NANA",           role: "提示词师",     symbol: "Na", rarity: "SSR", hue: 320, atk: 82, hp: 220 },
  { id: "cross-fish",     name: "十字鱼",          role: "节点匠",       symbol: "十", rarity: "SSR", hue: 195, atk: 86, hp: 200 },
  { id: "prompt-novice",  name: "Prompt 见习生",   role: "提示词师",     symbol: "P",  rarity: "R",   hue: 280, atk: 38, hp: 160 },
  { id: "pixel-archer",   name: "像素学徒",         role: "节点匠",       symbol: "像", rarity: "R",   hue: 240, atk: 44, hp: 170 },
  { id: "sketch-smith",   name: "草图工匠",         role: "工作流师",     symbol: "草", rarity: "R",   hue: 30,  atk: 40, hp: 260 },
  { id: "workflow-craft", name: "工作流匠人",        role: "工作流师",     symbol: "流", rarity: "SR",  hue: 260, atk: 60, hp: 200 },
  { id: "lora-tuner",     name: "Lora 调音师",     role: "炼丹师",       symbol: "L",  rarity: "SR",  hue: 165, atk: 22, hp: 280 },
  { id: "agent-smith",    name: "Agent 锻造师",    role: "Agent 训师",   symbol: "Ag", rarity: "UR",  hue: 5,   atk: 100, hp: 420 },
]

// 80 个关卡名：沿生成式 AI 真实发展时间线
// 10 章 × 8 关，每关对应真实事件 / 模型 / 圈内梗
const ALL_STAGE_NAMES: string[] = [
  // ── 第 1 章 · 创世纪 · GAN 时代 ──────────────────────────
  "这人不存在.jpg",
  "StyleGAN 变脸术",
  "DeepFake 风潮",
  "VAE 像素地狱",
  "BigGAN 批量生产",
  "CLIP 睁开了眼",
  "DALL·E 初啼",
  "Imagen 对决",

  // ── 第 2 章 · 扩散模型元年 ────────────────────────────────
  "SD 1.4 诞生之日",
  "Civitai 社区开张",
  "提示词咒语学",
  "NovelAI 元气弹",
  "Midjourney V1 萌芽",
  "二次元风暴",
  "审核大战",
  "SD 1.5 称王",

  // ── 第 3 章 · 炼丹工坊 ───────────────────────────────────
  "DreamBooth 召唤术",
  "Textual Inversion 嵌字",
  "LoRA 微调觉醒",
  "大力出奇迹定律",
  "Checkpoint 融合术",
  "爆显存修炼场",
  "SDXL 降临",
  "Flux 1.0 冲击",

  // ── 第 4 章 · ControlNet 精控 ────────────────────────────
  "骨架姿势锁链",
  "Depth2Img 幻影",
  "Canny 边缘探测",
  "IP-Adapter 换脸术",
  "一键换脸风潮",
  "参考图融合阵",
  "Regional Prompter",
  "Inpaint 修图大师",

  // ── 第 5 章 · ChatGPT 爆炸年 ────────────────────────────
  "GPT-3.5 震世",
  "提示词工程师神职",
  "AI 取代我了吗",
  "Claude 初代亮相",
  "文心一言首发",
  "通义千问 Qwen 出道",
  "大厂 AI 发布会",
  "GPT-4 多模态觉醒",

  // ── 第 6 章 · 百模大战 ───────────────────────────────────
  "Midjourney V6 神图",
  "Gemini Ultra 入场",
  "Llama 开源冲击",
  "Mistral 欧洲之光",
  "GLM-4 登场",
  "Kimi 长文爆红",
  "DeepSeek V2 炸弹",
  "Claude 3 Opus 拔剑",

  // ── 第 7 章 · 工作流王国 ─────────────────────────────────
  "ComfyUI 节点初联",
  "自定义节点上瘾症",
  "Kohya 炼丹炉",
  "节点图铺满屏幕",
  "n8n 自动化联动",
  "工作流分享社区",
  "API 接管工作流",
  "一键部署整套链路",

  // ── 第 8 章 · 视频浪潮 ───────────────────────────────────
  "Runway Gen-2 初动",
  "Pika 涟漪",
  "Sora 震惊世界",
  "可灵 Kling 出圈",
  "即梦 JiMeng 翻涌",
  "Wan 2.1 开源",
  "Wan 2.2 进化",
  "Vidu 群雄割据",

  // ── 第 9 章 · Agent 觉醒 ─────────────────────────────────
  "AutoGPT 自主实验",
  "LangChain 框架狂潮",
  "MetaGPT 软件公司",
  "Cursor AI 编程觉醒",
  "DeepSeek R1 推理炸场",
  "Claude 3.7 Sonnet",
  "OpenAI o1 沉默",
  "Manus 智能体惊艳",

  // ── 第 10 章 · 奇点彼岸 ──────────────────────────────────
  "GPT-4o 全能降临",
  "Gemini 2.0 Flash",
  "Qwen2.5-Max 问鼎",
  "o3 与 o4-mini",
  "DeepSeek V3 颠覆",
  "Claude Opus 4",
  "AGI 已近了吗",
  "历险终焉 · 奇点",
]

// 章标题（供地图章节标头显示）
export const CHAPTER_TITLES: string[] = [
  "创世纪 · GAN 时代",
  "扩散模型元年",
  "炼丹工坊",
  "ControlNet 精控",
  "ChatGPT 爆炸年",
  "百模大战",
  "工作流王国",
  "视频浪潮",
  "Agent 觉醒",
  "奇点彼岸",
]

export function makeStages(): StageDef[] {
  const stages: StageDef[] = []
  let nameIdx = 0
  for (let chapter = 1; chapter <= 10; chapter++) {
    for (let i = 1; i <= 8; i++) {
      const baseGoal = 60 + (chapter - 1) * 90 + i * 35
      stages.push({
        id: `${chapter}-${i}`,
        chapter,
        index: i,
        name: ALL_STAGE_NAMES[nameIdx] ?? `${chapter}-${i}`,
        expGoal: baseGoal,
        goldRate: 2 + chapter * 0.8 + i * 0.4,
        expRate: 1 + chapter * 0.5 + i * 0.18,
        gemRate: chapter >= 2 ? 0.04 + chapter * 0.012 : 0.02,
        bgHue: (200 + chapter * 24 + i * 6) % 360,
      })
      nameIdx++
    }
  }
  return stages
}

export const STAGES: StageDef[] = makeStages()

export function rarityTokens(r: CardDef["rarity"]) {
  switch (r) {
    case "R":
      return { ring: "ring-2 ring-slate-300", chip: "bg-slate-200 text-slate-700", glow: "from-slate-200/70 to-slate-100/40" }
    case "SR":
      return { ring: "ring-2 ring-sky-300",   chip: "bg-sky-200 text-sky-700",     glow: "from-sky-200/70 to-blue-100/40" }
    case "SSR":
      return { ring: "ring-2 ring-fuchsia-300", chip: "bg-fuchsia-200 text-fuchsia-700", glow: "from-fuchsia-200/80 to-rose-100/40" }
    case "UR":
      return { ring: "ring-2 ring-amber-300", chip: "bg-amber-200 text-amber-800", glow: "from-amber-200/80 to-orange-100/40" }
  }
}
