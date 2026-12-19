export const cars = [
  "Vortex SV",
  "Falcon RS",
  "Atlas W16",
  "Fiamma 90",
  "Spectre LT",
  "Raijin R",
  "Bavaria M",
  "Valkyr X",
  "Argent GT",
  "Ion V10",
  "Kaze IV",
  "Stallion 500",
].map((name, i) => {
  const [speed, hp, mass, height, nose, cabin, width, wing] = [
    [353, 770, 1525, 1.14, 0.48, -1.19, 1.02, 1],
    [318, 525, 1430, 1.32, 0.61, -0.93, 0.92, 2],
    [415, 1500, 1996, 1.22, 0.56, -1.02, 1.05, 0],
    [340, 980, 1570, 1.17, 0.51, -1.24, 0.99, 0],
    [345, 720, 1419, 1.16, 0.46, -1.32, 0.98, 1],
    [315, 600, 1760, 1.38, 0.72, -0.86, 0.96, 1],
    [295, 510, 1729, 1.41, 0.74, -0.75, 0.94, 0],
    [445, 1600, 1390, 1.11, 0.45, -1.35, 1.04, 2],
    [325, 730, 1650, 1.27, 0.65, -0.52, 1, 2],
    [331, 620, 1595, 1.23, 0.57, -1.16, 0.97, 0],
    [286, 420, 1510, 1.29, 0.62, -0.78, 0.93, 2],
    [304, 760, 1890, 1.37, 0.79, -0.65, 0.99, 1],
  ][i];
  return {
    name,
    speed,
    hp,
    mass,
    height,
    nose,
    cabin,
    width,
    wing,
    awd: [0, 2, 5, 9].includes(i),
    accel: 8 + (hp / mass) * 10,
    brake: 23 + i * 0.45,
    steer: 1 + i * 0.017,
    grip: 1.2 - i * 0.025,
    boost: 15 + i * 0.67,
    pitch: 38 + i * 3,
    ratios: [0.18, 0.32, 0.46, 0.6, 0.74, 0.87, 1].map(
      (x) => x ** (1 + i * 0.015),
    ),
  };
});
export const modes = [
  "Quick Race",
  "Free Drive",
  "Time Trial",
  "Drift Challenge",
  "Endless Highway",
];
export const tracks = [
  "Coastal Paradise",
  "Neon City",
  "Alpine Rush",
  "Desert Velocity",
];
export const paint = (i: number) => ({
  color: [
    "#ff510a",
    "#ffcb13",
    "#156dfa",
    "#ef1829",
    "#49dfcf",
    "#8997aa",
    "#9ded45",
    "#eeeeee",
    "#37424d",
    "#af42ff",
    "#fd3683",
    "#2e5bef",
  ][i],
  matte: false,
  rims: 0,
  caliper: "#ff3000",
  tint: true,
  glow: false,
  lights: true,
});
export const defaults = {
  car: 0,
  track: 0,
  mode: 0,
  laps: 1,
  difficulty: 0,
  weather: 0,
  quality: 0,
  scale: 100,
  shadows: true,
  reflections: true,
  fx: true,
  shake: true,
  reduced: false,
  master: 55,
  music: 14,
  engine: 45,
  effects: 50,
  sensitivity: 100,
  dead: 12,
  assist: true,
  traction: true,
  uz: false,
  custom: cars.map((_, i) => paint(i)),
  records: {} as Record<string, number>,
};
export type Options = typeof defaults;
export function read(raw: string | null) {
  const o = structuredClone(defaults);
  try {
    const data = JSON.parse(raw || "{}");
    for (const k of Object.keys(o) as (keyof Options)[]) {
      const v = data[k];
      if (
        typeof v === typeof o[k] &&
        (typeof v === "boolean" || (Number.isFinite(v) && v >= 0 && v <= 200))
      )
        Object.assign(o, { [k]: v });
    }
    for (const [key, max] of Object.entries({
      car: 11,
      mode: 4,
      track: 3,
      difficulty: 2,
      weather: 5,
      quality: 4,
      laps: 5,
    })) {
      const val = o[key as keyof Options];
      if (typeof val !== "number" || !Number.isInteger(val) || val > max)
        Object.assign(o, { [key]: 0 });
    }
    if (![1, 3, 5].includes(o.laps)) o.laps = 1;
    if (o.scale < 40) o.scale = 100;
    if (o.dead > 50) o.dead = 12;
    if (o.sensitivity < 30) o.sensitivity = 100;
    o.custom.forEach((p, i) => {
      const a = data.custom?.[i];
      if (
        a &&
        Object.keys(p).every(
          (k) => typeof a[k] === typeof p[k as keyof typeof p],
        ) &&
        [0, 1, 2].includes(a.rims) &&
        [a.color, a.caliper].every((c) => /^#[0-9a-f]{6}$/i.test(c))
      )
        o.custom[i] = a;
    });
    for (const [key, v] of Object.entries(data.records ?? {}))
      if (typeof v === "number" && Number.isFinite(v)) o.records[key] = v;
  } catch {}
  return o;
}
