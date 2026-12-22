const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fail = e => { const m = { "auth/email-already-in-use": "Tên này đã có người dùng", "auth/invalid-credential": "Sai tên hoặc mật khẩu", "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự" }; $("err").textContent = m[e.code] || e.message || e; };
const fresh = () => ({ elo: 1000, w: 0, l: 0, d: 0 });
const TYPE = { chess: "Cờ Vua", go: "Cờ Vây" };

// huy hiệu hạng: 5 bậc bạc rồi 5 bậc vàng
function badge(elo) {
  const lv = Math.max(0, Math.min(9, Math.floor((elo - 900) / 100)));
  const gold = lv > 4, k = lv % 5, c = gold ? "#ffc53d" : "#cfd3d8", bg = gold ? "#c4561a" : "#4a4d52";
  const star = (x, y, r) => `<polygon fill="${c}" points="${[...Array(10)].map((_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .45 : r; return (x + q * Math.sin(a)) + "," + (y - q * Math.cos(a)); }).join(" ")}"/>`;
  let inner = k === 4 ? star(20, 19, 10) : [...Array(Math.min(k + 1, 3))].map((_, i) => `<path d="M12 ${14 + i * 6}l8 5 8-5" fill="none" stroke="${c}" stroke-width="3"/>`).join("");
  if (k === 3) inner += star(20, 10, 5);
  const title = (gold ? "Vàng " : "Bạc ") + (k + 1);
  return `<svg width="34" height="34" viewBox="0 0 40 40"><title>${title}</title><polygon points="20,1 37,10 37,30 20,39 3,30 3,10" fill="${bg}" stroke="${c}" stroke-width="2"/>${inner}</svg>`;
}

function modal(html, buttons) {
  $("dlgBody").innerHTML = html; $("dlgBtns").innerHTML = "";
  for (const [label, fn] of buttons) {
    const b = document.createElement("button"); b.textContent = label;
    b.onclick = () => { $("dlg").close(); fn && fn(); }; $("dlgBtns").append(b);
  }
  if (!$("dlg").open) $("dlg").showModal();
}

let db, auth, uid, users = {}, online = {}, tab = "chess", gid = null, G = null, sel = null, listeners = [];
const watch = (path, fn) => { const r = db.ref(path); r.on("value", s => fn(s.val()), fail); listeners.push(r); };
