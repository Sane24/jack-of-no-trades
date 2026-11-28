const W = 1600;
const H = 900;

// converts a mouse event's client position into 1600x900 stage coordinates
export function toStagePoint(clientX: number, clientY: number): { x: number; y: number } {
  const el = document.getElementById('stage');
  if (!el) return { x: clientX, y: clientY };
  const r = el.getBoundingClientRect();
  return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
}
