// Desenha o mundo (cenário, personagens, partículas) no canvas. A interface fica nos componentes React.
import { PH, PW, Sim, T, type Player, type SimEvent } from './sim'
import { bodyPixels, COLORS, FRAMES, gunPixels, type Palette } from './sprites'

type Ctx = CanvasRenderingContext2D;
interface Particle { x: number; y: number; vx: number; vy: number; c: string; s: number; life: number }
const PADT = 12;   // linhas extras desenhadas acima do mapa

const pix = (g: Ctx, color: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
function surface(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

// Bola com a cor de quem está dentro.
function ball(g: Ctx, x: number, y: number, c: Palette, r = 4, spin = 0) {
  x -= r; y -= r; const n = r * 2;
  pix(g, '#333', x + 1, y, n - 2, n); pix(g, '#333', x, y + 1, n, n - 2);
  pix(g, '#fff', x + 1, y + 1, n - 2, n - 2);
  if (spin % 2) pix(g, c.main, x + 1, y + 1, r - 1, n - 2); else pix(g, c.main, x + 1, y + 1, n - 2, r - 1);
  pix(g, '#333', x + r - 1, y + r - 1, 2, 2);
}

// [jogador][quadro][com arma na horizontal][0 direita, 1 esquerda]. O corpo (14 px) fica no centro da folha.
const SHEET = 22;
const makeSprites = () => COLORS.map(c => Array.from({ length: FRAMES }, (_, frame) => [false, true].map(gun => [1, -1].map(face => {
  const [s, q] = surface(SHEET, 14);
  if (face < 0) { q.translate(SHEET, 0); q.scale(-1, 1); }
  q.translate(4, 0);
  for (const p of [...bodyPixels(c, frame), ...(gun ? gunPixels(c) : [])]) pix(q, p.color, p.x, p.y, p.w, p.h);
  return s;
}))));

function bakeLevel(sim: Sim): HTMLCanvasElement {
  const c = sim.level.color;
  const [canvas, q] = surface(sim.W * T, (sim.H + PADT) * T);
  const at = (x: number, y: number): string => y < -PADT ? sim.map[0]![Math.max(0, Math.min(sim.W - 1, x))] : x < 0 || x >= sim.W ? '#' : y >= sim.H ? '#' : sim.map[Math.max(0, y)]![x];
  const full = (ch: string) => ch === '#' || ch === '-';
  for (let y = -PADT; y < sim.H; y++) for (let x = 0; x < sim.W; x++) {
    const ch = at(x, y), X = x * T, Y = (y + PADT) * T;
    if (ch === '#') {
      pix(q, c, X, Y, T, T);
      for (const sx of [-1, 1]) for (const sy of [-1, 1])
        if (!full(at(x + sx, y)) && !full(at(x, y + sy)) || (at(x, y + sy) === '^' && !full(at(x + sx, y)))) {
          const px = sx < 0 ? X : X + 15, py = sy < 0 ? Y : Y + 15;
          q.clearRect(px, py, 1, 1); q.clearRect(px - sx, py, 1, 1); q.clearRect(px, py - sy, 1, 1);
        }
    } else if (ch === '-') {
      pix(q, c, X, Y, T, 3); pix(q, c, X + 1, Y + 3, T - 2, 1); pix(q, c, X, Y + 14, T, 2); pix(q, c, X + 1, Y + 13, T - 2, 1);
    } else if (ch === '=') {
      const l = at(x - 1, y) === '.' ? 1 : 0, r = at(x + 1, y) === '.' ? 1 : 0;
      pix(q, c, X + l, Y, T - l - r, 6); pix(q, c, X, Y + 1, T, 4);
    } else if (ch === '^') for (const k of [0, 8]) for (let i = 0; i < 8; i++)
      pix(q, '#333', X + k + 4 - Math.ceil((i + 1) / 2), Y + 8 + i, Math.ceil((i + 1) / 2) * 2, 1);
  }
  return canvas;
}

export class Renderer {
  private readonly sim: Sim;
  private readonly bg: HTMLCanvasElement;
  private readonly sprites = makeSprites();
  private parts: Particle[] = [];
  private cam: { x: number; w: number } | null = null;
  private tick = 0;

  constructor(sim: Sim) { this.sim = sim; this.bg = bakeLevel(sim); }

  clearParticles() { this.parts = []; }

  private burst(x: number, y: number, c: string, n: number, v = 1.5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, r = Math.random() * v;
      this.parts.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r - 0.4, c, s: 1 + Math.random() * 2, life: 15 + Math.random() * 20 });
    }
  }
  onEvent(e: SimEvent) {
    const { sim } = this;
    if (e === 'miss') this.burst(sim.puff.x, sim.puff.y, '#999', 6);
    for (const p of sim.players) {
      const x = p.x + PW / 2, y = p.y + PH / 2, color = COLORS[p.id].main;
      if ((e === 'open' && p.popped === sim.time) || (e === 'hit' && p.state === 'pulled')) this.burst(x, y, color, 14);
      if (e === 'die' && p.dead) this.burst(x, Math.min(y, sim.H * T - 4), color, 40, 3.5);
    }
  }
  /** Um passo de animação (60 por segundo). */
  update() {
    const { sim } = this;
    this.tick++;
    for (const q of this.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.06; q.life--; }
    this.parts = this.parts.filter(q => q.life > 0);

    // Fases pequenas cabem inteiras; nas grandes a câmera segue a dupla e abre se eles se afastam.
    const [a, b] = sim.players.map(p => p.x / T) as [number, number];
    const w = Math.min(sim.W, sim.W <= 32 ? sim.W : Math.max(26, Math.abs(a - b) + 12));
    const x = Math.max(0, Math.min(sim.W - w, (a + b) / 2 + 0.5 - w / 2));
    this.cam ??= { x, w };
    this.cam.x += (x - this.cam.x) * 0.1; this.cam.w += (w - this.cam.w) * 0.1;
  }

  private drawPlayer(g: Ctx, p: Player) {
    const c = COLORS[p.id];
    if (p.state === 'held' || p.state === 'ball') return;
    const { y, face: f } = p, cx = p.x + PW / 2;
    if (p.state === 'pulled') { ball(g, cx, y + PH / 2, c, 5, this.tick >> 2); return; }
    const frame = !p.ground ? 1 : p.walk ? 1 + ((p.walk >> 2) & 1) : 0;
    if (p.up) { pix(g, c.dark, cx - 2, y - 5, 4, 8); pix(g, c.main, cx - 1, y - 4, 2, 6); pix(g, c.dark, cx - 3, y - 6, 6, 2); }
    g.drawImage(this.sprites[p.id]![frame]![p.up ? 0 : 1]![f > 0 ? 0 : 1]!, cx - SHEET / 2, y);
    if (p.holding) ball(g, p.up ? cx : cx + f * 14, p.up ? y - 10 : y + 9, COLORS[p.id === 0 ? 1 : 0]);
  }

  draw(canvas: HTMLCanvasElement) {
    const g = canvas.getContext('2d')!, { sim, cam } = this, c = sim.level.color, ps = sim.players;
    g.setTransform(1, 0, 0, 1, 0, 0);
    pix(g, '#fff', 0, 0, canvas.width, canvas.height);
    if (!cam) return;
    // Mantém o enquadramento mínimo de 16:9 e prolonga as paredes até as bordas.
    const z = Math.min(canvas.width, canvas.height * 16 / 9) / (cam.w * T);
    const left = Math.round((canvas.width - cam.w * T * z) / 2 - cam.x * T * z);
    const right = Math.round(left + sim.W * T * z);
    if (left > 0) pix(g, c, 0, 0, left, canvas.height);
    if (right < canvas.width) pix(g, c, right, 0, canvas.width - right, canvas.height);
    g.setTransform(z, 0, 0, z, left, canvas.height - sim.H * T * z);
    g.imageSmoothingEnabled = false;
    const extra = canvas.height / z - this.bg.height;
    if (extra > 0) {
      g.drawImage(this.bg, 0, 0, this.bg.width, 1, 0, -PADT * T - extra, this.bg.width, extra);
    }
    g.drawImage(this.bg, 0, -PADT * T);

    sim.map.forEach((r, y) => r.forEach((ch, x) => {
      if (ch !== 'G') return;
      if (sim.gateOpen) { pix(g, c, x * T + 2, y * T, 12, 2); return; }
      pix(g, '#333', x * T + 2, y * T, 12, 16); for (let i = 0; i < 4; i++) pix(g, '#f4c430', x * T + 4, y * T + 1 + i * 4, 8, 2);
    }));
    for (const k of sim.buttons) { const d = k.down ? 3 : 0; pix(g, '#333', k.x - 1, k.y + 3, 16, 1); pix(g, '#e33', k.x + 1, k.y - 1 + d, 12, 4 - d); }
    const D = sim.door;
    pix(g, c, D.x, D.y + 1, D.w, D.h - 1); pix(g, c, D.x + 1, D.y, D.w - 2, 1);
    pix(g, sim.doorOpen ? '#222' : '#fff', D.x + 3, D.y + 3, D.w - 6, D.h - 3);
    if (!sim.doorOpen) { pix(g, c, D.x + 8, D.y + 10, 4, 4); pix(g, c, D.x + 9, D.y + 13, 2, 5); }

    ps.forEach(p => { if (!(sim.dying && p.dead)) this.drawPlayer(g, p); });
    for (const s of sim.shots) {
      if (s.cargo) { ball(g, s.x, s.y, COLORS[s.cargo.id], 4, this.tick >> 2); continue; }
      pix(g, '#555', s.x - 2, s.y - 3, 4, 6); pix(g, '#555', s.x - 3, s.y - 2, 6, 4);
      pix(g, COLORS[s.owner.id].main, s.x - 2, s.y - 2, 4, 4);
    }
    if (!sim.doorOpen) {
      const k = sim.key, y = k.y + (k.holder === null ? Math.sin(this.tick / 14) * 1.5 : 0) - 5, kx = k.x - 3;
      pix(g, '#a87900', kx, y, 6, 6); pix(g, '#a87900', kx + 2, y + 6, 2, 6); pix(g, '#a87900', kx + 4, y + 8, 2, 1); pix(g, '#a87900', kx + 4, y + 10, 2, 1);
      pix(g, '#ffd23f', kx + 1, y + 1, 4, 4); pix(g, '#fff', kx + 2, y + 2, 2, 2);
    }
    for (const q of this.parts) { g.globalAlpha = Math.min(1, q.life / 12); pix(g, q.c, q.x, q.y, q.s, q.s); }
    g.globalAlpha = 1;
  }
}
