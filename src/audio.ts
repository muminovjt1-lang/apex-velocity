import type { Options } from "./config";
import type { Race } from "./physics";
let ctx: AudioContext,
  engine: OscillatorNode,
  level: GainNode,
  wind: GainNode,
  filter: BiquadFilterNode,
  previous = "",
  lastGear = 1,
  lastHit = 0,
  lastBeat = -1;
export function unlock() {
  if (!window.AudioContext) return;
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  engine = ctx.createOscillator();
  level = ctx.createGain();
  level.gain.value = 0;
  engine.type = "sawtooth";
  engine.connect(level).connect(ctx.destination);
  engine.start();
  const noise = ctx.createBufferSource(),
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = b.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noise.loop = true;
  noise.buffer = b;
  filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  wind = ctx.createGain();
  wind.gain.value = 0;
  noise.connect(filter).connect(wind).connect(ctx.destination);
  noise.start();
}
export function tone(
  o: Options,
  hz: number,
  d = 0.16,
  music = false,
  type: OscillatorType = "sine",
) {
  if (!ctx) return;
  const node = ctx.createOscillator(),
    g = ctx.createGain();
  node.type = type;
  node.frequency.value = hz;
  node.connect(g).connect(ctx.destination);
  g.gain.value = o.master * (music ? o.music : o.effects) * 0.000022;
  g.gain.linearRampToValueAtTime(0, ctx.currentTime + d);
  node.start();
  node.stop(ctx.currentTime + d);
}
export function audio(o: Options, r?: Race) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(
    r ? r.car.pitch * (0.6 + r.rpm / 2100) : 30,
    t,
    0.043,
  );
  engine.type =
    o.car % 3 === 0 ? "sawtooth" : o.car % 3 === 1 ? "triangle" : "square";
  level.gain.setTargetAtTime(r ? o.master * o.engine * 0.000018 : 0, t, 0.045);
  wind.gain.setTargetAtTime(
    r
      ? o.master *
          o.effects *
          0.00003 *
          (r.boost || r.drift ? 2 : Math.abs(r.v) / 105)
      : 0,
    t,
    0.05,
  );
  filter.frequency.value = r?.drift ? 2900 : r?.boost ? 1450 : 430;
  if (!r) {
    const beat = Math.floor(t * 2.6);
    if (beat !== lastBeat) {
      lastBeat = beat;
      tone(
        o,
        [110, 165, 220, 330, 98, 196, 247, 294][beat % 8],
        0.65,
        true,
        "triangle",
      );
    }
  }
  if (r) {
    const count = String(Math.ceil(r.countdown));
    if (count !== previous) tone(o, r.countdown ? 440 : 880);
    previous = count;
    if (r.gear !== lastGear) tone(o, 105, 0.1, false, "triangle");
    lastGear = r.gear;
    if (r.hit > lastHit) tone(o, 61, 0.35, false, "sawtooth");
    lastHit = r.hit;
  }
}
