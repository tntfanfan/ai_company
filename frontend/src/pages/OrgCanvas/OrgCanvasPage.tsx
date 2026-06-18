import {
  ReactFlow,
  Background,
  BackgroundVariant,
  type Node,
  type Edge,
  type NodeChange,
  type ReactFlowInstance,
  type ReactFlowProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { useRef, useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Plus,
  Trash2,
  RotateCcw,
  CircleUser,
  LogOut,
  Bot,
  Sparkles,
  Swords,
  ChevronLeft,
  ChevronRight,
  Layers,
  Wrench,
  X,
} from "lucide-react"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { CARD_POOL } from "@/lib/gameData"
import { SlimeAvatar } from "@/components/SlimeAvatar"
import { DepartmentNode } from "./nodes/DepartmentNode"
import { HeadquartersNode } from "./nodes/HeadquartersNode"
import { LeftPanel, BuildConfirmModal, BUILD_COST } from "./LeftPanel"
import { NewsTickerBar, makeProjectNews, makeEventNews, type NewsItem } from "./NewsTicker"
import { canUpgrade, upgradeCost, upgradeFullCost } from "./upgradeSystem"
import { DevelopPanel } from "./DevelopPanel"
import { useDevelopSystem } from "./dungeonSystem"
import { useGameProgress, fmt } from "./gameProgress"
import { TASK_DEFS } from "./tasks"
import { ROOM_DEFS, type RoomType } from "./canvasTypes"
import { CharProfile } from "./CharProfile"
import { Portfolio } from "./Portfolio"
import { AnnualSummary } from "./AnnualSummary"
import { CharTooltipContent, RoomTooltipContent, HoverTarget } from "./HoverCards"
import { CanvasCtx } from "./CanvasContext"
import { scoreLabel } from "./projectSystem"
import { calcCrossSystemStatus, fmtBonus } from "@/lib/crossSystemBonuses"
import type { DeptNodeData } from "./canvasTypes"
import type { useOrgCanvas } from "./useOrgCanvas"
import { Button, Card, Time } from "animal-island-ui"
import acItem035 from "animal-island-ui/items/item-035.png"
import acItem040 from "animal-island-ui/items/item-040.png"
import acItem022 from "animal-island-ui/items/item-022.png"

type VM = ReturnType<typeof useOrgCanvas>

const NODE_TYPES = { department: DepartmentNode, headquarters: HeadquartersNode } as const

const RARITY_BORDER: Record<string, string> = {
  R: "border-slate-300",
  SR: "border-sky-300",
  SSR: "border-fuchsia-300",
  UR: "border-amber-300",
}

export function OrgCanvasPage(p: VM) {
  const navigate = useNavigate()
  const rfRef = useRef<ReactFlowInstance<Node<DeptNodeData>, Edge> | null>(null)
  const [activeMenu, setActiveMenu] = useState<"develop" | "staff" | "action" | "info" | null>(null)
  const [buildPending, setBuildPending] = useState<import("./canvasTypes").RoomType | null>(null)
  const [newsQueue, setNewsQueue] = useState<NewsItem[]>([])
  const [deptCtxMenu, setDeptCtxMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null)
  const [recyclePending, setRecyclePending] = useState<{ nodeId: string; roomType: import("./canvasTypes").RoomType; label: string } | null>(null)
  const [developOpen, setDevelopOpen] = useState(false)
  const { activeExp, setActiveExp, completedIds, startExpedition, completeExpedition } = useDevelopSystem()
  const gameProgress = useGameProgress()

  const {
    account,
    accountReady,
    loginWithRunningHub,
    logoutRunningHub,
    nodes,
    onNodesChange,
    onNodeDragStop,
    ctxMenu,
    onPaneContextMenu,
    onHQContextMenu,
    closeCtxMenu,
    createDept,
    requestCreateDept,
    cancelCreate,
    pendingRoomPos,
    renameNode,
    addMemberToNode,
    removeMemberFromNode,
    deleteNode,
    resetCanvas,
    setDraggingMember,
    adjBuffs,
    collectedIds,
    allMembersInNodes,
    prestige,
    compute,
    funds,
    creativity,
    hqLevel,
    upgradeHQ,
    activeTasks,
    justCompleted,
    profileCardId,
    setProfileCardId,
    activeProjects,
    activeEvent,
    summaryData,
    setSummaryData,
    completedProjects,
    projectBurst,
    startProject,
    stamina,
    charBonus,
    setCharBonus,
    levelUpPop,
    deptProjectCounts,
    upgradeDept,
    setPrestige,
    setCompute,
    setFunds,
    setCreativity,
    dismissMember,
    trainMember,
    upgradeMember,
    sendToContest,
    contestStatus,
  } = p

  // listen to custom events from DepartmentNode
  useEffect(() => {
    const onRename = (e: Event) => {
      const ev = e as CustomEvent<{ id: string; label: string }>
      renameNode(ev.detail.id, ev.detail.label)
    }
    const onDropMember = (e: Event) => {
      const ev = e as CustomEvent<{ nodeId: string; memberId: string }>
      addMemberToNode(ev.detail.nodeId, ev.detail.memberId)
    }
    const onRemoveMember = (e: Event) => {
      const ev = e as CustomEvent<{ nodeId: string; memberId: string }>
      removeMemberFromNode(ev.detail.nodeId, ev.detail.memberId)
    }
    const onNodeCtx = (e: Event) => {
      const ev = e as CustomEvent<{ nodeId: string; x: number; y: number }>
      setDeptCtxMenu({ x: ev.detail.x, y: ev.detail.y, nodeId: ev.detail.nodeId })
    }
    const onHQCtx = (e: Event) => {
      const ev = e as CustomEvent<{ nodeId: string; x: number; y: number; flowPos: { x: number; y: number } }>
      onHQContextMenu(
        { clientX: ev.detail.x, clientY: ev.detail.y, preventDefault: () => {}, stopPropagation: () => {} } as unknown as React.MouseEvent,
        ev.detail.flowPos,
      )
    }
    document.addEventListener("dept-rename", onRename)
    document.addEventListener("dept-drop-member", onDropMember)
    document.addEventListener("dept-remove-member", onRemoveMember)
    document.addEventListener("dept-context-menu", onNodeCtx)
    document.addEventListener("hq-context", onHQCtx)
    return () => {
      document.removeEventListener("dept-rename", onRename)
      document.removeEventListener("dept-drop-member", onDropMember)
      document.removeEventListener("dept-remove-member", onRemoveMember)
      document.removeEventListener("dept-context-menu", onNodeCtx)
      document.removeEventListener("hq-context", onHQCtx)
    }
  }, [renameNode, addMemberToNode, removeMemberFromNode, deleteNode, onHQContextMenu])

  const handlePaneCtxMenu = useCallback(
    (event: MouseEvent | React.MouseEvent) => {
      event.preventDefault()
      const rf = rfRef.current
      if (!rf) return
      const pos = rf.screenToFlowPosition({ x: event.clientX, y: event.clientY })
      onPaneContextMenu(event as React.MouseEvent, pos)
    },
    [onPaneContextMenu],
  )

  const createAtCenter = useCallback(() => {
    const rf = rfRef.current
    const pos = rf
      ? rf.screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 - 60 })
      : { x: 200, y: 200 }
    requestCreateDept(pos)
  }, [requestCreateDept])

  const startDrag = useCallback(
    (e: React.DragEvent, cardId: string) => {
      e.dataTransfer.setData("memberId", cardId)
      e.dataTransfer.effectAllowed = "copy"
      setDraggingMember(cardId)
    },
    [setDraggingMember],
  )
  const endDrag = useCallback(() => setDraggingMember(null), [setDraggingMember])

  // Push events into news queue
  useEffect(() => {
    if (!projectBurst) return
    setNewsQueue(q => [...q, {
      id: `proj-${Date.now()}`,
      text: makeProjectNews({
        memberIds: projectBurst.memberIds,
        roomType: projectBurst.roomType,
        score: projectBurst.score,
        prestige: projectBurst.prestige,
      })
    }])
  }, [projectBurst])

  useEffect(() => {
    if (!activeEvent) return
    setNewsQueue(q => [...q, {
      id: `evt-${Date.now()}`,
      text: makeEventNews({
        title: activeEvent.title,
        body: activeEvent.body,
        type: activeEvent.type,
        prestigeEffect: activeEvent.prestigeEffect,
      })
    }])
  }, [activeEvent])

  const crossStatus = calcCrossSystemStatus()

  return (
    <TooltipProvider delayDuration={150}>
      <style>{`
        .react-flow__node-department { padding: 0 !important; box-shadow: none !important; outline: none !important; }
        .react-flow__node-headquarters { padding: 0 !important; box-shadow: none !important; outline: none !important; }
        .react-flow__node { outline: none !important; }
        .react-flow__node.selected { outline: none !important; }
        .react-flow__pane { cursor: default !important; }
        @keyframes bubble-pop {
          from { opacity: 0; transform: scale(0.7) translateX(-4px); }
          to   { opacity: 1; transform: scale(1) translateX(0); }
        }
        @keyframes ticker-scroll {
          0%   { transform: translateX(100%) translateY(-50%); }
          100% { transform: translateX(-100%) translateY(-50%); }
        }
        @keyframes resource-float {
          0%   { opacity: 0; transform: translateY(0) scale(0.8); }
          15%  { opacity: 1; transform: translateY(-4px) scale(1); }
          80%  { opacity: 1; transform: translateY(-22px) scale(1); }
          100% { opacity: 0; transform: translateY(-30px) scale(0.9); }
        }
      `}</style>

      <div
        className="fixed inset-0 flex flex-col font-sans overflow-hidden bg-background"
      >
        {/* ── Top bar ─────────────────────────────────────────── */}
        <header className="relative z-20 flex items-center gap-0 h-12 border-b border-border bg-card/95 backdrop-blur shrink-0">
          {/* Yellow news ticker */}
          <NewsTickerBar externalNews={newsQueue} />
          {/* Time display */}
          <div className="hidden lg:flex items-center ml-2 shrink-0 text-primary">
            <Time className="text-[10px] font-bold" />
          </div>
          {/* 4 Resources — AC Card chips */}
          <div className="ml-auto hidden md:flex items-center gap-1 px-2">
            {([
              { icon: "⭐", label: "声望",  value: prestige,   color: "app-yellow" as const },
              { icon: "⚡", label: "算力",  value: compute,    color: "app-blue"   as const },
              { icon: "💰", label: "资金",  value: funds,      color: "app-green"  as const },
              { icon: "💡", label: "创意",  value: creativity, color: "purple"     as const },
            ]).map(({ icon, label, value, color }) => (
              <Card key={label} color={color} className="!rounded-full !py-0 !px-0">
                <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5">
                  <span>{icon}</span>
                  <span className="hidden lg:inline text-[9px] opacity-80">{label}</span>
                  <span className="font-black">{Math.floor(value)}</span>
                </span>
              </Card>
            ))}
          </div>
          <Card color="app-teal" className="!rounded-full !py-0 !px-0 ml-1 shrink-0">
            <span className="text-[10px] font-black px-2 py-0.5 block">LV{hqLevel}</span>
          </Card>
          {/* RH login */}
          {!accountReady ? (
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground"><Bot className="w-3.5 h-3.5 animate-spin" /></div>
          ) : account ? (
            <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg pl-1.5 pr-2 py-1">
              <div className="w-6 h-6 rounded-md overflow-hidden bg-muted flex items-center justify-center shrink-0">
                {account.avatar ? <img src={account.avatar} alt="" className="w-full h-full object-cover" /> : <CircleUser className="w-3.5 h-3.5 text-muted-foreground" />}
              </div>
              <span className="text-[11px] font-medium truncate max-w-[80px] hidden sm:block">{account.displayName}</span>
              <button onClick={logoutRunningHub} className="text-muted-foreground hover:text-foreground"><LogOut className="w-3.5 h-3.5" /></button>
            </div>
          ) : (
            <button onClick={loginWithRunningHub} className="flex items-center gap-1 px-3 h-8 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90">
              <CircleUser className="w-3.5 h-3.5" />登录
            </button>
          )}
          {/* Save + Home buttons — same size, with gap from login */}
          <div className="flex items-center gap-1.5 ml-2">
            <button
              onClick={() => {
                const event = new CustomEvent("manual-save")
                document.dispatchEvent(event)
                const btn = document.getElementById("save-btn")
                if (btn) { btn.textContent = "✓ 已保存"; setTimeout(() => { if (btn) btn.textContent = "保存进度" }, 1500) }
              }}
              id="save-btn"
              className="h-8 px-3 rounded-lg text-xs font-semibold transition-all active:scale-95 btn-hover-breathe"
              style={{ minWidth: 72, background: "hsl(50 35% 95%)", color: "hsl(176 50% 35%)", border: "1px solid hsl(38 20% 82%)" }}
            >
              保存进度
            </button>
            <button
              onClick={() => navigate("/")}
              className="h-8 px-3 rounded-lg text-xs font-semibold transition-all active:scale-95 btn-hover-breathe"
              style={{ minWidth: 72, background: "hsl(50 35% 95%)", color: "hsl(176 50% 35%)", border: "1px solid hsl(38 20% 82%)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "hsl(176 75% 42%)"; e.currentTarget.style.borderColor = "hsl(176 45% 28%)" }}
              onMouseLeave={e => { e.currentTarget.style.color = "hsl(176 50% 35%)"; e.currentTarget.style.borderColor = "hsl(38 20% 82%)" }}
            >
              主页
            </button>
          </div>
        </header>

        {/* ── Canvas (full area) ───────────────────────────── */}
        <div className="flex-1 relative overflow-hidden" onClick={() => { closeCtxMenu(); setActiveMenu(null); setDeptCtxMenu(null) }}>
          <CanvasCtx.Provider value={{ activeProjects, stamina, charBonus, startProject, upgradeDept, deptProjectCounts, prestige, adjBuffs }}>
            <ReactFlow
              nodes={nodes}
              edges={[]}
              onNodesChange={onNodesChange as (changes: NodeChange[]) => void}
              onNodeDragStop={onNodeDragStop as (e: React.MouseEvent, node: Node) => void}
              nodeTypes={NODE_TYPES as ReactFlowProps["nodeTypes"]}
              onInit={(instance) => { rfRef.current = instance as ReactFlowInstance<Node<DeptNodeData>, Edge> }}
              onPaneContextMenu={(e) => e.preventDefault()}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              minZoom={0.2}
              maxZoom={2.5}
              deleteKeyCode={null}
            >
              <Background variant={BackgroundVariant.Dots} gap={28} size={1.2} color="hsl(38 30% 78%)" />
            </ReactFlow>
          </CanvasCtx.Provider>

          {/* ── AC item decorations floating on canvas corners ── */}
          <div className="absolute bottom-16 right-6 pointer-events-none opacity-20 select-none z-0 text-primary"
            style={{ animation: "float-y 4s ease-in-out infinite" }}>
            <img src={acItem035} alt="" className="w-12 h-12 object-contain" style={{ imageRendering: "pixelated" }} />
          </div>
          <div className="absolute bottom-20 right-20 pointer-events-none opacity-15 select-none z-0"
            style={{ animation: "float-y 5.5s ease-in-out infinite 1.2s" }}>
            <img src={acItem040} alt="" className="w-10 h-10 object-contain" style={{ imageRendering: "pixelated" }} />
          </div>
          <div className="absolute top-16 right-8 pointer-events-none opacity-12 select-none z-0"
            style={{ animation: "float-y 6s ease-in-out infinite 0.8s" }}>
            <img src={acItem022} alt="" className="w-9 h-9 object-contain" style={{ imageRendering: "pixelated" }} />
          </div>

          {/* ── Floating left menu: LEFT TOP position ── */}
          <div className="absolute left-3 top-3 z-30 flex items-start gap-0" onClick={e => e.stopPropagation()}>
            {/* Button column — AC Button components */}
            <div className="flex flex-col gap-2 text-primary" style={{ minWidth: 96 }}>
              <Button
                type={developOpen ? "primary" : "default"}
                onClick={() => setDevelopOpen(!developOpen)}
                style={{ width: "100%" }}
              >
                🗺️ 开发
              </Button>
              {([
                { id: "develop" as const, label: "🏗️ 建造" },
                { id: "staff"   as const, label: "👥 职员" },
                { id: "action"  as const, label: "⚡ 行动" },
                { id: "info"    as const, label: "📊 信息" },
              ]).map(btn => (
                <Button key={btn.id}
                  type={activeMenu === btn.id ? "primary" : "default"}
                  onClick={() => setActiveMenu(activeMenu === btn.id ? null : btn.id)}
                  style={{ width: "100%" }}
                >
                  {btn.label}
                </Button>
              ))}
              <Button type="default"
                onClick={() => {
                  const tip = document.createElement("div")
                  tip.textContent = "🚧 正在施工中"
                  tip.style.cssText = "position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:hsl(50 60% 95%);color:hsl(28 55% 32%);border:1.5px solid hsl(176 40% 65%);padding:6px 16px;border-radius:12px;font-size:12px;font-weight:bold;z-index:9999;pointer-events:none;animation:fade-up 0.3s both"
                  document.body.appendChild(tip)
                  setTimeout(() => tip.remove(), 2000)
                }}
                style={{ width: "100%" }}
              >
                🎒 道具
              </Button>
            </div>

            {/* Panel — extends to the RIGHT */}
            {activeMenu && (
              <div
                className="rounded-2xl rounded-tl-none shadow-2xl border border-primary/25 bg-card/98 backdrop-blur flex flex-col"
                style={{ width: 220, maxHeight: "calc(100vh - 60px)" }}
                onClick={e => e.stopPropagation()}
              >
                <LeftPanel
                  tab={activeMenu}
                  collectedIds={collectedIds}
                  allMembersInNodes={allMembersInNodes}
                  startDrag={startDrag}
                  endDrag={endDrag}
                  completedProjects={completedProjects}
                  adjBuffs={adjBuffs}
                  prestige={prestige}
                  compute={compute}
                  funds={funds}
                  creativity={creativity}
                  hqLevel={hqLevel}
                  createDept={createDept}
                  upgradeHQ={upgradeHQ}
                  nodes={nodes}
                  navigate={navigate}
                  activeTasks={activeTasks}
                  justCompleted={justCompleted}
                  onBuildConfirm={(roomType) => { setBuildPending(roomType); setActiveMenu(null) }}
                  dismissMember={dismissMember}
                  trainMember={trainMember}
                  upgradeMember={upgradeMember}
                  sendToContest={sendToContest}
                  contestStatus={contestStatus}
                  charBonus={charBonus}
                />
              </div>
            )}
          </div>

          {/* Level-up pop */}
          {levelUpPop && (
            <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground rounded-xl px-4 py-2 text-sm font-bold shadow-lg animate-fade-up">
              ⬆ {CARD_POOL.find(c=>c.id===levelUpPop.cardId)?.name ?? levelUpPop.cardId} 属性提升！
            </div>
          )}

          {/* Dept right-click menu */}
          {deptCtxMenu && (() => {
            const node = nodes.find(n => n.id === deptCtxMenu.nodeId)
            const level = (node?.data.level as number) ?? 1
            const roomType = node?.data.roomType as import("./canvasTypes").RoomType
            const memberCount = (node?.data.memberIds as string[])?.length ?? 0
            const deptProjects = deptProjectCounts[deptCtxMenu.nodeId] ?? 0
            const upgradeCheck = level < 3 ? canUpgrade(level, roomType, prestige, memberCount, deptProjects, compute, funds, creativity) : { ok: false, reason: "已满级" }
            const fullCost = upgradeFullCost(level, roomType)
            const upCost = fullCost?.prestige ?? 0
            return (
            <div className="fixed z-50 bg-card border border-border rounded-xl shadow-lg p-1 min-w-[160px]"
              style={{ top: deptCtxMenu.y, left: deptCtxMenu.x }}
              onClick={e => e.stopPropagation()}>
              <button
                className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted text-left"
                onClick={() => {
                  document.dispatchEvent(new CustomEvent("dept-show-info", { detail: { nodeId: deptCtxMenu.nodeId }, bubbles: true }))
                  setDeptCtxMenu(null)
                }}
              >
                查看信息
              </button>
              {level < 3 && !node?.data.isCEO && (
                <button
                  className={`w-full px-3 py-2 text-sm rounded-lg text-left transition-colors ${
                    upgradeCheck.ok ? "hover:bg-muted text-foreground" : "text-muted-foreground cursor-not-allowed"
                  }`}
                  onClick={() => {
                    if (upgradeCheck.ok) { upgradeDept(deptCtxMenu.nodeId) }
                    setDeptCtxMenu(null)
                  }}
                  title={upgradeCheck.ok ? upgradeCheck.reason ?? "" : upgradeCheck.reason}
                >
                  升级部门
                  {!upgradeCheck.ok && <span className="text-[10px] ml-1 text-muted-foreground">（{upgradeCheck.reason}）</span>}
                </button>
              )}
              {level >= 3 && !node?.data.isCEO && (
                <div className="px-3 py-2 text-[10px] text-muted-foreground">已满级</div>
              )}
              <div className="border-t border-border my-1" />
              <button
                className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted text-left text-destructive"
                onClick={() => {
                  if (node) {
                    setRecyclePending({
                      nodeId: deptCtxMenu.nodeId,
                      roomType: node.data.roomType as import("./canvasTypes").RoomType,
                      label: node.data.label,
                    })
                  }
                  setDeptCtxMenu(null)
                }}
              >
                回收部门
              </button>
            </div>
            )
          })()}

          {/* Right-click context menu — pane only, HQ right-click disabled */}
          {ctxMenu && ctxMenu.type !== "hq" && (
            <div className="fixed z-50 bg-card border border-border rounded-xl shadow-lg p-1 min-w-[180px]" style={{ top: ctxMenu.y, left: ctxMenu.x }}>
              <button className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted text-left" onClick={() => requestCreateDept(ctxMenu.pos)}>
                <Plus className="w-4 h-4 text-primary" />新建容器
              </button>
              <button className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted text-left text-destructive" onClick={resetCanvas}>
                <Trash2 className="w-4 h-4" />清空画布
              </button>
            </div>
          )}
        </div>

        {summaryData && <AnnualSummary data={summaryData} onClose={() => setSummaryData(null)} />}

        {/* ── 开发副本弹层 ── */}
        <DevelopPanel
          visible={developOpen}
          prestige={prestige}
          collectedIds={collectedIds}
          activeExp={activeExp}
          completedIds={completedIds}
          onStart={(stage, memberIds) => startExpedition(stage, memberIds)}
          onClose={() => setDevelopOpen(false)}
          onReward={(rewards) => {
            setPrestige((p) => (Number.isFinite(p) ? p : 0) + rewards.prestige)
            setCompute((c) => c + rewards.compute)
            setFunds((f) => f + rewards.funds)
            setCreativity((cr) => cr + rewards.creativity)
          }}
          onStatBoost={(cardId, stat, amount) => {
            setCharBonus((cb) => {
              const m = cb[cardId] ?? {}
              return { ...cb, [cardId]: { ...m, [stat]: (m[stat] ?? 0) + amount } }
            })
          }}
          setActiveExp={setActiveExp}
          addCompletedId={completeExpedition}
        />

        {/* ── 回收确认弹窗 ── */}
        {recyclePending && (() => {
          const cost = BUILD_COST[recyclePending.roomType]
          const ICONS: Record<string, string> = { prestige: "⭐", compute: "⚡", funds: "💰", creativity: "💡" }
          const LABELS: Record<string, string> = { prestige: "声望", compute: "算力", funds: "资金", creativity: "创意" }
          const def = ROOM_DEFS[recyclePending.roomType]
          const refundEntries = Object.entries(cost ?? {}).filter(([, v]) => v > 0)
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
              onClick={() => setRecyclePending(null)}>
              <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-6 w-80" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl">{def?.icon ?? "🏠"}</span>
                  <div>
                    <div className="font-black text-base text-gray-900">回收 {recyclePending.label}？</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">操作不可撤销，成员会自动撤离</div>
                  </div>
                </div>

                {/* Refund breakdown */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                  <div className="text-[10px] font-bold text-amber-700 mb-2">返还资源（建造消耗 × 75%）</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {refundEntries.map(([key, val]) => (
                      <div key={key} className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                        <span>{ICONS[key]}</span>
                        <span>{LABELS[key]}</span>
                        <span className="ml-auto text-green-600">+{Math.floor(val * 0.75)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <button onClick={() => setRecyclePending(null)}
                    className="flex-1 py-2 rounded-xl border border-border text-sm font-bold text-muted-foreground hover:bg-muted transition-all">
                    取消
                  </button>
                  <button
                    className="flex-1 py-2 rounded-xl text-sm font-black text-white transition-all active:scale-95"
                    style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)" }}
                    onClick={() => { deleteNode(recyclePending.nodeId); setRecyclePending(null) }}
                  >
                    确认回收
                  </button>
                </div>
              </div>
            </div>
          )
        })()}

        {/* ── 建造确认弹窗 ── */}
        {buildPending && (
          <BuildConfirmModal
            roomType={buildPending}
            nodes={nodes}
            prestige={prestige}
            compute={compute}
            funds={funds}
            creativity={creativity}
            onCancel={() => setBuildPending(null)}
            onConfirm={() => {
              // Deduct build costs
              const cost = BUILD_COST[buildPending!]
              if (cost) {
                setPrestige(p => Math.max(0, (Number.isFinite(p) ? p : 0) - (cost.prestige ?? 0)))
                setCompute(c => Math.max(0, c - (cost.compute ?? 0)))
                setFunds(f => Math.max(0, f - (cost.funds ?? 0)))
                setCreativity(cr => Math.max(0, cr - (cost.creativity ?? 0)))
              }
              createDept({ x: 200, y: 200 }, buildPending!)
              setBuildPending(null)
            }}
          />
        )}

        {pendingRoomPos && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={cancelCreate}>
            <div className="bg-card border border-border rounded-2xl shadow-xl p-5 w-[340px]" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <span className="font-display font-bold text-base">选择部门类型</span>
                <button onClick={cancelCreate} className="w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries(ROOM_DEFS) as Array<[RoomType, typeof ROOM_DEFS[RoomType]]>).map(([type, def]) => (
                  <HoverTarget key={type} popup={() => (
                    <RoomTooltipContent roomType={type} level={1} memberCount={0} deptProjects={0} effectiveRate="0" upgradeCheckReason="" nextCost={0} />
                  )}>
                    <button onClick={() => createDept(pendingRoomPos, type)}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-background hover:bg-muted text-left transition-colors">
                      <span className="text-xl shrink-0">{def.icon}</span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold truncate">{def.label}</span>
                        <span className="text-[9px] text-muted-foreground">{def.desc.slice(0, 16)}…</span>
                      </div>
                    </button>
                  </HoverTarget>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Character profile popup — portal-based, appears near cursor */}
        {profileCardId && (
          <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
            <div className="pointer-events-auto" style={{ position: "fixed", right: 16, top: 60 }}>
              <CharProfile cardId={profileCardId} onClose={() => setProfileCardId(null)} />
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
