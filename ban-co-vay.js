function drawGo(s, score, myTurn, scoring, count) {
  const cv = $("goban"), x = cv.getContext("2d"), n = s.n, gap = cv.width / (n + 1), dead = G.dead || {};
  const pos = i => [gap * (i % n + 1), gap * (((i / n) | 0) + 1)];
  x.clearRect(0, 0, cv.width, cv.height); x.strokeStyle = "#432"; x.lineWidth = 1.5;
  for (let k = 1; k <= n; k++) { x.beginPath(); x.moveTo(gap, gap * k); x.lineTo(gap * n, gap * k); x.moveTo(gap * k, gap); x.lineTo(gap * k, gap * n); x.stroke(); }
  const stars = n === 9 ? [2, 4, 6] : n === 13 ? [3, 6, 9] : [3, 9, 15];
  x.fillStyle = "#432"; stars.forEach(a => stars.forEach(b => { x.beginPath(); x.arc(gap * (a + 1), gap * (b + 1), 4, 0, 7); x.fill(); }));
  s.board.forEach((c, i) => {
    const [px, py] = pos(i);
    if (c !== ".") {
      x.globalAlpha = dead[i] ? .35 : 1; x.fillStyle = c === "B" ? "#111" : "#f5f5f5";
      x.beginPath(); x.arc(px, py, gap * .46, 0, 7); x.fill(); x.globalAlpha = 1;
    }
    if (i === s.last) { x.strokeStyle = "#e33"; x.lineWidth = 3; x.beginPath(); x.arc(px, py, gap * .2, 0, 7); x.stroke(); }
    if (score?.owner[i]) { x.fillStyle = score.owner[i] === "B" ? "#111" : "#fff"; x.fillRect(px - gap * .12, py - gap * .12, gap * .24, gap * .24); }
  });
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width;
    const gx = Math.round((e.clientX - r.left) * k / gap) - 1, gy = Math.round((e.clientY - r.top) * k / gap) - 1;
    if (gx < 0 || gy < 0 || gx >= n || gy >= n) return;
    const i = gy * n + gx;
    if (scoring && s.board[i] !== ".") {
      const st = group(s.board, i, n).stones;
      return update(g => { g.dead = { ...g.dead }; const on = !g.dead[i]; st.forEach(j => on ? g.dead[j] = true : delete g.dead[j]); delete g.ok; });
    }
    if (!myTurn) return;
    const err = goPlay({ ...s, board: s.board.slice(), caps: { ...s.caps }, history: new Set(s.history) }, i);
    $("err").textContent = err || "";
    if (!err) push(String(i), count);
  };
}
