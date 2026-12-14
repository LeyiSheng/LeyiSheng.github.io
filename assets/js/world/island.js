import * as T from "./three.module.min.js";
import { randomizer, group, at, box, pole, rock, triangles, beam, lit, bake, tau } from "./kit.js";
import { observatory } from "./observatory.js";
import { workshop, lighthouse } from "./houses.js";

export const places = [
  { id: "papers", x: 0, z: -4, r: 2.48, h: 6.85, angle: -0.1, model: observatory },
  { id: "projects", x: -6.5, z: 1.15, r: 2.26, h: 4.65, angle: 0.38, model: workshop },
  { id: "lab", x: 7.5, z: -0.6, r: 1.53, h: 6.65, angle: -0.42, model: lighthouse },
];
export const moonlet = { x: -16.5, z: -6, y: 2.4, r: 2.8 };
export const stars = [
  [-5.25, 5.8],
  [4, 6.8],
  [8.25, 2.6],
  [-2.25, -0.2],
  [moonlet.x + 0.6, moonlet.z + 1.2],
];
export const shore = (a) => 12 + 0.35 * Math.sin(7 * a) + 0.55 * Math.cos(a * 3) + 0.32 * Math.sin(5 * a);
const distance = (x, z) => Math.hypot(x, z * 1.13);
export const onLand = (x, z) => distance(x, z) < shore(Math.atan2(z * 1.13, x)) - 0.35;
export const jetty = (x, z) => x > -2.55 && x < -0.55 && z > 9.1 && z < 11.83;
export const satellite = (x, z) => Math.hypot(x - moonlet.x, z - moonlet.z) < moonlet.r - 0.2;
function hill(x, z, cx, cz, r, s) {
  const t = T.MathUtils.clamp(1 - (Math.hypot(x - cx, z - cz) - r) / s, 0, 1);
  return t * t * (3 - 2 * t);
}
export function ground(x, z) {
  if (satellite(x, z)) return moonlet.y;
  if (jetty(x, z)) return 0.14;
  return 2.46 * hill(x, z, 0, -4, 2.55, 4.3) + 0.7 * hill(x, z, 7.5, -0.6, 2.55, 2.85) + 0.29 * hill(x, z, -6.5, 1.15, 2.55, 2.6);
}
function terrain(root, rng) {
  const faces = [];
  const colors = [0xaac960, 0xa8c95e, 0xb5ce63, 0xa3c35d, 0xb6cf6d, 0xabc960];
  const count = 88;
  const choose = (cs) => cs[Math.floor(rng() * cs.length)];
  let last;
  for (let j = 0; j <= 19; j++) {
    const ring = [];
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      const r = (shore(a) * j) / 19;
      const x = Math.cos(a) * r,
        z = (Math.sin(a) * r) / 1.13;
      ring.push([x, ground(x, z), z]);
    }
    if (last)
      for (let i = 0; i < count; i++) {
        const k = (i + 1) % count;
        faces.push([last[i], ring[k], ring[i], choose(colors)], [last[i], last[k], ring[k], choose(colors)]);
      }
    last = ring;
  }
  for (const [scale, depth, jitter, cs] of [
    [1, -0.53, 0.18, [0x90ac4a, 0x86a748, 0x91aa48]],
    [0.97, -1.1, 0.27, [0xbe8959, 0xd09e63, 0xca9058]],
    [0.93, -2.7, 0.6, [0x986456, 0x875749, 0xb27855, 0x794f4c]],
    [0.76, -4.65, 1, [0x71505a, 0x82585c, 0x674857, 0x76515a]],
    [0.48, -6.75, 1.2, [0x554458, 0x574356, 0x453852]],
    [0.22, -8, 1, [0x423959, 0x57445a, 0x4a3c50]],
    [0, -9, 0, [0x3f3552]],
  ]) {
    const next = last.map(([x, y, z], i) => {
      const a = (tau * i) / count;
      const r = shore(a) * scale;
      return [r * Math.cos(a), depth + rng(-jitter, jitter) + Math.max(0, ground(x, z) + depth) * 0.87, (r * Math.sin(a)) / 1.13];
    });
    for (let i = 0; i < count; i++) {
      const k = (i + 1) % count;
      faces.push([last[i], last[k], next[i], choose(cs)], [last[k], next[k], next[i], choose(cs)]);
    }
    last = next;
  }
  triangles(root, faces);
  for (let i = 0; i < 69; i++) {
    const a = (tau * i) / 69;
    const r = shore(a);
    const x = Math.cos(a) * r,
      z = (Math.sin(a) * r) / 1.13;
    if (x > 2.5 && x < 5.8 && z > 0) continue;
    const s = rng(0.55, 1.52);
    rock(root, choose([0x825557, 0x9e6b59, 0x695057]), x * 0.91, -2.3, z * 0.91, s, rng(1.2, 2.5), s);
    if (rng() < 0.62) {
      const length = rng(1.2, 3.4);
      for (let k = 0; k < length; k += 0.38)
        rock(
          root,
          choose([0x618548, 0x729e49, 0x578446]),
          x * (1 - k * 0.014),
          -0.38 - k,
          z * (1 - k * 0.014),
          0.5 - k * 0.09,
          0.51,
          0.42 - k * 0.08
        );
    }
    if (i % 3 === 0) pole(root, 0x584253, x * 0.65, -5.35, z * 0.65, 0.04, rng(3, 6.3), 1.32, 5);
  }
}

