import { cat } from "./cat.js";
import { landscape, width, height } from "./landscape.js";
import { stencil, imprint, inspect } from "./signal.js";

const $ = (selector) => document.querySelector(selector);
const stage = $(".signal-stage");
const slider = $(".signal-split");
const cover = $(".signal-cover").getContext("2d", { willReadFrequently: true });
const layer = $(".signal-plane").getContext("2d");
const controls = $(".signal-controls");
const splitButtons = document.querySelectorAll("[data-split]");
const bitButtons = document.querySelectorAll("[data-bit]");

let seed = 1;
let original, current;
let plane = 0;
let imported = false;
let writtenMessage = "";
let revision = 0;

function split(value) {
  slider.value = value;
  slider.setAttribute("aria-valuetext", value + "% landscape, " + (100 - value) + "% bit plane");
  stage.style.setProperty("--seam", value + "%");
  $(".signal-seam").hidden = value === 0 || value === 100;
  $(".cover-tag").hidden = value < 22;
  $(".plane-tag").hidden = value > 68;
  for (const b of splitButtons) {
    const active = b.dataset.split === "54" ? value > 0 && value < 100 : Number(b.dataset.split) === value;
    b.setAttribute("aria-pressed", active);
  }
}

function probe() {
  if (!controls) return;
  const x = Math.min(width - 1, Math.round((slider.valueAsNumber * width) / 100));
  const blue = current.data[((height / 2) * width + x) * 4 + 2];
  $("#sample-index").textContent = "B " + String(blue).padStart(3, "0") + " →";
  const binary = blue.toString(2).padStart(8, "0");
  const bit = document.createElement("b");
  bit.textContent = binary[7 - plane];
  $("#sample-bits").replaceChildren(binary.slice(0, 7 - plane), bit, binary.slice(8 - plane));
}

function render() {
  const jpeg = current !== original;
  const { view, flips } = inspect(current, plane, jpeg ? original : null);
  layer.putImageData(view, 0, 0);
  $(".plane-tag").textContent = "Blue · Bit " + plane;
  $(".cover-tag").textContent = jpeg ? "JPEG" : "PNG";
  for (const b of bitButtons) b.setAttribute("aria-pressed", Number(b.dataset.bit) === plane);
  if (controls) {
    $("#jpeg").textContent = jpeg ? "Restore PNG" : "Try JPEG";
    $("#jpeg").setAttribute("aria-pressed", jpeg);
    $("#compression-result").textContent = jpeg
      ? "JPEG at 72% quality changed bit 0 in " + ((flips * 100) / (width * height)).toFixed(1) + "% of pixels."
      : "";
    $("#save-png").disabled = jpeg;
    probe();
  }
}

function display(print, value) {
  revision++;
  current = print;
  cover.putImageData(current, 0, 0);
  plane = 0;
  split(value);
  render();
  if (controls) {
    $("#signal-message").disabled = imported;
    $("#signal-message").placeholder = imported ? "Opened PNG" : "Your message";
    $("#imprint").disabled = imported;
    $("#signal-notice").textContent = "";
    $("#jpeg").disabled = false;
  }
}

function generate(value = 54) {
  imported = false;
  landscape(cover, seed);
  original = cover.getImageData(0, 0, width, height);
  writtenMessage = $("#signal-message")?.value.trim() ?? "HELLO!";
  imprint(original, stencil(seed, writtenMessage));
  display(original, value);
}

function bindStage() {
  slider.disabled = false;
  slider.addEventListener("input", () => {
    split(slider.valueAsNumber);
    probe();
  });
  for (const b of splitButtons)
    b.addEventListener("click", () => {
      split(Number(b.dataset.split));
      probe();
    });
  for (const b of bitButtons)
    b.addEventListener("click", () => {
      plane = Number(b.dataset.bit);
      if (slider.valueAsNumber > 75) split(54);
      render();
    });
}

function canvasFrom(print) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  c.getContext("2d").putImageData(print, 0, 0);
  return c;
}

