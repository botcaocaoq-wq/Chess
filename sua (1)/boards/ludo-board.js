// ===== BÀN CỜ CÁ NGỰA =====
const NGUA_NAMES = ["Xanh lá", "Vàng", "Xanh dương", "Đỏ"], NGUA_COLORS = ["#1f9d45", "#f2b800", "#2457d6", "#d9222e"];
const NGUA_IMG = [1, 2, 3, 0]; // ảnh ngua0=đỏ, ngua1=lá, ngua2=vàng, ngua3=dương
// 52 ô vòng ngoài trên lưới 15×15, bắt đầu từ đầu cánh trên, theo chiều kim đồng hồ
const NGUA_PATH = (() => {
  let p = [[7, 0]];
  const line = (x, y, dx, dy, n) => { for (let i = 0; i < n; i++) p.push([x + dx * i, y + dy * i]); };
  line(8, 0, 0, 1, 6); line(9, 6, 1, 0, 6); p.push([14, 7]); line(14, 8, -1, 0, 6); line(8, 9, 0, 1, 6);
  p.push([7, 14]); line(6, 14, 0, -1, 6); line(5, 8, -1, 0, 6); p.push([0, 7]); line(0, 6, 1, 0, 6); line(6, 5, 0, -1, 6);
  return p;
})();
const nguaLadder = (c, k) => [[7, k], [14 - k, 7], [7, 14 - k], [k, 7]][c];
const NGUA_HOME = [[9, 0], [9, 9], [0, 9], [0, 0]]; // chuồng nằm ngay sau cửa xuất quân
function drawNgua(s, myTurn, count) {
  const box = $("ngua"); box.innerHTML = "";
  const put = (cls, x, y, w, style, text = "") => {
    const d = document.createElement("div"); d.className = cls;
    d.style.cssText = `left:${x * 100 / 15}%;top:${y * 100 / 15}%;width:${w * 100 / 15}%;height:${w * 100 / 15}%;${style}`;
    d.innerHTML = text; box.append(d); return d;
  };
  for (let c = 0; c < 4; c++) {
    const [hx, hy] = NGUA_HOME[c], p = s.colors.indexOf(c);
    put("home", hx, hy, 6, `--c:${NGUA_COLORS[c]}`, `<div class="yard">${gi("horse-head")}</div><span>${p >= 0 ? esc(nameOf(G.seats[p])) : NGUA_NAMES[c]}</span>`);
    for (let h = 0; h < 4; h++) put("slot", hx + 1.5 + (h % 2) * 2, hy + 1.2 + (h >> 1) * 2, 1, `--c:${NGUA_COLORS[c]}`);
    for (let k = 1; k <= 6; k++) { const [x, y] = nguaLadder(c, k); put("cell ladder", x, y, 1, `--c:${NGUA_COLORS[c]}`, k); }
  }
  NGUA_PATH.forEach(([x, y], i) => {
    const start = [0, 1, 2, 3].find(c => nguaStart(c) === i), gate = [0, 1, 2, 3].find(c => c * 13 === i);
    const c = start ?? gate;
    // ô xuất quân có mũi tên chỉ hướng đi
    const [nx, ny] = NGUA_PATH[(i + 1) % NGUA_PATH.length];
    put("cell" + (start !== undefined ? " start" : gate !== undefined ? " gate" : ""), x, y, 1, c === undefined ? "" : `--c:${NGUA_COLORS[c]}`,
      start !== undefined ? `<svg viewBox="0 0 20 20" style="rotate:${Math.atan2(ny - y, nx - x) * 180 / Math.PI}deg"><path d="M3 7h7V2l8 8-8 8v-5H3z"/></svg>` : "");
  });
  put("cup", 7, 7, 1, "", gi("trophy-cup"));
  const movable = myTurn && s.die ? nguaMoves(s) : [];
  s.colors.forEach((color, p) => {
    if (s.out[p]) return;
    s.horses[p].forEach((v, h) => {
      let x, y;
      if (v === -1) { const [hx, hy] = NGUA_HOME[color]; x = hx + 1.5 + (h % 2) * 2; y = hy + 1.2 + (h >> 1) * 2; }
      else [x, y] = v >= 100 ? nguaLadder(color, v - 100) : NGUA_PATH[nguaCell(color, v)];
      const can = p === s.turn && movable.includes(h);
      const d = put("horse" + (can ? " can" : ""), x - .12, y - .28, 1.24, "", `<img src="images/ngua${NGUA_IMG[color]}.png" alt="ngựa ${NGUA_NAMES[color]}">`);
      d.dataset.h = `${p}-${h}`;
      if (can) d.onclick = () => push("m" + h, count);
    });
  });
}
