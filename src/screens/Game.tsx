import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Box, Controls, Overlay, PixelText, UI_H, UI_W } from '../components/pixel'
import { playEvent } from '../game/audio'
import { clock } from '../game/font'
import { isConfirm, readInputs, useKeyPress } from '../game/input'
import { LEVELS } from '../game/levels'
import { Renderer } from '../game/renderer'
import { Sim } from '../game/sim'

const CONTINUE_DELAY = 700   // ms: evita pular a tela de vitória com o último tiro
interface Props { level: number; record?: number; onWin: (time: number) => boolean; onNext: () => void; onExit: () => void }

/** Uma partida de uma fase. Monte com key={level} para começar do zero. */
export function Game({ level, record, onWin, onNext, onExit }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [{ sim, renderer }] = useState(() => {
    const sim = new Sim(LEVELS[level]!)
    return { sim, renderer: new Renderer(sim) }
  })
  // A simulação roda fora do React; só o que a interface mostra vira estado.
  const [seconds, setSeconds] = useState(0)
  const [falls, setFalls] = useState(0)
  const [win, setWin] = useState<{ time: number; isRecord: boolean } | null>(null)
  const [canContinue, setCanContinue] = useState(false)

  const step = useEffectEvent(() => {
    sim.step(readInputs())
    for (const e of sim.events.splice(0)) {
      playEvent(e)
      renderer.onEvent(e)
      if (e === 'win') setWin({ time: sim.time, isRecord: onWin(sim.time) })
    }
    renderer.update()
    setSeconds(Math.floor(sim.time / 60))
    setFalls(sim.deaths)
  })

  useEffect(() => {
    const el = canvas.current!
    const resize = new ResizeObserver(() => {
      el.width = Math.round(el.clientWidth * devicePixelRatio)
      el.height = Math.round(el.clientHeight * devicePixelRatio)
      renderer.draw(el)
    })
    resize.observe(el)
    let raf = 0, last = performance.now(), pending = 0
    const frame = (now: number) => {
      pending = Math.min(pending + ((now - last) / 1000) * 60, 6)
      last = now
      for (; pending >= 1; pending--) step()
      renderer.draw(el)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); resize.disconnect() }
  }, [renderer])

  useEffect(() => {
    if (!win) return
    const id = setTimeout(() => setCanContinue(true), CONTINUE_DELAY)
    return () => clearTimeout(id)
  }, [win])

  useKeyPress(code => {
    if (code === 'Escape') onExit()
    else if (code === 'KeyR' && !win) { sim.reset(); renderer.clearParticles() }
    else if (isConfirm(code) && canContinue) onNext()
  })

  const { color, hint } = LEVELS[level]!
  const tutorial = level === 0
  const hintW = tutorial ? 300 : Math.max(...hint.map(l => l.length * 6)) + 16
  const mid = UI_W / 2
  return (
    <>
      <canvas ref={canvas} />
      <Overlay alignTop={!win}>
        <Box x={mid - 52} y={9} w={104} h={33} color={color} />
        <PixelText y={18} size={3} color={color}>{clock(seconds * 60)}</PixelText>
        <Box x={mid - hintW / 2} y={47} w={hintW} h={hint.length * 12 + 8 + (tutorial ? 28 : 0)} color="#ddd" />
        {hint.map((line, i) => <PixelText key={line} y={55 + i * 12}>{line}</PixelText>)}
        {tutorial && <Controls y={59 + hint.length * 12} />}
        <Box x={8} y={9} w={132} h={15} color="#ddd" />
        <PixelText x={74} y={14} color="#777">R RECOMEÇA  ESC MENU</PixelText>
        {falls > 0 && (
          <>
            <Box x={UI_W - 88} y={9} w={80} h={15} color="#ddd" />
            <PixelText x={UI_W - 48} y={14} color="#777">{`QUEDAS: ${falls}`}</PixelText>
          </>
        )}
        {win && (
          <g className="win" onClick={() => canContinue && onNext()}>
            <rect width={UI_W} height={UI_H} fill="#fff" opacity={0.7} />
            <Box x={mid - 110} y={85} w={220} h={90} color={color} />
            <PixelText y={98} size={2} color={color}>CONSEGUIRAM!</PixelText>
            <PixelText y={117} size={4}>{clock(win.time)}</PixelText>
            <PixelText y={145} color={win.isRecord ? '#d2691e' : '#777'}>{win.isRecord ? 'NOVO RECORDE!' : `RECORDE ${clock(record ?? win.time)}`}</PixelText>
            {canContinue && <PixelText y={160}>F OU ENTER: CONTINUAR</PixelText>}
          </g>
        )}
      </Overlay>
    </>
  )
}
