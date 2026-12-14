// Local +Z is the entrance. All moving parts of the observatory are parked
// together so that the island renderer can bake the entire building at once.
export function observatory(T) {
  const pi = Math.PI;
  const tower = new T.Group();
  tower.name = "Observatory";
  tower.userData.radius = 2.5;

  const paint = (color, metalness = 0) => new T.MeshStandardMaterial({ color, metalness, roughness: 0.58, flatShading: true });
  const ivory = paint(0xffebc5);
  const sandstone = paint(0xd59669);
  const chalk = paint(0xfff9dc);
  const dark = paint(0x172342);
  const teal = paint(0x145b79);
  const tile = paint(0x2188a1);
  const brass = paint(0xffbb52, 0.28);
  const bronze = paint(0xb76536, 0.2);
  const amber = new T.MeshBasicMaterial({ color: 0xffcf6d });
  const glass = new T.MeshBasicMaterial({ color: 0x49e2fa });
  const gleam = new T.MeshBasicMaterial({ color: 0xe2ffff });

  function attach(parent, object, x, y, z) {
    parent.add(object);
    object.position.set(x, y, z);
    return object;
  }
  function part(parent, geometry, material, x = 0, y = 0, z = 0) {
    return attach(parent, new T.Mesh(geometry, material), x, y, z);
  }
  function box(parent, material, x, y, z, w, h, d) {
    return part(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  }
  function drum(parent, material, y, r, h, top = r, sides = 32) {
    return part(parent, new T.CylinderGeometry(top, r, h, sides), material, 0, y, 0);
  }
  function radial(parent, angle, distance = 0, y = 0) {
    const frame = attach(parent, new T.Group(), Math.sin(angle) * distance, y, Math.cos(angle) * distance);
    frame.rotation.y = angle;
    return frame;
  }
  function star(parent, x, y, z, size, material) {
    // Four-point compass rose with a raised heart.
    const gem = part(parent, new T.OctahedronGeometry(size), material, x, y, z);
    gem.scale.set(0.28, 1, 0.24);
    part(parent, new T.OctahedronGeometry(size), material, x, y, z).scale.set(0.8, 0.28, 0.24);
  }

  // Sandstone plinth, ivory drum and corbelled gallery.
  drum(tower, sandstone, 0.12, 2.16, 0.24, 2.09);
  drum(tower, chalk, 0.29, 2.1, 0.11, 2.04);
  drum(tower, ivory, 1.73, 1.95, 2.8);
  drum(tower, sandstone, 2.99, 1.99, 0.12, 2.08);
  drum(tower, chalk, 3.13, 2.08, 0.2, 2.37);
  drum(tower, dark, 3.235, 2.48, 0.085);
  drum(tower, brass, 3.305, 2.49, 0.065);
  drum(tower, bronze, 3.35, 2.43, 0.04);
  drum(tower, teal, 3.64, 1.91, 0.56);
  drum(tower, dark, 3.91, 2.08, 0.13);
  drum(tower, brass, 4, 2.09, 0.075);

  // A single outline for the round-headed windows and the double doors.
  function arch(frame, material, r, depth, base, spring) {
    const shape = new T.Shape();
    shape.moveTo(-r, base);
    shape.lineTo(r, base);
    shape.absarc(0, spring, r, 0, pi, false);
    shape.closePath();
    part(frame, new T.ExtrudeGeometry(shape, { depth: 0.075, bevelEnabled: false, curveSegments: 6 }), material, 0, 0, depth);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    const pier = radial(tower, a + pi / 8, 1.94);
    box(pier, chalk, 0, 1.6, 0, 0.235, 2.72, 0.25);
    box(pier, sandstone, 0, 0.45, 0, 0.35, 0.24, 0.36);
    box(pier, ivory, 0, 2.8, 0, 0.38, 0.25, 0.38);
    box(pier, brass, 0, 2.645, 0.015, 0.31, 0.075, 0.3);
    box(pier, bronze, 0, 3, 0.23, 0.185, 0.51, 0.17).rotation.x = 0.78;
    star(pier, 0, 1.36, 0.15, 0.18, bronze);

    const bay = radial(tower, a, 1.91);
    if (i === 0) {
      arch(bay, bronze, 0.655, -0.018, 0.29, 1.65);
      arch(bay, brass, 0.585, 0.012, 0.29, 1.65);
      arch(bay, dark, 0.53, 0.073, 0.29, 1.65);
      arch(bay, amber, 0.445, 0.14, 1.64, 1.65);
      for (const sign of [-1, 1]) {
        box(bay, teal, sign * 0.25, 0.98, 0.157, 0.456, 1.27, 0.06);
        box(bay, tile, sign * 0.25, 1.1, 0.192, 0.31, 0.8, 0.035);
        box(bay, dark, sign * 0.142, 1.836, 0.222, 0.042, 0.49, 0.035).rotation.z = -sign * 0.65;
        part(bay, new T.IcosahedronGeometry(0.066), brass, sign * 0.11, 0.99, 0.245);
      }
      box(bay, bronze, 0, 1.634, 0.221, 1, 0.065, 0.058);
      star(bay, 0, 2.61, 0.065, 0.235, brass);
      box(bay, sandstone, 0, 0.071, 0.34, 1.52, 0.142, 0.58);
      box(bay, ivory, 0, 0.224, 0.207, 1.36, 0.17, 0.47);
    } else {
      arch(bay, sandstone, 0.45, -0.024, 0.94, 2.03);
      arch(bay, dark, 0.385, 0.026, 1, 2.03);
      arch(bay, amber, 0.307, 0.086, 1.08, 2.03);
      box(bay, bronze, 0, 1.69, 0.168, 0.061, 1.29, 0.04);
      box(bay, bronze, 0, 2.02, 0.168, 0.64, 0.059, 0.04);
      box(bay, chalk, 0, 0.99, 0.112, 1, 0.15, 0.27);
      box(bay, brass, 0, 2.45, 0.075, 0.15, 0.2, 0.12);
    }
  }

  // A pair of continuous rails with gilt posts and enamel parapet inlays.
  for (const y of [3.56, 3.85]) {
    const rail = part(tower, new T.TorusGeometry(2.39, y === 3.85 ? 0.044 : 0.021, 5, 32), y === 3.85 ? brass : dark, 0, y);
    rail.rotation.x = pi / 2;
  }
  for (let i = 0; i < 32; i++) {
    const frame = radial(tower, (i * pi) / 16, 2.39);
    box(frame, dark, 0, 3.615, 0, 0.061, 0.51, 0.061);
    if (i % 2 === 0) {
      part(frame, new T.IcosahedronGeometry(0.076), brass, 0, 3.88);
      star(frame, 0, 3.64, -0.47, 0.168, amber);
    }
  }

  // A real gap through the front of the dome. The polar axis points
  // sideways, so the two shutter tracks are parallel, even at the zenith.
  const roof = radial(tower, 0.79, 0, 4.02);
  const gap = 0.44;
  const side = (pi / 2 - gap) / 4;
  function panel(mat, r, start, arc, travel = pi, rows = 3) {
    const patch = new T.SphereGeometry(r, 22, rows, -pi / 2, travel, start, arc);
    part(roof, patch, mat).rotation.z = -pi / 2;
  }
  panel(dark, 1.95, 0, pi, pi, 16);
  for (let i = 0; i < 4; i++) {
    const start = i * side;
    const material = i % 2 ? tile : teal;
    panel(material, 2.04, start, side);
    panel(material, 2.04, pi - start - side, side);
    if (i > 0) {
      panel(bronze, 2.061, start - 0.014, 0.028);
      panel(bronze, 2.061, pi - start - 0.014, 0.028);
    }
  }
  panel(tile, 2.04, pi / 2 - gap, 2 * gap, 1.18, 8);
  box(roof, brass, 0, 1.73, -0.718, 1.78, 0.108, 0.13).rotation.x = -0.39;
  for (const sign of [-1, 1]) {
    const rail = new T.TorusGeometry(2.04 * Math.cos(gap), 0.08, 7, 22, pi);
    part(roof, rail, brass, sign * 2.04 * Math.sin(gap)).rotation.y = pi / 2;
  }

  // A turned brass barrel, focus collars and an inset turquoise objective.
  const scope = attach(roof, new T.Group(), 0, 0.055, 0);
  scope.rotation.x = pi / 2 - 0.52;
  drum(scope, bronze, 1.98, 0.45, 1.16, 0.53, 16);
  drum(scope, dark, 2.28, 0.56, 0.45, 0.57, 16);
  drum(scope, brass, 2.05, 0.59, 0.14, 0.59, 16);
  drum(scope, brass, 3.07, 0.52, 1.22, 0.63, 16);
  drum(scope, bronze, 3.03, 0.594, 0.11, 0.594, 16);
  drum(scope, bronze, 3.72, 0.7, 0.44, 0.74, 16);
  drum(scope, brass, 3.57, 0.74, 0.14, 0.75, 16);
  drum(scope, brass, 3.945, 0.775, 0.18, 0.775, 16);
  drum(scope, dark, 4.038, 0.65, 0.042, 0.65, 16);
  drum(scope, tile, 4.059, 0.565, 0.028, 0.565, 16);
  drum(scope, glass, 4.071, 0.487, 0.025, 0.487, 16);
  for (let i = 0; i < 8; i++) {
    const band = radial(scope, (i * pi) / 4, 0.565);
    box(band, bronze, 0, 2.295, 0, 0.086, 0.265, 0.075);
    box(band, brass, 0, 3.767, 0.15, 0.096, 0.17, 0.066);
  }
  const lens = attach(scope, new T.Group(), 0, 4.091, 0);
  lens.rotation.x = -pi / 2;
  star(lens, -0.14, 0.11, 0, 0.257, gleam);
  star(lens, 0.18, -0.13, 0, 0.1, gleam);
  return tower;
}
