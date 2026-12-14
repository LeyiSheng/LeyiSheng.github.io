import * as T from "./three.module.min.js";
import { beam, box, group, lit, part, pole, randomizer, rock, tau, triangles } from "./kit.js";

const brass = 0xe9aa51,
  teal = 0x245364,
  wood = 0x955133,
  cream = 0xffedc8;

function picnic(root, ground, obstacles, lamps, paving) {
  const x = -7.08,
    z = -7.29,
    y = ground(x, z) + 0.044;
  const rug = group(root, x, y, z);
  box(rug, cream, 0, -0.025, 0, 2.12, 0.05, 1.52);
  for (let i = -3; i <= 3; i++) box(rug, 0xe45152, i * 0.32, 0, 0, 0.135, 0.012, 1.52);
  for (const side of [-1, 1]) {
    paving.push([x + side * 0.53, z]);
    box(rug, 0xc6404e, 0, 0.006, side * 0.675, 2.12, 0.012, 0.04);
    for (let i = -6; i <= 6; i++) box(rug, cream, 0.16 * i, -0.02, side * 0.8, 0.064, 0.025, 0.105);
  }

  // Curved wicker handle, two apples and a loaf of bread.
  const basket = group(rug, -0.57, 0, 0.26);
  basket.rotation.y = -0.28;
  pole(basket, 0xc78342, 0, 0.168, 0, 0.3, 0.334, 0.39).scale.z = 0.78;
  for (const h of [0.08, 0.21, 0.33]) pole(basket, brass, 0, h, 0, 0.331 + h * 0.26, 0.045).scale.z = 0.78;
  part(basket, new T.TorusGeometry(0.33, 0.033, 5, 9, Math.PI), wood, 0, 0.34, 0);
  rock(basket, 0xd72b3a, -0.15, 0.39, -0.065, 0.131);
  rock(basket, 0x98bd4f, 0.09, 0.385, -0.075, 0.137);
  rock(basket, 0xffc064, 0, 0.382, 0.13, 0.265, 0.12, 0.105);
  obstacles.push({ x: x - 0.57, z: z + 0.26, r: 0.36, top: y + 0.7 });

  const book = group(rug, 0.46, 0.018, -0.26);
  book.rotation.y = 0.26;
  box(book, teal, 0, 0, 0, 0.73, 0.035, 0.51);
  for (const s of [1, -1]) {
    box(book, 0xfff5d6, s * 0.166, 0.053, 0, 0.327, 0.077, 0.456).rotation.z = s * 0.097;
    for (let i = -1; i <= 1; i++) box(book, 0x967d6b, s * 0.166, 0.093, i * 0.061, 0.186, 0.008, 0.016).rotation.z = s * 0.097;
  }
  box(book, 0xdf4564, -0.04, 0.083, -0.2, 0.051, 0.01, 0.256);
  pole(rug, teal, 0.56, 0.127, 0.34, 0.124, 0.25, 0.147);
  pole(rug, 0x603d30, 0.56, 0.254, 0.34, 0.122, 0.01);
  part(rug, new T.TorusGeometry(0.069, 0.026, 4, 8), teal, 0.703, 0.13, 0.34);

  // Hang the lights high enough to walk under the middle of the sagging cable.
  const warm = [lit(0xffba65), lit(0xffefaf)];
  let prev;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      px = x + 3.04 * (t - 0.5),
      pz = z + 1,
      py = 3.03 - 1.74 * t * (1 - t);
    const point = [px, py, pz];
    if (prev) beam(root, 0x503744, prev, point, 0.024);
    prev = point;
    if (i === 0 || i === 8) {
      const base = ground(px, pz);
      pole(root, wood, px, (base + py) / 2, pz, 0.082, py - base + 0.22, 0.057, 6);
      pole(root, brass, px, py + 0.1, pz, 0.104, 0.08);
      obstacles.push({ x: px, z: pz, r: 0.095, top: py + 0.14 });
    } else {
      pole(root, wood, px, py - 0.045, pz, 0.047, 0.097, 0.025, 5);
      rock(root, warm[i % 2], px, py - 0.179, pz, 0.103, 0.132, 0.103);
      if (i === 2 || i === 6) lamps.push([px, py - 0.179, pz]);
    }
  }
}

