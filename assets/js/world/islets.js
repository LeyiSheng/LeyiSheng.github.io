import * as T from "./three.module.min.js";
import { at, bake, beam, box, group, lit, pole, randomizer, rock, tau, triangles } from "./kit.js";

// Each miniature is designed with +Z facing the lookout. Use the same transform for
// its scenery, touchdown point and collision footprints.
function islet(name, x, y, z, r) {
  const angle = Math.atan2(-1.55 - x, 11.8 - z);
  return { name, x, y, z, r, angle, landing: [x + Math.sin(angle), z + Math.cos(angle)] };
}

export const islets = [islet("Tulip Mill", -10, 0.6, 21, 3.6), islet("Sakura Rest", 9, 1.3, 22, 3.6), islet("Prism Reef", 16, 2.2, -12, 3.45)];

function crag(base, r, rng, crystal) {
  const faces = [];
  const ring = (radius, y, roughness) =>
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * tau) / 16;
      const d = r * radius * rng(1.02, 1.065);
      return [d * Math.cos(a), y + rng(-roughness, roughness), d * Math.sin(a)];
    });
  let edge = ring(1, 0, 0);
  for (const [scale, y, rough, palette] of [
    [0.985, -0.4, 0.09, crystal ? [0x427e91, 0x34697b] : [0x78a946, 0x86b351]],
    [0.91, -1, 0.2, crystal ? [0x455b8d, 0x485884] : [0xc98c60, 0xae7558]],
    [0.7, -2.3, 0.4, [0x975f59, 0x715468, 0x755167, 0x875964]],
    [0.42, -3.2, 0.36, [0x544660, 0x654e62, 0x58465d]],
    [0.085, -4.6, 0.24, [0x423957, 0x504369]],
  ]) {
    const next = ring(scale, y, rough);
    const paint = () => palette[Math.floor(rng() * palette.length)];
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16;
      if (scale === 0.985) faces.push([[0, 0, 0], edge[j], edge[i], crystal ? [0x5ca8a3, 0x58ada3][i % 2] : [0xaac962, 0xafd166][i % 2]]);
      faces.push([edge[i], edge[j], next[i], paint()], [edge[j], next[j], next[i], paint()]);
    }
    edge = next;
  }
  for (let i = 0; i < 16; i++) faces.push([edge[i], edge[(i + 1) % 16], [0, -4.98, 0], 0x423957]);
  triangles(base, faces);
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    pole(base, crystal ? 0x456fa3 : 0x715269, 0.72 * x, -2.12, 0.72 * z, 0.045, rng(2.2, 3.8), rng(0.42, 0.85), 5);
    if (!crystal)
      for (let j = 0; j < rng(2, 5); j++) {
        const f = 1.03 - 0.033 * j;
        rock(base, j % 2 ? 0x55804a : 0x699644, x * f, -0.37 - j * 0.33, z * f, 0.32 - 0.036 * j, 0.37, 0.29 - 0.035 * j);
      }
  }
}

