import * as T from "three";
import { cars, paint } from "./config";
export function dispose(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh || m instanceof T.Points) {
      m.geometry.dispose();
      for (const a of [m.material].flat()) {
        a.map?.dispose();
        a.dispose();
      }
    }
  });
}
export function vehicle(i: number, opt = paint(i), simple = false) {
  const root = new T.Group(),
    chassis = new T.Group();
  root.add(chassis);
  const c = cars[i],
    w = c.width,
    black = new T.MeshStandardMaterial({
      color: 0x10131b,
      metalness: 0.45,
      roughness: 0.32,
    }),
    rubber = new T.MeshStandardMaterial({ color: 0x101014 }),
    silver = new T.MeshStandardMaterial({
      color: 0xa4acb8,
      metalness: 0.82,
      roughness: 0.24,
    }),
    body = new T.MeshPhysicalMaterial({
      color: opt.color,
      metalness: opt.matte ? 0.08 : 0.48,
      roughness: opt.matte ? 0.85 : 0.21,
      clearcoat: opt.matte ? 0 : 1,
      clearcoatRoughness: 0.11,
    }),
    glass = new T.MeshStandardMaterial({
      color: opt.tint ? 0x081021 : 0x457288,
      metalness: 0.65,
      roughness: 0.11,
    }),
    tail = new T.MeshBasicMaterial({ color: 0xff1231 }),
    led = new T.MeshBasicMaterial({ color: opt.lights ? 0xeaffff : 0x415572 }),
    flame = new T.MeshBasicMaterial({ color: 0x39eeff });
  function mesh(
    g: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
    parent = chassis,
  ) {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.castShadow = !simple;
    parent.add(a);
    return a;
  }
  function box(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    m: T.Material = black,
    parent = chassis,
  ) {
    return mesh(new T.BoxGeometry(a, b, d), m, x, y, z, parent);
  }
  function skin(rows: number[][][], mat: T.Material, parent = chassis) {
    const pts: number[] = [];
    for (let j = 1; j < rows.length; j++)
      for (let k = 1; k < rows[j].length; k++) {
        const a = rows[j - 1],
          b = rows[j];
        pts.push(
          ...a[k - 1],
          ...a[k],
          ...b[k],
          ...a[k - 1],
          ...b[k],
          ...b[k - 1],
        );
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    mat.side = T.DoubleSide;
    return mesh(g, mat, 0, 0, 0, parent);
  }
  const h = c.height,
    n = c.nose,
    f = c.cabin,
    r = i === 1 ? 1.96 : 1.56,
    roof = f * 0.38 + 0.16;
  const rows = [
    [-2.26, 0.82, n],
    [-2.08, 0.93, n + 0.09],
    [-1.7, 0.99, 0.735],
    [-1.39, 1, 0.79],
    [-1, 0.974, 0.76],
    [-0.42, 0.93, 0.745],
    [0.42, 0.94, 0.77],
    [1, 1, 0.81],
    [1.42, 1.016, 0.85],
    [1.89, 0.98, 0.83],
    [2.17, 0.91, 0.75],
  ];
  if ([5, 6, 8, 11].includes(i)) {
    for (const row of rows)
      if (row[0] < 0) {
        row[2] = Math.max(row[2], n + 0.057 * (2.26 + row[0]));
        row[1] = Math.max(row[1], 0.92);
      }
  }
  if (i === 1 || i === 10) {
    rows[0][1] = 0.7;
    rows[1][1] = 0.88;
    rows[10][1] = 0.78;
  }
  const outline = rows.map(([z, width, y]) => {
    const a = width * w;
    return [
      [-a * 0.92, 0.16, z],
      [-a, 0.44, z],
      [-a, y - 0.075, z],
      [-a * 0.86, y + 0.023, z],
      [-a * 0.67, y, z],
      [0, y + 0.012, z],
      [a * 0.67, y, z],
      [a * 0.86, y + 0.023, z],
      [a, y - 0.075, z],
      [a, 0.44, z],
      [a * 0.92, 0.16, z],
    ];
  });
  skin(outline, body);
  for (const j of [0, 10])
    skin([outline[j], outline[j].map(() => [0, 0.16, rows[j][0]])], body);
  box(0, 0.145, 0, w * 1.89, 0.09, 4.35);
  const greenhouse = new T.Group();
  chassis.add(greenhouse);
  const cabin = [
    [f, 0.84, 0.745],
    [roof, 0.662, h - 0.05],
    [roof + 0.21, 0.65, h],
    [0.64, 0.665, h - 0.028],
    [r, 0.84, 0.81],
  ].map(([z, a, y]) => [
    [-0.86 * w, 0.704, z],
    [-a * w, y - 0.032, z],
    [0, y, z],
    [a * w, y - 0.032, z],
    [0.86 * w, 0.704, z],
  ]);
  skin(cabin, glass, greenhouse);
  skin(
    cabin
      .slice(1, 4)
      .map((row) => row.slice(1, 4).map(([x, y, z]) => [x, y + 0.012, z])),
    body,
    greenhouse,
  );
  const wheels: T.Group[] = [],
    jets: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    const rim =
      opt.rims === 0
        ? black
        : opt.rims === 1
          ? silver
          : new T.MeshStandardMaterial({ color: 0xdc9130, metalness: 0.65 });
    for (const z of [-1.39, 1.39]) {
      const pivot = new T.Group();
      pivot.position.set(s * (w - 0.092), 0.375, z);
      root.add(pivot);
      const roll = new T.Group();
      pivot.add(roll);
      wheels.push(roll);
      function disk(
        rad: number,
        depth: number,
        x: number,
        m: T.Material,
        parent = roll,
      ) {
        const a = mesh(
          new T.CylinderGeometry(rad, rad, depth, simple ? 12 : 40),
          m,
          x * s,
          0,
          0,
          parent,
        );
        a.rotation.z = Math.PI / 2;
        return a;
      }
      disk(0.375, 0.31, 0, rubber);
      disk(0.279, 0.018, 0.159, rim);
      if (!simple) {
        disk(0.22, 0.018, 0.17, silver);
        const ring = mesh(
          new T.TorusGeometry(0.275, 0.011, 6, 44),
          silver,
          s * 0.174,
          0,
          0,
          roll,
        );
        ring.rotation.y = Math.PI / 2;
        box(
          0.184 * s,
          0,
          0.157,
          0.032,
          0.19,
          0.068,
          new T.MeshStandardMaterial({ color: opt.caliper }),
          pivot,
        );
        for (let j = 0; j < 5 + opt.rims * 2; j++) {
          const ang = (j * Math.PI * 2) / (5 + opt.rims * 2);
          box(
            s * 0.2,
            Math.cos(ang) * 0.14,
            Math.sin(ang) * 0.14,
            0.033,
            0.269,
            0.047,
            rim,
            roll,
          ).rotation.x = ang + 0.14;
        }
        disk(0.059, 0.034, 0.22, silver);
        disk(0.033, 0.04, 0.23, black);
        const arch = mesh(
          new T.TorusGeometry(0.395, 0.024, 5, 28, Math.PI),
          black,
          (w + 0.019) * s,
          0.375,
          z,
        );
        arch.rotation.y = (s * Math.PI) / 2;
      }
    }
    const stripe = cabin.map((row) => {
      const [x, y, z] = row[s === 1 ? 3 : 1];
      return [
        [x, y + 0.009, z],
        [x + s * 0.048, y - 0.028, z],
      ];
    });
    skin(stripe, body, greenhouse);
    skin(
      [
        [
          [0.65 * w * s, h - 0.06, 0.52],
          [0.69 * w * s, h - 0.08, 0.69],
        ],
        [
          [0.875 * w * s, 0.72, 0.9],
          [0.883 * w * s, 0.72, r],
        ],
      ],
      body,
      greenhouse,
    );
    if (!simple) {
      const scoop = box(0.4 * s, 0.756, -1.47, 0.19, 0.024, 0.43, black);
      scoop.rotation.y = s * 0.16;
      scoop.rotation.x = -0.065;
      scoop.visible = [0, 4, 7, 11].includes(i);
      for (let k = 0; k < 4; k++)
        box(0.636 * s, 0.274 + k * 0.037, -2.285, 0.36, 0.01, 0.016, rubber);
      box(0.93 * w * s, 0.66, 0.29, 0.022, 0.034, 0.184, black);
      if (i === 11 || i === 5)
        for (let k = 0; k < 3; k++)
          box((0.51 + k * 0.155) * s, 0.614, 2.225, 0.052, 0.164, 0.021, tail);
      if (i === 6 || i === 8 || i === 11)
        for (let k = 0; k < 7; k++)
          box((k + 0.35) * 0.057 * s, 0.42, -2.3, 0.022, 0.32, 0.027, silver);
    }
    box(0.945 * w * s, 0.19, 0, 0.1, 0.105, 2.05);
    box(0.95 * w * s, 0.25, 0, 0.05, 0.025, 1.98, body);
    box(w * s, 0.85, f + 0.43, 0.25, 0.042, 0.06);
    box((w + 0.144) * s, 0.885, f + 0.43, 0.206, 0.096, 0.153, body);
    skin(
      [
        [
          [s * w * 0.937, 0.26, 0.15],
          [s * w * 0.962, 0.28, 0.86],
        ],
        [
          [s * w * 0.95, 0.31, 0.21],
          [s * w * 0.993, 0.68, 0.88],
        ],
      ],
      black,
    );
    box(0.63 * s, 0.326, -2.245, 0.415, 0.203, 0.072).rotation.z = 0.12 * s;
    box(0.66 * s, 0.575, 2.175, 0.528, 0.175, 0.04);
    if (i === 1 || i === 10) {
      mesh(
        new T.SphereGeometry(0.139, 20, 12),
        led,
        s * 0.634,
        n,
        -2.16,
      ).scale.z = 0.83;
    } else {
      const lamp = box(0.606 * s, n - 0.004, -2.269, 0.412, 0.107, 0.05);
      lamp.rotation.z = 0.085 * s;
      box(0.606 * s, n + 0.014, -2.299, 0.382, 0.026, 0.014, led).rotation.z =
        0.085 * s;
      box(0.766 * s, n - 0.015, -2.299, 0.1, 0.021, 0.014, led).rotation.z =
        0.58 * s;
    }
    for (let j = 0; j < 1 + (i % 3); j++)
      box(
        (0.665 + j * 0.13 - (i % 3) * 0.065) * s,
        0.6,
        2.203,
        0.46 / (1 + (i % 3)),
        0.043,
        0.02,
        tail,
      ).rotation.z = s * (i % 2 ? 0.32 : 0.03);
    const pipe = mesh(
      new T.CylinderGeometry(0.084, 0.084, 0.18, 16),
      silver,
      0.64 * s,
      0.244,
      2.155,
    );
    pipe.rotation.x = Math.PI / 2;
    mesh(
      new T.CylinderGeometry(0.068, 0.068, 0.18, 16),
      rubber,
      0.64 * s,
      0.244,
      2.163,
    ).rotation.x = Math.PI / 2;
    jets.push(
      mesh(new T.ConeGeometry(0.09, 0.72, 10), flame, 0.64 * s, 0.244, 2.57),
    );
    jets.at(-1)!.rotation.x = Math.PI / 2;
    if (c.wing) {
      box(
        0.59 * s,
        0.86 + c.wing * 0.085,
        1.93,
        0.049,
        0.23 + c.wing * 0.16,
        0.11,
      ).rotation.x = 0.24;
      box(1.015 * s, 0.98 + c.wing * 0.16, 2, 0.032, 0.18, 0.39);
    }
  }
  if (!simple) {
    for (let i = 0; i < 6; i++)
      box(0, 0.256 + i * 0.029, -2.288, 0.71, 0.009, 0.016, rubber);
    const badge = box(0, n + 0.022, -2.238, 0.068, 0.015, 0.074, silver);
    badge.rotation.y = Math.PI / 4;
    const plate = document.createElement("canvas");
    plate.width = 256;
    plate.height = 64;
    const context = plate.getContext("2d")!;
    context.fillStyle = "#0c0e15";
    context.fillRect(0, 0, 256, 64);
    context.fillStyle = "white";
    context.font = "italic 900 54px Arial";
    context.textAlign = "center";
    context.fillText("APEX", 128, 52);
    mesh(
      new T.PlaneGeometry(0.47, 0.126),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate) }),
      0,
      0.408,
      2.214,
    );
  }
  box(0, 0.325, -2.262, 0.77, 0.193, 0.046);
  box(0, 0.143, -2.245, 1.84, 0.062, 0.245);
  box(0, 0.31, 2.164, 1.81, 0.27, 0.086);
  box(0, 0.594, 2.19, 0.89, 0.115, 0.04);
  if (i % 2 === 0) box(0, 0.6, 2.213, 0.9, 0.021, 0.01, tail);
  for (let j = -3; j <= 3; j++) box(j * 0.15, 0.18, 2.167, 0.027, 0.159, 0.2);
  for (let j = 0; j < 5; j++)
    box(0, 0.837, 1.66 + j * 0.088, 1.19, 0.026, 0.039);
  if (c.wing)
    box(0, 0.98 + c.wing * 0.16, 2, 2.054, 0.049, 0.32).rotation.x = -0.11;
  if (opt.glow) {
    box(0, 0.096, 0, 2 * w, 0.024, 3.1, flame);
    const light = new T.PointLight(0x00eeff, 4, 3);
    light.position.y = 0.18;
    root.add(light);
  }
  const shadow = mesh(
    new T.CircleGeometry(1, 36),
    new T.MeshBasicMaterial({
      color: 0,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
    0,
    0.026,
    0,
    root,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.33, 2.67, 1);
  jets.forEach((j) => {
    j.visible = false;
  });
  return { root, chassis, wheels, tail, jets, greenhouse, led };
}
