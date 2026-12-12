import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  train,
  horse,
  cowboy,
  tumble,
  puff,
  rock,
  rng,
  Batch,
} from "./models.js";
import { world } from "./world.js";
const lerp = T.MathUtils.lerp,
  step = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
export function makeFilm(canvas) {
  const mobile = matchMedia("(max-width: 700px), (pointer:coarse)").matches,
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.12, 650),
    controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enabled = false;
  controls.minDistance = 5;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minPolarAngle = 0.22;
  const landscape = world(scene);
  landscape.light.shadow.mapSize.setScalar(mobile ? 512 : 2048);
  const rail = new T.Group();
  scene.add(rail);
  const wheels = train(rail),
    horses = [
      horse(scene, "#79503a", "#473d31"),
      horse(scene, "#9b6641", "#7f4835"),
      horse(scene, "#513d32", "#3b4440"),
    ],
    guard = cowboy(scene, "#61523e");
  guard.body.scale.setScalar(0.84);
  guard.body.rotation.y = Math.PI;
  const gun = new Batch();
  gun.b("#49473d", 0.29, 0.87, 0.79, 0.095, 0.105, 0.36);
  gun.b("#4e3827", 0.29, 0.78, 0.68, 0.09, 0.16, 0.09);
  gun.build(guard.body);
  gun.build(horses[0].body);
  const tumbleweed = tumble(scene),
    random = rng(881);
  function particles(count, geo, material) {
    const m = new T.InstancedMesh(geo, material, count);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  }
  const ns = mobile ? 36 : 78,
    nd = mobile ? 18 : 48,
    smoke = particles(
      ns,
      new T.IcosahedronGeometry(1, 1),
      new T.MeshLambertMaterial({
        flatShading: true,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
      }),
    ),
    dust = particles(
      nd,
      rock,
      new T.MeshLambertMaterial({
        flatShading: true,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      }),
    ),
    steam = particles(
      mobile ? 14 : 28,
      puff,
      new T.MeshLambertMaterial({
        color: "#e4d7b6",
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
      }),
    );
  const opacity = new T.InstancedBufferAttribute(new Float32Array(ns), 1);
  smoke.geometry.setAttribute("particleAlpha", opacity);
  smoke.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float particleAlpha; varying float opacityV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nopacityV=particleAlpha;",
      );
    shader.fragmentShader =
      "varying float opacityV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.a *= opacityV;",
      );
  };
  const seeds = Array.from({ length: ns + nd + 48 }, () => [
    random(),
    random(),
    random(),
    random(),
  ]);
  const obj = new T.Object3D(),
    col = new T.Color(),
    dark = new T.Color("#424541"),
    light = new T.Color("#a5a198");
  function set(m, i, x, y, z, sx, sy, sz, a = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(sx, sy, sz);
    obj.rotation.set(a * 0.43, a, a * 0.63);
    obj.updateMatrix();
    m.setMatrixAt(i, obj.matrix);
  }
  const sparks = particles(
      21,
      rock,
      new T.MeshBasicMaterial({ color: "#ffe4a0" }),
    ),
    flash = new T.Mesh(
      new T.IcosahedronGeometry(0.25, 0),
      new T.MeshBasicMaterial({ color: "#fff1ab" }),
    );
  scene.add(flash);
  const shots = [29.2, 30.55, 32, 33.2, 34.8, 36.16];
  const pos = new T.Vector3(),
    target = new T.Vector3();
  let free = false,
    mobileFrame = false;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    mobileFrame = w / h < 1.38;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function pose(t, poster) {
    let p,
      l,
      f = 38;
    const wide = mobileFrame ? 1 : 0;
    const hero = wide ? [12.7, 5.1, 14.4] : [10.8, 4.35, 12.4],
      aim = wide ? [-0.1, 2.95, -0.65] : [-3.4, 3.25, 3.8];
    if (poster) {
      p = hero;
      l = aim;
      f = wide ? 53 : 37;
    } else {
      const keys = [
        [0, [2.8, 1.05, 29], [0, 2.35, 1], 39],
        [3, [3.2, 1.25, 21], [0, 2.2, 1], 39],
        [8, hero, aim, 38],
        [12, [12, 3.8, 8], [0, 2, -3], 43],
        [17, [17, 5.2, -4], [2.5, 2, -14], 46],
        [23, [15, 4.4, -9], [2.4, 2, -13], 44],
        [27, [10, 4.6, -7.3], [1.3, 2.7, -13.6], 43],
        [31, [10, 5.1, -9], [0, 3.6, -15], 44],
        [36.7, [9, 5.3, -10.9], [0, 3.9, -14], 42],
        [37.6, [5.2, 1.2, 2.4], [0.4, 1, -1.7], 53],
        [40, [5.3, 1.05, 0.5], [0.4, 0.95, -2.1], 55],
        [42.2, [11, 4.5, -12], [0, 2.6, -4], 46],
        [46, [10, 4.4, -48], [0, 2.5, -8], 47],
        [50, [5, 1.95, -97], [0, 2.3, -16], 42],
        [52, [4, 1.4, -110], [0, 2.3, -16], 41],
      ];
      let i = 0;
      while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
      let a = keys[i],
        b = keys[i + 1],
        k = step(a[0], b[0], t);
      p = a[1].map((n, i) => lerp(n, b[1][i], k));
      l = a[2].map((n, i) => lerp(n, b[2][i], k));
      f = lerp(a[3], b[3], k) + (wide ? 12 : 0);
    }
    pos.set(...p);
    target.set(...l);
    camera.position.copy(pos);
    controls.target.copy(target);
    camera.lookAt(target);
    camera.fov = f;
    camera.updateProjectionMatrix();
  }
  function render(t, poster) {
    wheels(t * 7.45);
    for (let i = 0; i < 3; i++) {
      const h = horses[i],
        g = t * 8.6 + i * 2.35,
        run = step(10.5, 26, t),
        x = 3.45 + i * 1.72 + (1 - run) * 2.5 + 0.24 * Math.sin(t * 0.85 + i),
        z = -35 + i * 2.2 + run * (22 - i * 4) + 0.48 * Math.sin(t * 0.75 + i);
      h.root.visible = t >= 10 && !poster;
      h.root.position.set(x, 0.04 + Math.abs(Math.sin(g)) * 0.23, z);
      h.root.rotation.z = Math.sin(g) * 0.025;
      h.root.rotation.y = 0.035 * Math.cos(t + i);
      h.legs.forEach(
        (v, j) => (v.rotation.x = Math.sin(g + [0, 2.55, 1.05, 3.6][j]) * 0.71),
      );
      h.body.rotation.x = 0.1 + Math.sin(g) * 0.055;
      h.cape.rotation.x = -0.24 + Math.cos(g) * 0.19;
      if (i === 0) {
        const jump = step(24, 26.2, t),
          roof = step(26.65, 28.1, t);
        h.body.position.x = -x * jump;
        h.body.position.z = (-10.55 - z) * jump - 2.25 * roof;
        h.body.position.y =
          lerp(2.04, 2.25, jump) +
          Math.sin(jump * Math.PI) * 1.95 +
          1.98 * roof +
          Math.sin(roof * Math.PI) * 0.52;
        h.body.rotation.y = Math.PI * step(26, 28.8, t);
        h.body.rotation.z = -h.root.rotation.z * jump;
      }
    }
    guard.body.visible = t >= 27.5 && t < 43 && !poster;
    guard.body.position.set(-0.35, 4.15, -16.3);
    guard.body.rotation.y = 0;
    guard.body.rotation.x = 0.1 * Math.sin(t * 5);
    guard.cape.rotation.x = -0.22 + 0.1 * Math.sin(t * 8);
    for (let i = 0; i < ns; i++) {
      const u = (i / ns + t * 0.175) % 1,
        s = seeds[i],
        size = 0.26 + u * 1.65;
      set(
        smoke,
        i,
        Math.sin(u * 8 + t * 0.3) * u * 0.6 + (s[0] - 0.5) * size,
        4.84 + u * 3.65 + Math.sin(u * 4) * 0.65 + (s[1] - 0.5) * size,
        1.85 - u * 17 + (s[2] - 0.5) * size,
        size * (0.85 + s[2] * 0.4),
        size * (0.84 + s[3] * 0.27),
        size * (1 + s[0] * 0.44),
        s[3] * 6 + t * 0.08,
      );
      col
        .copy(dark)
        .lerp(light, u * 0.93)
        .multiplyScalar(0.88 + s[1] * 0.19);
      smoke.setColorAt(i, col);
      opacity.setX(i, 0.81 * (1 - step(0.25, 1, u)) + 0.02);
    }
    opacity.needsUpdate = true;
    smoke.instanceMatrix.needsUpdate = true;
    smoke.instanceColor.needsUpdate = true;
    for (let i = 0; i < nd; i++) {
      const h = horses[i % 3].root,
        s = seeds[ns + i],
        u = (i / nd + t * 0.65) % 1,
        size = (0.13 + u * 0.44) * Math.sin(u * Math.PI);
      set(
        dust,
        i,
        h.position.x + (s[0] - 0.5) * (0.5 + u * 2),
        0.2 + u * (0.5 + s[2]),
        h.position.z - 0.65 - u * (2 + s[3] * 2),
        size * 1.35,
        size,
        size * 1.6,
        s[1] * 6,
      );
      dust.setColorAt(i, col.set("#d7ac7d"));
    }
    dust.visible = t >= 11 && t < 47 && !poster;
    dust.instanceMatrix.needsUpdate = true;
    dust.instanceColor.needsUpdate = true;
    const shot = shots.findLastIndex((time) => time <= t),
      age = shot < 0 ? 10 : t - shots[shot],
      shooter = shot % 2 === 0 ? horses[0].body : guard.body;
    shooter.updateWorldMatrix(true, false);
    const muzzle = shooter.localToWorld(new T.Vector3(0.29, 0.86, 0.97));
    flash.visible = age < 0.13;
    flash.position.copy(muzzle);
    flash.scale.setScalar(1 + Math.sin(t * 90) * 0.5);
    sparks.visible = age < 0.45;
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const s = seeds[i];
        set(
          sparks,
          i,
          (s[0] - 0.5) * age * 3,
          3.6 + age * (2 + s[2] * 4) - 9 * age * age,
          (shot % 2 === 0 ? -16 : -13) + (s[1] - 0.5) * age * 5,
          0.022,
          0.03 + s[3] * 0.04,
          0.018,
          s[2] * 7,
        );
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    steam.visible = (t > 42 && t < 51) || age < 0.9;
    if (steam.visible) {
      for (let i = 0; i < steam.count; i++) {
        const s = seeds[i + 9],
          u = (i / steam.count + t * 0.75) % 1,
          small = t < 40,
          sz = small
            ? 0.04 + age * 0.16
            : (0.18 + u * 0.66) * Math.sin(u * Math.PI);
        set(
          steam,
          i,
          small
            ? muzzle.x + (s[0] - 0.5) * age
            : (i % 2 ? 1 : -1) * (1 + u * 1.5),
          small ? muzzle.y + age * 0.8 + s[1] * 0.15 : 0.8 + u * 1.8,
          small ? muzzle.z + (s[2] - 0.5) * age : 2.1 - u * 5,
          sz,
          sz,
          sz * 1.2,
          s[3] * 5,
        );
      }
      steam.instanceMatrix.needsUpdate = true;
    }
    if (!free) pose(t, poster);
    else controls.update();
    const fin = t > 45,
      roll = fin ? t - 45 : t;
    tumbleweed.visible = poster || t < 7 || fin;
    tumbleweed.position.set(
      fin ? -7 + roll * 2.7 : -3.4 + roll * 1.35,
      0.61 +
        Math.abs(Math.sin(roll * 3.1)) *
          (0.16 + 0.29 * Math.pow(Math.sin(roll * 1.3), 2)),
      fin
        ? pos.z + 10 + 0.27 * Math.sin(roll * 2)
        : 19.1 - 0.65 * roll + 0.23 * Math.sin(roll * 3),
    );
    tumbleweed.rotation.set(roll * 0.82, roll * 0.43, -roll * 2.56);
    if (poster) tumbleweed.position.set(-1.85, 0.64, 9.3);
    scene.fog.density =
      0.009 +
      (poster ? 0 : (1 - step(0, 6, t)) * 0.038 + step(45, 52, t) * 0.014);
    landscape.update(t, camera);
    renderer.render(scene, camera);
  }
  return {
    render,
    setFree(v) {
      free = v;
      controls.enabled = v;
      controls.update();
    },
    stats: () => renderer.info.render,
  };
}
