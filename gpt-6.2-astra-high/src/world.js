import * as T from "three";
import { Batch, rock, rng, cylinder } from "./models.js";
const mod = (n, m) => ((n % m) + m) % m;
export function world(scene) {
  const r = rng(778),
    sky = new T.Mesh(
      new T.SphereGeometry(440, 50, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: {
          sun: { value: new T.Vector3(-0.84, 0.145, -0.535).normalize() },
        },
        vertexShader:
          "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 dir;uniform vec3 sun;void main(){vec3 d=normalize(dir);float h=d.y;vec3 sky=mix(vec3(.98,.54,.27),vec3(.67,.47,.45),smoothstep(-.04,.29,h));sky=mix(sky,vec3(.32,.48,.56),smoothstep(.17,.55,h));float wisps=sin(d.z*14.+d.x*9.+sin(d.x*27.)*.2)+sin(h*167.+d.z*5.)*.72+sin(h*329.+d.x*17.)*.35;sky=mix(sky,vec3(.99,.74,.53),smoothstep(1.05,1.94,wisps)*smoothstep(.045,.15,h)*.24);float dist=length(d-sun);sky+=vec3(.26,.17,.055)*exp(-dist*5.);sky=mix(sky,vec3(1.,.86,.52),(1.-smoothstep(.045,.047,dist)));gl_FragColor=vec4(sky,1.);
#include <colorspace_fragment>
}`,
      }),
    );
  scene.add(sky);
  scene.fog = new T.FogExp2("#e3ab80", 0.009);
  scene.add(new T.HemisphereLight("#ffe3bc", "#bb8160", 2.12));
  const light = new T.DirectionalLight("#ffddad", 2.65);
  light.position.set(-25, 29, 39);
  light.castShadow = true;
  light.shadow.bias = -0.00045;
  light.shadow.normalBias = 0.035;
  Object.assign(light.shadow.camera, {
    left: -36,
    right: 36,
    top: 32,
    bottom: -32,
    near: 1,
    far: 145,
  });
  scene.add(light, light.target);
  const floor = new T.Mesh(
    new T.PlaneGeometry(860, 860),
    new T.MeshStandardMaterial({ color: "#c68c5d", roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.065;
  floor.receiveShadow = true;
  scene.add(floor);
  // Painted, faceted silhouettes at three atmospheric depths.
  for (let j = 0; j < 3; j++) {
    const pos = [],
      colors = [],
      rr = 180 - j * 36,
      steps = 144,
      y = [],
      col = new T.Color(["#b8817c", "#b97866", "#ba7357"][j]);
    for (let i = 0; i < steps; i++)
      y.push(
        8 +
          5 * Math.sin(i * 0.25 + j * 1.6) +
          4 * Math.sin(i * 0.58 + j) +
          r() * 4 +
          (i % 21 < 5 ? 5 : 0),
      );
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2,
        a1 = ((i + 1) / steps) * Math.PI * 2,
        x = Math.sin(a) * rr,
        z = Math.cos(a) * rr,
        x1 = Math.sin(a1) * rr,
        z1 = Math.cos(a1) * rr;
      pos.push(
        x,
        -1,
        z,
        x,
        y[i],
        z,
        x1,
        y[(i + 1) % steps],
        z1,
        x,
        -1,
        z,
        x1,
        y[(i + 1) % steps],
        z1,
        x1,
        -1,
        z1,
      );
      const c = col.clone().multiplyScalar(0.96 + r() * 0.07);
      for (let n = 0; n < 6; n++) colors.push(c.r, c.g, c.b);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mountain = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    );
    scene.add(mountain);
  }
  // Eroded mesas: connected irregular ledges, broken crowns and talus slopes.
  function mesa(x, z, w, h, d, far = false) {
    const N = 9,
      ang = r() * 0.6,
      ring = Array.from({ length: N }, (_, i) => [
        Math.cos(ang + (6.283 * i) / N) * (0.83 + r() * 0.23),
        Math.sin(ang + (6.283 * i) / N) * (0.85 + r() * 0.24),
      ]),
      levels = [
        [-0.03, 1.48],
        [0.16, 1.06],
        [0.32, 0.83],
        [0.39, 0.81],
        [0.42, 0.76],
        [0.7, 0.66],
        [0.74, 0.64],
        [0.77, 0.66],
        [0.94, 0.6],
        [1, 0.53],
      ],
      p = [],
      co = [],
      offset = r() * 0.6;
    const palette = far
      ? [
          "#b97d66",
          "#bf8067",
          "#b57a64",
          "#c7896c",
          "#b77862",
          "#c68c70",
          "#bb8167",
          "#c68d70",
          "#ce9576",
        ]
      : [
          "#ad6546",
          "#b76a4b",
          "#a3583d",
          "#cb8359",
          "#a85a40",
          "#b46d50",
          "#9f5039",
          "#b4694b",
          "#cb8860",
        ];
    const peak = ring.map(() => r() * 0.11 - 0.04);
    const v = (i, k) => {
      let [y, s] = levels[k];
      return [
        ring[i][0] * w * s + y * offset * w * 0.17,
        (y + peak[i] * (k ? 1 : 0)) * h,
        ring[i][1] * d * s,
      ];
    };
    function tri(a, b, c, color) {
      p.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) co.push(color.r, color.g, color.b);
    }
    for (let k = 0; k < levels.length - 1; k++)
      for (let i = 0; i < N; i++) {
        const n = (i + 1) % N,
          c = new T.Color(palette[k]).multiplyScalar(0.91 + 0.14 * r());
        tri(v(i, k), v(i, k + 1), v(n, k + 1), c);
        tri(v(i, k), v(n, k + 1), v(n, k), c);
      }
    for (let i = 0; i < N; i++)
      tri(v(i, 9), [0, h, 0], v((i + 1) % N, 9), new T.Color("#c58b65"));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(co, 3));
    g.computeVertexNormals();
    let m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        side: T.DoubleSide,
        roughness: 1,
      }),
    );
    m.position.set(x, 0, z);
    m.scale.y = 0.74;
    scene.add(m);
    return m;
  }
  const mesas = [];
  for (let i = 0; i < 29; i++) {
    let x = -29 - r() * 64,
      z = -160 + i * 11 + r() * 6;
    mesas.push(
      mesa(x, z, 5 + r() * 13, 4 + r() * 17, 6 + r() * 10, i % 3 === 0),
    );
    if (i % 3 === 0)
      mesas.push(mesa(x + 5, z + 8, 3 + r() * 3, 11 + r() * 10, 4));
  }
  for (const [x, z, w, h, d] of [
    [-33, 19, 10, 14, 9],
    [-30, 27, 3, 18, 4],
    [-49, -47, 16, 15, 12],
    [-45, -42, 5, 21, 5],
    [30, -99, 12, 17, 11],
    [22, -79, 6, 16, 7],
    [-14, -102, 11, 16, 10],
    [45, 13, 12, 9, 13],
    [14.4, -20, 3.8, 7.8, 4.2],
    [15.9, -24, 3.3, 9.3, 3.8],
    [13, 64, 8, 23, 11],
    [-12, 77, 8, 24, 12],
    [-45, -21, 3.8, 24, 4],
    [-44, -15, 2.1, 19, 3],
    [-37, 11, 3.3, 17, 4],
  ])
    mesas.push(mesa(x, z, w, h, d));
  mesas.forEach((m) => (m.userData.z = m.position.z));
  // Chunked dressing and track recenter without reallocating meshes or particles.
  const chunks = [],
    length = 24;
  for (let j = 0; j < 10; j++) {
    const b = new Batch();
    b.b("#876b50", 0, -0.01, 0, 3.54, 0.18, length + 0.02);
    for (let z = -12; z < 12; z += 0.75)
      b.b(
        ["#624e3b", "#705540", "#554638"][Math.floor(r() * 3)],
        0,
        0.115,
        z,
        2.98,
        0.16,
        0.28,
        0,
        (r() - 0.5) * 0.035,
      );
    for (const x of [-1.12, 1.12]) {
      b.b("#59564b", x, 0.23, 0, 0.135, 0.21, length + 0.02);
      b.b("#b0a38b", x, 0.35, 0, 0.17, 0.055, length + 0.02);
    }
    for (let i = 0; i < 260; i++) {
      let x = (r() - 0.5) * 4.5,
        z = (r() - 0.5) * 24,
        s = 0.045 + r() * 0.12;
      b.put(
        rock,
        ["#796e5c", "#978672", "#a2947b", "#686153"][i % 4],
        x,
        0.09,
        z,
        s * 1.6,
        s * 0.72,
        s,
        0,
        r() * 6,
      );
    }
    function cactus(x, z, s) {
      const col = ["#5f6b49", "#65774f", "#596d4d"][Math.floor(r() * 3)];
      b.put(
        cylinder(0.84, 1, 7),
        col,
        x,
        1.25 * s,
        z,
        0.235 * s,
        2.5 * s,
        0.235 * s,
      );
      b.put(rock, col, x, 2.51 * s, z, 0.2 * s, 0.18 * s, 0.2 * s);
      for (const side of [-1, 1]) {
        const y = (0.9 + r() * 0.68) * s,
          xx = x + side * (0.4 + r() * 0.23) * s,
          hh = (0.45 + r() * 0.56) * s;
        b.rod(col, [x, y, z], [xx, y + 0.16 * s, z], 0.143 * s);
        b.put(
          cylinder(0.83, 1, 6),
          col,
          xx,
          y + 0.15 * s + hh / 2,
          z,
          0.147 * s,
          hh,
          0.147 * s,
        );
        b.put(
          rock,
          col,
          xx,
          y + 0.15 * s + hh,
          z,
          0.123 * s,
          0.12 * s,
          0.13 * s,
        );
      }
    }
    for (let i = 0; i < 11; i++) {
      let x = (i % 2 ? 1 : -1) * (5 + r() * 46);
      cactus(x, (r() - 0.5) * 24, 0.44 + r() * 1.08);
    }
    for (let i = 0; i < 115; i++) {
      let x = (r() > 0.5 ? 1 : -1) * (2.1 + Math.pow(r(), 1.25) * 52),
        z = (r() - 0.5) * 24,
        s = 0.09 + Math.pow(r(), 2) * 0.86;
      b.put(
        rock,
        ["#a67a55", "#a27552", "#bc916a", "#ac7b50", "#aa7757"][i % 5],
        x,
        s * 0.1,
        z,
        s * 1.6,
        s * 0.72,
        s,
        0,
        r() * 6,
      );
      if (i % 3 === 0) {
        for (let k = 0; k < 4; k++)
          b.put(
            cylinder(0, 1, 3),
            "#918253",
            x + (r() - 0.5) * 0.42,
            0.2,
            z + (r() - 0.5) * 0.3,
            0.085,
            0.38 + r() * 0.27,
            0.07,
            r() * 0.45,
            0,
            (r() - 0.5) * 0.92,
          );
      }
    }
    if (j % 2 === 1) {
      const x = -9.2,
        z = 6;
      b.put(cylinder(0.8, 1, 7), "#66503b", x, 2.4, z, 0.15, 4.8, 0.15);
      b.b("#705640", x, 4.48, z, 1.56, 0.14, 0.16);
      for (const off of [-0.56, 0.56]) {
        b.put(cylinder(1, 1, 7), "#8f9480", x + off, 4.65, z, 0.1, 0.18, 0.1);
        for (let n = 0; n < 6; n++) {
          const q = n / 6,
            qq = (n + 1) / 6;
          b.rod(
            "#5d5648",
            [x + off, 4.75 - 0.8 * Math.sin(q * Math.PI), z + q * 48],
            [x + off, 4.75 - 0.8 * Math.sin(qq * Math.PI), z + qq * 48],
            0.018,
            3,
          );
        }
      }
    }
    // Angular dry washes and sun-baked patches break up the desert floor.
    for (let i = 0; i < 34; i++) {
      let x = (r() > 0.5 ? 1 : -1) * (4 + r() * 60);
      b.put(
        rock,
        ["#bf895c", "#bc8559", "#c18b60", "#c89465"][i % 4],
        x,
        -0.07,
        (r() - 0.5) * 24,
        1 + r() * 3,
        0.035 + r() * 0.06,
        0.6 + r() * 2,
        0,
        r() * 6,
      );
    }
    const group = b.build(scene);
    chunks.push(group);
  }
  const gate = [mesa(-13, 255, 9, 25, 11), mesa(12, 265, 8, 21, 10)];
  const near = new Batch();
  for (let i = 0; i < 48; i++) {
    const s = 0.05 + r() * 0.1;
    near.put(
      rock,
      "#a08c73",
      (r() - 0.5) * 4.4,
      0.15,
      18 + (r() - 0.5) * 6,
      s,
      s * 0.8,
      s * 0.8,
    );
  }
  const gravel = near.build(scene);
  return {
    light,
    update(t, cam) {
      const d = t * 6;
      chunks.forEach(
        (g, i) => (g.position.z = mod(i * length - d + 120, 240) - 120),
      );
      mesas.forEach(
        (m) => (m.position.z = mod(m.userData.z - t * 1.1 + 170, 330) - 170),
      );
      gate.forEach((m, i) => {
        m.position.z = 255 + i * 10 - d;
        m.visible = m.position.z < 150;
      });
      sky.position.copy(cam.position);
      gravel.position.y = t < 5 ? Math.abs(Math.sin(t * 34)) * 0.045 : 0;
    },
  };
}
