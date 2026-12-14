import * as T from "./three.module.min.js";
import { randomizer, group, pole, at, rock, part, bake, tau } from "./kit.js";

function balloon(x, y, z, s) {
  const raw = new T.Group();
  const panels = 16;
  const red = new T.MeshLambertMaterial({ color: 0xff6049, side: T.DoubleSide });
  const cream = new T.MeshLambertMaterial({ color: 0xffecb7, side: T.DoubleSide });
  for (let i = 0; i < panels; i++) {
    const points = [
      [0.41, -2.16],
      [0.62, -1.8],
      [1.46, -0.62],
      [1.58, 0.02],
      [1.53, 0.54],
      [1.26, 1.01],
      [0.82, 1.39],
      [0.1, 1.54],
    ];
    part(
      raw,
      new T.LatheGeometry(
        points.map((a) => new T.Vector2(...a)),
        2,
        (i * tau) / panels,
        tau / panels
      ),
      i % 2 ? red : cream
    );
  }
  pole(raw, 0xab5e26, 0, -2.18, 0, 0.43, 0.14);
  pole(raw, 0x845032, 0, -3.02, 0, 0.37, 0.53, 0.47);
  pole(raw, 0xffbf60, 0, -2.79, 0, 0.49, 0.085);
  for (let i = 0; i < 4; i++) pole(raw, 0x583848, Math.sin(i * 1.57) * 0.4, -2.44, Math.cos(i * 1.57) * 0.4, 0.03, 0.72);
  const b = bake(raw);
  b.position.set(x, y, z);
  b.scale.setScalar(s);
  return b;
}

