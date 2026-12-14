import * as T from "./three.module.min.js";

export const tau = Math.PI * 2;
export function randomizer(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return a + ((b - a) * seed) / 4294967296;
  };
}
export function at(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export const group = (parent, ...xyz) => at(parent, new T.Group(), ...xyz);
const paints = new Map();
export function paint(color) {
  if (color.isMaterial) return color;
  if (!paints.has(color)) paints.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
  return paints.get(color);
}
export const lit = (color) => new T.MeshBasicMaterial({ color });
export function part(parent, geo, color, ...xyz) {
  return at(parent, new T.Mesh(geo, paint(color)), ...xyz);
}
const cube = new T.BoxGeometry();
const stone = new T.DodecahedronGeometry(1);
export function box(p, c, x, y, z, w, h, d) {
  const m = part(p, cube, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function rock(p, c, x, y, z, w, h = w, d = w) {
  const m = part(p, stone, c, x, y, z);
  m.scale.set(w, h, d);
  m.rotation.y = x + z;
  return m;
}
export const pole = (p, c, x, y, z, r, h, top = r, n = 8) => part(p, new T.CylinderGeometry(top, r, h, n), c, x, y, z);
export function beam(p, c, a, b, w, h = w) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b);
  const m = box(p, c, ...start.lerp(end, 0.5).toArray(), w, h, new T.Vector3(...a).distanceTo(end));
  m.lookAt(end);
  return m;
}
export function triangles(parent, faces) {
  const pos = [],
    colors = [];
  for (const [a, b, c, color] of faces) {
    pos.push(...a, ...b, ...c);
    const rgb = new T.Color(color).toArray();
    colors.push(...rgb, ...rgb, ...rgb);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }));
  parent.add(m);
  return m;
}

// Flatten the painted diorama into shared vertex-color buffers once. Keep moving parts separate.
export function bake(source) {
  source.updateMatrixWorld(true);
  const groups = new Map();
  const v = new T.Vector3(),
    n = new T.Vector3(),
    normal = new T.Matrix3(),
    c = new T.Color();
  source.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry,
      mat = m.material;
    if (Array.isArray(mat) || mat.transparent || mat.map) throw new Error("Only solid pieces can be baked");
    const glow = mat.isMeshBasicMaterial || mat.emissive?.getHex() > 0;
    const key = glow ? "lit" : "matte";
    if (!groups.has(key)) groups.set(key, { positions: [], normals: [], colors: [], indices: [] });
    const data = groups.get(key);
    const offset = data.positions.length / 3;
    normal.getNormalMatrix(m.matrixWorld);
    const attr = g.attributes;
    for (let i = 0; i < attr.position.count; i++) {
      v.fromBufferAttribute(attr.position, i).applyMatrix4(m.matrixWorld);
      data.positions.push(v.x, v.y, v.z);
      n.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normal);
      data.normals.push(n.x, n.y, n.z);
      if (attr.color) c.fromBufferAttribute(attr.color, i);
      else c.copy(mat.color);
      if (mat.emissive) c.add(mat.emissive);
      data.colors.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < (g.index?.count ?? attr.position.count); i++) data.indices.push(offset + (g.index ? g.index.getX(i) : i));
  });
  const result = new T.Group();
  for (const [key, data] of groups) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(data.positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(data.normals, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(data.colors, 3));
    g.setIndex(data.indices);
    const lit = key === "lit";
    const m = new T.Mesh(
      g,
      lit
        ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
        : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    );
    m.castShadow = m.receiveShadow = !lit;
    result.add(m);
  }
  return result;
}
