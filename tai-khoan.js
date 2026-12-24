// ===== TÀI KHOẢN =====
async function sign(register) {
  $("err").textContent = "";
  const name = $("name").value.trim(), pw = $("pass").value;
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return fail("Tên gồm 3-16 chữ không dấu, số hoặc _");
  const email = name.toLowerCase() + "@cochoi.example";
  try {
    await auth.setPersistence($("keep").checked ? "local" : "session");
    if (register) {
      const c = await auth.createUserWithEmailAndPassword(email, pw);
      await db.ref("users/" + c.user.uid).set({ name, chess: fresh(), go: fresh() });
    } else await auth.signInWithEmailAndPassword(email, pw);
  } catch (e) { fail(e); }
}
$("btnLogin").onclick = () => sign(false);
$("btnReg").onclick = () => sign(true);
$("btnOut").onclick = async () => { await db.ref("presence/" + uid).remove(); auth.signOut(); };
$("btnExport").onclick = () => {
  const { done, ...data } = users[uid] || {};
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" }));
  a.download = (data.name || "tai_khoan") + ".json"; a.click();
};
