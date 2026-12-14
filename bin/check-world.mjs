// Run with Node 22.7+ after moving scenery or changing a landing spot.
import assert from "node:assert/strict";
import { Scene, Vector3 } from "../assets/js/world/three.module.min.js";
import { buildIsland, ground, home, lookout, places, stars, stops, satellite } from "../assets/js/world/island.js";
import { navigation } from "../assets/js/world/navigation.js";

const { obstacles } = buildIsland(new Scene());
const { canStand, canFly, cruise, walk } = navigation(obstacles);
const targets = [...places.map((p) => p.door), ...stars, lookout.landing, ...stops.map((s) => s.landing)];
for (const point of targets) assert(canStand(...point), "Obstructed landing: " + point);
for (const o of obstacles) {
  const x = o.x + (o.dx ?? 0) / 2,
    z = o.z + (o.dz ?? 0) / 2;
  assert(!canStand(x, z) && !canFly(x, o.top - 0.1, z), "Missing collider: " + [x, z]);
  assert(canFly(x, 12, z));
}
assert(!canStand(3.88, 5.4) && !canStand(4.1, 9.35), "Pond or stream can be entered");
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
console.log("Sky Isle: walking routes, water, obstacles and island flights passed.");
