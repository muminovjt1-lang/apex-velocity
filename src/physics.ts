import { Ghost } from "./ghost";
import { cars, type Options } from "./config";
import { track, wrap } from "./track";
export const clamp = (x: number, min: number, max: number) =>
  Math.min(max, Math.max(min, x));
export const step = 1 / 120;
export const input = () => ({
  gas: 0,
  brake: 0,
  steer: 0,
  nitro: false,
  slide: false,
  rear: false,
});
export class Race {
  ghost?: Ghost;
  road;
  car;
  time = 0;
  countdown;
  d = 0;
  x = 0;
  v = 0;
  side = 0;
  steer = 0;
  angle = 0;
  gear = 1;
  rpm = 900;
  nitro = 100;
  boost = false;
  drift = false;
  score = 0;
  combo = 1;
  hit = 0;
  cp = 0;
  lap = 0;
  last = 0;
  best = 0;
  delta = 0;
  done = false;
  camera = 0;
  rear = false;
  bots;
  miss = 0;
  acc = 0;
  tilt = 0;
  key;
  lesson = 0;
  constructor(
    public o: Options,
    public tutorial = false,
  ) {
    this.car = cars[o.car];
    this.road = track(o.track, o.mode === 4);
    this.countdown = [0, 2, 3].includes(o.mode) ? 3 : 0;
    this.key = o.mode + "-" + o.track;
    this.best = o.records[this.key] || 0;
    if (o.mode === 2) this.ghost = new Ghost("av-ghost-" + o.track, this.best);
    this.bots = Array.from(
      { length: o.mode === 0 ? 7 : o.mode === 4 ? 9 : 0 },
      (_, i) => ({
        i,
        d: o.mode === 4 ? 90 + i * 84 : 6 + i * 6,
        x: o.mode === 4 ? ((i % 3) - 1) * 4 : i % 2 ? 3 : -3,
        v: o.mode === 4 ? 23 + i : 0,
        passed: false,
      }),
    );
  }
  get rank() {
    return 1 + this.bots.filter((b) => b.d > this.d).length;
  }
  get timer() {
    return this.time - this.last;
  }
  get checkpoint() {
    return this.cp % 8;
  }
  reset() {
    this.x = this.v = this.angle = this.side = this.steer = 0;
    this.hit = 0.3;
    this.combo = 1;
  }
  advance(dt: number, u: ReturnType<typeof input>) {
    this.acc += Math.min(0.25, dt);
    while (this.acc >= step) {
      this.update(u);
      this.acc -= step;
    }
  }
  update(u: ReturnType<typeof input>) {
    if (this.done) return;
    const dt = step,
      c = this.car,
      o = this.o,
      L = this.road.length;
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt);
      return;
    }
    this.time += dt;
    this.hit = Math.max(0, this.hit - dt);
    const speed = Math.abs(this.v),
      off = Math.abs(this.x) > 7.3;
    this.rear = u.rear;
    this.steer += (u.steer - this.steer) * dt * 7;
    this.boost = u.nitro && this.nitro > 0 && this.v > 4 && !off;
    this.nitro = clamp(
      this.nitro + dt * (this.boost ? -24 : u.nitro ? 0 : 5),
      0,
      100,
    );
    const top = c.speed / 3.6;
    const force =
      (this.v < 0 ? c.brake : c.accel * (c.awd ? 1.06 : 1)) * u.gas -
      (this.v > 0 ? c.brake : 6) * u.brake +
      (this.boost ? c.boost : 0);
    this.tilt += (force / 600 - this.tilt) * dt * 5;
    this.v = clamp(
      this.v +
        dt *
          (force -
            Math.sign(this.v) *
              (0.65 +
                c.accel * (speed / top) ** 2 +
                (off ? speed * 0.52 : 0) +
                (u.slide ? 6 : 0))),
      -14,
      top * 1.23,
    );
    if (!force && speed < 0.05) this.v = 0;
    const turn = this.road.turn(this.d);
    const grip =
      c.grip * (o.weather === 3 ? 0.78 : 1) * (o.traction ? 1 : 0.83);
    const slide = u.slide && speed > 9;
    const outward = (-turn * speed * speed * (o.assist ? 0.033 : 0.15)) / grip;
    const lateral =
      ((this.steer * Math.min(13, speed * 0.52) * c.steer * o.sensitivity) /
        100) *
        (slide ? 1.35 : 1) *
        Math.sign(this.v) +
      outward -
      (o.assist && !slide
        ? this.x * Math.min(1.12, speed / 19) * (1 - Math.abs(this.steer))
        : 0);
    this.side += (lateral - this.side) * dt * (slide ? 3 : 7) * grip;
    this.angle +=
      ((slide ? 0.59 : 0.115) * this.steer * Math.min(1, speed / 10) -
        this.angle) *
      dt *
      (slide ? 6 : 4);
    this.x += this.side * dt;
    this.d += this.v * Math.cos(this.angle) * dt;
    this.gear =
      this.v < 0
        ? -1
        : Math.min(7, c.ratios.filter((r) => speed > r * top).length + 1);
    this.rpm = clamp(
      950 + (speed / (top * c.ratios[Math.max(0, this.gear - 1)])) * 7200,
      950,
      8400,
    );
    if (Math.abs(this.x) > 8.8) {
      this.x = Math.sign(this.x) * 8.65;
      this.side *= -0.42;
      if (!this.hit) {
        this.v *= 0.67;
        this.hit = 0.55;
      }
    }
    this.drift =
      slide && Math.abs(this.angle) > 0.18 && !this.hit && !off && this.v > 10;
    if (this.drift) {
      this.combo = Math.min(5, this.combo + dt * 0.6);
      this.score += Math.abs(this.angle) * speed * dt * 10 * this.combo;
    } else this.combo = Math.max(1, this.combo - dt * (this.hit ? 40 : 2));
    if (this.tutorial) {
      if (
        [speed > 9, Math.abs(this.steer) > 0.38, this.boost, u.brake][
          this.lesson
        ]
      )
        this.lesson++;
    }
    for (const b of this.bots) {
      const i = b.i;
      if (o.mode === 0) {
        const obstacle = [...this.bots, this].find(
          (a) => a.d > b.d && a.d - b.d < 14 && Math.abs(a.x - b.x) < 2.3,
        );
        const line = obstacle
          ? b.x >= 0
            ? b.x - 3
            : b.x + 3
          : ((i % 4) - 1.5) * 3.1 + Math.sin(b.d * 0.014 + i) * 0.85;
        b.x += clamp(line - b.x, -3.4, 3.4) * dt;
        const target =
          (50 + i * 2 + o.difficulty * 13) *
          (1 - Math.min(0.48, Math.abs(this.road.turn(b.d + 35)) * 24)) *
          (obstacle ? 0.78 : 1);
        b.v += clamp(target - b.v, -18, 8 + i * 0.65 + o.difficulty * 1.7) * dt;
      }
      b.d += b.v * dt;
      const gap =
        o.mode === 4 ? b.d - this.d : wrap(b.d - this.d + L / 2, L) - L / 2;
      const diff = Math.abs(b.x - this.x);
      if (Math.abs(gap) < 4.3 && diff < 1.94 && !this.hit) {
        this.hit = 0.65;
        this.side = (this.x > b.x ? 1 : -1) * 6;
        if (o.mode === 4) {
          this.done = true;
          this.score = Math.max(0, this.d) + this.miss * 200;
        } else {
          this.v *= 0.91;
          b.v *= 0.84;
          b.x = clamp(b.x - Math.sign(this.side) * 1.5, -6, 6);
        }
      }
      if (o.mode === 4) {
        if (gap < -4.3 && !b.passed) {
          b.passed = true;
          if (diff < 3.3 && diff >= 1.94) this.miss++;
        }
        if (gap < -50) {
          b.d =
            Math.max(...this.bots.map((a) => a.d)) +
            Math.max(45, 95 - this.time * 0.35);
          b.x = (Math.floor(Math.random() * 3) - 1) * 4;
          b.passed = false;
          b.v = 26;
        }
        this.score = Math.max(0, this.d) + this.miss * 200;
      }
    }
    this.ghost?.record(this.timer, this.d - this.lap * L, this.x, this.angle);
    if (this.d >= ((this.cp + 1) * L) / 8) {
      this.cp++;
      if (!this.checkpoint) {
        this.lap++;
        this.ghost?.complete(this.timer);
        if (o.mode < 3) {
          this.delta = this.best ? this.timer - this.best : 0;
          this.best = Math.min(this.best || Infinity, this.timer);
        }
        this.last = this.time;
        if ((o.mode === 0 || o.mode === 2) && this.lap >= o.laps)
          this.done = true;
      }
    }
    if (o.mode === 3 && this.time >= 90) this.done = true;
  }
}
