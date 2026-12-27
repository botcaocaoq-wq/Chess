// ===== HÌNH QUÂN VÀ HÌNH BÀN LỤC GIÁC =====
// Hình quân cờ vua: bộ Cburnett (Wikimedia Commons, giấy phép CC BY-SA 3.0)
const pieceImg = id => `<svg class="pimg" viewBox="0 0 40 40"><use href="images/pieces.svg#${id}"/></svg>`;
// Bàn lục giác cho 3 người: mỗi người giữ một cạnh. u: -1 (trái) .. 1 (phải), v: 0 (đáy) .. 1 (giữa bàn)
const HEX_R = 8, HEX_H = HEX_R * Math.sqrt(3) / 2;
function hexPoint(u, v, turnDeg) {
  const a = Math.abs(u), side = u < 0 ? -1 : 1;
  const back = [0, HEX_H], vertex = [side * HEX_R / 2, HEX_H], mid = [side * HEX_H * Math.sqrt(3) / 2, HEX_H / 2];
  const x = (1 - a) * (1 - v) * back[0] + a * (1 - v) * vertex[0] + a * v * mid[0];
  const y = (1 - a) * (1 - v) * back[1] + a * (1 - v) * vertex[1] + a * v * mid[1];
  const t = turnDeg * Math.PI / 180;
  return [+(x * Math.cos(t) - y * Math.sin(t)).toFixed(3), +(x * Math.sin(t) + y * Math.cos(t)).toFixed(3)];
}
const hexOutline = (scale = 1) => [0, 60, 120, 180, 240, 300].map(d => [HEX_R * scale * Math.cos(d * Math.PI / 180), HEX_R * scale * Math.sin(d * Math.PI / 180)].join()).join(" ");
