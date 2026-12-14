import { randomizer, tau, triangles } from "./kit.js";

// Plant drifts of related colors rather than uniformly speckling the grass.
const cream = 0xfffce8,
  gold = 0xffc62f,
  coral = 0xff5370,
  rose = 0xff91bd,
  lilac = 0xbe92ff,
  blue = 0x779aff;
const sunshine = [cream, gold, gold, cream];
const cosmos = [rose, coral, coral, cream];
const asters = [lilac, blue, cream, blue];
// Center, horizontal and vertical spread, number of blooms, palette.
const beds = [
  // The fork in the road, the observatory path and the cottage window.
  [-2.55, 2.48, 1.42, 0.8, 16, cosmos],
  [-2.48, 1.04, 0.82, 0.86, 9, sunshine],
  [-3.55, -0.52, 0.66, 0.88, 8, asters],
  [0.89, 0.29, 0.88, 1.35, 14, sunshine],
  [1.84, -1.62, 1.3, 0.78, 12, cosmos],
  [3.55, -0.6, 1.7, 0.86, 16, asters],
  [5.27, -2, 0.69, 1.23, 9, sunshine],
  [-6.57, 4.16, 1.32, 0.67, 10, sunshine],
  // The two banks of the stream and the lighthouse fence.
  [0.99, 5.42, 0.6, 1.57, 12, asters],
  [0.24, 7.98, 0.69, 1.36, 10, cosmos],
  [1.92, 9.12, 0.65, 0.62, 6, sunshine],
  [6.04, 7.12, 0.84, 0.83, 8, cosmos],
  [7.68, 4.67, 1.32, 0.76, 12, sunshine],
  [6.7, 3.13, 0.85, 0.8, 8, asters],
  [9.1, 1.22, 1.29, 0.68, 10, cosmos],
  // Border the jetty, then follow the rim through the pines.
  [-2.92, 5.96, 1.31, 0.82, 12, sunshine],
  [-3.65, 8.88, 1.43, 0.62, 12, asters],
  [-5.85, 7.29, 0.79, 1.02, 8, cosmos],
  [-7.92, 5.76, 1.52, 0.74, 11, asters],
  [-9.9, 3.09, 0.78, 1.32, 9, cosmos],
  [-10.16, -0.98, 0.87, 1.46, 9, sunshine],
  [-6.61, -4.88, 1.68, 0.98, 12, asters],
  [-3.8, -7.67, 1.2, 0.87, 9, cosmos],
  [0.38, -7.77, 2.11, 0.94, 14, sunshine],
  [4.05, -5.85, 1.1, 1.58, 11, cosmos],
  [8.26, -3.58, 1.32, 0.84, 10, asters],
];