function mill({ base, obstacle, plant, rng }, scene) {
  const wood = 0x784538,
    red = 0xd74733,
    wheat = 0xffeeb9,
    amber = 0xffb444;
  const windowLight = lit(0xffdf81);
  const tower = group(base, 0, 0, -1.27);
  obstacle(0, -1.27, 1.12, 6.05);
  pole(tower, wood, 0, 0.19, 0, 1.13, 0.38, 1.08, 12);
  pole(tower, wheat, 0, 2.13, 0, 1.08, 3.64, 0.79, 12);
  for (const [y, r] of [
    [0.42, 1.1],
    [2.21, 0.976],
    [3.94, 0.91],
  ])
    pole(tower, wood, 0, y, 0, r, 0.102, r, 12);
  pole(tower, red, 0, 4.09, 0, 1.13, 0.2, 1.14, 12);
  pole(tower, 0xff6948, 0, 4.57, 0, 1.14, 0.82, 0.32, 12);
  pole(tower, red, 0, 5.08, 0, 0.33, 0.28, 0.05, 12);
  rock(tower, amber, 0, 5.27, 0, 0.105);
  for (let i = 0; i < 8; i++) {
    const face = group(tower);
    face.rotation.y = (tau * i) / 8;
    box(face, wood, 0, 2.83, 0.874, 0.405, 0.68, 0.095);
    box(face, windowLight, 0, 2.83, 0.932, 0.298, 0.54, 0.035);
    box(face, wood, 0, 2.83, 0.967, 0.035, 0.54, 0.035);
    box(face, wood, 0, 2.83, 0.967, 0.31, 0.035, 0.035);
    if (!i) continue;
    box(face, wood, 0, 1.39, 1, 0.49, 0.735, 0.104);
    box(face, windowLight, 0, 1.39, 1.063, 0.38, 0.6, 0.04);
    box(face, red, 0, 1, 1.095, 0.63, 0.12, 0.205);
  }
  box(tower, wood, 0, 0.84, 1.057, 0.94, 1.68, 0.13);
  box(tower, 0x27727a, 0, 0.78, 1.135, 0.72, 1.56, 0.062);
  box(tower, windowLight, 0, 1.2, 1.175, 0.43, 0.35, 0.03);
  rock(tower, amber, 0.21, 0.68, 1.205, 0.065);
  const vanes = new T.Group();
  for (let i = 0; i < 4; i++) {
    const sail = group(vanes);
    sail.rotation.z = (i * Math.PI) / 2;
    box(sail, wood, 0, 0.955, 0, 0.1, 1.98, 0.125);
    box(sail, wheat, 0.236, 1.232, 0, 0.41, 1.39, 0.058);
    box(sail, red, 0.236, 1.808, 0, 0.42, 0.18, 0.075);
    for (let k = 0; k < 6; k++) box(sail, wood, 0.23, 0.55 + 0.275 * k, 0, 0.49, 0.033, 0.083);
    box(sail, wood, 0.45, 1.235, 0, 0.046, 1.41, 0.083);
  }
  for (const [color, r, z] of [
    [wood, 0.269, 0],
    [amber, 0.182, 0.16],
    [red, 0.095, 0.32],
  ])
    pole(vanes, color, 0, 0, z, r, 0.33, r, 10).rotation.x = Math.PI / 2;
  const axle = at(scene, bake(vanes), ...tower.localToWorld(new T.Vector3(0, 4.01, 1.36)).toArray());
  axle.rotation.y = base.rotation.y;
  // Keep the swept circle above the walkable path.
  plant(-2.2, -1.48, 2.76);
  plant(2.58, -0.67, 2.12);
  const flowers = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const c = [0xf34265, 0xffb428, 0xfff2d8, 0xff7547, 0xff5291][row];
      for (let n = 0; n < 7; n++) {
        const x = side * (0.79 + row * 0.48 + rng(-0.04, 0.04));
        const z = 0.16 + n * 0.46 + rng(-0.06, 0.06);
        if (Math.hypot(x, z) > 3.39) continue;
        const y = rng(0.26, 0.52);
        flowers.push(
          [[x - 0.037, 0, z], [x + 0.037, 0, z], [x, y, z], 0x387352],
          [[x - 0.042, 0.04, z], [x + 0.062, 0.09, z], [x + 0.21 * side, 0.33, z + 0.046], 0x4d9851]
        );
        pole(base, c, x, y, z, 0.066, 0.217, 0.133, 5);
      }
    }
  }
  triangles(base, flowers);
  return (t) => {
    axle.rotation.z = 0.62 + t * 0.47;
  };
}

