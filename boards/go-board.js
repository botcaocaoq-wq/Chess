// ===== BÀN CỜ VÂY =====
const wood = new Image(); wood.onload = () => { if (G && (G.type.startsWith("go") || isXq(G.type))) drawGame(); }; wood.src = "images/go.jpg";
function drawGo(s, score, myTurn, scoring, count) {
  const cv = $("goban"), x = cv.getContext("2d"), n = s.n, gap = cv.width / (n + 1), dead = G.dead || {};
  const pos = i => [gap * (i % n + 1), gap * (((i / n) | 0) + 1)];
  x.clearRect(0, 0, cv.width, cv.height);
  if (wood.complete && wood.naturalWidth) x.drawImage(wood, 0, 0, cv.width, cv.height); else { x.fillStyle = "#d8a65a"; x.fillRect(0, 0, cv.width, cv.height); }
  x.strokeStyle = "#4a2f14"; x.lineWidth = 1.5;
  for (let k = 1; k <= n; k++) { x.beginPath(); x.moveTo(gap, gap * k); x.lineTo(gap * n, gap * k); x.moveTo(gap * k, gap); x.lineTo(gap * k, gap * n); x.stroke(); }
  x.fillStyle = "#4a2f14"; x.font = `bold ${gap * .28}px system-ui`; x.textAlign = "center"; x.textBaseline = "middle";
  for (let k = 0; k < n; k++) { x.fillText("ABCDEFGHJKLMNOPQRST"[k], gap * (k + 1), gap * (n + .7)); x.fillText(n - k, gap * (n + .7), gap * (k + 1)); }
  const stars = n === 9 ? [2, 4, 6] : n === 13 ? [3, 6, 9] : [3, 9, 15];
  stars.forEach(a => stars.forEach(b => { x.beginPath(); x.arc(gap * (a + 1), gap * (b + 1), Math.max(3, gap * .08), 0, 7); x.fill(); }));
  s.board.forEach((c, i) => {
    const [px, py] = pos(i), r = gap * .47;
    if (c !== ".") {
      x.save(); x.globalAlpha = dead[i] ? .4 : 1;
      x.shadowColor = "rgba(40,20,0,.55)"; x.shadowBlur = gap * .15; x.shadowOffsetX = gap * .07; x.shadowOffsetY = gap * .12;
      const g = x.createRadialGradient(px - r * .35, py - r * .4, r * .08, px, py, r);
      g.addColorStop(0, c === "B" ? "#8a8a92" : "#ffffff"); g.addColorStop(.55, c === "B" ? "#1d1d22" : "#eceae4"); g.addColorStop(1, c === "B" ? "#050506" : "#b9b5ab");
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.restore();
    }
    if (i === s.last) { x.strokeStyle = "#19a7ff"; x.lineWidth = gap * .08; x.beginPath(); x.arc(px, py, r * .55, 0, 7); x.stroke(); }
    if (score?.owner[i]) { x.fillStyle = score.owner[i] === "B" ? "#111" : "#fff"; x.fillRect(px - gap * .12, py - gap * .12, gap * .24, gap * .24); }
  });
  cv.onclick = e => {
    // offsetX/offsetY tính đúng cả khi bàn đang nghiêng 3D
    const k = cv.width / cv.clientWidth;
    const gx = Math.round(e.offsetX * k / gap) - 1, gy = Math.round(e.offsetY * k / gap) - 1;
    if (gx < 0 || gy < 0 || gx >= n || gy >= n) return;
    const i = gy * n + gx;
    if (scoring && s.board[i] !== ".") {
      const st = group(s.board, i, n).stones;
      return update(g => { g.dead = { ...g.dead }; const on = !g.dead[i]; st.forEach(j => on ? g.dead[j] = true : delete g.dead[j]); delete g.ok; });
    }
    if (!myTurn) return;
    const err = goPlay(goCopy(s), i);
    $("err").textContent = err || "";
    if (!err) push(String(i), count);
  };
}
