import { CARD_POOL } from "@/lib/gameData"
import { scoreLabel } from "./projectSystem"
import { ROOM_DEFS } from "./canvasTypes"
import type { CompletedProject } from "./projectSystem"
import { SlimeAvatar } from "@/components/SlimeAvatar"

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(Math.round(n))
}

export function Portfolio({ projects }: { projects: CompletedProject[] }) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-4 py-8">
        <div className="text-4xl">📁</div>
        <div className="text-[11px] text-muted-foreground leading-relaxed">
          还没有完成的产品<br />开始一个项目，完成后会显示在这里
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 px-2 pb-3 overflow-y-auto scrollbar-thin flex-1">
      {projects.map((p) => {
        const sl = scoreLabel(p.score)
        const roomDef = ROOM_DEFS[p.roomType as keyof typeof ROOM_DEFS]
        const memberCards = p.memberIds
          .map((id) => CARD_POOL.find((c) => c.id === id))
          .filter(Boolean) as typeof CARD_POOL
        return (
          <div key={p.id} className="bg-background border border-border rounded-xl p-3">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-base shrink-0 leading-none">{roomDef?.icon ?? "📦"}</span>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-bold text-foreground truncate">{p.name}</span>
                  <span className="text-[9px] text-muted-foreground">{roomDef?.label}</span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0">
                <span className="text-xs font-extrabold" style={{ color: sl.color }}>{p.score}</span>
                <span className="text-[9px] font-semibold" style={{ color: sl.color }}>{sl.label}</span>
              </div>
            </div>

            {/* Team slimes */}
            <div className="flex items-center gap-1.5 mb-2">
              {memberCards.map((c) => (
                <SlimeAvatar key={c.id} cardId={c.id} size={28} animated={false} />
              ))}
            </div>

            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">{new Date(p.completedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
              <span className="font-bold text-amber-700">⭐ +{fmt(p.prestigeEarned)} 声望</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
