import { useState, useEffect, useRef } from "react"
import { CARD_POOL } from "@/lib/gameData"
import { SlimeAvatar } from "@/components/SlimeAvatar"
import { CharTooltipContent, HoverTarget } from "./HoverCards"
import { ROOM_DEFS, HQ_LEVELS, type RoomType, type AdjBuffDef } from "./canvasTypes"
import { Button, Card, Divider } from "animal-island-ui"
import type { CardColor } from "animal-island-ui"
import { ROOM_ITEM_ICONS } from "./roomItems"

// ── 培训课程定义 ──────────────────────────────────────────
interface TrainingCourse {
  id: string
  name: string
  desc: string
  duration: number   // seconds
  cost: { funds?: number; compute?: number; prestige?: number }
  boost: { stat: "tech" | "creativity" | "service" | "learning"; amount: number }[]
}

const TRAINING_COURSES: TrainingCourse[] = [
  {
    id: "tech-basic",
    name: "技术基础强化",
    desc: "系统学习 AI 技术理论，技术力提升",
    duration: 30,
    cost: { funds: 50 },
    boost: [{ stat: "tech", amount: 5 }],
  },
  {
    id: "creativity-workshop",
    name: "创意激发工作坊",
    desc: "打开思维边界，探索创意表达方式",
    duration: 30,
    cost: { funds: 50 },
    boost: [{ stat: "creativity", amount: 5 }],
  },
  {
    id: "service-skills",
    name: "服务意识提升",
    desc: "深度理解用户需求，服务能力强化",
    duration: 30,
    cost: { funds: 50 },
    boost: [{ stat: "service", amount: 5 }],
  },
  {
    id: "learning-efficiency",
    name: "学习方法论训练",
    desc: "掌握高效学习框架，学习力倍增",
    duration: 30,
    cost: { funds: 50 },
    boost: [{ stat: "learning", amount: 5 }],
  },
  {
    id: "comprehensive",
    name: "综合素质提升课",
    desc: "全方位均衡发展，四维属性同步提升",
    duration: 60,
    cost: { funds: 120 },
    boost: [
      { stat: "tech", amount: 2 },
      { stat: "creativity", amount: 2 },
      { stat: "service", amount: 2 },
      { stat: "learning", amount: 2 },
    ],
  },
  {
    id: "elite-training",
    name: "精英特训营",
    desc: "高强度专项训练，核心属性大幅提升",
    duration: 90,
    cost: { funds: 200, compute: 80 },
    boost: [
      { stat: "tech", amount: 10 },
      { stat: "creativity", amount: 8 },
    ],
  },
]

const STAT_LABEL: Record<string, string> = { tech: "技术", creativity: "创意", service: "服务", learning: "学习" }
const STAT_COLOR: Record<string, string> = { tech: "#2563eb", creativity: "#db2777", service: "#059669", learning: "#0891b2" }
import { CHAR_PROFILES } from "@/lib/characterData"
import type { CompletedProject } from "./projectSystem"
import type { ActiveTask } from "./tasks"
import { TASK_DEFS } from "./tasks"
import { scoreLabel } from "./projectSystem"
import type { Node } from "@xyflow/react"
import type { DeptNodeData } from "./canvasTypes"
import type { NavigateFunction } from "react-router-dom"

type Tab = "develop" | "staff" | "action" | "info"

const RARITY_BORDER: Record<string, string> = {
  R: "border-slate-300", SR: "border-sky-300", SSR: "border-fuchsia-300", UR: "border-amber-300",
}

// Building cost per room type
export const BUILD_COST: Record<RoomType, { funds: number; prestige: number; compute?: number; creativity?: number }> = {
  engineering:   { funds: 100,  prestige: 50 },
  product:       { funds: 80,   prestige: 40 },
  design:        { funds: 80,   prestige: 40,  creativity: 20 },
  ai_lab:        { funds: 200,  prestige: 100, compute: 50 },
  ops:           { funds: 60,   prestige: 30 },
  marketing:     { funds: 120,  prestige: 40 },
  rest:          { funds: 40,   prestige: 20 },
  data_analysis: { funds: 120,  prestige: 60,  compute: 30 },
  user_research: { funds: 100,  prestige: 50 },
  media_studio:  { funds: 150,  prestige: 60,  creativity: 30 },
  training:      { funds: 80,   prestige: 40 },
  open_lab:      { funds: 300,  prestige: 150, compute: 100, creativity: 50 },
  outdoor_pr:    { funds: 160,  prestige: 60 },
}

