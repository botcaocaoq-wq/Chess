// ===== BÀI: TIẾN LÊN (miền Nam, miền Bắc) và BÀI MÀU =====
const CARD_GAMES = ["tienlen", "baimau"];
const isCard = t => CARD_GAMES.includes(t);
const range = n => [...Array(n).keys()];
function shuffle(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const newDeck = type => shuffle(range(type === "tienlen" ? 52 : 108));
// người kế tiếp còn chơi
function cardStep(s, from, dir = 1) { const n = s.hands.length; let p = from; for (let k = 0; k < n; k++) { p = (p + dir + n) % n; if (!s.out[p]) return p; } return from; }
const cardBase = n => ({ hands: [], turn: 0, out: Array(n).fill(false), winner: null, why: "", last: -1, captured: false });

// ----- TIẾN LÊN -----  lá = hạng*4 + chất ; hạng 0 là 3 ... 12 là 2 ; chất 0 bích, 1 chuồn, 2 rô, 3 cơ
const tlRank = c => c >> 2, tlSuit = c => c & 3, tlRed = c => tlSuit(c) >= 2;
function newTienlen() {
  const n = G.seats.length, s = cardBase(n);
  s.variant = G.variant === "bac" ? "bac" : "nam";
  s.hands = range(n).map(p => (G.deck || []).slice(p * 13, p * 13 + 13).sort((a, b) => a - b));
  s.first = Math.min(...s.hands.flat());
  s.turn = s.hands.findIndex(h => h.includes(s.first));
  s.table = null; s.passed = Array(n).fill(false); s.trick = 0;
  return s;
}
// nhận dạng bộ bài: lẻ, đôi, ba, tứ quý, sảnh, đôi thông
function combo(cards, variant) {
  const c = cards.slice().sort((a, b) => a - b), n = c.length, r = c.map(tlRank), top = c[n - 1];
  if (!n) return null;
  if (r.every(x => x === r[0])) return n <= 4 ? { type: ["single", "pair", "triple", "quad"][n - 1], n, top, cards: c } : null;
  if (n >= 3 && r.every((x, i) => x === r[0] + i) && r[n - 1] < 12) {
    if (variant === "bac" && !c.every(x => tlSuit(x) === tlSuit(c[0]))) return null;
    return { type: "straight", n, top, cards: c };
  }
  if (variant === "nam" && n >= 6 && n % 2 === 0 && r.every((x, i) => x === r[0] + (i >> 1)) && r[n - 1] < 12) return { type: "pairs", n, top, cards: c };
  return null;
}
// bộ a có chặn được bộ t đang trên bàn không
function beats(a, t, variant) {
  if (!t) return true;
  const two = tlRank(t.top) === 12, aTwo = tlRank(a.top) === 12;
  if (a.type === t.type && a.n === t.n) {
    if (a.top <= t.top) return false;
    if (variant === "nam" || aTwo) return true;
    if (a.type === "single" || a.type === "straight") return tlSuit(a.top) === tlSuit(t.top);
    if (a.type === "pair") return tlRed(a.top) === tlRed(t.top);
    return true;
  }
  if (variant === "bac" && a.type === "single" && aTwo && t.type === "single") return true;
  // chặt
  if (variant === "bac") return a.type === "quad" && two && (t.type === "single" || t.type === "pair");
  if (a.type === "quad") return (t.type === "single" && two) || (t.type === "pairs" && t.n === 6);
  if (a.type === "pairs" && a.n === 6) return t.type === "single" && two;
  if (a.type === "pairs" && a.n >= 8) return (two && (t.type === "single" || t.type === "pair")) || t.type === "quad" || (t.type === "pairs" && t.n < a.n);
  return false;
}
function tienlenCheck(s, cards) {
  const c = combo(cards, s.variant);
  if (!c) return "Bộ bài này không hợp lệ";
  if (s.first !== null && !cards.includes(s.first)) return "Lượt đầu phải đánh kèm lá nhỏ nhất của bạn";
  if (!beats(c, s.table, s.variant)) return "Không chặn được bài trên bàn";
  return "";
}
function tlNewRound(s, p) { s.table = null; s.passed.fill(false); s.turn = s.out[p] ? cardStep(s, p) : p; }
function tienlenNext(s) {
  if (!s.table) { s.turn = cardStep(s, s.turn); return; }
  let p = s.turn;
  for (let k = 0; k < s.hands.length; k++) {
    p = cardStep(s, p);
    if (p === s.table.by) return tlNewRound(s, p);
    if (!s.passed[p]) { s.turn = p; return; }
  }
  tlNewRound(s, s.table.by);
}
function cardLeave(s, p) { s.out[p] = true; s.hands[p] = []; const left = range(s.hands.length).filter(i => !s.out[i]); if (left.length === 1) { s.winner = left[0]; s.why = "Các đối thủ đã rời ván"; } }
function tienlenPlay(s, m) {
  if (s.winner !== null) return;
  const [k, a] = m.split(":"), p = s.turn;
  if (k === "x") { cardLeave(s, +a); if (s.winner === null) { if (s.table?.by === +a) tlNewRound(s, +a); else if (p === +a) tienlenNext(s); if (s.first !== null && !s.hands.flat().includes(s.first)) s.first = null; } return; }
  if (k === "s") { if (s.table) { s.passed[p] = true; tienlenNext(s); } return; }
  const cards = a.split(",").map(Number);
  if (!cards.every(c => s.hands[p].includes(c)) || tienlenCheck(s, cards)) return;
  s.captured = !!s.table && combo(cards, s.variant).type !== s.table.type;
  s.hands[p] = s.hands[p].filter(c => !cards.includes(c));
  s.table = { ...combo(cards, s.variant), by: p }; s.first = null; s.trick++;
  if (!s.hands[p].length) { s.winner = p; s.why = "Hết bài trước"; return; }
  tienlenNext(s);
}
// mọi bộ có thể đánh từ một tay bài
function tienlenOptions(s) {
  const h = s.hands[s.turn], by = {}, out = [];
  h.forEach(c => (by[tlRank(c)] ||= []).push(c));
  const pick = (a, k) => k === 0 ? [[]] : a.length < k ? [] : pick(a.slice(1), k - 1).map(x => [a[0], ...x]).concat(pick(a.slice(1), k));
  Object.values(by).forEach(g => [1, 2, 3, 4].forEach(k => out.push(...pick(g, k))));
  for (let start = 0; start < 12; start++) {
    let lows = [[]], tops = [[]];
    for (let r = start; r < 12 && by[r]; r++) {
      const next = lows.flatMap(x => by[r].map(c => [...x, c])).slice(0, 60);
      if (r - start >= 2) out.push(...next);
      lows = next;
    }
    for (let r = start; r < 12 && by[r]?.length >= 2; r++) {
      tops = tops.flatMap(x => pick(by[r], 2).map(q => [...x, ...q])).slice(0, 20);
      if (r - start >= 2) out.push(...tops);
    }
  }
  return out.filter(c => !tienlenCheck(s, c)).map(c => "p:" + c.join(",")).concat(s.table ? ["s"] : []);
}

// ----- BÀI MÀU -----  108 lá: 4 màu (0, 1-9 hai lá, cấm, đổi chiều, +2 hai lá) + 4 đổi màu + 4 đổi màu +4
const BM_COLORS = ["Đỏ", "Lá", "Dương", "Vàng"];
const BM_KINDS = ["0", "1", "1", "2", "2", "3", "3", "4", "4", "5", "5", "6", "6", "7", "7", "8", "8", "9", "9", "cam", "cam", "dao", "dao", "+2", "+2"];
const bmCard = id => id < 100 ? { color: id / 25 | 0, kind: BM_KINDS[id % 25] } : { color: -1, kind: id < 104 ? "doi" : "+4" };
function bmTake(s, p, n) {
  for (let k = 0; k < n; k++) {
    if (!s.pile.length) { s.pile = shuffle(s.discard.splice(0, s.discard.length - 1), seeded(s.seed++)); if (!s.pile.length) return; }
    s.hands[p].push(s.pile.pop());
  }
}
function newBaimau() {
  const n = G.seats.length, s = cardBase(n);
  s.pile = (G.deck || []).slice(); s.seed = Math.floor(G.start / 1000) % 100000;
  s.hands = range(n).map(() => s.pile.splice(0, 7));
  // lá mở đầu phải là lá số
  let k = s.pile.findIndex(id => /^\d$/.test(bmCard(id).kind)); if (k < 0) k = 0;
  s.discard = s.pile.splice(k, 1); s.color = bmCard(s.discard[0]).color; s.dir = 1; s.drawn = null; s.note = "";
  return s;
}
const bmCan = (s, id) => { const c = bmCard(id), t = bmCard(s.discard[s.discard.length - 1]); return c.color < 0 || c.color === s.color || c.kind === t.kind; };
function baimauMoves(s) {
  const p = s.turn, out = [];
  (s.drawn !== null ? [s.drawn] : s.hands[p]).filter(id => bmCan(s, id)).forEach(id => bmCard(id).color < 0 ? [0, 1, 2, 3].forEach(c => out.push(`p:${id}:${c}`)) : out.push("p:" + id));
  out.push(s.drawn !== null ? "s" : "d");
  return out;
}
function baimauPlay(s, m) {
  if (s.winner !== null) return;
  const [k, a, col] = m.split(":"), p = s.turn, step = () => s.turn = cardStep(s, s.turn, s.dir);
  if (k === "x") { s.discard.unshift(...s.hands[+a]); cardLeave(s, +a); if (s.winner === null && p === +a) { s.drawn = null; step(); } return; }
  if (k === "d") {
    if (s.drawn !== null) return;
    const before = s.hands[p].length; bmTake(s, p, 1); s.note = "rút 1 lá";
    const id = s.hands[p][before];
    if (id !== undefined && bmCan(s, id)) s.drawn = id; else step();
    return;
  }
  if (k === "s") { if (s.drawn !== null) { s.drawn = null; step(); } return; }
  const id = +a;
  if (!s.hands[p].includes(id) || !bmCan(s, id) || (s.drawn !== null && id !== s.drawn)) return;
  const c = bmCard(id);
  s.hands[p].splice(s.hands[p].indexOf(id), 1); s.discard.push(id); s.color = c.color < 0 ? +col || 0 : c.color; s.drawn = null; s.note = "";
  if (!s.hands[p].length) { s.winner = p; s.why = "Hết bài trước"; return; }
  const two = s.out.filter(o => !o).length === 2;
  if (c.kind === "dao") s.dir *= -1;
  step();
  if (c.kind === "+2" || c.kind === "+4") { bmTake(s, s.turn, c.kind === "+2" ? 2 : 4); s.note = "rút thêm " + c.kind; s.captured = true; step(); }
  else if (c.kind === "cam" || (c.kind === "dao" && two)) step();
}
const seatColors = range(10).map(i => "Người " + (i + 1));
Object.assign(EXTRA, {
  tienlen: { name: "Tiến Lên", colors: seatColors, cols: 1, init: newTienlen, legal: tienlenOptions, play: tienlenPlay },
  baimau: { name: "Bài Màu", colors: seatColors, cols: 1, init: newBaimau, legal: baimauMoves, play: baimauPlay }
});
