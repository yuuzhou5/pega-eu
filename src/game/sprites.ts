export const COLORS = [
  { main: '#f98b8b', dark: '#7d3535', light: '#ffd0d0' },
  { main: '#7db4ee', dark: '#2f5688', light: '#d3e8ff' },
] as const
export type Palette = (typeof COLORS)[number]

const BODY = [
  'ooo........ooo', 'opoooooooooopo', 'oppppppppppppo', 'oppppppppppppo', 'oppppppppppppo', 'oppppppppppppo',
  'oppppppppppppo', 'oppppppppppppo', 'oooooppppooooo', '....oppppo....', '....olpppo....', '....olpppo....',
]
const FEET = [
  ['....oppppo....', '....oooooo....'],   // parado
  ['....oppooo....', '....ooo.......'],   // passo 1 (e no ar)
  ['....ooopo.....', '.......ooo....'],   // passo 2
]
export const FRAMES = FEET.length

export interface Pixel { x: number; y: number; w: number; h: number; color: string }

/** Personagem 14x14 olhando para a direita. */
export function bodyPixels(c: Palette, frame: number): Pixel[] {
  const ink: Record<string, string> = { o: c.dark, p: c.main, l: c.light }
  const out: Pixel[] = []
  ;[...BODY, ...FEET[frame]!].forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') out.push({ x, y, w: 1, h: 1, color: ink[ch]! })
  }))
  out.push({ x: 4, y: 5, w: 3, h: 3, color: '#111' }, { x: 10, y: 5, w: 3, h: 3, color: '#111' })
  return out
}
/** Arma apontada para a direita, no mesmo espaço do corpo. */
export const gunPixels = (c: Palette): Pixel[] => [
  { x: 9, y: 8, w: 8, h: 3, color: c.dark }, { x: 10, y: 9, w: 6, h: 1, color: c.main }, { x: 16, y: 7, w: 2, h: 5, color: c.dark },
]
