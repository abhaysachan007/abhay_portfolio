// where the bullet meets the glass, as a share of the pane
export const HIT = { x: 0.56, y: 0.46 };

// the window the sniper is aiming at: the same picture in the street and up close
export function paintPane(
  pane: HTMLCanvasElement,
  w: number,
  h: number,
  dpr: number,
  family: string,
) {
  const g = pane.getContext("2d");
  if (!g) return;
  pane.width = Math.round(w * dpr);
  pane.height = Math.round(h * dpr);
  g.scale(dpr, dpr);
  const tint = g.createLinearGradient(0, 0, w, h);
  tint.addColorStop(0, "#2a2f30");
  tint.addColorStop(0.5, "#15181a");
  tint.addColorStop(1, "#232728");
  g.fillStyle = tint;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,0.045)";
  for (const [x, size] of [
    [0.1, 0.16],
    [0.3, 0.05],
    [0.68, 0.2],
  ]) {
    g.beginPath();
    g.moveTo(x * w + h * 0.35, 0);
    g.lineTo((x + size) * w + h * 0.35, 0);
    g.lineTo((x + size) * w - h * 0.35, h);
    g.lineTo(x * w - h * 0.35, h);
    g.fill();
  }
  const lines = w < 700 ? ["THE", "HEADLINES"] : ["THE HEADLINES"];
  g.font = `900 100px ${family}`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  const size = Math.min((w * 0.84 * 100) / widest, h * 0.3);
  g.font = `900 ${size}px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#e8e1d3";
  lines.forEach((l, i) => {
    g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size);
  });
}
