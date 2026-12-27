// ===== ĐẤU VỚI MÁY AI (người chơi tự lấy API key) =====
// Hãng nào theo chuẩn OpenAI thì chỉ khác địa chỉ
const openaiLike = (name, link, url) => ({
  name, link,
  list: async k => (await api(url + "/models", { authorization: "Bearer " + k })).data.map(m => m.id).filter(id => !/embed|whisper|tts|audio|image|dall|moderation|realtime|transcribe|search|instruct|sora|guard/i.test(id)).sort(),
  ask: async (k, m, q) => (await api(url + "/chat/completions", { authorization: "Bearer " + k }, { model: m, messages: [{ role: "user", content: q }] })).choices[0].message.content || ""
});
const claudeHead = k => ({ "x-api-key": k, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" });
const GOOGLE = "https://generativelanguage.googleapis.com/v1beta/";
const AI = {
  gemini: { name: "Google Gemini", link: "https://aistudio.google.com/apikey", prefer: /flash(?!.*(image|tts|live|audio))/,
    list: async k => (await api(GOOGLE + "models?pageSize=200", { "x-goog-api-key": k })).models.filter(m => m.supportedGenerationMethods?.includes("generateContent") && !/image|tts|audio|live|embed/.test(m.name)).map(m => m.name.slice(7)),
    ask: async (k, m, q) => (await api(`${GOOGLE}models/${m}:generateContent`, { "x-goog-api-key": k }, { contents: [{ parts: [{ text: q }] }] })).candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "" },
  openai: { ...openaiLike("OpenAI (ChatGPT)", "https://platform.openai.com/api-keys", "https://api.openai.com/v1"), prefer: /mini/ },
  claude: { name: "Anthropic Claude", link: "https://platform.claude.com/settings/keys", prefer: /haiku/,
    list: async k => (await api("https://api.anthropic.com/v1/models", claudeHead(k))).data.map(m => m.id),
    ask: async (k, m, q) => (await api("https://api.anthropic.com/v1/messages", claudeHead(k), { model: m, max_tokens: 2000, messages: [{ role: "user", content: q }] })).content.map(c => c.text || "").join("") },
  openrouter: { ...openaiLike("OpenRouter", "https://openrouter.ai/keys", "https://openrouter.ai/api/v1"), prefer: /:free$/ },
  groq: openaiLike("Groq", "https://console.groq.com/keys", "https://api.groq.com/openai/v1"),
  deepseek: openaiLike("DeepSeek", "https://platform.deepseek.com/api_keys", "https://api.deepseek.com")
};
// đoán hãng theo đầu key
const guessAI = k => /^(AIza|AQ\.)/.test(k) ? "gemini" : k.startsWith("sk-ant-") ? "claude" : k.startsWith("sk-or-") ? "openrouter" : k.startsWith("gsk_") ? "groq" : k.startsWith("sk-proj-") ? "openai" : null;
async function api(url, headers = {}, body) {
  let r;
  const signal = AbortSignal.timeout?.(45000);
  try { r = await fetch(url, body ? { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal } : { headers, signal }); }
  catch { throw new Error("Không kết nối được tới hãng AI (mạng, tiện ích chặn quảng cáo, hoặc hãng không cho gọi từ trình duyệt)."); }
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const hint = { 400: "Sai key hoặc yêu cầu", 401: "Sai API key", 403: "Key không có quyền", 404: "Model không dùng được, chọn model khác", 429: "Hết hạn mức hoặc chưa nạp tiền" }[r.status] || "Lỗi từ hãng AI";
    throw Object.assign(new Error(`${hint} (mã ${r.status}): ${String(data?.error?.message || data?.[0]?.error?.message || "").slice(0, 250)}`), { status: r.status });
  }
  return data;
}
let aiCfg = null, aiBusy = false;
// hỏi model đang chọn; nếu model đó lỗi (bị gỡ, hết hạn mức...) thì tự thử các model khác
async function askAny(cfg, q) {
  const order = [cfg.model, ...(cfg.models || []).filter(m => m !== cfg.model)].slice(0, 8);
  let first;
  for (const m of order) {
    try { const a = await AI[cfg.p].ask(cfg.key, m, q); if (!a) throw new Error("Model " + m + " không trả lời."); cfg.model = m; return a; }
    catch (e) { first ||= e; if (e.status === 401 || e.status === 403 || (e.status === 400 && /key/i.test(e.message))) break; }
  }
  throw first;
}
// model ổn định, đời mới đứng trước
const rankModels = (list, prefer) => [...list].sort((a, b) => (!!prefer?.test(b) - !!prefer?.test(a)) || (/preview|exp|thinking/.test(a) - /preview|exp|thinking/.test(b)) || b.localeCompare(a, undefined, { numeric: true }));
$("btnAI").onclick = () => openAI("chess");
function openAI(game) {
  if (inGame()) return;
  modal(`<p>Key chỉ lưu trên máy này và chỉ gửi thẳng tới hãng AI. Hãng AI có thể tính phí.</p>
  <p><input id="aiK" type="password" placeholder="Dán API key" autocomplete="off"> <label><input type="checkbox" id="aiS" checked> Nhớ key</label></p>
  <p><select id="aiP">${Object.entries(AI).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}</select> <a id="aiL" target="_blank" rel="noopener">Lấy key</a></p>`,
    [["Tiếp tục", () => pickModel(game)], ["Đóng"]]);
  const load = () => { $("aiL").href = AI[$("aiP").value].link; try { $("aiK").value = localStorage.getItem("key_" + $("aiP").value) || ""; } catch { } };
  try { $("aiP").value = localStorage.getItem("aiP") || "gemini"; } catch { }
  $("aiP").onchange = load; load();
  $("aiK").oninput = () => { const p = guessAI($("aiK").value.trim()); if (p) { $("aiP").value = p; $("aiL").href = AI[p].link; } };
}
const aiError = (e, game) => modal(`<p>${esc(e.message)}</p>`, [["Thử lại", () => openAI(game)], ["Đóng"]]);
async function pickModel(game) {
  const p = $("aiP").value, key = $("aiK").value.replace(/[\s"'`\u200b-\u200d\ufeff]/g, ""), save = $("aiS").checked;
  if (!key) return fail("Bạn chưa dán API key");
  modal("<p>Đang kết nối...</p>", []);
  try {
    const models = rankModels(await AI[p].list(key), AI[p].prefer);
    if (!models.length) throw new Error("Key này không có model nào dùng được.");
    try { localStorage.setItem("aiP", p); if (save) localStorage.setItem("key_" + p, key); } catch { }
    const best = models[0];
    modal(`<p>Đã kết nối</p><p>Model: <select id="aiM">${models.map(m => `<option ${m === best ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></p>
      <p>Trò chơi: <select id="aiG">${CATALOG.filter(([t]) => !MULTI.includes(t)).map(([t, n]) => `<option value="${t}" ${t === game ? "selected" : ""}>${n}</option>`).join("")}</select>
      Bàn cờ vây: <select id="aiSize"><option>9</option><option>13</option><option>19</option></select></p>
      <p>AI dạng chat chơi cờ khá yếu và có thể nghĩ vài giây.</p>`,
      [["Chơi", async () => {
        const model = $("aiM").value, type = $("aiG").value, size = +$("aiSize").value;
        modal("<p>Đang thử model...</p>", []);
        const cfg = { p, key, model, models };
        try { await askAny(cfg, "Reply with: OK"); $("dlg").close(); startAI(cfg, type, size); }
        catch (e) { aiError(e, type); }
      }], ["Đóng"]]);
  } catch (e) { aiError(e, game); }
}
function startAI(cfg, type, size) {
  aiCfg = cfg; aiBusy = false; sel = null;
  G = { local: true, type, size, tc: "Không tính giờ", seats: [uid, "ai"], start: now() };
  if (type === "up") G.deck = xqDeck();
  $("lobby").hidden = true; $("game").hidden = false; drawGame();
}
// liệt kê nước đi hợp lệ và mô tả thế cờ cho AI
function describe(st) {
  const type = G.type;
  if (type === "chess") return { legal: st.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || "")), text: "Chess, you are Black. FEN: " + st.fen() };
  if (isXq(type)) {
    const rows = Array.from({ length: 10 }, (_, y) => st.board.slice(y * 9, y * 9 + 9).map(p => !p ? "." : p.down ? (p.c === "r" ? "?" : "x") : p.c === "r" ? p.t : p.t.toLowerCase()).join(" "));
    return { legal: xqAllMoves(st), text: `Xiangqi${type === "up" ? " hidden-piece variant (? and x are face-down)" : ""}, you are Black (lowercase). Square index = row*9+column, row 0 is your side.\n${rows.join("\n")}` };
  }
  const grid = (cells, cols) => Array.from({ length: cells.length / cols }, (_, y) => cells.slice(y * cols, (y + 1) * cols).join(" ")).join("\n");
  if (type === "go") return { legal: st.board.map((c, i) => c === "." && !goPlay(goCopy(st), i) ? String(i) : null).filter(Boolean).concat("pass"), text: `Go ${st.n}x${st.n}, you are White (W). Point index = row*${st.n}+column.${st.passes ? " Opponent just passed." : ""}\n${grid(st.board, st.n)}` };
  if (EXTRA[type].text) return { legal: EXTRA[type].legal(st), text: EXTRA[type].text(st) };
  return { legal: EXTRA[type].legal(st), text: `Board game ${type === "four" ? "Connect Four (a move is a column 0-6)" : type}, you are player 2 (shown as 2). Cell index = row*${st.cols}+column.\n${grid(st.board.map(q => q ? q.p + 1 + (q.k ? "K" : "") : "."), st.cols)}` };
}
// nếu tới lượt máy thì hỏi AI chọn một nước theo số thứ tự
async function aiTurn(st, count) {
  if (!G?.local || G.result || aiBusy || seatNow(st) !== 1 || st.passes >= 2) return;
  if (G.type === "gammon" && !st.dice.length) return setTimeout(() => { if (G?.local && !aiBusy) push(rollMove(), count); }, 700);
  const game = G; aiBusy = true;
  const { legal, text } = describe(st);
  $("status").textContent = "Máy đang suy nghĩ...";
  let move;
  try {
    const answer = await askAny(aiCfg, `${text}\nLegal moves as number=move:\n${legal.map((m, i) => i + "=" + m).join(" ")}\nReply with only the NUMBER of your best move.`);
    move = legal[+(answer.match(/\d+/g)?.pop() ?? -1)];
  } catch (e) {
    if (G === game) { $("err").textContent = e.message; aiBusy = false; $("status").textContent = "Không gọi được AI."; addButton($("actions"), "Thử lại", () => { $("err").textContent = ""; drawGame(); }); }
    return;
  }
  if (G !== game || G.result) return;
  aiBusy = false;
  if (move === undefined) { move = legal[Math.floor(Math.random() * legal.length)]; $("err").textContent = "AI trả lời không hợp lệ nên đi ngẫu nhiên."; }
  push(move, count);
}