function pavilion({ base, obstacle, plant, rng }) {
  const vermilion = 0xe34c32,
    eaves = 0x254264,
    gold = 0xf9b53e,
    lantern = lit(0xffb044);
  const hall = group(base, 0, 0, -1.18);
  pole(hall, 0x804741, 0, 0.116, 0, 1.34, 0.232, 1.34, 8);
  pole(hall, 0xffbc79, 0, 0.25, 0, 1.39, 0.09, 1.39, 8);
  obstacle(0, -1.18, 1.32, 4.94);
  for (let i = 0; i < 6; i++) {
    const column = group(hall);
    column.rotation.y = ((i + 0.5) * tau) / 6;
    pole(column, vermilion, 0, 1.26, 1.117, 0.105, 1.99);
    for (const y of [0.44, 2.064]) pole(column, gold, 0, y, 1.117, 0.136, 0.104);
    const light = group(column, 0, 1.77, 1.57);
    pole(light, lantern, 0, 0, 0, 0.167, 0.312, 0.167, 10);
    for (const y of [-0.166, 0.166]) pole(light, 0x8b3b2d, 0, y, 0, 0.124, 0.06);
    pole(light, vermilion, 0, -0.273, 0, 0.045, 0.16, 0.015);
    const rail = group(hall);
    rail.rotation.y = (i * tau) / 6;
    box(rail, vermilion, 0, 2.226, 0.976, 1.41, 0.222, 0.26);
    if (i) {
      box(rail, vermilion, 0, 0.73, 0.976, 1.16, 0.105, 0.126);
      for (let j = -2; j <= 2; j++) box(rail, vermilion, 0.17 * j, 0.49, 0.976, 0.057, 0.41, 0.067);
    }
  }
  // Broad overhangs with six curled corners and gold ridge ornaments.
  function roof(y, size) {
    const cap = group(hall, 0, y, 0);
    cap.scale.setScalar(size);
    const eave = (i, d, h) => [d * Math.sin(((i + 0.5) * tau) / 6), h, d * Math.cos(((i + 0.5) * tau) / 6)];
    const facets = [];
    for (let i = 0; i < 6; i++) {
      const a = eave(i, 2.06, 0.305),
        b = eave(i + 1, 2.06, 0.305),
        m = eave(i + 0.5, 1.58, -0.058);
      const p = eave(i, 0.95, 0.47),
        q = eave(i + 1, 0.95, 0.47),
        tip = [0, 1.24, 0];
      facets.push([a, m, p, 0x375984], [m, q, p, eaves], [m, b, q, 0x395581], [p, q, tip, 0x203658]);
      beam(cap, vermilion, a, m, 0.108);
      beam(cap, vermilion, m, b, 0.108);
      beam(cap, 0x4e7c96, a, p, 0.09);
      beam(cap, 0x4e7c96, p, tip, 0.09);
      rock(cap, gold, ...a, 0.105);
    }
    triangles(cap, facets);
  }
  roof(2.32, 1);
  pole(hall, vermilion, 0, 3.24, 0, 0.591, 0.57);
  roof(3.49, 0.694);
  pole(hall, gold, 0, 4.494, 0, 0.135, 0.85, 0.02);
  rock(hall, gold, 0, 4.425, 0, 0.205);
  plant(-2.5, 0.5, 3.66, true);
  plant(2.34, 1.31, 2.98, true);
  plant(2.56, -1.3, 3.28, true);
  for (const s of [-1, 1]) {
    const light = group(base, s * 1.21, 0, 2.41);
    pole(light, 0x65556b, 0, 0.32, 0, 0.152, 0.64, 0.102, 6);
    pole(light, 0x55475a, 0, 0.677, 0, 0.277, 0.087, 0.234, 6);
    pole(light, lantern, 0, 0.86, 0, 0.158, 0.32, 0.158, 6);
    pole(light, eaves, 0, 1.135, 0, 0.34, 0.232, 0.068, 6);
    rock(light, gold, 0, 1.25, 0, 0.079);
    obstacle(s * 1.21, 2.41, 0.22, 1.34);
  }
  const petals = [];
  for (let n = 0; n < 122; n++) {
    const x = rng(-3.26, 3.26),
      z = rng(-1.73, 3.29);
    if (Math.hypot(x, z) > 3.47) continue;
    const r = rng(0.034, 0.108);
    petals.push([[x - r, 0.012, z], [x, 0.012, z + r], [x + r, 0.012, z - r], n % 2 ? 0xff9ab6 : 0xffd4d3]);
  }
  triangles(base, petals);
}

