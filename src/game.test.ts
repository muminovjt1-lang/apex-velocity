import { describe, it, expect } from "vitest";
import { cars, defaults, read } from "./config";
import { Race, input } from "./physics";
import { controls, keys } from "./input";
import { useGame } from "./store";
const run = (r: Race, n: number, u = input()) => {
  for (let j = 0; j < n * 120; j++) r.update(u);
};
const gas = { ...input(), gas: 1 };
describe("Driving", () => {
  it("has twelve unique cars and ascending gear thresholds", () => {
    expect(new Set(cars.map((c) => c.speed)).size).toBe(12);
    for (const c of cars)
      expect(c.ratios).toEqual([...c.ratios].sort((a, b) => a - b));
  });
  it("brakes and reverses", () => {
    const r = new Race({ ...defaults, mode: 1 });
    run(r, 2, gas);
    expect(r.v).toBeGreaterThan(20);
    run(r, 3, { ...input(), brake: 1 });
    expect(r.gear).toBe(-1);
  });
  it("maps input and steers", () => {
    keys.add("KeyD");
    const r = new Race({ ...defaults, mode: 1 });
    run(r, 1, { ...controls(10), gas: 1 });
    expect(r.x).toBeGreaterThan(0);
    keys.clear();
  });
  it("drains boost and recovers", () => {
    const r = new Race({ ...defaults, mode: 1 });
    run(r, 2, { ...gas, nitro: true });
    expect(r.nitro).toBeLessThan(70);
    run(r, 10);
    expect(r.nitro).toBe(100);
  });
  it("requires moving drift and stops on wall impact", () => {
    const r = new Race({ ...defaults, mode: 3 }),
      u = { ...gas, slide: true, steer: 1 };
    run(r, 4, { ...u, gas: 0 });
    expect(r.score).toBe(0);
    run(r, 2, gas);
    run(r, 0.45, u);
    expect(r.score).toBeGreaterThan(0);
    run(r, 3, u);
    expect(Math.abs(r.x)).toBeLessThan(9);
    expect(r.drift).toBe(false);
  });
  for (const track of [0, 1, 2, 3])
    it(
      "finishes circuit " + track + " with ordered gates and moving AI",
      () => {
        const r = new Race({ ...defaults, track });
        expect(r.rank).toBe(8);
        run(r, 3);
        expect(r.d).toBe(0);
        run(r, 130, gas);
        expect(r.done).toBe(true);
        expect(r.cp).toBe(8);
        expect(r.lap).toBe(1);
        expect(r.bots.every((b) => b.d > 300)).toBe(true);
        expect(r.rank).toBe(1);
      },
    );
  it("counts three timed laps without recounting reverse", () => {
    const r = new Race({ ...defaults, mode: 2, laps: 3 });
    run(r, 200, gas);
    expect(r.lap).toBe(3);
    expect(r.best).toBeGreaterThan(0);
  });
  it("ends highway on impact and drift after 90s", () => {
    const r = new Race({ ...defaults, mode: 4 });
    run(r, 60, gas);
    expect(r.done).toBe(true);
    const d = new Race({ ...defaults, mode: 3 });
    run(d, 94);
    expect(d.done).toBe(true);
  });
  it("restores preferences and rejects damage", () => {
    expect(read("{").car).toBe(0);
    expect(read('{"car":99}').car).toBe(0);
    expect(
      read(JSON.stringify({ ...defaults, car: 7, uz: true })),
    ).toMatchObject({ car: 7, uz: true });
  });
  it("can start pause restart and exit", () => {
    const g = useGame.getState;
    g().start();
    expect(g().r).toBeDefined();
    g().pause();
    expect(g().paused).toBe(true);
    g().start();
    expect(g().paused).toBe(false);
    g().go("home");
    expect(g().r).toBeUndefined();
  });
});
it("replays the best time trial lap in the next lap", () => {
  const r = new Race({ ...defaults, mode: 2, laps: 3 });
  run(r, 55, gas);
  expect(r.ghost?.pose(2)?.[0]).toBeGreaterThan(1);
});
it("keeps all seven AI drivers advancing through the finish", () => {
  const r = new Race(defaults);
  run(r, 100);
  expect(r.bots.every((b) => b.d > r.road.length)).toBe(true);
});
