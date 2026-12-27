// ===== BÀN CỜ TƯỚNG / CỜ ÚP =====
const XQ_CHAR = { r: { K: "帥", A: "仕", E: "相", H: "傌", R: "俥", C: "炮", P: "兵" }, b: { K: "將", A: "士", E: "象", H: "馬", R: "車", C: "砲", P: "卒" } };
function drawXq(s, myTurn, flip, count) {
  const cv = $("tuong"), x = cv.getContext("2d"), g = 90, W = 900, H = 990;
  const pos = i => { const j = flip ? 89 - i : i; return [g * (j % 9 + 1) , g * (((j / 9) | 0) + 1)]; };
  const grain = (X, Y, w, h) => { if (wood.complete && wood.naturalWidth) x.drawImage(wood, X, Y, w, h); else { x.fillStyle = "#d8a65a"; x.fillRect(X, Y, w, h); } };
  // khung gỗ sẫm, mặt bàn sáng
  grain(0, 0, W, H); x.fillStyle = "#3d1c07c0"; x.fillRect(0, 0, W, H);
  grain(30, 30, W - 60, H - 60); x.fillStyle = "#ffe9b840"; x.fillRect(30, 30, W - 60, H - 60);
  x.strokeStyle = "#e9bd6a"; x.lineWidth = 3; x.strokeRect(12, 12, W - 24, H - 24); x.strokeRect(30, 30, W - 60, H - 60);
  [[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]].forEach(([a, b]) => { x.fillStyle = "#e9bd6a"; x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); });
  const line = (a, b, c, d) => { x.beginPath(); x.moveTo(g * (a + 1), g * (b + 1)); x.lineTo(g * (c + 1), g * (d + 1)); x.stroke(); };
  // sông
  const water = x.createLinearGradient(0, g * 5, 0, g * 6); water.addColorStop(0, "#7fb8cf66"); water.addColorStop(.5, "#3f8fb866"); water.addColorStop(1, "#7fb8cf66");
  x.fillStyle = water; x.fillRect(g, g * 5, g * 8, g);
  x.strokeStyle = "#3b220d"; x.lineWidth = 2.5;
  for (let r = 0; r < 10; r++) line(0, r, 8, r);
  for (let c = 0; c < 9; c++) if (c === 0 || c === 8) line(c, 0, c, 9); else { line(c, 0, c, 4); line(c, 5, c, 9); }
  [0, 7].forEach(r => { line(3, r, 5, r + 2); line(5, r, 3, r + 2); });
  x.lineWidth = 5; x.strokeRect(g - 12, g - 12, g * 8 + 24, g * 9 + 24);
  // dấu góc ở vị trí Pháo và Tốt
  x.lineWidth = 3;
  [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap(c => [[c, 3], [c, 6]])].forEach(([c, r]) => {
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      if ((c === 0 && dx < 0) || (c === 8 && dx > 0)) continue;
      const px = g * (c + 1) + dx * 9, py = g * (r + 1) + dy * 9;
      x.beginPath(); x.moveTo(px + dx * 17, py); x.lineTo(px, py); x.lineTo(px, py + dy * 17); x.stroke();
    }
  });
  x.fillStyle = "#3b220d"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "bold 46px 'KaiTi','STKaiti','Noto Serif CJK SC',serif"; x.fillText("楚  河", g * 3, g * 5.5); x.fillText("漢  界", g * 7, g * 5.5);
  if (s.last) s.last.forEach(i => { const [px, py] = pos(i); x.strokeStyle = "#1b7cff"; x.lineWidth = 4; x.strokeRect(px - 40, py - 40, 80, 80); });
  s.board.forEach((p, i) => {
    if (!p) return;
    const [px, py] = pos(i), color = p.c === "r" ? "#b81f1f" : "#171311";
    const disc = (cy, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(px, cy, r, 0, 7); x.fill(); };
    const shade = (a, b, c) => { const gr = x.createRadialGradient(px - 14, py - 20, 4, px, py - 4, 46); gr.addColorStop(0, a); gr.addColorStop(.65, b); gr.addColorStop(1, c); return gr; };
    // quân gỗ dày: bóng đổ, thân quân, mặt quân
    x.save(); x.shadowColor = "#000a"; x.shadowBlur = 10; x.shadowOffsetY = 7; disc(py + 3, 40, "#7b4a1c"); x.restore();
    disc(py - 3, 40, p.down ? shade(p.c === "r" ? "#e0675a" : "#6b625e", p.c === "r" ? "#a8322a" : "#2f2927", p.c === "r" ? "#6d1a14" : "#141110") : shade("#fffaea", "#f4dba6", "#c99a54"));
    x.lineWidth = 3; x.strokeStyle = p.down ? "#e8c37a" : color;
    x.beginPath(); x.arc(px, py - 3, 33, 0, 7); x.stroke();
    x.lineWidth = 1.2; x.beginPath(); x.arc(px, py - 3, 29, 0, 7); x.stroke();
    if (p.down) { x.strokeStyle = "#e8c37a"; x.lineWidth = 3; x.beginPath(); x.arc(px, py - 3, 14, 0, 7); x.stroke(); disc(py - 3, 5, "#e8c37a"); }
    else {
      x.font = "bold 46px 'KaiTi','STKaiti','Noto Serif CJK SC',serif";
      x.fillStyle = "#fff9"; x.fillText(XQ_CHAR[p.c][p.t], px, py + 1);
      x.fillStyle = color; x.fillText(XQ_CHAR[p.c][p.t], px, py - 1);
    }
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
