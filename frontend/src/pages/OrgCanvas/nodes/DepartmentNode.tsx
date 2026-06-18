import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Handle, Position } from "@xyflow/react"
import { X, Pencil, Users, Loader2, ArrowUp } from "lucide-react"
import { CARD_POOL } from "@/lib/gameData"
import { SlimeAvatar } from "@/components/SlimeAvatar"
import { ROOM_DEFS, type DeptNodeData, type RoomType } from "../canvasTypes"
import { useCanvasGame } from "../CanvasContext"
import { scoreLabel } from "../projectSystem"
import { CHAR_PROFILES, ROOM_PRIMARY_STAT, STAT_MAX } from "@/lib/characterData"
import { LEVEL_LABELS, canUpgrade, upgradeCost } from "../upgradeSystem"
import { CharTooltipContent, HoverTarget } from "../HoverCards"
import { ROOM_SIZE } from "../useOrgCanvas"
import { ROOM_ITEM_ICONS } from "../roomItems"

const CARD_SIZE = ROOM_SIZE

// 开罗风格气泡对话台词 per room type
const BUBBLES: Record<string, string[]> = {
  engineering: [
    "写代码中…", "bug 又来了", "这个 API 太难了", "跑通了！",
    "合并冲突…", "算力不够用", "重构一下吧", "接口文档呢",
    "这个报错我见过", "终于不报错了", "单元测试写完了",
    "屎山要清理了", "CI 终于绿了", "大半夜还在调试",
    "框架版本冲突了", "内存泄漏找到了", "又要加需求了",
  ],
  ai_lab: [
    "训练中…", "loss 在降！", "模型跑飞了", "效果不错哦",
    "显存不足", "又炼丹了", "换个学习率", "数据集不够干净",
    "过拟合了！", "这论文真难复现", "微调效果上来了",
    "量化压缩试试", "推理速度提了", "基准测试跑完了",
    "调参第七天了", "新模型出来了！",
  ],
  data_analysis: [
    "数据跑好了", "发现规律了", "异常值…", "报表生成中",
    "趋势上升！", "数据管道堵了", "字段定义不清楚",
    "SQL 跑了半小时", "找到关键指标了", "用户画像更新",
    "留存下降了…", "A/B 结果出来了", "漏斗分析完成",
    "数据可视化搞好了", "交叉分析中",
  ],
  open_lab: [
    "实验进行中", "有新发现！", "数据异常", "突破边界",
    "这个方向有潜力", "前沿技术预研", "颠覆性想法验证",
    "无人区探索中", "论文思路来了", "跑出奇怪结果了",
    "看到希望了！", "再深入研究下", "精英攻关启动",
    "实验跑了一夜", "还差一步！",
  ],
  design: [
    "配色好看吗？", "字体再调调", "改稿 ing…", "灵感来了！",
    "再换个图标", "好看！", "甲方说再改改", "颜色改第八稿了",
    "设计系统要更新", "这个组件复用", "不对不对不对",
    "终于定稿了！", "交互逻辑梳理中", "响应式好烦啊",
    "这版真的好看", "细节再扣一下",
  ],
  media_studio: [
    "拍摄中…", "剪辑 ing", "素材不够", "发布了！",
    "播放量涨了", "剪到凌晨了", "BGM 版权搞定",
    "封面出炉了！", "后期特效加完", "这条视频要爆",
    "字幕校对完了", "弹幕好热闹", "这个转场妙",
    "拍了整整一天", "剪出感觉来了",
  ],
  marketing: [
    "文案写好了", "投放中…", "ROI 不错", "品牌曝光+",
    "发推文了", "文案改了好多遍", "爆款内容出炉",
    "合作KOL谈成了", "活动策划改第七稿", "流量来了！",
    "竞品分析完了", "转化率涨了", "冲榜计划启动",
    "联名话题发酵中", "投放跑量中",
  ],
  ops: [
    "用户又反馈了", "增长中！", "社区好热闹", "处理工单…",
    "DAU 涨了", "用户来催了", "私信没回完",
    "凌晨还在值班", "活动效果不错", "用户自发传播了",
    "老用户回流了", "召回成功！", "社群很活跃",
    "今天发了三篇", "运营报告完成",
  ],
  user_research: [
    "访谈进行中", "用户说…", "记录需求", "洞察到了！",
    "调研完毕", "用户说看不懂", "这个需求很真实",
    "问卷回收了", "焦点小组结束", "痛点找到了！",
    "用户行为分析中", "满意度不错", "可用性问题记录",
    "需求挖掘报告", "共创会结束了",
  ],
  product: [
    "需求评审中", "排优先级…", "用户不满意", "好功能！",
    "下个版本加", "PRD 写完了", "和研发对齐",
    "功能砍了一半", "验收通过了！", "又改需求了…",
    "版本发布中", "OKR 复盘完", "路线图更新了",
    "灰度放量中", "产品目标对齐",
  ],
  training: [
    "学习中…", "这个难懂", "消化知识", "突破了！",
    "再练一遍", "内训课程好用", "新知识学到了",
    "培训结束了", "测验通过了！", "导师很厉害",
    "举一反三了", "知识库更新了", "今天收获很多",
    "技能点+1", "月度分享结束",
  ],
  outdoor_pr: [
    "今天发传单", "活动策划中", "现场效果不错",
    "品牌曝光了", "又认识新用户", "地铁广告谈妥了",
    "扫码率超预期", "路演氛围不错", "现场很多人看",
    "快闪活动启动", "线下转化成功", "物料发完了",
    "客流量大！", "商圈巡演中", "展位搭好了",
  ],
  rest: [
    "睡一觉…", "充个电", "喝杯茶", "放松一下",
    "恢复满了", "好困啊", "躺平一会", "今天好累",
    "需要缓缓", "补个觉", "歇歇就好了", "状态恢复中",
    "明天继续", "充充电再战", "休息是为了走更远",
  ],
  default: [
    "努力工作中", "加油！", "认真处理", "快搞定了",
    "在忙呢", "马上好", "还差一点", "继续冲！",
    "今天很充实", "专注中", "进展顺利",
  ],
}