function path(root, rng, coords) {
  const curve = new T.CatmullRomCurve3(coords.map(([x, z]) => new T.Vector3(x, 0, z)));
  const steps = Math.ceil(curve.getLength() / 0.47);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      { x, z } = curve.getPointAt(t),
      v = curve.getTangentAt(t);
    const a = Math.atan2(v.x, v.z);
    for (let k = -1; k <= 1; k++) {
      const d = k * rng(0.39, 0.47);
      const px = x + d * Math.cos(a),
        pz = z - d * Math.sin(a);
      const p = rock(
        root,
        [0xeec388, 0xf5d396, 0xe7b77e][Math.floor(rng() * 3)],
        px,
        ground(px, pz) + 0.032,
        pz,
        rng(0.32, 0.46),
        0.085,
        rng(0.29, 0.43)
      );
      p.rotation.y = a + rng(-0.3, 0.3);
      p.rotation.x = Math.atan((ground(px - v.x * 0.25, pz - v.z * 0.25) - ground(px + v.x * 0.25, pz + v.z * 0.25)) * 2);
    }
  }
}

function tree(root, x, y, z, h, rng, blossom = false) {
  const g = group(root, x, y, z);
  g.scale.setScalar(h);
  pole(g, 0x7d5141, 0, 0.26, 0, 0.068, 0.56, 0.036, 6);
  if (blossom) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 5,
        r = i === 5 ? 0 : 0.21;
      const px = r * Math.cos(a),
        pz = r * Math.sin(a);
      const py = i === 5 ? 0.88 : rng(0.59, 0.74);
      if (i < 5) beam(g, 0x704047, [0, 0.26, 0], [px, py, pz], 0.055);
      rock(g, [0xff8bac, 0xffabb7, 0xf585a8, 0xffc3c6, 0xf7879b, 0xffb4be][i], px, py, pz, 0.293, 0.258, 0.285);
    }
  } else {
    const palette = rng() < 0.55 ? [0x246358, 0x308261, 0x51a363] : [0x195961, 0x29766a, 0x40966d];
    for (let j = 0; j < 3; j++) pole(g, palette[j], 0, 0.43 + 0.19 * j, 0, 0.27 - j * 0.047, 0.48, 0, 8).rotation.y = j;
  }
}

