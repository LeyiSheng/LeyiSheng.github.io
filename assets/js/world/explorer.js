// Hidden Signal's passenger, with a root at the soles of the boots (+Z forward).
export function explorer(T) {
  const model = new T.Group();
  const white = 0xfffaf1,
    shell = 0xd9f2ff,
    fur = 0xffe8bd,
    ginger = 0xff9235;
  const cocoa = 0xbf5425,
    rose = 0xff507a,
    pink = 0xff909f,
    ink = 0x171529,
    navy = 0x263959;
  const metal = 0x52739b,
    glow = 0x43e7ff;
  const materials = new Map();
  const sphere = new T.SphereGeometry(1, 12, 8);
  const bead = new T.SphereGeometry(1, 8, 6);
  const cube = new T.BoxGeometry();
  const jet = new T.CylinderGeometry(1, 1, 1, 10);
  const plume = new T.ConeGeometry(1, 1, 8);
  const point = (x, y, z) => new T.Vector3(x, y, z);

  function joint(parent, x, y, z) {
    const pivot = new T.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }

  function part(parent, geo, color, x, y, z, sx = 1, sy = sx, sz = sx) {
    const lit = color === glow || color === 0xffffff;
    if (!materials.has(color)) {
      materials.set(
        color,
        new T.MeshLambertMaterial({
          color: color ?? 0xffffff,
          vertexColors: color === null,
          emissive: lit ? color : 0,
          emissiveIntensity: lit ? 1.2 : 0,
          flatShading: true,
        })
      );
    }
    const mesh = new T.Mesh(geo, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }

  // One set of vertex colors for the markings, even on the articulated tail.
  function paint(geo, sample) {
    const p = geo.attributes.position;
    const rgb = new Float32Array(3 * p.count);
    const color = new T.Color();
    for (let i = 0; i < p.count; i++) {
      color.setHex(sample(p.getX(i), p.getY(i), i)).toArray(rgb, 3 * i);
    }
    geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
    return geo;
  }

  const suit = joint(model, 0, 0.44, 0);
  part(suit, sphere, white, 0, 0.11, 0, 0.303, 0.345, 0.265);
  part(suit, jet, navy, 0, 0.355, 0, 0.313, 0.137, 0.275);
  part(suit, jet, rose, 0, 0.313, 0, 0.32, 0.075, 0.28);
  part(suit, cube, navy, 0, 0.09, 0.25, 0.34, 0.158, 0.076);
  part(suit, cube, glow, -0.058, 0.09, 0.29, 0.137, 0.066, 0.018);
  part(suit, bead, rose, 0.085, 0.09, 0.289, 0.037);

  const head = joint(suit, 0, 0.755, 0);
  part(head, new T.SphereGeometry(1, 20, 14), white, 0, 0, -0.045, 0.517, 0.444, 0.45);
  part(head, new T.SphereGeometry(1, 20, 14), navy, 0, 0, 0.065, 0.477, 0.391, 0.393);
  const face = paint(new T.SphereGeometry(1, 36, 24), (x, y) => {
    if (y < 0.34) return fur;
    const stripe = Math.abs(x);
    if (stripe < 0.095 || (y > 0.47 && stripe > 0.22 && stripe < 0.36)) return cocoa;
    return y > 0.48 || stripe > 0.46 ? ginger : fur;
  });
  part(head, face, null, 0, 0, 0.16, 0.428, 0.35, 0.344);
  part(head, bead, rose, 0, -0.048, 0.508, 0.043, 0.029, 0.021);
  const smile = new T.CatmullRomCurve3([
    point(-0.086, -0.09, 0.49),
    point(-0.049, -0.116, 0.489),
    point(0, -0.073, 0.501),
    point(0.049, -0.116, 0.489),
    point(0.086, -0.09, 0.49),
  ]);
  part(head, new T.TubeGeometry(smile, 16, 0.012, 6), ink, 0, 0, 0);

  // Wrap Leyi's favicon around the back of the helmet, facing the chase camera.
  const logo = new T.BufferGeometry();
  const vertices = [];
  for (const [u, v] of [
    [12, 2],
    [35, 2],
    [29, 11],
    [6, 11],
    [6, 11],
    [18, 11],
    [30, 25],
    [18, 25],
    [7, 25],
    [30, 25],
    [24, 34],
    [1, 34],
  ]) {
    const x = (18 - u) * 0.009;
    const y = (18 - v) * 0.009 + 0.075;
    vertices.push(x, y, -0.061 - 0.45 * Math.sqrt(1 - (x / 0.517) ** 2 - (y / 0.444) ** 2));
  }
  logo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  logo.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 8, 10, 9, 8, 11, 10]);
  logo.computeVertexNormals();
  paint(logo, (_x, _y, i) => (i >= 4 && i < 8 ? 0xf678a9 : 0xdb286c));
  part(head, logo, null, 0, 0, 0);

  // Tapered ears with a triangular pink inlay.
  const ear = new T.BufferGeometry();
  ear.setAttribute("position", new T.Float32BufferAttribute([0.107, 0.187, 0.365, 0.418, 0.136, 0.3, 0.341, 0.555, 0.165, 0.255, 0.235, -0.088], 3));
  ear.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 3, 1, 0, 3]);
  ear.computeVertexNormals();
  const inset = new T.BufferGeometry();
  inset.setAttribute("position", new T.Float32BufferAttribute([0.182, 0.225, 0.343, 0.369, 0.197, 0.302, 0.326, 0.463, 0.217], 3));
  inset.computeVertexNormals();

  part(suit, cube, navy, 0, 0.127, -0.267, 0.43, 0.388, 0.215);
  part(suit, cube, shell, 0, 0.132, -0.371, 0.251, 0.278, 0.071);
  part(suit, cube, glow, 0, 0.148, -0.408, 0.109, 0.109, 0.028).rotation.z = Math.PI * 0.25;
  const tails = joint(suit, 0, -0.095, -0.21);
  const curve = new T.CatmullRomCurve3([
    point(0, 0, 0),
    point(0.08, -0.065, -0.24),
    point(0.393, 0, -0.407),
    point(0.55, 0.164, -0.461),
    point(0.507, 0.319, -0.485),
    point(0.396, 0.302, -0.484),
  ]);
  const tailGeo = paint(new T.TubeGeometry(curve, 24, 0.067, 8), (_x, _y, index) => {
    const ring = Math.floor(index / 9);
    if (ring > 20) return fur;
    return ring % 5 <= 1 ? cocoa : ginger;
  });
  part(tails, tailGeo, null, 0, 0, 0);
  part(tails, bead, fur, 0.396, 0.302, -0.484, 0.067);

  const sides = [-1, 1].map((side) => {
    part(head, ear, ginger, 0, 0, 0, side, 1, 1);
    part(head, inset, pink, 0, 0, 0, side, 1, 1);
    part(head, jet, metal, side * 0.493, 0, -0.03, 0.131, 0.099, 0.131).rotation.z = Math.PI / 2;
    part(head, jet, glow, side * 0.547, 0, -0.03, 0.072, 0.018, 0.072).rotation.z = Math.PI / 2;
    const eye = joint(head, side * 0.169, 0.003, 0.468);
    eye.rotation.y = side * 0.31;
    part(eye, sphere, ink, 0, 0, 0, 0.061, 0.089, 0.034);
    part(eye, bead, 0xffffff, -0.015, 0.031, 0.032, 0.019);
    part(head, bead, pink, side * 0.256, -0.079, 0.423, 0.055, 0.027, 0.014).rotation.y = side * 0.54;
    for (const direction of [-1, 1]) {
      const whisker = part(head, cube, ink, side * 0.355, -0.08 + direction * 0.053, 0.39, 0.201, 0.013, 0.016);
      whisker.rotation.set(0, side * 0.48, side * direction * 0.235);
    }

    const leg = joint(suit, side * 0.156, -0.115, 0);
    part(leg, sphere, shell, 0, -0.084, 0, 0.121, 0.171, 0.126);
    part(leg, sphere, white, 0, -0.215, 0.038, 0.15, 0.104, 0.185);
    part(leg, jet, navy, 0, -0.29, 0.039, 0.149, 0.07, 0.184);
    const arm = joint(suit, side * 0.284, 0.212, 0.005);
    part(arm, sphere, shell, 0, -0.106, 0, 0.112, 0.181, 0.116);
    part(arm, jet, rose, 0, -0.206, 0, 0.109, 0.068, 0.106);
    part(arm, sphere, white, 0, -0.301, 0, 0.115, 0.123, 0.112);
    part(arm, bead, pink, 0, -0.321, 0.096, 0.052, 0.045, 0.026);
    part(suit, jet, metal, side * 0.183, 0.103, -0.323, 0.091, 0.31, 0.091);
    part(suit, jet, rose, side * 0.183, -0.035, -0.323, 0.104, 0.066, 0.104);
    const flame = joint(suit, side * 0.183, -0.068, -0.323);
    part(flame, plume, glow, 0, -0.2, 0, 0.077, 0.4, 0.077).rotation.x = Math.PI;
    return { side, eye, leg, arm, flame };
  });

  function animate(t, walk, fly) {
    const stride = Math.sin(t * 10) * walk * (1 - fly);
    const idle = (1 - walk) * (1 - fly);
    suit.position.y = 0.44 + Math.abs(stride) * 0.037;
    suit.rotation.x = 0.24 * fly;
    head.position.y = 0.755 + 0.011 * Math.sin(3 * t) * idle;
    head.rotation.set(-0.13 - fly * 0.23, 0.18 * Math.sin(t * 1.6) * idle, -stride * 0.065);
    tails.rotation.y = -0.25 + 0.31 * Math.sin(t * 2.4);
    tails.rotation.x = -0.12 * Math.sin(t * 3) - 0.1 * fly;
    for (const { side, eye, leg, arm, flame } of sides) {
      const swing = side * stride;
      leg.rotation.x = 0.76 * swing + fly * (0.48 + side * 0.19 * Math.sin(t * 5));
      arm.rotation.x = -0.72 * swing - 0.11 - 0.22 * fly;
      arm.rotation.z = side * (0.36 + 0.99 * fly + 0.065 * Math.sin(3 * t));
      eye.scale.y = Math.max(0.075, Math.min(1, Math.abs(Math.cos(1.03 * t)) * 18));
      flame.visible = fly > 0.01;
      flame.scale.y = fly * (1 + 0.19 * Math.sin(24 * t + side));
    }
  }
  animate(0, 0, 0);
  return { model, animate };
}
