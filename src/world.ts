import * as T from "three";
import type { Race } from "./physics";
type Frame = ReturnType<Race["road"]["at"]>;
export function landscape(r: Race) {
  const road = r.road,
    L = road.length,
    id = road.id,
    root = new T.Group(),
    weather = r.o.weather;
  const night = weather === 2 || (!weather && id === 1),
    sunset = weather === 1 || (!weather && id === 3);
  const sky = night
    ? 0x252455
    : sunset
      ? 0xffad77
      : weather === 3 || weather === 4
        ? 0x9eabba
        : 0x82d6ff;
  const fog = new T.FogExp2(
    sky,
    weather === 4 ? 0.012 : weather === 3 ? 0.006 : 0.0028,
  );
  const geometries = [
    new T.BoxGeometry(),
    new T.ConeGeometry(0.5, 1, 7),
    new T.DodecahedronGeometry(0.5),
  ];
  const batches = new Map<
    string,
    { shape: number; lit: boolean; items: [T.Matrix4, number][] }
  >();
  let seed = 7001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const tmp = new T.Object3D();
  function add(
    a: Frame,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    shape = 0,
    lit = false,
    yaw = 0,
    roll = 0,
  ) {
    tmp.position.copy(a.p).addScaledVector(a.right, x).addScaledVector(a.t, z);
    tmp.position.y += y;
    tmp.rotation.set(a.pitch, a.yaw + yaw, roll, "YXZ");
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    const key =
      shape +
      "-" +
      lit +
      "-" +
      Math.floor((a.p.x + 800) / 180) +
      "-" +
      Math.floor((a.p.z + 2000) / 180);
    if (!batches.has(key)) batches.set(key, { shape, lit, items: [] });
    batches.get(key)!.items.push([tmp.matrix.clone(), col]);
  }
  const count = Math.ceil(L / 3),
    len = L / count;
  function band(
    lo: number,
    hi: number,
    h: number,
    col: number,
    alternate = false,
  ) {
    const xyz: number[] = [],
      rgb: number[] = [];
    for (let i = 0; i < count; i++) {
      const c = new T.Color(alternate && i % 2 ? 0xffffff : col);
      for (const [j, x] of [
        [0, lo],
        [0, hi],
        [1, hi],
        [0, lo],
        [1, hi],
        [1, lo],
      ]) {
        xyz.push(...road.at((i + j) * len, x, h).p.toArray());
        rgb.push(...c.toArray());
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        roughness: night || weather === 3 ? 0.28 : 0.94,
        metalness: night ? 0.46 : 0.03,
      }),
    );
    m.receiveShadow = true;
    root.add(m);
  }
  band(-10, 10, 0, night ? 0x252342 : 0x424450);
  for (const s of [-1, 1]) {
    band(s * 7, s * 7.15, 0.015, 0xffffff);
    band(s * 7.3, s * 8.1, 0.018, night ? 0x00ccff : 0xff421d, true);
    band(s * 8.15, s * 10, 0.014, [0xcaa776, 0x383048, 0x749562, 0xda9450][id]);
    if (id !== 0 || s === 1)
      band(s * 9, s * 34, -0.54, [0xaeca66, 0x28213e, 0x70a058, 0xe69e56][id]);
  }
  for (let i = 0; i < count; i++) {
    const a = road.at(i * len);
    for (const s of [-1, 1]) {
      if (i % 4 === 0) add(a, s * 3.55, 0.033, 0, 0.14, 0.025, 4, 0xf5f5eb);
      add(
        a,
        s * 9.97,
        0.47,
        0,
        0.26,
        0.43,
        len + 0.24,
        night ? 0x443955 : 0xc4d4e3,
      );
      add(
        a,
        s * 9.94,
        0.716,
        0,
        0.29,
        0.055,
        len + 0.25,
        night ? (s > 0 ? 0xff3099 : 0x00eaff) : 0xffffff,
        0,
        true,
      );
      if (i % 2 === 0) add(a, s * 9.97, 0.31, 0, 0.27, 0.86, 0.23, 0x495065);
      if (i % 9 === 0) {
        add(a, s * 10.35, 3.6, 0, 0.14, 7.8, 0.14, 0x36384b);
        add(a, s * 9, 7.45, 0, 2.85, 0.12, 0.21, 0x383849);
        add(a, s * 8, 7.36, 0, 1.42, 0.085, 0.22, 0xfff8c9, 0, true);
      }
      if (id === 0 && i % 6 === 0) {
        const x = s * (12 + rand() * 5),
          h = 6 + rand() * 6;
        add(a, x, h * 0.5 - 1, 0, 0.49, h + 2, 0.49, 0x814936);
        for (let j = 0; j < 8; j++) {
          const angle = (j * Math.PI) / 4;
          add(
            a,
            x + Math.cos(angle) * 1.55,
            h - 0.25,
            -Math.sin(angle) * 1.55,
            4,
            0.39,
            1.16,
            j % 2 ? 0x359347 : 0x17643e,
            2,
            false,
            angle,
            j % 2 ? 0.17 : -0.38,
          );
        }
      }
      if (id === 1 && i % 6 === 0) {
        const h = 18 + rand() * 68,
          x = s * (24 + rand() * 7),
          neon = [0xff2783, 0x25edff, 0xb289ff][(i % 5) % 3];
        add(a, x, h / 2 - 2, 0, 16, h + 4, 15, 0x191630);
        add(a, x - 8.1 * s, h / 2, 6, 0.3, h, 0.28, neon, 0, true);
        for (let j = 2; j < h; j += 3)
          if (rand() > 0.23)
            add(
              a,
              x - 8.06 * s,
              j,
              0,
              0.12,
              0.48,
              12,
              j % 2 ? neon : 0xffca83,
              0,
              true,
            );
        if (i % 24 === 0) {
          add(a, s * 10, 4.3, 0, 0.6, 1.65, 0.45, 0x171627);
          for (let k = 0; k < 3; k++)
            add(
              a,
              s * 10,
              4.8 - k * 0.48,
              -0.26,
              0.34,
              0.34,
              0.08,
              [0x992222, 0x997711, 0x00ff83][k],
              0,
              true,
            );
        }
      }
      if (id === 2 && i % 2 === 0) {
        const x = s * (13 + rand() * 17),
          h = 6 + rand() * 14;
        add(a, x, h * 0.26, 0, 0.6, h * 0.7, 0.6, 0x594633);
        add(
          a,
          x,
          h * 0.62,
          0,
          h * 0.44,
          h,
          h * 0.44,
          i % 4 ? 0x18593d : 0x32764e,
          1,
        );
      }
      if (id === 3 && i % 4 === 0) {
        const h = 6 + rand() * 40;
        add(
          a,
          s * (28 + rand() * 18),
          h * 0.25,
          0,
          22,
          h,
          22,
          i % 3 ? 0xb44d2d : 0xcc6735,
          2,
        );
      }
      if (i % 19 === 0 && (s === 1 || id === 0)) {
        const h = 50 + rand() * 115,
          x = s * (132 + rand() * 110);
        add(
          a,
          x,
          h * 0.14 - 20,
          0,
          130,
          h,
          120,
          [0x30765c, 0x181637, 0x636a79, 0xbc6238][id],
          1,
        );
        if (id === 2) add(a, x, h * 0.5 - 20, 0, 38, h * 0.29, 35, 0xffffff, 1);
      }
    }
    if (id === 0 && i % 23 === 0) {
      for (const s of [-1, 1]) {
        add(a, 10.6 * s, 4.5, 0, 0.89, 16, 0.87, 0xede5cc);
        add(a, 10.6 * s, 12.5, 0, 0.91, 0.23, 0.9, 0xff5124, 0, true);
      }
      add(a, 0, 10, 0, 22, 0.4, 0.48, 0xf7ede2);
    }
    if (id === 1 && i > count * 0.27 && i < count * 0.34) {
      add(a, 0, 9, 0, 22, 1, len + 0.6, 0x181730);
      if (i % 3 === 0) add(a, 0, 8.39, 0, 17, 0.17, 0.27, 0x25eaff, 0, true);
    }
  }
  for (let j = 0; j < 8; j++) {
    const a = road.at((j * L) / 8);
    for (const s of [-1, 1]) add(a, 9.43 * s, 3, 0, 0.6, 6.4, 0.65, 0x142139);
    add(a, 0, 6.3, 0, 19.5, 1.23, 0.61, 0x12162a);
    add(a, 0, 5.68, 0, 19.6, 0.11, 0.67, j ? 0x00edff : 0xff5712, 0, true);
    if (!j)
      for (let n = -15; n < 15; n++)
        for (let k = 0; k < 2; k++)
          add(
            a,
            n * 0.59,
            0.04,
            k * 0.59,
            0.59,
            0.03,
            0.59,
            (n + k) % 2 ? 0xffffff : 0x15151a,
          );
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.font = "italic 900 76px Arial";
    ctx.textAlign = "center";
    ctx.fillText(j ? "❯❯   " + j + " / 8   ❮❮" : "APEX   VELOCITY", 512, 76);
    const sign = new T.Mesh(
      new T.PlaneGeometry(12, 1.05),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(canvas),
        transparent: true,
      }),
    );
    sign.position.copy(a.p).addScaledVector(a.t, -0.36);
    sign.position.y += 6.31;
    sign.rotation.y = a.yaw;
    root.add(sign);
  }
  for (const { shape, lit, items } of batches.values()) {
    const mesh = new T.InstancedMesh(
      geometries[shape],
      lit
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ flatShading: true }),
      items.length,
    );
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(c));
    });
    root.add(mesh);
  }
  if (road.highway) {
    const copy = root.clone();
    copy.position.z = -L;
    root.add(copy);
  }
  const base = new T.Mesh(
    new T.PlaneGeometry(5000, 6000),
    new T.MeshStandardMaterial({
      color: [0x079fc5, 0x111027, 0x365646, 0xd38645][id],
      roughness: 0.44,
    }),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = [-8, -1, -39, -11][id];
  root.add(base);
  return { root, sky, fog, night, sunset };
}
