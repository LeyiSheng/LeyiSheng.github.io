import * as T from "./three.module.min.js";
import { at, bake, lit, part, randomizer } from "./kit.js";

const milk = 0xfff2dc,
  thread = 0x492a2d,
  petal = 0xfaafb1;
const glint = lit(0xfff9ec);
const sides = [-1, 1];

// A fine felt nap follows each joint. Mipmaps fade the fibres out at map scale.
const felt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const rng = randomizer(752);
const nap = new T.DataTexture(
  Uint8Array.from({ length: 128 * 128 }, () => rng(0, 256)),
  128,
  128,
  T.RedFormat
);
nap.wrapS = nap.wrapT = T.RepeatWrapping;
nap.generateMipmaps = true;
nap.minFilter = T.LinearMipmapLinearFilter;
nap.magFilter = T.LinearFilter;
nap.needsUpdate = true;
felt.onBeforeCompile = (shader) => {
  shader.uniforms.nap = { value: nap };
  const varyings = "varying vec3 fabric, pile;\n";
  shader.vertexShader =
    varyings + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n fabric=position; pile=normal*normal;");
  shader.fragmentShader =
    varyings +
    "uniform sampler2D nap;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `vec3 grain=vec3(texture2D(nap,fabric.zy*1.46).r,
                     texture2D(nap,fabric.xz*1.51).r,
                     texture2D(nap,fabric.xy*1.48).r);
     float fuzz=dot(pile,grain-.5);
     float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
     outgoingLight*=.95+.21*fuzz;
     outgoingLight+=sqrt(diffuseColor.rgb)*(.04+rim*(.18+.18*fuzz));
     #include <opaque_fragment>`
    );
};

// Batch colour panels in the space of each joint, keeping the plush normals smooth.
function joint(parent, x, y, z, paint) {
  const raw = new T.Group();
  paint(raw);
  const node = bake(raw);
  for (const m of node.children) {
    m.castShadow = false;
    if (!m.material.isMeshBasicMaterial) m.material = felt;
  }
  return at(parent, node, x, y, z);
}

const tiny = new T.SphereGeometry(1, 8, 6),
  small = new T.SphereGeometry(1, 14, 10),
  round = new T.SphereGeometry(1, 22, 14);
