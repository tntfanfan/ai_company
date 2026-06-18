import type { BuffResult } from "./canvasTypes"
import type { CardRole } from "@/types/game"
import { CARD_POOL } from "@/lib/gameData"

export function getMemberRoles(memberIds: string[]): CardRole[] {
  return memberIds
    .map((id) => CARD_POOL.find((c) => c.id === id)?.role)
    .filter(Boolean) as CardRole[]
}

interface NodeInfo {
  id: string
  memberRoles: CardRole[]
  memberIds: string[]
}

interface EdgeInfo {
  source: string
  target: string
}

function hasRoles(roles: CardRole[], ...needed: CardRole[]): boolean {
  return needed.every((r) => roles.includes(r))
}

function uniqueRoleCount(roles: CardRole[]): number {
  return new Set(roles).size
}

export function calcBuffs(
  nodes: NodeInfo[],
  edges: EdgeInfo[],
): BuffResult[] {
  const results: BuffResult[] = []

  for (const node of nodes) {
    const roles = node.memberRoles

    if (hasRoles(roles, "提示词师", "工作流师")) {
      results.push({
        id: `inspire-${node.id}`,
        name: "灵感共振",
        description: `[${node.id}] 提示词师 × 工作流师`,
        effect: "全员 ATK +12%",
        icon: "✦",
        sourceNodeIds: [node.id],
      })
    }
    if (hasRoles(roles, "炼丹师", "节点匠")) {
      results.push({
        id: `alchemy-${node.id}`,
        name: "炼制加速",
        description: `[${node.id}] 炼丹师 × 节点匠`,
        effect: "经验获取 +20%",
        icon: "⚗",
        sourceNodeIds: [node.id],
      })
    }
    if (hasRoles(roles, "Agent 训师", "调度师")) {
      results.push({
        id: `compute-${node.id}`,
        name: "算力统筹",
        description: `[${node.id}] Agent 训师 × 调度师`,
        effect: "金币 +15% / 秒",
        icon: "⚡",
        sourceNodeIds: [node.id],
      })
    }
    if (hasRoles(roles, "提示词师", "炼丹师")) {
      results.push({
        id: `style-${node.id}`,
        name: "风格迁移",
        description: `[${node.id}] 提示词师 × 炼丹师`,
        effect: "HP +18%",
        icon: "◈",
        sourceNodeIds: [node.id],
      })
    }
    if (uniqueRoleCount(roles) >= 3) {
      results.push({
        id: `fullstack-${node.id}`,
        name: "全栈觉醒",
        description: `[${node.id}] 3 种以上职业共存`,
        effect: "全员属性 +8%",
        icon: "◉",
        sourceNodeIds: [node.id],
      })
    }
    if (node.memberIds.length >= 5) {
      results.push({
        id: `fullteam-${node.id}`,
        name: "满编冲锋",
        description: `[${node.id}] 5 人满员`,
        effect: "ATK +10%, HP +10%",
        icon: "◎",
        sourceNodeIds: [node.id],
      })
    }
  }

  // 跨容器连线 buff: T8-STAR ↔ 温总
  for (const edge of edges) {
    const src = nodes.find((n) => n.id === edge.source)
    const tgt = nodes.find((n) => n.id === edge.target)
    if (!src || !tgt) continue
    const hasStar = (ids: string[]) => ids.includes("t8-star")
    const hasWen = (ids: string[]) => ids.includes("wen-zong")
    if (
      (hasStar(src.memberIds) && hasWen(tgt.memberIds)) ||
      (hasWen(src.memberIds) && hasStar(tgt.memberIds))
    ) {
      if (!results.some((r) => r.name === "创始人链路")) {
        results.push({
          id: "founder-link",
          name: "创始人链路",
          description: "T8-STAR 容器 ↔ 温总 容器",
          effect: "全局战力 +25%",
          icon: "★",
          sourceNodeIds: [edge.source, edge.target],
        })
      }
    }
  }

  return results
}
