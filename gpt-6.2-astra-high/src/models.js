import * as T from "three";
export const box = new T.BoxGeometry(1, 1, 1),
  rock = new T.IcosahedronGeometry(1, 0),
  puff = new T.DodecahedronGeometry(1, 0);
const cylinders = new Map();
export function cylinder(top = 1, bottom = 1, n = 10) {
  let key = [top, bottom, n].join();
  if (!cylinders.has(key))
    cylinders.set(key, new T.CylinderGeometry(top, bottom, 1, n));
  return cylinders.get(key);
}
const base = new T.MeshStandardMaterial({
  roughness: 0.92,
  metalness: 0.035,
  flatShading: true,
});
// All repeated parts share geometry and material. A batch produces one draw per shape.
export class Batch {
  constructor() {
    this.parts = new Map();
  }
  put(g, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const mat = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(sx, sy, sz),
    );
    if (!this.parts.has(g)) this.parts.set(g, []);
    this.parts.get(g).push([mat, new T.Color(c)]);
    return this;
  }
  b(...a) {
    return this.put(box, ...a);
  }
  rod(c, a, b, r, n = 7) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      v = to.clone().sub(from),
      center = from.lerp(to, 0.5),
      e = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          v.clone().normalize(),
        ),
      );
    return this.put(
      cylinder(1, 1, n),
      c,
      ...center,
      r,
      v.length(),
      r,
      e.x,
      e.y,
      e.z,
    );
  }
  build(parent, shadow = true) {
    const root = new T.Group();
    for (const [g, list] of this.parts) {
      const m = new T.InstancedMesh(g, base, list.length);
      list.forEach(([matrix, col], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, col);
      });
      m.castShadow = shadow;
      m.receiveShadow = true;
      root.add(m);
    }
    parent.add(root);
    return root;
  }
}
export function rng(seed = 243) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function sign(parent, txt, x, y, z, w, h, bg, fg, angle = Math.PI / 2) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const c = canvas.getContext("2d");
  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 192);
  c.strokeStyle = fg;
  c.lineWidth = 4;
  c.strokeRect(9, 9, 494, 174);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = fg;
  c.font = `bold ${txt.length > 4 ? 54 : 132}px Georgia`;
  c.fillText(txt, 256, 101);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.88 }),
  );
  mesh.rotation.y = angle;
  mesh.position.set(x, y, z);
  parent.add(mesh);
}
export function train(parent) {
  const b = new Batch(),
    wheels = [],
    rods = [],
    rnd = rng(14),
    I = "#282c29",
    black = "#171e1d",
    rim = "#666356",
    brass = "#bc9250",
    wood = "#82502e",
    red = "#603b2c";
  const ax = (col, x, y, z, r, len) =>
    b.put(cylinder(1, 1, 16), col, x, y, z, r, len, r, 0, 0, Math.PI / 2);
  const boiler = (col, y, z, r, len) =>
    b.put(cylinder(1, 1, 16), col, 0, y, z, r, len, r, Math.PI / 2);
  b.b(black, 0, 1.1, -0.4, 2.4, 0.42, 8.4);
  b.b("#4c4a3e", 0, 1.42, -0.45, 2.55, 0.14, 8.5);
  boiler(I, 2.45, -0.08, 1.04, 5.75);
  for (const z of [-2.5, -1.35, 0.15, 1.5, 2.7])
    boiler(z === 2.7 ? "#625f50" : "#44483e", 2.45, z, 1.065, 0.09);
  boiler("#343a34", 2.45, 2.85, 1.01, 0.22);
  boiler("#55564a", 2.45, 2.98, 0.86, 0.1);
  boiler("#232a26", 2.45, 3.05, 0.78, 0.1);
  boiler(brass, 2.45, 3.12, 0.245, 0.06);
  for (let i = 0; i < 14; i++) {
    let a = (i * Math.PI) / 7;
    b.put(
      rock,
      "#a49e85",
      0.91 * Math.cos(a),
      2.45 + 0.91 * Math.sin(a),
      3.015,
      0.043,
      0.043,
      0.03,
    );
  }
  for (const x of [-1, 1]) {
    b.rod(brass, [x * 0.98, 2.89, -2.8], [x * 0.98, 2.89, 2.6], 0.036);
    for (let z = -2.6; z < 3; z += 0.84)
      b.rod("#797867", [x * 0.9, 2.72, z], [x * 0.98, 2.89, z], 0.032);
    b.b("#565747", 1.18 * x, 1.45, 0.1, 0.4, 0.11, 5.6);
    b.b("#514b3c", x * 1.08, 1.05, 2.25, 0.44, 0.53, 1.2);
  }
  // Flared diamond smokestack, steam dome, whistle and brass bell.
  const stack = (c, y, z, a, d, h) =>
    b.put(cylinder(a, d, 12), c, 0, y, z, 1, h, 1);
  stack("#464a40", 3.4, 1.85, 0.38, 0.48, 0.28);
  stack(black, 3.85, 1.85, 0.29, 0.32, 0.72);
  stack("#292f2b", 4.38, 1.85, 0.67, 0.29, 0.48);
  stack("#333931", 4.72, 1.85, 0.59, 0.67, 0.23);
  stack("#151e1c", 4.87, 1.85, 0.58, 0.59, 0.1);
  stack("#6d6751", 3.54, -1.48, 0.5, 0.55, 0.18);
  stack("#343b32", 3.86, -1.48, 0.39, 0.45, 0.53);
  b.put(puff, "#675d42", 0, 4.14, -1.48, 0.41, 0.19, 0.41);
  stack(brass, 3.72, -0.16, 0.14, 0.29, 0.32);
  b.rod("#645e47", [-0.38, 3.4, -0.16], [-0.32, 3.94, -0.16], 0.05);
  b.rod("#645e47", [0.38, 3.4, -0.16], [0.32, 3.94, -0.16], 0.05);
  b.rod(brass, [-0.32, 3.94, -0.16], [0.32, 3.94, -0.16], 0.045);
  b.b(black, 0, 3.62, 2.45, 0.67, 0.7, 0.54);
  boiler("#b59b64", 3.64, 2.77, 0.31, 0.12);
  boiler("#ffe5a0", 3.64, 2.85, 0.23, 0.05);
  b.b("#433c2e", 0, 4.03, 2.46, 0.82, 0.1, 0.7);
  b.b("#3a3b2e", 0, 2.05, -3.65, 2.4, 1.25, 2.24);
  b.b("#202723", 0, 2.9, -4.59, 2.35, 0.75, 0.16);
  for (const x of [-1.14, 1.14]) {
    for (const z of [-4.7, -3.65, -2.63])
      b.b(wood, x, 3.12, z, 0.16, 1.48, 0.16);
    b.b(wood, x, 3.75, -3.65, 0.16, 0.18, 2.28);
    b.b(brass, x, 2.57, -3.65, 0.18, 0.095, 2.28);
  }
  b.b("#393e35", 0, 3.93, -3.65, 2.92, 0.17, 2.8);
  b.b("#232a25", 0, 4.06, -3.65, 2.64, 0.12, 2.75);
  sign(parent, "07", 1.216, 2.08, -3.65, 0.97, 0.55, "#393c30", "#d1ac6d");
  b.b("#703e29", 0, 1.36, 3.65, 2.8, 0.33, 0.32);
  for (let i = -5; i <= 5; i++) {
    let x = i * 0.25;
    b.rod(
      "#59584b",
      [x * 0.7, 1.24, 3.5],
      [x * 1.15, 0.32, 4.98 - Math.abs(x) * 0.54],
      0.058,
    );
  }
  for (const s of [-1, 1])
    b.rod("#3b3f36", [0, 0.31, 5.05], [s * 1.52, 0.31, 4.27], 0.09);
  b.rod("#504f42", [-1.42, 0.8, 4.02], [1.42, 0.8, 4.02], 0.068);
  function wheel(x, y, z, r, driver = false) {
    const wb = new Batch();
    function disk(c, xoff, rr, th) {
      wb.put(
        cylinder(1, 1, driver ? 16 : 12),
        c,
        xoff,
        0,
        0,
        rr,
        th,
        rr,
        0,
        0,
        Math.PI / 2,
      );
    }
    disk("#292e29", 0, r, 0.18);
    disk(rim, Math.sign(x) * 0.085, r, 0.055);
    disk(driver ? "#4c4434" : "#34392e", Math.sign(x) * 0.12, r * 0.84, 0.045);
    if (driver)
      for (let k = 0; k < 6; k++)
        wb.b(
          "#8c836a",
          Math.sign(x) * 0.15,
          0,
          0,
          0.045,
          r * 1.55,
          0.065,
          (k * Math.PI) / 6,
        );
    disk("#b09b75", Math.sign(x) * 0.17, r * 0.2, 0.12);
    let o = wb.build(parent);
    o.position.set(x, y, z);
    if (driver) wheels.push(o);
  }
  for (const z of [-2.25, -0.82, 0.61])
    for (const x of [-1.13, 1.13]) wheel(x, 0.86, z, 0.77, true);
  for (const z of [1.92, 2.98])
    for (const x of [-0.98, 0.98]) wheel(x, 0.55, z, 0.45);
  for (const x of [-1.4, 1.4]) {
    let rb = new Batch();
    rb.b("#aca58d", 0, 0, -0.8, 0.11, 0.14, 3.03);
    for (const z of [-2.25, -0.82, 0.61])
      rb.put(
        cylinder(1, 1, 8),
        "#5f6052",
        0,
        0,
        z,
        0.13,
        0.16,
        0.13,
        0,
        0,
        Math.PI / 2,
      );
    let o = rb.build(parent);
    o.position.set(x, 0.85, 0);
    rods.push(o);
  }
  b.b(black, 0, 1.15, -7.55, 2.55, 0.3, 4.5);
  b.b("#33392e", 0, 2, -7.55, 2.43, 1.45, 4.25);
  for (const x of [-1.24, 1.24]) {
    b.b(brass, x, 1.52, -7.55, 0.04, 0.055, 4.15);
    b.b("#7b7052", x, 2.64, -7.55, 0.04, 0.06, 4.15);
  }
  sign(
    parent,
    "D.F. RAILWAY",
    1.25,
    2.1,
    -7.55,
    2.5,
    0.57,
    "#34392e",
    "#ba9e6d",
  );
  for (let i = 0; i < 40; i++)
    b.put(
      rock,
      ["#202521", "#343a32", "#46483b"][i % 3],
      (rnd() - 0.5) * 1.8,
      2.71 + rnd() * 0.22,
      -7.55 + (rnd() - 0.5) * 3.5,
      0.3 + rnd() * 0.32,
      0.25 + rnd() * 0.25,
      0.45,
      0,
      rnd() * 6,
    );
  for (const z of [-9, -6.25])
    for (const x of [-1.05, 1.05]) wheel(x, 0.65, z, 0.56);
  for (let k = 0; k < 4; k++) {
    const z = -14 - k * 8.6;
    b.b(black, 0, 1.2, z, 2.48, 0.37, 8.3);
    b.b("#947149", 0, 1.47, z, 2.8, 0.19, 8.1);
    b.b("#68422b", 0, 2.36, z, 2.48, 1.66, 6.65);
    for (let j = 0; j < 7; j++) {
      b.b(
        ["#87512e", "#915d36", "#9f6b3f"][j % 3],
        0,
        1.62 + j * 0.22,
        z,
        2.53,
        0.2,
        6.64,
      );
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        let zz = z - 3.13 + j * 1.04;
        b.b("#493b29", 1.28 * side, 2.64, zz, 0.07, 0.85, 0.77);
        b.b("#3a423c", 1.33 * side, 2.68, zz, 0.04, 0.65, 0.61);
        b.b("#aa8756", 1.36 * side, 2.68, zz, 0.04, 0.68, 0.045);
        b.b("#67482c", 1.31 * side, 2.35, zz - 0.46, 0.1, 1.68, 0.1);
      }
      b.b("#bf935a", side * 1.33, 2.25, z, 0.07, 0.09, 6.72);
    }
    b.b("#4a4435", 0, 3.29, z, 2.94, 0.18, 7.27);
    b.b("#5d5644", 0, 3.43, z, 2.6, 0.15, 7.18);
    b.b("#635a46", 0, 3.54, z, 2.13, 0.1, 7.12);
    for (const offs of [-2.5, 2.5])
      for (const x of [-1.07, 1.07]) wheel(x, 0.68, z + offs, 0.57);
    for (const dz of [-3.88, 3.88]) {
      for (const x of [-1.22, 1.22])
        b.rod(I, [x, 1.55, z + dz], [x, 2.43, z + dz], 0.048);
      b.rod(I, [-1.22, 2.42, z + dz], [1.22, 2.42, z + dz], 0.048);
    }
    b.b(I, 0, 1.05, z + 4.19, 0.52, 0.2, 0.6);
  }
  b.build(parent);
  return (a) => {
    wheels.forEach((o) => (o.rotation.x = a));
    rods.forEach((o) => {
      o.position.y = 0.86 + 0.27 * Math.cos(a);
      o.position.z = 0.27 * Math.sin(a);
    });
  };
}
export function cowboy(parent, coat = "#47392d") {
  const b = new Batch();
  b.put(cylinder(0.43, 0.58, 5), coat, 0, 0.65, 0, 1, 0.86, 0.75);
  b.put(puff, "#b7794d", 0, 1.36, 0.06, 0.265, 0.33, 0.25);
  b.put(
    cylinder(1, 1, 10),
    "#382d23",
    0,
    1.65,
    0.02,
    0.49,
    0.075,
    0.4,
    0,
    0,
    -0.07,
  );
  b.put(cylinder(0.79, 1, 7), "#665037", 0, 1.8, 0.01, 0.3, 0.28, 0.25);
  b.put(cylinder(1, 1, 8), "#302a23", 0, 1.72, 0.01, 0.304, 0.075, 0.255);
  b.put(cylinder(1, 1, 6), "#a34c32", 0, 1.11, 0, 0.29, 0.18, 0.24);
  for (const s of [-1, 1]) {
    b.rod(coat, [s * 0.3, 0.95, 0.02], [s * 0.42, 0.72, 0.35], 0.145);
    b.rod(coat, [s * 0.42, 0.72, 0.35], [s * 0.31, 0.8, 0.65], 0.11);
    b.put(rock, "#b7794d", s * 0.31, 0.8, 0.65, 0.12, 0.12, 0.12);
    b.rod("#393932", [s * 0.28, 0.36, 0], [s * 0.52, -0.22, 0.19], 0.16);
    b.rod("#42382b", [s * 0.52, -0.22, 0.19], [s * 0.56, -0.63, 0.02], 0.14);
    b.b("#332e25", s * 0.56, -0.65, 0.12, 0.26, 0.21, 0.43);
  }
  const body = b.build(parent);
  const cb = new Batch();
  cb.put(cylinder(0.36, 0.6, 5), coat, 0, 0.02, -0.25, 1, 0.75, 0.7, -0.45);
  const cape = cb.build(body);
  return { body, cape };
}
export function horse(parent, colour, coat) {
  const root = new T.Group();
  parent.add(root);
  const b = new Batch(),
    legs = [];
  b.put(puff, colour, 0, 1.52, 0, 0.54, 0.67, 1.25);
  b.put(puff, colour, 0, 1.94, 0.84, 0.42, 0.8, 0.43, 0.45);
  b.put(puff, colour, 0, 2.47, 1.22, 0.33, 0.4, 0.59, -0.18);
  b.put(puff, "#4c3627", 0, 2.41, 1.61, 0.3, 0.23, 0.25);
  for (const x of [-0.22, 0.22]) {
    b.put(cylinder(0, 1, 4), colour, x, 2.87, 1.11, 0.12, 0.35, 0.15);
    b.put(rock, "#272520", x * 1.33, 2.57, 1.32, 0.055, 0.055, 0.055);
  }
  b.put(puff, "#3b2e23", 0, 2.24, 0.78, 0.22, 0.61, 0.27, 0.39);
  b.put(puff, "#443023", 0, 1.09, -1.2, 0.19, 0.64, 0.27, 0.45);
  b.put(puff, "#6d4930", 0, 1.98, -0.1, 0.61, 0.24, 0.55);
  b.build(root);
  for (const x of [-0.33, 0.33])
    for (const z of [-0.73, 0.67]) {
      const l = new Batch();
      l.rod(colour, [0, 0, 0], [0, -0.65, 0.1], 0.17);
      l.rod(colour, [0, -0.65, 0.1], [0, -1.21, -0.06], 0.11);
      l.b("#322d27", 0, -1.28, 0.01, 0.23, 0.18, 0.32);
      let leg = l.build(root);
      leg.position.set(x, 1.4, z);
      legs.push(leg);
    }
  const rider = cowboy(root, coat);
  rider.body.position.y = 2.04;
  return { root, legs, ...rider };
}
export function tumble(parent) {
  const b = new Batch(),
    r = rng(931);
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28,
      phi = Math.acos(2 * r() - 1);
    const v = new T.Vector3(
      Math.cos(a) * Math.sin(phi),
      Math.cos(phi),
      Math.sin(a) * Math.sin(phi),
    );
    const mid = v.clone().multiplyScalar(0.32 + r() * 0.13),
      end = v.clone().multiplyScalar(0.54 + r() * 0.16);
    mid.x += r() * 0.2 - 0.1;
    const c = ["#705633", "#8d6b3b", "#b08a51"][i % 3];
    b.rod(c, [0, 0, 0], [...mid], 0.021, 3);
    b.rod(c, [...mid], [...end], 0.014, 3);
    b.rod(
      c,
      [...mid],
      [end.x + r() * 0.29 - 0.145, end.y - 0.15, end.z + 0.15],
      0.012,
      3,
    );
  }
  return b.build(parent);
}
