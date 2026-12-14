import { bake, lit, part as mesh } from "./kit.js";

// Hidden Signal's passenger, with a root at the soles of the boots (+Z forward).
export function explorer(T) {
  const model = new T.Group();
  const white = 0xfffaf1,
    shell = 0xd9f2ff,
    fur = 0xffe3ad,
    ginger = 0xff9235;
  const cocoa = 0xbf5425,
    rose = 0xfe4665,
    red = 0xce2442,
    lemon = 0xffc044,
    pink = 0xff909f,
    ink = 0x171529,
    navy = 0x263959;
  const metal = 0x52739b,
    glow = lit(0x60e9ff),
    shine = lit(0xffffff);
  const joints = [];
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
    joints.push(pivot);
    return pivot;
  }

  function part(parent, geo, color, x, y, z, sx = 1, sy = sx, sz = sx) {
    const m = mesh(parent, geo, color ?? white, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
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
  // A folded scarf and brass star on the collar, with a loose end clear of the jetpack.
  part(suit, jet, red, 0, 0.285, 0, 0.348, 0.112, 0.306).rotation.z = 0.09;
  part(suit, jet, rose, 0, 0.316, 0, 0.358, 0.087, 0.315).rotation.z = -0.09;
  part(suit, sphere, rose, -0.267, 0.3, -0.1, 0.129, 0.115, 0.14);
  const flap = joint(suit, -0.275, 0.3, -0.13);
  const pennant = new T.Shape();
  pennant.moveTo(0, 0.064);
  pennant.lineTo(-0.555, 0.027);
  pennant.lineTo(-0.49, -0.053);
  pennant.lineTo(-0.57, -0.144);
  pennant.lineTo(0, -0.055);
  pennant.closePath();
  part(flap, new T.ExtrudeGeometry(pennant, { depth: 0.036, bevelEnabled: false }), rose, 0, 0, 0);
  part(flap, cube, 0xffda9e, -0.422, -0.044, 0.018, 0.041, 0.15, 0.039).rotation.z = -0.1;
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.039 : 0.079;
    star[i ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a));
  }
  star.closePath();
  part(suit, new T.ExtrudeGeometry(star, { depth: 0.028, bevelEnabled: false }), lemon, -0.166, 0.24, 0.272).rotation.set(0, -0.42, 0.2);
  part(suit, cube, navy, 0, 0.09, 0.25, 0.34, 0.158, 0.076);
  for (let i = 0; i < 3; i++) part(suit, cube, glow, -0.107 + i * 0.049, 0.085, 0.29, 0.031, 0.034 + 0.021 * i, 0.018);
  part(suit, bead, rose, 0.085, 0.09, 0.289, 0.037);

  const head = joint(suit, 0, 0.755, 0);
  part(head, new T.SphereGeometry(1, 20, 14), white, 0, 0, -0.045, 0.517, 0.444, 0.45);
  part(head, new T.SphereGeometry(1, 20, 14), navy, 0, 0, 0.065, 0.477, 0.391, 0.393);
  const face = paint(new T.SphereGeometry(1, 36, 24), (x, y) => {
    const stripe = Math.abs(x);
    if (y < 0.17) return fur;
    if ((y > 0.42 && stripe < 0.1) || (y > 0.58 && Math.abs(stripe - 0.346) < 0.074)) return cocoa;
    return stripe + 0.84 * y > 0.56 ? ginger : fur;
  });
  part(head, face, null, 0, 0, 0.16, 0.428, 0.35, 0.344);
  for (const side of [-1, 1]) part(head, sphere, white, 0.052 * side, -0.081, 0.482, 0.091, 0.067, 0.043);
  part(head, bead, 0xe64c70, 0, -0.045, 0.528, 0.043, 0.029, 0.022);
  part(head, bead, 0xffacb6, -0.009, -0.036, 0.547, 0.013, 0.006, 0.005);
  const smile = new T.CatmullRomCurve3([
    point(-0.086, -0.09, 0.527),
    point(-0.049, -0.116, 0.523),
    point(0, -0.073, 0.528),
    point(0.049, -0.116, 0.523),
    point(0.086, -0.09, 0.527),
  ]);
  part(head, new T.TubeGeometry(smile, 16, 0.011, 5), ink, 0, 0, 0);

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

  // Give the ear tips a small bevel and keep each base as its own pivot.
  const ear = new T.BufferGeometry();
  ear.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.18, -0.014, 0.175, 0.162, -0.047, 0.102, 0.122, 0.347, -0.035, 0.062, 0.374, -0.021, 0, 0.057, -0.25], 3)
  );
  ear.setIndex([0, 1, 2, 0, 2, 3, 0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]);
  ear.computeVertexNormals();
  const inset = new T.BufferGeometry();
  inset.setAttribute("position", new T.Float32BufferAttribute([-0.084, 0.037, 0.151, 0.115, 0.019, 0.112, 0.075, 0.295, 0.02], 3));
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
    const tip = joint(head, side * 0.265, 0.212, 0.218);
    part(tip, ear, ginger, 0, 0, 0, side, 1, 1);
    part(tip, inset, pink, 0, 0, 0, side, 1, 1);
    part(head, jet, metal, side * 0.493, 0, -0.03, 0.131, 0.099, 0.131).rotation.z = Math.PI / 2;
    part(head, jet, glow, side * 0.547, 0, -0.03, 0.072, 0.018, 0.072).rotation.z = Math.PI / 2;
    const eye = joint(head, side * 0.176, 0.018, 0.463);
    eye.rotation.y = side * 0.341;
    part(eye, sphere, ink, 0, 0, 0, 0.081, 0.099, 0.041);
    part(eye, sphere, 0xa85e2e, 0, -0.024, 0.013, 0.067, 0.066, 0.035);
    part(eye, sphere, ink, 0, 0.009, 0.022, 0.062, 0.072, 0.032);
    part(eye, bead, shine, -0.023, 0.035, 0.052, 0.024);
    part(eye, bead, shine, 0.032, -0.019, 0.049, 0.011);
    const grin = joint(head, side * 0.176, 0.016, 0.468);
    grin.rotation.y = eye.rotation.y;
    const lid = new T.QuadraticBezierCurve3(point(-0.063, -0.015, 0), point(0, 0.073, 0.009), point(0.063, -0.015, 0));
    part(grin, new T.TubeGeometry(lid, 8, 0.014, 5), ink, 0, 0, 0);
    part(head, bead, pink, side * 0.237, -0.082, 0.437, 0.064, 0.032, 0.02).rotation.y = side * 0.54;
    part(head, bead, 0xfff1cc, side * 0.179, 0.147, 0.391, 0.045, 0.016, 0.038).rotation.set(-0.24, side * 0.4, -side * 0.18);
    for (const direction of [-1, 1]) {
      const whisker = part(head, cube, ink, side * 0.366, -0.078 + direction * 0.053, 0.389, 0.189, 0.014, 0.016);
      whisker.rotation.set(0, side * 0.48, side * direction * 0.235);
    }

    const leg = joint(suit, side * 0.156, -0.115, 0);
    part(leg, sphere, shell, 0, -0.084, 0, 0.121, 0.171, 0.126);
    part(leg, sphere, white, 0, -0.215, 0.038, 0.15, 0.104, 0.185);
    part(leg, jet, navy, 0, -0.29, 0.039, 0.149, 0.07, 0.184);
    part(leg, jet, metal, 0, -0.129, 0.01, 0.13, 0.046, 0.126);
    const arm = joint(suit, side * 0.284, 0.212, 0.005);
    part(arm, sphere, shell, 0, -0.106, 0, 0.112, 0.181, 0.116);
    part(arm, jet, rose, 0, -0.206, 0, 0.109, 0.068, 0.106);
    part(arm, sphere, white, 0, -0.301, 0, 0.115, 0.123, 0.112);
    part(arm, bead, pink, 0, -0.279, 0.103, 0.052, 0.042, 0.02);
    for (let i = -1; i <= 1; i++) part(arm, bead, pink, 0.047 * i, -0.353 + Math.abs(i) * 0.011, 0.093, 0.019, 0.023, 0.014);
    part(suit, jet, metal, side * 0.183, 0.103, -0.323, 0.091, 0.31, 0.091);
    part(suit, jet, rose, side * 0.183, -0.035, -0.323, 0.104, 0.066, 0.104);
    const flame = joint(suit, side * 0.183, -0.068, -0.323);
    part(flame, plume, glow, 0, -0.2, 0, 0.077, 0.4, 0.077).rotation.x = Math.PI;
    return { side, eye, grin, tip, leg, arm, flame };
  });

  // Batch each rigid part in its own local coordinates. Keep only the moving
  // joints separate, and leave shadowing to the actor's moving ground decal.
  for (const pivot of joints) {
    const raw = new T.Group();
    raw.add(...pivot.children.filter((c) => c.isMesh));
    const rigid = bake(raw);
    for (const m of rigid.children) m.castShadow = m.receiveShadow = false;
    pivot.add(rigid);
  }

  function animate(t, walk, fly, joy = 0) {
    const stride = Math.sin(t * 10) * walk * (1 - fly);
    const idle = (1 - walk) * (1 - fly);
    const breath = Math.sin(2.48 * t) * idle;
    const wag = Math.sin(11 * t);
    const cycle = t % 8.7;
    const blink = Math.min(Math.abs(cycle - 2.6), Math.abs(cycle - 6.7), Math.abs(cycle - 7.03));
    suit.position.y = 0.44 + Math.abs(stride) * 0.049 + joy * (0.041 + 0.022 * Math.cos(t * 9));
    suit.rotation.x = 0.24 * fly;
    head.position.y = 0.755 + 0.014 * breath;
    head.rotation.set(-0.17 - 0.22 * fly + 0.058 * joy, 0.149 * Math.sin(1.36 * t) * idle, -stride * 0.065 + 0.043 * breath - 0.157 * joy);
    tails.rotation.y = -0.22 + 0.32 * Math.sin(t * 2.4) + 0.14 * joy * wag;
    tails.rotation.x = -0.12 * Math.sin(t * 3) - 0.1 * fly + 0.12 * joy;
    flap.rotation.set(
      0.15 * Math.sin(t * 5),
      -0.77 + 0.19 * Math.sin(t * 3) - 0.58 * fly,
      0.59 + 0.09 * Math.cos(t * 4) - 0.32 * fly - 0.16 * Math.abs(stride)
    );
    for (const { side, eye, grin, tip, leg, arm, flame } of sides) {
      const swing = side * stride;
      leg.rotation.x = 0.66 * swing + fly * (0.48 + side * 0.19 * Math.sin(t * 5));
      leg.position.y = -0.115 + 0.031 * Math.max(0, swing);
      const wave = side === 1 ? joy * (1 - fly) : 0;
      arm.rotation.x = -0.69 * swing - 0.11 - 0.22 * fly - 0.25 * wave;
      arm.rotation.z = side * (0.36 + 0.99 * fly + 0.067 * Math.sin(3 * t) + 1.52 * wave + 0.18 * wag * wave);
      const twitch = Math.max(0, Math.sin(t * 1.82 + side * 0.72)) ** 24;
      tip.rotation.z = side * (twitch * 0.24 - 0.15 * joy + 0.033 * breath);
      tip.rotation.x = -fly * 0.32 - 0.066 * Math.abs(stride);
      eye.scale.y = Math.max(0.065, Math.min(1, blink * 12) * (1 - joy));
      grin.visible = joy > 0.72;
      eye.visible = !grin.visible;
      flame.visible = fly > 0.01;
      flame.scale.y = fly * (1 + 0.19 * Math.sin(24 * t + side));
    }
  }
  animate(0, 0, 0);
  return { model, animate };
}
