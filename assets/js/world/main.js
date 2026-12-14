import * as T from "./three.module.min.js";
import { buildIsland, ground, jetty, lookout, places, home, stops } from "./island.js";
import { islets } from "./islets.js";
import { navigation } from "./navigation.js";
import { pets } from "./pets.js";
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
  const { flow, animateIslets, lamps, obstacles } = buildIsland(scene);
  const { canStand, canFly, walk, altitude, cruise } = navigation(obstacles);
  const effects = magic(scene, atmosphere, lamps);
  const cat = explorer(T);
  const pals = pets(scene, canStand);
  const actor = cat.model;
  scene.add(actor);
  actor.position.set(home.landing[0], 0.085, home.landing[1]);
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
    sunset = 0,
    aurora = 0,
    vista = null,
    pan = 0,
    lift = 0,
    transit = null,
    near = null,
    pose = null,
    greeting = 0;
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
        actor.position.set(home.landing[0], 0.085, home.landing[1]);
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
  const skies = [...document.querySelectorAll("[data-sky]")];
  function setVista(button) {
    if (!vista || !button) {
      stopMoving();
      pan = lift = 0;
      zoom = 1;
      actor.rotation.y = 0;
      yaw = Math.PI;
      pitch = 0.36;
      for (const id of ["#score", "#guide", "#time", "#pilot", "#hud h1"]) $(id).hidden = !!button;
      $("#panorama").hidden = !button;
    }
    vista = button;
    for (const sky of skies) sky.setAttribute("aria-pressed", sky === button);
    if (button) {
      button.focus({ preventScroll: true });
      audio.play([0, 7, 14]);
    } else $("#enter").focus({ preventScroll: true });
  }
  function bridge() {
    if (Math.hypot(p.x - lookout.landing[0], p.z - lookout.landing[1]) < 0.15 && !fly && !isMap) setVista(skies[0]);
    else travel(lookout.landing, lookout);
  }
  function greet(friend) {
    if (friend && (fly || Math.hypot(p.x - friend.info.landing[0], p.z - friend.info.landing[1]) > 0.38)) {
      return travel(friend.info.landing, friend);
    }
    if (isMap) map(false);
    stopMoving();
    if (friend) {
      yaw = friend.info.angle;
      pitch = friend.info.pitch;
    }
    pose = friend;
    greeting = 2.6;
    if (friend) zoom = 0.69;
    actor.rotation.y = yaw;
    audio.play([7, 14, 16]);
    if (friend) say("Hello, " + friend.info.name + "!", 1800);
  }
  function enter() {
    if (near === lookout) bridge();
    else if (near?.info) greet(near);
    else if (near) visit(near);
  }
  function routes() {
    show("routes", "Island hopping", "Sky Isle");

    for (const friend of pals.companions) {
      const b = document.createElement("button");
      const detail = document.createElement("small");
      b.textContent = friend.info.name;
      b.dataset.pet = friend.info.species.toLowerCase();
      detail.textContent = friend.info.species;
      b.append(detail);
      b.onclick = () => {
        panel.close();
        greet(friend);
      };
      $("#content .friends").append(b);
    }
    for (const stop of stops) {
      const b = document.createElement("button");
      b.className = "route";
      b.textContent = stop.name;
      b.onclick = () => {
        panel.close();
        travel(stop.landing, stop);
      };
      $("#content").append(b);
    }
  }
  function map(value) {
    pose = null;
    greeting = 0;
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
    if (pose || greeting > 0) zoom = 1;
    pose = null;
    greeting = 0;
    fly = value;
    $("#fly").textContent = value ? "Land" : "Fly";
    $("#fly").setAttribute("aria-pressed", value);
  }
  function toggleFlight() {
    if (isMap) map(false);
    transit = null;
    if (fly && !canStand(p.x, p.z)) return say("Find a clear spot on an island to land");
    setFly(!fly);
    audio.play(fly ? [0, 5, 12] : [7, 2]);
    if (fly) say(touch ? "Use the stick to fly" : "Use WASD or arrow keys to fly");
  }
  function travel(target, place = null) {
    if (panel.open || vista) return;
    const [x, z] = target;
    if (!canStand(x, z)) return say("Choose a clearer landing spot");
    map(false);
    setFly(true);
    const d = Math.hypot(p.x - x, p.z - z);
    const end = v3(x, ground(x, z) + 0.085, z);
    transit = { start: p.clone(), end, cruise: cruise(p, end), elapsed: 0, duration: reduced ? 0.01 : clamp(0.68 + d * 0.07, 1, 3.1), place };
    yaw = place?.info?.angle ?? place?.angle ?? -0.12;
    pitch = place?.info?.pitch ?? 0.48;
    if (islets.includes(place)) {
      pitch = 0.32;
      zoom = 1.42;
    } else if (place?.name) zoom = 1.18;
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
  function move(dt) {
    const amount = reduced ? 1 : 1 - Math.exp(-dt * 9);
    if (transit && !panel.open) {
      const ride = transit;
      ride.elapsed += dt;
      const u = Math.min(1, ride.elapsed / ride.duration),
        f = T.MathUtils.smoothstep(u, 0.21, 0.79);
      p.lerpVectors(ride.start, ride.end, f);
      p.y =
        T.MathUtils.lerp(ride.start.y, ride.cruise, T.MathUtils.smoothstep(u, 0, 0.24)) +
        (ride.end.y - ride.cruise) * T.MathUtils.smoothstep(u, 0.76, 1);
      actor.rotation.y = Math.atan2(ride.end.x - ride.start.x, ride.end.z - ride.start.z);
      if (u === 1) {
        transit = null;
        setFly(false);
        actor.rotation.y = yaw;
        if (ride.place === lookout) setVista(skies[0]);
        else if (ride.place?.info) greet(ride.place);
        else if (ride.place?.door) visit(ride.place);
        else if (ride.place) say(ride.place.name);
      }
    }
    const axis = (a, b) => Number(keys.has(a) || keys.has(b));
    const input = new T.Vector2(axis("d", "arrowright") - axis("a", "arrowleft"), axis("s", "arrowdown") - axis("w", "arrowup"))
      .add(stick)
      .clampLength(0, 1);
    if (input.lengthSq() > 0.001 && !transit && !panel.open) {
      if (pose || greeting > 0) {
        zoom = 1;
        greeting = 0;
        pose = null;
      }
      const dx = input.x * Math.cos(yaw) + input.y * Math.sin(yaw);
      const dz = input.y * Math.cos(yaw) - input.x * Math.sin(yaw);
      const speed = dt * (fly ? 8.7 : 4.8);
      if (fly) {
        const x = p.x + dx * speed,
          z = p.z + dz * speed;
        const f = Math.max(1, Math.hypot(x, z) / 30);
        if (canFly(x / f, p.y, z / f)) {
          p.x = x / f;
          p.z = z / f;
        }
      } else walk(p, dx * speed, dz * speed);
      const d = Math.atan2(dx, dz) - actor.rotation.y;
      actor.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);
    }
    const base = ground(p.x, p.z);
    height += (Number(fly) - height) * amount;
    if (!transit) {
      const y = fly ? altitude(p.x, p.z) + Math.cos(t * 2) * 0.14 : base + 0.085;
      p.y += (y - p.y) * (fly ? 1 - Math.exp(-dt * 15) : amount);
    }
    shadow.visible = canStand(p.x, p.z);
    shadow.position.set(p.x, base + 0.132, p.z);
    shadow.material.opacity = 0.26 - 0.16 * height;
    greeting = Math.max(0, greeting - dt);
    const joy = reduced ? Number(greeting > 0) : T.MathUtils.smoothstep(greeting, 0, 0.5) * (1 - T.MathUtils.smoothstep(greeting, 2.22, 2.6));
    cat.animate(t, input.length(), height, joy);
    pals.update(t, dt, p, pose, joy, camera, reduced);
    if (!transit && !panel.open && !isMap && !vista) {
      for (const gem of gems) if (gem.g.visible && Math.hypot(p.x - gem.x, p.z - gem.z) < 1.08) capture(gem);
    }
    const door = transit || fly ? null : jetty(p.x, p.z) ? lookout : places.find((q) => Math.hypot(p.x - q.door[0], p.z - q.door[1]) < 1.38);
    const next = fly || transit ? null : (door ?? pose ?? pals.nearby(p));
    if (near !== next) {
      near = next;
      $("#enter").hidden = !near;
      if (near?.info) $("#enter").textContent = "Hi, " + near.info.name + "!";
      else if (near) $("#enter").textContent = near === lookout ? "Bridge view" : "Visit " + pins[places.indexOf(near)].textContent.trim();
    }
  }

  const center = v3();
  function project(obj) {
    const a = obj.clone().project(camera);
    return { x: ((a.x + 1) * width) / 2, y: ((1 - a.y) * viewHeight) / 2, visible: Math.abs(a.z) < 1 };
  }
  function focus(dt) {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    if (vista) {
      // Frame the pair of islands across the channel; the pier stays in the foreground.
      const aspect = camera.aspect;
      const vertical = 1 - T.MathUtils.smoothstep(aspect, 0.48, 1.18);
      const half = clamp(1.03 / aspect, 0.54, 1.78) * zoom;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(half));
      camera.updateProjectionMatrix();
      const distance = clamp(3.48 / half, 4.25, 6.65) + vertical * 1.1;
      const y = 2.7 + vertical * 2.57;
      const [x, z] = lookout.landing;
      camera.position.set(x, y, z - distance);
      camera.lookAt(x + Math.sin(pan) * 20, y + 0.24 + lift + vertical * 2.1, z - distance + Math.cos(pan) * 20);
      camera.updateMatrixWorld();
      center.copy(p).y += 1.34;
      follow = 1;
      return;
    }
    follow += (Number(!isMap) - follow) * k;
    const onIslet = !fly && islets.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r);
    const target = isMap ? v3(-1.45, 1.45, 0) : p.clone().add(v3(0, onIslet ? 2.28 : 1.34, 0));
    if (pose) {
      target.lerp(pose.place, 0.5);
      target.y = (p.y + pose.place.y) / 2 + 1;
    }
    center.lerp(target, k);
    // Widen the vertical view in portrait so the camera stays clear of the outer islands.
    const portrait = clamp((1.0 - camera.aspect) / 0.5, 0, 1);
    const wide = clamp(1.32 / camera.aspect, 1, 3.6);
    const fov = 2 * Math.atan(Math.tan((39 * Math.PI) / 360) * T.MathUtils.lerp(wide, 1, follow));
    camera.fov = T.MathUtils.radToDeg(fov);
    camera.updateProjectionMatrix();
    const orbitDistance = Math.max(38.5, 50.8 / (camera.aspect * wide)) * (1 - portrait * 0.112);
    // Allow for the cat's outstretched paw and a margin on narrow screens.
    const framing = pose ? (p.distanceTo(pose.place) + 1.95) / (2 * Math.tan((39 * Math.PI) / 360) * 0.69) : 5.9;
    const distance = zoom * T.MathUtils.lerp(orbitDistance, Math.max(8.7, framing / camera.aspect) + height * 2.2, follow);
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
    zoom = clamp(zoom * f, vista ? 0.78 : 0.55, vista ? 1.17 : 1.45);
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
    else if (moved && vista) {
      pan = clamp(pan + dx * 0.003, -0.85, 0.85);
      lift = clamp(lift + dy * 0.038, -3, 8);
    } else if (moved) {
      yaw -= dx * 0.007;
      pitch = clamp(pitch + dy * 0.006, 0.075, 1.29);
    }
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    moved = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointers.delete(e.pointerId) || moved || pointers.size || vista) return;
    const delta = (a) => (a.visible ? Math.hypot(e.clientX - a.x, e.clientY - a.y) : Infinity);
    let gem,
      best = touch ? 24 : 20;
    for (const g of gems) {
      if (pose || !g.g.visible) continue;
      const d = delta(project(g.g.position));
      if (d < best) {
        gem = g;
        best = d;
      }
    }
    let buddy;
    const screenHeight = (viewHeight * camera.projectionMatrix.elements[5]) / 2;
    for (const friend of pals.companions) {
      const point = friend.model.position.clone();
      point.y += friend.info.eye;
      const d = delta(project(point));
      const radius = (screenHeight * 0.59) / camera.position.distanceTo(point);
      if (d < Math.max(touch ? 21 : 15, radius) && ((!buddy && !gem) || d < best)) {
        buddy = friend;
        best = d;
      }
    }
    const head = p.clone().add(v3(0, 1.12, 0));
    const catDistance = delta(project(head));
    if (
      !transit &&
      !fly &&
      catDistance < Math.max(touch ? 18 : 12, (screenHeight * 0.72) / camera.position.distanceTo(head)) &&
      (!(gem || buddy) || catDistance < best)
    )
      return greet(null);
    if (buddy && !transit) return greet(buddy);
    for (const { dot, place } of effects.markers) {
      if (dot.visible && delta(project(dot.position)) < (touch ? 18 : 12)) {
        if (place === lookout) return bridge();
        return travel(place.door, place);
      }
    }
    if (gem) return travel([gem.x, gem.z]);
    for (const q of places) {
      const radius = clamp((viewHeight * camera.projectionMatrix.elements[5] * q.r) / (2 * camera.position.distanceTo(v3(q.x, q.y, q.z))), 17, 106);
      for (const h of [0.17, 0.48, 0.78]) {
        if (delta(project(v3(q.x, q.y + q.h * h, q.z))) < radius) return travel(q.door, q);
      }
    }
    if (isMap) {
      for (const q of islets) {
        const center = v3(q.x, q.y, q.z);
        const radius = (viewHeight * camera.projectionMatrix.elements[5] * q.r) / (2 * camera.position.distanceTo(center));
        if (delta(project(center)) < radius) return travel(q.landing, q);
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
    if (vista) {
      if (key === "escape" || key === "m") {
        setVista(null);
        if (key === "m") map(true);
      } else if (key === "arrowleft" || key === "arrowright") {
        e.preventDefault();
        setVista(skies[(skies.indexOf(vista) + (key === "arrowright" ? 1 : -1) + skies.length) % skies.length]);
      }
      return;
    }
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
      if (key === "e" && near && !isMap && !transit) enter();
      if (key === "?") guide.click();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  $("#explore").onclick = () => map(false);
  $("#overview").onclick = () => map(true);
  $("#time").onclick = () => setNight(!nightMode);
  $("#fly").onclick = toggleFlight;
  $("#enter").onclick = enter;
  $("#destinations").onclick = routes;
  $("#lookout").onclick = bridge;
  for (const sky of skies) sky.onclick = () => setVista(sky);
  $("#leave").onclick = () => setVista(null);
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
    const light = vista?.textContent ?? (night > 0.5 ? (found === gems.length ? "Aurora" : "Moonlight") : "Daylight");
    postcard(canvas, found, light, pose?.info.name);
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
  if (touch) $("#hint").textContent = "Drag to orbit · Pinch to zoom · Tap a pet";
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
    move(dt);
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    const mode = vista?.dataset.sky;
    night += (Number(vista ? mode !== "sunset" : nightMode) - night) * blend;
    sunset += (Number(mode === "sunset") - sunset) * blend;
    aurora += (Number(vista ? mode === "aurora" : nightMode && found === gems.length) - aurora) * blend;
    focus(dt);
    flow(t);
    animateIslets(t);
    atmosphere.update(camera, t, night, aurora, sunset);
    effects.animate(t, dt, night + sunset * 0.58, camera, actor, !!(vista || pose));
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
