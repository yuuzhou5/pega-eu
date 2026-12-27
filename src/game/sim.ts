// Simulação pura (sem DOM): 60 passos por segundo, 1 bloco = 16 px.
import type { Level } from './levels'

export const T = 16, PW = 12, PH = 14;
const BALL = 4;
const GRAV = 0.22, JUMP = 4, WALK = 1.4, SHOT_V = 4.5, THROW_V = 2.6;

export interface Input { left: boolean; right: boolean; jump: boolean; up: boolean; fire: boolean }
export type SimEvent = 'jump' | 'shoot' | 'hit' | 'caught' | 'throw' | 'miss' | 'open' | 'key' | 'button' | 'door' | 'die' | 'win';
type PlayerId = 0 | 1;
interface Rect { x: number; y: number; w: number; h: number }

export interface Player {
  id: PlayerId; x: number; y: number; vx: number; vy: number; face: number;
  up: boolean; ground: boolean; jumping: boolean; holding: boolean; dead: boolean;
  /** pulled: indo para a arma do outro; held: dentro da arma; ball: lançado, em voo */
  state: 'free' | 'pulled' | 'held' | 'ball';
  cool: number; coyote: number; buffer: number; walk: number;
  prev: { jump: boolean; fire: boolean };
  t: number; fromX: number; fromY: number; popped: number;
}
export interface Shot { owner: Player; cargo: Player | null; x: number; y: number; dx: number; dy: number; v: number }

export class Sim {
  readonly level: Level; readonly map: string[][]; readonly W: number; readonly H: number;
  time = 0; deaths = 0; events: SimEvent[] = [];
  players!: [Player, Player]; shots: Shot[] = []; buttons: (Rect & { down: boolean })[] = [];
  key!: { x: number; y: number; holder: PlayerId | null }; door!: Rect;
  won = false; dying = 0; gateOpen = false; doorOpen = false; puff = { x: 0, y: 0 };

