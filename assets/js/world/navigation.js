import { MathUtils } from "./three.module.min.js";
import { onLand, jetty, satellite, ground } from "./island.js";

const boots = 0.36;
// Distance to the edge of a trunk, a wall or a whole run of railing, including its ends.
function gap(x, z, o) {
  let u = x - o.x,
    v = z - o.z;
  if (o.dx !== undefined) {
    const t = MathUtils.clamp((u * o.dx + v * o.dz) / (o.dx ** 2 + o.dz ** 2), 0, 1);
    u -= t * o.dx;
    v -= t * o.dz;
  }
  return Math.hypot(u, v) - o.r;
}
export function navigation(obstacles) {
  function canStand(x, z) {
    return (onLand(x, z) || jetty(x, z) || !!satellite(x, z)) && obstacles.every((o) => gap(x, z, o) >= boots);
  }
  // Take small steps, sliding along a bank or railing when the diagonal is blocked.
  function walk(p, dx, dz) {
    const steps = Math.ceil(Math.hypot(dx, dz) / 0.09);
    for (let i = 0; i < steps; i++) {
      const x = p.x + dx / steps,
        z = p.z + dz / steps;
      if (canStand(x, z)) {
        p.x = x;
        p.z = z;
      } else if (dx && canStand(x, p.z)) p.x = x;
      else if (dz && canStand(p.x, z)) p.z = z;
      else break;
    }
  }
  // A jetpack may pass above a solid object, but not through it during takeoff.
  function canFly(x, y, z) {
    return obstacles.every((o) => y > o.top + 0.08 || gap(x, z, o) >= boots);
  }
  function altitude(x, z) {
    const base = 4.6 + ground(x, z) * 0.6;
    let y = base;
    for (const o of obstacles) {
      if (o.top < base - 0.5) continue;
      const fade = MathUtils.smoothstep(gap(x, z, o), 1, 4);
      y = Math.max(y, MathUtils.lerp(o.top + 0.65, base, fade));
    }
    return y;
  }
  // Lift off and touch down vertically; cross the route above its highest canopy.
  function cruise(start, end) {
    let y = Math.max(start.y, end.y) + 2.6;
    const n = Math.ceil(start.distanceTo(end) * 2);
    for (let i = 1; i <= n; i++) {
      y = Math.max(y, altitude(MathUtils.lerp(start.x, end.x, i / n), MathUtils.lerp(start.z, end.z, i / n)));
    }
    return y;
  }
  return { canStand, canFly, walk, altitude, cruise };
}
