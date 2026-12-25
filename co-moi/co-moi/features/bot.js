// ===== ĐẤU VỚI MÁY AI (người chơi tự lấy API key) =====
const AI = {
  gemini: { name: "Google Gemini", link: "https://aistudio.google.com/apikey",
    list: async k => (await api(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${k}`)).models.filter(m => m.supportedGenerationMethods.includes("generateContent")).map(m => m.name.slice(7)),
    ask: async (k, m, q) => (await api(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${k}`, {}, { contents: [{ parts: [{ text: q }] }] })).candidates[0].content.parts.map(p => p.text || "").join("") },
  openai: { name: "OpenAI (ChatGPT)", link: "https://platform.openai.com/api-keys",
    list: async k => (await api("https://api.openai.com/v1/models", { authorization: "Bearer " + k })).data.map(m => m.id).filter(id => /^(gpt|o\d)/.test(id)).sort(),
    ask: async (k, m, q) => (await api("https://api.openai.com/v1/chat/completions", { authorization: "Bearer " + k }, { model: m, messages: [{ role: "user", content: q }] })).choices[0].message.content },
  claude: { name: "Anthropic Claude", link: "https://platform.claude.com/settings/keys",
    list: async k => (await api("https://api.anthropic.com/v1/models", claudeHead(k))).data.map(m => m.id),
    ask: async (k, m, q) => (await api("https://api.anthropic.com/v1/messages", claudeHead(k), { model: m, max_tokens: 2000, messages: [{ role: "user", content: q }] })).content.map(c => c.text || "").join("") }
};
const claudeHead = k => ({ "x-api-key": k, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" });
async function api(url, headers = {}, body) {
  const r = await fetch(url, body ? { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) } : { headers });
  if (!r.ok) throw new Error(`AI báo lỗi ${r.status}. Kiểm tra lại key, model hoặc hạn mức.`);
  return r.json();
}
let aiCfg = null, aiBusy = false;
$("btnAI").onclick = () => {
  if (inGame()) return;
  modal(`<p>Key chỉ lưu trên máy này và chỉ gửi thẳng tới hãng AI. Hãng AI có thể tính phí.</p>
  <p><select id="aiP">${Object.entries(AI).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}</select> <a id="aiL" target="_blank" rel="noopener">Lấy key</a></p>
  <p><input id="aiK" type="password" placeholder="Dán API key"> <label><input type="checkbox" id="aiS"> Nhớ key</label></p>`,
    [["Tiếp tục", pickModel], ["Đóng"]]);
  const show = () => { $("aiL").href = AI[$("aiP").value].link; try { $("aiK").value = localStorage.getItem("key_" + $("aiP").value) || ""; } catch { } };
  $("aiP").onchange = show; show();
};
async function pickModel() {
  const p = $("aiP").value, key = $("aiK").value.trim(), save = $("aiS").checked;
  if (!key) return;
  try {
    const models = await AI[p].list(key);
    try { if (save) localStorage.setItem("key_" + p, key); } catch { }
    modal(`<p>Model: <select id="aiM">${models.map(m => `<option>${esc(m)}</option>`).join("")}</select></p>
      <p>Loại cờ: <select id="aiG"><option value="chess-8">Cờ Vua</option><option value="xq-9">Cờ Tướng</option><option value="up-9">Cờ Úp</option><option value="go-9">Cờ Vây 9×9</option><option value="go-13">Cờ Vây 13×13</option><option value="go-19">Cờ Vây 19×19</option></select></p>
      <p>Lưu ý: AI dạng chat chơi cờ khá yếu và có thể suy nghĩ vài giây.</p>`,
      [["Chơi", () => { const [type, size] = $("aiG").value.split("-"); startAI({ p, key, model: $("aiM").value }, type, +size); }], ["Đóng"]]);
  } catch (e) { fail(e); modal(`<p>${esc(e.message)}</p>`, [["Đóng"]]); }
}
function startAI(cfg, type, size) {
  aiCfg = cfg; aiBusy = false; sel = null;
  G = { local: true, type, size, tc: "Không tính giờ", seats: [uid, "ai"], start: now() };
  if (type === "up") G.deck = xqDeck();
  $("lobby").hidden = true; $("game").hidden = false; drawGame();
}
// nếu tới lượt máy thì hỏi AI chọn một nước hợp lệ
async function aiTurn(st, count) {
  if (!G?.local || G.result || aiBusy || seatNow(st) !== 1 || st.passes >= 2) return;
  const game = G; aiBusy = true;
  let legal, board, how;
  if (G.type === "chess") {
    legal = st.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ""));
    board = st.fen(); how = "Chess. You are Black. Position (FEN):";
  } else if (isXq(G.type)) {
    const name = i => "abcdefghi"[i % 9] + (9 - ((i / 9) | 0));
    legal = xqAllMoves(st).map(m => m.split("-").map(n => name(+n)).join(""));
    board = Array.from({ length: 10 }, (_, y) => (9 - y) + " " + st.board.slice(y * 9, y * 9 + 9).map(p => !p ? "." : p.down ? (p.c === "r" ? "?" : "x") : p.c === "r" ? p.t : p.t.toLowerCase()).join(" ")).join("\n") + "\n  a b c d e f g h i";
    how = "Xiangqi" + (G.type === "up" ? " (hidden-piece variant: ? and x are face-down pieces)" : "") + ". You are Black (lowercase). K king, A advisor, E elephant, H horse, R rook, C cannon, P pawn.";
  } else {
    const name = i => "ABCDEFGHJKLMNOPQRST"[i % st.n] + (st.n - ((i / st.n) | 0));
    legal = st.board.map((c, i) => c === "." && !goPlay(goCopy(st), i) ? name(i) : null).filter(Boolean).concat("pass");
    board = Array.from({ length: st.n }, (_, y) => st.board.slice(y * st.n, (y + 1) * st.n).join(" ")).join("\n");
    how = `Go ${st.n}x${st.n}. You are White (W), B is the opponent, . is empty. Columns A-T without I, top row is ${st.n}.` + (st.passes ? " The opponent just passed." : "");
  }
  $("status").textContent = "🤖 Máy đang suy nghĩ...";
  let move = null;
  try {
    for (let i = 0; i < 2 && !move; i++) {
      const answer = await AI[aiCfg.p].ask(aiCfg.key, aiCfg.model, `${how}\n${board}\nLegal moves: ${legal.join(" ")}\nReply with exactly one move from the list, nothing else.`);
      const words = answer.trim().split(/[^A-Za-z0-9]+/);
      move = legal.find(m => words.some(w => w.toLowerCase() === m.toLowerCase())) || null;
    }
  } catch (e) {
    if (G === game) { fail(e); aiBusy = false; $("status").textContent = "Không gọi được AI."; addButton($("actions"), "Thử lại", drawGame); }
    return;
  }
  if (G !== game || G.result) return;
  aiBusy = false;
  if (!move) { move = legal[Math.floor(Math.random() * legal.length)]; $("err").textContent = "AI trả lời không hợp lệ nên đi ngẫu nhiên."; }
  if (isXq(G.type)) move = [move.slice(0, 2), move.slice(2)].map(q => (9 - +q[1]) * 9 + "abcdefghi".indexOf(q[0])).join("-");
  else if (G.type !== "chess" && move !== "pass") move = String((st.n - +move.slice(1)) * st.n + "ABCDEFGHJKLMNOPQRST".indexOf(move[0].toUpperCase()));
  push(move, count);
}