function waterfall(root, scene, rng) {
  const water = 0x4ccbd3;
  const pond = group(root, 3.88, 0.1, 5.4);
  pole(pond, water, 0, 0, 0, 2.16, 0.09, 2.16, 19).scale.z = 1.3;
  for (let i = 0; i < 22; i++) {
    const a = (i * tau) / 22;
    if (Math.abs(Math.cos(a)) < 0.52 && Math.sin(a) > 0) continue;
    rock(
      pond,
      [0x84737a, 0xa8a299, 0xcdc4ab][i % 3],
      Math.cos(a) * 2.07,
      0.05,
      Math.sin(a) * 2.67,
      rng(0.29, 0.61),
      rng(0.18, 0.52),
      rng(0.28, 0.64)
    );
  }
  const seams = [];
  for (let i = 0; i < 16; i++) {
    const x = 2.84 + i * 0.15,
      z = 10.27 - 0.34 * (x - 3);
    const c = [0x5ce1e3, 0x6adddf, 0x51cbd6, 0x79e9e5][i % 4];
    box(root, c, x, 0.08, (5.94 + z) / 2, 0.16, 0.13, z - 5.72);
    box(root, c, x, -4.65, z, 0.16, 9.49, 0.23).rotation.x = -0.025;
    rock(root, 0xdcffef, x, 0.15, z - 0.07, 0.2, rng(0.1, 0.28), 0.22);
    const m = box(scene, 0xc6ffff, x, -rng(0, 9), z + 0.28, 0.059, rng(0.5, 2.3), 0.05);
    seams.push(m);
  }
  // Little rippling highlights.
  for (let i = 0; i < 36; i++) box(root, 0xb9fbf0, rng(2.99, 4.86), 0.16, rng(3.6, 9.1), rng(0.11, 0.53), 0.012, 0.07);
  const spray = group(scene, 3.95, -9.55, 10);
  for (let i = 0; i < 9; i++) rock(spray, 0xe1f7ff, rng(-1.44, 1.44), rng(-0.45, 0.3), rng(-0.5, 0.55), rng(0.54, 1.12));
  return (t) => {
    seams.forEach((m, i) => {
      m.position.y = -0.97 - ((t * 4.9 + i * 7.4) % 7.4);
      m.position.z = 10.27 - 0.34 * (m.position.x - 3) + 0.18 - 0.025 * m.position.y;
    });
    spray.position.y = -9.35 + Math.sin(t * 1.7) * 0.15;
  };
}

