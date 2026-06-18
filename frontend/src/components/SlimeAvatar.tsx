/**
 * CSS-rendered slime character — no image needed.
 * Each character has a unique color, eye shape, and expression.
 */

interface SlimeConfig {
  color: string
  highlight: string
  eyeShape: "normal" | "star" | "dot" | "tired" | "wink" | "angry"
  hasSmile: boolean
  hasCrown?: boolean
}

const SLIME_CONFIGS: Record<string, SlimeConfig> = {
  "t8-star":     { color: "#f59e0b", highlight: "#fcd34d", eyeShape: "angry",  hasSmile: false, hasCrown: true },
  "wen-zong":    { color: "#3b82f6", highlight: "#93c5fd", eyeShape: "tired",  hasSmile: true },
  "smile":       { color: "#facc15", highlight: "#fef08a", eyeShape: "normal", hasSmile: true },
  "penguin":     { color: "#06b6d4", highlight: "#67e8f9", eyeShape: "dot",    hasSmile: true },
  "nana":        { color: "#a855f7", highlight: "#d8b4fe", eyeShape: "star",   hasSmile: true },
  "cross-fish":  { color: "#10b981", highlight: "#6ee7b7", eyeShape: "wink",   hasSmile: false },
  "prompt-novice":  { color: "#8b5cf6", highlight: "#c4b5fd", eyeShape: "normal", hasSmile: true },
  "pixel-archer":   { color: "#64748b", highlight: "#94a3b8", eyeShape: "dot",    hasSmile: false },
  "sketch-smith":   { color: "#d97706", highlight: "#fcd34d", eyeShape: "normal", hasSmile: true },
  "workflow-craft": { color: "#0ea5e9", highlight: "#7dd3fc", eyeShape: "normal", hasSmile: true },
  "lora-tuner":     { color: "#ec4899", highlight: "#f9a8d4", eyeShape: "star",   hasSmile: true },
  "agent-smith":    { color: "#ef4444", highlight: "#fca5a5", eyeShape: "angry",  hasSmile: false, hasCrown: true },
}

const DEFAULT_CONFIG: SlimeConfig = {
  color: "#94a3b8",
  highlight: "#cbd5e1",
  eyeShape: "normal",
  hasSmile: true,
}

function Eyes({ shape, size }: { shape: SlimeConfig["eyeShape"]; size: number }) {
  const eyeR = Math.max(2, size * 0.09)
  const eyeY = size * 0.3
  const eyeSpacing = size * 0.22

  if (shape === "star") {
    return (
      <>
        <text x={size / 2 - eyeSpacing} y={eyeY + eyeR + 2} fontSize={eyeR * 2.2} textAnchor="middle" fill="#1e1b4b">★</text>
        <text x={size / 2 + eyeSpacing} y={eyeY + eyeR + 2} fontSize={eyeR * 2.2} textAnchor="middle" fill="#1e1b4b">★</text>
      </>
    )
  }
  if (shape === "dot") {
    return (
      <>
        <circle cx={size / 2 - eyeSpacing} cy={eyeY} r={eyeR * 0.7} fill="#1e1b4b" className="slime-eye" />
        <circle cx={size / 2 + eyeSpacing} cy={eyeY} r={eyeR * 0.7} fill="#1e1b4b" className="slime-eye" />
      </>
    )
  }
  if (shape === "tired") {
    return (
      <>
        <ellipse cx={size / 2 - eyeSpacing} cy={eyeY} rx={eyeR * 1.1} ry={eyeR * 0.55} fill="#1e1b4b" className="slime-eye" />
        <ellipse cx={size / 2 + eyeSpacing} cy={eyeY} rx={eyeR * 1.1} ry={eyeR * 0.55} fill="#1e1b4b" className="slime-eye" />
      </>
    )
  }
  if (shape === "angry") {
    return (
      <>
        <ellipse cx={size / 2 - eyeSpacing} cy={eyeY} rx={eyeR} ry={eyeR * 0.85} fill="#1e1b4b" className="slime-eye" transform={`rotate(-15, ${size / 2 - eyeSpacing}, ${eyeY})`} />
        <ellipse cx={size / 2 + eyeSpacing} cy={eyeY} rx={eyeR} ry={eyeR * 0.85} fill="#1e1b4b" className="slime-eye" transform={`rotate(15, ${size / 2 + eyeSpacing}, ${eyeY})`} />
      </>
    )
  }
  if (shape === "wink") {
    return (
      <>
        <ellipse cx={size / 2 - eyeSpacing} cy={eyeY} rx={eyeR} ry={eyeR * 0.85} fill="#1e1b4b" className="slime-eye" />
        {/* wink eye */}
        <line
          x1={size / 2 + eyeSpacing - eyeR}
          y1={eyeY}
          x2={size / 2 + eyeSpacing + eyeR}
          y2={eyeY}
          stroke="#1e1b4b"
          strokeWidth={eyeR * 0.9}
          strokeLinecap="round"
        />
      </>
    )
  }
  // normal
  return (
    <>
      <ellipse cx={size / 2 - eyeSpacing} cy={eyeY} rx={eyeR} ry={eyeR * 1.1} fill="#1e1b4b" className="slime-eye" />
      <ellipse cx={size / 2 + eyeSpacing} cy={eyeY} rx={eyeR} ry={eyeR * 1.1} fill="#1e1b4b" className="slime-eye" />
      {/* eye shines */}
      <circle cx={size / 2 - eyeSpacing + eyeR * 0.35} cy={eyeY - eyeR * 0.35} r={eyeR * 0.3} fill="white" />
      <circle cx={size / 2 + eyeSpacing + eyeR * 0.35} cy={eyeY - eyeR * 0.35} r={eyeR * 0.3} fill="white" />
    </>
  )
}