function puff(g, c, x, y, z, w, h = w, d = w) {
  const r = Math.max(w, h, d);
  const m = part(g, r < 0.04 ? tiny : r < 0.2 ? small : round, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function stitch(g, c, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  part(g, new T.TubeGeometry(curve, points.length * 3, r, 6), c);
}

// Pinch or plump the stuffing and dye it in one continuous piece.
function sculpt(g, x, y, z, w, h, d, color, warp, segments = 24) {
  const geo = new T.SphereGeometry(1, segments, segments * 0.625);
  const p = geo.attributes.position,
    colors = new Float32Array(p.count * 3),
    pigment = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      f = p.getZ(i);
    const [a, b, c] = warp(u, v, f);
    p.setXYZ(i, a * w, b * h, c * d);
    const dye = typeof color === "function" ? color(a, b, c) : color;
    const shade = 0.81 + 0.19 * T.MathUtils.smoothstep(b, -1, 0.1);
    pigment
      .set(dye)
      .multiplyScalar(shade)
      .toArray(colors, i * 3);
  }
  geo.computeVertexNormals();
  // The sphere duplicates its seam and its poles for texture coordinates.
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (i <= segments || i >= p.count - segments - 1) n.setXYZ(i, 0, Math.sign(p.getY(i)), 0);
    else if (i % (segments + 1) === 0) {
      const avg = new T.Vector3()
        .fromBufferAttribute(n, i)
        .add(new T.Vector3().fromBufferAttribute(n, i + segments))
        .normalize();
      for (const j of [i, i + segments]) n.setXYZ(j, avg.x, avg.y, avg.z);
    }
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  return part(g, geo, felt, x, y, z);
}

// Reuse two swatches per colour gradient; sculpt copies the result into the mesh.
function dyeBlend(from, to) {
  const base = new T.Color(from),
    tint = new T.Color(to),
    mix = new T.Color();
  return (amount) => mix.copy(base).lerp(tint, amount);
}

const plump = (x, y, z) => [x * (1 - 0.14 * y), y, z * (1 - 0.1 * y)];
const squash = (x, y, z) => [x * (1 - 0.14 * y + 0.07 * y * y), y, z * (1 - 0.08 * y + 0.07 * y * y)];
function face(g, w, h, d, color) {
  sculpt(g, 0, 0, 0, w, h, d, color, squash, 48);
  // Locate the sewing points on the curved face, even at the chubby cheeks.
  return (x, y) => {
    const v = y / h;
    const u = x / w / (1 - 0.14 * v + 0.07 * v * v);
    return d * Math.sqrt(Math.max(0, 1 - u * u - v * v)) * (1 - 0.08 * v + 0.07 * v * v);
  };
}
function buttons(head, surface, spacing, y, r, phase) {
  const eyes = joint(head, 0, y, surface(spacing, y), (g) => {
    for (const s of sides) {
      const eye = at(g, new T.Group(), s * spacing, 0, 0);
      eye.rotation.y = s * 0.36;
      puff(eye, 0x301f25, 0, 0, 0, r, r * 1.08, r * 0.56);
      puff(eye, glint, -0.23 * r, 0.34 * r, 0.52 * r, 0.205 * r);
    }
  });
  return (t, joy) => {
    const blink = T.MathUtils.smoothstep(Math.abs(Math.cos(t * 0.83 + phase)), 0.005, 0.081);
    eyes.scale.y = joy > 0.05 ? 1 : 0.09 + 0.91 * blink;
  };
}

function smile(g, surface, y, size, nose) {
  const z = surface(0, y);
  puff(g, nose, 0, y, z + 0.006, size * 0.63, size * 0.43, size * 0.34);
  stitch(
    g,
    thread,
    [
      [0, y, z + 0.01],
      [0, y - size * 0.55, surface(0, y - size * 0.55) + 0.004],
    ],
    size * 0.104
  );
  for (const s of sides) {
    const pts = [
      [0, -0.47],
      [0.38, -0.8],
      [0.73, -0.8],
      [1, -0.55],
    ].map(([a, b]) => {
      const px = a * s * size,
        py = y + b * size;
      return [px, py, surface(px, py) + 0.004];
    });
    stitch(g, thread, pts, size * 0.105);
  }
}

export function corgi() {
  const caramel = 0xe89b53,
    toast = 0xbd6635,
    sage = 0x489c91;
  const model = new T.Group();
  const body = joint(model, 0, 0.315, 0, (g) => {
    sculpt(g, 0, 0, -0.05, 0.335, 0.251, 0.453, (x, y, z) => (y < -0.16 || z > 0.6 ? milk : caramel), plump);
    puff(g, sage, 0, 0.066, 0.208, 0.342, 0.092, 0.279);
    // Soft folded kerchief and embroidered button.
    sculpt(g, 0, -0.014, 0.411, 0.216, 0.121, 0.077, sage, (x, y, z) => [x * (1 + 0.71 * y), y, z]);
    puff(g, 0xffc963, 0, -0.04, 0.483, 0.04, 0.04, 0.016);
    for (const s of sides) puff(g, sage, 0.294, 0.078 + s * 0.047, 0.079, 0.093, 0.045, 0.117).rotation.x = s * 0.58;
  });
  const tail = joint(body, 0, 0.065, -0.376, (g) => {
    sculpt(g, 0, 0.074, -0.081, 0.136, 0.143, 0.155, (x, y, z) => (y > 0.31 ? milk : caramel), plump);
  });
  const feet = sides.map((side) =>
    joint(model, 0, 0.111, 0, (g) => {
      for (const end of sides)
        sculpt(g, 0.178 * side * end, 0, 0.26 * end - 0.023, 0.126, 0.111, 0.147, (x, y, z) => (y > 0.38 && end < 0 ? caramel : milk), plump, 16);
    })
  );
  let surface;
  const coat = dyeBlend(milk, caramel);
  const head = joint(body, 0, 0.324, 0.225, (g) => {
    surface = face(g, 0.428, 0.325, 0.33, (x, y, z) => {
      const u = Math.abs(x);
      const blaze = 0.135 + 0.23 * Math.exp(-((y + 0.22) ** 2) * 11);
      const edge = Math.min(y + 0.49 - 0.24 * u, z > 0.18 ? u - blaze : 1);
      return coat(T.MathUtils.smoothstep(edge, -0.065, 0.065));
    });
    for (const s of sides) {
      puff(g, milk, s * 0.193, 0.062, surface(0.193, 0.062), 0.043, 0.018, 0.014).rotation.set(-0.22, s * 0.36, -s * 0.15);
    }
    smile(g, surface, -0.078, 0.078, 0x392630);
  });
  const blink = buttons(head, surface, 0.181, -0.042, 0.039, 0.18);
  const ears = sides.map((s) =>
    joint(head, 0.247 * s, 0.164, -0.038, (g) => {
      sculpt(
        g,
        0,
        0.095,
        0,
        0.155,
        0.207,
        0.099,
        (x, y, z) => {
          if (z > 0.6 && x * x * 2.3 + y * y < 0.57) return 0xed9a81;
          return y > 0.52 ? toast : caramel;
        },
        (x, y, z) => [x * (1 - 0.42 * y), y, z * (1 - 0.28 * y)]
      );
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const step = Math.sin(t * 10.5) * motion;
    body.position.y = 0.315 + 0.006 * Math.sin(t * 3) + 0.027 * Math.abs(step) + joy * 0.012 * Math.sin(t * 9);
    body.rotation.z = step * 0.043;
    head.rotation.set(-0.13 - 0.13 * joy + 0.04 * step, 0.12 * Math.sin(1.6 * t), 0.052 * Math.sin(t * 2) + joy * 0.19);
    tail.rotation.y = Math.sin(t * 7) * (0.4 + joy * 0.64);
    for (const [i, s] of sides.entries()) {
      feet[i].position.y = 0.111 + 0.065 * Math.max(0, s * step);
      feet[i].position.z = s * motion * 0.08 * Math.cos(t * 10.5);
      ears[i].rotation.z = -s * (0.45 + 0.037 * Math.sin(3 * t + i) + 0.17 * joy);
    }
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}

export function bunny() {
  const ivory = 0xfff6eb,
    rose = 0xd5797a;
  const model = new T.Group();
  const body = joint(model, 0, 0.268, 0, (g) => {
    sculpt(g, 0, 0.006, -0.016, 0.308, 0.264, 0.276, ivory, plump);
    puff(g, ivory, 0, -0.022, -0.314, 0.129);
    for (const s of sides) {
      puff(g, ivory, 0.174 * s, -0.169, 0.13, 0.137, 0.099, 0.163).rotation.y = s * 0.17;
      puff(g, ivory, 0.193 * s, 0.008, 0.183, 0.087, 0.127, 0.088).rotation.z = -s * 0.37;
    }
    puff(g, 0xeaa393, 0, 0.115, 0.034, 0.298, 0.064, 0.255);
    // A tiny bow sewn on the bib.
    for (const s of sides) puff(g, rose, 0.064 * s, 0.075, 0.274, 0.074, 0.048, 0.041).rotation.z = s * 0.26;
    puff(g, 0xffc595, 0, 0.077, 0.31, 0.037);
  });
  let surface;
  const cheek = dyeBlend(ivory, petal);
  const head = joint(body, 0, 0.34, 0.05, (g) => {
    surface = face(g, 0.412, 0.312, 0.328, (x, y, z) => {
      const blush = (Math.abs(x) - 0.56) ** 2 * 22 + (y + 0.34) ** 2 * 44;
      return z > 0.45 ? cheek(Math.max(0, 1 - blush) * 0.84) : ivory;
    });
    smile(g, surface, -0.056, 0.05, 0xb96566);
  });
  const blink = buttons(head, surface, 0.158, -0.043, 0.035, 0.91);
  const ears = sides.map((s) =>
    joint(head, 0.148 * s, 0.195, -0.048, (g) => {
      sculpt(
        g,
        0,
        0.142,
        0,
        0.11,
        0.235,
        0.083,
        (x, y, z) => (z > 0.4 && x * x * 2.35 + y * y < 0.59 ? petal : ivory),
        (x, y, z) => [x * (1 + 0.17 * y), y, z - 0.36 * y * y]
      );
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const wave = Math.sin(t * 8);
    const hop = Math.max(0, wave) * (0.135 * motion + 0.122 * joy);
    body.scale.y = 1 + Math.min(0, wave) * (0.074 * motion + 0.05 * joy) + hop * 0.26;
    body.position.y = 0.268 * body.scale.y + hop;
    body.rotation.x = -0.04 * joy - 0.07 * Math.cos(t * 8) * motion;
    head.position.y = 0.34 + 0.006 * Math.sin(t * 3.5);
    head.rotation.set(-0.144 - 0.164 * joy, 0.113 * Math.sin(t * 1.32), -0.12 * joy + 0.046 * Math.sin(t * 1.54));
    ears[0].rotation.z = 0.15 + 0.19 * Math.max(0, Math.sin(t * 2)) ** 9 + hop;
    ears[0].rotation.x = -0.16 - 0.32 * motion;
    ears[1].rotation.z = -1.23 - 0.11 * Math.sin(t * 2) - hop + joy * 0.24;
    ears[1].rotation.x = 0.38 + 0.05 * Math.cos(t * 2);
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}

export function duck() {
  const butter = 0xffd76b,
    marigold = 0xffbe45;
  const model = new T.Group();
  const body = joint(model, 0, 0.135, 0, (g) => {
    sculpt(
      g,
      0,
      0,
      -0.068,
      0.343,
      0.23,
      0.42,
      (x, y, z) => (y < 0.04 && z > 0.5 ? 0xffe598 : marigold),
      (x, y, z) => [x, y + 0.46 * Math.max(0, -z) ** 4, z]
    );
    puff(g, butter, 0, 0.089, -0.393, 0.132, 0.094, 0.162).rotation.x = 0.56;
  });
  let surface;
  const cheek = dyeBlend(butter, 0xff9053);
  const head = joint(body, 0, 0.281, 0.108, (g) => {
    surface = face(g, 0.348, 0.29, 0.296, (x, y, z) => {
      const d = 24 * (Math.abs(x) - 0.56) ** 2 + 36 * (y + 0.33) ** 2;
      return z > 0.4 ? cheek(Math.max(0, 1 - d) * 0.9) : butter;
    });
    // Soft, upturned bill with just one line of dark thread.
    sculpt(g, 0, -0.078, 0.294, 0.107, 0.05, 0.079, 0xfb8d42, (x, y, z) => [x, y + 0.28 * x * x, z]);
    stitch(
      g,
      0xb45b30,
      [-0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8].map((x) => [0.107 * x, -0.078 + 0.014 * x * x, 0.295 + 0.079 * Math.sqrt(1 - x * x)]),
      0.004
    );
    puff(g, butter, -0.012, 0.277, 0, 0.056, 0.102, 0.051).rotation.z = 0.71;
    puff(g, butter, 0.044, 0.275, -0.017, 0.043, 0.071, 0.036).rotation.z = -0.61;
  });
  const blink = buttons(head, surface, 0.147, -0.04, 0.031, -0.61);
  const wings = sides.map((s) =>
    joint(body, s * 0.269, 0.067, -0.036, (g) => {
      sculpt(g, s * 0.044, -0.061, -0.03, 0.104, 0.124, 0.248, butter, (x, y, z) => [x * (1 + 0.23 * z), y + 0.3 * z * z, z]);
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const paddle = Math.sin(t * 5.4) * motion;
    body.position.y = 0.135 + 0.013 * Math.sin(t * 3) + 0.034 * joy;
    body.rotation.set(0.028 * Math.sin(t * 2) - 0.05 * joy, 0.054 * paddle, 0.059 * paddle);
    head.rotation.set(-0.12 + 0.043 * paddle - 0.21 * joy, 0.17 * Math.sin(t * 1.7), 0.06 * Math.sin(t * 2) + joy * 0.126);
    for (const [i, s] of sides.entries()) wings[i].rotation.z = s * (0.07 + 0.055 * paddle + joy * (0.79 + 0.56 * Math.sin(t * 12)));
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}
