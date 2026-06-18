export type Rarity = "R" | "SR" | "SSR" | "UR"

export type CardRole = "提示词师" | "工作流师" | "节点匠" | "炼丹师" | "Agent 训师" | "调度师"

export interface CardDef {
  id: string
  name: string
  role: CardRole
  symbol: string
  rarity: Rarity
  hue: number
  atk: number
  hp: number
}

export interface StageDef {
  id: string
  chapter: number
  index: number
  name: string
  expGoal: number
  goldRate: number
  expRate: number
  gemRate: number
  bgHue: number
}

export interface SquadMember {
  cardId: string
  level: number
  hp: number
  hpMax: number
}

export interface PlayerState {
  rh_user_id: string | null
  level: number
  stageIndex: number
  gold: number
  gem: number
  energy: number
  exp: number
  speed: 1 | 2 | 4
  squad: SquadMember[]
  collected: string[]
  lastTickAt: number
  lastOnlineAt: number
}
