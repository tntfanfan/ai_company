/**
 * 开发副本系统 — 副本数据 + 进行中任务管理
 */

import { useState, useCallback } from "react"

export type DungeonCategory = "image" | "video" | "audio" | "training"

export interface DungeonStage {
  id: string
  category: DungeonCategory
  chapter: number
  name: string
  desc: string
  difficulty: 1 | 2 | 3 | 4 | 5
  duration: number
  minMembers: number             // 最少需要几名员工
  requiredStat: { key: "tech" | "creativity" | "service" | "learning"; min: number }
  rewards: {
    prestige: number
    compute: number
    funds: number
    creativity: number
    statBoost: { key: "tech" | "creativity" | "service" | "learning"; amount: number }
  }
  unlockPrestige: number
  // 攻略过程中每20s给参与员工+1属性（属于该副本对应的属性）
  expeditionStatPerCycle: number
}

export const DUNGEON_CATEGORIES: Record<DungeonCategory, { label: string; icon: string; desc: string; color: string }> = {
  image:    { label: "图片生成", icon: "🖼️", desc: "从 GAN 到 FLUX，探索视觉 AI 的演进历程", color: "#db2777" },
  video:    { label: "视频生成", icon: "🎬", desc: "从逐帧预测到世界模型，视频 AI 的浪潮", color: "#d97706" },
  audio:    { label: "音频生成", icon: "🔊", desc: "TTS 到 AI 作曲，声音创作的革命", color: "#2563eb" },
  training: { label: "模型训练", icon: "🧠", desc: "从微调到全参训练，越深入越有趣", color: "#9333ea" },
}

