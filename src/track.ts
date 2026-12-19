import { CatmullRomCurve3, Vector3 } from "three";
export const wrap = (n: number, l: number) => ((n % l) + l) % l;
export function track(id: number, highway = false) {
  const pts = [
    [
      [0, 0],
      [0, -200],
      [130, -340],
      [360, -300],
      [440, -140],
      [260, 20],
      [370, 260],
      [180, 350],
      [0, 180],
    ],
    [
      [0, 0],
      [0, -260],
      [100, -330],
      [320, -330],
      [400, -240],
      [400, -90],
      [220, -40],
      [240, 110],
      [460, 160],
      [400, 320],
      [60, 280],
      [0, 190],
    ],
    [
      [0, 0],
      [0, -170],
      [130, -290],
      [320, -240],
      [310, -160],
      [130, -110],
      [160, -30],
      [400, -30],
      [510, 180],
      [310, 310],
      [220, 130],
      [110, 290],
      [-80, 230],
    ],
    [
      [0, 0],
      [0, -470],
      [250, -650],
      [560, -380],
      [490, 0],
      [600, 390],
      [250, 500],
      [0, 300],
    ],
  ][id].map(
    ([x, z], i) =>
      new Vector3(
        x,
        highway
          ? 0
          : [6, 0, 34, 9][id] *
              Math.sin((i * 4 * Math.PI) / [9, 12, 13, 8][id]),
        z,
      ),
  );
  const curve = new CatmullRomCurve3(pts, true);
  curve.arcLengthDivisions = 1800;
  const length = highway ? 1600 : curve.getLength();
  const pos = (d: number) =>
    highway
      ? new Vector3(12 * Math.sin((d * Math.PI) / 200), 0, -d)
      : curve.getPointAt(wrap(d, length) / length);
  function at(d: number, x = 0, h = 0) {
    const p = pos(d),
      t = pos(d + 1)
        .sub(pos(d - 1))
        .normalize(),
      right = new Vector3(-t.z, 0, t.x).normalize();
    p.addScaledVector(right, x);
    p.y += h;
    return { p, t, right, yaw: Math.atan2(-t.x, -t.z), pitch: Math.asin(t.y) };
  }
  function turn(d: number) {
    const a = at(d),
      b = at(d + 20);
    return b.t.dot(a.right) / 20;
  }
  return { at, length, turn, highway, id };
}
