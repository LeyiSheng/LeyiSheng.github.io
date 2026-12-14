// Take a clean shot immediately after rendering, while WebGL's back buffer is still valid.
export function postcard(view, found, light, friend) {
  const page = document.createElement("canvas");
  const w = view.width,
    h = view.height;
  const unit = Math.min(w / 1080, h / 650);
  const margin = Math.round(unit * 25);
  page.width = w + 2 * margin;
  page.height = h + 2 * margin + Math.round(unit * 104);
  const ctx = page.getContext("2d");
  ctx.fillStyle = "#fffbef";
  ctx.fillRect(0, 0, page.width, page.height);
  ctx.drawImage(view, margin, margin);
  ctx.translate(margin, h + margin);
  ctx.scale(unit, unit);
  const right = w / unit;
  ctx.fillStyle = "#192947";
  ctx.font = "italic bold 56px Georgia,serif";
  ctx.fillText("Sky Isle", 6, 77);
  ctx.font = "600 19px Inter, sans-serif";
  ctx.fillStyle = "#495573";
  ctx.fillText("Leyi Sheng   /   " + light + (friend ? " with " + friend : ""), 270, 71);
  ctx.fillStyle = "#c5295c";
  ctx.textAlign = "right";
  ctx.font = "bold 20px monospace";
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  ctx.fillText(date, right - 98, 53);
  ctx.font = "16px monospace";
  ctx.fillText("LEYISHENG.GITHUB.IO", right - 98, 80);
  ctx.translate(right - 45, 58);
  ctx.rotate(-0.18);
  ctx.strokeStyle = "#c5295c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 39, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "bold 18px monospace";
  ctx.fillText(found + " / 5", 0, 7);
  page.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.download = "Sky-Isle-" + (friend ? friend + "-" : "") + date.replaceAll(" ", "-") + ".png";
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
}
