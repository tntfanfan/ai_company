import { Handle, Position, useReactFlow } from "@xyflow/react"
import type { NodeProps } from "@xyflow/react"
import { ROOM_SIZE, ROOM_GAP, HQ_TOP, hqColsForSlots } from "../useOrgCanvas"
import { Icon } from "animal-island-ui"

export interface HQNodeData extends Record<string, unknown> {
  label?: string
  totalSlots: number
  filledSlots: number
  hqLevel?: number
  occupiedSlots?: number[]  // grid indices actually occupied by dept nodes
}

const HQ_MARGIN = 24

export function HeadquartersNode({ data, selected, id }: NodeProps) {
  const { label = "RH 总部", totalSlots = 6, filledSlots = 0, hqLevel = 1, occupiedSlots = [] } = data as HQNodeData
  const { screenToFlowPosition } = useReactFlow()

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY })
    document.dispatchEvent(new CustomEvent("hq-context", {
      detail: { nodeId: id, x: e.clientX, y: e.clientY, flowPos }
    }))
  }

  // Build grid slot positions — empty where not occupied, dynamic cols for square expansion
  const cols = hqColsForSlots(totalSlots)
  const slots = Array.from({ length: totalSlots }, (_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    return {
      x: HQ_MARGIN + col * (ROOM_SIZE + ROOM_GAP),
      y: HQ_TOP + HQ_MARGIN + row * (ROOM_SIZE + ROOM_GAP),
      filled: (occupiedSlots as number[]).includes(i),
    }
  })

  return (
    <div
      className="select-none"
      onContextMenu={handleContextMenu}
      style={{
        width: "100%",
        height: "100%",
        border: selected ? "2px solid hsl(var(--primary))" : "2px solid hsl(var(--border))",
        borderRadius: 20,
        background: "hsl(var(--background))",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Handle type="source" position={Position.Right} style={{ opacity: 0, pointerEvents: "none" }} />
      <Handle type="target" position={Position.Left} style={{ opacity: 0, pointerEvents: "none" }} />

      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-4"
        style={{
          height: HQ_TOP,
          background: "hsl(var(--primary))",
          borderBottom: "1px solid hsl(var(--primary) / 0.6)",
        }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[10px] shadow-sm shrink-0"
          style={{ background: "hsl(var(--primary-foreground) / 0.25)", color: "hsl(var(--primary-foreground))" }}
        >
          <Icon name="icon-map" size={18} />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-black text-xs tracking-tight" style={{ color: "hsl(var(--primary-foreground))" }}>{label}</span>
          <span className="text-[8px] font-medium" style={{ color: "hsl(var(--primary-foreground) / 0.8)" }}>RunningHub AI 工作室</span>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded-full border"
            style={{
              background: "hsl(var(--card))",
              borderColor: "hsl(var(--border))",
              color: "hsl(var(--foreground))",
            }}
          >
            LV{hqLevel}
          </span>
          <span className="text-[9px] font-semibold" style={{ color: "hsl(var(--primary-foreground) / 0.9)" }}>{filledSlots}/{totalSlots}</span>
        </div>
      </div>

      {/* Grid slots — always visible, dept cards render on top */}
      {slots.map((slot, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: slot.x,
            top: slot.y,
            width: ROOM_SIZE,
            height: ROOM_SIZE,
            border: slot.filled
              ? "1px solid hsl(var(--border) / 0.5)"
              : "1.5px dashed hsl(var(--border))",
            borderRadius: 14,
            background: slot.filled ? "transparent" : "hsl(var(--muted) / 0.4)",
            zIndex: -1,
          }}
        />
      ))}

      {/* Blueprint corner marks */}
      {(["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"] as const).map((pos) => (
        <div
          key={pos}
          className={`absolute ${pos} w-3 h-3 opacity-20`}
          style={{
            borderTop: pos.includes("top") ? "1.5px solid hsl(var(--border))" : "none",
            borderBottom: pos.includes("bottom") ? "1.5px solid hsl(var(--border))" : "none",
            borderLeft: pos.includes("left") ? "1.5px solid hsl(var(--border))" : "none",
            borderRight: pos.includes("right") ? "1.5px solid hsl(var(--border))" : "none",
            borderRadius: "2px",
          }}
        />
      ))}
    </div>
  )
}
