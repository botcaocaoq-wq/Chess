// ===== MÁY CHƠI CỜ =====
// Cờ vua: chess-api.com (máy cờ Stockfish). Cờ vây: features/gobot.js (tìm kiếm Monte Carlo).
// Cờ khác: "AI cơ bản" viết sẵn. "Đội 5 máy": 5 máy cùng xét rồi bỏ phiếu chọn một nước.
const CHESS_API = "https://chess-api.com/v1";
const LEVELS = { "Dễ": 1, "Vừa": 8, "Khó": 14 };
const GO_MS = { "Dễ": 400, "Vừa": 1500, "Khó": 4000 };
let aiBusy = "", aiLevel = "Vừa";

const isBot = id => /^(ai|bot\d+|team\d+)$/.test(id || "");
const botName = id => (G?.type === "chess" ? "AI Stockfish" : "AI cơ bản") + (/\d/.test(id) ? " " + id.replace(/\D/g, "") : "");
const teamName = id => "Đội 5 máy " + id.replace(/\D/g, "");
// người chịu trách nhiệm tính nước cho máy: người thật đầu tiên còn trong ván
const driverOf = st => G.local ? uid : G.seats.find((id, i) => !isBot(id) && !st.out?.[i] && (id === uid || online[id]));

$("btnAI").onclick = () => openAI("chess");
function openAI(game) {
  if (inGame()) return;
  modal(`<p><b>Đấu với máy</b></p>
    <p>Trò chơi: <select id="aiG">${CATALOG.filter(([t]) => t !== "go2" && canPlay(t)).map(([t, n]) => `<option value="${t}" ${t === game ? "selected" : ""}>${n}</option>`).join("")}</select></p>
    <p id="aiNum">Số người cả bàn (gồm bạn): <select id="aiN"></select></p>
    <p>Đối thủ: <select id="aiT"><option value="bot">Máy đơn</option><option value="team">Đội 5 máy cùng nghĩ</option></select></p>
    <p id="aiLv">Độ khó: <select id="aiL">${Object.keys(LEVELS).map(k => `<option ${k === aiLevel ? "selected" : ""}>${k}</option>`).join("")}</select></p>
    <p id="aiSz">Bàn cờ vây: <select id="aiSize"><option>9</option><option>13</option><option>19</option></select></p>
    <p id="aiXo">Số ô mỗi cạnh bàn XO (3-${XO_MAX}): <input id="aiX" type="number" min="3" max="${XO_MAX}" value="${XO_DEFAULT}" style="width:80px"></p>`,
    [["Chơi", () => { aiLevel = $("aiL").value; const t = $("aiG").value; startAI(t, t === "xo" ? xoSize($("aiX").value) : +$("aiSize").value, +$("aiN").value, $("aiT").value); }], ["Đóng"]]);
  const sync = () => {
    const t = $("aiG").value, [a, b] = seatRange(t);
    $("aiN").innerHTML = range(b - a + 1).map(k => `<option>${a + k}</option>`).join("");
    $("aiNum").hidden = a === b; $("aiLv").hidden = !["chess", "go"].includes(t); $("aiSz").hidden = t !== "go"; $("aiXo").hidden = t !== "xo";
  };
  $("aiG").onchange = sync; sync();
}
// số người ít nhất và nhiều nhất của mỗi trò
const seatRange = t => t === "ngua" ? [2, 4] : t === "typhu" ? [3, 6] : t === "tienlen" ? [2, 4] : t === "baimau" ? [2, 10] : t === "chess3" || t === "tamquoc" ? [3, 3] : [2, 2];
function startAI(type, size, players = seatRange(type)[0], kind = "bot", variant = "") {
  if (!canPlay(type)) return blockedNotice();
  aiBusy = ""; sel = null; $("err").textContent = "";
  G = { local: true, type, size, tc: "Không tính giờ", seats: [uid, ...range(players - 1).map(i => kind + (i + 1))], start: now() };
  if (type === "up") G.deck = xqDeck();
  if (isCard(type)) { G.deck = newDeck(type); G.variant = variant; }
  $("lobby").hidden = true; $("game").hidden = false; drawGame();
}

