import type { EquipmentItem, EquipRarity, EquipSlot, CardEquipSlots } from "@/types/equipment"
import { CARD_POOL } from "@/lib/gameData"

const WEAPON_NAMES = ["Prompt 笔", "提示词卷", "AI 画刷", "工作流模板", "Lora 模型卡", "节点画笔", "调度棒", "Agent 配方"]
const ARMOR_NAMES = ["显存披风", "算力护甲", "GPU 铠甲", "集群斗篷", "缓存软甲", "调度披肩"]
const ACCESSORY_NAMES = ["节点徽章", "API 钥匙", "调度令", "模型印章", "Token 戒指", "工作流签证"]
const MOUNT_NAMES = ["算力骏马", "GPU 飞鱼", "推理快艇", "渲染雪豹", "节点骆驼", "云端独角兽"]

const RARITY_WEIGHT: Record<EquipRarity, number> = { R: 1, SR: 1.7, SSR: 2.6, UR: 4 }

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function rollRarity(luck = 0): EquipRarity {
  const roll = Math.random() - luck
  if (roll < 0.55) return "R"
  if (roll < 0.85) return "SR"
  if (roll < 0.97) return "SSR"
  return "UR"
}

let __idSeq = 0
function nextId(slot: EquipSlot) {
  __idSeq += 1
  return `eq-${slot}-${Date.now().toString(36)}-${__idSeq}`
}

export function makeEquipment(slot: EquipSlot, rarity?: EquipRarity): EquipmentItem {
  const r = rarity ?? rollRarity()
  const w = RARITY_WEIGHT[r]
  const baseLevel = 1
  const item: EquipmentItem = {
    id: nextId(slot),
    slot,
    rarity: r,
    name: "",
    level: baseLevel,
    equippedTo: null,
  }
  switch (slot) {
    case "weapon":
      item.name = pick(WEAPON_NAMES)
      item.atk = Math.round(8 * w + Math.random() * 4 * w)
      break
    case "armor":
      item.name = pick(ARMOR_NAMES)
      item.hp = Math.round(40 * w + Math.random() * 20 * w)
      break
    case "accessory":
      item.name = pick(ACCESSORY_NAMES)
      item.atk = Math.round(4 * w + Math.random() * 2 * w)
      item.hp = Math.round(20 * w + Math.random() * 10 * w)
      break
    case "mount":
      item.name = pick(MOUNT_NAMES)
      item.hp = Math.round(30 * w + Math.random() * 15 * w)
      item.speed = Math.round(2 * w + Math.random() * w)
      break
  }
  return item
}

export function makeStarterEquipment(count = 22): EquipmentItem[] {
  const items: EquipmentItem[] = []
  const slots: EquipSlot[] = ["weapon", "armor", "accessory", "mount"]
  for (let i = 0; i < count; i++) {
    const slot = slots[i % slots.length]
    items.push(makeEquipment(slot))
  }
  return items
}

// 计算单张卡总战力 (基础 + 装备加成)
export function computeCardPower(
  cardId: string,
  cardEquipSlots: CardEquipSlots | undefined,
  equipment: EquipmentItem[],
): number {
  const card = CARD_POOL.find((c) => c.id === cardId)
  if (!card) return 0
  let atk = card.atk
  let hp = card.hp
  let speed = 0
  const slots = cardEquipSlots ?? { weapon: null, armor: null, accessory: null, mount: null }
  for (const key of Object.keys(slots) as Array<keyof CardEquipSlots>) {
    const eqId = slots[key]
    if (!eqId) continue
    const eq = equipment.find((e) => e.id === eqId)
    if (!eq) continue
    if (eq.atk) atk += eq.atk
    if (eq.hp) hp += eq.hp
    if (eq.speed) speed += eq.speed
  }
  // 战力公式: ATK*4 + HP + speed*8
  return Math.round(atk * 4 + hp + speed * 8)
}

export function computeSquadPower(
  squad: Array<{ cardId: string }>,
  cardEquipMap: Record<string, CardEquipSlots>,
  equipment: EquipmentItem[],
): number {
  return squad.reduce((sum, m) => sum + computeCardPower(m.cardId, cardEquipMap[m.cardId], equipment), 0)
}

export function rarityTone(r: EquipRarity) {
  switch (r) {
    case "R":   return { text: "text-slate-600 bg-slate-100",       border: "border-slate-200" }
    case "SR":  return { text: "text-sky-600 bg-sky-100",           border: "border-sky-200" }
    case "SSR": return { text: "text-fuchsia-600 bg-fuchsia-100",   border: "border-fuchsia-200" }
    case "UR":  return { text: "text-amber-700 bg-amber-100",       border: "border-amber-200" }
  }
}
