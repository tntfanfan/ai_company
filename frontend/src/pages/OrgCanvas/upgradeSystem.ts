import type { RoomType } from "./canvasTypes"

export interface UpgradeReq {
  prestige: number
  compute: number
  funds: number
  creativity: number
  minMembers: number
  minProjects: number
}

// Lv1→2 and Lv2→3 costs per room type
export const UPGRADE_REQS: Record<RoomType, [UpgradeReq, UpgradeReq]> = {
  //            Lv1→2                                                    Lv2→3
  engineering: [
    { prestige: 400,  compute: 100, funds: 200,  creativity: 0,   minMembers: 1, minProjects: 2 },
    { prestige: 1000, compute: 300, funds: 600,  creativity: 0,   minMembers: 2, minProjects: 6 },
  ],
  product: [
    { prestige: 300,  compute: 50,  funds: 150,  creativity: 80,  minMembers: 1, minProjects: 2 },
    { prestige: 800,  compute: 150, funds: 400,  creativity: 200, minMembers: 2, minProjects: 5 },
  ],
  design: [
    { prestige: 350,  compute: 0,   funds: 150,  creativity: 120, minMembers: 1, minProjects: 2 },
    { prestige: 900,  compute: 0,   funds: 400,  creativity: 300, minMembers: 2, minProjects: 5 },
  ],
  ai_lab: [
    { prestige: 600,  compute: 200, funds: 300,  creativity: 0,   minMembers: 1, minProjects: 3 },
    { prestige: 1500, compute: 600, funds: 800,  creativity: 0,   minMembers: 2, minProjects: 8 },
  ],
  ops: [
    { prestige: 250,  compute: 0,   funds: 200,  creativity: 50,  minMembers: 1, minProjects: 1 },
    { prestige: 600,  compute: 0,   funds: 500,  creativity: 120, minMembers: 2, minProjects: 4 },
  ],
  marketing: [
    { prestige: 200,  compute: 0,   funds: 250,  creativity: 100, minMembers: 1, minProjects: 1 },
    { prestige: 500,  compute: 0,   funds: 600,  creativity: 250, minMembers: 2, minProjects: 4 },
  ],
  rest: [
    { prestige: 150,  compute: 0,   funds: 100,  creativity: 0,   minMembers: 1, minProjects: 0 },
    { prestige: 400,  compute: 0,   funds: 250,  creativity: 0,   minMembers: 2, minProjects: 0 },
  ],
  data_analysis: [
    { prestige: 350,  compute: 120, funds: 150,  creativity: 0,   minMembers: 1, minProjects: 2 },
    { prestige: 900,  compute: 350, funds: 400,  creativity: 0,   minMembers: 2, minProjects: 6 },
  ],
  user_research: [
    { prestige: 300,  compute: 50,  funds: 120,  creativity: 80,  minMembers: 1, minProjects: 2 },
    { prestige: 750,  compute: 150, funds: 300,  creativity: 200, minMembers: 2, minProjects: 5 },
  ],
  media_studio: [
    { prestige: 400,  compute: 0,   funds: 200,  creativity: 150, minMembers: 1, minProjects: 2 },
    { prestige: 1000, compute: 0,   funds: 500,  creativity: 400, minMembers: 2, minProjects: 6 },
  ],
  training: [
    { prestige: 200,  compute: 80,  funds: 100,  creativity: 50,  minMembers: 1, minProjects: 1 },
    { prestige: 500,  compute: 200, funds: 250,  creativity: 100, minMembers: 2, minProjects: 3 },
  ],
  open_lab: [
    { prestige: 800,  compute: 300, funds: 400,  creativity: 200, minMembers: 1, minProjects: 4 },
    { prestige: 2000, compute: 800, funds: 1000, creativity: 500, minMembers: 2, minProjects: 10},
  ],
  outdoor_pr: [
    { prestige: 300,  compute: 0,   funds: 180,  creativity: 80,  minMembers: 1, minProjects: 1 },
    { prestige: 700,  compute: 0,   funds: 450,  creativity: 200, minMembers: 2, minProjects: 4 },
  ],
}

export const LEVEL_LABELS: Record<number, { badge: string; color: string; slots: number; outputMult: number }> = {
  1: { badge: "",     color: "",        slots: 5, outputMult: 1.0 },
  2: { badge: "精锐", color: "#f59e0b", slots: 6, outputMult: 1.5 },
  3: { badge: "顶尖", color: "#7c3aed", slots: 7, outputMult: 2.0 },
}

export function canUpgrade(
  level: number,
  roomType: RoomType,
  prestige: number,
  memberCount: number,
  completedInDept: number,
  compute = 0,
  funds = 0,
  creativity = 0,
): { ok: boolean; reason?: string } {
  if (level >= 3) return { ok: false, reason: "已是最高等级" }
  if (!roomType) return { ok: false, reason: "无效部门" }
  const req = UPGRADE_REQS[roomType]?.[level - 1]
  if (!req) return { ok: false, reason: "无法升级" }
  if (memberCount < req.minMembers) return { ok: false, reason: `需要至少 ${req.minMembers} 名成员` }
  if (prestige < req.prestige)      return { ok: false, reason: `声望不足（需 ${req.prestige}）` }
  if (req.compute > 0 && compute < req.compute)          return { ok: false, reason: `算力不足（需 ${req.compute}）` }
  if (req.funds > 0 && funds < req.funds)                return { ok: false, reason: `资金不足（需 ${req.funds}）` }
  if (req.creativity > 0 && creativity < req.creativity) return { ok: false, reason: `创意不足（需 ${req.creativity}）` }
  return { ok: true }
}

export function upgradeFullCost(level: number, roomType: RoomType): UpgradeReq | null {
  return UPGRADE_REQS[roomType]?.[level - 1] ?? null
}

// Kept for backwards compat
export function upgradeCost(level: number, roomType: RoomType): number {
  return UPGRADE_REQS[roomType]?.[level - 1]?.prestige ?? 0
}
