// Dois robôs resolvem cada fase usando só os controles normais: prova que todas têm solução.
import { expect, test } from 'bun:test'
import { LEVELS } from '../src/game/levels'
import { PH, PW, Sim, T, type Input } from '../src/game/sim'

type Steps = Generator<undefined, void, unknown>;
type Id = 0 | 1;
const none = (): Input => ({ left: false, right: false, jump: false, fire: false, up: false });

function bot(sim: Sim, inp: [Input, Input]) {
  const P = (i: Id) => sim.players[i], cx = (i: Id) => P(i).x + PW / 2;
  const h = {
    sim, inp, P, cx,
    *wait(f: number | (() => boolean)): Steps { for (let i = 0; i < 400; i++) { if (typeof f === 'number' ? i >= f : f()) return; yield; }
      throw Error('esperou demais: ' + f + JSON.stringify(sim.players.map(p => [p.state, p.x, p.y]))); },
    *walk(i: Id, col: number, jump = false): Steps { const x = col * T + 8;
      yield* h.wait(() => { inp[i].right = cx(i) < x - 1; inp[i].left = cx(i) > x + 1;
        inp[i].jump = jump && (P(i).vy < 0 || P(i).ground); return !inp[i].left && !inp[i].right; });
      inp[i].jump = false; yield* h.wait(() => P(i).ground); },
    *face(i: Id, d: number): Steps { inp[i][d > 0 ? 'right' : 'left'] = true; yield; inp[i].left = inp[i].right = false; yield; },
    *tap(i: Id): Steps { inp[i].fire = true; yield; inp[i].fire = false; yield; },
    *grab(i: Id, d: number): Steps { yield* h.face(i, d); yield* h.tap(i); yield* h.wait(() => P(i).holding); yield* h.wait(16); },
    // lança; se col for dada, abre a bola em cima daquela coluna
    *toss(i: Id, d: number, col?: number): Steps { yield* h.face(i, d); yield* h.tap(i);
      if (col !== undefined) { yield* h.wait(() => Math.abs(cx(i ? 0 : 1) - (col * T + 8)) < 4); yield* h.tap(i); }
      yield* h.wait(() => P(i ? 0 : 1).state === 'free' && P(i ? 0 : 1).ground); },
    // pula e atira na altura da fresta da linha `row`; o parceiro pode pular junto
    *jumpShot(i: Id, d: number, row: number, both = false): Steps { yield* h.wait(20); yield* h.face(i, d); inp[i].jump = true; if (both) inp[i ? 0 : 1].jump = true;
      yield* h.wait(() => Math.abs(P(i).y + PH - 7 - (row * T + 9)) < 2 && P(i).vy > -1.5); yield* h.tap(i);
      yield* h.wait(20); inp[0].jump = inp[1].jump = false; },
  };
  return h;
}

function play(sim: Sim, script: (h: ReturnType<typeof bot>) => Steps) {
  const inp: [Input, Input] = [none(), none()];
  const steps = script(bot(sim, inp));
  for (let f = 0; f < 60 * 60 && !sim.won && !sim.deaths; f++) { steps.next(); sim.step(inp); }
}

const SOLUTIONS: ((h: ReturnType<typeof bot>) => Steps)[] = [
  function* (h): Steps { yield* h.grab(0, 1); yield* h.toss(0, 1); yield* h.grab(1, -1); yield* h.toss(1, 1);
    yield* h.walk(1, 14); yield* h.walk(1, 15, true); yield* h.walk(1, 21); yield* h.walk(0, 14); yield* h.walk(0, 15, true); yield* h.walk(0, 21); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.toss(0, 1); yield* h.grab(1, -1); yield* h.toss(1, 1);
    yield* h.walk(1, 20); yield* h.walk(1, 22); yield* h.walk(0, 22); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.walk(0, 8); h.inp[0].up = true; yield; yield* h.toss(0, 1); h.inp[0].up = false;
    yield* h.walk(1, 15); yield* h.walk(0, 13); yield* h.walk(1, 21); yield* h.walk(0, 21); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.toss(0, 1, 16.5); yield* h.walk(1, 16.5); yield* h.grab(0, 1); yield* h.toss(0, -1);
    yield* h.walk(1, 2); yield* h.walk(0, 2); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.walk(0, 3); yield* h.walk(0, 4, true); yield* h.walk(0, 6, true); yield* h.toss(0, 1);
    yield* h.walk(1, 14); yield* h.jumpShot(1, -1, 6); yield* h.wait(() => h.P(1).holding); yield* h.wait(40); yield* h.toss(1, 1);
    yield* h.walk(1, 16); yield* h.walk(1, 21); yield* h.walk(0, 21); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.toss(0, 1, 13); yield* h.grab(1, -1); yield* h.toss(1, 1, 21.5);
    yield* h.walk(0, 21.5); yield* h.grab(0, -1); yield* h.toss(0, 1); yield* h.grab(1, -1); yield* h.toss(1, 1);
    yield* h.walk(0, 29); yield* h.walk(1, 29); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.walk(0, 8); yield* h.jumpShot(0, 1, 6); yield* h.wait(() => h.P(1).ground);
    yield* h.walk(1, 12.5); yield* h.walk(0, 9.5); yield* h.jumpShot(1, -1, 6, true); yield* h.wait(() => h.P(1).holding); yield* h.wait(40); yield* h.toss(1, 1);
    yield* h.walk(1, 15); yield* h.walk(1, 21); yield* h.walk(0, 21); },
  function* (h): Steps { yield* h.grab(0, 1); yield* h.toss(0, 1, 10); yield* h.grab(1, -1);              // fresta
    yield* h.walk(1, 11); yield* h.toss(1, 1, 24); yield* h.grab(0, -1);                          // abismo
    yield* h.walk(0, 27); h.inp[0].up = true; yield; yield* h.toss(0, 1); h.inp[0].up = false;   // elevador
    yield* h.walk(1, 34); yield* h.walk(0, 32); yield* h.walk(1, 35);
    yield* h.grab(0, 1); yield* h.jumpShot(0, 1, 6); yield* h.wait(() => h.P(1).ground);          // sincronia
    yield* h.walk(1, 38.5); yield* h.walk(0, 35.5); yield* h.jumpShot(1, -1, 6, true); yield* h.wait(() => h.P(1).holding); yield* h.wait(40); yield* h.toss(1, 1);
    yield* h.walk(1, 43); yield* h.walk(0, 43); },
];

LEVELS.forEach((level, i) => {
  test(`fase ${i + 1}: ${level.name}`, () => {
    const sim = new Sim(level);
    expect(sim.map.every(row => row.length === sim.W)).toBe(true);
    play(sim, SOLUTIONS[i]!);
    expect(sim.deaths).toBe(0);
    expect(sim.won).toBe(true);
  });
});
