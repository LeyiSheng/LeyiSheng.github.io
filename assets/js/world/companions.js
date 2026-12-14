import * as T from "./three.module.min.js";
import { at, bake, lit, part, triangles } from "./kit.js";

const white = 0xfffcf3,
  blush = 0xff8894,
  ink = 0x23182a;
const fur = new T.SphereGeometry(1, 14, 10);
const small = new T.SphereGeometry(1, 10, 6);
const detail = new T.SphereGeometry(1, 8, 4);
const glint = lit(0xfffaff);

// Paint in joint-local space, then collapse everything that moves together.
// Moving pets must stay out of Sky Isle's static shadow map.
function joint(parent, x, y, z, paint) {
  const parts = new T.Group();
  paint(parts);
  const pivot = bake(parts);
  for (const mesh of pivot.children) mesh.castShadow = false;
  return at(parent, pivot, x, y, z);
}
function oval(g, color, x, y, z, w, h = w, d = w) {
  const extent = Math.max(w, h, d);
  const mesh = part(g, extent < 0.043 ? detail : extent < 0.22 ? small : fur, color, x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

// Both eyes blink around one horizontal pivot. Catchlights stay legible at night.
function eyes(head, spacing, y, z, size, phase) {
  const pair = joint(head, 0, y, z, (g) => {
    for (const sign of [-1, 1]) {
      const eye = new T.Group();
      at(g, eye, spacing * sign, 0, 0);
      eye.rotation.y = sign * 0.39;
      oval(eye, ink, 0, 0, 0, 0.87 * size, 1.08 * size, 0.62 * size);
      oval(eye, 0x995844, 0, -0.51 * size, 0.48 * size, 0.49 * size, 0.28 * size, 0.088 * size);
      oval(eye, glint, -0.22 * size, 0.39 * size, 0.55 * size, 0.29 * size);
      oval(eye, glint, 0.29 * size, -0.34 * size, 0.59 * size, 0.115 * size);
    }
  });
  return (t, joy) => {
    const open = joy > 0.05 ? 1 : T.MathUtils.smoothstep(Math.abs(Math.cos(0.87 * t + phase)), 0, 0.085);
    pair.scale.y = 0.085 + 0.915 * open * (1 - 0.17 * joy);
  };
}

export function corgi() {
  const ginger = 0xffa648,
    cream = 0xffefc0,
    teal = 0x16b7ac;
  const model = new T.Group();
  const body = joint(model, 0, 0.32, 0, (g) => {
    oval(g, ginger, 0, 0.006, -0.054, 0.266, 0.22, 0.432);
    oval(g, cream, 0, -0.06, 0.018, 0.239, 0.161, 0.358);
    oval(g, white, 0, 0, 0.216, 0.211, 0.193, 0.174);
    oval(g, teal, 0, 0.089, 0.216, 0.259, 0.082, 0.206);
    triangles(g, [[[-0.181, 0.07, 0.379], [0.181, 0.07, 0.379], [0, -0.094, 0.395], teal]]);
    oval(g, 0xffcd42, 0, -0.002, 0.406, 0.042, 0.042, 0.014);
    for (const sign of [-1, 1]) oval(g, teal, 0.244, 0.09 + sign * 0.036, 0.09, 0.061, 0.048, 0.111).rotation.x = sign * 0.5;
  });
  const tail = joint(body, 0, 0.07, -0.388, (g) => {
    oval(g, ginger, 0, 0.045, -0.105, 0.094, 0.091, 0.149).rotation.x = 0.5;
    oval(g, white, 0, 0.12, -0.219, 0.071, 0.079, 0.086);
  });
  const feet = [-1, 1].map((side) =>
    joint(model, 0, 0.224, 0, (g) => {
      for (const end of [-1, 1]) {
        const x = 0.158 * side * end,
          z = 0.254 * end - 0.017;
        oval(g, ginger, x, -0.036, z, 0.097, 0.14, 0.106);
        oval(g, white, x, -0.145, z + 0.02, 0.092, 0.079, 0.117);
      }
    })
  );
  const head = joint(body, 0, 0.314, 0.211, (g) => {
    oval(g, ginger, 0, 0, 0, 0.337, 0.279, 0.287);
    oval(g, white, 0, 0.068, 0.145, 0.074, 0.203, 0.154);
    oval(g, white, 0, -0.115, 0.068, 0.302, 0.164, 0.24);
    oval(g, ink, 0, -0.122, 0.297, 0.088, 0.078, 0.046);
    oval(g, 0xff6186, 0, -0.17, 0.33, 0.053, 0.066, 0.023);
    for (const s of [-1, 1]) {
      oval(g, white, s * 0.067, -0.069, 0.277, 0.105, 0.079, 0.071);
      oval(g, blush, s * 0.219, -0.066, 0.222, 0.056, 0.027, 0.018).rotation.y = s * 0.61;
      oval(g, cream, s * 0.15, 0.117, 0.216, 0.056, 0.03, 0.026).rotation.y = s * 0.46;
    }
    oval(g, ink, 0, -0.029, 0.342, 0.064, 0.044, 0.043);
    oval(g, 0x826474, -0.017, -0.013, 0.379, 0.024, 0.01, 0.008);
  });
  const blink = eyes(head, 0.153, 0.024, 0.253, 0.061, 0.19);
  const ear = new T.Shape();
  ear.moveTo(-0.136, 0);
  ear.quadraticCurveTo(-0.06, 0.304, 0, 0.304);
  ear.quadraticCurveTo(0.06, 0.304, 0.136, 0);
  ear.closePath();
  const shell = new T.ExtrudeGeometry(ear, { depth: 0.042, bevelSize: 0.017, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 6 });
  const ears = [-1, 1].map((s) =>
    joint(head, s * 0.192, 0.147, -0.049, (g) => {
      part(g, shell, ginger);
      part(g, shell, 0xf88972, 0, 0.032, 0.037).scale.set(0.64, 0.68, 0.47);
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const step = Math.sin(t * 10.5) * motion;
    const pep = Math.sin(t * 13) * joy;
    body.position.y = 0.32 + 0.008 * Math.sin(3 * t) + 0.038 * Math.abs(step) + 0.044 * Math.abs(pep);
    head.rotation.set(-0.103 + 0.055 * step - 0.19 * joy, 0.14 * Math.sin(1.7 * t), 0.056 * Math.sin(2.1 * t) + joy * 0.205);
    tail.rotation.y = Math.sin(t * 8.3) * 0.51 + joy * 0.7 * Math.sin(t * 17);
    tail.rotation.x = joy * 0.32;
    for (let i = 0; i < 2; i++) {
      feet[i].position.y = 0.224 + Math.max(0, i ? step : -step) * 0.061;
      feet[i].position.z = (i ? -1 : 1) * motion * 0.093 * Math.cos(t * 10.5);
      ears[i].rotation.z = (i ? -1 : 1) * (0.32 + 0.043 * Math.sin(t * 3 + i) + 0.18 * joy + 0.071 * pep);
    }
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}

export function bunny() {
  const model = new T.Group();
  const body = joint(model, 0, 0.291, 0, (g) => {
    oval(g, white, 0, 0, -0.045, 0.216, 0.24, 0.263);
    oval(g, 0xffdfd9, 0, -0.044, 0.104, 0.159, 0.155, 0.122);
    oval(g, white, 0, -0.027, -0.306, 0.119);
    for (const s of [-1, 1]) {
      oval(g, white, s * 0.156, -0.071, -0.13, 0.1, 0.169, 0.14);
      oval(g, white, s * 0.149, -0.211, 0.032, 0.103, 0.08, 0.178);
      oval(g, white, s * 0.132, 0.002, 0.152, 0.064, 0.118, 0.076).rotation.z = s * 0.34;
    }
  });
  const head = joint(body, 0, 0.298, 0.076, (g) => {
    oval(g, white, 0, 0, 0, 0.312, 0.246, 0.252);
    for (const s of [-1, 1]) {
      oval(g, white, s * 0.173, -0.069, 0.062, 0.152, 0.129, 0.144);
      oval(g, blush, s * 0.191, -0.057, 0.197, 0.053, 0.031, 0.02).rotation.y = 0.59 * s;
      oval(g, 0xffe9e0, s * 0.041, -0.061, 0.239, 0.059, 0.049, 0.031);
      oval(g, 0x673847, s * 0.017, -0.071, 0.268, 0.021, 0.007, 0.005).rotation.z = 0.42 * s;
    }
    oval(g, 0xea698a, 0, -0.026, 0.266, 0.029, 0.022, 0.019);
  });
  const blink = eyes(head, 0.133, 0.008, 0.226, 0.054, 0.91);
  const ears = [-1, 1].map((s) =>
    joint(head, s * 0.116, 0.171, -0.03, (g) => {
      oval(g, white, 0, 0.184, 0, 0.097, 0.247, 0.078);
      oval(g, 0xff9caa, 0, 0.193, 0.045, 0.059, 0.179, 0.042);
      // A small mint sprig tucked behind one ear.
      if (s === 1) {
        oval(g, 0x62c25b, 0.069, 0.053, 0.059, 0.051, 0.124, 0.04).rotation.z = -0.89;
        oval(g, 0xa4e359, -0.041, 0.068, 0.079, 0.049, 0.108, 0.035).rotation.z = 0.46;
        oval(g, 0xffb035, 0.004, 0.015, 0.102, 0.046);
      }
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const phase = t * 8.6;
    const hop = Math.max(0, Math.sin(phase)) * (0.159 * motion + 0.191 * joy);
    const crouch = Math.min(0, Math.sin(phase)) * (motion + joy) * 0.088;
    body.scale.y = 1 + crouch + hop * 0.18;
    body.position.y = 0.291 * body.scale.y + hop;
    body.rotation.x = -0.1 * joy - 0.17 * Math.cos(phase) * motion;
    head.position.y = 0.298 + 0.009 * Math.sin(t * 3.4);
    head.rotation.set(-0.147 - 0.21 * joy, 0.15 * Math.sin(1.3 * t), -0.156 * joy + 0.057 * Math.sin(1.46 * t));
    for (let i = 0; i < 2; i++) {
      const twitch = Math.max(0, Math.sin(t * 1.7 + i * 2)) ** 9;
      ears[i].rotation.z = (i ? -1 : 1) * (0.19 + 0.23 * twitch + 0.092 * i + hop);
      ears[i].rotation.x = -0.13 - 0.49 * motion - 0.25 * joy + 0.7 * hop;
    }
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}

export function duck() {
  const gold = 0xffdc45,
    lemon = 0xffec81,
    orange = 0xff8329;
  const model = new T.Group();
  const body = joint(model, 0, 0.113, 0, (g) => {
    oval(g, gold, 0, 0, -0.046, 0.264, 0.205, 0.36);
    oval(g, lemon, 0, 0.069, -0.308, 0.135, 0.088, 0.194).rotation.x = 0.57;
    oval(g, 0xfff3af, 0, -0.025, 0.137, 0.2, 0.161, 0.173);
  });
  const head = joint(body, 0, 0.288, 0.117, (g) => {
    oval(g, lemon, 0, 0, 0, 0.254, 0.239, 0.236);
    oval(g, gold, -0.019, 0.239, -0.04, 0.042, 0.115, 0.045).rotation.x = -0.66;
    oval(g, lemon, 0.046, 0.222, -0.024, 0.029, 0.083, 0.036).rotation.z = -0.62;
    for (const s of [-1, 1]) {
      oval(g, blush, s * 0.163, -0.048, 0.172, 0.046, 0.024, 0.015).rotation.y = 0.65 * s;
    }
    oval(g, 0xea6028, 0, -0.083, 0.254, 0.102, 0.031, 0.096);
    oval(g, orange, 0, -0.055, 0.262, 0.116, 0.035, 0.098);
    for (const s of [-1, 1]) oval(g, 0xa94522, s * 0.037, -0.025, 0.267, 0.009, 0.007, 0.015);
  });
  const blink = eyes(head, 0.112, 0.014, 0.21, 0.046, -0.61);
  const wings = [-1, 1].map((s) =>
    joint(body, s * 0.196, 0.084, -0.035, (g) => {
      oval(g, lemon, s * 0.061, -0.067, -0.019, 0.081, 0.125, 0.205).rotation.x = 0.13;
      oval(g, lemon, s * 0.07, -0.1, -0.127, 0.069, 0.081, 0.149).rotation.x = 0.41;
    })
  );
  function animate(t, motion = 0, joy = 0) {
    const paddle = Math.sin(t * 6) * motion;
    const flap = 0.5 + 0.5 * Math.sin(18 * t);
    body.position.y = 0.113 + 0.012 * Math.sin(t * 3) + 0.052 * joy;
    body.rotation.set(0.033 * Math.sin(2 * t) - 0.085 * joy, 0.052 * paddle, 0.054 * paddle);
    head.rotation.set(-0.04 + 0.072 * paddle - 0.29 * joy, 0.16 * Math.sin(1.9 * t), 0.061 * Math.sin(2.64 * t) + joy * 0.109);
    for (let i = 0; i < 2; i++) wings[i].rotation.z = (i ? 1 : -1) * (0.06 + 0.053 * paddle + joy * (0.29 + 1.37 * flap));
    blink(t, joy);
  }
  animate(0);
  return { model, animate };
}
