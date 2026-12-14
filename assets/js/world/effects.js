import * as T from "./three.module.min.js";
import { group, part, tau, randomizer, lit } from "./kit.js";
import { stars, ground, places, lookout } from "./island.js";

export function magic(scene, sky, lamps) {
  const rng = randomizer(830);
  const lampGlows = lamps.map((p) => sky.glow(scene, 0xffb347, ...p, 3.1));
  const beacon = sky.glow(scene, 0xffc364, 7.5, 6.25, -0.6, 5.9);
  const rotor = group(scene, 7.5, 6.25, -0.6);
  const ray = part(
    rotor,
    new T.ConeGeometry(1.64, 13, 18, 1, true),
    new T.MeshBasicMaterial({ color: 0xffeb95, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false }),
    0,
    0,
    6.5
  );
  ray.rotation.x = -Math.PI / 2;
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.255 : 0.543;
    shape[i ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a));
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: 0.102, bevelSegments: 1, bevelSize: 0.044, bevelThickness: 0.042 });
  const gold = lit(0xffb619);
  const glint = lit(0xffed7f);
  const constellation = group(scene);
  const gems = stars.map(([x, z]) => {
    const y = ground(x, z) + 1.28;
    const g = group(constellation, x, y, z);
    part(g, geo, gold);
    const face = part(g, geo, glint, 0, 0, 0.094);
    face.scale.set(0.78, 0.78, 0.63);
    sky.glow(g, 0xffc01c, 0, 0, 0, 2.5);
    return { g, x, y, z };
  });
  const dots = [];
  for (let i = 0; i < 145; i++) dots.push(rng(-14, 14), rng(0.35, 9), rng(-13, 13));
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const fireflies = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffec8d,
      size: 0.16,
      map: beacon.material.map,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
  scene.add(fireflies);

  const burst = group(scene);
  const sparks = Array.from({ length: 34 }, (_, i) => {
    const m = part(burst, new T.OctahedronGeometry(0.112), i % 2 ? glint : gold);
    m.vel = new T.Vector3(rng(-1, 1), rng(-0.1, 1.2), rng(-1, 1)).normalize().multiplyScalar(rng(2.3, 5.6));
    return m;
  });
  let age = 2;
  // Door markers use the same colours as their map pins. Depth testing hides them behind walls.
  const markers = [...places, lookout].map((place, i) => {
    const [x, z] = place.door ?? place.landing;
    const dot = group(scene, x, ground(x, z) + 0.64, z);
    part(dot, new T.CircleGeometry(0.146, 32), lit([0x46dbed, 0xff885f, 0xffc328, 0xff6792][i]));
    part(dot, new T.RingGeometry(0.146, 0.195, 32), lit(0xfffef5));
    part(dot, new T.RingGeometry(0.196, 0.22, 32), lit(0x45365c));
    return { place, dot };
  });
  function sparkle(gem) {
    burst.position.copy(gem.g.position);
    age = 0;
  }
  function animate(t, dt, night, camera, actor, scenic) {
    for (const { dot } of markers) {
      dot.visible = !scenic && dot.position.distanceTo(actor.position) > 1;
      dot.quaternion.copy(camera.quaternion);
      dot.scale.setScalar(T.MathUtils.clamp(camera.position.distanceTo(dot.position) * 0.028, 0.86, 1.65) * (1 + 0.075 * Math.sin(t * 3)));
    }
    lampGlows.forEach((g) => (g.material.opacity = night * 0.8));
    beacon.material.opacity = 0.15 + 0.78 * night;
    rotor.rotation.y = t * 0.76;
    ray.material.opacity = 0.17 * night;
    constellation.visible = !scenic;
    for (const [i, { g, y }] of gems.entries()) {
      g.rotation.y = t * 1.13 + i * 0.84;
      g.position.y = y + 0.18 * Math.sin(t * 2.4 + i);
    }
    fireflies.visible = !scenic;
    fireflies.position.y = Math.sin(t) * 0.4;
    fireflies.rotation.y = 0.06 * t;
    fireflies.material.opacity = 0.18 + 0.82 * night;
    age += dt;
    burst.visible = age < 0.86;
    if (burst.visible)
      for (const p of sparks) {
        p.position.copy(p.vel).multiplyScalar(age);
        p.position.y -= age * age * 3.8;
        p.scale.setScalar(1 - age / 0.86);
      }
  }
  return { gems, animate, sparkle, markers };
}

export function chimes() {
  let audio;
  let enabled = false;
  function play(notes) {
    if (!enabled) return;
    notes.forEach((note, i) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + 0.125 * i;
      osc.frequency.value = 440 * 2 ** (note / 12);
      osc.type = "sine";
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.078, t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }
  function toggle() {
    audio ??= new AudioContext();
    enabled = !enabled;
    if (enabled) {
      audio.resume();
      play([0, 4, 7]);
    }
    return enabled;
  }
  return { toggle, play };
}
