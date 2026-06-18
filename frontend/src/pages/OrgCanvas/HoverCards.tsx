/**
 * Portal-based hover tooltip — renders into document.body so it's
 * never clipped by parent overflow:hidden (React Flow nodes).
 */
import { useState, useRef, useCallback } from "react"
import { createPortal } from "react-dom"
import { CHAR_PROFILES, STAT_LABELS } from "@/lib/characterData"
import { CARD_POOL } from "@/lib/gameData"
import { ROOM_DEFS } from "./canvasTypes"

// ── Portal tooltip shell ─────────────────────────────────────
function TooltipPortal({
  x, y, children,
}: {
  x: number; y: number; children: React.ReactNode
}) {
  // offset so the card appears to the right and slightly above cursor
  const left = x + 16
  const top = y - 12
  return createPortal(
    <div
      className="fixed z-[9999] pointer-events-none"
      style={{ left, top, maxWidth: "220px" }}
    >
      {children}
    </div>,
    document.body,
  )
}

// ── HoverTarget — wraps any element and shows a tooltip on hover ──
export function HoverTarget({
  children,
  popup,
}: {
  children: React.ReactNode
  popup: (x: number, y: number) => React.ReactNode
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  const onEnter = useCallback((e: React.MouseEvent) => {
    setPos({ x: e.clientX, y: e.clientY })
  }, [])

  const onMove = useCallback((e: React.MouseEvent) => {
    setPos({ x: e.clientX, y: e.clientY })
  }, [])

  const onLeave = useCallback(() => setPos(null), [])

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={onEnter}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
      {pos && <TooltipPortal x={pos.x} y={pos.y}>{popup(pos.x, pos.y)}</TooltipPortal>}
    </div>
  )
}

// ── Character card tooltip content — dark theme with stat bars ───
export function CharTooltipContent({ cardId }: { cardId: string }) {
  const card = CARD_POOL.find((c) => c.id === cardId)
  const profile = CHAR_PROFILES[cardId]
  if (!card || !profile) return null

  const RARITY_COLOR: Record<string, string> = {
    R: "hsl(var(--border))",
    SR: "hsl(var(--primary))",
    SSR: "hsl(280 55% 65%)",
    UR: "hsl(var(--warning))",
  }
  const statEntries = Object.entries(STAT_LABELS) as Array<[keyof typeof STAT_LABELS, typeof STAT_LABELS[keyof typeof STAT_LABELS]]>

  return (
    <div className="rounded-2xl shadow-2xl p-3.5" style={{ minWidth: 220, background: "hsl(var(--card))", border: "1.5px solid hsl(var(--border))", boxShadow: "0 8px 32px hsl(var(--foreground) / 0.15)" }}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-white shrink-0"
          style={{ background: RARITY_COLOR[card.rarity] ?? "hsl(var(--border))" }}>{card.rarity}</span>
        <span className="font-black text-sm truncate text-foreground">{card.name}</span>
      </div>
      <div className="text-[10px] mb-0.5 leading-tight text-primary">{profile.title}</div>
      <div className="text-[9px] mb-2.5 leading-snug text-muted-foreground">{profile.bio}</div>

      {/* Stat bars with values */}
      <div className="flex flex-col gap-1.5 mb-2.5">
        {statEntries.map(([key, meta]) => {
          const val = profile.stats[key]
          const pct = Math.min(100, (val / 1000) * 100)
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="text-[9px] w-8 shrink-0 font-medium" style={{ color: meta.color }}>{meta.label}</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border) / 0.5)" }}>
                <div className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, background: meta.color }} />
              </div>
              <span className="text-[10px] font-black tabular-nums w-8 text-right shrink-0" style={{ color: meta.color }}>{val}</span>
            </div>
          )
        })}
      </div>

      {/* Specialty rooms — no emoji */}
      {profile.specialty.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-2 border-t border-border">
          {profile.specialty.map((rt) => {
            const rdef = ROOM_DEFS[rt as keyof typeof ROOM_DEFS]
            return rdef ? (
              <span key={rt} className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold"
                style={{ background: "hsl(var(--primary) / 0.1)", color: "hsl(var(--primary))", border: "1px solid hsl(var(--primary) / 0.3)" }}>
                {rdef.label}
              </span>
            ) : null
          })}
        </div>
      )}
    </div>
  )
}

// Convenience wrapper for standalone use (left panel cards)
export function CharHoverCard({ cardId }: { cardId: string }) {
  return (
    <HoverTarget popup={() => <CharTooltipContent cardId={cardId} />}>
      <span />
    </HoverTarget>
  )
}

// ── Room hover card ──────────────────────────────────────────
export function RoomTooltipContent({
  roomType, level, memberCount, deptProjects, effectiveRate, upgradeCheckReason, nextCost,
}: {
  roomType: string; level: number; memberCount: number; deptProjects: number
  effectiveRate: string; upgradeCheckReason: string; nextCost: number
}) {
  const def = ROOM_DEFS[roomType as keyof typeof ROOM_DEFS]
  if (!def) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-2xl p-3" style={{ minWidth: "200px", fontSize: "11px" }}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-base leading-none">{def.icon}</span>
        <span className="font-bold text-gray-900">{def.label}</span>
        <span className="ml-auto text-[9px] font-semibold text-gray-400 shrink-0">Lv{level}</span>
      </div>
      <div className="text-[10px] text-gray-500 mb-2">{def.desc}</div>
      <div className="flex flex-col gap-1 text-[10px]">
        <div className="flex justify-between">
          <span className="text-gray-500">声望产出</span>
          <span className="font-bold text-gray-800">+{effectiveRate}/s</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">当前成员</span>
          <span className="font-bold text-gray-800">{memberCount} 人</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">完成项目</span>
          <span className="font-bold text-gray-800">{deptProjects} 次</span>
        </div>
      </div>
      {level < 3 && (
        <div className="mt-2 pt-2 border-t border-gray-100 text-[10px]">
          <div className="font-semibold text-gray-600 mb-0.5">升级 Lv{level}→{level + 1}</div>
          <div className={`text-[9px] leading-snug ${upgradeCheckReason ? "text-orange-600" : "text-emerald-600"}`}>
            {upgradeCheckReason || `消耗 ${nextCost} 声望即可升级`}
          </div>
        </div>
      )}
      {level === 3 && (
        <div className="mt-2 pt-2 border-t border-gray-100 text-[10px] text-purple-600 font-semibold">
          ✦ 顶尖部门 · 满级
        </div>
      )}
    </div>
  )
}

export function RoomHoverCard(props: {
  roomType: string; level: number; memberCount: number; deptProjects: number
  effectiveRate: string; upgradeCheckReason: string; nextCost: number
}) {
  return (
    <HoverTarget popup={() => <RoomTooltipContent {...props} />}>
      <span />
    </HoverTarget>
  )
}
