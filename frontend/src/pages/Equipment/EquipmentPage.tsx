import { useNavigate } from "react-router-dom"
import {
  Sword,
  Shield,
  Gem,
  Star,
  Zap as ZapIcon,
  CircleUser,
  LogOut,
  ArrowLeft,
  Filter,
  Sparkles,
  Bot,
  Wand2,
  Workflow,
  Cpu,
  Boxes,
  FlaskConical,
  XCircle,
  Inbox,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CARD_POOL } from "@/lib/gameData"
import { computeCardPower } from "@/lib/equipmentData"
import { SLOT_LABEL, type EquipSlot, type EquipRarity, type EquipmentItem } from "@/types/equipment"
import type { useEquipment } from "./useEquipment"

type VM = ReturnType<typeof useEquipment>

const SLOT_ICONS: Record<EquipSlot, typeof Sword> = {
  weapon: Sword,
  armor: Shield,
  accessory: Gem,
  mount: Star,
}

const RARITY_ALL: Array<"all" | EquipRarity> = ["all", "R", "SR", "SSR", "UR"]
const SLOT_ALL: Array<"all" | EquipSlot> = ["all", "weapon", "armor", "accessory", "mount"]

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`
  return Math.floor(n).toLocaleString("en-US")
}

function EquipmentCard({
  item,
  onClick,
  selected,
  rarityTone,
  ownerName,
}: {
  item: EquipmentItem
  onClick: () => void
  selected?: boolean
  rarityTone: VM["rarityTone"]
  ownerName?: string
}) {
  const tone = rarityTone(item.rarity)
  const SlotIcon = SLOT_ICONS[item.slot]
  return (
    <button
      onClick={onClick}
      className={`shrink-0 w-[88px] h-[120px] rounded-2xl bg-card border ${tone.border} ${
        selected ? "ring-2 ring-primary" : ""
      } flex flex-col items-center justify-between py-2.5 px-2 transition-all hover:-translate-y-0.5 text-left`}
      style={{
        boxShadow: "0 1px 2px hsl(220 30% 80% / 0.4), 0 4px 8px -3px hsl(220 30% 80% / 0.3)",
      }}
    >
      <div className="flex items-center justify-between w-full px-0.5">
        <span className={`text-[9px] font-semibold tracking-wider px-1.5 py-0.5 rounded-md ${tone.text}`}>
          {item.rarity}
        </span>
        {item.equippedTo && (
          <span className="text-[8px] text-primary font-bold tracking-wide">已穿</span>
        )}
      </div>
      <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
        <SlotIcon className="w-6 h-6" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col items-center gap-0.5 w-full">
        <div className="text-[10px] font-semibold text-foreground leading-tight truncate w-full text-center">
          {item.name}
        </div>
        <div className="text-[9px] text-muted-foreground tabular-nums truncate w-full text-center">
          {ownerName ?? `${SLOT_LABEL[item.slot]} · Lv${item.level}`}
        </div>
      </div>
    </button>
  )
}

export function EquipmentPage(p: VM) {
  const navigate = useNavigate()
  const {
    account,
    accountReady,
    loginWithRunningHub,
    logoutRunningHub,
    save,
    hydrated,
    visibleEquipment,
    equipTargets,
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
  } = p

  const cardOwnerName = (cardId: string | null) => {
    if (!cardId) return undefined
    return CARD_POOL.find((c) => c.id === cardId)?.name
  }

  return (
    <TooltipProvider delayDuration={150}>
      <main
        className="relative min-h-screen w-full overflow-hidden font-sans text-foreground"
        style={{
          background: "hsl(210 14% 97%)",
          minHeight: "100vh",
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[260px] opacity-60"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 50% 0%, hsl(217 82% 94%) 0%, transparent 100%)",
          }}
        />

        {/* 顶栏 */}
        <header className="relative z-10 px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/game")}
              className="rounded-xl px-3 h-10 border border-border bg-card hover:bg-muted gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              返回
            </Button>

            <div className="flex items-center gap-2.5 mr-auto">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Sword className="w-4 h-4 text-primary" strokeWidth={2} />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-display font-extrabold text-base sm:text-lg text-foreground">装备背包</span>
                <span className="text-[10px] text-muted-foreground">挑一件穿到出战卡上</span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-muted-foreground">小队战力</span>
                  <span className="text-sm font-display font-bold tabular-nums">{fmt(totalPower)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2">
                <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                  <Inbox className="w-3.5 h-3.5" strokeWidth={2} />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-muted-foreground">已收集</span>
                  <span className="text-sm font-display font-bold tabular-nums">
                    {save?.equipment?.length ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="ml-auto">
              {!accountReady ? (
                <div className="h-10 px-3 rounded-xl border border-border bg-card text-xs text-muted-foreground flex items-center gap-2">
                  <Bot className="w-4 h-4 animate-spin" strokeWidth={1.6} />
                  <span>正在认你...</span>
                </div>
              ) : account ? (
                <div className="flex items-center gap-2 bg-card border border-border rounded-xl pl-1.5 pr-2 py-1.5">
                  <div className="w-7 h-7 rounded-lg overflow-hidden bg-muted flex items-center justify-center text-muted-foreground">
                    {account.avatar ? (
                      <img src={account.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <CircleUser className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </div>
                  <div className="hidden sm:flex flex-col leading-tight max-w-[110px]">
                    <span className="text-xs font-semibold truncate">{account.displayName}</span>
                    <span className="text-[10px] text-muted-foreground">RunningHub</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={logoutRunningHub} title="退出登录">
                    <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={loginWithRunningHub}
                  className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground h-10 px-4 font-semibold"
                >
                  <CircleUser className="w-4 h-4 mr-1.5" strokeWidth={2} />
                  使用 RunningHub 登录
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* 筛选条 */}
        <section className="relative z-10 px-4 sm:px-6 lg:px-10 mt-5">
          <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3" strokeWidth={2} /> 部位
              </span>
              {SLOT_ALL.map((s) => (
                <button
                  key={s}
                  onClick={() => setSlotFilter(s)}
                  className={`px-2.5 h-8 rounded-lg text-xs font-semibold border transition-colors ${
                    slotFilter === s
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground/70 border-border hover:bg-muted"
                  }`}
                >
                  {s === "all" ? "全部" : SLOT_LABEL[s as EquipSlot]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider mr-1">稀有度</span>
              {RARITY_ALL.map((r) => (
                <button
                  key={r}
                  onClick={() => setRarityFilter(r)}
                  className={`px-2.5 h-8 rounded-lg text-xs font-semibold border transition-colors ${
                    rarityFilter === r
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground/70 border-border hover:bg-muted"
                  }`}
                >
                  {r === "all" ? "全部" : r}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">排序</span>
                {(["rarity", "power", "slot"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setSortKey(k)}
                    className={`px-2.5 h-8 rounded-lg text-xs font-semibold border transition-colors ${
                      sortKey === k
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground/70 border-border hover:bg-muted"
                    }`}
                  >
                    {k === "rarity" ? "稀有度" : k === "power" ? "战力" : "部位"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 背包网格 */}
        <section className="relative z-10 px-4 sm:px-6 lg:px-10 mt-5 pb-12">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-display text-base sm:text-lg font-bold">装备列表</h2>
              <span className="text-[10px] text-muted-foreground">点装备查看 / 一键穿戴</span>
            </div>

            {!hydrated ? (
              <div className="py-12 text-center text-sm text-muted-foreground">加载中...</div>
            ) : visibleEquipment.length === 0 ? (
              <div className="py-12 flex flex-col items-center gap-3 text-center">
                <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                  <Inbox className="w-6 h-6" strokeWidth={1.6} />
                </div>
                <div className="text-sm text-foreground/80">这个筛选下没有装备</div>
                <button
                  onClick={() => { setSlotFilter("all"); setRarityFilter("all") }}
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  清空筛选 →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3">
                {visibleEquipment.map((item) => (
                  <EquipmentCard
                    key={item.id}
                    item={item}
                    rarityTone={rarityTone}
                    onClick={() => setSelected(item)}
                    selected={selected?.id === item.id}
                    ownerName={cardOwnerName(item.equippedTo)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 战力变化飘屏 */}
        <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          {powerDelta && (
            <div
              className="absolute text-2xl font-display font-extrabold tabular-nums"
              style={{
                animation: "coin-pop 1s cubic-bezier(0.2, 0, 0, 1) forwards",
                color: powerDelta.value >= 0 ? "hsl(142 60% 40%)" : "hsl(0 75% 55%)",
              }}
            >
              {powerDelta.value >= 0 ? "+" : ""}{powerDelta.value} 战力
            </div>
          )}
        </div>

        {/* 装备详情弹窗 */}
        <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null) }}>
          <DialogContent className="rounded-2xl bg-card max-w-md max-h-[85vh] overflow-y-auto">
            {selected && (
              <DetailContent
                selected={selected}
                save={save}
                equipTargets={equipTargets}
                rarityTone={rarityTone}
                onEquip={equipToCard}
                onUnequip={unequipItem}
                onClose={() => setSelected(null)}
              />
            )}
          </DialogContent>
        </Dialog>
      </main>
    </TooltipProvider>
  )
}

function DetailContent({
  selected,
  save,
  equipTargets,
  rarityTone,
  onEquip,
  onUnequip,
  onClose,
}: {
  selected: EquipmentItem
  save: VM["save"]
  equipTargets: VM["equipTargets"]
  rarityTone: VM["rarityTone"]
  onEquip: (cardId: string) => void
  onUnequip: () => void
  onClose: () => void
}) {
  const tone = rarityTone(selected.rarity)
  const SlotIcon = SLOT_ICONS[selected.slot]

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display text-lg flex items-center gap-2">
          <SlotIcon className="w-4 h-4 text-primary" strokeWidth={2} />
          {selected.name}
          <span className={`ml-1 text-[10px] font-semibold tracking-wider px-1.5 py-0.5 rounded-md ${tone.text}`}>
            {selected.rarity}
          </span>
        </DialogTitle>
        <DialogDescription>
          {SLOT_LABEL[selected.slot]} · 等级 {selected.level}
          {selected.equippedTo && (
            <>
              {" · "}
              <span className="text-primary font-semibold">已穿戴: {CARD_POOL.find((c) => c.id === selected.equippedTo)?.name}</span>
            </>
          )}
        </DialogDescription>
      </DialogHeader>

      {/* 属性 */}
      <div className="grid grid-cols-3 gap-2 my-2">
        <StatTile icon={Sword} label="ATK" value={selected.atk ?? 0} />
        <StatTile icon={Shield} label="HP" value={selected.hp ?? 0} />
        <StatTile icon={ZapIcon} label="速度" value={selected.speed ?? 0} />
      </div>

      {/* 卡牌列表 + 替换战力差 */}
      <div className="flex flex-col gap-2 mt-1">
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          穿到哪张卡(差值预览)
        </div>
        {save && equipTargets.map((card) => {
          const slots = save.cardEquip?.[card.id]
          const before = computeCardPower(card.id, slots, save.equipment ?? [])
          const slotsAfter = { weapon: null, armor: null, accessory: null, mount: null, ...(slots ?? {}) }
          slotsAfter[selected.slot] = selected.id
          const equipmentAfter = (save.equipment ?? []).map((e) =>
            e.id === selected.id ? { ...e, equippedTo: card.id } : e,
          )
          const after = computeCardPower(card.id, slotsAfter, equipmentAfter)
          const delta = after - before
          const isCurrent = selected.equippedTo === card.id
          const inSquad = save.squad.some((m) => m.cardId === card.id)
          return (
            <button
              key={card.id}
              onClick={() => onEquip(card.id)}
              disabled={isCurrent}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl border bg-card text-left transition-colors ${
                isCurrent
                  ? "opacity-60 cursor-not-allowed border-primary/30"
                  : "border-border hover:bg-muted"
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                {iconFor(card.role)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                  {card.name}
                  {inSquad && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-primary/10 text-primary font-bold">出战</span>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground tabular-nums">
                  战力 {before} → {after}
                </div>
              </div>
              <div
                className={`text-sm font-display font-extrabold tabular-nums ${
                  delta > 0 ? "text-emerald-600" : delta < 0 ? "text-rose-600" : "text-muted-foreground"
                }`}
              >
                {isCurrent ? "已穿" : `${delta >= 0 ? "+" : ""}${delta}`}
              </div>
            </button>
          )
        })}
      </div>

      <DialogFooter className="flex-row gap-2 sm:flex-row">
        {selected.equippedTo && (
          <Button
            onClick={() => { onUnequip() }}
            variant="outline"
            className="rounded-xl h-10 flex-1 border-border"
          >
            <XCircle className="w-4 h-4 mr-1.5" strokeWidth={2} />
            卸下
          </Button>
        )}
        <Button onClick={onClose} className="rounded-xl h-10 flex-1 bg-primary text-primary-foreground font-bold">
          关闭
        </Button>
      </DialogFooter>
    </>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Sword
  label: string
  value: number
}) {
  return (
    <div className="bg-muted rounded-xl p-3 flex flex-col items-center gap-1 border border-border">
      <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={2} />
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="font-display font-bold text-sm tabular-nums">{value > 0 ? `+${value}` : "—"}</span>
    </div>
  )
}

function iconFor(role: string) {
  const I =
    role === "提示词师"   ? Wand2 :
    role === "工作流师"   ? Workflow :
    role === "节点匠"     ? Boxes :
    role === "炼丹师"     ? FlaskConical :
    role === "Agent 训师" ? Bot :
    role === "调度师"     ? Cpu : Star
  return <I className="w-4 h-4" strokeWidth={1.6} />
}