function reef({ base, obstacle, plant, rng }) {
  const facets = [];
  const blues = [0x32dce1, 0x189dbd, 0x4059b8, 0x4349ac, 0x557af5, 0x50c6ff];
  const light = [0xc6ffff, 0x73fafd, 0x6bbfff, 0x8b94ff, 0x71dfff, 0xe8ffff];
  function shard(x, z, h, r, tilt) {
    const point = (i, y, scale) => [x + y * tilt + Math.sin((i * tau) / 6) * r * scale, y, z + Math.cos((i * tau) / 6) * r * scale];
    for (let i = 0; i < 6; i++) {
      const p = point(i, -0.08, 0.67),
        q = point(i + 1, -0.08, 0.67);
      const a = point(i, h * 0.72, 1),
        b = point(i + 1, h * 0.72, 1);
      facets.push([p, q, a, blues[(i + 1) % 6]], [a, q, b, blues[i]], [a, b, point(0, h, 0), light[i]]);
    }
    obstacle(x + h * tilt * 0.36, z, r + h * Math.abs(tilt) * 0.36, h);
  }
  shard(-0.39, -1.72, 5.21, 0.8, -0.07);
  shard(0.8, -1.62, 3.63, 0.61, 0.24);
  shard(-1.47, -1.36, 2.81, 0.52, -0.36);
  shard(0.18, -0.785, 2.15, 0.43, 0.15);
  shard(-2.35, 1.22, 1.76, 0.363, -0.28);
  shard(-1.94, 1.53, 1.13, 0.234, 0.19);
  shard(1.88, 1.4, 2.16, 0.454, 0.23);
  shard(2.44, 0.95, 1.08, 0.34, 0.37);
  triangles(base, facets).material = Object.assign(lit(0xffffff), { vertexColors: true });
  plant(2.47, -0.36, 2.44);
  plant(-2.66, -0.47, 1.74);
  const glow = lit(0x70fbff);
  for (let i = 0; i < 26; i++) {
    const a = (i * tau) / 26,
      x = 3.08 * Math.cos(a),
      z = 3.08 * Math.sin(a);
    if (Math.abs(x) < 1.1 && z > 0) continue;
    obstacle(x, z, 0.36, 0.52);
    rock(base, i % 3 ? 0x65719d : 0x5a5784, x, 0.034, z, 0.36, rng(0.184, 0.49), 0.31);
    rock(base, glow, 0.893 * x, 0.095, 0.893 * z, 0.13, rng(0.098, 0.26), 0.123);
  }
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    pole(base, i % 2 ? glow : 0x418db8, 2.12 * Math.sin(a), -2.7, 2.12 * Math.cos(a), 0.01, rng(2.5, 4.24), 0.309, 6);
  }
}

export function buildIslets(root, scene, tree, obstacles) {
  function prepare(isle, seed) {
    const rng = randomizer(seed);
    const base = group(root, isle.x, isle.y, isle.z);
    base.rotation.y = isle.angle;
    crag(base, isle.r, rng, isle === islets[2]);
    function obstacle(x, z, r, h) {
      const p = base.localToWorld(new T.Vector3(x, h, z));
      obstacles.push({ x: p.x, z: p.z, r, top: p.y });
    }
    function plant(x, z, h, blossom = false) {
      tree(base, x, -0.037, z, h, rng, blossom);
      obstacle(x, z, h * 0.081, h * (blossom ? 1.14 : 1.05));
    }
    return { base, obstacle, plant, rng };
  }
  const rotate = mill(prepare(islets[0], 3123), scene);
  pavilion(prepare(islets[1], 7254));
  reef(prepare(islets[2], 9127));
  return rotate;
}
