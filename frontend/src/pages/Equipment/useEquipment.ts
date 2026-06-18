import { useCallback, useEffect, useMemo, useState } from "react"
import { pb } from "@/lib/pb"
import {
  fetchRhAccountInfo,
  redirectToRhLogin,
  logoutRhAccount,
  decodeRhToken,
  type RhAccountInfo,
} from "@/lib/rhLogin"
import {
  computeCardPower,
  computeSquadPower,
  makeStarterEquipment,
  rarityTone,
} from "@/lib/equipmentData"
import { CARD_POOL } from "@/lib/gameData"
import { EMPTY_SLOTS, type EquipmentItem, type EquipRarity, type EquipSlot, type CardEquipSlots } from "@/types/equipment"
import type { PlayerState } from "@/types/game"

const SAVE_KEY = "idle-card-save-v2"
const SAVE_DEBOUNCE_MS = 4000
const COLLECTION = "card_saves"

interface ExtendedSave extends PlayerState {
  equipment?: EquipmentItem[]
  cardEquip?: Record<string, CardEquipSlots>
}

function loadLocal(): ExtendedSave | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as ExtendedSave
  } catch {
    return null
  }
}

function saveLocal(s: ExtendedSave) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s))
  } catch {
    // ignore
  }
}

export type SortKey = "rarity" | "power" | "slot"
export type SlotFilter = "all" | EquipSlot
export type RarityFilter = "all" | EquipRarity