function telescope(root, ground, obstacles, paving) {
  const x = 7.18,
    z = -6.94,
    y = ground(x, z);
  paving.push([x, z]);
  for (let i = 0; i < 3; i++) {
    const a = 0.31 + (i * tau) / 3,
      px = x + Math.cos(a) * 0.58,
      pz = z + Math.sin(a) * 0.58;
    const base = ground(px, pz);
    beam(root, wood, [px, base, pz], [x, y + 1.28, z], 0.09);
    pole(root, teal, px, base + 0.056, pz, 0.091, 0.17, 0.069, 6);
  }
  pole(root, teal, x, y + 1.19, z, 0.196, 0.17, 0.138);
  pole(root, brass, x, y + 1.36, z, 0.102, 0.245);
  const tube = group(root, x, y + 1.58, z);
  tube.rotation.set(-1.03, 0.79, 0, "YXZ");
  pole(tube, cream, 0, 0.13, 0, 0.153, 1.16, 0.231, 12);
  pole(tube, teal, 0, -0.548, 0, 0.096, 0.268);
  pole(tube, teal, 0, 0.763, 0, 0.249, 0.186, 0.257, 12);
  for (const [h, r] of [
    [-0.651, 0.122],
    [-0.422, 0.176],
    [0, 0.203],
    [0.672, 0.254],
    [0.864, 0.269],
  ])
    pole(tube, brass, 0, h, 0, r, 0.071, r, 12);
  pole(tube, 0x357da5, 0, 0.905, 0, 0.221, 0.019, 0.221, 12);
  rock(tube, lit(0xb8f4ff), 0.067, 0.914, 0.071, 0.06, 0.012, 0.043);
  obstacles.push({ x, z, r: 0.544, top: y + 2.29 });
}

// Sample each stone at the rim as well as the centre so the path hugs both sides of the ridge.
function trail(root, ground, paving) {
  const rng = randomizer(8261);
  const waypoints = [
    [-9.67, -5.38],
    [-8.12, -5.45],
    [-6.59, -5.66],
    [-5.43, -5.32],
    [-4.94, -6.4],
    [-4.68, -7.42],
    [-3.19, -8.34],
    [-1.4, -7.86],
    [0, -7.49],
    [1.11, -7.87],
    [2.99, -8.33],
    [4.1, -8.07],
    [5.78, -7.69],
    [6.16, -6.42],
    [6.27, -5.54],
  ];
  const curve = new T.CatmullRomCurve3(waypoints.map(([x, z]) => new T.Vector3(x, 0, z)));
  const faces = [];
  for (const { x, z } of curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.64))) {
    paving.push([x, z]);
    const color = [0xffdc9f, 0xf2bf86, 0xe6b78a][Math.floor(rng(0, 3))];
    const peak = [x, ground(x, z) + 0.097, z];
    const rim = [];
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7 + rng(-0.19, 0.19),
        r = rng(0.238, 0.315);
      const px = x + r * Math.cos(a),
        pz = z + r * Math.sin(a);
      rim.push([px, ground(px, pz) + 0.057, pz]);
    }
    for (let i = 0; i < rim.length; i++) {
      const a = rim[i],
        b = rim[(i + 1) % rim.length];
      const bottomA = [a[0], a[1] - 0.146, a[2]],
        bottomB = [b[0], b[1] - 0.146, b[2]];
      faces.push([peak, b, a, color], [a, b, bottomA, 0xb58163], [b, bottomB, bottomA, 0xb58163]);
    }
  }

  // Tall lupines mark the bends without obscuring the line of the trail.
  for (const [cx, cz] of [
    [-8.65, -7.13],
    [-5.62, -8.24],
    [-2.38, -9.16],
    [0.68, -9.08],
    [4.05, -7.11],
    [7.97, -6.46],
  ]) {
    for (let i = 0; i < 5; i++) {
      const x = cx + 0.18 * (i - 2),
        z = cz + rng(-0.19, 0.19),
        y = ground(x, z) - 0.07;
      const h = rng(0.47, 0.81);
      for (let k = 0; k < 5; k++) {
        const a = (tau * k) / 5,
          dx = Math.cos(a),
          dz = Math.sin(a);
        faces.push([
          [x + dz * 0.055, y, z - dx * 0.055],
          [x + dx * 0.23, y + h * 0.61, z + dz * 0.23],
          [x - dz * 0.055, y, z + dx * 0.055],
          k % 2 ? 0x387e5e : 0x65ad58,
        ]);
      }
      pole(root, 0x438252, x, y + h * 0.35, z, 0.02, h * 0.74, 0.016, 3);
      pole(root, i % 2 ? 0x926dda : 0xf57ab3, x, y + h * 0.747, z, 0.074, h * 0.34, 0.05, 5);
      pole(root, i % 2 ? 0xc5a4ff : 0xffb0ca, x, y + h * 0.98, z, 0.059, h * 0.214, 0, 5);
    }
  }
  triangles(root, faces);
}

export function northGarden(root, ground, obstacles, lamps, paving) {
  picnic(root, ground, obstacles, lamps, paving);
  telescope(root, ground, obstacles, paving);
  trail(root, ground, paving);
}
