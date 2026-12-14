import * as T from "./three.module.min.js";
import { corgi, bunny, duck } from "./companions.js";
import { ground } from "./island.js";
import { part, lit } from "./kit.js";

// Each trail has a rest at either end. The first stop doubles as the photo spot.
export const friends = [
  {
    name: "Biscuit",
    species: "Corgi",
    reach: 1.95,
    make: corgi,
    landing: [-0.65, 4.49],
    angle: -0.075,
    pitch: 0.29,
    trail: [
      [-2.07, 4.39],
      [-3.56, 4.29],
    ],
    face: 0.14,
    eye: 0.58,
  },
  {
    name: "Mochi",
    species: "Bunny",
    reach: 1.95,
    make: bunny,
    landing: [0.62, 2.72],
    angle: 0.3,
    pitch: 0.4,
    trail: [
      [2.02, 2.33],
      [3.56, 1.81],
    ],
    face: 0.05,
    eye: 0.58,
  },
  {
    name: "Pip",
    species: "Duck",
    reach: 3.25,
    make: duck,
    landing: [1.43, 3.37],
    angle: -0.52,
    pitch: 0.5,
    trail: [
      [3.42, 4.28],
      [3.92, 5.85],
    ],
    face: -0.7,
    eye: 0.36,
  },
];

function heartShape() {
  const s = new T.Shape();
  s.moveTo(0, -0.14);
  s.bezierCurveTo(-0.39, 0.12, -0.09, 0.23, 0, 0.09);
  s.bezierCurveTo(0.09, 0.23, 0.39, 0.12, 0, -0.14);
  return new T.ShapeGeometry(s);
}

export function pets(scene, canStand) {
  const heart = part(scene, heartShape(), lit(0xff4677));
  const companions = friends.map((info, i) => {
    const { model, animate } = info.make();
    scene.add(model);
    const swims = info.make === duck;
    const shadow = part(
      scene,
      new T.CircleGeometry(0.4, 20),
      new T.MeshBasicMaterial({ color: 0x39243b, transparent: true, opacity: 0.2, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.y = swims ? 0.8 : 0.96;
    const rings = [];
    if (swims)
      for (let j = 0; j < 2; j++) {
        const wave = part(
          scene,
          new T.RingGeometry(0.46, 0.49, 32),
          new T.MeshBasicMaterial({ color: 0xe3fffd, transparent: true, depthWrite: false })
        );
        wave.rotation.x = -Math.PI / 2;
        rings.push(wave);
      }
    const [[x, z], [endX, endZ]] = info.trail;
    const place = new T.Vector3(x, swims ? 0.15 : ground(x, z) + 0.084, z);
    model.position.copy(place);
    model.rotation.y = info.face;
    const end = new T.Vector3(endX, 0, endZ);
    const target = new T.Vector3();
    const step = new T.Vector3();
    const away = new T.Vector3();
    function update(t, dt, player, pose, joy, reduced) {
      const posing = pose?.info === info;
      const phase = t / (info.make === bunny ? 2.45 : 3.1) + i * 0.35;
      const stationary = posing || reduced;
      if (swims) {
        if (stationary) target.copy(place);
        else target.set(end.x + 0.41 * Math.sin(phase), 0, end.z - 1.32 * Math.cos(phase));
      } else {
        const progress = 1 - T.MathUtils.smoothstep(Math.cos(phase), -0.78, 0.78);
        const clearBank = info.make === bunny && pose?.info.make === duck;
        target.lerpVectors(place, end, clearBank ? 1 : stationary ? 0 : progress);
      }
      if (!swims && !posing && player.y < ground(player.x, player.z) + 1) {
        // Step aside along the trail when the explorer walks up to a pet.
        away.subVectors(target, player).setY(0);
        if (away.lengthSq() < 0.92 ** 2) {
          if (away.lengthSq() < 1e-6) away.subVectors(place, end).setY(0);
          step.copy(player).add(away.setLength(0.92));
          if (canStand(step.x, step.z)) target.copy(step);
        }
      }
      target.y = swims ? 0.15 : ground(target.x, target.z) + 0.084;
      const p = model.position;
      const dx = target.x - p.x,
        dz = target.z - p.z;
      const motion = reduced ? 0 : Math.min(1, Math.hypot(dx, dz) * (swims ? 13 : 8));
      const yaw = !posing && motion > (swims ? 0.11 : 0.28) ? Math.atan2(dx, dz) : info.face;
      const d = yaw - model.rotation.y;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 8);
      model.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k;
      p.lerp(target, k);
      if (!swims) p.y = ground(p.x, p.z) + 0.084;
      shadow.position.set(p.x, p.y + (swims ? 0.01 : 0.036), p.z);

      rings.forEach((wave, j) => {
        const age = (t * 0.59 + j * 0.5 + 0.07) % 1;
        wave.position.set(p.x, 0.169, p.z);
        wave.scale.setScalar(0.81 + 0.85 * age);
        wave.material.opacity = (1 - age) * 0.73;
      });
      animate(t + i * 0.54, motion, joy);
    }
    return { info, model, place, update };
  });
  function update(t, dt, player, pose, joy, camera, reduced) {
    heart.visible = false;
    for (const friend of companions) {
      const posing = friend === pose;
      friend.update(t, dt, player, pose, posing ? joy : 0, reduced);
      if (posing && joy > 0.02) {
        const { position: p } = friend.model;
        heart.visible = true;
        heart.position.set(p.x, p.y + friend.info.eye * 2 + 0.49 + Math.sin(t * 4) * 0.06, p.z);
        heart.quaternion.copy(camera.quaternion);
        heart.scale.setScalar(joy * (0.86 + 0.08 * Math.sin(t * 7)));
      }
    }
  }
  function nearby(player) {
    let best = Infinity,
      closest = null;
    for (const friend of companions) {
      const d = player.distanceTo(friend.model.position);
      if (d < friend.info.reach && d < best) {
        best = d;
        closest = friend;
      }
    }
    return closest;
  }
  return { companions, update, nearby };
}
