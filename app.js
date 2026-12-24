/* ====== 只要改這裡 ====== */
const CONFIG = {
  sender: "VV",     // 你的名字／暱稱
  recipient: "安格拉",  // 朋友的名字／暱稱
};
/* ======================== */

const $ = (s) => document.querySelector(s);

/* 在 LINE 內建瀏覽器打開時，一進來就改用手機預設瀏覽器（Safari）開，存圖比較順。
   已經帶 openExternalBrowser 參數卻還在 LINE 裡時就不再跳，避免無限循環。 */
const IN_LINE = / Line\//i.test(navigator.userAgent);
if (IN_LINE) {
  const u = new URL(location.href);
  if (!u.searchParams.has("openExternalBrowser")) {
    u.searchParams.set("openExternalBrowser", "1");
    location.replace(u.toString());
  }
}

document.querySelectorAll('[data-name="sender"]').forEach((el) => (el.textContent = CONFIG.sender));
document.querySelectorAll('[data-name="recipient"]').forEach((el) => (el.textContent = CONFIG.recipient));

/* ---------- 換頁 ---------- */
function goTo(id) {
  document.querySelectorAll(".page").forEach((p) => {
    const on = p.id === id;
    p.classList.toggle("is-active", on);
    p.setAttribute("aria-hidden", on ? "false" : "true");
  });
  const page = document.getElementById(id);
  page.scrollTop = 0;
}

/* ---------- 第 1 頁：拆信 ---------- */
let opening = false;
$("#envelope").addEventListener("click", () => {
  if (opening) return;
  opening = true;
  const p1 = $("#p1");
  p1.classList.add("opened");
  setTimeout(() => p1.classList.add("leaving"), 1500);
  setTimeout(() => goTo("p2"), 2100);
});

/* ---------- 第 2 頁：回條 ---------- */
const whereInput = $("#where");
const placeholders = { "面交": "哪裡?", "寄": "可以給小7", "放門口就好": "蛤？" };
document.querySelectorAll('input[name="method"]').forEach((r) =>
  r.addEventListener("change", () => (whereInput.placeholder = placeholders[r.value]))
);

function setFill(range) {
  const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
  range.style.setProperty("--fill", pct + "%");
}

// 等待期限：4 段
const WAIT = [
  { label: "明天", remark: "QQ" },
  { label: "一週內", remark: "加班中誤催" },
  { label: "一個月內", remark: "O.O" },
  { label: "明年聖誕", remark: "WOWOOO" },
];
const wait = $("#wait");
const waitRemark = $("#wait-remark");
function updateWait() {
  waitRemark.textContent = WAIT[wait.value].remark;
  setFill(wait);
}
wait.addEventListener("input", updateWait);
setFill(wait);

// 原諒程度：鎖死 100%
const forgive = $("#forgive");
const forgiveVal = $("#forgive-val");
const forgiveRemark = $("#forgive-remark");
let attempts = 0;
let dragged = false;
let springing = null;

function panicText(v) {
  if (v >= 90) return ":|";
  if (v >= 60) return ":(";
  if (v >= 30) return "🥺";
  return "⚠ 異常";
}
function renderForgive() {
  const v = Number(forgive.value);
  forgiveVal.textContent = v + "%";
  setFill(forgive);
}
forgive.addEventListener("input", () => {
  if (springing) { cancelAnimationFrame(springing); springing = null; }
  const v = Number(forgive.value);
  renderForgive();
  if (v < 100) {
    dragged = true;
    forgiveRemark.textContent = panicText(v);
    forgiveRemark.classList.add("panic");
  }
});
function springBack() {
  if (!dragged) return;
  dragged = false;
  attempts++;
  const from = Number(forgive.value);
  const start = performance.now();
  const dur = 650;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - t, 4);
    forgive.value = Math.round(from + (100 - from) * e);
    renderForgive();
    if (t < 1) springing = requestAnimationFrame(step);
    else {
      springing = null;
      forgive.classList.remove("wobble"); void forgive.offsetWidth; forgive.classList.add("wobble");
      forgiveRemark.classList.remove("panic");
      forgiveRemark.textContent =
        attempts >= 6
          ? "放棄吧"
          : attempts >= 2
          ? `更正為 100%（第 ${attempts} 次嘗試，已駁回）`
          : "就知道你最好了 哈哈";
    }
  };
  springing = requestAnimationFrame(step);
}
["change", "pointerup", "touchend", "mouseup", "keyup", "blur"].forEach((ev) =>
  forgive.addEventListener(ev, () => setTimeout(springBack, 0))
);
renderForgive();

