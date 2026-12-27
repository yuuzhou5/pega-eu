# Pega eu!

Jogo cooperativo para dois no mesmo teclado, em React + Vite + TypeScript.

```sh
bun install
bun dev         # abre em http://localhost:5173
bun run test    # dois robôs jogam as 8 fases e provam que todas têm solução
bun run build   # checa os tipos e gera dist/
```

| | Andar | Pular | Mirar para cima | Atirar / lançar / abrir a bola |
|---|---|---|---|---|
| Rosa | A D | W | S | F ou Espaço |
| Azul | ← → | ↑ | ↓ | Enter, / ou Shift direito |

`R` recomeça a fase, `Esc` volta ao menu, `M` liga/desliga o som. Controles: A pula, X/B atira, direcional para cima mira.

- `src/game/levels.ts`: fases em ASCII, fáceis de editar
- `src/game/sim.ts`: física e regras, sem React nem DOM
- `src/game/renderer.ts`: desenho do mundo no canvas
- `src/game/input.ts`, `audio.ts`, `records.ts`: teclado e controles, som, recordes
- `src/screens/`: menu, partida e tela final
- `src/components/pixel.tsx`: texto e caixas pixelados em SVG

[Ideias para as próximas versões](SUGESTOES.md)