export function garden(root, { ground, onLand, places, stars, paving, trees, lamps }) {
  const rng = randomizer(66281);
  const faces = [];
  const foliage = [0x33835c, 0x57a74a, 0x89bd3a, 0x2d9568, 0x508f3c];
  const pick = (colors) => colors[Math.floor(rng() * colors.length)];
  const occupied = [
    ...places.map((p) => [p.x, p.z, p.r + 0.22]),
    ...stars.map(([x, z]) => [x, z, 0.86]),
    ...paving.map(([x, z]) => [x, z, 0.92]),
    ...trees.map(([x, z, h]) => [x, z, 0.16 * h]),
    ...lamps.map(([x, , z]) => [x, z, 0.25]),
    [-0.7, 4.8, 0.94],
  ];
  function meadow(x, z) {
    if (!onLand(x, z) || (z > 8.85 && x > -2.94 && x < -0.1)) return false;
    if (Math.hypot(x - 3.88, (z - 5.4) / 1.3) < 2.46 || (z > 5.4 && x > 2.47 && x < 5.5)) return false;
    return !occupied.some(([px, pz, r]) => (x - px) ** 2 + (z - pz) ** 2 < r * r);
  }

  // Each fan uses one tapered triangle per blade; use the same geometry for reeds.
  function fan(x, y, z, h, spread, n) {
    const phase = rng(0, tau);
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const length = rng(0.5, 1) * spread,
        width = rng(0.035, 0.08);
      faces.push([
        [x - dz * width, y, z + dx * width],
        [x + dx * length, y + h * rng(0.57, 1.25), z + dz * length],
        [x + dz * width, y, z - dx * width],
        pick(foliage),
      ]);
    }
  }

  // Five slightly cupped petals tilted towards the sky, with a raised pollen disk.
  function bloom(x, y, z, r, color, tilt) {
    const phase = rng(0, tau),
      c = Math.cos(tilt),
      s = Math.sin(tilt);
    const at = (a, d, h) => {
      const v = d * Math.sin(a);
      return [x + r * d * Math.cos(a), y + r * (h * c - v * s), z + r * (h * s + v * c)];
    };
    const center = at(0, 0, 0.37);
    for (let i = 0; i < 5; i++) {
      const a = phase + (i * tau) / 5;
      const base = at(a, 0.1, 0),
        left = at(a - 0.57, 0.68, 0.09),
        right = at(a + 0.57, 0.68, 0.09);
      const tipL = at(a - 0.26, 1, 0.27),
        tipR = at(a + 0.26, 1, 0.27);
      faces.push([base, right, left, color], [left, right, tipL, color], [right, tipR, tipL, color]);
      faces.push([center, at(a + tau / 5, 0.38, 0.09), at(a, 0.38, 0.09), color === gold ? 0xf58222 : 0xffc231]);
    }
  }
  function stem(x, y, z, top) {
    // Two crossed strips keep stems visible when the camera turns sideways.
    for (const [dx, dz] of [
      [0.027, 0],
      [0, 0.027],
    ]) {
      const left = [x - dx, y, z - dz],
        right = [x + dx, y, z + dz];
      const a = [x - dx * 0.55, top, z - dz * 0.55],
        b = [x + dx * 0.55, top, z + dz * 0.55];
      faces.push([left, right, b, 0x448447], [left, b, a, 0x448447]);
    }
  }
  for (const [cx, cz, rx, rz, count, palette] of beds) {
    const phase = rng(0, tau);
    for (let i = 0; i < count; i++) {
      const a = phase + 2.4 * i,
        d = Math.sqrt(i / count);
      const x = cx + rx * Math.cos(a) * d + rng(-0.08, 0.08),
        z = cz + rz * Math.sin(a) * d + rng(-0.08, 0.08);
      if (!meadow(x, z)) continue;
      const y = ground(x, z) - 0.08,
        r = rng(0.148, 0.23),
        top = y + rng(0.34, 0.57);
      fan(x, y, z, 0.33, 0.3, 5);
      stem(x, y, z, top);
      bloom(x, top, z, r, pick(palette), rng(-0.23, 0.89));
    }
  }
  for (let i = 0; i < 720; i++) {
    const x = rng(-11.7, 11.7),
      z = rng(-10, 10);
    if (meadow(x, z)) fan(x, ground(x, z) - 0.064, z, rng(0.17, 0.36), rng(0.13, 0.26), 4);
  }

  // Groups of cattails and notched lily pads along the quiet side of the pond.
  for (const [x, z] of [
    [1.88, 4.42],
    [2.1, 7.14],
    [5.83, 4.36],
    [5.5, 6.94],
    [2.61, 8.45],
    [5.27, 8.04],
  ]) {
    for (let i = 0; i < 3; i++) {
      const px = x + rng(-0.17, 0.17),
        pz = z + rng(-0.17, 0.17),
        top = rng(0.52, 0.84);
      fan(px, -0.02, pz, 0.59, 0.33, 7);
      stem(px, 0, pz, top);
      const tip = [px, top + 0.23, pz],
        base = [px, top, pz];
      const ring = (a) => [px + 0.055 * Math.cos(a), top + 0.11, pz + 0.055 * Math.sin(a)];
      for (let j = 0; j < 4; j++) {
        const a = ring((j * tau) / 4),
          b = ring(((j + 1) * tau) / 4);
        faces.push([tip, b, a, 0xc7753c], [base, a, b, 0x914427]);
      }
    }
  }
  for (const [x, z, r] of [
    [2.67, 5.65, 0.36],
    [2.87, 5.04, 0.23],
    [5.14, 5.09, 0.34],
    [4.85, 4.58, 0.22],
    [3.68, 3.49, 0.26],
  ]) {
    const phase = rng(0, tau);
    const rim = (i) => [x + r * Math.cos(phase + 0.7 * i), 0.18, z + r * Math.sin(phase + 0.7 * i)];
    for (let i = 0; i < 8; i++) faces.push([[x, 0.18, z], rim(i + 1), rim(i), 0x43ae78]);
    if (r > 0.3) bloom(x, 0.19, z, 0.22, rose, 0.12);
  }
  triangles(root, faces);
}
