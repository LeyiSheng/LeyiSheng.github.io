import * as T from "./three.module.min.js";
import { buildIsland, ground, onLand, jetty, satellite, places } from "./island.js";
import { explorer } from "./explorer.js";
import { sky } from "./sky.js";
import { magic, chimes } from "./effects.js";
import { postcard } from "./postcard.js";

const $ = (s) => document.querySelector(s);
const canvas = $("#view");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer:coarse)").matches;
const clamp = T.MathUtils.clamp;
const v3 = (...p) => new T.Vector3(...p);
function fallback() {
  $("#welcome").hidden = false;
  $("#hud").hidden = true;
  $("#status").textContent = "This island needs WebGL 2. Try a browser with hardware acceleration, or visit the places below.";
}

function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(39, 1, 0.16, 180);
  let width, viewHeight;
  function size() {
    width = canvas.clientWidth;
    viewHeight = canvas.clientHeight;
    if (!width || !viewHeight) return;
    camera.aspect = width / viewHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.35 : 1.7, 2000 / Math.max(width, viewHeight)));
    renderer.setSize(width, viewHeight, false);
  }
  size();
  new ResizeObserver(size).observe(canvas);
  const atmosphere = sky(scene);
  const { flow, lamps } = buildIsland(scene);
  const effects = magic(scene, atmosphere, lamps);
  const cat = explorer(T);
  const actor = cat.model;
  scene.add(actor);
  actor.position.set(-0.7, 0.07, 4.8);
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.56, 24),
    new T.MeshBasicMaterial({ color: 0x45273b, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const audio = chimes();
  let isMap = true,
    fly = false,
    nightMode = false,
    night = 0,
    transit = null,
    near = null;
  let yaw = -0.14,
    pitch = 0.49,
    zoom = 1,
    follow = 0,
    height = 0,
    t = 0,
    last = 0;
  const keys = new Set();
  const stick = new T.Vector2();
  const panel = $("#panel");
  const guide = $("#guide");
  const compactMap = matchMedia("(max-height: 520px) and (min-width: 500px)");
  const pins = Array.from(document.querySelectorAll("#pins button"));
  const p = actor.position;
  const gems = effects.gems;
  let found = 0,
    expiry;
  function say(text, duration = 2600) {
    clearTimeout(expiry);
    $("#toast").textContent = text;
    expiry = setTimeout(() => ($("#toast").textContent = ""), duration);
  }
  function setNight(value) {
    nightMode = value;
    $("#time").setAttribute("aria-pressed", value);
  }
  function show(name, title, category) {
    stopMoving();
    $("#category").textContent = category;
    $("#panel-title").textContent = title;
    $("#content").replaceChildren($("#" + name).content.cloneNode(true));
    if (name === "help")
      $("#restart").onclick = () => {
        found = 0;
        for (const gem of gems) gem.g.visible = true;
        $("#count").textContent = "0 / 5";
        panel.close();
        actor.position.set(-0.7, 0.07, 4.8);
        setNight(false);
        map(true);
        setFly(false);
        say("A new hunt begins");
      };
    panel.showModal();
    audio.play([0, 7]);
  }
  function visit(place) {
    const i = places.indexOf(place);
    show(place.id, pins[i].textContent.trim(), ["Research", "Open source", "Interactive lab"][i]);
  }
  function map(value) {
    isMap = value;
    transit = null;
    stopMoving();
    $("#pins").hidden = $("#dock").hidden = !value;
    $("#pilot").hidden = value;
    zoom = 1;
    pitch = value ? 0.49 : 0.42;
    if (value) yaw = -0.14;
    else $("#explore").blur();
  }
  function setFly(value) {
    fly = value;
    $("#fly").textContent = value ? "Land" : "Fly";
    $("#fly").setAttribute("aria-pressed", value);
  }
  function toggleFlight() {
    if (isMap) map(false);
    transit = null;
    if (fly && !canStand(p.x, p.z)) return say("Land on open grass or the flagged island");
    setFly(!fly);
    audio.play(fly ? [0, 5, 12] : [7, 2]);
    if (fly) say(touch ? "Use the stick to fly" : "Use WASD or arrow keys to fly");
  }
  function travel(target, place = null) {
    if (panel.open) return;
    const [x, z] = target;
    map(false);
    setFly(true);
    const d = Math.hypot(p.x - x, p.z - z);
    transit = { start: p.clone(), end: v3(x, ground(x, z) + 0.1, z), elapsed: 0, duration: reduced ? 0.01 : clamp(0.6 + d * 0.07, 1, 2.5), place };
    yaw = place?.angle ?? -0.12;
    pitch = 0.48;
    audio.play([2, 9]);
  }
  function capture(gem) {
    gem.g.visible = false;
    effects.sparkle(gem);
    found++;
    $("#count").textContent = found + " / 5";
    if (found === gems.length) {
      setNight(true);
      map(true);
      pitch = 0.46;
      say("5 / 5  ·  Aurora unlocked! Look up.", 5200);
      audio.play([0, 4, 7, 12, 14, 19, 24]);
    } else {
      say("Star found  ·  " + found + " / 5");
      audio.play([found, found + 7, found + 12]);
    }
  }
  function canStand(x, z) {
    return (onLand(x, z) || jetty(x, z) || satellite(x, z)) && !places.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 0.14);
  }

  function move(dt) {
    const amount = 1 - Math.exp(-dt * 9);
    if (transit && !panel.open) {
      const ride = transit;
      ride.elapsed += dt;
      const u = Math.min(1, ride.elapsed / ride.duration),
        f = u * u * (3 - 2 * u);
      p.lerpVectors(ride.start, ride.end, f);
      p.y += Math.sin(Math.PI * f) * 6.8;
      actor.rotation.y = Math.atan2(ride.end.x - ride.start.x, ride.end.z - ride.start.z);
      if (u === 1) {
        transit = null;
        setFly(false);
        actor.rotation.y = yaw;
        if (ride.place) visit(ride.place);
      }
    }
    const axis = (a, b) => Number(keys.has(a) || keys.has(b));
    const input = new T.Vector2(axis("d", "arrowright") - axis("a", "arrowleft"), axis("s", "arrowdown") - axis("w", "arrowup"))
      .add(stick)
      .clampLength(0, 1);
    if (input.lengthSq() > 0.001 && !transit && !panel.open) {
      const dx = input.x * Math.cos(yaw) + input.y * Math.sin(yaw);
      const dz = input.y * Math.cos(yaw) - input.x * Math.sin(yaw);
      const speed = dt * (fly ? 8.7 : 4.8);
      const allowed = (x, z) => (fly ? Math.hypot(x, z) < 24 : canStand(x, z));
      if (allowed(p.x + dx * speed, p.z)) p.x += dx * speed;
      if (allowed(p.x, p.z + dz * speed)) p.z += dz * speed;
      const d = Math.atan2(dx, dz) - actor.rotation.y;
      actor.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);
    }
    const base = ground(p.x, p.z);
    height += (Number(fly) - height) * amount;
    if (!transit) {
      let y = base + 0.085;
      if (fly) {
        y = 4.6 + base * 0.6 + Math.cos(t * 2) * 0.14;
        for (const q of places) {
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (d < q.r + 2.2) y = Math.max(y, T.MathUtils.lerp(q.y + q.h + 0.38, y, clamp((d - q.r) / 2.2, 0, 1)));
        }
      }
      p.y += (y - p.y) * amount;
    }
    shadow.visible = canStand(p.x, p.z);
    shadow.position.set(p.x, base + 0.132, p.z);
    shadow.material.opacity = 0.26 - 0.16 * height;
    cat.animate(t, input.length(), height);
    if (!transit && !panel.open && !isMap) {
      for (const gem of gems) if (gem.g.visible && Math.hypot(p.x - gem.x, p.z - gem.z) < 1.08) capture(gem);
    }
    const door = transit ? undefined : places.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r + 1.69);
    if (near !== door) {
      near = door;
      $("#enter").hidden = !near;
      if (near) $("#enter").textContent = "Visit " + pins[places.indexOf(near)].textContent.trim();
    }
  }

  const center = v3();
  function project(obj) {
    const a = obj.clone().project(camera);
    return { x: ((a.x + 1) * width) / 2, y: ((1 - a.y) * viewHeight) / 2, visible: Math.abs(a.z) < 1 };
  }
  function focus(dt) {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    follow += (Number(!isMap) - follow) * k;
    const target = isMap ? v3(-1.45, 1.45, 0) : p.clone().add(v3(0, 1.34, 0));
    center.lerp(target, k);
    // Widen the vertical view in portrait so the camera stays clear of the outer islands.
    const portrait = clamp((1.0 - camera.aspect) / 0.5, 0, 1);
    const wide = clamp(1.32 / camera.aspect, 1, 3.6);
    const fov = 2 * Math.atan(Math.tan((39 * Math.PI) / 360) * T.MathUtils.lerp(wide, 1, follow));
    camera.fov = T.MathUtils.radToDeg(fov);
    camera.updateProjectionMatrix();
    const orbitDistance = Math.max(38.5, 50.8 / (camera.aspect * wide)) * (1 - portrait * 0.112);
    const distance = zoom * T.MathUtils.lerp(orbitDistance, Math.max(8.7, 5.9 / camera.aspect) + height * 2.2, follow);
    const tilt = clamp(pitch + (1 - follow) * (0.19 * portrait - night * 0.17), 0.075, 1.29);
    const offset = new T.Vector3().setFromSphericalCoords(distance, Math.PI / 2 - tilt, yaw + 0.235 * portrait * (1 - follow));
    if (!isMap && follow > 0.8) {
      // Lift the chase camera over a nearby landmark rather than clipping through it.
      for (const q of places) {
        for (const f of [0.27, 0.45, 0.65, 0.85, 1]) {
          const x = center.x + offset.x * f,
            z = center.z + offset.z * f;
          const d = Math.hypot(x - q.x, z - q.z);
          const clearance = q.y + q.h + 0.55;
          if (d < q.r + 0.3 && center.y + offset.y * f < clearance)
            offset.y = T.MathUtils.lerp(offset.y, (clearance - center.y) / f, clamp((q.r + 0.3 - d) / 1.25, 0, 1));
        }
      }
    }
    camera.position.copy(center).add(offset);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    if (isMap && !compactMap.matches) {
      const points = [];
      const headerBottom = $("#hud header").getBoundingClientRect().bottom;
      const dockTop = $("#dock").getBoundingClientRect().top;
      const titleBottom = $("#hud h1").getBoundingClientRect().bottom;
      for (const [i, q] of places.entries()) {
        const pin = pins[i],
          a = project(v3(q.x, q.y + q.h + 0.45, q.z));
        const w = pin.offsetWidth / 2;
        const x = clamp(a.x, w + 6, width - w - 6);
        const gap = pin.offsetHeight + 8;
        let y = Math.max(a.y, Math.max(headerBottom, titleBottom) + gap);
        for (const other of points.sort((a, b) => a.y - b.y))
          if (Math.abs(x - other.x) < w + other.w + 6 && Math.abs(y - other.y) < gap) y = other.y + gap;
        points.push({ x, y, w });
        pin.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
        pin.style.visibility = a.visible && a.y > 5 && y < dockTop - 8 ? "visible" : "hidden";
      }
    }
  }
  compactMap.addEventListener("change", () => pins.forEach((pin) => pin.removeAttribute("style")));
  const pointers = new Map();
  let moved = false;
  const pinch = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const scale = (f) => {
    zoom = clamp(zoom * f, 0.55, 1.45);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0 });
    moved = pointers.size > 1;
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const old = pointers.size === 2 ? pinch() : 0;
    const dx = e.clientX - last.x,
      dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    last.travel += Math.abs(dx) + Math.abs(dy);
    if (last.travel > 5) moved = true;
    if (old) scale(old / Math.max(pinch(), 1));
    else if (moved) {
      yaw -= dx * 0.007;
      pitch = clamp(pitch + dy * 0.006, 0.075, 1.29);
    }
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    moved = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointers.delete(e.pointerId) || moved || pointers.size) return;
    const delta = (a) => (a.visible ? Math.hypot(e.clientX - a.x, e.clientY - a.y) : Infinity);
    let gem,
      best = touch ? 24 : 20;
    for (const g of gems) {
      if (!g.g.visible) continue;
      const d = delta(project(g.g.position));
      if (d < best) {
        gem = g;
        best = d;
      }
    }
    if (gem) return travel([gem.x, gem.z]);
    for (const q of places) {
      const radius = clamp((viewHeight * camera.projectionMatrix.elements[5] * q.r) / (2 * camera.position.distanceTo(v3(q.x, q.y, q.z))), 17, 106);
      for (const h of [0.17, 0.48, 0.78]) {
        if (delta(project(v3(q.x, q.y + q.h * h, q.z))) < radius) return travel(q.door, q);
      }
    }
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      scale(Math.exp(clamp(e.deltaY * 0.001, -0.2, 0.2)));
    },
    { passive: false }
  );

  const pad = $("#stick");
  function joystick(e) {
    const b = pad.getBoundingClientRect();
    const radius = (b.width - pad.firstElementChild.offsetWidth) / 2;
    stick
      .set(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2)
      .multiplyScalar(1 / radius)
      .clampLength(0, 1);
    pad.firstElementChild.style.transform = "translate(" + radius * stick.x + "px," + radius * stick.y + "px)";
  }
  function resetPad() {
    stick.set(0, 0);
    pad.firstElementChild.style.transform = "";
  }
  function stopMoving() {
    keys.clear();
    resetPad();
    pointers.clear();
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    if (transit) {
      transit = null;
      setFly(true);
    }
    joystick(e);
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) joystick(e);
  };
  pad.onlostpointercapture = resetPad;
  window.addEventListener("blur", stopMoving);
  window.addEventListener("keydown", (e) => {
    if (panel.open || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (["arrowup", "arrowleft", "arrowdown", "arrowright", "w", "a", "s", "d"].includes(key)) {
      e.preventDefault();
      if (e.repeat && isMap) return;
      if (isMap) map(false);
      transit = null;
      keys.add(key);
    } else if (!e.repeat) {
      if (key === " ") {
        if (e.target.matches("button,a") && e.target.matches(":focus-visible")) return;
        e.preventDefault();
        toggleFlight();
      }
      if (key === "m" || key === "escape") map(true);
      if (key === "e" && near && !isMap && !transit) visit(near);
      if (key === "?") guide.click();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  $("#explore").onclick = () => map(false);
  $("#overview").onclick = () => map(true);
  $("#time").onclick = () => setNight(!nightMode);
  $("#fly").onclick = toggleFlight;
  $("#enter").onclick = () => {
    if (near) visit(near);
  };
  $("#sound").onclick = (e) => e.currentTarget.setAttribute("aria-pressed", audio.toggle());
  $("#score").onclick = () => {
    if (transit) return;
    const gem = gems.find((g) => g.g.visible);
    if (gem) travel([gem.x, gem.z]);
    else {
      map(true);
      setNight(true);
      pitch = 0.46;
      say("All five stars found  ·  Aurora unlocked");
    }
  };
  $("#photo").onclick = () => {
    renderer.render(scene, camera);
    postcard(canvas, found, night > 0.5);
    audio.play([12, 19]);
    say("Postcard captured", 1400);
  };
  guide.onclick = () => show("help", "Field guide", "Sky Isle");
  $("#close").onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target === panel) {
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
    }
  };
  pins.forEach((b, i) => (b.onclick = () => travel(places[i].door, places[i])));
  if (touch) $("#hint").textContent = "Drag to orbit · Pinch to zoom · Tap a landmark";
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    fallback();
  });
  function draw(time) {
    if (document.hidden) return;
    if (time - last < 1000 / (touch ? 33 : 65) && time !== 0) return;
    const dt = Math.min(0.1, (time - last) / 1000);
    last = time;
    if (!reduced) t += dt;
    night += (Number(nightMode) - night) * (reduced ? 1 : 1 - Math.exp(-dt * 3));
    move(dt);
    focus(dt);
    flow(t);
    atmosphere.update(camera, t, night);
    effects.animate(t, dt, night, found === 5);
    renderer.render(scene, camera);
  }
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  center.set(-1.45, 1.45, 0);
  draw(0);
  renderer.setAnimationLoop(draw);
}

try {
  start();
} catch (error) {
  fallback();
  throw error;
}
