export type EquipSlot = "weapon" | "armor" | "accessory" | "mount"
export type EquipRarity = "R" | "SR" | "SSR" | "UR"

export interface EquipmentItem {
  id: string
  slot: EquipSlot
  rarity: EquipRarity
  name: string
  level: number
  // 主属性 / 副属性, 不同部位侧重不同
  atk?: number
  hp?: number
  speed?: number
  // 当前穿戴在哪张卡(cardId), null 表示在背包
  equippedTo: string | null
}

export type CardEquipSlots = {
  weapon: string | null
  armor: string | null
  accessory: string | null
  mount: string | null
}

export const EMPTY_SLOTS: CardEquipSlots = {
  weapon: null,
  armor: null,
  accessory: null,
  mount: null,
}

export const SLOT_LABEL: Record<EquipSlot, string> = {
  weapon: "武器",
  armor: "护甲",
  accessory: "饰品",
  mount: "坐骑",
}

export const RARITY_ORDER: EquipRarity[] = ["R", "SR", "SSR", "UR"]
