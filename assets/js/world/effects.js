import * as T from "./three.module.min.js";
import { group, part, tau, randomizer, lit } from "./kit.js";
import { stars, ground } from "./island.js";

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
  const gems = stars.map(([x, z]) => {
    const y = ground(x, z) + 1.28;
    const g = group(scene, x, y, z);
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
  const fireflies = new T.Points(dust, new T.PointsMaterial({ color: 0xffec8d, size: 0.095, transparent: true, depthWrite: false }));
  scene.add(fireflies);

  const burst = group(scene);
  const sparks = Array.from({ length: 34 }, (_, i) => {
    const m = part(burst, new T.OctahedronGeometry(0.112), i % 2 ? glint : gold);
    m.vel = new T.Vector3(rng(-1, 1), rng(-0.1, 1.2), rng(-1, 1)).normalize().multiplyScalar(rng(2.3, 5.6));
    return m;
  });
  let age = 2;
  // An alpine aurora unfurls when all five pieces have been found.
  const curtain = new T.BufferGeometry();
  const pos = [],
    uv = [],
    index = [];
  for (let i = 0; i <= 160; i++) {
    const angle = (i * tau) / 160;
    const r = 32 + 4 * Math.sin(5 * angle);
    const y = 1.8 * Math.sin(angle * 6) - 2.6;
    for (const j of [0, 1]) {
      pos.push(r * Math.sin(angle), y + j * 17, r * Math.cos(angle));
      uv.push(i / 160, j);
    }
    const k = i * 2;
    if (i < 160) index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  curtain.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  curtain.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  curtain.setIndex(index);
  const aurora = part(
    scene,
    curtain,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { t: { value: 0 }, power: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float t,power;varying vec2 v;
      void main(){
        float x=v.x*6.28318;float y=v.y;
        float n=sin(x*6.+t*.41)+.5*sin(9.*x-t*.4);
        float band=y-.22-.087*n;
        float strength=.43+.12*cos(163.*x+n)+.11*sin(113.*x+2.*n)+.07*sin(x*297.);
        vec3 c=mix(vec3(.03,1.,.68),vec3(.66,.18,1.),smoothstep(.0,.65,y));
        gl_FragColor=vec4(c,power*strength*exp(-abs(band)*(band<0.?27.:5.))*smoothstep(.0,.08,y));
      }`,
    })
  );
  function sparkle(gem) {
    burst.position.copy(gem.g.position);
    age = 0;
  }
  function animate(t, dt, night, complete) {
    lampGlows.forEach((g) => (g.material.opacity = night * 0.8));
    beacon.material.opacity = 0.15 + 0.78 * night;
    rotor.rotation.y = t * 0.76;
    ray.material.opacity = 0.17 * night;
    for (const [i, { g, y }] of gems.entries()) {
      g.rotation.y = t * 1.13 + i * 0.84;
      g.position.y = y + 0.18 * Math.sin(t * 2.4 + i);
    }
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
    aurora.visible = complete && night > 0.01;
    aurora.material.uniforms.t.value = t;
    aurora.material.uniforms.power.value = night;
  }
  return { gems, animate, sparkle };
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
