// ===== HÀM DÙNG CHUNG =====
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fail = e => { const m = { "auth/email-already-in-use": "Tên này đã có người dùng", "auth/invalid-credential": "Sai tên hoặc mật khẩu", "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự" }; $("err").textContent = m[e.code] || e.message || e; };
const fresh = () => ({ elo: 1000, w: 0, l: 0, d: 0 });
let db, auth, uid, users = {}, online = {}, rooms = {}, tab = "chess", gid = null, G = null, sel = null, listeners = [], offset = 0;
const now = () => Date.now() + offset;
const watch = (path, fn) => { const r = db.ref(path); r.on("value", s => fn(s.val()), fail); listeners.push(r); };
const nameOf = id => isBot(id) ? (id.startsWith("team") ? teamName(id) : botName(id)) : users[id]?.name || "?";
const isXq = t => t === "xq" || t === "up";
const NAMES = { chess: "Cờ Vua", xq: "Cờ Tướng", up: "Cờ Úp", go: "Cờ Vây", caro: "Cờ Caro", dam: "Cờ Đam", reversi: "Cờ Lật", four: "Cờ Thả 4 Cột", shogi: "Shogi", jungle: "Cờ Thú", ganh: "Cờ Gánh", gammon: "Backgammon", pentago: "Pentago", xo: "Cờ XO", cotoan: "Cờ Toán", tulenh: "Cờ Tư Lệnh" };
const isMulti = t => ["ngua", "typhu", "chess3", "tamquoc", "tienlen", "baimau"].includes(t);
const modeName = g => g.type !== "go" && NAMES[g.type] ? NAMES[g.type] : g.type === "typhu" ? "Cờ Tỷ Phú" : g.type === "chess3" ? "Cờ Vua 3 Người" : g.type === "tamquoc" ? "Cờ Tướng Tam Quốc" : g.type === "ngua" ? "Cờ Cá Ngựa" : g.type === "tienlen" ? "Tiến Lên miền " + (g.variant === "bac" ? "Bắc" : "Nam") : g.type === "baimau" ? "Bài Màu" : `Cờ Vây ${g.size}×${g.size}${g.type === "go2" ? " đội 2v2" : ""}`;
const inGame = () => !!(G && !G.result);

// huy hiệu hạng: 5 bậc bạc rồi 5 bậc vàng
function badge(elo) {
  const lv = Math.max(0, Math.min(9, Math.floor((elo - 900) / 100)));
  const gold = lv > 4, k = lv % 5, c = gold ? "#ffc53d" : "#cfd3d8", bg = gold ? "#c4561a" : "#4a4d52";
  const star = (x, y, r) => `<polygon fill="${c}" points="${[...Array(10)].map((_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .45 : r; return (x + q * Math.sin(a)) + "," + (y - q * Math.cos(a)); }).join(" ")}"/>`;
  let inner = k === 4 ? star(20, 19, 10) : [...Array(Math.min(k + 1, 3))].map((_, i) => `<path d="M12 ${14 + i * 6}l8 5 8-5" fill="none" stroke="${c}" stroke-width="3"/>`).join("");
  if (k === 3) inner += star(20, 10, 5);
  return `<svg width="34" height="34" viewBox="0 0 40 40"><title>${(gold ? "Vàng " : "Bạc ") + (k + 1)}</title><polygon points="20,1 37,10 37,30 20,39 3,30 3,10" fill="${bg}" stroke="${c}" stroke-width="2"/>${inner}</svg>`;
}
function modal(html, buttons) {
  $("dlgBody").innerHTML = html; $("dlgBtns").innerHTML = "";
  buttons.forEach(([label, fn]) => addButton($("dlgBtns"), label, () => { $("dlg").close(); fn && fn(); }));
  if (!$("dlg").open) $("dlg").showModal();
}
function addButton(box, label, fn) {
  const b = document.createElement("button"); b.textContent = label; b.onclick = fn; box.append(b); return b;
}
