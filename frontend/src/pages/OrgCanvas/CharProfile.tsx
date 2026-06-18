import { CHAR_PROFILES, STAT_LABELS, STAT_MAX, type CharStats } from "@/lib/characterData"
import { CARD_POOL } from "@/lib/gameData"
import { ROOM_DEFS } from "./canvasTypes"
import { Card } from "animal-island-ui"

export function CharProfile({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const card = CARD_POOL.find((c) => c.id === cardId)
  const profile = CHAR_PROFILES[cardId]
  if (!card || !profile) return null

  const statEntries = Object.entries(STAT_LABELS) as Array<[keyof CharStats, typeof STAT_LABELS[keyof CharStats]]>

  return (
    <Card color="default" className="!rounded-2xl !shadow-2xl p-4 w-56">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground shrink-0">{card.rarity}</span>
        <span className="font-black text-sm text-foreground flex-1 truncate">{card.name}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none ml-1">×</button>
      </div>

      {/* Title + bio */}
      <div className="text-[10px] font-semibold text-muted-foreground mb-0.5">{profile.title}</div>
      <div className="text-[9px] text-muted-foreground mb-3 leading-snug">{profile.bio}</div>

      {/* Stats */}
      <div className="mb-3">
        <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">属性值（上限 {STAT_MAX}）</div>
        <div className="flex flex-col gap-1">
          {statEntries.map(([key, meta]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-[10px] flex items-center gap-1 text-foreground">
                <span>{meta.icon}</span>{meta.label}
              </span>
              <span className="text-[13px] font-black tabular-nums text-primary">
                {profile.stats[key]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Specialty */}
      {profile.specialty.length > 0 && (
        <div>
          <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">擅长部门</div>
          <div className="flex flex-wrap gap-1">
            {profile.specialty.map((rt) => {
              const def = ROOM_DEFS[rt as keyof typeof ROOM_DEFS]
              return def ? (
                <span key={rt} className="text-[9px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-lg">
                  {def.icon} {def.label}
                </span>
              ) : null
            })}
          </div>
        </div>
      )}
    </Card>
  )
}