export function sky(scene) {
  const rng = randomizer(317);
  // Gradient sky follows world elevation as the camera tilts.
  const dome = new T.Mesh(
    new T.SphereGeometry(110, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 } },
      vertexShader: `varying vec3 vDir;
      void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vDir;uniform float night;
      void main(){
        vec3 d=normalize(vDir);
        float h=smoothstep(-.65,.08,d.y);
        float glow=pow(max(0.,dot(d,normalize(vec3(-.8,.17,-1.)))),6.);
        vec3 day=mix(vec3(.99,.83,.84),vec3(.29,.69,.98),h);
        day=mix(day,vec3(.72,.91,1.),.67*exp(-36.*pow(abs(d.y+.31),2.)));
        vec3 dusk=mix(vec3(.31,.23,.53),vec3(.019,.039,.16),h);
        gl_FragColor=vec4(mix(day+glow*vec3(.2,.08,0.),dusk+glow*vec3(.085,.06,.13),night),1.);
      }`,
    })
  );
  scene.add(dome);
  const clouds = new T.Group();
  for (let i = 0; i < 51; i++) {
    const a = i * 2.4,
      d = rng(27, 72),
      z = Math.sin(a) * d,
      x = Math.cos(a) * d,
      y = rng(-17, 2);
    const s = rng(1.25, 3.5);
    if (z > 0 && Math.abs(x) < 23 && d < 50) continue;
    for (let j = 0; j < 7; j++) {
      const r = rng(0.8, 1.45) * s;
      rock(clouds, 0xfff7f7, x + rng(-2, 2) * s, y + rng(-0.23, 0.4) * s, z + rng(-1.1, 1.1) * s, r * 1.5, r * 0.73, r);
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = rng(14, 39);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    for (let j = 0; j < 5; j++) rock(clouds, 0xfffaf6, x + rng(-3, 3), rng(-15, -12), z + rng(-1.5, 1.5), rng(1.8, 4.2), rng(1.1, 2.8), 2.7);
  }
  const cloudBank = bake(clouds);
  cloudBank.children[0].castShadow = cloudBank.children[0].receiveShadow = false;
  scene.add(cloudBank);
  // Small outlying sky isles disappear into the haze.
  const far = new T.Group();
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13 + 0.13,
      d = rng(36, 54);
    const g = group(far, Math.cos(a) * d, rng(-6, 4), Math.sin(a) * d);
    g.scale.setScalar(rng(0.44, 1.36));
    pole(g, 0x69718c, 0, -2.74, 0, 0.1, 5.25, 3.45, 9);
    pole(g, 0x81a986, 0, -0.1, 0, 3.48, 0.6, 3.42, 9);
    for (let j = 0; j < 7; j++) {
      const x = rng(-2, 2),
        z = rng(-2, 2),
        h = rng(1, 4);
      pole(g, 0x287567, x, h * 0.5, z, h * 0.24, h, 0, 6);
    }
  }
  const isles = bake(far);
  isles.children[0].castShadow = isles.children[0].receiveShadow = false;
  scene.add(isles);
  const balloons = [balloon(14.5, 5.95, -7, 1.05), balloon(-19, 6.5, -17, 0.83), balloon(18, 6.7, 23, 1.3)];
  scene.add(...balloons);

  const tex = document.createElement("canvas");
  tex.width = tex.height = 96;
  const ctx = tex.getContext("2d");
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, a] of [
    [0, 1],
    [0.14, 0.71],
    [0.42, 0.24],
    [1, 0],
  ])
    g.addColorStop(t, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const glowTexture = new T.CanvasTexture(tex);
  function glow(parent, color, x, y, z, size) {
    const m = at(
      parent,
      new T.Sprite(new T.SpriteMaterial({ color, map: glowTexture, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })),
      x,
      y,
      z
    );
    m.scale.set(size, size, 1);
    return m;
  }

  const positions = [];
  for (let i = 0; i < 1960; i++) {
    const p = new T.Vector3(rng(-1, 1), rng(-1, 1), rng(-1, 1)).normalize().multiplyScalar(90);
    positions.push(...p.toArray());
  }
  const space = new T.BufferGeometry();
  space.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const stars = new T.Points(space, new T.PointsMaterial({ size: 0.27, transparent: true, depthWrite: false, fog: false, color: 0xfff7e2 }));
  scene.add(stars);
  const moon = part(scene, new T.SphereGeometry(4, 32, 20), new T.MeshBasicMaterial({ color: 0xfff2c1, fog: false }), -35, -1, -65);
  const halo = glow(scene, 0xffba8b, -35, -1, -65, 26);
  const ambient = new T.HemisphereLight(0xfff6ff, 0xffd5e4, 1.91);
  const sun = at(scene, new T.DirectionalLight(0xffedc9, 2.06), -15, 25, 12);
  scene.add(ambient);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 20, bottom: -18, near: 0.5, far: 65 });
  sun.shadow.camera.updateProjectionMatrix();
  const side = innerWidth < 680 ? 1024 : 2048;
  sun.shadow.mapSize.set(side, side);
  sun.shadow.bias = -0.00038;
  sun.shadow.normalBias = 0.036;
  scene.fog = new T.Fog(0xbde6fb, 25, 102);
  const tones = [0xbde6fb, 0x413d80, 0xfff6ff, 0x829deb, 0xffd5e4, 0x90629e, 0xffedc9, 0x9caeff].map((c) => new T.Color(c));
  function update(camera, t, night) {
    dome.position.copy(camera.position);
    stars.position.copy(camera.position);
    dome.material.uniforms.night.value = night;
    stars.material.opacity = night * 0.96;
    moon.visible = night > 0.33;
    halo.material.opacity = night * 0.85;
    ambient.color.lerpColors(tones[2], tones[3], night);
    ambient.groundColor.lerpColors(tones[4], tones[5], night);
    ambient.intensity = 1.76 - 0.81 * night;
    sun.color.lerpColors(tones[6], tones[7], night);
    sun.intensity = 2.04 - 0.98 * night;
    scene.fog.color.lerpColors(tones[0], tones[1], night);
    scene.fog.near = Math.max(25, camera.position.length() - 12);
    cloudBank.rotation.y = 0.058 * Math.sin(0.09 * t);
    balloons.forEach((b, i) => {
      b.position.y = [5.95, 7.5, 6.7][i] + 0.5 * Math.sin(t * 0.6 + i * 3.4);
      b.rotation.z = 0.06 * Math.sin(t * 0.57 + i);
    });
  }
  return { update, glow };
}
