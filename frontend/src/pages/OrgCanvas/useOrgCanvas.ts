import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  applyNodeChanges,
  type Node,
  type NodeChange,
} from "@xyflow/react"
import { fetchRhAccountInfo, redirectToRhLogin, logoutRhAccount, decodeRhToken, type RhAccountInfo } from "@/lib/rhLogin"
import { pb } from "@/lib/pb"
import { calcRoomOutput, CHAR_PROFILES, ROOM_PRIMARY_STAT, calcStatGrowth, STAT_MAX } from "@/lib/characterData"
import { calcCrossSystemStatus } from "@/lib/crossSystemBonuses"
import {
  CANVAS_SAVE_KEY, DEPT_COLORS, ROOM_DEFS, calcAdjBuffs, hqSlotsForLevel, hqUpgradeCost,
  type DeptNodeData, type RoomType, type ResourceType, type AdjBuffDef,
} from "./canvasTypes"
import {
  TASK_DEFS,
  STUDIO_SAVE_KEY,
  makeDefaultStudio,
  pickNextTask,
  type StudioSave,
} from "./tasks"
import {
  generateProjectName,
  calcProjectDuration,
  calcProjectScore,
  calcPrestigeBurst,
  type ActiveProject,
  type CompletedProject,
} from "./projectSystem"
import { canUpgrade, upgradeCost, upgradeFullCost } from "./upgradeSystem"
import { rollRandomEvent, type GameEvent } from "./randomEvents"
import { getMilestoneLevel, getUnlockAtPrestige, type MilestoneData } from "./AnnualSummary"

// Build cost map (75% refund on recycle)
import { BUILD_COST } from "./LeftPanel"
const BUILD_COST_MAP = BUILD_COST

const COLLECTION = "card_saves"

// ── HQ grid layout helpers ────────────────────────────────
export const ROOM_SIZE = 200
export const ROOM_GAP  = 16
export const HQ_MARGIN = 24
export const HQ_TOP    = 52

const HQ_COL = ROOM_SIZE + ROOM_GAP
const HQ_ROW = ROOM_SIZE + ROOM_GAP

// Dynamic column count: square root → expands both X and Y
// LV1(6)→3×2, LV2(12)→4×3, LV3(20)→5×4, LV4(36)→6×6, LV5(64)→8×8
export function hqColsForSlots(totalSlots: number): number {
  return Math.ceil(Math.sqrt(totalSlots))
}

// Export HQ_COLS as a constant for backward compat (used in HeadquartersNode for LV1)
export const HQ_COLS = 3

function hqRoomPos(index: number, cols?: number): { x: number; y: number } {
  const c = cols ?? HQ_COLS
  const col = index % c
  const row = Math.floor(index / c)
  return {
    x: HQ_MARGIN + col * HQ_COL,
    y: HQ_TOP + HQ_MARGIN + row * HQ_ROW,
  }
}

// HQ size is based on total slots — expands both X and Y
function hqSize(totalSlots: number): { width: number; height: number } {
  const cols = hqColsForSlots(totalSlots)
  const rows = Math.ceil(totalSlots / cols)
  return {
    width: HQ_MARGIN * 2 + cols * HQ_COL - ROOM_GAP,
    height: HQ_TOP + HQ_MARGIN * 2 + rows * HQ_ROW - ROOM_GAP,
  }
}

// Given grid positions, find adjacent pairs (up/down/left/right)
function findAdjacentPairs(
  nodes: Node<DeptNodeData>[]
): Array<{ nodeIdA: string; nodeIdB: string; typeA: RoomType; typeB: RoomType }> {
  const children = nodes.filter((n) => n.parentId === "hq-frame" && n.data.roomType)
  const pairs: Array<{ nodeIdA: string; nodeIdB: string; typeA: RoomType; typeB: RoomType }> = []
  for (let i = 0; i < children.length; i++) {
    for (let j = i + 1; j < children.length; j++) {
      const a = children[i]
      const b = children[j]
      const colA = Math.round((a.position.x - HQ_MARGIN) / HQ_COL)
      const rowA = Math.round((a.position.y - HQ_TOP - HQ_MARGIN) / HQ_ROW)
      const colB = Math.round((b.position.x - HQ_MARGIN) / HQ_COL)
      const rowB = Math.round((b.position.y - HQ_TOP - HQ_MARGIN) / HQ_ROW)
      const isAdj = (colA === colB && Math.abs(rowA - rowB) === 1) ||
                    (rowA === rowB && Math.abs(colA - colB) === 1)
      if (isAdj) {
        pairs.push({ nodeIdA: a.id, nodeIdB: b.id, typeA: a.data.roomType, typeB: b.data.roomType })
      }
    }
  }
  return pairs
}

