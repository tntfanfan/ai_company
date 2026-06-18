import { BaseEdge, getBezierPath, EdgeLabelRenderer, useReactFlow, type EdgeProps } from "@xyflow/react"
import { useEffect, useRef } from "react"
import { X } from "lucide-react"

export function EnergyEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  style = {},
  markerEnd,
}: EdgeProps) {
  const svgRef = useRef<SVGPathElement | null>(null)
  const dotRef = useRef<SVGCircleElement | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const progressRef = useRef(0)
  const { setEdges } = useReactFlow()

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  })

  useEffect(() => {
    let running = true
    const totalDuration = 1800

    const animate = () => {
      if (!running || !svgRef.current || !dotRef.current) return
      progressRef.current = (progressRef.current + 16.7 / totalDuration) % 1
      const pathLen = svgRef.current.getTotalLength()
      const pt = svgRef.current.getPointAtLength(progressRef.current * pathLen)
      dotRef.current.setAttribute("cx", String(pt.x))
      dotRef.current.setAttribute("cy", String(pt.y))
      animFrameRef.current = requestAnimationFrame(animate)
    }
    animFrameRef.current = requestAnimationFrame(animate)
    return () => {
      running = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [sourceX, sourceY, targetX, targetY])

  const deleteEdge = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEdges((eds) => eds.filter((edge) => edge.id !== id))
  }

  return (
    <>
      {/* base edge — interactionWidth adds invisible wide hit area */}
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={20}
        style={{
          stroke: selected ? "hsl(217 82% 50% / 0.7)" : "hsl(217 82% 50% / 0.3)",
          strokeWidth: selected ? 2.5 : 1.5,
          cursor: "pointer",
          ...style,
        }}
      />

      {/* animated dash overlay */}
      <path
        d={edgePath}
        fill="none"
        stroke={selected ? "hsl(217 82% 65% / 0.8)" : "hsl(217 82% 65% / 0.55)"}
        strokeWidth={selected ? 4 : 3}
        strokeDasharray="6 8"
        style={{ animation: "energy-dash 0.9s linear infinite", pointerEvents: "none" }}
      />

      {/* measurement path */}
      <path
        ref={svgRef}
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={1}
        style={{ pointerEvents: "none" }}
      />

      {/* moving particle */}
      <circle
        ref={dotRef}
        r={selected ? 5 : 4}
        fill={selected ? "hsl(217 82% 55%)" : "hsl(217 82% 65%)"}
        style={{ filter: "drop-shadow(0 0 5px hsl(217 82% 65%))", pointerEvents: "none" }}
      />

      {/* Delete button — shown when selected */}
      <EdgeLabelRenderer>
        {selected && (
          <div
            className="nodrag nopan"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "all",
            }}
          >
            <button
              onClick={deleteEdge}
              className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg hover:bg-red-600 active:scale-95 transition-all border-2 border-white"
              title="删除连线"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  )
}
