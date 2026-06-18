/**
 * 开发副本面板 — 底部弹出横条
 */
import { useState, useEffect, useRef, useCallback } from "react"
import { SlimeAvatar } from "@/components/SlimeAvatar"
import { CARD_POOL } from "@/lib/gameData"
import { CHAR_PROFILES } from "@/lib/characterData"
import { Button } from "animal-island-ui"
import {
  DUNGEON_STAGES, DUNGEON_CATEGORIES,
  type DungeonCategory, type DungeonStage, type ActiveExpedition,
} from "./dungeonSystem"

const DIFF_LABEL = ["", "★", "★★", "★★★", "★★★★", "★★★★★"]
const DIFF_COLOR = ["", "#22c55e", "#0ea5e9", "#f59e0b", "#ef4444", "#9333ea"]

// Dungeon-specific commentary during expedition
const DUNGEON_COMMENTARY: Record<DungeonCategory, string[]> = {
  image: [
    "判别器看不出真假了！", "潜空间插值成功", "生成质量又上来了",
    "FID 分数下降了", "训练损失在收敛", "这张图以假乱真了",
    "采样步数优化完成", "提示词工程有效果", "美学评分提升了",
  ],
  video: [
    "时序一致性维持住了", "运动模糊处理得不错", "帧间过渡自然了",
    "场景切换很流畅", "物理规律基本正确", "人物动作自然多了",
    "背景没变形", "视频时长延长成功", "生成速度提升了",
  ],
  audio: [
    "音色还原度很高", "韵律节奏对上了", "语气自然多了",
    "背景噪声消除了", "情感表达到位", "音乐风格稳定",
    "人声分离成功", "采样率提升了", "音频质量清晰",
  ],
  training: [
    "验证集 loss 下降", "梯度没有爆炸！", "权重更新稳定",
    "batch size 调好了", "学习率找到了", "过拟合控制住了",
    "模型收敛了！", "精度提升 2%", "推理速度加快了",
  ],
}

let commentTimerRef: number | null = null

// Floating resource pop
interface FloatPop {
  id: number
  text: string
  color: string
  x: number
}
let popIdCounter = 0

interface DevelopPanelProps {
  visible: boolean
  prestige: number
  collectedIds: Set<string>
  activeExp: ActiveExpedition | null
  completedIds: string[]
  onStart: (stage: DungeonStage, memberIds: string[]) => void
  onClose: () => void
  // resource setters for rewards
  onReward: (rewards: { prestige: number; compute: number; funds: number; creativity: number }) => void
  onStatBoost: (cardId: string, stat: string, amount: number) => void
  setActiveExp: (exp: ActiveExpedition | null) => void
  addCompletedId: (id: string) => void
}