function makeDefaultLayout(): { nodes: Node<DeptNodeData>[] } {
  const rooms = [
    { id: "ceo-office", label: "总经理室", color: "hsl(38 88% 50%)", roomType: "engineering" as RoomType, isCEO: true, memberIds: [] },
    { id: "dept-1", label: "技术部", color: DEPT_COLORS["engineering"], roomType: "engineering" as RoomType, memberIds: [] },
    { id: "dept-2", label: "户外宣传部", color: DEPT_COLORS["outdoor_pr"], roomType: "outdoor_pr" as RoomType, memberIds: [] },
  ]
  const initialSlots = hqSlotsForLevel(1)
  const { width, height } = hqSize(initialSlots)
  return {
    nodes: [
      {
        id: "hq-frame",
        type: "headquarters",
        position: { x: 80, y: 60 },
        draggable: true,
        data: {
          label: "RH 总部",
          totalSlots: hqSlotsForLevel(1),
          filledSlots: rooms.length,
          hqLevel: 1,
          memberIds: [],
        } as unknown as DeptNodeData,
        style: { width, height },
      },
      ...rooms.map((r, i) => ({
        id: r.id,
        type: "department",
        parentId: "hq-frame",
        extent: "parent" as const,
        position: hqRoomPos(i, hqColsForSlots(initialSlots)),
        data: {
          label: r.label,
          memberIds: r.memberIds,
          color: r.color,
          roomType: r.roomType,
          gridIndex: i,
          ...(r.isCEO ? { isCEO: true } : {}),
        },
      })),
    ],
  }
}

interface SavedLayout {
  nodes: Node<DeptNodeData>[]
  version: number
}

function loadLayout(): { nodes: Node<DeptNodeData>[] } {
  try {
    const raw = localStorage.getItem(CANVAS_SAVE_KEY)
    if (!raw) return makeDefaultLayout()
    const s = JSON.parse(raw) as SavedLayout
    if (s.nodes) return { nodes: s.nodes }
  } catch { /* ignore */ }
  return makeDefaultLayout()
}

function saveLayout(nodes: Node<DeptNodeData>[]) {
  try {
    localStorage.setItem(CANVAS_SAVE_KEY, JSON.stringify({ nodes, version: 1 }))
  } catch { /* ignore */ }
}

