import { Box, Controls, Mascot, Overlay, PixelText } from '../components/pixel'
import { beep } from '../game/audio'
import { clock } from '../game/font'
import { isConfirm, useKeyPress } from '../game/input'
import { LEVELS } from '../game/levels'

const COLS = 4
interface Props { selected: number; records: Record<number, number>; onSelect: (i: number) => void; onStart: (i: number) => void }

export function Menu({ selected, records, onSelect, onStart }: Props) {
  useKeyPress(code => {
    if (isConfirm(code)) return onStart(selected)
    const n = LEVELS.length
    const step = { ArrowLeft: n - 1, KeyA: n - 1, ArrowRight: 1, KeyD: 1, ArrowUp: n - COLS, KeyW: n - COLS, ArrowDown: COLS, KeyS: COLS }[code]
    if (step === undefined) return
    onSelect((selected + step) % n)
    beep([440])
  })
  const current = LEVELS[selected]!
  return (
    <Overlay>
      <PixelText y={34} size={5} color="#439b12">PEGA EU!</PixelText>
      <PixelText y={76} size={2} color="#555">UM JOGO PARA DOIS</PixelText>
      <Mascot id={0} x={66} y={34} size={3} bounce />
      <Mascot id={1} x={414} y={34} size={3} bounce />
      {LEVELS.map((level, i) => {
        const x = 92 + (i % COLS) * 76, y = 112 + Math.floor(i / COLS) * 48, on = i === selected
        const record = records[i]
        return (
          <g key={level.name} className="level" role="button" tabIndex={0} aria-label={`Fase ${i + 1}: ${level.name}`}
            onPointerEnter={() => onSelect(i)} onFocus={() => onSelect(i)} onClick={() => onStart(i)}>
            <Box x={x} y={y} w={68} h={40} color={level.color} fill={on ? level.color : '#fff'} />
            <PixelText x={x + 34} y={y + 9} size={3} color={on ? '#fff' : level.color}>{String(i + 1)}</PixelText>
            <PixelText x={x + 34} y={y + 29} color={on ? '#fff' : '#777'}>{record ? clock(record) : '--:--'}</PixelText>
          </g>
        )
      })}
      <PixelText y={216} size={2} color={current.color}>{current.name}</PixelText>
      <Controls y={240} />
    </Overlay>
  )
}