async function pixels(file) {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width !== width || bitmap.height !== height) throw new Error("size");
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    const context = scratch.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, width, height);
  } finally {
    bitmap.close();
  }
}

async function compress() {
  if (current !== original) {
    display(original, slider.valueAsNumber);
    return;
  }
  const id = ++revision;
  $("#jpeg").disabled = true;
  try {
    const blob = await new Promise((resolve) => canvasFrom(original).toBlob(resolve, "image/jpeg", 0.72));
    if (blob?.type !== "image/jpeg") throw new Error("format");
    const decoded = await pixels(blob);
    if (id === revision) {
      display(decoded, 54);
      scrollToPrint();
    }
  } catch {
    if (id === revision) $("#signal-notice").textContent = "JPEG preview is unavailable in this browser.";
  } finally {
    if (id === revision) $("#jpeg").disabled = false;
  }
}

async function openPrint(file) {
  if (!file) return;
  const id = ++revision;
  $("#jpeg").disabled = false;
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error("size");
    // Inspect the PNG signature and IHDR size before asking the browser to decode.
    const header = new DataView(await file.slice(0, 24).arrayBuffer());
    if (header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(16) !== width || header.getUint32(20) !== height)
      throw new Error("format");
    const print = await pixels(file);
    if (id !== revision) return;
    imported = true;
    $("#signal-message").value = "";
    original = print;
    display(original, 0);
    scrollToPrint();
    $("#signal-notice").textContent = "Showing bit 0 of your PNG. Choose New scene to make another postcard.";
  } catch {
    if (id === revision) $("#signal-notice").textContent = "Choose an original 1440 × 720 PNG saved from this lab (up to 8 MB).";
  }
}

function scrollToPrint() {
  if (stage.getBoundingClientRect().top < 72) {
    stage.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
}

function writeMessage() {
  if (!$("#signal-message").value.trim()) {
    $("#signal-notice").textContent = "Write a short note first.";
    $("#signal-message").focus();
    return;
  }
  generate(0);
  scrollToPrint();
  $("#signal-notice").textContent = "Your note is in the landscape. Save the PNG to keep it.";
}

function bindTools() {
  controls.hidden = false;
  $("#new-scene").hidden = false;
  $("#signal-message").addEventListener("input", () => {
    $("#signal-notice").textContent = "";
  });
  $("#new-scene").addEventListener("click", () => {
    seed++;
    if (imported) $("#signal-message").value = "HELLO!";
    generate();
  });
  $("#imprint").addEventListener("click", writeMessage);
  $("#signal-message").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) writeMessage();
  });
  $("#jpeg").addEventListener("click", compress);
  $("#open-png").addEventListener("click", () => $("#read-png").click());
  $("#read-png").addEventListener("change", (e) => {
    openPrint(e.target.files[0]);
    e.target.value = "";
  });
  $("#save-png").addEventListener("click", () => {
    if (!imported && $("#signal-message").value.trim() !== writtenMessage) generate(slider.valueAsNumber);
    const link = document.createElement("a");
    link.download = "hidden-signal-" + (imported ? "print" : seed) + ".png";
    link.href = cover.canvas.toDataURL("image/png");
    link.click();
  });
}

const badge = $(".orbit-cat canvas");
if (badge) {
  const ctx = badge.getContext("2d");
  cat.forEach((row, y) => {
    ctx.fillStyle = y < 32 ? "#a8ceff" : "#5ff5fa";
    for (let x = 0; x < row.length; x++) if (row[x] === "#") ctx.fillRect(x, y, 1, 1);
  });
}

function start() {
  generate();
  bindStage();
  if (controls) bindTools();
  $(".signal-fallback").hidden = true;
  stage.hidden = false;
}

if (controls || !("IntersectionObserver" in window)) start();
else {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        observer.disconnect();
        start();
      }
    },
    { rootMargin: "400px" }
  );
  observer.observe($(".signal-print"));
}