const chessList = st => st.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ""));
async function stockfish(st, depth) {
  const r = await fetch(CHESS_API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fen: st.fen(), depth }), signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw new Error("API " + r.status);
  const d = await r.json(), legal = chessList(st);
  const found = [d.from && d.to && d.from + d.to + (d.promotion || ""), d.move, d.lan].find(m => legal.includes(m));
  if (!found) throw new Error("API trả về nước không hợp lệ");
  return found;
}
// cờ vây: mỗi máy là một Web Worker; đội 5 máy thì cộng số lần xét của cả 5
async function goMove(st, team) {
  const legal = st.board.map((c, i) => c === "." && !goPlay(goCopy(st), i) ? i : -1).filter(i => i >= 0);
  if (!legal.length) return "pass";
  const score = goScore(st, {}), ahead = st.turn === "B" ? score.B > score.W : score.W > score.B;
  if (st.passes && ahead) return "pass";
  const ask = seed => new Promise((ok, no) => {
    const w = new Worker("features/gobot.js?v=14");
    w.onmessage = e => { w.terminate(); ok(e.data); }; w.onerror = e => { w.terminate(); no(e); };
    w.postMessage({ n: st.n, board: st.board, color: st.turn, komi: KOMI, legal, ms: GO_MS[aiLevel], passed: st.passes, seed });
  });
  const answers = await Promise.all(range(team ? 5 : 1).map(k => ask(Date.now() % 100000 + k * 7919 + 1)));
  const sum = {};
  answers.forEach(a => Object.entries(a.visits).forEach(([i, v]) => sum[i] = (sum[i] || 0) + v));
  const best = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0];
  return best ?? "pass";
}
// thử đi một nước trên bản sao thế cờ
function trial(m) {
  const moves = G.moves, saved = clocks;
  G.moves = [...(moves || []), m];
  try { return replay(); } finally { G.moves = moves; clocks = saved; }
}
const WORTH = { chess: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }, xq: { K: 100, R: 9, C: 4.5, H: 4, E: 2, A: 2, P: 1 }, c3: { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 }, tq: { G: 100, R: 9, C: 4.5, H: 4, E: 2, A: 2, S: 1 }, sg: { K: 100, R: 10, B: 8, G: 6, S: 5, N: 4, L: 3, P: 1 }, tl: { C: 100, F: 9, N: 8, S: 6, A: 5, T: 5, G: 3, H: 2, M: 1.5, E: 1.5, I: 1 } };
// giá trị quân đang đứng ở đích của nước đi
function worthAt(st, m) {
  const type = G.type;
  if (type === "chess") { const q = st.get(m.slice(2, 4)); return q ? WORTH.chess[q.type] : 0; }
  if (!/^\d+[-*]/.test(m) && !/^[A-Z]\*/.test(m)) return 0;
  const q = st.board?.[parseInt(m.split(/[-*]/)[1], 10)];
  if (!q) return 0;
  return isXq(type) ? WORTH.xq[q.t] : type === "chess3" ? WORTH.c3[q.t] : type === "tamquoc" ? WORTH.tq[q.t] : type === "shogi" ? WORTH.sg[q.t] : type === "tulenh" ? WORTH.tl[q.t] : type === "jungle" ? q.r : type === "cotoan" ? q.v || 100 : 1;
}
const movesOf = st => G.type === "chess" ? chessList(st) : isXq(G.type) ? xqAllMoves(st) : EXTRA[G.type].legal(st);
// chấm điểm mọi nước cho người đang tới lượt
function rank(st) {
  const type = G.type, me = seatNow(st);
  return movesOf(st).map(m => {
    let v = 0; const gain = worthAt(st, m), after = trial(m);
    const dest = type === "chess" ? m.slice(2, 4) : /[-*]/.test(m) ? m.split(/[-*]/)[1].replace("+", "") : null;
    let won = false, lost = false;
    if (type === "chess") won = after.in_checkmate();
    else if (isXq(type)) { const e = xqEnd(after); won = !!e && e[0] === me; }
    else { won = after.winner === me; lost = after.winner !== null && after.winner >= 0 && after.winner !== me; }
    if (won) v += 10000; else if (lost) v -= 10000; else v += gain * 10;
    if (!won && dest !== null && type !== "ganh" && seatNow(after) !== me) {
      // quân vừa đi có bị ăn lại không
      const reply = movesOf(after).some(r => type === "chess" ? r.slice(2, 4) === dest : r.split(/[-*]/)[1]?.replace("+", "") === dest);
      if (reply) { const mine = worthAt(after, type === "chess" ? "a1" + dest : "0-" + dest); v -= mine * 8; }
    }
    if (type === "caro" || type === "four" || type === "xo") {
      const i = after.last, probe = { ...st, board: st.board.slice() }, need = type === "xo" ? st.need : type === "caro" ? 5 : 4;
      probe.board[i] = { p: 1 - me };
      if (lineWin(probe, i, need)) v += 5000;
      const x = i % st.cols, y = (i / st.cols) | 0;
      // đường của mình và của địch đi qua ô này
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const p of [me, 1 - me]) {
        let run = 0, open = 0;
        for (const s of [1, -1]) { let k = 1, j; while ((j = cellAt(st, x + dx * k * s, y + dy * k * s)) >= 0 && st.board[j]?.p === p) { run++; k++; } if (j >= 0 && !st.board[j]) open++; }
        if (run + 1 + open >= need || run + 1 >= need) v += (p === me ? 1.2 : 1) * Math.pow(7, run) * open;
      }
      v -= (Math.abs(x - (st.cols - 1) / 2) + Math.abs(y - (st.rows - 1) / 2)) / 10;
    }
    if (type === "reversi") { const i = +m; if ([0, 7, 56, 63].includes(i)) v += 60; else if ([9, 14, 49, 54].includes(i)) v -= 25; else if (i % 8 === 0 || i % 8 === 7 || i < 8 || i > 55) v += 5; v -= movesOf(after).length; }
    return { m, v, after, won };
  });
}
// đội 5 máy: mỗi máy có tính cách riêng và nhìn thêm một nước của đối thủ
function teamPick(st, list) {
  const me = seatNow(st), top = list.sort((a, b) => b.v - a.v).slice(0, 14);
  const threat = top.map(o => {
    if (o.won || seatNow(o.after) === me) return 0;
    const saved = G.moves; let worst = 0;
    G.moves = [...(saved || []), o.m];
    try { worst = Math.max(0, ...rank(o.after).map(r => r.v)); } finally { G.moves = saved; }
    return worst;
  });
  const styles = [[1, .9], [1, .6], [1.3, .5], [.8, 1.2], [1, 1]], votes = Array(top.length).fill(0);
  styles.forEach(([a, d]) => { const score = top.map((o, i) => o.v * a - threat[i] * d + Math.random() * 2); votes[score.indexOf(Math.max(...score))]++; });
  const score = i => votes[i] * 1e6 + top[i].v - threat[i];
  return top[range(top.length).sort((a, b) => score(b) - score(a))[0]]?.m;
}
function basicMove(st, team) {
  const type = G.type;
  if (type === "gammon" && !st.dice.length) return rollMove();
  if (type === "ngua") {
    if (!st.die) return "r" + (1 + Math.floor(Math.random() * 6));
    const p = st.turn, score = h => { const to = nguaTarget(st, p, h, st.die), v = st.horses[p][h]; if (to >= 100) return 80 + to; if (v === -1) return 60; const hit = nguaAt(st, nguaCell(st.colors[p], to)); return (hit && hit[0] !== p ? 100 : 0) + to; };
    const best = nguaMoves(st).sort((a, b) => score(b) - score(a))[0];
    return best === undefined ? null : "m" + best;
  }
  if (type === "typhu") {
    const p = st.turn, cash = st.cash[p];
    if (st.phase === "buy") {
      const t = TP_TILES[st.pos[p]], completes = t.t === "land" && tpGroup(t.group).every(i => i === st.pos[p] || st.owner[i] === p);
      return cash - t.price >= (completes ? 0 : 150) ? "b" : "s";
    }
    const build = tpBuildable(st).filter(i => cash - tpBuildCost(i) >= 250).sort((a, b) => TP_TILES[b].price - TP_TILES[a].price)[0];
    return build !== undefined ? "h:" + build : `r:${1 + Math.floor(Math.random() * 6)}:${1 + Math.floor(Math.random() * 6)}:${Math.floor(Math.random() * TP_CARDS.length)}`;
  }
  if (type === "tienlen") {
    const hand = st.hands[st.turn], cost = c => { const cards = c.slice(2).split(",").map(Number), top = Math.max(...cards); return top - cards.length * 14 + (cards.some(x => tlRank(x) === 12) && hand.length > cards.length + 1 ? 100 : 0); };
    const plays = tienlenOptions(st).filter(m => m !== "s").sort((a, b) => cost(a) - cost(b));
    const threat = st.hands.some((h, i) => i !== st.turn && !st.out[i] && h.length <= 3);
    if (!plays.length || (st.table && cost(plays[0]) > 90 && !threat && hand.length > 4)) return "s";
    return plays[0];
  }
  if (type === "baimau") {
    const moves = baimauMoves(st), hand = st.hands[st.turn], colors = [0, 1, 2, 3].map(c => hand.filter(id => bmCard(id).color === c).length);
    const value = m => { if (m === "d" || m === "s") return -100; const [, id, col] = m.split(":"), c = bmCard(+id); return c.color < 0 ? colors[+col] - (hand.length > 2 ? 20 : 0) : colors[c.color] + (/\d/.test(c.kind) && c.kind.length === 1 ? 0 : 5); };
    return moves.sort((a, b) => value(b) - value(a))[0];
  }
  if (type === "go" || type === "go2") return randomMove(st);
  const list = rank(st);
  if (team) return teamPick(st, list);
  list.forEach(o => o.v += Math.random() * 3);
  return list.sort((a, b) => b.v - a.v)[0]?.m;
}
// chọn nước cho người đang tới lượt
async function botChoose(st, team, level = aiLevel) {
  if (G.type === "chess") {
    try { return await stockfish(st, team ? 18 : LEVELS[level]); }
    catch { $("err").textContent = "Không gọi được chess-api.com, máy đi bằng AI cơ bản."; }
  }
  if (G.type === "go" || G.type === "go2") {
    try { return await goMove(st, team); } catch { return randomMove(st); }
  }
  return basicMove(st, team);
}
// nếu tới lượt máy thì chọn nước và đi
function aiTurn(st, count) {
  if (!G || G.result || st.passes >= 2) return;
  const bot = G.seats[seatNow(st)];
  if (!isBot(bot) || driverOf(st) !== uid) return;
  const key = gameKey() + ":" + count;
  if (aiBusy === key) return;
  aiBusy = key;
  const same = () => G && !G.result && gameKey() + ":" + (G.moves || []).length === key;
  $("status").textContent = nameOf(bot) + " đang suy nghĩ...";
  setTimeout(async () => {
    if (!same()) return;
    const move = await botChoose(st, bot.startsWith("team"));
    if (!same()) return;
    aiBusy = "";
    if (move != null) push(move, count);
  }, G.type === "ngua" || G.type === "typhu" ? 900 : 600);
}
