import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { pb } from "@/lib/pb"
import {
  fetchRhAccountInfo,
  redirectToRhLogin,
  logoutRhAccount,
  decodeRhToken,
  type RhAccountInfo,
} from "@/lib/rhLogin"
import { CARD_POOL, STAGES } from "@/lib/gameData"
import { calcCrossSystemStatus } from "@/lib/crossSystemBonuses"
import type { PlayerState, SquadMember } from "@/types/game"

const SAVE_KEY = "idle-card-save-v2"
const TICK_MS = 1000
const SAVE_DEBOUNCE_MS = 4000
const COLLECTION = "card_saves"

const STARTER_IDS = ["t8-star", "wen-zong", "smile", "penguin", "nana"]

function defaultSquad(): SquadMember[] {
  return STARTER_IDS.map((cardId) => {
    const def = CARD_POOL.find((c) => c.id === cardId)!
    return { cardId, level: 1, hp: def.hp, hpMax: def.hp }
  })
}

function defaultState(rhUserId: string | null): PlayerState {
  const now = Date.now()
  return {
    rh_user_id: rhUserId,
    level: 1,
    stageIndex: 0,
    gold: 0,
    gem: 0,
    energy: 60,
    exp: 0,
    speed: 1,
    squad: defaultSquad(),
    collected: [...STARTER_IDS],
    lastTickAt: now,
    lastOnlineAt: now,
  }
}

function loadLocal(rhUserId: string | null): PlayerState {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return defaultState(rhUserId)
    const parsed = JSON.parse(raw) as PlayerState
    if (rhUserId && parsed.rh_user_id && parsed.rh_user_id !== rhUserId) {
      return defaultState(rhUserId)
    }
    return { ...defaultState(rhUserId), ...parsed, rh_user_id: rhUserId ?? parsed.rh_user_id }
  } catch {
    return defaultState(rhUserId)
  }
}

function saveLocal(state: PlayerState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // ignore quota / disabled
  }
}

export interface OfflineRewards {
  seconds: number
  gold: number
  exp: number
  gem: number
}

export interface CoinPop {
  id: number
  kind: "gold" | "gem" | "exp"
  amount: number
}