export function useEquipment() {
  const [account, setAccount] = useState<RhAccountInfo | null>(null)
  const [accountReady, setAccountReady] = useState(false)
  const [save, setSave] = useState<ExtendedSave | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [slotFilter, setSlotFilter] = useState<SlotFilter>("all")
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>("all")
  const [sortKey, setSortKey] = useState<SortKey>("rarity")
  const [selected, setSelected] = useState<EquipmentItem | null>(null)
  const [powerDelta, setPowerDelta] = useState<{ id: number; value: number } | null>(null)

  // 1. RH 登录态
  useEffect(() => {
    let mounted = true
    fetchRhAccountInfo()
      .then((info) => {
        if (mounted) setAccount(info)
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setAccountReady(true)
      })
    return () => { mounted = false }
  }, [])

  // 2. 加载存档(本地优先, 远端补)
  useEffect(() => {
    if (!accountReady) return
    const rhId = decodeRhToken()?.sub ?? null
    let next: ExtendedSave = loadLocal() ?? createDefaultSave(rhId)
    next = ensureEquipment(next, rhId)
    setSave(next)
    setHydrated(true)

    if (rhId) {
      pb.collection(COLLECTION)
        .getFirstListItem(`rh_user_id="${rhId}"`)
        .then((rec) => {
          try {
            const remote = JSON.parse(rec.payload || "null") as ExtendedSave | null
            if (remote && (remote.lastOnlineAt ?? 0) >= (next.lastOnlineAt ?? 0)) {
              const merged = ensureEquipment({ ...remote, rh_user_id: rhId }, rhId)
              setSave(merged)
            }
          } catch {
            // ignore
          }
        })
        .catch(() => undefined)
    }
  }, [accountReady])

  // 3. 节流保存
  useEffect(() => {
    if (!hydrated || !save) return
    saveLocal(save)
    const t = window.setTimeout(() => {
      const rhId = save.rh_user_id
      if (!rhId) return
      const payload = JSON.stringify(save)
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
    return () => window.clearTimeout(t)
  }, [save, hydrated])

  // 总战力(基于当前出战小队 + 已穿戴装备)
  const totalPower = useMemo(() => {
    if (!save) return 0
    return computeSquadPower(save.squad, save.cardEquip ?? {}, save.equipment ?? [])
  }, [save])

  // 过滤 + 排序后的背包列表
  const visibleEquipment = useMemo(() => {
    if (!save?.equipment) return []
    let list = save.equipment.slice()
    if (slotFilter !== "all") list = list.filter((e) => e.slot === slotFilter)
    if (rarityFilter !== "all") list = list.filter((e) => e.rarity === rarityFilter)
    const rarOrder: Record<EquipRarity, number> = { R: 0, SR: 1, SSR: 2, UR: 3 }
    const slotOrder: Record<EquipSlot, number> = { weapon: 0, armor: 1, accessory: 2, mount: 3 }
    if (sortKey === "rarity") {
      list.sort((a, b) => rarOrder[b.rarity] - rarOrder[a.rarity])
    } else if (sortKey === "slot") {
      list.sort((a, b) => slotOrder[a.slot] - slotOrder[b.slot] || rarOrder[b.rarity] - rarOrder[a.rarity])
    } else if (sortKey === "power") {
      const power = (e: EquipmentItem) => (e.atk ?? 0) * 4 + (e.hp ?? 0) + (e.speed ?? 0) * 8
      list.sort((a, b) => power(b) - power(a))
    }
    return list
  }, [save, slotFilter, rarityFilter, sortKey])

  // 5 张出战卡 + 已收集卡(都可穿戴目标)
  const equipTargets = useMemo(() => {
    if (!save) return []
    const collected = new Set(save.collected)
    const squadIds = new Set(save.squad.map((m) => m.cardId))
    const ordered: string[] = [
      ...save.squad.map((m) => m.cardId),
      ...Array.from(collected).filter((id) => !squadIds.has(id)),
    ]
    return ordered
      .map((id) => CARD_POOL.find((c) => c.id === id))
      .filter(Boolean) as typeof CARD_POOL
  }, [save])

  const popPowerDelta = useCallback((value: number) => {
    if (value === 0) return
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setPowerDelta({ id, value })
    window.setTimeout(() => {
      setPowerDelta((p) => (p?.id === id ? null : p))
    }, 1100)
  }, [])

  // 一键穿戴: 把 selected 装备穿到 cardId, 同部位旧装备退回背包
  const equipToCard = useCallback(
    (cardId: string) => {
      if (!save || !selected) return
      const slot = selected.slot
      const equipment = (save.equipment ?? []).slice()
      const cardEquip = { ...(save.cardEquip ?? {}) }
      const slots: CardEquipSlots = { ...EMPTY_SLOTS, ...(cardEquip[cardId] ?? {}) }

      // 旧装备退回(equippedTo = null)
      const oldId = slots[slot]
      if (oldId) {
        const idx = equipment.findIndex((e) => e.id === oldId)
        if (idx >= 0) equipment[idx] = { ...equipment[idx], equippedTo: null }
      }

      // 如果新装备已经穿在另一张卡上, 先脱下
      if (selected.equippedTo && selected.equippedTo !== cardId) {
        const prevCard = selected.equippedTo
        const prevSlots: CardEquipSlots = { ...EMPTY_SLOTS, ...(cardEquip[prevCard] ?? {}) }
        prevSlots[slot] = null
        cardEquip[prevCard] = prevSlots
      }

      // 新装备记录在身上
      const idx = equipment.findIndex((e) => e.id === selected.id)
      if (idx >= 0) equipment[idx] = { ...equipment[idx], equippedTo: cardId }

      slots[slot] = selected.id
      cardEquip[cardId] = slots

      // 算战力差(只算被影响到的卡)
      const before = computeCardPower(cardId, save.cardEquip?.[cardId], save.equipment ?? [])
      const after = computeCardPower(cardId, slots, equipment)
      popPowerDelta(after - before)

      const next: ExtendedSave = {
        ...save,
        equipment,
        cardEquip,
        lastOnlineAt: Date.now(),
      }
      setSave(next)
      setSelected({ ...selected, equippedTo: cardId })
    },
    [save, selected, popPowerDelta],
  )

  // 卸下装备(直接从详情里点)
  const unequipItem = useCallback(() => {
    if (!save || !selected || !selected.equippedTo) return
    const cardId = selected.equippedTo
    const equipment = (save.equipment ?? []).slice()
    const cardEquip = { ...(save.cardEquip ?? {}) }
    const slots: CardEquipSlots = { ...EMPTY_SLOTS, ...(cardEquip[cardId] ?? {}) }
    slots[selected.slot] = null
    cardEquip[cardId] = slots
    const idx = equipment.findIndex((e) => e.id === selected.id)
    if (idx >= 0) equipment[idx] = { ...equipment[idx], equippedTo: null }

    const before = computeCardPower(cardId, save.cardEquip?.[cardId], save.equipment ?? [])
    const after = computeCardPower(cardId, slots, equipment)
    popPowerDelta(after - before)

    const next: ExtendedSave = { ...save, equipment, cardEquip, lastOnlineAt: Date.now() }
    setSave(next)
    setSelected({ ...selected, equippedTo: null })
  }, [save, selected, popPowerDelta])

  const collectedSet = useMemo(() => new Set(save?.collected ?? []), [save])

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
    save,
    hydrated,
    visibleEquipment,
    equipTargets,
    collectedSet,
    totalPower,
    slotFilter,
    setSlotFilter,
    rarityFilter,
    setRarityFilter,
    sortKey,
    setSortKey,
    selected,
    setSelected,
    equipToCard,
    unequipItem,
    powerDelta,
    rarityTone,
  }
}

// ------- helpers -------

function createDefaultSave(rhId: string | null): ExtendedSave {
  return {
    rh_user_id: rhId,
    level: 1,
    stageIndex: 0,
    gold: 0,
    gem: 0,
    energy: 60,
    exp: 0,
    speed: 1,
    squad: [
      "t8-star", "wen-zong", "smile", "penguin", "nana",
    ].map((cardId) => {
      const def = CARD_POOL.find((c) => c.id === cardId)!
      return { cardId, level: 1, hp: def.hp, hpMax: def.hp }
    }),
    collected: ["t8-star", "wen-zong", "smile", "penguin", "nana"],
    lastTickAt: Date.now(),
    lastOnlineAt: Date.now(),
    equipment: makeStarterEquipment(22),
    cardEquip: {},
  }
}

function ensureEquipment(s: ExtendedSave, rhId: string | null): ExtendedSave {
  const next: ExtendedSave = { ...s, rh_user_id: s.rh_user_id ?? rhId }
  if (!Array.isArray(next.equipment) || next.equipment.length === 0) {
    next.equipment = makeStarterEquipment(22)
  }
  if (!next.cardEquip || typeof next.cardEquip !== "object") {
    next.cardEquip = {}
  }
  return next
}
