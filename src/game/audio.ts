import type { SimEvent } from './sim'

const SOUNDS: Record<SimEvent, number[]> = {
  jump: [330, 440], shoot: [880, 520], hit: [220, 660], caught: [520, 780, 1040], throw: [600, 300], miss: [140],
  open: [400, 800], key: [784, 988, 1318], button: [260, 390], door: [523, 659], die: [300, 200, 110],
  win: [523, 659, 784, 1046, 1318],
}
const LEN = 0.07
let ctx: AudioContext | undefined
let muted = false

/** O navegador só libera som depois de um gesto do usuário. */
export function unlockAudio() { ctx ??= new AudioContext() }
export function toggleMute() { muted = !muted }

export function beep(notes: number[], type: OscillatorType = 'square', volume = 0.04) {
  if (!ctx || muted) return
  notes.forEach((freq, i) => {
    const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = ctx!.currentTime + i * LEN
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.0005, t + LEN * 1.4)
    osc.connect(gain).connect(ctx!.destination)
    osc.start(t)
    osc.stop(t + LEN * 1.5)
  })
}
export function playEvent(e: SimEvent) {
  beep(SOUNDS[e], e === 'die' ? 'sawtooth' : 'square', e === 'jump' ? 0.02 : 0.04)
}
