// Fonte 5x5: cada caractere são 5 linhas, uma por dígito em base 32.
const GLYPHS: Record<string, string> = {
  A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e',
  J: '111he', K: 'hisih', L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih',
  S: 'fge1u', T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v',
  0: 'ejlpe', 1: '4c44e', 2: 'u1egv', 3: 'u1e1u', 4: 'hhv11', 5: 'vgu1u', 6: 'eguhe', 7: 'v1244', 8: 'ehehe', 9: 'ehf1e',
  '.': '00004', ',': '00048', '!': '44404', '?': 'e1604', ':': '04040', '/': '1248g', '-': '00e00', '+': '04e40',
  '(': '24442', ')': '84448', '←': '48v84', '→': '42v24', '↑': '4el44', '↓': '44le4', '♥': 'avve4',
}
// Acentos: [linha, bits] relativos ao topo da letra anterior.
const MARKS: Record<string, [number, number][]> = {
  '\u0301': [[-3, 2], [-2, 4]], '\u0300': [[-3, 8], [-2, 4]], '\u0303': [[-3, 13], [-2, 22]],
  '\u0302': [[-3, 4], [-2, 10]], '\u0327': [[5, 4], [6, 8]],
}

/** Converte um texto em um único path SVG, com 1 unidade por pixel. */
export function textPath(text: string): { d: string; width: number } {
  let d = '', x = 0
  const row = (bits: number, px: number, py: number) => {
    for (let i = 0; i < 5; i++) if ((bits >> (4 - i)) & 1) d += `M${px + i} ${py}h1v1h-1z`
  }
  for (const c of text.toUpperCase().normalize('NFD')) {
    const mark = MARKS[c]
    if (mark) { for (const [y, bits] of mark) row(bits, x - 6, y); continue }
    ;[...(GLYPHS[c] ?? '')].forEach((b, y) => row(parseInt(b, 32), x, y))
    x += 6
  }
  return { d, width: Math.max(0, x - 1) }
}

export function clock(frames: number): string {
  const s = Math.floor(frames / 60)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
