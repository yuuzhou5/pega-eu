import { useState } from 'react'
import { useInputDevices } from './game/input'
import { LEVELS } from './game/levels'
import { useRecords } from './game/records'
import { End } from './screens/End'
import { Game } from './screens/Game'
import { Menu } from './screens/Menu'

export function App() {
  const [screen, setScreen] = useState<'menu' | 'play' | 'end'>('menu')
  const [level, setLevel] = useState(0)
  const { records, submit } = useRecords()
  useInputDevices()

  const start = (i: number) => { setLevel(i); setScreen('play') }
  const menu = () => setScreen('menu')
  return (
    <main className="stage">
      {screen === 'menu' && <Menu selected={level} records={records} onSelect={setLevel} onStart={start} />}
      {screen === 'play' && (
        <Game key={level} level={level} record={records[level]} onWin={time => submit(level, time)}
          onNext={() => (level + 1 < LEVELS.length ? start(level + 1) : setScreen('end'))} onExit={menu} />
      )}
      {screen === 'end' && <End records={records} onExit={menu} />}
    </main>
  )
}