export function useHome() {
  const [account, setAccount] = useState<RhAccountInfo | null>(null)
  const [accountReady, setAccountReady] = useState(false)
  const [state, setState] = useState<PlayerState>(() => defaultState(null))
  const [hydrated, setHydrated] = useState(false)
  const [offline, setOffline] = useState<OfflineRewards | null>(null)
  const [coinPops, setCoinPops] = useState<CoinPop[]>([])
  const [showSquad, setShowSquad] = useState(false)
  const [showGacha, setShowGacha] = useState(false)
  const [gachaResult, setGachaResult] = useState<string | null>(null)
  const [stageJustChanged, setStageJustChanged] = useState(false)

  const popIdRef = useRef(0)
  const saveTimerRef = useRef<number | null>(null)

  // 1. RH 登录态加载
  useEffect(() => {
    let mounted = true
    fetchRhAccountInfo()
      .then((info) => {
        if (!mounted) return
        setAccount(info)
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setAccountReady(true)
      })
    return () => {
      mounted = false
    }
  }, [])

  // 2. 初始化 state(RH 已知后再 load)
  useEffect(() => {
    if (!accountReady) return
    const rhId = decodeRhToken()?.sub ?? null
    let next = loadLocal(rhId)
    // 远端拉取(若已登录)
    if (rhId) {
      pb.collection(COLLECTION)
        .getFirstListItem(`rh_user_id="${rhId}"`)
        .then((rec) => {
          try {
            const remote = JSON.parse(rec.payload || "null") as PlayerState | null
            if (remote && (remote.lastOnlineAt ?? 0) > (next.lastOnlineAt ?? 0)) {
              next = { ...remote, rh_user_id: rhId }
            }
          } catch {
            // ignore parse
          }
          applyOfflineGains(next)
        })
        .catch(() => {
          applyOfflineGains(next)
        })
    } else {
      applyOfflineGains(next)
    }
    function applyOfflineGains(loaded: PlayerState) {
      const now = Date.now()
      const elapsed = Math.max(0, Math.floor((now - (loaded.lastOnlineAt ?? now)) / 1000))
      const cap = 8 * 60 * 60 // 离线最多 8 小时
      const sec = Math.min(elapsed, cap)
      const stage = STAGES[Math.min(loaded.stageIndex, STAGES.length - 1)]
      const goldGain = Math.round(sec * stage.goldRate)
      const expGain = Math.round(sec * stage.expRate)
      const gemGain = Math.round(sec * stage.gemRate)
      const seeded: PlayerState = {
        ...loaded,
        rh_user_id: rhId,
        lastTickAt: now,
        lastOnlineAt: now,
      }
      setState(seeded)
      setHydrated(true)
      if (sec > 30 && (goldGain + gemGain + expGain) > 0) {
        setOffline({ seconds: sec, gold: goldGain, exp: expGain, gem: gemGain })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountReady])

  // 3. 在线挂机 tick
  useEffect(() => {
    if (!hydrated) return
    const id = window.setInterval(() => {
      setState((prev) => {
        const stage = STAGES[Math.min(prev.stageIndex, STAGES.length - 1)]
        const mult = prev.speed
        // 画布跨系统加成（读 localStorage，轻量）
        const { canvasToBattleBonus } = calcCrossSystemStatus()
        const crossMult = 1 + canvasToBattleBonus
        const dGold = stage.goldRate * mult * crossMult
        const dExp = stage.expRate * mult * crossMult
        const dGem = stage.gemRate * mult
        let nextStage = prev.stageIndex
        let exp = prev.exp + dExp
        let level = prev.level
        let advanced = false
        while (exp >= stage.expGoal && nextStage < STAGES.length - 1) {
          exp -= stage.expGoal
          nextStage += 1
          level = Math.max(level, Math.floor(nextStage / 4) + 1)
          advanced = true
        }
        if (advanced) {
          setStageJustChanged(true)
          window.setTimeout(() => setStageJustChanged(false), 900)
        }
        return {
          ...prev,
          gold: prev.gold + dGold,
          gem: prev.gem + dGem,
          exp,
          stageIndex: nextStage,
          level,
          lastTickAt: Date.now(),
          lastOnlineAt: Date.now(),
        }
      })
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [hydrated])

  // 4. 节流保存(本地 + 远端)
  useEffect(() => {
    if (!hydrated) return
    saveLocal(state)
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      const rhId = state.rh_user_id
      if (!rhId) return
      const payload = JSON.stringify(state)
      pb.collection(COLLECTION)
        .getFirstListItem(`rh_user_id="${rhId}"`)
        .then((rec) => pb.collection(COLLECTION).update(rec.id, { payload, updated_at: new Date().toISOString() }))
        .catch(() =>
          pb.collection(COLLECTION).create({
            rh_user_id: rhId,
            payload,
            updated_at: new Date().toISOString(),
          }),
        )
        .catch(() => undefined)
    }, SAVE_DEBOUNCE_MS) as unknown as number
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    }
  }, [state, hydrated])

  // 5. handlers
  const popCoin = useCallback((kind: CoinPop["kind"], amount: number) => {
    const id = ++popIdRef.current
    setCoinPops((prev) => [...prev, { id, kind, amount }])
    window.setTimeout(() => {
      setCoinPops((prev) => prev.filter((p) => p.id !== id))
    }, 1100)
  }, [])

  const claimOffline = useCallback(() => {
    if (!offline) return
    setState((prev) => ({
      ...prev,
      gold: prev.gold + offline.gold,
      exp: prev.exp + offline.exp,
      gem: prev.gem + offline.gem,
    }))
    popCoin("gold", offline.gold)
    if (offline.gem > 0) popCoin("gem", offline.gem)
    if (offline.exp > 0) popCoin("exp", offline.exp)
    setOffline(null)
  }, [offline, popCoin])

  const claimBoost = useCallback(() => {
    setState((prev) => {
      const stage = STAGES[Math.min(prev.stageIndex, STAGES.length - 1)]
      const reward = Math.round(stage.goldRate * 60)
      const expReward = Math.round(stage.expRate * 30)
      popCoin("gold", reward)
      popCoin("exp", expReward)
      return { ...prev, gold: prev.gold + reward, exp: prev.exp + expReward }
    })
  }, [popCoin])

  const setSpeed = useCallback((s: 1 | 2 | 4) => {
    setState((prev) => ({ ...prev, speed: s }))
  }, [])

  const skipStage = useCallback(() => {
    setState((prev) => {
      if (prev.stageIndex >= STAGES.length - 1) return prev
      const stage = STAGES[prev.stageIndex]
      if (prev.gem < 2) return prev
      setStageJustChanged(true)
      window.setTimeout(() => setStageJustChanged(false), 900)
      return {
        ...prev,
        gem: prev.gem - 2,
        stageIndex: prev.stageIndex + 1,
        exp: 0,
        gold: prev.gold + Math.round(stage.goldRate * 30),
      }
    })
  }, [])

  const drawCard = useCallback(() => {
    let drawn: string | null = null
    setState((prev) => {
      if (prev.gem < 5) {
        drawn = null
        return prev
      }
      // 抽卡概率: 70% R, 22% SR, 7% SSR, 1% UR
      const roll = Math.random()
      const tier = roll < 0.7 ? "R" : roll < 0.92 ? "SR" : roll < 0.99 ? "SSR" : "UR"
      const pool = CARD_POOL.filter((c) => c.rarity === tier)
      const fallback = pool.length ? pool : CARD_POOL
      const pick = fallback[Math.floor(Math.random() * fallback.length)]
      drawn = pick.id
      const collected = prev.collected.includes(pick.id) ? prev.collected : [...prev.collected, pick.id]
      return { ...prev, gem: prev.gem - 5, collected }
    })
    setGachaResult(drawn)
  }, [])

  const dismissGachaResult = useCallback(() => setGachaResult(null), [])

  const loginWithRunningHub = useCallback(() => redirectToRhLogin(), [])

  const logoutRunningHub = useCallback(async () => {
    await logoutRhAccount().catch(() => undefined)
    window.location.reload()
  }, [])

  const swapSquad = useCallback((slot: number, cardId: string) => {
    setState((prev) => {
      const def = CARD_POOL.find((c) => c.id === cardId)
      if (!def) return prev
      const next = prev.squad.slice()
      next[slot] = { cardId, level: 1, hp: def.hp, hpMax: def.hp }
      return { ...prev, squad: next }
    })
  }, [])

  const stage = STAGES[Math.min(state.stageIndex, STAGES.length - 1)]
  const visibleStages = useMemo(() => {
    const startChapter = Math.max(1, stage.chapter - 1)
    const endChapter = Math.min(10, stage.chapter + 2)
    return STAGES.filter((s) => s.chapter >= startChapter && s.chapter <= endChapter)
  }, [stage.chapter])

  const collectedCards = useMemo(
    () => state.collected.map((id) => CARD_POOL.find((c) => c.id === id)).filter(Boolean) as typeof CARD_POOL,
    [state.collected],
  )

  return {
    // RH 登录
    account,
    accountReady,
    loginWithRunningHub,
    logoutRunningHub,
    // 状态
    state,
    stage,
    visibleStages,
    collectedCards,
    hydrated,
    // 离线 / 飘屏
    offline,
    claimOffline,
    coinPops,
    stageJustChanged,
    // 操作
    claimBoost,
    setSpeed,
    skipStage,
    drawCard,
    swapSquad,
    // 弹窗
    showSquad,
    setShowSquad,
    showGacha,
    setShowGacha,
    gachaResult,
    dismissGachaResult,
  }
}
