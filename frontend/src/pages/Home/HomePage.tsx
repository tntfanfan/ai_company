import {
  Coins,
  Gem,
  Sparkles,
  Sword,
  Wand2,
  CircleUser,
  LogOut,
  Layers,
  Settings as SettingsIcon,
  Zap,
  ChevronsRight,
  Lock,
  Star,
  Crown,
  Bot,
  Workflow,
  Cpu,
  Boxes,
  FlaskConical,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { CARD_POOL, STAGES, CHAPTER_TITLES } from "@/lib/gameData"
import { calcCrossSystemStatus, fmtBonus } from "@/lib/crossSystemBonuses"
import type { CardDef } from "@/types/game"
import type { useHome } from "./useHome"

type VM = ReturnType<typeof useHome>

// 跨系统联动徽章 — 显示画布声望对战场的加成
function SynergyBadge() {
  const status = calcCrossSystemStatus()
  if (!status.synergyActive || status.canvasToBattleBonus <= 0) return null
  return (
    <div
      className="flex items-center gap-1 px-2 py-1 rounded-xl border bg-card"
      style={{ borderColor: "hsl(280 60% 52% / 0.4)", background: "hsl(280 60% 52% / 0.06)" }}
      title={`画布声望 ${status.canvasPrestige} → 挂机收益加速 ${fmtBonus(status.canvasToBattleBonus)}`}
    >
      <span className="text-[9px] leading-none">🏢</span>
      <span className="text-[10px] font-bold" style={{ color: "hsl(280 60% 52%)" }}>
        {fmtBonus(status.canvasToBattleBonus)}
      </span>
    </div>
  )
}

function cardById(id: string): CardDef | undefined {
  return CARD_POOL.find((c) => c.id === id)
}

function roleIcon(role: string) {
  switch (role) {
    case "提示词师":  return Wand2
    case "工作流师":  return Workflow
    case "节点匠":    return Boxes
    case "炼丹师":    return FlaskConical
    case "Agent 训师": return Bot
    case "调度师":    return Cpu
    default: return Star
  }
}

const RARITY_LABEL: Record<string, { tone: string; ring: string }> = {
  R:   { tone: "text-slate-500 bg-slate-100",        ring: "border-slate-200" },
  SR:  { tone: "text-sky-600 bg-sky-100",            ring: "border-sky-200" },
  SSR: { tone: "text-fuchsia-600 bg-fuchsia-100",    ring: "border-fuchsia-200" },
  UR:  { tone: "text-amber-700 bg-amber-100",        ring: "border-amber-200" },
}

// 统一尺寸 / 极简卡片: 单色背景 + 细边框 + 一颗角色图标 + 小稀有度标签
// 默认尺寸 88x120, 大号(详情)112x152
function MiniCard({
  id,
  size = "default",
  selected = false,
}: {
  id: string
  size?: "default" | "lg"
  selected?: boolean
}) {
  const c = cardById(id)
  if (!c) return null
  const tone = RARITY_LABEL[c.rarity]
  const Role = roleIcon(c.role)
  const dims = size === "lg" ? "w-28 h-40" : "w-[88px] h-[120px]"
  const iconSize = size === "lg" ? "w-9 h-9" : "w-7 h-7"
  const iconWrap = size === "lg" ? "w-14 h-14" : "w-11 h-11"
  return (
    <div
      className={`shrink-0 ${dims} rounded-2xl bg-card border ${tone.ring} ${selected ? "ring-2 ring-primary" : ""} flex flex-col items-center justify-between py-2.5 px-2 transition-all`}
      style={{
        boxShadow: "0 1px 2px hsl(220 30% 80% / 0.4), 0 4px 8px -3px hsl(220 30% 80% / 0.3)",
      }}
    >
      <span className={`text-[9px] font-semibold tracking-wider px-1.5 py-0.5 rounded-md ${tone.tone}`}>
        {c.rarity}
      </span>
      <div className={`${iconWrap} rounded-xl bg-muted flex items-center justify-center text-muted-foreground`}>
        <Role className={iconSize} strokeWidth={1.6} />
      </div>
      <div className="flex flex-col items-center gap-0.5 w-full">
        <div className={`${size === "lg" ? "text-xs" : "text-[10px]"} font-semibold text-foreground leading-tight truncate w-full text-center`}>
          {c.name}
        </div>
        <div className="flex items-center gap-2 text-[9px] text-muted-foreground tabular-nums">
          <span>{c.role}</span>
          <span className="opacity-50">·</span>
          <span>ATK {c.atk}</span>
        </div>
      </div>
    </div>
  )
}

function StageNode({
  stage,
  status,
}: {
  stage: typeof STAGES[number]
  status: "cleared" | "current" | "locked"
}) {
  const isCurrent = status === "current"
  const cleared = status === "cleared"
  const base = "relative shrink-0 w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-display font-bold border transition-transform"
  const tone = cleared
    ? "bg-amber-50 border-amber-200 text-amber-700"
    : isCurrent
    ? "bg-primary/10 border-primary text-primary scale-105"
    : "bg-muted border-border text-muted-foreground"
  return (
    <div
      className={`${base} ${tone}`}
      style={isCurrent ? { boxShadow: "0 0 0 4px hsl(var(--primary) / 0.15)" } : undefined}
    >
      {status === "locked" && <Lock className="absolute top-1.5 right-1.5 w-3 h-3 opacity-60" strokeWidth={2} />}
      {cleared && <Crown className="absolute top-1.5 right-1.5 w-3 h-3" strokeWidth={2} />}
      <span className="text-base leading-none">{stage.id}</span>
      <span className="text-[9px] font-medium mt-1 opacity-80">CH{stage.chapter}</span>
    </div>
  )
}

function ResourceChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Coins
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2">
      <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
        <Icon className="w-3.5 h-3.5" strokeWidth={2} />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-[10px] text-muted-foreground">{label}</span>
        <span className="text-sm font-display font-bold text-foreground tabular-nums">{value}</span>
      </div>
    </div>
  )
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`
  return Math.floor(n).toLocaleString("en-US")
}

export function HomePage(p: VM) {
  const navigate = useNavigate()
  const {
    account,
    accountReady,
    loginWithRunningHub,
    logoutRunningHub,
    state,
    stage,
    visibleStages,
    collectedCards,
    offline,
    claimOffline,
    coinPops,
    claimBoost,
    setSpeed,
    skipStage,
    drawCard,
    swapSquad,
    showSquad,
    setShowSquad,
    showGacha,
    setShowGacha,
    gachaResult,
    dismissGachaResult,
  } = p

  const expPct = Math.min(100, (state.exp / stage.expGoal) * 100)

  return (
    <TooltipProvider delayDuration={150}>
      <main
        className="relative min-h-screen w-full overflow-hidden font-sans text-foreground"
        style={{
          background: "hsl(210 14% 97%)",
          minHeight: "100vh",
        }}
      >
        {/* 一层柔和的粉蓝渐变,不要满屏装饰 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[280px] opacity-60"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 50% 0%, hsl(217 82% 94%) 0%, transparent 100%)",
          }}
        />

        {/* 顶栏 */}
        <header className="relative z-10 px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate("/game")}
              className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              ← 画布
            </button>
            <div className="flex items-center gap-2.5 mr-auto">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" strokeWidth={2} />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-display font-extrabold text-base sm:text-lg text-foreground">RunningHub 历险记</span>
                <span className="text-[10px] text-muted-foreground">从文生图到 ComfyUI · 直至 Agent 大师</span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <ResourceChip icon={Coins} label="金币" value={fmt(state.gold)} />
              <ResourceChip icon={Gem} label="钻石" value={fmt(state.gem)} />
              <ResourceChip icon={Zap} label="体力" value={`${state.energy}`} />
              <ResourceChip icon={Star} label="等级" value={`Lv${state.level}`} />
              <SynergyBadge />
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

        {/* 当前关卡 + 进度条 */}
        <section className="relative z-10 px-4 sm:px-6 lg:px-10 mt-5 sm:mt-7">
          <div className="bg-card border border-border rounded-2xl px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-display font-extrabold text-primary text-base">
                {stage.id}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {CHAPTER_TITLES[stage.chapter - 1] ?? `第 ${stage.chapter} 章`} · {stage.id}
                </span>
                <span className="font-display font-bold text-base">{stage.name}</span>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  +{stage.goldRate.toFixed(1)}/秒 算力 · +{stage.expRate.toFixed(1)}/秒 经验
                </span>
              </div>
            </div>

            <div className="flex-1 sm:max-w-md flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-muted-foreground">通关进度</span>
                <span className="font-bold tabular-nums text-foreground/80">
                  {Math.floor(state.exp)} / {stage.expGoal}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 章节地图 */}
        <section className="relative z-10 mt-6 px-4 sm:px-6 lg:px-10">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">章节地图</h2>
            <span className="text-[10px] text-muted-foreground">向右滑动 · {CHAPTER_TITLES[stage.chapter - 1]}</span>
          </div>
          <div className="bg-card border border-border rounded-2xl px-4 py-5 overflow-x-auto scrollbar-thin">
            <div className="flex items-start gap-4 min-w-max">
              {visibleStages.map((s, idx) => {
                const prevS = idx > 0 ? visibleStages[idx - 1] : null
                const chapterChanged = prevS && prevS.chapter !== s.chapter
                const status: "cleared" | "current" | "locked" =
                  s.chapter < stage.chapter || (s.chapter === stage.chapter && s.index < stage.index)
                    ? "cleared"
                    : s.chapter === stage.chapter && s.index === stage.index
                    ? "current"
                    : "locked"
                return (
                  <div key={s.id} className="flex items-start gap-4">
                    {idx > 0 && (
                      <div className="flex items-center gap-4 mt-8">
                        {chapterChanged ? (
                          <div className="flex flex-col items-center gap-1 text-[9px] text-muted-foreground/70 font-semibold tracking-wide">
                            <div className="w-px h-6 bg-border" />
                            <span className="writing-mode-vertical rotate-0">{CHAPTER_TITLES[s.chapter - 1]?.split("·")[0]?.trim()}</span>
                          </div>
                        ) : (
                          <div
                            aria-hidden
                            className="w-6 h-px mt-8"
                            style={{ background: `repeating-linear-gradient(90deg, hsl(var(--border)) 0 4px, transparent 4px 8px)` }}
                          />
                        )}
                      </div>
                    )}
                    <div className="flex flex-col items-center gap-1.5">
                      <StageNode stage={s} status={status} />
                      <span className={`text-[9px] text-center max-w-[72px] leading-tight ${
                        status === "current" ? "text-primary font-semibold" : "text-muted-foreground"
                      }`}>
                        {s.name}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 出战小队(放在地图下方,统一卡片尺寸) */}
        <section className="relative z-10 mt-6 px-4 sm:px-6 lg:px-10">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-display text-base sm:text-lg font-bold">当前出战 · 5 人小队</h2>
              <button
                onClick={() => setShowSquad(true)}
                className="text-xs text-primary font-semibold hover:underline"
              >
                调整阵容 →
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-1">
              {state.squad.map((m, idx) => (
                <MiniCard key={`squad-${idx}`} id={m.cardId} />
              ))}
            </div>
          </div>
        </section>

        {/* 操作区 */}
        <section className="relative z-10 px-4 sm:px-6 lg:px-10 mt-6 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4">
            <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Button
                  onClick={claimBoost}
                  className="h-14 px-5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-display text-base font-bold flex-1 btn-breathe"
                >
                  <Sparkles className="w-4 h-4 mr-2" strokeWidth={2} />
                  一键领取挂机奖励
                  <ChevronsRight className="w-4 h-4 ml-2" strokeWidth={2} />
                </Button>
                <div className="flex items-stretch gap-2">
                  {([1, 2, 4] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSpeed(s)}
                      className={`px-3.5 h-11 rounded-xl font-display font-bold text-sm border transition-colors ${
                        state.speed === s
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-foreground/70 border-border hover:bg-muted"
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={skipStage}
                        disabled={state.gem < 2}
                        className={`px-3.5 h-11 rounded-xl border border-border bg-card text-foreground/80 font-display font-bold text-sm flex items-center gap-1.5 hover:bg-muted ${
                          state.gem < 2 ? "opacity-40 cursor-not-allowed" : ""
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" strokeWidth={2} />
                        跳关
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>消耗 2 钻石跳到下一关</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>

            <div className="flex lg:flex-col gap-2.5 lg:w-32">
              <SideButton icon={Layers} label="卡组" onClick={() => setShowSquad(true)} />
              <SideButton icon={Sword} label="装备" onClick={() => navigate("/equipment")} />
              <SideButton icon={Workflow} label="组织" onClick={() => navigate("/org-canvas")} />
              <SideButton icon={Gem} label="抽卡" onClick={() => setShowGacha(true)} />
              <SideButton icon={SettingsIcon} label="设置" onClick={() => alert("设置 · 后续版本开放")} />
            </div>
          </div>
        </section>

        {/* 飘屏 */}
        <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          {coinPops.map((p) => (
            <div
              key={p.id}
              className="absolute text-xl font-display font-extrabold"
              style={{
                animation: "coin-pop 1s cubic-bezier(0.2, 0, 0, 1) forwards",
                color: p.kind === "gold" ? "hsl(38 95% 45%)" : p.kind === "gem" ? "hsl(280 75% 50%)" : "hsl(217 90% 50%)",
              }}
            >
              +{fmt(p.amount)} {p.kind === "gold" ? "金币" : p.kind === "gem" ? "钻石" : "经验"}
            </div>
          ))}
        </div>

        {/* 离线奖励 */}
        <Dialog open={!!offline} onOpenChange={(o) => { if (!o) claimOffline() }}>
          <DialogContent className="rounded-2xl bg-card max-w-sm">
            <DialogHeader>
              <DialogTitle className="font-display text-lg flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" strokeWidth={2} />
                欢迎回来
              </DialogTitle>
              <DialogDescription>
                你的小队挂机了 {offline ? Math.floor(offline.seconds / 60) : 0} 分钟。
              </DialogDescription>
            </DialogHeader>
            {offline && (
              <div className="grid grid-cols-3 gap-2 my-1">
                <RewardTile icon={Coins} label="金币" value={fmt(offline.gold)} />
                <RewardTile icon={Gem} label="钻石" value={fmt(offline.gem)} />
                <RewardTile icon={Star} label="经验" value={fmt(offline.exp)} />
              </div>
            )}
            <DialogFooter>
              <Button onClick={claimOffline} className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold">
                一键收下
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 抽卡 */}
        <Dialog open={showGacha} onOpenChange={setShowGacha}>
          <DialogContent className="rounded-2xl bg-card max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display text-lg flex items-center gap-2">
                <Gem className="w-4 h-4 text-primary" strokeWidth={2} />
                RunningHub 召唤
              </DialogTitle>
              <DialogDescription>消耗 5 钻石召唤一名同伴。70% R · 22% SR · 7% SSR · 1% UR</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-72 overflow-y-auto py-1 scrollbar-thin">
              {CARD_POOL.map((c) => {
                const owned = state.collected.includes(c.id)
                return (
                  <div key={c.id} className={owned ? "" : "opacity-30"}>
                    <MiniCard id={c.id} />
                  </div>
                )
              })}
            </div>
            <div className="text-xs text-muted-foreground text-center">
              已收集 {state.collected.length} / {CARD_POOL.length} 张
            </div>
            <DialogFooter>
              <Button
                onClick={drawCard}
                disabled={state.gem < 5}
                className={`w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold ${
                  state.gem < 5 ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                <Gem className="w-4 h-4 mr-1.5" strokeWidth={2} />
                召唤一次(5 钻石)
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 抽卡结果 */}
        <Dialog open={!!gachaResult} onOpenChange={(o) => { if (!o) dismissGachaResult() }}>
          <DialogContent className="rounded-2xl bg-card max-w-xs">
            <DialogHeader>
              <DialogTitle className="font-display text-lg flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" strokeWidth={2} />
                获得新同伴
              </DialogTitle>
            </DialogHeader>
            {gachaResult && (
              <div className="flex flex-col items-center gap-3 py-3">
                <MiniCard id={gachaResult} size="lg" selected />
                <div className="text-center">
                  <div className="font-display font-bold text-sm">{cardById(gachaResult)?.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {cardById(gachaResult)?.role} · {cardById(gachaResult)?.rarity}
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={dismissGachaResult} className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-bold">
                收入卡组
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 卡组管理 */}
        <Sheet open={showSquad} onOpenChange={setShowSquad}>
          <SheetContent className="bg-card max-w-md overflow-y-auto" side="right">
            <SheetHeader>
              <SheetTitle className="font-display text-lg">调整出战小队</SheetTitle>
              <SheetDescription>下拉切换 5 个出战位的卡牌</SheetDescription>
            </SheetHeader>

            <div className="mt-5">
              <h4 className="font-bold text-xs text-muted-foreground uppercase tracking-wider mb-3">出战阵容</h4>
              <div className="grid grid-cols-5 gap-2">
                {state.squad.map((m, idx) => (
                  <SlotPicker
                    key={`slot-${idx}`}
                    slot={idx}
                    cardId={m.cardId}
                    pool={collectedCards}
                    onPick={(cardId) => swapSquad(idx, cardId)}
                  />
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h4 className="font-bold text-xs text-muted-foreground uppercase tracking-wider mb-3">
                已收集 {state.collected.length} / {CARD_POOL.length}
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {collectedCards.map((c) => (
                  <MiniCard key={c.id} id={c.id} />
                ))}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </main>
    </TooltipProvider>
  )
}

function RewardTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Coins
  label: string
  value: string
}) {
  return (
    <div className="bg-muted rounded-xl p-3 flex flex-col items-center gap-1 border border-border">
      <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={2} />
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="font-display font-bold text-sm tabular-nums">+{value}</span>
    </div>
  )
}

function SlotPicker({
  slot,
  cardId,
  pool,
  onPick,
}: {
  slot: number
  cardId: string
  pool: CardDef[]
  onPick: (cardId: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5 items-center">
      <span className="text-[10px] text-muted-foreground">位 {slot + 1}</span>
      <select
        className="w-full text-[10px] px-1.5 py-1 rounded-md border border-border bg-background"
        value={cardId}
        onChange={(e) => onPick(e.target.value)}
      >
        {pool.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <MiniCard id={cardId} />
    </div>
  )
}

function SideButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Coins
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 lg:flex-none rounded-xl bg-card border border-border hover:bg-muted transition-colors px-4 py-3 flex lg:flex-col items-center justify-center gap-2"
    >
      <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-foreground/70">
        <Icon className="w-4 h-4" strokeWidth={2} />
      </div>
      <span className="font-display font-semibold text-sm">{label}</span>
    </button>
  )
}