export function DevelopPanel({
  visible, prestige, collectedIds, activeExp, completedIds,
  onStart, onClose, onReward, onStatBoost, setActiveExp, addCompletedId,
}: DevelopPanelProps) {
  const [tab, setTab] = useState<DungeonCategory>("image")
  const [selectedStage, setSelectedStage] = useState<DungeonStage | null>(null)
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [floatPops, setFloatPops] = useState<FloatPop[]>([])
  const intervalRef = useRef<number | null>(null)
  const popTimerRef = useRef<number | null>(null)
  const activeExpRef = useRef(activeExp)
  useEffect(() => { activeExpRef.current = activeExp }, [activeExp])

  // Floating resource trickle during expedition
  const spawnPop = useCallback((stage: DungeonStage) => {
    const res = stage.rewards
    const options = [
      { text: `⭐+1 声望`, color: "#d97706" },
      ...(res.compute > 0 ? [{ text: `⚡+1 算力`, color: "#2563eb" }] : []),
      ...(res.funds > 0 ? [{ text: `💰+1 资金`, color: "#059669" }] : []),
      ...(res.creativity > 0 ? [{ text: `💡+1 创意`, color: "#db2777" }] : []),
    ]
    const pick = options[Math.floor(Math.random() * options.length)]
    const pop: FloatPop = {
      id: popIdCounter++,
      text: pick.text,
      color: pick.color,
      x: 10 + Math.random() * 75,
    }
    setFloatPops(prev => [...prev, pop])
    window.setTimeout(() => setFloatPops(prev => prev.filter(p => p.id !== pop.id)), 2000)
  }, [])

  useEffect(() => {
    if (!activeExp) {
      if (popTimerRef.current) { clearInterval(popTimerRef.current); popTimerRef.current = null }
      return
    }
    const stage = DUNGEON_STAGES.find(s => s.id === activeExp.stageId)
    if (!stage) return
    // Pop every 2-4 seconds
    const scheduleNext = () => {
      popTimerRef.current = window.setTimeout(() => {
        if (activeExpRef.current) { spawnPop(stage); scheduleNext() }
      }, 1800 + Math.random() * 1500) as unknown as number
    }
    scheduleNext()
    return () => { if (popTimerRef.current) clearTimeout(popTimerRef.current) }
  }, [activeExp?.stageId, spawnPop])

  // Progress tick — use ref to avoid stale closure, update via prop
  useEffect(() => {
    if (!activeExp) { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null } return }
    if (intervalRef.current) return
    const stage = DUNGEON_STAGES.find(s => s.id === activeExp.stageId)
    if (!stage) return
    let cycleCount = 0
    intervalRef.current = window.setInterval(() => {
      const cur = activeExpRef.current
      if (!cur) { clearInterval(intervalRef.current!); intervalRef.current = null; return }
      const newElapsed = cur.elapsed + 1
      cycleCount++
      // Stat boost every 20 seconds during expedition
      if (cycleCount % 20 === 0 && stage.expeditionStatPerCycle > 0) {
        cur.memberIds.forEach(mid => {
          onStatBoost(mid, stage.requiredStat.key, stage.expeditionStatPerCycle)
        })
        const statLabels: Record<string, string> = { tech:"⚙技术", creativity:"✦创意", service:"🤝服务", learning:"📚学习" }
        const statLabel = statLabels[stage.requiredStat.key] ?? stage.requiredStat.key
        const pop: FloatPop = {
          id: popIdCounter++,
          text: `${statLabel}+${stage.expeditionStatPerCycle}`,
          color: "hsl(176 79% 44%)",
          x: 30 + Math.random() * 40,
        }
        setFloatPops(prev => [...prev, pop])
        window.setTimeout(() => setFloatPops(prev => prev.filter(p => p.id !== pop.id)), 2200)
      }
      // Commentary pop every 8s
      if (cycleCount % 8 === 0) {
        const comments = DUNGEON_COMMENTARY[stage.category] ?? []
        const comment = comments[Math.floor(Math.random() * comments.length)]
        if (comment) {
          const pop: FloatPop = {
            id: popIdCounter++,
            text: comment,
            color: "hsl(176 50% 42%)",
            x: 5 + Math.random() * 60,
          }
          setFloatPops(prev => [...prev, pop])
          window.setTimeout(() => setFloatPops(prev => prev.filter(p => p.id !== pop.id)), 2500)
        }
      }
      if (newElapsed >= cur.totalDuration) {
        const completingStage = DUNGEON_STAGES.find(s => s.id === cur.stageId)
        if (completingStage) {
          onReward(completingStage.rewards)
          cur.memberIds.forEach(mid => onStatBoost(mid, completingStage.rewards.statBoost.key, completingStage.rewards.statBoost.amount))
        }
        addCompletedId(cur.stageId)
        setActiveExp(null)
        clearInterval(intervalRef.current!); intervalRef.current = null
      } else {
        setActiveExp({ ...cur, elapsed: newElapsed })
      }
    }, 1000)
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null } }
  }, [activeExp?.stageId])

  const filtered = DUNGEON_STAGES.filter(s => s.category === tab)
  const availableMembers = CARD_POOL.filter(c => collectedIds.has(c.id))

  if (!visible) return null

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50"
      style={{
        height: 320,
        background: "hsl(50 60% 97%)",
        border: "1px solid hsl(38 30% 78%)",
        borderBottom: "none",
        borderRadius: "16px 16px 0 0",
        boxShadow: "0 -8px 40px rgba(0,0,0,0.6)",
        animation: "slide-up-panel 0.25s ease-out both",
      }}
    >
      <style>{`
        @keyframes slide-up-panel {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center px-4 py-2 border-b border-border shrink-0 bg-card gap-3">
        <span className="font-black text-[13px] text-primary shrink-0">开发副本</span>
        {/* Category tabs — horizontal button row */}
        <div className="flex-1 flex gap-1 overflow-x-auto scrollbar-none flex-wrap">
          {(Object.entries(DUNGEON_CATEGORIES) as Array<[DungeonCategory, typeof DUNGEON_CATEGORIES[DungeonCategory]]>).map(([key, cat]) => (
            <button key={key}
              onClick={() => { setTab(key); setSelectedStage(null) }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 ${
                tab === key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <Button size="small" type="text" onClick={onClose}>收起</Button>
      </div>

      <div className="flex h-[calc(100%-44px)] overflow-hidden">
        {/* Stage list */}
        <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1.5 scrollbar-thin">
          {/* Active expedition banner */}
          {activeExp && (() => {
            const stage = DUNGEON_STAGES.find(s => s.id === activeExp.stageId)
            const pct = Math.min(99, (activeExp.elapsed / activeExp.totalDuration) * 100)
            return (
              <div className="rounded-xl p-3 mb-2" style={{ background: "hsl(176 50% 94%)", border: "1px solid hsl(176 50% 75%)" }}>
                {/* Title row */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-black" style={{ color: "hsl(176 79% 42%)" }}>
                    攻略中：{stage?.name}
                  </span>
                  <span className="text-[10px] tabular-nums" style={{ color: "hsl(176 50% 38%)" }}>
                    {activeExp.elapsed}s / {activeExp.totalDuration}s
                  </span>
                </div>

                {/* Progress track with avatars */}
                <div className="relative rounded-xl overflow-visible"
                  style={{ height: 52, background: "hsl(50 30% 94%)", border: "1px solid hsl(38 18% 84%)" }}>
                  {/* Filled bar */}
                  <div className="absolute inset-y-0 left-0 rounded-xl transition-all duration-1000"
                    style={{ width: `${pct}%`, background: "linear-gradient(90deg, hsl(176 55% 45%), hsl(145 65% 42%))", boxShadow: "inset 0 0 12px hsl(176 60% 35%)" }} />
                  {/* Glow pulse at front */}
                  <div className="absolute top-0 bottom-0 w-4 rounded-full pointer-events-none transition-all duration-1000"
                    style={{ left: `calc(${pct}% - 8px)`, background: "hsl(176 65% 55%)", opacity: 0.7, filter: "blur(6px)", animation: "btn-breathe 1.5s ease-in-out infinite" }} />

                  {/* Avatar riders using SlimeAvatar */}
                  {activeExp.memberIds.slice(0, 3).map((mid, i) => {
                    const pos = Math.max(2, pct - 4) - i * 3.5
                    return (
                      <div key={mid} className="absolute pointer-events-none transition-all duration-1000"
                        style={{ left: `calc(${Math.max(2, pos)}%)`, top: "50%", transform: "translate(-50%, -50%)", zIndex: 10 - i }}>
                        <div className="rounded-full overflow-hidden border-2"
                          style={{ width: 38, height: 38, borderColor: i === 0 ? "hsl(176 65% 50%)" : "hsl(176 40% 65%)", boxShadow: "0 0 8px hsl(176 55% 44% / 0.5)" }}>
                          <SlimeAvatar cardId={mid} size={38} />
                        </div>
                      </div>
                    )
                  })}

                  {/* Float pops inside track */}
                  {floatPops.map(pop => (
                    <div key={pop.id}
                      className="absolute pointer-events-none font-black"
                      style={{
                        left: `${pop.x}%`,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: pop.color,
                        fontSize: 11,
                        textShadow: `0 0 8px ${pop.color}`,
                        animation: "resource-float 2s ease-out forwards",
                        whiteSpace: "nowrap",
                        zIndex: 20,
                      }}>
                      {pop.text}
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}

          {filtered.map(stage => {
            const locked = stage.unlockPrestige > prestige
            const done = completedIds.includes(stage.id)
            const isActive = activeExp?.stageId === stage.id
            return (
              <button key={stage.id}
                onClick={() => !locked && !activeExp && setSelectedStage(stage)}
                className="w-full rounded-xl p-2.5 text-left transition-all"
                style={{
                  background: selectedStage?.id === stage.id
                    ? "hsl(176 40% 90%)"
                    : "hsl(50 45% 93%)",
                  border: selectedStage?.id === stage.id
                    ? "1px solid hsl(176 50% 65%)"
                    : "1px solid hsl(38 12% 87%)",
                  opacity: locked ? 0.4 : 1,
                  cursor: locked ? "not-allowed" : "pointer",
                }}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[11px] font-bold" style={{ color: locked ? "hsl(176 20% 40%)" : "hsl(28 50% 30%)" }}>
                    {stage.chapter}. {stage.name}
                    {done && <span className="ml-1.5 text-[9px]" style={{ color: "hsl(176 75% 40%)" }}>✓ 已完成</span>}
                    {isActive && <span className="ml-1.5 text-[9px]" style={{ color: "hsl(38 90% 55%)" }}>● 进行中</span>}
                  </span>
                  <span className="text-[10px] font-black" style={{ color: DIFF_COLOR[stage.difficulty] }}>
                    {DIFF_LABEL[stage.difficulty]}
                  </span>
                </div>
                <div className="text-[9px]" style={{ color: "hsl(176 20% 40%)" }}>{stage.desc}</div>
                {locked && (
                  <div className="text-[9px] mt-0.5" style={{ color: "hsl(176 35% 30%)" }}>
                    🔒 需要声望 {stage.unlockPrestige}（当前 {Math.floor(prestige)}）
                  </div>
                )}
                {!locked && (
                  <div className="flex gap-2 mt-1">
                    {stage.rewards.prestige > 0 && <span className="text-[8px]" style={{ color: "#d97706" }}>⭐+{stage.rewards.prestige}</span>}
                    {stage.rewards.compute > 0 && <span className="text-[8px]" style={{ color: "#2563eb" }}>⚡+{stage.rewards.compute}</span>}
                    {stage.rewards.funds > 0 && <span className="text-[8px]" style={{ color: "#059669" }}>💰+{stage.rewards.funds}</span>}
                    {stage.rewards.creativity > 0 && <span className="text-[8px]" style={{ color: "#db2777" }}>💡+{stage.rewards.creativity}</span>}
                    <span className="text-[8px]" style={{ color: "hsl(145 50%55%)" }}>
                      {({tech:"技术",creativity:"创意",service:"服务",learning:"学习"} as Record<string,string>)[stage.rewards.statBoost.key]}+{stage.rewards.statBoost.amount}
                    </span>
                    <span className="text-[8px] ml-auto" style={{ color: "hsl(176 25% 35%)" }}>{stage.duration}s</span>
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Right: member selection + start */}
        {selectedStage && !activeExp && (
          <div className="w-52 border-l p-3 flex flex-col gap-2" style={{ borderColor: "hsl(38 16% 86%)" }}>
            <div className="text-[10px] font-black" style={{ color: "hsl(176 65% 42%)" }}>
              选择参与员工
            </div>
            <div className="text-[9px] flex flex-col gap-0.5" style={{ color: "hsl(176 28% 38%)" }}>
              <span>参战人数：{selectedStage.minMembers} 名（固定）</span>
              {selectedStage.requiredStat.min > 0 && (
                <span>推荐 {({tech:"技术",creativity:"创意",service:"服务",learning:"学习"} as Record<string,string>)[selectedStage.requiredStat.key]} ≥ {selectedStage.requiredStat.min}</span>
              )}
              <span style={{ color: "hsl(176 55% 38%)" }}>
                攻略中属性+{selectedStage.expeditionStatPerCycle}/次
              </span>
            </div>
            <div className="flex flex-col gap-1 overflow-y-auto scrollbar-thin" style={{ maxHeight: 160 }}>
              {availableMembers.map(card => {
                const profile = CHAR_PROFILES[card.id]
                const stat = profile?.stats[selectedStage.requiredStat.key] ?? 0
                const isSelected = selectedMembers.includes(card.id)
                return (
                  <button key={card.id}
                    onClick={() => setSelectedMembers(prev =>
                      isSelected ? prev.filter(id => id !== card.id) : [...prev, card.id]
                    )}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-all"
                    style={{
                      background: isSelected ? "hsl(176 40% 90%)" : "hsl(50 40% 96%)",
                      border: `1px solid ${isSelected ? "hsl(176 50% 65%)" : "hsl(38 12% 87%)"}`,
                    }}
                  >
                    <SlimeAvatar cardId={card.id} size={24} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[9px] font-bold truncate" style={{ color: "hsl(28 45% 32%)" }}>{card.name}</div>
                      <div className="text-[8px]" style={{ color: "hsl(176 50% 35%)" }}>
                        {({tech:"技",creativity:"创",service:"服",learning:"学"} as Record<string,string>)[selectedStage.requiredStat.key]}: {stat}
                      </div>
                    </div>
                    {isSelected && <span style={{ color: "hsl(176 75% 42%)", fontSize: 10 }}>✓</span>}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => {
                if (selectedMembers.length !== selectedStage.minMembers) return
                onStart(selectedStage, selectedMembers)
                setSelectedStage(null)
                setSelectedMembers([])
              }}
              disabled={selectedMembers.length !== selectedStage.minMembers}
              className="w-full py-2 rounded-xl text-[12px] font-black transition-all active:scale-95"
              style={selectedMembers.length === selectedStage.minMembers
                ? { background: "var(--primary)", color: "white", border: "2px solid var(--primary)" }
                : { background: "hsl(38 15% 90%)", color: "hsl(38 15% 60%)", border: "1.5px solid hsl(38 15% 82%)", cursor: "not-allowed" }
              }
            >
              {selectedMembers.length < selectedStage.minMembers
                ? `选 ${selectedStage.minMembers} 人出发（已选${selectedMembers.length}）`
                : selectedMembers.length > selectedStage.minMembers
                ? `只需 ${selectedStage.minMembers} 人（已选${selectedMembers.length}）`
                : `出发！(${selectedMembers.length}人)`
              }
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
