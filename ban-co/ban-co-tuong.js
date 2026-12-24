// ===== BÀN CỜ TƯỚNG / CỜ ÚP =====
const XQ_CHAR = { r: { K: "帥", A: "仕", E: "相", H: "傌", R: "俥", C: "炮", P: "兵" }, b: { K: "將", A: "士", E: "象", H: "馬", R: "車", C: "砲", P: "卒" } };
function drawXq(s, myTurn, flip, count) {
  const cv = $("tuong"), x = cv.getContext("2d"), g = 90, W = 900, H = 990;
  const pos = i => { const j = flip ? 89 - i : i; return [g * (j % 9 + 1) , g * (((j / 9) | 0) + 1)]; };
  if (wood.complete && wood.naturalWidth) x.drawImage(wood, 0, 0, W, H); else { x.fillStyle = "#d8a65a"; x.fillRect(0, 0, W, H); }
  const line = (a, b, c, d) => { x.beginPath(); x.moveTo(g * (a + 1), g * (b + 1)); x.lineTo(g * (c + 1), g * (d + 1)); x.stroke(); };
  x.strokeStyle = "#4a2f14"; x.lineWidth = 2;
  for (let r = 0; r < 10; r++) line(0, r, 8, r);
  for (let c = 0; c < 9; c++) if (c === 0 || c === 8) line(c, 0, c, 9); else { line(c, 0, c, 4); line(c, 5, c, 9); }
  [0, 7].forEach(r => { line(3, r, 5, r + 2); line(5, r, 3, r + 2); });
  x.lineWidth = 4; x.strokeRect(g - 10, g - 10, g * 8 + 20, g * 9 + 20);
  x.fillStyle = "#4a2f14"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "bold 40px serif"; x.fillText("楚 河", g * 3, g * 5.5); x.fillText("漢 界", g * 7, g * 5.5);
  if (s.last) s.last.forEach(i => { const [px, py] = pos(i); x.strokeStyle = "#1b7cff"; x.lineWidth = 4; x.strokeRect(px - 40, py - 40, 80, 80); });
  s.board.forEach((p, i) => {
    if (!p) return;
    const [px, py] = pos(i), color = p.c === "r" ? "#b81f1f" : "#171311";
    x.save(); x.shadowColor = "#0008"; x.shadowBlur = 8; x.shadowOffsetY = 5;
    x.fillStyle = p.down ? (p.c === "r" ? "#a8322a" : "#2b2624") : "#f6e3bd";
    x.beginPath(); x.arc(px, py, 39, 0, 7); x.fill(); x.restore();
    x.lineWidth = 3; x.strokeStyle = p.down ? "#e8c37a" : color;
    x.beginPath(); x.arc(px, py, 31, 0, 7); x.stroke();
    if (!p.down) { x.fillStyle = color; x.font = "bold 44px 'KaiTi','Noto Serif CJK SC',serif"; x.fillText(XQ_CHAR[p.c][p.t], px, py + 2); }
    if (i === sel) { x.lineWidth = 6; x.strokeStyle = "#1fc47a"; x.beginPath(); x.arc(px, py, 41, 0, 7); x.stroke(); }
    if (p.t === "K" && p.c === s.turn && xqInCheck(s, s.turn)) { x.lineWidth = 7; x.strokeStyle = "#ff2020"; x.beginPath(); x.arc(px, py, 42, 0, 7); x.stroke(); }
  });
  const targets = typeof sel === "number" ? xqMovesFrom(s, sel) : [];
  targets.forEach(i => { const [px, py] = pos(i); x.fillStyle = "#1b8cffbb"; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill(); });
  cv.onclick = e => {
    if (!myTurn) return;
    const k = W / cv.clientWidth, cx = Math.round(e.offsetX * k / g) - 1, cy = Math.round(e.offsetY * k / g) - 1;
    if (cx < 0 || cy < 0 || cx > 8 || cy > 9) return;
    const i = flip ? 89 - (cy * 9 + cx) : cy * 9 + cx;
    if (targets.includes(i)) return push(sel + "-" + i, count);
    sel = s.board[i]?.c === s.turn ? i : null; drawXq(s, myTurn, flip, count);
  };
}