export function useOrgCanvas() {
  // RH login
  const [account, setAccount] = useState<RhAccountInfo | null>(null)
  const [accountReady, setAccountReady] = useState(false)

  // canvas state (no edges)
  const [nodes, setNodes] = useState<Node<DeptNodeData>[]>([])
  const [hydrated, setHydrated] = useState(false)

  // ── 4 Resources ─────────────────────────────────────────
  const [prestige, setPrestige] = useState(100)
  const [compute, setCompute] = useState(100)
  const [funds, setFunds] = useState(100)
  const [creativity, setCreativity] = useState(100)

  // HQ level
  const [hqLevel, setHqLevel] = useState(1)

  // studio game state (tasks)
  const [activeTasks, setActiveTasks] = useState<StudioSave["activeTasks"]>([])
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([])
  const [justCompleted, setJustCompleted] = useState<string | null>(null)

  // char profile panel
  const [profileCardId, setProfileCardId] = useState<string | null>(null)

  // room type selector
  const [pendingRoomPos, setPendingRoomPos] = useState<{ x: number; y: number } | null>(null)

  // ── 项目系统 ────────────────────────────────────────────
  const [activeProjects, setActiveProjects] = useState<Record<string, ActiveProject>>({})
  const [completedProjects, setCompletedProjects] = useState<CompletedProject[]>([])
  const [projectBurst, setProjectBurst] = useState<{ nodeId: string; score: number; prestige: number; memberIds: string[]; roomType: RoomType } | null>(null)
  const [deptProjectCounts, setDeptProjectCounts] = useState<Record<string, number>>({})

  // ── 体力系统 ────────────────────────────────────────────
  const [stamina, setStamina] = useState<Record<string, number>>({})

  // ── 角色成长 ────────────────────────────────────────────
  const [charXp, setCharXp] = useState<Record<string, Record<string, number>>>({})
  const [charBonus, setCharBonus] = useState<Record<string, Record<string, number>>>({})
  const [levelUpPop, setLevelUpPop] = useState<{ cardId: string; attr: string } | null>(null)

  // ── 随机事件 + 里程碑 ───────────────────────────────────
  const [activeEvent, setActiveEvent] = useState<GameEvent | null>(null)
  const [lastMilestoneLevel, setLastMilestoneLevel] = useState(0)
  const [summaryData, setSummaryData] = useState<MilestoneData | null>(null)

  // context menu
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; type: "pane" | "hq"; pos: { x: number; y: number } } | null>(null)

  // dragging member from left panel
  const [draggingMember, setDraggingMember] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)

  const saveTimerRef = useRef<number | null>(null)
  const studioSaveTimer = useRef<number | null>(null)

  // RH login
  useEffect(() => {
    let mounted = true
    fetchRhAccountInfo()
      .then((info) => { if (mounted) setAccount(info) })
      .catch(() => undefined)
      .finally(() => { if (mounted) setAccountReady(true) })
    return () => { mounted = false }
  }, [])

  // load layout
  useEffect(() => {
    if (!accountReady) return
    const layout = loadLayout()
    setNodes(layout.nodes)
    setHydrated(true)

    // load studio game state
    try {
      const raw = localStorage.getItem(STUDIO_SAVE_KEY)
      const s: StudioSave = raw ? JSON.parse(raw) : makeDefaultStudio()
      const saved = s as unknown as Record<string, unknown>
      setPrestige(Number(saved.prestige ?? 100) || 100)
      setCompute(Number(saved.compute ?? 100) || 100)
      setFunds(Number(saved.funds ?? 100) || 100)
      setCreativity(Number(saved.creativity ?? 100) || 100)
      setHqLevel(Number(saved.hqLevel ?? 1) || 1)
      setActiveTasks((saved.activeTasks as StudioSave["activeTasks"]) ?? makeDefaultStudio().activeTasks)
      setCompletedTaskIds((saved.completedTaskIds as string[]) ?? [])
    } catch {
      const s = makeDefaultStudio()
      setPrestige(Number(s.prestige) || 0)
      setActiveTasks(s.activeTasks)
      setCompletedTaskIds(s.completedTaskIds)
    }
  }, [accountReady])

  // debounce save
  useEffect(() => {
    if (!hydrated) return
    saveLayout(nodes)
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    const rhId = decodeRhToken()?.sub ?? null
    if (!rhId) return
    saveTimerRef.current = window.setTimeout(() => {
      const raw = localStorage.getItem(CANVAS_SAVE_KEY)
      pb.collection(COLLECTION)
        .getFirstListItem(`rh_user_id="${rhId}"`)
        .then((rec) => {
          const payload = JSON.parse(rec.payload || "{}") as Record<string, unknown>
          payload.canvas_layout = raw
          return pb.collection(COLLECTION).update(rec.id, { payload: JSON.stringify(payload), updated_at: new Date().toISOString() })
        })
        .catch(() => undefined)
    }, 3000) as unknown as number
    return () => { if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current) }
  }, [nodes, hydrated])

  // handlers
  const onNodesChange = useCallback((changes: NodeChange<Node<DeptNodeData>>[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds))
  }, [])

  // Snap child nodes back to HQ grid after drag
  const onNodeDragStop = useCallback((_: React.MouseEvent, node: Node<DeptNodeData>) => {
    if (node.parentId !== "hq-frame") return
    const col = Math.round((node.position.x - HQ_MARGIN) / HQ_COL)
    const row = Math.round((node.position.y - HQ_TOP - HQ_MARGIN) / HQ_ROW)
    const snappedX = HQ_MARGIN + Math.max(0, col) * HQ_COL
    const snappedY = HQ_TOP + HQ_MARGIN + Math.max(0, row) * HQ_ROW
    const slots = hqSlotsForLevel(hqLevel)
    const cols = hqColsForSlots(slots)
    const clampedCol = Math.max(0, Math.min(col, cols - 1))
    const gridIdx = row * cols + clampedCol

    setNodes((nds) => {
      // Check if target grid slot is already occupied by another node
      const occupied = nds.find(n =>
        n.id !== node.id &&
        n.parentId === "hq-frame" &&
        typeof n.data.gridIndex === "number" &&
        n.data.gridIndex === gridIdx
      )
      if (occupied) {
        // Target occupied — revert to original position
        return nds
      }
      return nds.map(n =>
        n.id === node.id
          ? { ...n, position: { x: snappedX, y: snappedY }, data: { ...n.data, gridIndex: gridIdx } }
          : n
      )
    })
  }, [hqLevel])

  const onPaneContextMenu = useCallback((event: React.MouseEvent, canvasPos: { x: number; y: number }) => {
    event.preventDefault()
    setCtxMenu({ x: event.clientX, y: event.clientY, type: "pane", pos: canvasPos })
  }, [])

  const onHQContextMenu = useCallback((event: React.MouseEvent, canvasPos: { x: number; y: number }) => {
    event.preventDefault()
    event.stopPropagation()
    setCtxMenu({ x: event.clientX, y: event.clientY, type: "hq", pos: canvasPos })
  }, [])

  const closeCtxMenu = useCallback(() => setCtxMenu(null), [])

  // Instead of creating directly, show room type selector
  const requestCreateDept = useCallback((pos: { x: number; y: number }) => {
    setPendingRoomPos(pos)
    setCtxMenu(null)
  }, [])

  const createDept = useCallback((pos: { x: number; y: number }, roomType: RoomType = "engineering", labelOverride?: string) => {
    const id = `dept-${Date.now()}`
    const color = DEPT_COLORS[roomType] ?? "hsl(220 10% 50%)"
    const labels: Record<RoomType, string> = {
      engineering: "技术部", product: "产品部", design: "设计部",
      ai_lab: "AI 研究院", ops: "运营部", marketing: "市场部", rest: "休息室",
      data_analysis: "数据分析部", user_research: "用户研究所",
      media_studio: "媒体工作室", training: "培训教室", open_lab: "开放实验室",
    }
    setNodes((nds) => {
      const childCount = nds.filter((n) => n.parentId === "hq-frame").length
      const hqNode = nds.find(n => n.id === "hq-frame")
      const totalSlots = hqSlotsForLevel((hqNode?.data as { hqLevel?: number }).hqLevel ?? 1)
      const cols = hqColsForSlots(totalSlots)
      const childPos = hqRoomPos(childCount, cols)
      const { width, height } = hqSize(Math.max(childCount + 1, totalSlots))
      const newRoom: Node<DeptNodeData> = {
        id,
        type: "department",
        parentId: "hq-frame",
        extent: "parent",
        position: childPos,
        data: { label: labelOverride ?? labels[roomType], memberIds: [], color, roomType },
      }
      return [
        ...nds.map((n) =>
          n.id === "hq-frame"
            ? { ...n, style: { ...n.style, width, height } }
            : n
        ),
        newRoom,
      ]
    })
    setRenamingId(id)
    setPendingRoomPos(null)
    setCtxMenu(null)
  }, [])

  const cancelCreate = useCallback(() => setPendingRoomPos(null), [])

  const renameNode = useCallback((id: string, label: string) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, label: label.trim() || n.data.label } } : n,
      ),
    )
    setRenamingId(null)
  }, [])

  const addMemberToNode = useCallback((nodeId: string, memberId: string) => {
    let didAdd = false
    let updatedNode: Node<DeptNodeData> | null = null

    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== nodeId) return n
        if (n.data.memberIds.includes(memberId)) return n
        if (n.data.memberIds.length >= 5) return n
        didAdd = true
        const updated = { ...n, data: { ...n.data, memberIds: [...n.data.memberIds, memberId] } }
        updatedNode = updated
        return updated
      }),
    )

    // Auto-start after state settles — use the node we just computed, not nodesRef
    window.setTimeout(() => {
      if (activeProjectsRef.current[nodeId]) return
      const node = updatedNode ?? nodesRef.current.find((n) => n.id === nodeId)
      if (!node || node.data.isCEO || node.data.roomType === "rest") return
      const memberIds = updatedNode
        ? updatedNode.data.memberIds
        : (nodesRef.current.find(n => n.id === nodeId)?.data.memberIds ?? [])
      if (memberIds.length === 0) return
      const roomType = node.data.roomType ?? "engineering" as RoomType
      const name = generateProjectName(roomType)
      const duration = calcProjectDuration(memberIds, roomType)
      const score = calcProjectScore(memberIds, roomType)
      setActiveProjects((prev) => ({
        ...prev,
        [nodeId]: { id: `proj-${Date.now()}`, nodeId, name, roomType, memberIds, totalDuration: duration, elapsed: 0, score },
      }))
    }, 50)
  }, [])

  const removeMemberFromNode = useCallback((nodeId: string, memberId: string) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, memberIds: n.data.memberIds.filter((id) => id !== memberId) } }
          : n,
      ),
    )
    // Stop running project when member is removed
    setActiveProjects((prev) => {
      if (!prev[nodeId]) return prev
      const updated = { ...prev }
      delete updated[nodeId]
      return updated
    })
  }, [])

  const deleteNode = useCallback((nodeId: string) => {
    if (nodeId === "ceo-office" || nodeId === "hq-frame") return
    // Refund 75% of build cost
    const node = nodesRef.current.find(n => n.id === nodeId)
    if (node?.data.roomType) {
      const cost = BUILD_COST_MAP[node.data.roomType as string]
      if (cost) {
        setPrestige(p  => p  + Math.floor((cost.prestige   ?? 0) * 0.75))
        setCompute(p   => p  + Math.floor((cost.compute    ?? 0) * 0.75))
        setFunds(p     => p  + Math.floor((cost.funds      ?? 0) * 0.75))
        setCreativity(p=> p  + Math.floor((cost.creativity ?? 0) * 0.75))
      }
    }
    setNodes((nds) => nds.filter((n) => n.id !== nodeId))
  }, [])

  const resetCanvas = useCallback(() => {
    const layout = makeDefaultLayout()
    setNodes(layout.nodes)
  }, [])

  // ── 相邻 buff 计算（替代连线 buff）─────────────────────
  const adjBuffs = useMemo(() => {
    const pairs = findAdjacentPairs(nodes)
    return calcAdjBuffs(pairs)
  }, [nodes])

  const adjBuffsRef = useRef(adjBuffs)
  const nodesRef = useRef(nodes)
  useEffect(() => { adjBuffsRef.current = adjBuffs }, [adjBuffs])
  useEffect(() => { nodesRef.current = nodes }, [nodes])

  // Resources are now generated on project completion, not on a timer

  // ── HQ 总部升级 ──────────────────────────────────────
  const upgradeHQ = useCallback(() => {
    const cost = hqUpgradeCost(hqLevel)
    if (!cost) return
    if (prestige < cost.prestige || compute < cost.compute || funds < cost.funds || creativity < cost.creativity) return
    setPrestige((p)   => Math.max(0, (Number.isFinite(p) ? p : 0) - cost.prestige))
    setCompute((p)    => p   - cost.compute)
    setFunds((p)      => p   - cost.funds)
    setCreativity((p) => p   - cost.creativity)
    const newLevel = hqLevel + 1
    setHqLevel(newLevel)
    const newSlots = hqSlotsForLevel(newLevel)
    setNodes((nds) =>
      nds.map((n) =>
        n.id === "hq-frame"
          ? { ...n, data: { ...n.data, hqLevel: newLevel, totalSlots: newSlots } }
          : n
      )
    )
  }, [hqLevel, prestige, compute, funds, creativity])

  // ── HQ 总部节点：同步已建部门数 + 自动调整大小 ─────────────
  useEffect(() => {
    if (!hydrated) return
    const children = nodes.filter((n) => n.parentId === "hq-frame")
    const deptCount = children.length
    const slots = hqSlotsForLevel(hqLevel)
    const { width, height } = hqSize(slots)
    const cols = hqColsForSlots(slots)
    // Use gridIndex if available, else calc from actual position using dynamic cols
    const occupiedSlots = children.map((n) => {
      const gi = n.data.gridIndex as number | undefined
      if (gi !== undefined && gi >= 0) return gi
      const col = Math.max(0, Math.round((n.position.x - HQ_MARGIN) / HQ_COL))
      const row = Math.max(0, Math.round((n.position.y - HQ_TOP - HQ_MARGIN) / HQ_ROW))
      return row * cols + col
    })
    setNodes((nds) =>
      nds.map((n) =>
        n.id === "hq-frame"
          ? { ...n, style: { ...n.style, width, height }, data: { ...n.data, filledSlots: deptCount, totalSlots: slots, occupiedSlots } }
          : n,
      ),
    )
  // Rerun whenever child count/positions change OR hqLevel changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.filter(n => n.parentId === "hq-frame").map(n => `${n.id}:${n.position.x},${n.position.y}`).join("|"), hydrated, hqLevel])

  // ── 刷新后自动恢复项目（hydration 后扫描所有有人但无项目的部门）──
  useEffect(() => {
    if (!hydrated) return
    const nds = nodes
    const depts = nds.filter(n =>
      n.parentId === "hq-frame" &&
      !n.data.isCEO &&
      n.data.roomType !== "rest" &&
      (n.data.memberIds ?? []).length > 0
    )
    if (depts.length === 0) return
    // Small delay to let activeProjects state settle
    const timer = window.setTimeout(() => {
      setActiveProjects(prev => {
        const next = { ...prev }
        depts.forEach(n => {
          if (next[n.id]) return  // already running
          const { memberIds, roomType = "engineering" as RoomType } = n.data
          const name = generateProjectName(roomType)
          const duration = calcProjectDuration(memberIds, roomType)
          const score = calcProjectScore(memberIds, roomType)
          next[n.id] = { id: `proj-${Date.now()}-${n.id}`, nodeId: n.id, name, roomType, memberIds, totalDuration: duration, elapsed: 0, score }
        })
        return next
      })
    }, 300)
    return () => window.clearTimeout(timer)
  // Only run once after hydration
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  // ── 角色详情面板事件监听 ─────────────────────────────────
  useEffect(() => {
    const onOpen = (e: Event) => {
      const ev = e as CustomEvent<{ cardId: string }>
      setProfileCardId(ev.detail.cardId)
    }
    document.addEventListener("char-profile-open", onOpen)
    return () => document.removeEventListener("char-profile-open", onOpen)
  }, [])

  // ── 1s 主游戏 Tick：项目进度 + 体力 + 角色成长 ───────────
  const activeProjectsRef = useRef(activeProjects)
  useEffect(() => { activeProjectsRef.current = activeProjects }, [activeProjects])

  useEffect(() => {
    if (!hydrated) return
    const id = window.setInterval(() => {
      const nds = nodesRef.current

      // ① 项目进度推进
      // Collect completed projects first, then payout outside setActiveProjects callback
      const completedThisTick: Array<{ nodeId: string; proj: typeof activeProjectsRef.current[string] }> = []
      setActiveProjects((prev) => {
        const next = { ...prev }
        Object.keys(next).forEach((nodeId) => {
          const proj = next[nodeId]
          const newElapsed = proj.elapsed + 1
          if (newElapsed >= proj.totalDuration) {
            completedThisTick.push({ nodeId, proj })
            delete next[nodeId]
          } else {
            next[nodeId] = { ...proj, elapsed: newElapsed }
          }
        })
        return next
      })

      // Process completions outside setActiveProjects to avoid double-firing
      completedThisTick.forEach(({ nodeId, proj }) => {
        const completionNode = nodesRef.current.find(n => n.id === nodeId)
        const completionDef = completionNode ? ROOM_DEFS[completionNode.data.roomType as RoomType] : null
        const completionMembers = completionNode ? (completionNode.data.memberIds ?? []).length : 0
        const staffMult = completionMembers === 0 ? 0 : (0.5 + completionMembers * 0.5)
        // Ability multiplier: 1.0 + avg_relevant_stat / STAT_MAX
        const roomType = completionNode?.data.roomType as RoomType | undefined
        const primaryStat = roomType ? ROOM_PRIMARY_STAT[roomType] : null
        const abilityMult = (() => {
          if (!primaryStat || primaryStat === "stamina" || primaryStat === "learning" || completionMembers === 0) return 1.0
          const members = completionNode?.data.memberIds ?? []
          const avgStat = members.reduce((sum: number, mid: string) => {
            const p = CHAR_PROFILES[mid]
            return sum + ((p?.stats[primaryStat] ?? 0) as number)
          }, 0) / members.length
          return 1.0 + avgStat / STAT_MAX
        })()
        const safe = (v: number) => isNaN(v) || !isFinite(v) ? 0 : Math.round(v)
        const payout = (key: string) =>
          safe(((completionDef?.produces as Record<string,number> ?? {})[key] ?? 0) * staffMult * abilityMult * 20)

        const prestige = completionDef ? payout("prestige") : calcPrestigeBurst(proj.score, proj.roomType)
        const done: CompletedProject = {
          id: proj.id, name: proj.name, roomType: proj.roomType,
          memberIds: proj.memberIds, score: proj.score,
          prestigeEarned: prestige, completedAt: Date.now(),
        }
        setCompletedProjects((cp) => [done, ...cp].slice(0, 20))
        setPrestige((p) => (Number.isFinite(p) ? p : 0) + prestige)
        if (completionDef) {
          setCompute((c)    => safe(c) + payout("compute"))
          setFunds((f)      => safe(f) + payout("funds"))
          setCreativity((cr)=> safe(cr) + payout("creativity"))
        }
        setProjectBurst({ nodeId, score: proj.score, prestige, memberIds: proj.memberIds, roomType: proj.roomType })
        setDeptProjectCounts((prev) => ({ ...prev, [nodeId]: (prev[nodeId] ?? 0) + 1 }))
        window.setTimeout(() => setProjectBurst(null), 2500)
        // 自动重启：完成后立刻开始下一个项目
        window.setTimeout(() => {
          const node = nodesRef.current.find((n) => n.id === nodeId)
          if (!node || node.data.isCEO || (node.data.memberIds ?? []).length === 0) return
          if (activeProjectsRef.current[nodeId]) return
          const { memberIds, roomType = "engineering" as RoomType } = node.data
          const name = generateProjectName(roomType)
          const duration = calcProjectDuration(memberIds, roomType)
          const score = calcProjectScore(memberIds, roomType)
          setActiveProjects((p) => ({
            ...p,
            [nodeId]: { id: `proj-${Date.now()}`, nodeId, name, roomType, memberIds, totalDuration: duration, elapsed: 0, score },
          }))
        }, 200)
      })

      // ② 体力：工作中扣减，休息室恢复（每秒）
      setStamina((prev) => {
        const next = { ...prev }
        nds.forEach((n) => {
          const isRest = n.data.roomType === "rest"
          const memberIdsArr = n.data.memberIds ?? []
          memberIdsArr.forEach((id) => {
            const cur = next[id] ?? 100
            if (isRest) {
              next[id] = Math.min(100, cur + 3)        // +3/s in rest
            } else {
              const hasProject = !!activeProjectsRef.current[n.id]
              next[id] = Math.max(0, cur - (hasProject ? 0.4 : 0.1))
            }
          })
        })
        return next
      })

      // ③ 角色能力成长：每10s tick 由资源tick触发，这里每秒累积XP
      setCharXp((prev) => {
        const next = { ...prev }
        nds.forEach((n) => {
          if (n.data.roomType === "rest" || n.data.isCEO) return
          const roomType = n.data.roomType as RoomType
          ;(n.data.memberIds ?? []).forEach((cardId) => {
            const profile = CHAR_PROFILES[cardId]
            if (!profile) return
            const isSpecialty = profile.specialty.includes(roomType)
            const primaryStat = ROOM_PRIMARY_STAT[roomType] as keyof typeof profile.stats | null
            if (!primaryStat || primaryStat === "stamina") return

            const growthPerTick = calcStatGrowth(primaryStat, roomType, isSpecialty)
            if (growthPerTick === 0) return

            const xpMap = next[cardId] ?? {}
            const curXp = xpMap[primaryStat] ?? 0
            const newXp = curXp + growthPerTick / 10  // per second (tick is 1s)

            if (newXp >= 100) {
              // 100 XP → +1 point to stat (capped at STAT_MAX)
              const curStat = (profile.stats[primaryStat] ?? 0) as number
              if (curStat < STAT_MAX) {
                setCharBonus((cb) => {
                  const bonusMap = cb[cardId] ?? {}
                  const curBonus = (bonusMap[primaryStat] ?? 0) as number
                  if (curBonus >= STAT_MAX) return cb
                  setLevelUpPop({ cardId, attr: primaryStat })
                  window.setTimeout(() => setLevelUpPop(null), 2000)
                  return { ...cb, [cardId]: { ...bonusMap, [primaryStat]: curBonus + 1 } }
                })
              }
              next[cardId] = { ...xpMap, [primaryStat]: newXp - 100 }
            } else {
              next[cardId] = { ...xpMap, [primaryStat]: newXp }
            }
          })
        })
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [hydrated])

  // ── 开始项目 ──────────────────────────────────────────────
  const startProject = useCallback((nodeId: string) => {
    const node = nodesRef.current.find((n) => n.id === nodeId)
    if (!node || node.data.memberIds.length === 0) return
    if (activeProjectsRef.current[nodeId]) return  // already running
    const { memberIds, roomType = "general" } = node.data
    const name = generateProjectName(roomType)
    const duration = calcProjectDuration(memberIds, roomType)
    const score = calcProjectScore(memberIds, roomType)
    const proj: ActiveProject = {
      id: `proj-${Date.now()}`,
      nodeId,
      name,
      roomType,
      memberIds,
      totalDuration: duration,
      elapsed: 0,
      score,
    }
    setActiveProjects((prev) => ({ ...prev, [nodeId]: proj }))
  }, [])

  // ── 随机事件 ticker ──────────────────────────────────────
  useEffect(() => {
    if (!hydrated) return
    const fire = () => {
      const nds = nodesRef.current
      const activeDeptCount = nds.filter(n => n.type === 'department' && !n.data.isCEO && (n.data.memberIds?.length ?? 0) > 0).length
      const totalMembers = new Set(nds.filter(n => n.type === "department").flatMap(n => n.data.memberIds ?? [])).size
      const evt = rollRandomEvent({
        prestige,
        activeDeptCount,
        totalMembers,
        buffCount: adjBuffsRef.current.length,
        completedProjectCount: Object.values(activeProjectsRef.current).length,
      })
      if (!evt) return
      setActiveEvent(evt)
      if (evt.prestigeEffect !== 0) setPrestige(p => Math.max(0, (Number.isFinite(p) ? p : 0) + (Number.isFinite(evt.prestigeEffect) ? evt.prestigeEffect : 0)))
      if (evt.staminaEffect) {
        setStamina(prev => {
          const next = { ...prev }
          nds.filter(n => n.type === "department").flatMap(n => n.data.memberIds ?? []).forEach(id => {
            next[id] = Math.min(100, Math.max(0, (next[id] ?? 100) + (evt.staminaEffect ?? 0)))
          })
          return next
        })
      }
      window.setTimeout(() => setActiveEvent(null), evt.duration ?? 5000)
    }
    const minMs = 30000; const maxMs = 90000
    let timer: number
    const schedule = () => {
      const delay = minMs + Math.random() * (maxMs - minMs)
      timer = window.setTimeout(() => { fire(); schedule() }, delay) as unknown as number
    }
    schedule()
    return () => window.clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  // ── 声望里程碑检查 ────────────────────────────────────────
  useEffect(() => {
    if (!hydrated || prestige === 0) return
    const level = getMilestoneLevel(prestige)
    if (level <= lastMilestoneLevel) return
    setLastMilestoneLevel(level)
    const threshold = [500, 2000, 5000, 10000, 30000][level - 1] ?? 0
    const unlockedCharId = getUnlockAtPrestige(threshold)
    const topScore = completedProjects.length > 0
      ? Math.max(...completedProjects.map(p => p.score))
      : 0
    // 解锁隐藏角色到玩家存档
    if (unlockedCharId) {
      setNodes(nds => nds) // no-op but triggers save
      const raw = localStorage.getItem("idle-card-save-v2")
      if (raw) {
        try {
          const save = JSON.parse(raw)
          if (!save.collected?.includes(unlockedCharId)) {
            save.collected = [...(save.collected ?? []), unlockedCharId]
            localStorage.setItem("idle-card-save-v2", JSON.stringify(save))
          }
        } catch { /* ignore */ }
      }
    }
    setSummaryData({
      prestige,
      totalProjects: completedProjects.length,
      topScore,
      buffCount: adjBuffsRef.current.length,
      unlockedCharId,
      level,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prestige, hydrated])

  // ── 部门升级 ──────────────────────────────────────────────
  const upgradeDept = useCallback((nodeId: string) => {
    const node = nodesRef.current.find((n) => n.id === nodeId)
    if (!node || node.data.isCEO) return
    const level = (node.data.level ?? 1)
    const roomType = node.data.roomType
    const memberCount = node.data.memberIds.length
    const deptProjects = deptProjectCounts[nodeId] ?? 0
    const check = canUpgrade(level, roomType, prestige, memberCount, deptProjects, compute, funds, creativity)
    if (!check.ok) return
    const cost = upgradeFullCost(level, roomType)
    if (!cost) return
    setPrestige((p)    => Math.max(0, (Number.isFinite(p) ? p : 0) - cost.prestige))
    setCompute((p)     => Math.max(0, p - cost.compute))
    setFunds((p)       => Math.max(0, p - cost.funds))
    setCreativity((p)  => Math.max(0, p - cost.creativity))
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, level: level + 1 } }
          : n,
      ),
    )
  }, [prestige, compute, funds, creativity, deptProjectCounts])

  // ── 任务检查 ──────────────────────────────────────────────
  useEffect(() => {
    if (!hydrated || activeTasks.length === 0) return
    const totalMembersPlaced = new Set(nodes.filter(n => n.type === "department").flatMap((n) => n.data.memberIds ?? [])).size
    const checkState = {
      nodes, edges: [], buffs: adjBuffs, prestige,
      totalMembers: totalMembersPlaced,
      totalNodes: nodes.filter((n) => !n.data.isCEO).length,
    }
    let changed = false
    const next = activeTasks.map((t) => {
      if (t.completed) return t
      const def = TASK_DEFS.find((d) => d.id === t.defId)
      if (!def) return t
      const { progress, target } = def.targetFn(checkState)
      if (progress >= target) {
        changed = true
        setJustCompleted(t.defId)
        setPrestige((p) => (Number.isFinite(p) ? p : 0) + (Number.isFinite(def.rewardPrestige) ? def.rewardPrestige : 0))
        window.setTimeout(() => setJustCompleted(null), 2000)
        return { ...t, progress: target, completed: true, completedAt: Date.now() }
      }
      return { ...t, progress }
    })
    if (changed) {
      setActiveTasks(next)
      const newlyCompleted = next.filter((t) => t.completed).map((t) => t.defId)
      setCompletedTaskIds((prev) => {
        const updated = [...new Set([...prev, ...newlyCompleted])]
        window.setTimeout(() => {
          setActiveTasks((cur) => {
            const stillCompleted = cur.filter((t) => t.completed).map((t) => t.defId)
            const currentIds = cur.map((t) => t.defId)
            return cur.map((t) => {
              if (!t.completed) return t
              const nxt = pickNextTask([...updated, ...stillCompleted.filter((id) => id !== t.defId)], currentIds)
              if (!nxt) return t
              const nxtDef = TASK_DEFS.find((d) => d.id === nxt)
              return { defId: nxt, progress: 0, target: nxtDef?.targetFn({ nodes: [], edges: [], buffs: [], prestige: 0, totalMembers: 0, totalNodes: 0 }).target ?? 1, completed: false, completedAt: null }
            })
          })
        }, 1800)
        return updated
      })
    } else if (JSON.stringify(next.map((t) => t.progress)) !== JSON.stringify(activeTasks.map((t) => t.progress))) {
      setActiveTasks(next)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, adjBuffs, prestige, hydrated])

  // ── 持久化 studio state ───────────────────────────────────
  useEffect(() => {
    if (!hydrated) return
    if (studioSaveTimer.current) window.clearTimeout(studioSaveTimer.current)
    studioSaveTimer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STUDIO_SAVE_KEY, JSON.stringify({
          prestige, compute, funds, creativity, hqLevel,
          activeTasks, completedTaskIds, lastTickAt: Date.now(),
        }))
      } catch { /* ignore */ }
    }, 1000) as unknown as number
    return () => { if (studioSaveTimer.current) window.clearTimeout(studioSaveTimer.current) }
  }, [prestige, compute, funds, creativity, hqLevel, activeTasks, completedTaskIds, hydrated])

  // firedIds — must be declared before collectedIds useMemo
  const [firedIds, setFiredIds] = useState<string[]>([])

  // collected cards
  const collectedIds = useMemo(() => {
    try {
      const raw = localStorage.getItem("idle-card-save-v2")
      const base = raw
        ? new Set<string>((JSON.parse(raw).collected as string[]) ?? [])
        : new Set(["t8-star", "wen-zong", "smile", "penguin", "nana", "cross-fish"])
      // Remove fired employees
      firedIds.forEach(id => base.delete(id))
      return base
    } catch {
      return new Set<string>()
    }
  }, [firedIds])

  const addResources = useCallback((res: { prestige?: number; compute?: number; funds?: number; creativity?: number }) => {
    const safe = (v: number) => Number.isFinite(v) ? v : 0
    if (res.prestige)   setPrestige(p => safe(p) + safe(res.prestige!))
    if (res.compute)    setCompute(c => safe(c) + safe(res.compute!))
    if (res.funds)      setFunds(f => safe(f) + safe(res.funds!))
    if (res.creativity) setCreativity(cr => safe(cr) + safe(res.creativity!))
  }, [])

  // ── 职员功能 ──────────────────────────────────────────────
  const dismissMember = useCallback((memberId: string) => {
    // Remove from any departments
    setNodes(nds => nds.map(n =>
      n.type === "department"
        ? { ...n, data: { ...n.data, memberIds: (n.data.memberIds ?? []).filter(id => id !== memberId) } }
        : n
    ))
    // Stop any projects with this member
    setActiveProjects(prev => {
      const next = { ...prev }
      Object.keys(next).forEach(nodeId => {
        if (next[nodeId].memberIds.includes(memberId)) delete next[nodeId]
      })
      return next
    })
    // Remove from collected (persistent)
    setFiredIds(prev => [...prev, memberId])
    try {
      const raw = localStorage.getItem("idle-card-save-v2")
      if (raw) {
        const save = JSON.parse(raw)
        save.collected = (save.collected ?? []).filter((id: string) => id !== memberId)
        localStorage.setItem("idle-card-save-v2", JSON.stringify(save))
      }
    } catch { /* ignore */ }
  }, [])

  // 培训：花资金给员工加属性 (50资金 → +5点)
  const trainMember = useCallback((memberId: string, stat: string) => {
    const cost = 50
    setFunds(f => {
      if (f < cost) return f
      setCharBonus(cb => {
        const m = cb[memberId] ?? {}
        return { ...cb, [memberId]: { ...m, [stat]: (m[stat] ?? 0) + 5 } }
      })
      return f - cost
    })
  }, [])

  // 员工升级：花算力给员工加属性 (100算力 → +10点)
  const upgradeMember = useCallback((memberId: string, stat: string) => {
    const cost = 100
    setCompute(c => {
      if (c < cost) return c
      setCharBonus(cb => {
        const m = cb[memberId] ?? {}
        return { ...cb, [memberId]: { ...m, [stat]: (m[stat] ?? 0) + 10 } }
      })
      return c - cost
    })
  }, [])

  // 参加比赛：花时间获得声望 (30s → +声望)
  const [contestStatus, setContestStatus] = useState<Record<string, "running" | "done">>({})
  const sendToContest = useCallback((memberId: string) => {
    if (contestStatus[memberId] === "running") return
    setContestStatus(prev => ({ ...prev, [memberId]: "running" }))
    window.setTimeout(() => {
      setPrestige(p => (Number.isFinite(p) ? p : 0) + 30)
      setContestStatus(prev => ({ ...prev, [memberId]: "done" }))
      window.setTimeout(() => setContestStatus(prev => {
        const n = { ...prev }; delete n[memberId]; return n
      }), 3000)
    }, 30000)
  }, [contestStatus])

  const allMembersInNodes = useMemo(() => {
    const inNodes = new Set<string>()
    nodes.forEach((n) => (n.data.memberIds ?? []).forEach((id) => inNodes.add(id)))
    return inNodes
  }, [nodes])

  const loginWithRunningHub = useCallback(() => redirectToRhLogin(), [])
  const logoutRunningHub = useCallback(async () => {
    await logoutRhAccount().catch(() => undefined)
    window.location.reload()
  }, [])

  return {
    account,
    accountReady,
    loginWithRunningHub,
    logoutRunningHub,
    nodes,
    hydrated,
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
    renamingId,
    setRenamingId,
    renameNode,
    addMemberToNode,
    removeMemberFromNode,
    deleteNode,
    resetCanvas,
    draggingMember,
    setDraggingMember,
    adjBuffs,
    collectedIds,
    allMembersInNodes,
    // 4 resources
    prestige,
    compute,
    funds,
    creativity,
    // HQ
    hqLevel,
    upgradeHQ,
    // studio game
    activeTasks,
    completedTaskIds,
    justCompleted,
    // char profile
    profileCardId,
    setProfileCardId,
    // project system
    activeProjects,
    completedProjects,
    projectBurst,
    startProject,
    // stamina + leveling
    stamina,
    charXp,
    charBonus,
    setCharBonus,
    levelUpPop,
    // dept upgrade
    deptProjectCounts,
    upgradeDept,
    // random events + milestone
    activeEvent,
    summaryData,
    setSummaryData,
    // resource helpers
    addResources,
    setPrestige,
    setCompute,
    setFunds,
    setCreativity,
    // staff management
    dismissMember,
    trainMember,
    upgradeMember,
    sendToContest,
    contestStatus,
  }
}
