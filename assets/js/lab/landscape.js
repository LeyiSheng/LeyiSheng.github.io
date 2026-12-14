// A two-to-one print, painted in 720 x 360 design units.
export const width = 1440;
export const height = 720;

export const palettes = [
  ["#493f95", "#e56aa2", "#ff9a80", "#ffdc96", "#fff8c8", "#9f477c", "#652f68", "#30265b", "#151839"],
  ["#153666", "#397ca1", "#6ac8be", "#ffe1a4", "#fff9dd", "#448093", "#26577d", "#143857", "#0b1e3a"],
  ["#231c57", "#6952bb", "#ce7cda", "#ffc19f", "#fff0d4", "#864a99", "#4c3c84", "#2a245d", "#111433"],
  ["#644386", "#e96976", "#ffae62", "#ffe3a2", "#fffcdd", "#be5253", "#82324f", "#4a244b", "#201a39"],
];

// Keep the same edition independent of screen size and device pixel ratio.
export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function landscape(ctx, seed, { colors = palettes[(seed - 1) % palettes.length], relief = 1, pines = 1 } = {}) {
  const random = randomStream(seed);
  const pick = (lo, hi) => lo + (hi - lo) * random();
  const [high, mid, low, mist, light, far, hill, near, ink] = colors;
  const horizon = 244;
  const sunX = pick(201, 258);
  const sunY = pick(135, 168);
  const radius = pick(40, 53);

  function gradient(x1, y1, x2, y2, stops) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    for (const [t, color] of stops) g.addColorStop(t, color);
    return g;
  }
  function disc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    disc(x, y, r, g);
  }
  function polygon(points, color) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function glint(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - 0.3, 2 * r, 0.6);
    ctx.fillRect(x - 0.3, y - r * 1.45, 0.6, 2.9 * r);
    disc(x, y, r * 0.31, color);
  }

  ctx.save();
  ctx.scale(ctx.canvas.width / 720, ctx.canvas.height / 360);
  ctx.fillStyle = gradient(0, 0, 0, horizon, [
    [0, high],
    [0.39, mid],
    [0.74, low],
    [1, mist],
  ]);
  ctx.fillRect(0, 0, 720, 360);
  glow(sunX, sunY, 218, low + "bd");
  glow(sunX, sunY, 110, mist + "bd");
  for (let i = 0; i < 205; i++) {
    const x = pick(0, 720),
      y = pick(0, 126);
    ctx.globalAlpha = pick(0.3, 0.95) * (1 - y / 152);
    if (i % 18 === 0) glint(x, y, pick(1.35, 3), light);
    else disc(x, y, pick(0.25, 0.8), light);
  }
  ctx.globalAlpha = 1;
  // Thin, slanting comet tails.
  for (const [x, y, len] of [
    [106, 68, 63],
    [462, 85, 90],
    [650, 39, 42],
  ]) {
    const g = gradient(x, y, x + len, y - len * 0.48, [
      [0, light],
      [1, light + "00"],
    ]);
    polygon(
      [
        [x, y - 0.6],
        [x + len, y - len * 0.48],
        [x, y + 0.6],
      ],
      g
    );
    disc(x, y, 1.1, light);
  }

  // Clouds settle into long, fine bands along the horizon.
  for (let i = 0; i < 23; i++) {
    const x = pick(-50, 725),
      y = pick(75, 214),
      w = pick(27, 120);
    ctx.globalAlpha = pick(0.08, 0.24);
    for (let j = 0; j < 9; j++) {
      const t = pick(-1, 1);
      ctx.fillStyle = i % 3 ? light : mid;
      ctx.beginPath();
      ctx.ellipse(x + t * w * 0.42, y + pick(-3, 3), w * pick(0.12, 0.48), pick(0.25, 2.8) * (1 - 0.5 * Math.abs(t)), 0, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  glow(sunX, sunY, radius * 1.7, light + "99");
  disc(
    sunX,
    sunY,
    radius,
    gradient(0, sunY - radius, 0, sunY + radius, [
      [0, "#fffef0"],
      [0.65, light],
      [1, mist],
    ])
  );
  for (let i = 1; i <= 6; i++) {
    const y = i * 6;
    const w = Math.sqrt(radius * radius - y * y);
    ctx.fillStyle = low + "c0";
    ctx.fillRect(sunX - w, sunY + y, w * 2, 0.42 * i);
  }
  const flockX = pick(91, 128),
    flockY = pick(96, 127);
  for (let i = 0; i < 7; i++) {
    const x = flockX + pick(-30, 37),
      y = flockY + pick(-12, 14),
      s = pick(2.5, 5.8);
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 0.36);
    ctx.quadraticCurveTo(x - s * 0.28, y - s * 0.32, x, y + s * 0.26);
    ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.43, x + s, y - s * 0.67);
    ctx.strokeStyle = near;
    ctx.lineWidth = s * 0.21;
    ctx.stroke();
  }

  // Midpoint displacement gives every ridge a different silhouette at each scale.
  function ridge(points, amplitude) {
    const line = [];
    function split(x1, y1, x2, y2, a) {
      if (x2 - x1 <= 0.65) {
        line.push([x1, y1]);
        return;
      }
      const x = (x1 + x2) * 0.5,
        y = (y1 + y2) * 0.5 + pick(-a, a) * relief;
      split(x1, y1, x, y, a * 0.61);
      split(x, y, x2, y2, a * 0.61);
    }
    for (let j = 1; j < points.length; j++) split(...points[j - 1], ...points[j], amplitude);
    return line;
  }

  function pine(x, y, h, color) {
    const w = h * pick(0.13, 0.22);
    ctx.fillStyle = color;
    ctx.fillRect(x - 0.013 * h, y - h, 0.026 * h, h + 1);
    const branches = Math.max(6, Math.floor(h * 0.29));
    const outline = [[x, y - h]];
    for (const sign of [1, -1]) {
      for (let i = 1; i <= branches; i++) {
        const depth = (sign === 1 ? i : branches + 1 - i) / branches;
        const bx = x + sign * w * depth ** 0.75 * pick(0.67, 1.15);
        const by = y - h + depth * h * 0.88;
        outline.push([x + (bx - x) * 0.49, by - 0.08 * h], [bx, by + pick(-0.025, 0.04) * h]);
      }
      if (sign === 1) outline.push([x, y - h * 0.16]);
    }
    polygon(outline, color);
  }
  const ridges = [
    [
      [0, 133],
      [89, 168],
      [167, 137],
      [243, 195],
      [316, 159],
      [407, 110],
      [513, 165],
      [636, 112],
      [721, 134],
    ],
    [
      [0, 153],
      [109, 202],
      [169, 176],
      [260, 218],
      [357, 173],
      [423, 194],
      [581, 142],
      [721, 160],
    ],
    [
      [0, 183],
      [101, 212],
      [204, 236],
      [279, 225],
      [369, 193],
      [488, 226],
      [644, 171],
      [721, 174],
    ],
    [
      [0, 182],
      [85, 212],
      [164, 229],
      [224, 247],
      [321, 237],
      [466, 212],
      [575, 223],
      [721, 187],
    ],
  ];
  ridges.forEach((points, index) => {
    const c = [mid, far, hill, near][index];
    const line = ridge(
      points.map(([x, y]) => [x, y + pick(-10, 10)]),
      [17, 11, 7, 4][index]
    );
    ctx.globalAlpha = [0.62, 0.84, 0.93, 1][index];
    const g = gradient(0, 160, 0, 246, [
      [0, c],
      [0.64, c + "e3"],
      [1, [mist, low, far, hill][index]],
    ]);
    polygon([...line, [721, 255], [0, 255]], g);
    if (index === 3)
      for (let i = 0; i < line.length; i += 2) {
        const [x, y] = line[i];
        pine(x, y + 1, pick(1, 7) * pines, near);
      }
  });
  ctx.globalAlpha = 1;
  // Lake, wind-rippled streaks and the sun's path.
  ctx.fillStyle = gradient(0, horizon, 0, 360, [
    [0, low],
    [0.31, mid],
    [1, near],
  ]);
  ctx.fillRect(0, horizon, 720, 116);
  glow(sunX, 253, 86, mist + "87");
  for (let i = 0; i < 3000; i++) {
    const x = pick(0, 720),
      d = random();
    ctx.fillStyle = [hill, near, light, far, low][i % 5];
    ctx.globalAlpha = pick(0.06, 0.48);
    ctx.fillRect(x, horizon + d * 116, pick(1, 15) * (1 + d), pick(0.22, 0.93));
  }
  for (let i = 0; i < 710; i++) {
    const d = random(),
      w = pick(1, 13) * (1 + d);
    const x = sunX + (random() + random() - 1) * (28 + d * 60);
    ctx.fillStyle = i % 4 === 0 ? mist : light;
    ctx.globalAlpha = (1 - d * 0.87) * pick(0.32, 1);
    ctx.fillRect(x - w * 0.5, horizon + d * 116, w, pick(0.3, 1.6));
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 16; i++) glint(sunX + pick(-34, 39), pick(248, 323), pick(0.9, 2.4), light);

  // A single boat for scale.
  const bx = sunX + 69,
    by = 273;
  polygon(
    [
      [bx - 12, by - 1],
      [bx + 12, by - 1],
      [bx + 8, by + 2],
      [bx - 8, by + 2],
    ],
    ink
  );
  polygon(
    [
      [bx, by - 23],
      [bx, by - 3],
      [bx - 10, by - 3],
    ],
    light
  );
  polygon(
    [
      [bx + 1, by - 18],
      [bx + 1, by - 3],
      [bx + 8, by - 3],
    ],
    near
  );
  ctx.fillStyle = ink;
  ctx.fillRect(bx, by - 24, 0.8, 24);
  for (let i = 0; i < 6; i++) ctx.fillRect(bx - 6 + pick(-4, 3), by + 3 + i * 1.7, pick(2, 12), 0.6);
  const bank = ridge(
    [
      [0, 260],
      [96, 298],
      [159, 338],
      [246, 361],
      [304, 356],
      [388, 316],
      [472, 344],
      [625, 295],
      [721, 264],
    ],
    4
  );
  for (const [x, y] of bank) {
    if (random() < 0.3 * pines) pine(x, y + 4, pick(5, 37) * (0.14 + Math.min(1, Math.abs(x - 229) / 173)), ink);
  }
  polygon([...bank, [721, 380], [0, 380]], ink);
  for (const [x, y, h] of [
    [9, 288, 137],
    [42, 304, 113],
    [72, 317, 69],
    [114, 346, 75],
    [379, 347, 62],
    [691, 310, 134],
    [642, 323, 88],
    [582, 339, 66],
  ]) {
    pine(x, y, h * pick(0.8, 1.12), ink);
  }
  ctx.restore();
}
