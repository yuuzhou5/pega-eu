import { Mascot, Overlay, PixelText, UI_W } from '../components/pixel'
import { clock } from '../game/font'
import { isConfirm, useKeyPress } from '../game/input'
import { LEVELS } from '../game/levels'

export function End({ records, onExit }: { records: Record<number, number>; onExit: () => void }) {
  useKeyPress(code => { if (isConfirm(code) || code === 'Escape') onExit() })
  const times = LEVELS.map((_, i) => records[i])
  const total = times.every(t => t !== undefined) ? times.reduce((a, t) => a + t, 0) : null
  return (
    <Overlay>
      <g className="win" onClick={onExit}>
        <PixelText y={60} size={4} color="#c0392b">DUPLA PERFEITA ♥</PixelText>
        <Mascot id={0} x={UI_W / 2 - 48} y={112} size={4} bounce />
        <Mascot id={1} x={UI_W / 2 + 48} y={112} size={4} bounce />
        {total !== null && <PixelText y={195} size={2}>{`SOMA DOS RECORDES ${clock(total)}`}</PixelText>}
        <PixelText y={225} color="#777">F OU ENTER: MENU</PixelText>
      </g>
    </Overlay>
  )
}