interface LeftPanelProps {
  tab: Tab
  collectedIds: Set<string>
  allMembersInNodes: Set<string>
  startDrag: (e: React.DragEvent, cardId: string) => void
  endDrag: () => void
  completedProjects: CompletedProject[]
  adjBuffs: Array<AdjBuffDef & { nodeIdA: string; nodeIdB: string }>
  prestige: number
  compute: number
  funds: number
  creativity: number
  hqLevel: number
  createDept: (pos: { x: number; y: number }, roomType: RoomType) => void
  upgradeHQ: () => void
  nodes: Node<DeptNodeData>[]
  navigate: NavigateFunction
  activeTasks: ActiveTask[]
  justCompleted: string | null
  onBuildConfirm: (roomType: RoomType) => void
  // staff management
  dismissMember: (memberId: string) => void
  trainMember: (memberId: string, stat: string) => void
  upgradeMember: (memberId: string, stat: string) => void
  sendToContest: (memberId: string) => void
  contestStatus: Record<string, "running" | "done">
  charBonus: Record<string, Record<string, number>>
  // direct resource access for training cost check
  funds: number
  compute: number
}

export function LeftPanel({
  tab, collectedIds, allMembersInNodes, startDrag, endDrag,
  completedProjects, adjBuffs, prestige, compute, funds, creativity,
  hqLevel, createDept, upgradeHQ, nodes, navigate, activeTasks, justCompleted, onBuildConfirm,
  dismissMember, trainMember, upgradeMember, sendToContest, contestStatus, charBonus,
}: LeftPanelProps) {
  const [staffSub, setStaffSub] = useState<"roster" | "fire" | "train" | "upgrade" | "compete" | null>("roster")
  const [actionSub, setActionSub] = useState<"host" | "ads" | "collab">("host")
  const [infoSub, setInfoSub] = useState<"tasks" | "buffs" | "works" | "achieve" | null>(null)

  const deptCount = nodes.filter(n => n.parentId === "hq-frame").length
  const nextLevel = HQ_LEVELS.find(l => l.level === hqLevel + 1)
  const canUpgradeHQ = nextLevel &&
    prestige >= (nextLevel.upgradeCost?.prestige ?? 0) &&
    compute >= (nextLevel.upgradeCost?.compute ?? 0) &&
    funds >= (nextLevel.upgradeCost?.funds ?? 0) &&
    creativity >= (nextLevel.upgradeCost?.creativity ?? 0)

  return (
    <div className="flex flex-col h-full relative">
      {/* Panel title */}
      <div className="px-3 py-2.5 border-b border-border bg-muted/30 shrink-0">
        <span className="text-[11px] font-black text-foreground uppercase tracking-wider">
          {tab === "develop" ? "建造" : tab === "staff" ? "职员" : tab === "action" ? "行动" : "信息"}
        </span>
      </div>

      {/* ── 建造 ── */}
      {tab === "develop" && (
        <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2 flex flex-col gap-2">
          {/* Battle link */}
          <button onClick={() => navigate("/idle")}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl border border-primary/30 bg-primary/8 hover:bg-primary/15 text-left transition-colors">
            <span className="text-lg">⚔️</span>
            <div>
              <div className="text-[10px] font-bold text-primary">挂机战场</div>
              <div className="text-[8px] text-muted-foreground">金币加成 → 资源产出</div>
            </div>
          </button>

          {/* HQ upgrade */}
          <div className="rounded-xl border border-border bg-muted/20 p-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold">总部升级</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                style={{ background: "hsl(217 82% 50% / 0.1)", color: "hsl(217 82% 45%)" }}>
                LV{hqLevel}{nextLevel ? ` → LV${hqLevel + 1}` : " MAX"}
              </span>
            </div>
            {nextLevel ? (
              <>
                <div className="grid grid-cols-2 gap-1 mb-2">
                  {Object.entries(nextLevel.upgradeCost ?? {}).map(([key, val]) => {
                    const icons: Record<string, string> = { prestige: "⭐", compute: "⚡", funds: "💰", creativity: "💡" }
                    const current = key === "prestige" ? prestige : key === "compute" ? compute : key === "funds" ? funds : creativity
                    const ok = current >= val
                    return (
                      <div key={key} className={`flex items-center gap-1 text-[9px] rounded px-1.5 py-0.5 ${ok ? "text-green-700 bg-green-50" : "text-red-600 bg-red-50"}`}>
                        <span>{icons[key]}</span><span className="font-bold">{val}</span>{ok ? " ✓" : " ✗"}
                      </div>
                    )
                  })}
                </div>
                <Button
                  type="primary"
                  size="small"
                  block
                  disabled={!canUpgradeHQ}
                  onClick={upgradeHQ}
                >
                  升级 → {deptCount}/{nextLevel.slots} 格
                </Button>
              </>
            ) : (
              <div className="text-[10px] text-center text-amber-600 font-bold py-1">✦ 总部已满级 LV5</div>
            )}
          </div>

          <Divider type="dashed-teal" />

          {/* Room picker */}
          <div className="text-[9px] font-bold text-muted-foreground px-1 mb-1">新建部门</div>
          <div className="room-card-compact flex flex-col gap-1">
            {(Object.entries(ROOM_DEFS) as Array<[RoomType, typeof ROOM_DEFS[RoomType]]>).map(([type, def], i) => {
              const colors: CardColor[] = ["app-teal","app-blue","app-pink","purple","app-yellow","app-orange","app-green","app-teal","app-blue","app-pink","purple","app-orange","lime-green"]
              const color = colors[i % colors.length]
              return (
                <Card key={type} color={color}
                  className="cursor-pointer active:scale-[0.97] transition-transform !rounded-lg !p-0 overflow-hidden"
                  onClick={() => onBuildConfirm(type)}>
                  <div className="flex items-center gap-2 px-2 py-0.5">
                    <img
                      src={ROOM_ITEM_ICONS[type]}
                      alt={def.label}
                      className="w-6 h-6 object-contain shrink-0"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <div className="flex-1 min-w-0 py-0.5">
                      <div className="text-[9px] font-black truncate text-foreground leading-tight">{def.label}</div>
                      <div className="text-[7px] text-muted-foreground truncate leading-tight">{def.desc}</div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* ── 职员 ── */}
      {tab === "staff" && (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Tab row — inline at top */}
          <div className="grid grid-cols-3 gap-1 px-2 pt-2 pb-1 border-b border-border shrink-0">
            {([
              { id: "roster",  label: "成员" },
              { id: "fire",    label: "解雇" },
              { id: "train",   label: "培训" },
              { id: "upgrade", label: "升级" },
              { id: "compete", label: "比赛" },
            ] as const).map(item => (
              <button key={item.id}
                onClick={() => setStaffSub(item.id)}
                className={`py-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                  staffSub === item.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Content — inline below tabs */}
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2">
            {staffSub === "roster" && (
              <div className="flex flex-col gap-1.5">
                <p className="text-[9px] text-muted-foreground px-1">拖拽成员放入部门 · 悬停查看属性</p>
                {CARD_POOL.filter(c => collectedIds.has(c.id)).map(card => {
                  const inNode = allMembersInNodes.has(card.id)
                  return (
                    <HoverTarget key={card.id} popup={() => <CharTooltipContent cardId={card.id} />}>
                      <div draggable onDragStart={e => startDrag(e, card.id)} onDragEnd={endDrag}
                        className={`rounded-xl border border-border p-2 cursor-grab active:cursor-grabbing transition-all hover:border-primary/40 bg-background ${inNode ? "opacity-60" : ""}`}>
                        <div className="flex items-center gap-2">
                          <SlimeAvatar cardId={card.id} size={32} animated={!inNode} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] font-bold truncate text-foreground">{card.name}</div>
                            <div className="text-[8px] text-muted-foreground">{card.rarity}</div>
                          </div>
                          {inNode && <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">工作中</span>}
                        </div>
                      </div>
                    </HoverTarget>
                  )
                })}
              </div>
            )}
            {staffSub === "fire" && (
              <div className="flex flex-col gap-1.5">
                <p className="text-[9px] text-muted-foreground px-1">解雇后员工将永久离开工作室</p>
                {CARD_POOL.filter(c => collectedIds.has(c.id)).map(card => {
                  const inNode = allMembersInNodes.has(card.id)
                  return (
                    <div key={card.id} className="rounded-xl border border-border p-2 flex items-center gap-2 bg-background">
                      <SlimeAvatar cardId={card.id} size={28} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold truncate text-foreground">{card.name}</div>
                        <div className={`text-[8px] ${inNode ? "text-primary" : "text-muted-foreground"}`}>{inNode ? "工作中" : "待命"}</div>
                      </div>
                      <Button size="small" danger onClick={() => {
                        if (window.confirm(`确定解雇 ${card.name}？此操作不可撤销。`)) dismissMember(card.id)
                      }}>解雇</Button>
                    </div>
                  )
                })}
                {CARD_POOL.filter(c => collectedIds.has(c.id)).length === 0 && (
                  <Placeholder icon="" title="无员工" desc="所有员工已离开工作室" />
                )}
              </div>
            )}
            {staffSub === "train" && (
              <TrainPanel
                collectedIds={collectedIds}
                funds={funds}
                compute={compute}
                charBonus={charBonus}
                onTrain={(memberId, course) => { course.boost.forEach(b => trainMember(memberId, b.stat)) }}
              />
            )}
            {staffSub === "upgrade" && (
              <div className="flex flex-col gap-1.5">
                <div className="text-[9px] px-1 mb-1 text-muted-foreground">
                  花 <span className="font-black text-primary">⚡100</span> 深度强化 → +10 属性
                </div>
                {CARD_POOL.filter(c => collectedIds.has(c.id)).map(card => {
                  const profile = CHAR_PROFILES[card.id]
                  const bonus = charBonus[card.id] ?? {}
                  const stats = [
                    { key: "tech",       label: "技术", val: (profile?.stats.tech ?? 0)       + (bonus.tech ?? 0) },
                    { key: "creativity", label: "创意", val: (profile?.stats.creativity ?? 0) + (bonus.creativity ?? 0) },
                    { key: "service",    label: "服务", val: (profile?.stats.service ?? 0)    + (bonus.service ?? 0) },
                  ]
                  return (
                    <div key={card.id} className="rounded-xl border border-border p-2 bg-background">
                      <div className="flex items-center gap-2 mb-1.5">
                        <SlimeAvatar cardId={card.id} size={24} />
                        <span className="text-[10px] font-bold text-foreground">{card.name}</span>
                      </div>
                      <div className="flex gap-1">
                        {stats.map(s => (
                          <Button key={s.key} size="small" type="default"
                            disabled={compute < 100}
                            onClick={() => compute >= 100 && upgradeMember(card.id, s.key)}
                            style={{ flex: 1 }}>
                            <div className="flex flex-col items-center">
                              <span className="text-[9px]">{s.label}</span>
                              <span className="font-black text-[10px]">{s.val}</span>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            {staffSub === "compete" && (
              <div className="flex flex-col gap-1.5">
                <p className="text-[9px] text-muted-foreground px-1">30秒后返回，获得 +30 声望</p>
                {CARD_POOL.filter(c => collectedIds.has(c.id)).map(card => {
                  const status = contestStatus[card.id]
                  return (
                    <div key={card.id} className="rounded-xl border border-border p-2 flex items-center gap-2 bg-background">
                      <SlimeAvatar cardId={card.id} size={28} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold truncate text-foreground">{card.name}</div>
                      </div>
                      <Button size="small" type={!status ? "primary" : "default"} disabled={!!status}
                        onClick={() => !status && sendToContest(card.id)}>
                        {status === "running" ? "比赛中…" : status === "done" ? "✓ 完成" : "出战"}
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 行动 ── */}
      {tab === "action" && (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="grid grid-cols-3 gap-1 px-2 pt-2 pb-1 border-b border-border shrink-0">
            {([
              { id: "host",   label: "比赛" },
              { id: "ads",    label: "广告" },
              { id: "collab", label: "合作" },
            ] as const).map(item => (
              <button key={item.id}
                onClick={() => setActionSub(item.id)}
                className={`py-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                  actionSub === item.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2 flex flex-col gap-2">
            <Placeholder
              icon=""
              title={actionSub === "host" ? "举办比赛" : actionSub === "ads" ? "广告投放" : "行业合作"}
              desc={actionSub === "host" ? "投入资金/算力，举办行业比赛获得声望与人才（开发中）"
                : actionSub === "ads" ? "消耗资金进行品牌推广，提升声望产出（开发中）"
                : "与其他工作室合作，互相加成（开发中）"}
            />
            <div className="rounded-xl border border-border p-2.5 bg-muted/20">
              {(actionSub === "host"
                ? ["AI 绘画大赛", "工作流马拉松", "开发者竞技"]
                : actionSub === "ads"
                ? ["社交媒体", "行业论坛", "线下活动"]
                : ["工作室联盟", "人才交流计划", "资源共享协议"]
              ).map(name => (
                <div key={name} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                  <span className="text-[10px]">{name}</span>
                  <span className="text-[8px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">即将开放</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── 信息 ── */}
      {tab === "info" && (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="grid grid-cols-2 gap-1 px-2 pt-2 pb-1 border-b border-border shrink-0">
            {([
              { id: "tasks",   label: "任务" },
              { id: "buffs",   label: "相性" },
              { id: "works",   label: "作品集" },
              { id: "achieve", label: "成就" },
            ] as const).map(item => (
              <button key={item.id}
                onClick={() => setInfoSub(item.id)}
                className={`py-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                  infoSub === item.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2">
            {infoSub === "tasks" && (
              <div className="flex flex-col gap-2">
                {activeTasks.length === 0
                  ? <Placeholder icon="📋" title="暂无任务" desc="完成各种目标获取声望奖励" />
                  : activeTasks.map(task => {
                      const def = TASK_DEFS.find(d => d.id === task.defId)
                      if (!def) return null
                      const pct = Math.min(100, (task.progress / task.target) * 100)
                      return (
                        <div key={task.defId} className={`p-2.5 rounded-xl border ${task.completed ? "border-amber-200 bg-amber-50/50" : "border-border bg-card"}`}>
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="text-lg shrink-0">{def.icon}</span>
                            <span className={`text-[10px] font-bold flex-1 truncate ${task.completed ? "line-through text-muted-foreground" : ""}`}>{def.name}</span>
                            <span className="text-[9px] font-black text-amber-600 shrink-0">+{def.rewardPrestige}⭐</span>
                          </div>
                          <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-1">
                            <div className="h-full rounded-full transition-[width] duration-300"
                              style={{ width: `${pct}%`, background: task.completed ? "hsl(38 88% 58%)" : "linear-gradient(90deg,hsl(217 82% 55%),hsl(260 70% 60%))" }} />
                          </div>
                          <div className="flex items-center justify-between text-[8px] text-muted-foreground">
                            <span>{def.desc}</span>
                            <span>{task.completed ? "✓ 已完成" : `${task.progress}/${task.target}`}</span>
                          </div>
                        </div>
                      )
                    })
                }
              </div>
            )}
            {infoSub === "buffs" && (
              adjBuffs.length === 0
                ? <Placeholder icon="◌" title="相性 Buff" desc="相邻摆放不同部门自动触发" />
                : <div className="flex flex-col gap-1.5">
                    {adjBuffs.map(buff => (
                      <div key={buff.id + buff.nodeIdA} className="bg-primary/6 border border-primary/20 rounded-xl px-2.5 py-2">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-base">{buff.icon}</span>
                          <span className="text-[10px] font-bold text-primary">{buff.name}</span>
                        </div>
                        <div className="text-[8px] text-muted-foreground mb-1">{buff.desc}</div>
                        <div className="text-[10px] font-semibold bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-lg inline-block">{buff.effect}</div>
                      </div>
                    ))}
                  </div>
            )}
            {infoSub === "works" && (
              completedProjects.length === 0
                ? <Placeholder icon="📁" title="作品集" desc="完成项目后在此查看" />
                : <div className="flex flex-col gap-1.5">
                    {completedProjects.slice(0, 30).map(p => (
                      <div key={p.id} className="flex items-center gap-2 p-2 rounded-xl border border-border bg-card">
                        <span className="text-base shrink-0">{ROOM_DEFS[p.roomType as RoomType]?.icon ?? "📋"}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-bold truncate">{p.name}</div>
                          <div className="text-[8px] text-muted-foreground">+{p.prestigeEarned} 声望</div>
                        </div>
                        <span className="text-[9px] font-bold shrink-0" style={{ color: scoreLabel(p.score).color }}>{scoreLabel(p.score).label}</span>
                      </div>
                    ))}
                  </div>
            )}
            {infoSub === "achieve" && (
              <div className="flex flex-col gap-1.5">
                {[
                  { name: "初出茅庐", desc: "完成第一个项目", done: completedProjects.length >= 1 },
                  { name: "小有规模", desc: "建造 3 个部门", done: deptCount >= 3 },
                  { name: "声名鹊起", desc: "声望达到 1000", done: prestige >= 1000 },
                  { name: "人才济济", desc: "雇佣 5 名员工", done: collectedIds.size >= 5 },
                ].map(a => (
                  <div key={a.name} className={`flex items-center gap-2 p-2 rounded-xl border border-border bg-card ${!a.done ? "opacity-40" : ""}`}>
                    <span className="text-base">{a.done ? "🏅" : "⬜"}</span>
                    <div>
                      <div className="text-[10px] font-bold">{a.name}</div>
                      <div className="text-[8px] text-muted-foreground">{a.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!infoSub && <Placeholder icon="📊" title="信息中心" desc="选择上方标签查看详情" />}
          </div>
        </div>
      )}
    </div>
  )
}

function Placeholder({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
      <div className="text-3xl opacity-40">{icon}</div>
      <div className="text-[11px] font-bold text-foreground/70">{title}</div>
      <div className="text-[9px] text-muted-foreground/70 leading-relaxed px-2">{desc}</div>
    </div>
  )
}

// ── Build Confirm Modal ─────────────────────────────────────
interface BuildConfirmProps {
  roomType: RoomType
  nodes: Node<DeptNodeData>[]
  prestige: number
  compute: number
  funds: number
  creativity: number
  onConfirm: () => void
  onCancel: () => void
}

export function BuildConfirmModal({
  roomType, nodes, prestige, compute, funds, creativity, onConfirm, onCancel,
}: BuildConfirmProps) {
  const def = ROOM_DEFS[roomType]
  const cost = BUILD_COST[roomType]
  const sameCount = nodes.filter(n => n.parentId === "hq-frame" && n.data.roomType === roomType).length
  const totalDepts = nodes.filter(n => n.parentId === "hq-frame").length

  const COST_ICONS: Record<string, string> = { funds: "💰资金", prestige: "⭐声望", compute: "⚡算力", creativity: "💡创意" }
  const CURRENT: Record<string, number> = { funds, prestige, compute, creativity }

  const canAfford = Object.entries(cost).every(([key, val]) => (CURRENT[key] ?? 0) >= val)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onCancel}>
      <div className="relative flex flex-col items-center gap-4" onClick={e => e.stopPropagation()}>
        <div
          className="rounded-3xl shadow-2xl p-6 flex flex-col items-center gap-3"
          style={{
            width: 320,
            background: "hsl(50 50% 95%)",
            border: `2px solid hsl(176 55% 60%)`,
            boxShadow: `0 8px 40px hsl(176 55% 44% / 0.2), 0 20px 60px rgba(0,0,0,0.1)`,
          }}
        >
          {/* Room name */}
          <div className="flex items-center gap-2">
            <span className="text-3xl">{def.icon}</span>
            <div>
              <div className="font-black text-lg" style={{ color: "hsl(28 50% 30%)" }}>{def.label}</div>
              <div className="text-[11px]" style={{ color: "hsl(176 28% 38%)" }}>{def.desc}</div>
            </div>
          </div>

          {/* Department card preview — dark style */}
          <div className="rounded-2xl overflow-hidden shadow-lg w-full"
            style={{ border: `2px solid hsl(176 55% 55%)`, background: "hsl(0 0% 100%)" }}>
            <div className="flex items-center gap-2 px-3 py-2" style={{ borderRadius: "10px 10px 0 0" }}>
              <span className="text-base">{def.icon}</span>
              <span className="font-black text-sm" style={{ color: "hsl(28 50% 30%)" }}>{def.label}</span>
              <div className="ml-auto shrink-0 mx-3" style={{ height: 3, width: 40, borderRadius: 2, background: `linear-gradient(90deg, ${def.color}, transparent)` }} />
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                style={{ color: "hsl(176 79% 38%)", background: "hsl(176 40% 88%)" }}>Lv1</span>
            </div>
            <div className="flex items-center justify-center py-3 gap-3 px-4" style={{ background: "hsl(50 50% 95%)" }}>
              <span className="text-3xl shrink-0">{def.icon}</span>
              <div className="flex flex-col gap-0.5 flex-1">
                {Object.entries(def.produces).filter(([, v]) => v > 0).map(([key, base]) => {
                  const COLORS: Record<string, string> = { prestige: "#d97706", compute: "#2563eb", funds: "#059669", creativity: "#db2777" }
                  const resLabel = ({"prestige":"声望","compute":"算力","funds":"资金","creativity":"创意"} as Record<string,string>)[key] ?? key
                  return (
                    <div key={key} className="flex items-center justify-between text-[9px] font-medium rounded px-2 py-0.5"
                      style={{ background: "hsl(38 8% 91%)" }}>
                      <span style={{ color: COLORS[key] ?? "#aaa" }}>{resLabel}</span>
                      <span className="font-black" style={{ color: COLORS[key] ?? "#aaa" }}>+{Math.round(base * 1 * 20)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="flex justify-center pb-3">
              <div className="w-9 h-9 rounded-lg border-2 border-dashed flex items-center justify-center text-[11px]"
                style={{ borderColor: "hsl(176 45% 60%)", color: "hsl(176 55% 35%)", background: "hsl(176 55% 42%)" }}>+</div>
            </div>
          </div>

          {/* Stats */}
          <div className="w-full flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] px-1">
              <span style={{ color: "hsl(176 28% 38%)" }}>当前已有</span>
              <span className="font-bold" style={{ color: "hsl(28 40% 36%)" }}>{sameCount} 个同类 · 共 {totalDepts} 部门</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(cost).map(([key, val]) => {
                const cur = CURRENT[key] ?? 0
                const ok = cur >= val
                return (
                  <div key={key} className="flex items-center justify-between text-[10px] rounded-lg px-2.5 py-1.5 font-semibold"
                    style={ok
                      ? { background: "hsl(176 40% 90%)", color: "hsl(176 75% 42%)", border: "1px solid hsl(176 40% 75%)" }
                      : { background: "hsl(0 40% 12%)", color: "hsl(0 70% 60%)", border: "1px solid hsl(0 40% 22%)" }}>
                    <span>{COST_ICONS[key]}</span>
                    <span className="font-black">{val}</span>
                    <span>{ok ? "✓" : `(${cur})`}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 w-full">
            <button onClick={onCancel}
              className="flex-1 py-2 rounded-xl text-[12px] font-bold transition-all"
              style={{ background: "transparent", color: "hsl(176 35% 32%)", border: "1px solid hsl(38 20% 82%)" }}>
              取消
            </button>
            <button onClick={onConfirm} disabled={!canAfford}
              className="flex-1 py-2 rounded-xl text-[12px] font-black transition-all active:scale-95"
              style={canAfford
                ? { background: "hsl(145 70% 25%)", color: "hsl(145 80% 80%)", border: "1px solid hsl(145 70% 35%)", boxShadow: "0 0 16px hsl(145 70% 25% / 0.5)" }
                : { background: "hsl(50 25% 93%)", color: "hsl(176 18% 38%)", border: "1px solid hsl(145 15% 20%)", cursor: "not-allowed" }}>
              {canAfford ? "✦ 确认建造" : "资源不足"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 培训面板 — 课程选择 + 学员选择 + 进度条 ────────────────
interface ActiveTraining {
  courseId: string
  memberId: string
  elapsed: number
  duration: number
}

function TrainPanel({
  collectedIds, funds, compute, charBonus, onTrain,
}: {
  collectedIds: Set<string>
  funds: number
  compute: number
  charBonus: Record<string, Record<string, number>>
  onTrain: (memberId: string, course: TrainingCourse) => void
}) {
  const [selectedCourse, setSelectedCourse] = useState<TrainingCourse | null>(null)
  const [activeTraining, setActiveTraining] = useState<ActiveTraining | null>(null)
  const intervalRef = useRef<number | null>(null)
  const activeRef = useRef(activeTraining)
  useEffect(() => { activeRef.current = activeTraining }, [activeTraining])

  // Progress tick
  useEffect(() => {
    if (!activeTraining) { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null } return }
    if (intervalRef.current) return
    intervalRef.current = window.setInterval(() => {
      const cur = activeRef.current
      if (!cur) { clearInterval(intervalRef.current!); intervalRef.current = null; return }
      const newElapsed = cur.elapsed + 1
      if (newElapsed >= cur.duration) {
        const course = TRAINING_COURSES.find(c => c.id === cur.courseId)
        if (course) onTrain(cur.memberId, course)
        setActiveTraining(null)
        clearInterval(intervalRef.current!); intervalRef.current = null
      } else {
        setActiveTraining({ ...cur, elapsed: newElapsed })
      }
    }, 1000)
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null } }
  }, [activeTraining?.courseId])

  const canAfford = (course: TrainingCourse) =>
    (funds >= (course.cost.funds ?? 0)) && (compute >= (course.cost.compute ?? 0))

  const activeCourse = activeTraining ? TRAINING_COURSES.find(c => c.id === activeTraining.courseId) : null
  const activeMember = activeTraining ? CARD_POOL.find(c => c.id === activeTraining.memberId) : null

  return (
    <div className="flex flex-col gap-1.5">
      {/* Active training progress */}
      {activeTraining && activeCourse && activeMember && (
        <div className="rounded-xl p-2.5 mb-1" style={{ background: "hsl(176 50% 94%)", border: "1px solid hsl(176 50% 75%)" }}>
          <div className="flex items-center gap-2 mb-2">
            <SlimeAvatar cardId={activeMember.id} size={28} />
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-black" style={{ color: "hsl(176 65% 38%)" }}>{activeCourse.name}</div>
              <div className="text-[8px]" style={{ color: "hsl(176 50% 38%)" }}>
                {activeMember.name} · {activeCourse.boost.map(b => `${STAT_LABEL[b.stat]}+${b.amount}`).join(" ")}
              </div>
            </div>
            <span className="text-[9px] tabular-nums shrink-0" style={{ color: "hsl(176 40% 38%)" }}>
              {activeTraining.elapsed}s/{activeTraining.duration}s
            </span>
          </div>
          {/* Progress bar */}
          <div className="relative rounded-full overflow-hidden"
            style={{ height: 10, background: "hsl(38 25% 90%)", border: "1px solid hsl(38 20% 82%)" }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${(activeTraining.elapsed / activeTraining.duration) * 100}%`,
                background: "linear-gradient(90deg, hsl(145 60%25%), hsl(145 80%55%))",
                boxShadow: "0 0 6px hsl(145 70%40%)",
              }} />
            {/* Glow pulse */}
            <div className="absolute top-0 bottom-0 w-3 rounded-full pointer-events-none"
              style={{
                left: `calc(${(activeTraining.elapsed / activeTraining.duration) * 100}% - 6px)`,
                background: "hsl(145 80%60%)",
                opacity: 0.7,
                filter: "blur(4px)",
                animation: "btn-breathe 1.5s ease-in-out infinite",
              }} />
          </div>
        </div>
      )}

      {!selectedCourse ? (
        <>
          <p className="text-[9px] px-1" style={{ color: "hsl(176 38% 35%)" }}>
            {activeTraining ? "培训进行中，完成后可继续" : "选择培训课程"}
          </p>
          {TRAINING_COURSES.map(course => {
            const affordable = canAfford(course)
            const isRunning = activeTraining?.courseId === course.id
            return (
              <button key={course.id}
                onClick={() => !activeTraining && affordable && setSelectedCourse(course)}
                className="rounded-xl p-2.5 text-left transition-all"
                style={{
                  background: isRunning ? "hsl(176 40% 92%)" : "hsl(50 45% 93%)",
                  border: `1px solid ${isRunning ? "hsl(145 50%28%)" : affordable ? "hsl(38 25% 82%)" : "hsl(145 10% 15%)"}`,
                  opacity: activeTraining && !isRunning ? 0.4 : affordable ? 1 : 0.5,
                  cursor: (!activeTraining && affordable) ? "pointer" : "default",
                }}>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[10px] font-black" style={{ color: "hsl(28 50% 30%)" }}>{course.name}</span>
                  <span className="text-[9px]" style={{ color: "hsl(176 40% 38%)" }}>{course.duration}s</span>
                </div>
                <div className="text-[8px] mb-1" style={{ color: "hsl(145 15% 45%)" }}>{course.desc}</div>
                <div className="flex items-center gap-2 flex-wrap">
                  {course.cost.funds ? <span className="text-[8px]" style={{ color: "#059669" }}>💰{course.cost.funds}</span> : null}
                  {course.cost.compute ? <span className="text-[8px]" style={{ color: "#2563eb" }}>⚡{course.cost.compute}</span> : null}
                  <span className="text-[8px] ml-auto" style={{ color: "hsl(176 65% 42%)" }}>
                    {course.boost.map(b => `${STAT_LABEL[b.stat]}+${b.amount}`).join(" ")}
                  </span>
                </div>
              </button>
            )
          })}
        </>
      ) : (
        <>
          <button onClick={() => setSelectedCourse(null)}
            className="text-[9px] px-2 py-1 rounded-lg mb-1 text-left"
            style={{ color: "hsl(176 50% 38%)", border: "1px solid hsl(38 18% 84%)" }}>
            ← 返回课程列表
          </button>
          <div className="rounded-xl p-2 mb-1" style={{ background: "hsl(176 50% 94%)", border: "1px solid hsl(176 40% 75%)" }}>
            <div className="text-[10px] font-black" style={{ color: "hsl(176 65% 38%)" }}>{selectedCourse.name}</div>
            <div className="text-[8px] mt-0.5" style={{ color: "hsl(176 65% 42%)" }}>
              {selectedCourse.boost.map(b => `${STAT_LABEL[b.stat]}+${b.amount}`).join("  ")} · {selectedCourse.duration}s
            </div>
          </div>
          <p className="text-[9px] px-1" style={{ color: "hsl(176 38% 35%)" }}>选择培训学员</p>
          {CARD_POOL.filter(c => collectedIds.has(c.id)).map(card => {
            const profile = CHAR_PROFILES[card.id]
            const bonus = charBonus[card.id] ?? {}
            return (
              <button key={card.id}
                onClick={() => {
                  setActiveTraining({ courseId: selectedCourse.id, memberId: card.id, elapsed: 0, duration: selectedCourse.duration })
                  setSelectedCourse(null)
                }}
                className="rounded-xl border border-border p-2 flex items-center gap-2 transition-all active:scale-[0.98] btn-hover-breathe"
                style={{ background: "hsl(0 0% 100%)" }}>
                <SlimeAvatar cardId={card.id} size={30} />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold" style={{ color: "hsl(28 50% 30%)" }}>{card.name}</div>
                  <div className="flex gap-2 flex-wrap mt-0.5">
                    {selectedCourse.boost.map(b => {
                      const cur = (profile?.stats[b.stat] ?? 0) + (bonus[b.stat] ?? 0)
                      return (
                        <span key={b.stat} className="text-[8px]" style={{ color: STAT_COLOR[b.stat] }}>
                          {STAT_LABEL[b.stat]} {cur}→{cur + b.amount}
                        </span>
                      )
                    })}
                  </div>
                </div>
                <span className="text-[10px] font-black shrink-0" style={{ color: "hsl(176 75% 42%)" }}>开始</span>
              </button>
            )
          })}
        </>
      )}
    </div>
  )
}