  constructor(level: Level) {
    this.level = level;
    this.map = level.map.trim().split('\n').map(r => r.split(''));
    this.H = this.map.length; this.W = this.map[0].length;
    this.reset();
  }
  reset() {
    const spawned: Player[] = []; this.won = false; this.dying = 0;
    this.gateOpen = false; this.buttons = []; this.shots = []; this.doorOpen = false;
    this.map.forEach((row, y) => row.forEach((c, x) => {
      if (c === '1' || c === '2') spawned[c === '1' ? 0 : 1] = {
        id: c === '1' ? 0 : 1, x: x * T + 2, y: y * T + 2, vx: 0, vy: 0, face: 1, up: false, ground: true,
        state: 'free', holding: false, cool: 0, coyote: 0, buffer: 0, walk: 0,
        prev: { jump: true, fire: true }, dead: false, jumping: false, t: 0, fromX: 0, fromY: 0, popped: -1 };
      if (c === 'K') this.key = { x: x * T + 8, y: y * T + 8, holder: null };
      if (c === 'D') this.door = { x: x * T - 2, y: y * T - 8, w: 20, h: 24 };
      if (c === 'b') this.buttons.push({ x: x * T + 1, y: y * T + 12, w: 14, h: 4, down: false });
    }));
    this.players = spawned as [Player, Player];
  }
  tile(x: number, y: number): string {
    if (x < 0 || x >= this.W) return '#';
    if (y < -3) return '#';
    if (y >= this.H) return '.';
    return this.map[Math.max(0, y)][x];
  }
  // Uma caixa encosta em algo sólido?
  hits(x: number, y: number, w: number, h: number): boolean {
    for (let ty = Math.floor(y / T); ty * T < y + h; ty++)
      for (let tx = Math.floor(x / T); tx * T < x + w; tx++) {
        const c = this.tile(tx, ty);
        if (c === '#' || (c === 'G' && !this.gateOpen)) return true;
        if (c === '-' && (y < ty * T + 4 || y + h > ty * T + 13)) return true;
      }
    return false;
  }
  other(p: Player): Player { return this.players[p.id === 0 ? 1 : 0]; }
  // Topos em que se pode pisar vindo de cima: plataforma fina e a cabeça do parceiro.
  ledge(p: Player, from: number, to: number): number | null {
    const ty = Math.floor(to / T);
    if (from <= ty * T && to > ty * T)
      for (let tx = Math.floor(p.x / T); tx * T < p.x + PW; tx++)
        if (this.tile(tx, ty) === '=') return ty * T;
    const o = this.other(p);
    if (o.state === 'free' && from <= o.y && to > o.y && p.x < o.x + PW && p.x + PW > o.x) return o.y;
    return null;
  }
  move(p: Player, axis: 'x' | 'y', d: number): boolean {
    const s = Math.sign(d); let left = Math.abs(d);
    while (left > 0) {
      const n = p[axis] + s * Math.min(1, left); left -= 1;
      const x = axis === 'x' ? n : p.x, y = axis === 'y' ? n : p.y;
      if (this.hits(x, y, PW, PH)) {
        const snap = s > 0 ? Math.ceil(p[axis]) : Math.floor(p[axis]);
        if (!this.hits(axis === 'x' ? snap : p.x, axis === 'y' ? snap : p.y, PW, PH)) p[axis] = snap;
        return true;
      }
      if (axis === 'y' && s > 0) {
        const top = this.ledge(p, p.y + PH, n + PH);
        if (top !== null) { p.y = top - PH; return true; }
      }
      p[axis] = n;
    }
    return false;
  }
  step(inputs: [Input, Input]) {
    this.events.length = 0;
    if (this.won) return;
    this.time++;
    if (this.dying) { if (--this.dying === 0) this.reset(); return; }
    this.players.forEach((p, i) => this.stepPlayer(p, inputs[i]));
    for (const s of [...this.shots]) this.stepShot(s);
    this.stepWorld();
  }
  stepPlayer(p: Player, inp: Input) {
    const o = this.other(p);
    const jump = inp.jump && !p.prev.jump, fire = inp.fire && !p.prev.fire;
    p.prev = { jump: inp.jump, fire: inp.fire };
    if (p.cool) p.cool--;
    if (p.state === 'pulled') {                      // voando para a arma de quem acertou
      p.t++;
      const k = Math.min(1, p.t / 16);
      p.x = p.fromX + (o.x - p.fromX) * k; p.y = p.fromY + (o.y - p.fromY) * k;
      if (k === 1) { p.state = 'held'; o.holding = true; this.events.push('caught'); }
      return;
    }
    if (p.state === 'held') { p.x = o.x; p.y = o.y; return; }
    if (p.state === 'ball') {
      const s = this.shots.find(s => s.cargo === p);
      if (s && (fire || jump)) this.open(s);
      return;
    }
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) p.face = dir;
    p.up = !!inp.up;
    p.vx += (dir * WALK - p.vx) * (p.ground ? 0.5 : 0.25);
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
    p.walk = dir && p.ground ? p.walk + 1 : 0;
    p.coyote = p.ground ? 6 : Math.max(0, p.coyote - 1);
    p.buffer = jump ? 6 : Math.max(0, p.buffer - 1);
    if (p.buffer && p.coyote) { p.vy = -JUMP; p.buffer = p.coyote = 0; p.jumping = true; this.events.push('jump'); }
    if (p.jumping && !inp.jump && p.vy < -1.5) p.vy = -1.5;
    if (p.vy >= 0) p.jumping = false;
    p.vy = Math.min(p.vy + GRAV, 5);