function StaminaDot({ cardId }: { cardId: string }) {
  const { stamina } = useCanvasGame()
  const val = stamina[cardId] ?? 100
  const color = val > 60 ? "hsl(var(--primary))" : val > 30 ? "hsl(var(--warning))" : "hsl(var(--destructive))"
  return (
    <div className="w-7 h-1.5 rounded-full overflow-hidden mt-0.5"
      style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}>
      <div className="h-full rounded-full" style={{ width: `${val}%`, background: color, transition: "width 0.5s" }} />
    </div>
  )
}

// Cairo-style member row: avatar LEFT, speech bubble RIGHT
function MemberRow({ memberId, roomType, onRemove, onClick }: {
  memberId: string; roomType: RoomType; onRemove: () => void; onClick: () => void
}) {
  const card = CARD_POOL.find((c) => c.id === memberId)
  const { charBonus } = useCanvasGame()
  const [bubble, setBubble] = useState("")
  const [showBubble, setShowBubble] = useState(false)
  const timerRef = useRef<number | null>(null)

  // Random bubble pop every 6-15s
  useEffect(() => {
    const lines = BUBBLES[roomType] ?? BUBBLES.default
    const schedule = () => {
      const delay = 6000 + Math.random() * 9000
      timerRef.current = window.setTimeout(() => {
        setBubble(lines[Math.floor(Math.random() * lines.length)])
        setShowBubble(true)
        window.setTimeout(() => setShowBubble(false), 2800)
        schedule()
      }, delay)
    }
    timerRef.current = window.setTimeout(schedule, Math.random() * 4000)
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current) }
  }, [roomType])

  if (!card) return null
  const profile = CHAR_PROFILES[memberId]
  const hasBonus = charBonus[memberId] && Object.values(charBonus[memberId]).some((v) => v > 0)

  return (
    <div className="relative group cursor-pointer flex flex-col items-center" onClick={onClick} style={{ width: 76 }}>
      {/* Avatar */}
      <div className="relative">
        {hasBonus && <div className="absolute -top-1 -left-0.5 z-10 bg-amber-400 text-white text-[7px] font-bold rounded-full w-3 h-3 flex items-center justify-center">↑</div>}
        <HoverTarget popup={() => <CharTooltipContent cardId={memberId} />}>
          <SlimeAvatar cardId={memberId} size={34} label="" />
        </HoverTarget>
      </div>
      <StaminaDot cardId={memberId} />
      <div className="text-[7px] font-medium text-green-600 text-center leading-tight mt-0.5 w-full truncate">
        {profile?.name.split(" ")[0] ?? card.name}
      </div>

      {/* Speech bubble — pops up ABOVE avatar, moves with card */}
      {showBubble && (
        <div className="absolute pointer-events-none" style={{ bottom: "100%", left: "50%", transform: "translateX(-50%)", marginBottom: 4, zIndex: 200, animation: "bubble-pop 0.25s ease-out both" }}>
          <div className="px-2 py-1 rounded-xl rounded-b-none text-[9px] font-semibold shadow-lg whitespace-nowrap"
            style={{ background: "hsl(var(--card))", border: "1.5px solid hsl(var(--primary) / 0.5)", color: "hsl(var(--foreground))", boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}>
            {bubble}
          </div>
          {/* Tail pointing down */}
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "100%", width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: "5px solid hsl(var(--card))" }} />
        </div>
      )}

      {/* Remove button */}
      <button
        className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full hidden group-hover:flex items-center justify-center z-20 shadow"
        onPointerDown={(e) => { e.stopPropagation(); onRemove() }}
      ><X className="w-2.5 h-2.5" /></button>
    </div>
  )
}