// Custom image overrides — placed in /public/avatars/<cardId>.jpg
// Use dynamic base path to work in VibeX preview environments
function getAvatarUrl(filename: string): string {
  const match = window.location.pathname.match(/^\/(?:app-preview|p)\/app-[0-9a-f]{32}/)
  const base = match ? match[0] : ""
  return `${base}/avatars/${filename}`
}

const CUSTOM_AVATAR_FILES: Record<string, string> = {
  "wen-zong": "wen-zong.jpg",
  "t8-star":  "t8-star.jpg",
  "penguin":  "penguin.jpg",
  "smile":    "smile.jpg",
}

export function SlimeAvatar({
  cardId,
  size = 48,
  animated = true,
  label,
}: {
  cardId: string
  size?: number
  animated?: boolean
  label?: string
}) {
  // If custom image exists, render it instead of slime
  if (CUSTOM_AVATAR_FILES[cardId]) {
    const src = getAvatarUrl(CUSTOM_AVATAR_FILES[cardId])
    return (
      <div className="flex flex-col items-center gap-0.5" style={{ userSelect: "none" }}>
        <img
          src={src}
          alt={cardId}
          style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover" }}
        />
        {label !== undefined && label !== "" && (
          <span style={{ fontSize: Math.max(8, size * 0.22), color: "#aaa" }}>{label}</span>
        )}
      </div>
    )
  }

  const cfg = SLIME_CONFIGS[cardId] ?? DEFAULT_CONFIG
  const svgSize = size
  const bodyW = svgSize * 0.85
  const bodyH = svgSize * 0.78
  // bodyX unused
  const bodyY = svgSize * 0.15

  return (
    <div className="flex flex-col items-center gap-0.5" style={{ userSelect: "none" }}>
      <svg
        width={svgSize}
        height={svgSize}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        style={{ overflow: "visible" }}
      >
        {/* Shadow */}
        <ellipse
          cx={svgSize / 2}
          cy={svgSize * 0.95}
          rx={bodyW * 0.38}
          ry={svgSize * 0.05}
          fill="rgba(0,0,0,0.12)"
        />

        {/* Slime body */}
        <ellipse
          cx={svgSize / 2}
          cy={bodyY + bodyH * 0.5}
          rx={bodyW / 2}
          ry={bodyH / 2}
          fill={cfg.color}
          className={animated ? "slime-body" : ""}
          style={{
            filter: `drop-shadow(0 ${svgSize * 0.04}px ${svgSize * 0.08}px ${cfg.color}88)`,
          }}
        />

        {/* Highlight */}
        <ellipse
          cx={svgSize / 2 - bodyW * 0.15}
          cy={bodyY + bodyH * 0.22}
          rx={bodyW * 0.2}
          ry={bodyH * 0.15}
          fill={cfg.highlight}
          opacity={0.65}
        />

        {/* Face */}
        <g>
          <Eyes shape={cfg.eyeShape} size={svgSize} />

          {/* Mouth */}
          {cfg.hasSmile ? (
            <path
              d={`M ${svgSize / 2 - svgSize * 0.1} ${svgSize * 0.5} Q ${svgSize / 2} ${svgSize * 0.58} ${svgSize / 2 + svgSize * 0.1} ${svgSize * 0.5}`}
              stroke="#1e1b4b"
              strokeWidth={svgSize * 0.03}
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <line
              x1={svgSize / 2 - svgSize * 0.08}
              y1={svgSize * 0.52}
              x2={svgSize / 2 + svgSize * 0.08}
              y2={svgSize * 0.52}
              stroke="#1e1b4b"
              strokeWidth={svgSize * 0.03}
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Crown for UR */}
        {cfg.hasCrown && (
          <text
            x={svgSize / 2}
            y={bodyY - svgSize * 0.02}
            fontSize={svgSize * 0.24}
            textAnchor="middle"
          >
            👑
          </text>
        )}
      </svg>

      {label && (
        <span className="text-[9px] font-semibold text-foreground/80 max-w-[56px] truncate text-center leading-tight">
          {label}
        </span>
      )}
    </div>
  )
}
