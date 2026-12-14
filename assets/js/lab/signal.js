import { cat } from "./cat.js";
import { randomStream, width, height } from "./landscape.js";

// Draw on a coarse grid so that the hidden image reads as a cartridge-era print.
export function stencil(seed, message) {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 180;
  const c = canvas.getContext("2d");
  const random = randomStream(seed + 337);
  const dot = (x, y, w = 1, h = 1) => c.fillRect(Math.round(x), Math.round(y), w, h);
  const star = (x, y, r) => {
    for (let i = -r; i <= r; i++) {
      const a = Math.floor(((r - Math.abs(i)) ** 3 / (r * r)) * 0.75);
      dot(x - a, y + i, a * 2 + 1);
    }
  };
  for (let i = 0; i < 395; i++) {
    const x = random() * 360,
      y = random() * 180;
    if (x > 34 && x < 163 && y > 49 && y < 132) continue;
    if (Math.hypot(x - 260, y - 89) < 53) continue;
    if (Math.hypot(x - 322, y - 36) < 19) continue;
    dot(x, y);
  }
  for (const [x, y, r] of [
    [24, 81, 4],
    [65, 35, 5],
    [128, 146, 4],
    [167, 49, 4],
    [197, 101, 6],
    [229, 33, 5],
    [253, 23, 3],
    [298, 135, 5],
    [330, 96, 6],
    [310, 119, 3],
    [263, 153, 4],
    [216, 124, 3],
    [169, 130, 3],
  ])
    star(x, y, r);
  // A ringed planet, tilted orbit and a few shooting stars.
  for (let i = 0; i < 6.29; i += 0.01) {
    const x = 25 * Math.cos(i),
      y = 4 * Math.sin(i);
    dot(321 + x, 36 + y - x * 0.39);
  }
  for (let x = -13; x <= 13; x++)
    for (let y = -13; y <= 13; y++) {
      const d = x * x + y * y;
      if (d <= 162 && (d >= 129 || (d < 96 && (x + y > 4 || x + y < -8)) || (d < 82 && Math.abs(y + x * 0.42) < 2))) dot(321 + x, 36 + y);
    }
  for (const [x, y, len] of [
    [217, 53, 25],
    [314, 76, 18],
    [279, 150, 25],
    [179, 35, 13],
    [34, 145, 20],
  ]) {
    for (let i = 0; i < len; i++) if (i < 0.7 * len || i % 2) dot(x + i, y - i * 0.6);
    star(x, y, 2);
  }
  cat.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "#") dot(211 + x, 44 + y);
  });

  // Text is rasterised into a fixed window, never placed into the DOM or a URL.
  c.textAlign = "center";
  c.textBaseline = "middle";
  const glyphs = Array.from(message.trim());
  const lines = [glyphs.join("")];
  c.font = "900 21px monospace";
  if (c.measureText(lines[0]).width > 142) {
    let cut = Math.ceil(glyphs.length / 2);
    const space = glyphs.findIndex((ch, i) => ch === " " && Math.abs(i - cut) <= 2);
    if (space > 0) cut = space;
    lines[0] = glyphs.slice(0, cut).join("").trim();
    lines[1] = glyphs.slice(cut).join("").trim();
  }
  const cy = lines.length === 2 ? 72 : 90;
  lines.forEach((line, i) => {
    c.font = "900 31px monospace";
    const size = Math.max(6, Math.min(31, Math.floor((31 * 141) / Math.max(1, c.measureText(line).width))));
    c.font = "900 " + size + "px monospace";
    c.fillText(line, 100, cy + 36 * i, 142);
  });
  const pixels = c.getImageData(0, 0, 360, 180).data;
  return Uint8Array.from({ length: 360 * 180 }, (_, i) => Number(pixels[4 * i + 3] >= 112));
}

export function imprint(print, bits) {
  const { data } = print;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x) + 2;
      data[i] = (data[i] & 254) | bits[(y >> 2) * 360 + (x >> 2)];
    }
  }
}

// Reconstruct from the current image only, including after JPEG compression.
export function inspect(print, plane, reference) {
  const { data } = print;
  const view = new ImageData(width, height);
  const out = view.data;
  const mask = 1 << plane;
  let flips = 0;
  for (let y = 0; y < height; y++) {
    const t = y / height;
    const red = Math.round(68 + 155 * Math.abs(2 * t - 1));
    const green = Math.round(255 - 83 * Math.abs(2 * t - 1));
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      const blue = data[i + 2];
      const on = blue & mask;
      out[i] = on ? red : 9;
      out[i + 1] = on ? green : 16;
      out[i + 2] = on ? 250 : 39;
      out[i + 3] = 255;
      if (reference) flips += (blue ^ reference.data[i + 2]) & 1;
    }
  }
  return { view, flips };
}
