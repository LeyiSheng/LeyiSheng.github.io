// Local +Z is the entrance. Share primitives so the island can batch each finish.
function builder(T, name) {
  const root = new T.Group();
  root.name = name;
  const cube = new T.BoxGeometry();
  const materials = new Map();
  function put(parent, geometry, finish, x, y, z) {
    if (!materials.has(finish)) {
      const glow = finish === "glass" || finish === "flame";
      const color = glow ? (finish === "glass" ? 0xffb041 : 0xfff5bb) : finish;
      const material = new T.MeshStandardMaterial({ color, flatShading: true });
      if (glow) {
        material.emissive.set(color);
        material.emissiveIntensity = 1.2;
      }
      materials.set(finish, material);
    }
    const mesh = new T.Mesh(geometry, materials.get(finish));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(parent, color, x, y, z, w, h, d) {
    const mesh = put(parent, cube, color, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  function cylinder(parent, color, x, y, z, top, base, h, n = 16) {
    return put(parent, new T.CylinderGeometry(top, base, h, n), color, x, y, z);
  }
  function frame(parent, x, y, z, yaw = 0) {
    const f = new T.Group();
    f.position.set(x, y, z);
    f.rotation.y = yaw;
    parent.add(f);
    return f;
  }
  return { root, put, box, cylinder, frame };
}

const cream = 0xffebc9,
  oak = 0x864026,
  timber = 0x512932,
  brass = 0xffb539;
const copper = 0xb55727,
  teal = 0x187175,
  slate = 0x243451,
  red = 0xe44332,
  stone = 0x938581;

export function workshop(T) {
  const { root, put, box, cylinder, frame } = builder(T, "Clockwork cottage");
  box(root, stone, 0, 0.15, 0, 3.56, 0.3, 2.83);
  box(root, cream, 0, 1.08, 0, 3.44, 1.7, 2.74);
  const pediment = new T.Shape();
  pediment.moveTo(-1.72, 1.91);
  pediment.lineTo(0, 3.91);
  pediment.lineTo(1.72, 1.91);
  put(root, new T.ExtrudeGeometry(pediment, { depth: 2.74, bevelEnabled: false }), cream, 0, 0, -1.37);

  // Stagger the courses, overlapping like scales. Each eave has a dark timber underside.
  const tiles = [0xd8372e, 0xf45f38, 0xc32c2d, 0xef462a, 0xe94a32];
  for (const sign of [-1, 1]) {
    const slope = frame(root, 0, 3.94, 0);
    slope.rotation.z = -sign * Math.atan2(2.2, 2);
    const length = Math.hypot(2.2, 2);
    box(slope, timber, (sign * length) / 2, -0.05, 0, length, 0.16, 3.29);
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? 0.17 : 0;
      for (let i = 0; i < (offset ? 11 : 10); i++) {
        const left = Math.max(-1.7, -1.7 + i * 0.34 - offset);
        const right = Math.min(1.7, -1.7 + (i + 1) * 0.34 - offset);
        const tile = box(
          slope,
          tiles[(i * i + 3 * row + i * row) % 5],
          (sign * (row + 0.5) * length) / 8,
          0.067,
          (left + right) / 2,
          0.392,
          0.072,
          right - left - 0.008
        );
        tile.rotation.z = sign * 0.135;
      }
    }
    for (const z of [-1.645, 1.645]) {
      box(slope, oak, (sign * length) / 2, -0.061, z, length + 0.035, 0.172, 0.102);
    }
    for (let k = -2; k <= 2; k++) box(root, timber, sign * 1.8, 1.72, k * 0.58, 0.31, 0.14, 0.11);
  }
  for (let i = 0; i < 10; i++) {
    const cap = cylinder(root, tiles[i % 2], 0, 3.978, -1.53 + i * 0.34, 0.158, 0.14, 0.339, 8);
    cap.rotation.x = Math.PI / 2;
  }
  // Banded brick flue with a hollow, overhanging rim.
  const flue = frame(root, -1.06, 0, -0.76);
  box(flue, 0xc46b4a, 0, 3.19, 0, 0.51, 1.69, 0.52);
  for (const y of [3.41, 3.96]) box(flue, timber, 0, y, 0, 0.55, 0.09, 0.56);
  box(flue, 0xe39b62, 0, 4.09, 0, 0.67, 0.16, 0.66);
  box(flue, slate, 0, 4.174, 0, 0.44, 0.01, 0.43);
  for (let i = 0; i < 4; i++) box(flue, copper, i % 2 ? 0.11 : -0.12, 3.06 + 0.23 * i, 0.264, 0.2, 0.085, 0.016);

  function windowBay(wall, x, w, flowers) {
    box(wall, oak, x, 1.08, 0.05, w + 0.12, 0.89, 0.11);
    box(wall, "glass", x, 1.08, 0.11, w, 0.75, 0.025);
    for (const side of [-1, 1]) {
      box(wall, timber, x + (side * w) / 6, 1.08, 0.14, 0.04, 0.75, 0.05);
      box(wall, teal, x + side * (w / 2 + 0.2), 1.08, 0.052, 0.21, 0.86, 0.09);
    }
    box(wall, timber, x, 1.18, 0.14, w, 0.05, 0.057);
    box(wall, oak, x, 0.619, 0.12, w + 0.24, 0.106, 0.3);
    if (flowers) {
      box(wall, copper, x, 0.67, 0.204, w + 0.09, 0.171, 0.19);
      for (let i = 0; i < 8; i++) {
        const px = x + w * (i / 7 - 0.5);
        put(wall, new T.DodecahedronGeometry(0.1), 0x449453, px, 0.78, 0.21);
        put(wall, new T.IcosahedronGeometry(0.063), i % 2 ? 0xff6c80 : 0xffd746, px, 0.85 + 0.04 * (i % 3), 0.25);
      }
    }
  }
  for (const side of [-1, 1]) {
    const wall = frame(root, 0, 0, side * 1.37, side === 1 ? 0 : Math.PI);
    for (const s of [-1, 1]) {
      box(wall, timber, s * 1.66, 1.078, 0, 0.156, 1.74, 0.18);
      box(wall, oak, s * 1.034, 2.211, 0.032, 0.1, 0.92, 0.1).rotation.z = -s * 0.69;
      box(wall, oak, s * 0.525, 2.52, 0.032, 0.094, 1.162, 0.1);
    }
    box(wall, timber, 0, 1.914, 0.043, 3.44, 0.148, 0.18);
    box(wall, oak, 0, 3.437, 0.042, 0.108, 0.73, 0.09);
    box(wall, oak, 0, 0.352, 0.026, 3.46, 0.116, 0.16);
    windowBay(wall, 0.811, 0.84, true);
    if (side === -1) windowBay(wall, -0.811, 0.84, true);
    // A clockwork sun emblem built around the round attic window.
    const dial = frame(wall, 0, 2.635, 0.119);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(dial, brass, Math.sin(a) * 0.432, Math.cos(a) * 0.432, 0, 0.115, 0.152, 0.085).rotation.z = -a;
    }
    for (const [r, z, c] of [
      [0.44, 0, brass],
      [0.354, 0.025, timber],
      [0.295, 0.046, "glass"],
    ]) {
      cylinder(dial, c, 0, 0, z, r, r, 0.104, 24).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 3; i++) box(dial, oak, 0, 0, 0.104, 0.047, 0.612, 0.035).rotation.z = (i * Math.PI) / 3;
    const end = frame(root, side * 1.72, 0, 0, (side * Math.PI) / 2);
    for (const y of [0.35, 1.724]) box(end, timber, 0, y, 0, 2.77, 0.125, 0.154);
    windowBay(end, 0, 1.35, true);
    for (const i of [-1, 1]) box(end, oak, i * 1.129, 1.08, 0.025, 0.1, 1.39, 0.11);
  }
  const door = frame(root, -0.672, 0, 1.37);
  box(door, timber, 0, 0.94, 0.111, 1.044, 1.56, 0.13);
  box(door, teal, 0, 0.935, 0.18, 0.865, 1.425, 0.072);
  box(door, oak, 0, 1.331, 0.225, 0.64, 0.414, 0.05);
  box(door, "glass", 0, 1.331, 0.255, 0.556, 0.33, 0.02);
  for (const x of [-0.094, 0.094]) box(door, oak, x, 1.33, 0.277, 0.03, 0.33, 0.021);
  for (const y of [0.436, 0.948]) box(door, brass, -0.297, y, 0.224, 0.249, 0.055, 0.037);
  put(door, new T.DodecahedronGeometry(0.073), brass, 0.302, 0.815, 0.265);
  box(door, stone, 0, 0.128, 0.11, 1.182, 0.256, 0.507);
  return root;
}

export function lighthouse(T) {
  const { root, put, box, cylinder, frame } = builder(T, "Signal lighthouse");
  const band = (color, y, height, base, top = base) => cylinder(root, color, 0, y + height / 2, 0, top, base, height);
  band(slate, 0, 0.18, 1.45, 1.41);
  band(stone, 0.18, 0.26, 1.38, 1.22);
  band(slate, 0.44, 0.09, 1.24);
  // All five courses follow the same taper.
  const radius = (y) => 1.195 - 0.122 * y;
  for (let i = 0; i < 5; i++) {
    const y = 0.53 + i * 0.8;
    band(i % 2 ? red : cream, y, 0.8, radius(y), radius(y + 0.8));
  }
  const door = frame(root, 0, 0, 1.061);
  box(door, timber, 0, 1.001, 0, 0.78, 1.184, 0.225);
  box(door, teal, 0, 1.008, 0.125, 0.62, 1.081, 0.058);
  box(door, brass, 0, 1.638, 0.062, 0.893, 0.093, 0.351);
  box(door, slate, 0, 0.29, 0.158, 0.983, 0.344, 0.435);
  for (const [r, z, c] of [
    [0.195, 0.157, brass],
    [0.145, 0.179, "glass"],
  ]) {
    cylinder(door, c, 0, 1.24, z, r, r, 0.04).rotation.x = Math.PI / 2;
  }
  put(door, new T.IcosahedronGeometry(0.055), brass, 0.214, 0.917, 0.173);
  for (let i = 0; i < 8; i++) {
    const y = 1.656 + i * 0.321;
    const a = ((i + 1) * Math.PI) / 2;
    const port = frame(root, Math.sin(a) * radius(y), y, Math.cos(a) * radius(y), a);
    port.rotation.order = "YXZ";
    port.rotation.x = -0.121;
    cylinder(port, slate, 0, 0, 0, 0.226, 0.226, 0.087).rotation.x = Math.PI / 2;
    cylinder(port, brass, 0, 0, 0.05, 0.183, 0.183, 0.037).rotation.x = Math.PI / 2;
    cylinder(port, "glass", 0, 0, 0.077, 0.137, 0.137, 0.023).rotation.x = Math.PI / 2;
    box(port, slate, 0, 0, 0.109, 0.029, 0.29, 0.024);
  }
  band(slate, 4.52, 0.147, 0.73, 1.062);
  band(red, 4.667, 0.117, 1.141);
  band(brass, 4.784, 0.04, 1.15);
  band(slate, 4.824, 0.17, 0.683);
  band(brass, 4.994, 0.064, 0.634);
  band("flame", 5.058, 0.645, 0.532);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const spoke = frame(root, 0, 0, 0, a);
    box(spoke, slate, 0, 5.072, 1.063, 0.046, 0.527, 0.046);
    const rail = frame(root, 0, 0, 0, a + Math.PI / 16);
    box(rail, slate, 0, 5.305, 1.043, 0.446, 0.053, 0.053);
    box(rail, brass, 0, 5.018, 1.043, 0.432, 0.026, 0.026);
    if (i % 2 === 0) {
      box(spoke, slate, 0, 5.36, 0.556, 0.066, 0.747, 0.078);
      put(spoke, new T.IcosahedronGeometry(0.055), brass, 0, 5.356, 1.063);
    }
  }
  band(brass, 5.32, 0.042, 0.549);
  band(slate, 5.703, 0.083, 0.685);
  band(red, 5.786, 0.351, 0.84, 0.167);
  band(copper, 6.137, 0.075, 0.17);
  band(brass, 6.212, 0.222, 0.062);
  put(root, new T.DodecahedronGeometry(0.111), brass, 0, 6.418, 0);
  return root;
}