export const DUNGEON_STAGES: DungeonStage[] = [
  // ── 图片生成 (8关) ──────────────────────────────────────
  {
    id: "img-1", category: "image", chapter: 1,
    name: "GAN 初探",
    desc: "2014年，Goodfellow 提出对抗生成网络，生成模糊但新奇的人脸图像",
    difficulty: 1, duration: 25, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 0 },
    rewards: { prestige: 15, compute: 8, funds: 5, creativity: 12, statBoost: { key: "tech", amount: 1 } },
    unlockPrestige: 0,
  },
  {
    id: "img-2", category: "image", chapter: 2,
    name: "BigGAN 突破",
    desc: "2019年，大规模 GAN 首次生成高清可信图像，ImageNet 生成效果震撼",
    difficulty: 1, duration: 35, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 20 },
    rewards: { prestige: 22, compute: 12, funds: 6, creativity: 18, statBoost: { key: "tech", amount: 1 } },
    unlockPrestige: 60,
  },
  {
    id: "img-3", category: "image", chapter: 3,
    name: "CLIP 语义对齐",
    desc: "2021年，OpenAI CLIP 将文字与图像绑定，为文生图打下基础",
    difficulty: 2, duration: 45, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 25 },
    rewards: { prestige: 32, compute: 16, funds: 8, creativity: 28, statBoost: { key: "creativity", amount: 1 } },
    unlockPrestige: 150,
  },
  {
    id: "img-4", category: "image", chapter: 4,
    name: "DALL·E 2 文生图",
    desc: "2022年，输入一句话就能生成精美图像，创作工具进入普通用户视野",
    difficulty: 2, duration: 55, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 40 },
    rewards: { prestige: 45, compute: 22, funds: 12, creativity: 40, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 300,
  },
  {
    id: "img-5", category: "image", chapter: 5,
    name: "SD 开源革命",
    desc: "2022年，Stable Diffusion 开源，社区爆发，LoRA/ControlNet 百花齐放",
    difficulty: 3, duration: 70, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 50 },
    rewards: { prestige: 65, compute: 38, funds: 18, creativity: 55, statBoost: { key: "tech", amount: 2 } },
    unlockPrestige: 600,
  },
  {
    id: "img-6", category: "image", chapter: 6,
    name: "Midjourney V5",
    desc: "2023年，商业化文生图达到摄影级质量，掀起 AI 绘画热潮",
    difficulty: 3, duration: 80, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 60 },
    rewards: { prestige: 80, compute: 45, funds: 25, creativity: 75, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 1000,
  },
  {
    id: "img-7", category: "image", chapter: 7,
    name: "SDXL & 国产崛起",
    desc: "2023-24年，SDXL 架构升级，可灵、文心一格等国产模型同台竞技",
    difficulty: 4, duration: 100, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 80 },
    rewards: { prestige: 110, compute: 65, funds: 35, creativity: 100, statBoost: { key: "tech", amount: 3 } },
    unlockPrestige: 2000,
  },
  {
    id: "img-8", category: "image", chapter: 8,
    name: "FLUX 新纪元",
    desc: "2024年，Flow Matching 架构革新，文字渲染与细节还原达到新高度",
    difficulty: 5, duration: 130, minMembers: 3, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 120 },
    rewards: { prestige: 180, compute: 110, funds: 55, creativity: 160, statBoost: { key: "tech", amount: 4 } },
    unlockPrestige: 4000,
  },

  // ── 视频生成 (7关) ──────────────────────────────────────
  {
    id: "vid-1", category: "video", chapter: 1,
    name: "首帧预测实验",
    desc: "2020年，从单张图片预测下一帧，视频 AI 的最初萌芽",
    difficulty: 1, duration: 28, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 0 },
    rewards: { prestige: 16, compute: 6, funds: 10, creativity: 14, statBoost: { key: "creativity", amount: 1 } },
    unlockPrestige: 0,
  },
  {
    id: "vid-2", category: "video", chapter: 2,
    name: "Make-A-Video",
    desc: "2022年，Meta 发布文生视频研究，从静态图像向动态内容迈出一步",
    difficulty: 2, duration: 45, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 30 },
    rewards: { prestige: 35, compute: 15, funds: 18, creativity: 32, statBoost: { key: "creativity", amount: 1 } },
    unlockPrestige: 200,
  },
  {
    id: "vid-3", category: "video", chapter: 3,
    name: "Runway Gen-2",
    desc: "2023年，文本驱动视频生成商业化，创意内容生产进入工具时代",
    difficulty: 2, duration: 55, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 45 },
    rewards: { prestige: 48, compute: 20, funds: 28, creativity: 45, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 500,
  },
  {
    id: "vid-4", category: "video", chapter: 4,
    name: "Pika & 即梦爆发",
    desc: "2023-24年，Pika 和即梦相继发布，AI 短视频创作走入大众",
    difficulty: 3, duration: 75, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "service", min: 40 },
    rewards: { prestige: 70, compute: 30, funds: 45, creativity: 65, statBoost: { key: "service", amount: 2 } },
    unlockPrestige: 1000,
  },
  {
    id: "vid-5", category: "video", chapter: 5,
    name: "Sora 震撼发布",
    desc: "2024年，OpenAI Sora 展示世界模型级别生成能力，60秒真实感视频震惊世界",
    difficulty: 4, duration: 100, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 70 },
    rewards: { prestige: 120, compute: 55, funds: 60, creativity: 110, statBoost: { key: "tech", amount: 3 } },
    unlockPrestige: 2500,
  },
  {
    id: "vid-6", category: "video", chapter: 6,
    name: "可灵与万象落地",
    desc: "2024年，快手可灵、腾讯混元视频等国产模型商业化，短剧内容规模爆发",
    difficulty: 4, duration: 115, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "service", min: 80 },
    rewards: { prestige: 150, compute: 65, funds: 100, creativity: 140, statBoost: { key: "service", amount: 3 } },
    unlockPrestige: 4500,
  },
  {
    id: "vid-7", category: "video", chapter: 7,
    name: "Wan2.2 开源突破",
    desc: "2024年，阿里发布 Wan2.2 开源视频模型，与商业模型全面抗衡",
    difficulty: 5, duration: 140, minMembers: 3, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 150 },
    rewards: { prestige: 220, compute: 100, funds: 130, creativity: 200, statBoost: { key: "tech", amount: 5 } },
    unlockPrestige: 8000,
  },

  // ── 音频生成 (6关) ──────────────────────────────────────
  {
    id: "aud-1", category: "audio", chapter: 1,
    name: "规则式 TTS",
    desc: "早期文字转语音靠手工规则，声音机械但开了头",
    difficulty: 1, duration: 22, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "service", min: 0 },
    rewards: { prestige: 14, compute: 5, funds: 10, creativity: 10, statBoost: { key: "service", amount: 1 } },
    unlockPrestige: 0,
  },
  {
    id: "aud-2", category: "audio", chapter: 2,
    name: "神经网络 TTS",
    desc: "2017年，WaveNet 用神经网络生成人类级别自然语音，质量飞跃",
    difficulty: 2, duration: 40, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 25 },
    rewards: { prestige: 30, compute: 16, funds: 14, creativity: 22, statBoost: { key: "tech", amount: 1 } },
    unlockPrestige: 100,
  },
  {
    id: "aud-3", category: "audio", chapter: 3,
    name: "声音克隆",
    desc: "2022年，Eleven Labs 等产品用3秒样本复刻任意声音，定制化 TTS 爆发",
    difficulty: 2, duration: 52, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 35 },
    rewards: { prestige: 44, compute: 18, funds: 22, creativity: 38, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 300,
  },
  {
    id: "aud-4", category: "audio", chapter: 4,
    name: "Suno AI 音乐",
    desc: "2023年，Suno 让任何人都能一句话生成完整歌曲，音乐创作门槛归零",
    difficulty: 3, duration: 70, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 55 },
    rewards: { prestige: 65, compute: 22, funds: 45, creativity: 80, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 800,
  },
  {
    id: "aud-5", category: "audio", chapter: 5,
    name: "实时语音翻译",
    desc: "2024年，AI 实时语音翻译打破语言壁垒，跨语言沟通无缝化",
    difficulty: 3, duration: 85, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "service", min: 60 },
    rewards: { prestige: 88, compute: 30, funds: 60, creativity: 75, statBoost: { key: "service", amount: 2 } },
    unlockPrestige: 1800,
  },
  {
    id: "aud-6", category: "audio", chapter: 6,
    name: "多模态音频生成",
    desc: "2024年，视频配乐、情感语音、空间音效一体化生成，音频创作全面 AI 化",
    difficulty: 4, duration: 110, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "creativity", min: 90 },
    rewards: { prestige: 140, compute: 50, funds: 85, creativity: 130, statBoost: { key: "creativity", amount: 3 } },
    unlockPrestige: 3500,
  },

  // ── 模型训练 (7关) ──────────────────────────────────────
  {
    id: "train-1", category: "training", chapter: 1,
    name: "迁移学习入门",
    desc: "在 ImageNet 预训练模型上微调，低成本适配垂直领域任务",
    difficulty: 1, duration: 30, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 10 },
    rewards: { prestige: 18, compute: 20, funds: 4, creativity: 8, statBoost: { key: "tech", amount: 1 } },
    unlockPrestige: 0,
  },
  {
    id: "train-2", category: "training", chapter: 2,
    name: "LoRA 高效微调",
    desc: "2021年，Low-Rank Adaptation 用极小参数定制大模型，社区 LoRA 百万级爆发",
    difficulty: 2, duration: 50, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 35 },
    rewards: { prestige: 38, compute: 40, funds: 8, creativity: 18, statBoost: { key: "tech", amount: 2 } },
    unlockPrestige: 200,
  },
  {
    id: "train-3", category: "training", chapter: 3,
    name: "DreamBooth 人物定制",
    desc: "2022年，仅需几张照片就能把人物/物品注入大模型，定制生成成为标配",
    difficulty: 2, duration: 62, minMembers: 1, expeditionStatPerCycle: 1,
    requiredStat: { key: "creativity", min: 40 },
    rewards: { prestige: 52, compute: 48, funds: 12, creativity: 35, statBoost: { key: "creativity", amount: 2 } },
    unlockPrestige: 500,
  },
  {
    id: "train-4", category: "training", chapter: 4,
    name: "RLHF 对齐训练",
    desc: "2022年，GPT-4/Claude 背后的关键技术，用人类反馈让模型更安全可控",
    difficulty: 3, duration: 85, minMembers: 2, expeditionStatPerCycle: 1,
    requiredStat: { key: "tech", min: 60 },
    rewards: { prestige: 75, compute: 70, funds: 15, creativity: 30, statBoost: { key: "tech", amount: 2 } },
    unlockPrestige: 1200,
  },
  {
    id: "train-5", category: "training", chapter: 5,
    name: "Llama 开源浪潮",
    desc: "2023年，Meta Llama 开源掀起社区爆发，全参微调成为研究热点",
    difficulty: 4, duration: 110, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 90 },
    rewards: { prestige: 115, compute: 110, funds: 20, creativity: 45, statBoost: { key: "tech", amount: 3 } },
    unlockPrestige: 2500,
  },
  {
    id: "train-6", category: "training", chapter: 6,
    name: "MoE 混合专家",
    desc: "2024年，Mixtral / GPT-4 背后的 MoE 架构，用更少算力激活更大模型",
    difficulty: 4, duration: 130, minMembers: 2, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 130 },
    rewards: { prestige: 160, compute: 155, funds: 30, creativity: 60, statBoost: { key: "tech", amount: 4 } },
    unlockPrestige: 5000,
  },
  {
    id: "train-7", category: "training", chapter: 7,
    name: "自研基础大模型",
    desc: "从零搭建数据清洗、预训练、后训练全流程，这是属于少数人的挑战",
    difficulty: 5, duration: 180, minMembers: 3, expeditionStatPerCycle: 2,
    requiredStat: { key: "tech", min: 200 },
    rewards: { prestige: 300, compute: 250, funds: 50, creativity: 100, statBoost: { key: "tech", amount: 6 } },
    unlockPrestige: 10000,
  },
]

// ── 进行中的开发任务 ──────────────────────────────────────
export interface ActiveExpedition {
  stageId: string
  memberIds: string[]
  elapsed: number
  totalDuration: number
}

export function useDevelopSystem() {
  const [activeExp, setActiveExp] = useState<ActiveExpedition | null>(null)
  const [completedIds, setCompletedIds] = useState<string[]>([])

  const startExpedition = useCallback((stage: DungeonStage, memberIds: string[]) => {
    if (activeExp) return
    setActiveExp({
      stageId: stage.id,
      memberIds,
      elapsed: 0,
      totalDuration: stage.duration,
    })
  }, [activeExp])

  const completeExpedition = useCallback((stageId: string) => {
    setActiveExp(null)
    setCompletedIds(prev => [...new Set([...prev, stageId])])
  }, [])

  return { activeExp, setActiveExp, completedIds, startExpedition, completeExpedition }
}
