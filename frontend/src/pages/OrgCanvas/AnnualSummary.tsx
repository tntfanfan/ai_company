import { SlimeAvatar } from "@/components/SlimeAvatar"
import { CARD_POOL } from "@/lib/gameData"
import { Modal, Button, Card } from "animal-island-ui"

export interface MilestoneData {
  prestige: number
  totalProjects: number
  topScore: number
  buffCount: number
  unlockedCharId?: string
  level: number
}

const MILESTONE_THRESHOLDS = [500, 2000, 5000, 10000, 30000]

export function getMilestoneLevel(prestige: number): number {
  let lv = 0
  for (const t of MILESTONE_THRESHOLDS) { if (prestige >= t) lv++ }
  return lv
}

const STUDIO_LEVEL_LABELS = ["初创工作室", "成长型团队", "业界知名", "行业标杆", "传说工作室", "AI 殿堂"]

const UNLOCK_AT: Record<number, string> = {
  500:   "cross-fish",
  2000:  "lora-tuner",
  5000:  "agent-smith",
  10000: "workflow-craft",
}

export function getUnlockAtPrestige(prestige: number): string | undefined {
  return UNLOCK_AT[prestige]
}

export function getNextMilestone(prestige: number): number {
  return MILESTONE_THRESHOLDS.find((t) => t > prestige) ?? 99999
}

export function AnnualSummary({ data, onClose }: { data: MilestoneData; onClose: () => void }) {
  const level = getMilestoneLevel(data.prestige)
  const studioLabel = STUDIO_LEVEL_LABELS[level] ?? STUDIO_LEVEL_LABELS[0]
  const unlocked = data.unlockedCharId ? CARD_POOL.find((c) => c.id === data.unlockedCharId) : null

  return (
    <Modal
      open={true}
      title={<div className="text-center">🏆 声望里程碑！</div>}
      onClose={onClose}
      onOk={onClose}
      typewriter={false}
      maskClosable
      footer={
        <div className="px-1 pb-1">
          <Button type="primary" block onClick={onClose}>继续奋斗 →</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 py-2">
        {/* Studio level badge */}
        <div className="text-center text-sm font-semibold text-primary">{studioLabel}</div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "累计声望", value: data.prestige.toLocaleString(), icon: "⭐", color: "app-yellow" as const },
            { label: "完成项目", value: String(data.totalProjects), icon: "📁", color: "app-teal" as const },
            { label: "相性 Buff", value: String(data.buffCount), icon: "✦", color: "app-blue" as const },
          ].map(({ label, value, icon, color }) => (
            <Card key={label} color={color} className="p-2 text-center !rounded-xl">
              <div className="text-lg">{icon}</div>
              <div className="text-[9px] mt-0.5 text-muted-foreground">{label}</div>
              <div className="font-extrabold text-sm text-foreground">{value}</div>
            </Card>
          ))}
        </div>

        {/* Unlocked character */}
        {unlocked && (
          <Card color="app-teal" pattern="app-teal" className="!rounded-2xl p-3">
            <div className="flex items-center gap-3">
              <SlimeAvatar cardId={unlocked.id} size={52} />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  🎊 新角色解锁！
                </div>
                <div className="font-extrabold text-sm text-foreground">{unlocked.name}</div>
                <div className="text-[10px] text-muted-foreground">{unlocked.rarity}</div>
              </div>
            </div>
          </Card>
        )}

        {data.topScore >= 80 && (
          <div className="text-center text-sm text-muted-foreground">
            最高评分: <span className="font-bold text-primary">{data.topScore}</span> · 继续冲击 100 分！
          </div>
        )}
      </div>
    </Modal>
  )
}
