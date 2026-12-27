// Peças de interface em SVG, no espaço lógico de 480x270.
import { useMemo, type ReactNode } from 'react'
import { textPath } from '../game/font'
import { bodyPixels, COLORS, gunPixels } from '../game/sprites'

export const UI_W = 480, UI_H = 270

export function Overlay({ children, alignTop }: { children: ReactNode; alignTop?: boolean }) {
  return <svg className="overlay" preserveAspectRatio={alignTop ? "xMidYMin meet" : "xMidYMid meet"} viewBox={`0 0 ${UI_W} ${UI_H}`} shapeRendering="crispEdges">{children}</svg>
}

interface TextProps { children: string; y: number; x?: number; color?: string; size?: number }
/** Texto pixelado centralizado em x. */
export function PixelText({ children, x = UI_W / 2, y, color = '#444', size = 1 }: TextProps) {
  const { d, width } = useMemo(() => textPath(children), [children])
  return <path role="img" aria-label={children} d={d} fill={color} transform={`translate(${x - (width * size) / 2} ${y}) scale(${size})`} />
}

interface BoxProps { x: number; y: number; w: number; h: number; color: string; fill?: string }
export function Box({ x, y, w, h, color, fill = '#fff' }: BoxProps) {
  return (
    <>
      <path fill={color} d={`M${x + 2} ${y}h${w - 4}v2h2v${h - 4}h-2v2h${4 - w}v-2h-2v${4 - h}h2z`} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={fill} />
    </>
  )
}

export function Mascot({ id, x, y, size, bounce }: { id: 0 | 1; x: number; y: number; size: number; bounce?: boolean }) {
  const pixels = [...bodyPixels(COLORS[id], 0), ...gunPixels(COLORS[id])]
  return (
    <g transform={`translate(${x} ${y}) scale(${id ? -size : size} ${size})`} aria-hidden>
      <g className={bounce ? 'bounce' : undefined} style={{ animationDelay: `${id * -0.5}s` }}>
        {pixels.map((p, i) => <rect key={i} x={p.x - 7} y={p.y} width={p.w} height={p.h} fill={p.color} />)}
      </g>
    </g>
  )
}

export function Controls({ y }: { y: number }) {
  return (
    <>
      <PixelText y={y} color="#b84a4a">A D ANDA  W PULA  S MIRA P/ CIMA  F ATIRA</PixelText>
      <PixelText y={y + 11} color="#2f6cb0">← → ANDA  ↑ PULA  ↓ MIRA P/ CIMA  ENTER ATIRA</PixelText>
    </>
  )
}