// 寄出
$("#reply").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    method: document.querySelector('input[name="method"]:checked').value,
    where: whereInput.value.trim(),
    wait: WAIT[wait.value].label,
    waitRemark: WAIT[wait.value].remark,
    attempts,
    note: $("#note").value.trim(),
  };
  const btn = e.submitter || $("#reply .btn-primary");
  btn.disabled = true;
  btn.textContent = "投遞中…";
  await renderReceipt(data);
  btn.disabled = false;
  btn.textContent = "寄出回條";
  startTracking();
  goTo("p3");
});

/* ---------- 第 3 頁：追蹤 ---------- */
function startTracking() {
  $("#trk").textContent = String(Math.floor(1000 + Math.random() * 9000));
  const d = new Date();
  $("#trk-time").textContent = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const bar = $("#bar"), pct = $("#pct");
  bar.style.width = "0";
  setTimeout(() => {
    bar.style.width = "12%";
    let n = 0;
    const iv = setInterval(() => { pct.textContent = ++n; if (n >= 12) clearInterval(iv); }, 160);
  }, 900);
}

/* ---------- 回條確認單（Canvas） ---------- */
let receiptBlob = null;

function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
      else line += ch;
    }
    out.push(line);
  }
  return out;
}

function drawPaw(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 100, s / 100); ctx.translate(-50, -50);
  const el = (cx, cy, rx, ry, r) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, r, 0, Math.PI * 2); ctx.fill(); };
  el(50, 64, 19, 17, 0);
  el(25, 40, 7.5, 10, -0.44);
  el(40, 27, 7, 10, -0.14);
  el(60, 27, 7, 10, 0.14);
  el(75, 40, 7.5, 10, 0.44);
  ctx.restore();
}