function EmptySlot() {
  return (
    <div className="flex flex-col items-center opacity-40" style={{ width: 76 }}>
      <div className="w-9 h-9 rounded-lg border-2 flex items-center justify-center"
        style={{ borderColor: "hsl(var(--border))", borderStyle: "dashed", background: "hsl(var(--muted))" }}>
        <Users className="w-3.5 h-3.5" style={{ color: "hsl(var(--muted-foreground))" }} />
      </div>
      <div className="text-[7px] mt-0.5 text-muted-foreground">空位</div>
    </div>
  )
}

export function DepartmentNode({ id, data, selected }: { id: string; data: DeptNodeData; selected?: boolean }) {
  const { label, memberIds, isCEO, roomType = "engineering" as RoomType } = data
  const level = data.level ?? 1
  const { activeProjects, startProject, upgradeDept, deptProjectCounts, prestige, adjBuffs } = useCanvasGame()
  const activeProject = activeProjects[id]
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(label)
  const inputRef = useRef<HTMLInputElement>(null)

  const def = ROOM_DEFS[roomType as RoomType] ?? ROOM_DEFS.engineering
  const slotCount = level   // LV1=1, LV2=2, LV3=3
  const projPct = activeProject ? (activeProject.elapsed / activeProject.totalDuration) * 100 : 0

  const upgradeCheck = level < 3
    ? canUpgrade(level, roomType as RoomType, prestige, memberIds.length, deptProjectCounts[id] ?? 0)
    : { ok: false, reason: "已满级" }
  const nextCost = upgradeCost(level, roomType as RoomType)

  const staffMult = memberIds.length === 0 ? 0 : (0.5 + memberIds.length * 0.5)
  // Ability multiplier: 1.0 + avg_relevant_stat / STAT_MAX
  // tech→engineering/ai_lab/etc, creativity→design/media/marketing, service→ops/product/user_research
  const primaryStat = ROOM_PRIMARY_STAT[roomType as RoomType]
  const abilityMult = (() => {
    if (!primaryStat || primaryStat === "stamina" || primaryStat === "learning" || memberIds.length === 0) return 1.0
    const avgStat = memberIds.reduce((sum, mid) => {
      const p = CHAR_PROFILES[mid]
      return sum + ((p?.stats[primaryStat] ?? 0) as number)
    }, 0) / memberIds.length
    return 1.0 + avgStat / STAT_MAX
  })()
  const LABELS: Record<string, string> = { prestige: "声望", compute: "算力", funds: "资金", creativity: "创意" }
  const produces = Object.entries(def.produces ?? {}).filter(([, v]) => v > 0)

  // Adjacency buffs active for this node
  const myBuffs = adjBuffs.filter((b) => b.nodeIdA === id || b.nodeIdB === id)

  useEffect(() => { setDraft(label) }, [label])
  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])

  const commitRename = () => {
    setEditing(false)
    document.dispatchEvent(new CustomEvent("dept-rename", { detail: { id, label: draft.trim() || label }, bubbles: true }))
  }
  const onDragOver = (e: React.DragEvent) => {
    if (isCEO) return
    e.preventDefault(); e.dataTransfer.dropEffect = "copy"
  }
  const onDrop = (e: React.DragEvent) => {
    if (isCEO) return
    e.preventDefault(); e.stopPropagation()
    const memberId = e.dataTransfer.getData("memberId")
    if (!memberId) return
    document.dispatchEvent(new CustomEvent("dept-drop-member", { detail: { nodeId: id, memberId }, bubbles: true }))
  }
  const [showInfo, setShowInfo] = useState(false)

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    document.dispatchEvent(new CustomEvent("dept-context-menu", {
      detail: { nodeId: id, x: e.clientX, y: e.clientY },
      bubbles: true,
    }))
  }

  // Listen for "show info" event targeted at this node
  useEffect(() => {
    const handler = (e: Event) => {
      const ev = e as CustomEvent<{ nodeId: string }>
      if (ev.detail.nodeId === id) setShowInfo(true)
    }
    document.addEventListener("dept-show-info", handler)
    return () => document.removeEventListener("dept-show-info", handler)
  }, [id])

  // ── CEO office — same structure as normal dept card
  if (isCEO) {
    return (
      <div className="relative" style={{ width: CARD_SIZE }}>
        <div
          className={`relative flex flex-col transition-transform ${selected ? "scale-[1.03]" : ""}`}
          style={{
            width: CARD_SIZE,
            height: CARD_SIZE,
            borderRadius: 20,
            border: selected ? `2px solid hsl(var(--primary))` : `2px solid hsl(var(--border))`,
            background: "hsl(var(--card))",
            boxShadow: selected
              ? `0 0 0 3px hsl(var(--primary) / 0.4), 0 2px 0 hsl(var(--border)), 0 4px 12px hsl(var(--border) / 0.5)`
              : `0 2px 0 hsl(var(--border)), 0 4px 12px hsl(var(--border) / 0.3)`,
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <Handle type="source" position={Position.Right} style={{ opacity: 0, pointerEvents: "none" }} />
          <Handle type="target" position={Position.Left} style={{ opacity: 0, pointerEvents: "none" }} />

          {/* Header — warm light tone */}
          <div className="flex items-center gap-1.5 px-2.5 py-2 shrink-0">
            <span className="text-sm shrink-0">👑</span>
            <span className="font-black text-[11px] flex-1 truncate text-foreground">总经理室</span>
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
              style={{ color: "hsl(var(--primary))", background: "hsl(var(--primary) / 0.12)" }}>BOSS</span>
          </div>

          {/* Color strip — primary mint green for CEO */}
          <div className="shrink-0 mx-3" style={{ height: 3, borderRadius: 2, background: "hsl(var(--primary))" }} />

          {/* Body */}
          <div className="flex items-center justify-center flex-1 gap-3 px-3" style={{ background: "hsl(var(--secondary))" }}>
            <img src={ROOM_ITEM_ICONS.engineering} alt="" className="w-10 h-10 object-contain shrink-0 drop-shadow-sm"
              style={{ imageRendering: "pixelated" }} />
            <div className="flex flex-col gap-1 flex-1">
              <div className="flex items-center justify-between rounded-lg px-2 py-1"
                style={{ background: "hsl(var(--muted))" }}>
                <span className="text-[9px] font-medium text-primary">全局声望</span>
                <span className="text-[11px] font-black text-primary">+25%</span>
              </div>
            </div>
          </div>

          {/* No slots for CEO */}
          <div className="px-2 pb-2 shrink-0 border-t border-border">
            <div className="text-[8px] text-center py-1 text-muted-foreground">指挥中枢</div>
          </div>
        </div>
      </div>
    )
  }

  // ── Normal department ──────────────────
  const cardRef = useRef<HTMLDivElement>(null)
  const [infoPos, setInfoPos] = useState<{ x: number; y: number } | null>(null)

  // Recalculate portal position whenever showInfo opens
  useEffect(() => {
    if (!showInfo || !cardRef.current) { setInfoPos(null); return }
    const rect = cardRef.current.getBoundingClientRect()
    setInfoPos({ x: rect.right + 10, y: rect.top })
  }, [showInfo])

  return (
    <div className="relative" style={{ width: CARD_SIZE }}>
    {/* Info panel — Portal to document.body so it's always on top */}
    {showInfo && infoPos && createPortal(
      <div
        data-dept-info="true"
        className="fixed"
        style={{ left: infoPos.x, top: infoPos.y, zIndex: 99999, pointerEvents: "all" }}
        onMouseLeave={() => setShowInfo(false)}
      >
        <DeptInfoTooltip id={id} roomType={roomType as RoomType} level={level} memberIds={memberIds} def={def} myBuffs={myBuffs} />
      </div>,
      document.body,
    )}
    <div
      ref={cardRef}
      className={`relative flex flex-col transition-transform ${selected ? "scale-[1.03]" : ""}`}
      style={{
        width: CARD_SIZE,
        height: CARD_SIZE,
        borderRadius: 20,
        border: selected ? `2px solid hsl(var(--primary))` : `2px solid hsl(var(--border))`,
        background: "hsl(var(--card))",
        boxShadow: selected
          ? `0 0 0 3px hsl(var(--primary) / 0.4), 0 2px 0 hsl(var(--border)), 0 4px 12px hsl(var(--border) / 0.5)`
          : `0 2px 0 hsl(var(--border)), 0 4px 12px hsl(var(--border) / 0.3)`,
      }}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
      onMouseLeave={() => setShowInfo(false)}
    >
      {[Position.Right, Position.Left, Position.Bottom, Position.Top].map((pos) => (
        <Handle key={pos} type={pos === Position.Right || pos === Position.Bottom ? "source" : "target"} position={pos}
          style={{ opacity: 0, pointerEvents: "none" }} />
      ))}

      {/* Header — transparent bg, dept icon + name */}
      <div className="flex items-center gap-1.5 px-2.5 py-2 shrink-0" style={{ borderRadius: "18px 18px 0 0" }}>
        <span className="text-sm shrink-0">{def.icon}</span>
        <div className="flex-1 min-w-0">
          {editing ? (
            <input ref={inputRef} value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === "Enter") commitRename() }}
              className="bg-card font-black text-[11px] rounded px-1 outline-none w-full text-foreground"
              onClick={(e) => e.stopPropagation()} />
          ) : (
            <span className="font-black text-[11px] truncate block text-foreground">{label}</span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[8px] font-bold px-1 py-0.5 rounded-full"
            style={{ color: "hsl(var(--primary))", background: "hsl(var(--primary) / 0.12)" }}>Lv{level}</span>
          <button className="text-muted-foreground hover:text-foreground" onPointerDown={(e) => { e.stopPropagation(); setEditing(true) }}>
            <Pencil className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Dept color strip — narrow bar just below header */}
      <div className="shrink-0 mx-3"
        style={{ height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${def.color}cc, ${def.color}44)` }} />

      {/* Center: AC item icon LEFT, output RIGHT */}
      <div className="flex items-center justify-center flex-1 gap-3 px-3" style={{ background: "hsl(var(--secondary))" }}>
        <img
          src={ROOM_ITEM_ICONS[roomType as RoomType] ?? ROOM_ITEM_ICONS.engineering}
          alt={def.label}
          className="w-10 h-10 object-contain shrink-0 drop-shadow-sm"
          style={{ imageRendering: "pixelated" }}
        />
        {memberIds.length === 0 ? (
          /* No member hint */
          <div className="flex flex-col gap-0.5 flex-1 items-center justify-center"
            style={{ animation: "btn-breathe 3s ease-in-out infinite" }}>
            <div className="text-[9px] font-bold text-center text-primary">
              拖入成员
            </div>
            <div className="text-[8px] text-center text-muted-foreground">
              开始运营
            </div>
          </div>
        ) : produces.length > 0 && (
          <div className="flex flex-col gap-0.5 flex-1">
            {produces.slice(0, 2).map(([key, base]) => {
              const amount = Math.round(base * staffMult * abilityMult * 20)
              const COLORS: Record<string, string> = {
                prestige: "#d97706", compute: "#2563eb", funds: "#059669", creativity: "#db2777"
              }
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-[9px] font-medium opacity-60" style={{ color: COLORS[key] ?? "#666" }}>{LABELS[key] ?? key}</span>
                  <span className="text-[11px] font-black" style={{ color: COLORS[key] ?? "#333" }}>+{amount}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
      {activeProject && (
        <div className="px-2.5 py-1 shrink-0 border-t border-border">
          <div className="flex items-center justify-between text-[8px] mb-0.5">
            <div className="flex items-center gap-1 text-primary truncate">
              <Loader2 className="w-2 h-2 animate-spin shrink-0" style={{ color: def.color }} />
              <span className="truncate">{activeProject.name}</span>
            </div>
            <span className="text-muted-foreground">{scoreLabel(activeProject.score).label}</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "hsl(var(--muted))" }}>
            <div className="h-full rounded-full transition-[width] duration-1000 ease-linear"
              style={{ width: `${projPct}%`, background: def.color }} />
          </div>
        </div>
      )}

      {/* Character slots — horizontal wrap, fixed size tiles */}
      <div className="px-2 pb-2 shrink-0 border-t border-border">
        <div className="flex flex-wrap gap-1 justify-center pt-1.5">
          {Array.from({ length: slotCount }).map((_, i) => {
            const mid = memberIds[i]
            return mid
              ? <MemberRow
                  key={mid}
                  memberId={mid}
                  roomType={roomType as RoomType}
                  onRemove={() => document.dispatchEvent(new CustomEvent("dept-remove-member", { detail: { nodeId: id, memberId: mid }, bubbles: true }))}
                  onClick={() => document.dispatchEvent(new CustomEvent("char-profile-open", { detail: { cardId: mid }, bubbles: true }))}
                />
              : <EmptySlot key={`empty-${i}`} />
          })}
        </div>
        {level < 3 && upgradeCheck.ok && (
          <button onClick={(e) => { e.stopPropagation(); upgradeDept(id) }}
            className="mt-1.5 w-full py-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 bg-amber-50 text-amber-700 border border-amber-300 hover:bg-amber-100 active:scale-95">
            <ArrowUp className="w-2.5 h-2.5" />升级 Lv{level}→{level+1}（{nextCost}⭐）
          </button>
        )}
      </div>

      {/* Adjacency buff tags */}
      {myBuffs.length > 0 && (
        <div className="absolute left-0 right-0 flex flex-wrap gap-1 px-1 pointer-events-none"
          style={{ top: CARD_SIZE + 4 }}>
          {myBuffs.map((buff) => (
            <span key={buff.id + buff.nodeIdA}
              className="flex items-center gap-0.5 text-[8px] font-bold px-1.5 py-0.5 rounded-full text-white shadow-sm"
              style={{ background: "linear-gradient(135deg, #7c3aed, #2563eb)" }}>
              {buff.icon} {buff.name}
            </span>
          ))}
        </div>
      )}
    </div>
    </div>
  )
}

// ── Dept info tooltip ──────────────────────────────────────
function DeptInfoTooltip({ id, roomType, level, memberIds, def, myBuffs }: {
  id: string
  roomType: RoomType
  level: number
  memberIds: string[]
  def: typeof ROOM_DEFS[RoomType]
  myBuffs: Array<{ icon: string; name: string; effect: string }>
}) {
  const STAT_LABELS_MAP: Record<string, string> = {
    tech: "技术", creativity: "创意", service: "服务", learning: "学习", stamina: "体力",
    aesthetics: "审美", fortune: "运势",
  }
  const COST_ICONS: Record<string, string> = { prestige: "⭐", compute: "⚡", funds: "💰", creativity: "💡" }

  return (
    <div className="w-56 text-left rounded-2xl shadow-2xl border p-3.5"
      style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 8px 32px hsl(var(--foreground) / 0.15)" }}>
      {/* Dept name + desc */}
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-lg">{def.icon}</span>
        <div>
          <div className="font-black text-sm text-foreground">{def.label}</div>
          <div className="text-[9px] text-muted-foreground">{def.desc}</div>
        </div>
      </div>

      {/* Level */}
      <div className="text-[9px] text-muted-foreground mb-2">
        等级 Lv{level} · {memberIds.length} 名成员
      </div>

      {/* Specialty — stat bonuses */}
      {def.specialty.length > 0 && (
        <div className="mb-2">
          <div className="text-[9px] font-bold text-foreground/70 mb-1">属性成长</div>
          <div className="flex flex-wrap gap-1">
            {def.specialty.map(s => (
              <span key={s} className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                {STAT_LABELS_MAP[s] ?? s} ↑
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Resource output */}
      <div className="mb-2">
        <div className="text-[9px] font-bold text-foreground/70 mb-1">资源产出</div>
        {Object.entries(def.produces).filter(([, v]) => v > 0).map(([key, base]) => {
          const staffMult = memberIds.length === 0 ? 0 : (0.5 + memberIds.length * 0.5)
          const amount = Math.round(base * staffMult * 20)
          const labels: Record<string, string> = { prestige: "声望", compute: "算力", funds: "资金", creativity: "创意" }
          const resLabel = labels[key] ?? key
          return (
            <div key={key} className="flex items-center justify-between text-[9px] py-0.5">
              <span className="text-muted-foreground">{COST_ICONS[key]} {resLabel}</span>
              <span className="font-bold text-foreground">+{amount}</span>
            </div>
          )
        })}
      </div>

      {/* Active buffs */}
      {myBuffs.length > 0 && (
        <div>
          <div className="text-[9px] font-bold text-foreground/70 mb-1">相性 Buff</div>
          {myBuffs.map(b => (
            <div key={b.name} className="flex items-center gap-1 text-[9px] py-0.5">
              <span>{b.icon}</span>
              <span className="font-semibold text-primary">{b.name}</span>
              <span className="text-muted-foreground ml-auto">{b.effect}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