    const rider = o.state === 'free' && Math.abs(o.y + PH - p.y) < 0.01 && o.vy >= 0 && o.x < p.x + PW && o.x + PW > p.x ? o : null;
    const ox = p.x, oy = p.y;
    if (this.move(p, 'x', p.vx)) p.vx = 0;
    const falling = p.vy > 0;
    const hit = this.move(p, 'y', p.vy);
    p.ground = hit && falling;
    if (hit) p.vy = 0;
    if (rider) {                                     // leva quem está na cabeça
      this.move(rider, 'x', p.x - ox);
      if (p.y !== oy) this.move(rider, 'y', p.y - oy);
    }
    if (fire) this.fire(p);
  }
  fire(p: Player) {
    const mine = this.shots.find(s => s.owner === p);
    if (mine) { if (mine.cargo) this.open(mine); return; }
    const o = this.other(p);
    if (p.cool || o.state === 'pulled') return;
    p.cool = 14;
    const v = p.holding ? THROW_V : SHOT_V;
    const s: Shot = { owner: p, cargo: null, x: p.x + PW / 2, y: p.y + PH - 7,
      dx: p.up ? 0 : p.face, dy: p.up ? -1 : 0, v };
    if (p.holding) { p.holding = false; s.cargo = o; o.state = 'ball'; o.vx = o.vy = 0; this.events.push('throw'); }
    else this.events.push('shoot');
    this.shots.push(s);
  }
  stepShot(s: Shot) {
    const o = this.other(s.owner);
    for (let left = s.v; left > 0 && this.shots.includes(s); left -= 1) {
      const d = Math.min(1, left), x = s.x + s.dx * d, y = s.y + s.dy * d;
      if (this.hits(x - BALL / 2, y - BALL / 2, BALL, BALL)) {
        if (s.cargo) { if (!this.open(s)) this.recall(s); }
        else { this.drop(s); this.events.push('miss'); this.puff = { x: s.x, y: s.y }; }
        return;
      }
      s.x = x; s.y = y;
      if (!s.cargo && o.state === 'free' && x + 3 > o.x && x - 3 < o.x + PW && y + 3 > o.y && y - 3 < o.y + PH) {
        this.drop(s); this.capture(o); return;
      }
    }
    if (s.cargo) { s.cargo.x = s.x - PW / 2; s.cargo.y = s.y - PH / 2; }
  }
  drop(s: Shot) { this.shots = this.shots.filter(q => q !== s); }
  capture(o: Player) {
    this.shots = this.shots.filter(s => s.owner !== o);
    Object.assign(o, { state: 'pulled', t: 0, fromX: o.x, fromY: o.y, vx: 0, vy: 0, ground: false });
    this.events.push('hit');
  }
  recall(s: Shot) {
    if (!s.cargo) return;
    this.drop(s);
    Object.assign(s.cargo, { state: 'pulled', t: 0, fromX: s.x - PW / 2, fromY: s.y - PH / 2 });
  }
  // Abre a bola no espaço livre mais próximo. Falso se não couber (ex.: dentro da fresta).
  open(s: Shot): boolean {
    if (!s.cargo) return false;
    let best: { x: number; y: number } | null = null, score = Infinity;
    for (let ax = -12; ax <= 12; ax++) for (let ay = -12; ay <= 12; ay++) {
      const d = Math.hypot(ax, ay) + (ax * s.dx + ay * s.dy > 0 ? 0.5 : 0);
      if (d > 12.5 || d >= score) continue;
      const x = Math.round(s.x) - PW / 2 + ax, y = Math.round(s.y) - PH / 2 + ay;
      if (!this.hits(x, y, PW, PH)) { best = { x, y }; score = d; }
    }
    if (!best) return false;
    this.drop(s);
    Object.assign(s.cargo, best, { state: 'free', vx: 0, vy: s.dy ? 0 : -1.6, face: s.dx || s.cargo.face,
      ground: false, coyote: 0, buffer: 0, jumping: false, popped: this.time });
    this.events.push('open');
    return true;
  }
  touch(p: Player, r: Rect): boolean { return p.state === 'free' && p.x < r.x + r.w && p.x + PW > r.x && p.y < r.y + r.h && p.y + PH > r.y; }
  stepWorld() {
    const ps = this.players;
    let down = false;
    for (const b of this.buttons) {
      const was = b.down; b.down = ps.some(p => this.touch(p, b)); down = down || b.down;
      if (b.down && !was) this.events.push('button');
    }
    if (down) this.gateOpen = true;
    else if (this.gateOpen) {                        // nunca fecha em cima de alguém
      this.gateOpen = false;
      if (ps.some(p => p.state === 'free' && this.hits(p.x, p.y, PW, PH))) this.gateOpen = true;
    }
    for (const p of ps) {
      if (p.state !== 'free') continue;
      let dead = p.y > this.H * T;
      const ty = Math.floor((p.y + PH - 1) / T);
      for (let tx = Math.floor((p.x + 3) / T); tx * T < p.x + PW - 3; tx++)
        if (this.tile(tx, ty) === '^' && p.y + PH > ty * T + 9) dead = true;
      if (dead) { p.dead = true; this.dying = 40; this.deaths++; this.events.push('die'); return; }
      const k = this.key;
      if (k.holder === null && this.touch(p, { x: k.x - 6, y: k.y - 6, w: 12, h: 12 })) { k.holder = p.id; this.events.push('key'); }
      if (!this.doorOpen && k.holder === p.id && this.touch(p, this.door)) { this.doorOpen = true; this.events.push('door'); }
    }
    if (this.key.holder !== null) {
      const h = ps[this.key.holder];
      this.key.x += (h.x + PW / 2 - h.face * 12 - this.key.x) * 0.15;
      this.key.y += (h.y - 2 - this.key.y) * 0.15;
    }
    if (this.doorOpen && ps.every(p => this.touch(p, this.door))) { this.won = true; this.events.push('win'); }
  }
}
