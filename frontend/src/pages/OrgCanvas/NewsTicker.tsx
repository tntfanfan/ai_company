/**
 * 新闻滚动播报条 — 黄底黑字，横向跑马灯
 * 消息来源：项目完成、随机事件、周期性工作室快讯
 */
import { useEffect, useRef, useState } from "react"
import { CARD_POOL } from "@/lib/gameData"
import { ROOM_DEFS, type RoomType } from "./canvasTypes"

export interface NewsItem {
  id: string
  text: string
}

// 生成项目完成新闻
export function makeProjectNews(params: {
  memberIds: string[]
  roomType: RoomType
  score: number
  prestige: number
}): string {
  const { memberIds, roomType, score, prestige } = params
  const def = ROOM_DEFS[roomType]
  const member = memberIds[0] ? (CARD_POOL.find(c => c.id === memberIds[0])?.name ?? "成员") : "团队"
  const roomLabel = def?.label ?? "部门"

  const adjectives = score >= 90
    ? ["出色地", "完美地", "创造性地", "以超高水准"]
    : score >= 70
    ? ["顺利地", "认真地", "高质量地", "稳扎稳打地"]
    : ["努力地", "按时地", "勉强"]

  const adj = adjectives[Math.floor(Math.random() * adjectives.length)]

  const templates = [
    `${member} 在 ${roomLabel} ${adj}完成了工作，工作室声望 +${prestige}`,
    `【${roomLabel}快报】${member} ${adj}交付成果，获得声望奖励 +${prestige}`,
    `${roomLabel}团队${adj}完成本期任务，${member} 表现亮眼，+${prestige} 声望入账`,
    `${member} 带领 ${roomLabel} ${adj}达成目标，声望提升 +${prestige}`,
  ]
  return templates[Math.floor(Math.random() * templates.length)]
}

// 随机事件新闻
export function makeEventNews(params: {
  title: string
  body: string
  type: "positive" | "negative" | "neutral"
  prestigeEffect: number
}): string {
  const { title, body, type, prestigeEffect } = params
  const prefix = type === "positive" ? "【好消息】" : type === "negative" ? "【注意】" : "【播报】"
  const suffix = prestigeEffect !== 0 ? `，声望${prestigeEffect > 0 ? `+${prestigeEffect}` : prestigeEffect}` : ""
  return `${prefix}${title}——${body}${suffix}`
}

// 周期性工作室快讯（背景氛围用）
const AMBIENT_NEWS = [
  "行业观察：AI 生成内容赛道持续升温，各工作室加速扩张",
  "业界动态：ComfyUI 生态迎来重大更新，工作流效率大幅提升",
  "市场快讯：AI 绘画需求激增，设计类工作室收益普遍上扬",
  "人才动向：高技术力 AI 从业者供不应求，培训教室价值凸显",
  "行业趋势：多模态大模型落地加速，AI 研究院迎来黄金期",
  "RunningHub 周报：本周平台工作流运行量创历史新高",
  "竞争情报：隔壁工作室发布了新产品，你们要加油了！",
  "天气：今日适合写代码，建议所有技术部成员延长工时",
  "用户调研：87% 用户认为 AI 生成内容已达商用标准",
  "内部通知：本月算力消耗超预期，请各部门注意节流",
]

// ── NewsTickerBar ────────────────────────────────────────────
interface NewsTickerBarProps {
  externalNews: NewsItem[]  // from project burst / random events
}

export function NewsTickerBar({ externalNews }: NewsTickerBarProps) {
  const [current, setCurrent] = useState<string>(AMBIENT_NEWS[0])
  const [visible, setVisible] = useState(true)
  const queueRef = useRef<string[]>([])
  const timerRef = useRef<number | null>(null)
  const ambientIndexRef = useRef(1)

  const showNext = () => {
    // First drain external queue
    if (queueRef.current.length > 0) {
      const next = queueRef.current.shift()!
      setVisible(false)
      window.setTimeout(() => {
        setCurrent(next)
        setVisible(true)
      }, 300)
      // Show each message for 8s
      timerRef.current = window.setTimeout(showNext, 8000) as unknown as number
    } else {
      // Ambient news cycle
      const idx = ambientIndexRef.current % AMBIENT_NEWS.length
      ambientIndexRef.current++
      setVisible(false)
      window.setTimeout(() => {
        setCurrent(AMBIENT_NEWS[idx])
        setVisible(true)
      }, 300)
      timerRef.current = window.setTimeout(showNext, 10000) as unknown as number
    }
  }

  // Start ambient cycle on mount
  useEffect(() => {
    timerRef.current = window.setTimeout(showNext, 10000) as unknown as number
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current) }
  }, [])

  // Push external news to queue
  useEffect(() => {
    if (externalNews.length === 0) return
    const latest = externalNews[externalNews.length - 1]
    queueRef.current.push(latest.text)
    // If idle, fast-forward to show it
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(showNext, 300) as unknown as number
  }, [externalNews])

  return (
    <div
      className="flex items-center overflow-hidden flex-1 min-w-0"
      style={{
        background: "linear-gradient(135deg, #f59e0b, #d97706)",
        borderRight: "3px solid #92400e",
        height: "100%",
        paddingLeft: 12,
        paddingRight: 12,
      }}
    >
      {/* 播报 label */}
      <span
        className="text-[11px] font-black shrink-0 mr-3 px-2 py-1 rounded-md"
        style={{ background: "#92400e", color: "#fef3c7", letterSpacing: "0.08em", whiteSpace: "nowrap" }}
      >📺 播报</span>
      {/* Scrolling text */}
      <div className="overflow-hidden flex-1 relative" style={{ height: 28 }}>
        <span
          key={current}
          className="absolute whitespace-nowrap font-black text-gray-900"
          style={{
            fontSize: 14,
            letterSpacing: "0.02em",
            animation: visible ? "ticker-scroll 22s linear" : "none",
            opacity: visible ? 1 : 0,
            transition: "opacity 0.3s",
            top: "50%",
            transform: "translateY(-50%)",
          }}
        >
          {current}
        </span>
      </div>
    </div>
  )
}
