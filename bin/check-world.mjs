// Run with Node 22.7+ after moving scenery or changing a landing spot.
import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "../assets/js/world/three.module.min.js";
import { buildIsland, ground, home, lookout, places, stars, stops, satellite } from "../assets/js/world/island.js";
import { friends, pets } from "../assets/js/world/pets.js";
import { navigation } from "../assets/js/world/navigation.js";

const { obstacles } = buildIsland(new Scene());
const { canStand, canFly, cruise, walk } = navigation(obstacles);
const targets = [...places.map((p) => p.door), ...stars, lookout.landing, ...stops.map((s) => s.landing), ...friends.map((f) => f.landing)];
for (const point of targets) assert(canStand(...point), "Obstructed landing: " + point);
for (const o of obstacles) {
  const x = o.x + (o.dx ?? 0) / 2,
    z = o.z + (o.dz ?? 0) / 2;
  assert(!canStand(x, z) && !canFly(x, o.top - 0.1, z), "Missing collider: " + [x, z]);
  assert(canFly(x, 12, z));
}
assert(!canStand(3.88, 5.4) && !canStand(4.1, 9.35), "Pond or stream can be entered");
const pals = pets(new Scene(), canStand);
const camera = new PerspectiveCamera();
const player = new Vector3(home.landing[0], 0.085, home.landing[1]);
for (const {
  landing: [x, z],
  name,
} of friends) {
  assert(
    stars.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > 1.08),
    name + " greeting collects a star"
  );
}
// Exercise a complete loop using the same paths and easing as the live scene.
for (let i = 0; i < 620; i++) {
  pals.update(i / 30, 1 / 30, player, null, 0, camera, false);
  for (const { model, info } of pals.companions) {
    const { x, z } = model.position;
    if (info.species === "Duck") assert(Math.hypot(x - 3.88, (z - 5.4) / 1.3) < 1.68, "Duck left the pond");
    else assert(canStand(x, z), info.name + " trail obstructed");
  }
}
const bank = { x: 1, z: 5.4 };
walk(bank, 7, 0);
assert(bank.x < 1.5, "Walked across pond");
const fence = { x: -3, z: 4.4 };
walk(fence, 0, 2);
assert(fence.z < 5.35, "Walked through fence");

// Replay a grid walk to catch destinations cut off by newly placed fences or trees.
const step = 0.1;
const key = (x, z) => Math.round(x / step) * 1000 + Math.round(z / step);
const seen = new Set();
const queue = [{ x: home.landing[0], z: home.landing[1] }];
for (const p of queue) {
  for (const [dx, dz] of [
    [step, 0],
    [-step, 0],
    [0, step],
    [0, -step],
  ]) {
    const id = key(p.x + dx, p.z + dz);
    if (seen.has(id)) continue;
    const q = { ...p };
    walk(q, dx, dz);
    if (Math.hypot(q.x - p.x - dx, q.z - p.z - dz) > 1e-6) continue;
    seen.add(id);
    queue.push(q);
  }
}
for (const [x, z] of targets) if (!satellite(x, z)) assert(seen.has(key(x, z)), "Unreachable on foot: " + [x, z]);
const points = targets.map(([x, z]) => new Vector3(x, ground(x, z), z));
for (const a of points)
  for (const b of points) {
    const y = cruise(a, b);
    for (let i = 0; i <= 100; i++) {
      const p = a.clone().lerp(b, i / 100);
      assert(canFly(p.x, y, p.z), "Obstructed flight: " + [p.x, p.z]);
    }
  }
console.log("Sky Isle: walking routes, animal trails, water, obstacles and island flights passed.");