async function renderReceipt(d) {
  const KAI = '"Iansui", "LXGW WenKai TC", serif';
  const SERIF = '"Iansui", "LXGW WenKai TC", serif';
  const EN = '"LXGW WenKai TC", serif';
  const sample = "回條聖誕禮物出貨延誤確認單收件人領取方式地點等待期限原諒程度試圖降低次已駁回留言寄件人君啟二〇六年月日"
    + Object.values(d).join("") + CONFIG.sender + CONFIG.recipient + "0123456789%（）：，。！？";
  try {
    await Promise.race([new Promise((r) => setTimeout(r, 3000)), Promise.all([
      document.fonts.load(`700 40px ${KAI}`, sample),
      document.fonts.load(`400 40px ${KAI}`, sample),
      document.fonts.load(`400 40px ${EN}`, sample),
      document.fonts.load(`700 40px ${EN}`, "Merry Christmas 100%"),
    ])]);
  } catch (_) {}

  const W = 1080, M = 90;
  const c = document.createElement("canvas");
  c.width = W; c.height = 10;
  const ctx = c.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const v = (n) => css.getPropertyValue(n).trim();
  const C = { red: v("--red"), wine: v("--wine"), green: v("--green"), paper: v("--paper"), ink: v("--ink"), ink2: v("--ink-2"), ink3: v("--ink-3") };

  // 欄位排版：先量高度（draw=false），再真的畫（draw=true）
  const labelX = M + 40, valX = M + 270, maxW = W - valX - M - 30;
  const layout = (draw) => {
    ctx.textAlign = "left";
    let y = 350;
    const row = (label, value, opts = {}) => {
      ctx.fillStyle = C.ink2; ctx.font = `600 38px ${SERIF}`;
      if (draw) ctx.fillText(label, labelX, y);
      ctx.fillStyle = opts.color || C.ink; ctx.font = opts.font || `400 46px ${KAI}`;
      const lines = wrapLines(ctx, value || "—", maxW);
      if (draw) lines.forEach((ln, i) => ctx.fillText(ln, valX, y + i * 62));
      y += Math.max(1, lines.length) * 62;
      if (opts.sub) {
        ctx.fillStyle = opts.subColor || C.ink3; ctx.font = `400 34px ${KAI}`;
        wrapLines(ctx, opts.sub, maxW).forEach((ln) => { if (draw) ctx.fillText(ln, valX, y - 6); y += 46; });
      }
      ctx.strokeStyle = "rgba(43,36,32,.22)"; ctx.lineWidth = 2;
      if (draw) { ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(labelX, y - 18); ctx.lineTo(W - M - 40, y - 18); ctx.stroke(); ctx.setLineDash([]); }
      y += 44;
    };

    row("收 件 人", CONFIG.recipient);
    row("領取方式", d.method, { sub: d.where || null });
    row("等待期限", d.wait, { sub: d.waitRemark });
    row("原諒程度", "100%", {
      font: `700 64px ${EN}`, color: C.wine,
      sub: d.attempts > 0 ? `試圖降低原諒程度：${d.attempts} 次（已駁回）` : "一次就給滿，感激不盡",
      subColor: d.attempts > 0 ? C.wine : C.green,
    });
    if (d.note) row("留　　言", d.note);
    return y;
  };
  // 最後一列和下方日期之間留足空間，留言再長都不會擠
  const H = layout(false) + 270;
  c.height = H;

  // 紙
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(120,90,50,${Math.random() * 0.06})`;
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  // 紅框
  ctx.strokeStyle = C.red;
  ctx.lineWidth = 10; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 3; ctx.strokeRect(62, 62, W - 124, H - 124);

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.wine;
  ctx.font = `700 84px ${KAI}`;
  ctx.fillText("回　　條", W / 2, 200);
  ctx.fillStyle = C.ink3;
  ctx.font = `400 32px ${KAI}`;
  ctx.fillText("聖誕禮物・出貨延誤確認單", W / 2, 256);

  layout(true);

  // 日期
  const t = new Date();
  ctx.fillStyle = C.ink2; ctx.font = `400 32px ${KAI}`; ctx.textAlign = "left";
  ctx.fillText(`${t.getFullYear()} 年 ${t.getMonth() + 1} 月 ${t.getDate()} 日`, labelX, H - 150);

  // 收件日期章（台灣郵局／辦公室那種圓形日期章，中間一條日期帶）
  {
    const S = 280, R = 118, band = 30;
    const sc = document.createElement("canvas");
    sc.width = S; sc.height = S;
    const s = sc.getContext("2d");
    s.translate(S / 2, S / 2);
    s.strokeStyle = s.fillStyle = C.red;
    s.lineWidth = 5;
    s.beginPath(); s.arc(0, 0, R, 0, Math.PI * 2); s.stroke();
    const half = Math.sqrt(R * R - band * band);
    s.lineWidth = 3;
    s.beginPath(); s.moveTo(-half, -band); s.lineTo(half, -band); s.moveTo(-half, band); s.lineTo(half, band); s.stroke();
    s.textAlign = "center";
    s.font = `700 32px ${KAI}`;
    s.fillText("聖誕帽工廠", 0, -52);
    s.font = `700 36px ${EN}`;
    const mm = String(t.getMonth() + 1).padStart(2, "0"), dd = String(t.getDate()).padStart(2, "0");
    s.fillText(`${t.getFullYear()}.${mm}.${dd}`, 0, 13);
    s.font = `700 32px ${KAI}`;
    s.fillText("已收件", -16, 82);
    drawPaw(s, 58, 70, 34, 0.2);
    // 橡皮章的不均勻墨色
    s.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 900; i++) {
      s.globalAlpha = Math.random() * 0.5;
      s.beginPath();
      s.arc((Math.random() - 0.5) * S, (Math.random() - 0.5) * S, Math.random() * 2.2, 0, Math.PI * 2);
      s.fill();
    }
    ctx.save();
    ctx.translate(W - 205, 215); ctx.rotate(-0.12);
    ctx.globalAlpha = 0.88;
    ctx.drawImage(sc, -S / 2, -S / 2);
    ctx.restore();
  }

  ctx.fillStyle = C.green; ctx.font = `400 40px ${EN}`; ctx.textAlign = "left";
  ctx.fillText("Merry Christmas ✦", labelX, H - 100);

  receiptBlob = await new Promise((r) => c.toBlob(r, "image/png"));
  // 用 data: 網址，iPhone LINE 內建瀏覽器長按「儲存到照片」比較穩
  $("#receipt-img").src = c.toDataURL("image/png");
  const lineTip = $("#line-tip");
  if (lineTip) lineTip.hidden = !IN_LINE;
}

$("#save").addEventListener("click", async () => {
  if (!receiptBlob) return;
  const file = new File([receiptBlob], "聖誕回條.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "聖誕回條", text: "回條寄回來了 📮" });
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(receiptBlob);
  a.download = "聖誕回條.png";
  document.body.appendChild(a); a.click(); a.remove();
  const done = $("#save-done");
  if (done) { done.textContent = `已下載！傳給 ${CONFIG.sender} 吧 📮（沒反應的話，請長按上方圖片儲存）`; done.hidden = false; }
});

/* 預覽用：網址加 #p2 / #p3 可直接跳頁 */
if (location.hash === "#p2") goTo("p2");
if (location.hash === "#p3") {
  attempts = 3;
  renderReceipt({ method: "面交", where: "12/31 晚上 老地方", wait: WAIT[1].label, waitRemark: WAIT[1].remark, attempts: 3, note: "我等你喔，但不要太久 🙂" })
    .then(() => { startTracking(); goTo("p3"); });
}
