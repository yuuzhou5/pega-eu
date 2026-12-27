import { useEffect, useEffectEvent } from 'react'
import { toggleMute, unlockAudio } from './audio'
import type { Input } from './sim'

const KEYS: [Record<keyof Input, string[]>, Record<keyof Input, string[]>] = [
  { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], up: ['KeyS'], fire: ['KeyF', 'Space'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], up: ['ArrowDown'], fire: ['Enter', 'NumpadEnter', 'ShiftRight', 'Slash', 'IntlRo'] },
]
export const isConfirm = (code: string) => ['Enter', 'NumpadEnter', 'Space', 'KeyF'].includes(code)

const held = new Set<string>()
const tapped = new Set<string>()          // toques mais curtos que um quadro
const listeners = new Set<(code: string) => void>()
const emit = (code: string) => { for (const fn of [...listeners]) fn(code) }
const pads = () => navigator.getGamepads().filter(p => p !== null)

function readPlayer(i: 0 | 1): Input {
  const on = (a: keyof Input) => KEYS[i][a].some(c => held.has(c) || tapped.has(c))
  const all = pads()
  const pad = all.length === 1 ? (i === 1 ? all[0] : undefined) : all[i]   // um controle só: vai para o azul
  const b = (n: number) => pad?.buttons[n]?.pressed ?? false
  const ax = pad?.axes[0] ?? 0, ay = pad?.axes[1] ?? 0
  return {
    left: on('left') || ax < -0.4 || b(14),
    right: on('right') || ax > 0.4 || b(15),
    up: on('up') || ay < -0.6 || b(12) || b(4),
    jump: on('jump') || b(0),
    fire: on('fire') || b(2) || b(1) || b(7),
  }
}
export function readInputs(): [Input, Input] {
  const out: [Input, Input] = [readPlayer(0), readPlayer(1)]
  tapped.clear()
  return out
}

/** Liga teclado e controles; use uma vez, na raiz do app. */
export function useInputDevices() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (/^(Arrow|Space|Enter|NumpadEnter|Slash)/.test(e.code)) e.preventDefault()
      unlockAudio()
      if (e.repeat) return
      held.add(e.code)
      tapped.add(e.code)
      if (e.code === 'KeyM') toggleMute()
      else emit(e.code)
    }
    const up = (e: KeyboardEvent) => { held.delete(e.code) }
    const clear = () => { held.clear(); tapped.clear() }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', clear)
    addEventListener('pointerdown', unlockAudio)

    // Botões do controle viram teclas de menu.
    const before = new Map<number, Set<string>>()
    let raf = 0
    const poll = () => {
      for (const p of pads()) {
        const b = (n: number) => p.buttons[n]?.pressed ?? false, ax = p.axes[0] ?? 0
        const now = new Set<string>()
        if (b(0)) now.add('Enter')
        if (b(9)) now.add('Escape')
        if (b(8)) now.add('KeyR')
        if (b(14) || ax < -0.6) now.add('ArrowLeft')
        if (b(15) || ax > 0.6) now.add('ArrowRight')
        for (const code of now) if (!before.get(p.index)?.has(code)) emit(code)
        before.set(p.index, now)
      }
      raf = requestAnimationFrame(poll)
    }
    raf = requestAnimationFrame(poll)
    return () => {
      cancelAnimationFrame(raf)
      clear()
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', clear)
      removeEventListener('pointerdown', unlockAudio)
    }
  }, [])
}

/** Recebe cada tecla pressionada enquanto o componente estiver na tela. */
export function useKeyPress(handler: (code: string) => void) {
  const onPress = useEffectEvent(handler)
  useEffect(() => {
    const fn = (code: string) => onPress(code)
    listeners.add(fn)
    return () => { listeners.delete(fn) }
  }, [])
}
