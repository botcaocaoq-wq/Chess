// ===== ĐẤU VỚI MÁY =====
// Cờ vua: dùng API miễn phí chess-api.com (máy cờ Stockfish), không cần key.
// Cờ khác: "AI cơ bản" viết sẵn trong web (thắng nếu được, ăn quân, chặn, còn lại đi ngẫu nhiên).
const CHESS_API = "https://chess-api.com/v1";
const LEVELS = { "Dễ": 1, "Vừa": 6, "Khó": 12 };
let aiBusy = false, aiLevel = "Vừa";

$("btnAI").onclick = () => openAI("chess");
function openAI(game) {
  if (inGame()) return;
  modal(`<p><b>Đấu với máy</b></p>
    <p>Trò chơi: <select id="aiG">${CATALOG.filter(([t]) => !MULTI.includes(t)).map(([t, n]) => `<option value="${t}" ${t === game ? "selected" : ""}>${n}</option>`).join("")}</select></p>
    <p id="aiLv">Độ khó cờ vua: <select id="aiL">${Object.keys(LEVELS).map(k => `<option ${k === aiLevel ? "selected" : ""}>${k}</option>`).join("")}</select></p>
    <p id="aiSz">Bàn cờ vây: <select id="aiSize"><option>9</option><option>13</option><option>19</option></select></p>
    <p><small id="aiNote"></small></p>`,
    [["Chơi", () => { aiLevel = $("aiL").value; startAI($("aiG").value, +$("aiSize").value); }], ["Đóng"]]);
  const sync = () => {
    const t = $("aiG").value;
    $("aiLv").hidden = t !== "chess"; $("aiSz").hidden = t !== "go";
    $("aiNote").textContent = t === "chess" ? "Máy cờ Stockfish qua chess-api.com." : "AI cơ bản: đi theo luật đơn giản, phù hợp để tập chơi.";
  };
  $("aiG").onchange = sync; sync();
}
function startAI(type, size) {
  aiBusy = false; sel = null;
  G = { local: true, type, size, tc: "Không tính giờ", seats: [uid, "ai"], start: now() };
  if (type === "up") G.deck = xqDeck();
  $("lobby").hidden = true; $("game").hidden = false; drawGame();
}

const chessList = st => st.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ""));
async function stockfish(st) {
  const r = await fetch(CHESS_API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fen: st.fen(), depth: LEVELS[aiLevel] }), signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw new Error("API " + r.status);
  const d = await r.json(), legal = chessList(st);
  const found = [d.from && d.to && d.from + d.to + (d.promotion || ""), d.move, d.lan].find(m => legal.includes(m));
  if (!found) throw new Error("API trả về nước không hợp lệ");
  return found;
}
// thử đi một nước trên bản sao thế cờ
function trial(m) {
  const moves = G.moves, saved = clocks;
  G.moves = [...(moves || []), m];
  try { return replay(); } finally { G.moves = moves; clocks = saved; }
}
function basicMove(st) {
  const type = G.type;
  if (type === "go") return st.passes ? "pass" : randomMove(st);
  if (type === "gammon" && !st.dice.length) return rollMove();
  const legal = type === "chess" ? chessList(st) : isXq(type) ? xqAllMoves(st) : EXTRA[type].legal(st);
  let best, top = -Infinity;
  for (const m of legal) {
    let v = Math.random() * 3;
    const after = trial(m);
    if (type === "chess") {
      const last = after.history({ verbose: true }).pop();
      if (after.in_checkmate()) v += 1000; else if (last?.captured) v += 10;
    } else if (isXq(type)) {
      const e = xqEnd(after);
      if (e && e[0] === 1) v += 1000; else if (after.captured) v += 10;
    } else {
      if (after.winner === 1) v += 1000; else if (after.winner === 0) v -= 1000;
      else if (after.captured && type !== "reversi") v += 10;
      if (type === "caro" || type === "four") {
        // chặn đối thủ và đánh gần quân đã có
        const i = after.last, probe = { ...st, board: st.board.slice() };
        probe.board[i] = { p: 0 };
        if (lineWin(probe, i, type === "caro" ? 5 : 4)) v += 500;
        const x = i % st.cols, y = (i / st.cols) | 0;
        for (const [dx, dy] of DIRS8) for (let k = 1; k <= 2; k++) { const j = cellAt(st, x + dx * k, y + dy * k); if (j >= 0 && st.board[j]) v += st.board[j].p === 1 ? 3 / k : 2.5 / k; }
        v -= (Math.abs(x - (st.cols - 1) / 2) + Math.abs(y - (st.rows - 1) / 2)) / 10;
      }
      if (type === "reversi") {
        const i = +m, corner = [0, 7, 56, 63].includes(i);
        if (corner) v += 50; else if ([9, 14, 49, 54].includes(i)) v -= 8;
      }
    }
    if (v > top) { top = v; best = m; }
  }
  return best;
}
// nếu tới lượt máy thì chọn nước và đi
function aiTurn(st, count) {
  if (!G?.local || G.result || aiBusy || seatNow(st) !== 1 || st.passes >= 2) return;
  const game = G; aiBusy = true;
  $("status").textContent = "Máy đang suy nghĩ...";
  setTimeout(async () => {
    if (G !== game) return;
    let move;
    if (G.type === "chess") {
      try { move = await stockfish(st); }
      catch { if (G === game) $("err").textContent = "Không gọi được chess-api.com, máy đi bằng AI cơ bản."; }
    }
    if (G !== game || G.result) return;
    move ??= basicMove(st);
    aiBusy = false;
    if (move != null) push(move, count);
  }, 500);
}