export function buildIsland(scene) {
  const root = new T.Group();
  const rng = randomizer(92875);
  terrain(root, rng);
  const flow = waterfall(root, scene, rng);
  for (const p of places) {
    p.y = ground(p.x, p.z);
    const model = at(root, p.model(T), p.x, p.y - 0.02, p.z);
    model.rotation.y = p.angle;
    p.door = [p.x + Math.sin(p.angle) * (p.r + 0.58), p.z + Math.cos(p.angle) * (p.r + 0.58)];
  }
  path(root, rng, [places[0].door, [-0.95, 0.7], [0.18, 3.21], [-0.5, 5.94], [-1.45, 9.3]]);
  path(root, rng, [places[1].door, [-4.4, 4.35], [-2.4, 4.05], [0, 3.4], [2.43, 1.83], [4.54, 1.3], places[2].door]);
  const trees = [
    [-9.1, -2, 3.4],
    [-8.6, -4, 2.2],
    [-7.6, -3.6, 4.7],
    [-5.4, -3, 3.4],
    [-4.2, -4, 4.45],
    [-4, -6, 2.65],
    [-3, -7, 3.45],
    [2.5, -7.1, 3.9],
    [5, -6.7, 3.7],
    [5.4, -4.2, 3.24],
    [7.5, -5, 4.6],
    [9, -4.1, 3.4],
    [9.8, -3.3, 2.6],
    [10, 0.3, 2.6],
    [9.6, 2.9, 3.2],
    [7.8, 5.2, 2],
    [-9.5, 3.55, 3],
    [-8, 5, 3.6],
    [-6.5, 6.62, 2.08],
    [-5.05, 8, 1.6],
    [-2.85, 8.2, 1.94],
    [1, 9.1, 1.58],
    [1.65, 8, 2.16],
    [-3.76, 0.9, 1.8],
  ];
  for (const [x, z, h] of trees) tree(root, x, ground(x, z) - 0.1, z, h, rng);
  for (const [x, z, h] of [
    [-3.9, -1.7, 3.2],
    [3.92, -2.6, 3.54],
    [-8.89, 2.11, 3.35],
    [6.62, 5.64, 2.93],
    [-4.08, 7.69, 2.1],
  ])
    tree(root, x, ground(x, z) - 0.16, z, h, rng, true);
  // Grass tufts, buttercups and tiny coral flowers across the hillside.
  const petals = [0xffed9c, 0xff5a59, 0xfffcdf, 0xff9aae];
  for (let i = 0; i < 172; i++) {
    const x = rng(-11, 11),
      z = rng(-10, 10);
    if (
      !onLand(x, z) ||
      places.some((p) => Math.hypot(p.x - x, p.z - z) < p.r) ||
      (x > 1.6 && x < 6 && z > 2.2) ||
      (z > 1 && z < 5 && Math.abs(x) < 2)
    )
      continue;
    const flower = i % 3;
    for (let j = 0; j < 3; j++) {
      const xx = x + rng(-0.33, 0.33),
        zz = z + rng(-0.32, 0.32),
        y = ground(xx, zz);
      pole(root, 0x619837, xx, y + 0.11, zz, 0.046, 0.29, 0.009, 4).rotation.z = rng(-0.6, 0.6);
      if (flower) rock(root, petals[i % 4], xx, y + 0.265, zz, 0.095, 0.081, 0.095);
    }
  }
  // Wooden fences, lamp posts, a lookout platform and signal flag.
  for (const [x, z, len, angle] of [
    [-8.6, 4.8, 3.1, 0.14],
    [-4.2, 5.6, 2.8, -0.22],
    [1.7, 3.3, 1.65, 0.35],
    [-3.7, -1.1, 2.1, 0.14],
    [5.8, -4.2, 2.6, 1.1],
    [6.6, 4.1, 2.85, 0.34],
  ]) {
    let prev;
    for (let j = 0; j <= 3; j++) {
      const px = x + (Math.cos(angle) * len * j) / 3,
        pz = z + (Math.sin(angle) * len * j) / 3,
        py = ground(px, pz);
      box(root, 0x9b623c, px, py + 0.38, pz, 0.14, 0.86, 0.14);
      if (prev) for (const d of [0.28, 0.64]) beam(root, 0xc78b53, [prev[0], prev[1] + d, prev[2]], [px, py + d, pz], 0.095);
      prev = [px, py, pz];
    }
  }
  const lamps = [];
  const warm = lit(0xffe0a2);
  for (const [x, z] of [
    [-3.35, 3.27],
    [0.59, 0.37],
    [5.24, 2.14],
    [-1.85, 6.9],
    [-7.42, 3.64],
    [8.93, -2.1],
    [2, -6.7],
  ]) {
    const y = ground(x, z);
    pole(root, 0x554250, x, y + 0.69, z, 0.069, 1.5, 0.056);
    pole(root, 0x5b4253, x, y + 1.4, z, 0.228, 0.14, 0.164);
    box(root, warm, x, y + 1.65, z, 0.29, 0.44, 0.29);
    pole(root, 0x55354a, x, y + 1.95, z, 0.3, 0.2, 0, 6);
    lamps.push([x, y + 1.66, z]);
  }
  for (let i = 0; i < 10; i++) box(root, 0xba7950, -1.55, 0.135, 9.25 + i * 0.3, 2.44, 0.16, 0.28);
  for (const x of [-2.61, -0.45]) for (const z of [9.3, 10.61, 11.85]) pole(root, 0x754437, x, -0.41, z, 0.11, 1.9);
  const small = group(root, moonlet.x, moonlet.y, moonlet.z);
  pole(small, 0x9cb958, 0, -0.21, 0, 2.82, 0.43, moonlet.r, 12);
  pole(small, 0x8b6260, 0, -1.31, 0, 1.9, 1.85, 2.79, 12);
  pole(small, 0x56415d, 0, -3.42, 0, 0.11, 2.53, 2, 11);
  tree(small, -0.69, 0, -0.57, 3.4, rng, true);
  tree(small, -1.7, 0, 0.2, 1.82, rng);
  pole(small, 0x7e4733, 1.16, 1.76, -0.62, 0.06, 3.52, 0.045);
  box(small, 0xff5277, 1.77, 3.15, -0.62, 1.24, 0.67, 0.046);
  const world = bake(root);
  scene.add(world);
  return { world, flow, lamps };
}
