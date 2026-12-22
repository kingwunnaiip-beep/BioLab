const app = document.querySelector("#app"),
  KEY = "biolab.ch13.v4",
  FONTKEY = KEY + ".fonts";
const defaults = BioLabType.defaults;
const fresh = () => ({
  xp: 0,
  records: {},
  days: {},
  session: null,
  learned: {},
  calculated: {},
  examDrafts: {},
  examMarks: {},
  lessonIndex: 0,
});
let data = fresh(),
  saveOK = true,
  fonts = { ...defaults };
try {
  let d = JSON.parse(localStorage.getItem(KEY));
  if (d?.records && d?.days) data = { ...fresh(), ...d };
  let f = JSON.parse(localStorage.getItem(FONTKEY));
  if (f) fonts = { ...defaults, ...f };
} catch {
  saveOK = false;
}
let session = data.session,
  view = "home",
  raf = 0;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = () => dateKey();
function store() {
  data.session = session;
  try {
    localStorage.setItem(profileKey(), JSON.stringify(data));
    saveOK = true;
  } catch {
    saveOK = false;
  }
  document.querySelector("#xp").textContent = `⚡ ${data.xp} XP`;
  let b = document.querySelector("#saveBadge");
  b.textContent = saveOK ? "✓ Saved" : "Not saved";
  b.dataset.status = saveOK ? "ok" : "error";
}
function streak() {
  let n = 0,
    d = new Date();
  if (!data.days[day()]) d.setDate(d.getDate() - 1);
  while (data.days[dateKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function applyFonts() {
  fonts = BioLabType.apply(fonts);
}
function settingsControls() {
  BioLabType.edit(fonts, FONTKEY, (next) => { fonts = next; });
}
function openSettings() {
  settingsControls();
  document.querySelector("#settings").showModal();
  document.querySelector("#settings").scrollTop = 0;
}
function closeSettings() {
  document.querySelector("#settings").close();
}
function resetFonts() {
  BioLabType.reset();
}
function exportData() {
  let b = new Blob([JSON.stringify({ chapter: 13, data, fonts }, null, 2)], { type: "application/json" }),
    u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch13-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
async function importData(el) {
  try {
    let f = el.files[0];
    if (!f) return;
    let x = JSON.parse(await f.text());
    if (
      x.chapter !== 13 ||
      !x.data?.records ||
      !x.data?.days ||
      !Number.isFinite(x.data.xp) ||
      x.data.session?.ids?.some((i) => !Q[i])
    )
      throw Error("Invalid Chapter 13 backup");
    if (!confirm("Replace current progress with this backup?")) return;
    data = { ...fresh(), ...x.data };
    session = data.session;
    fonts = { ...defaults, ...x.fonts };
    applyFonts();
    try {
      localStorage.setItem(FONTKEY, JSON.stringify(fonts));
    } catch {}
    store();
    closeSettings();
    go("home");
  } catch {
    alert("Could not import this Chapter 13 backup.");
  } finally {
    el.value = "";
  }
}
function resetProgress() {
  if (confirm("Reset all Chapter 13 study progress? Font preferences will be kept.")) {
    data = fresh();
    session = null;
    store();
    closeSettings();
    go("home");
  }
}
function fit(enabled) {
  document.body.classList.toggle("fit-card-view", enabled);
  document.documentElement.classList.toggle("fit-study", enabled);
  document.documentElement.style.setProperty(
    "--study-viewport",
    Math.round(window.visualViewport?.height || innerHeight) + "px",
  );
}
window.addEventListener("resize", () => {
  if (document.body.classList.contains("fit-card-view")) fit(true);
});
window.visualViewport?.addEventListener("resize", () => {
  if (document.body.classList.contains("fit-card-view")) fit(true);
});
function nav(v) {
  view = v;
  fit(false);
  document.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === v));
  window.scrollTo(0, 0);
}
function go(v) {
  if (v === "gallery") {
    nav(v);
    app.innerHTML = `<h1>Coursebook diagram gallery</h1>${Object.keys(BOOK13)
      .map((k) => visual("book:" + k))
      .join("")}`;
    return;
  }
  nav(v);
  (({ home, lab, learn, calculate, exam, feed: render, notes, review: review13, mock: mock13 })[v] || home)();
}
function resumePractice() {
  if (session && !session.finished) go("feed");
  else start("all", 10);
}
function home() {
  let done = Q.filter((q) => data.records[q.id]).length,
    master = Q.filter((q) => data.records[q.id]?.correct).length,
    today = Object.keys(data.days[day()] || {}).length;
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core & Extended</div><h1>Excretion &<br><span style="color:var(--mint)">homeostasis.</span></h1><p class="muted">Chapter 13 · Learn biology one card at a time. Interactive diagrams, quick challenges and exam-style practice.</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 13 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
    ["gallery", "▧", "Diagrams", "Coursebook illustrations", "14 images"],
    [
      "learn",
      "▣",
      "Learn",
      "Theory cards + checkpoints",
      Object.keys(data.learned).length + "/" + LESSONS.length + " studied",
    ],
    ["feed", "▤", "Practice", "Mixed question types", done + " attempted"],
    ["lab", "⚗", "Explore", "Interactive biology models", "5 activities"],
    [
      "calculate",
      "＋",
      "Calculate",
      "Worked answers and units",
      Object.keys(data.calculated).length + "/" + CALCS.length + " correct",
    ],
    ["exam", "✎", "Exam", "Structured questions & self-marking", EXAMS.length + " questions"],
  ]
    .map(
      ([v, ic, t, d, m]) =>
        `<button class="tile mode-tile" onclick="${v === "feed" ? "resumePractice()" : `go('${v}')`}"><span class="mode-icon">${ic}</span><h3>${t}</h3><span class="muted tiny">${d}</span><span class="eyebrow">${m}</span></button>`,
    )
    .join(
      "",
    )}</div></section><section class="section"><div class="row"><h2 class="grow">Choose a topic</h2><span class="tiny muted">${done} attempted</span></div><div class="grid">${topics
    .map((t, i) => {
      let p = Q.filter((q) => q.t === i),
        m = p.filter((q) => data.records[q.id]?.correct).length;
      return `<button class="tile" onclick="start(${i},10)"><span class="eyebrow">${p.length} cards</span><h3>${t}</h3><span class="muted tiny">${desc[i]}</span><div class="bar"><i style="width:${(100 * m) / p.length}%"></i></div><span class="tiny">${m}/${p.length} correct</span></button>`;
    })
    .join(
      "",
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="start('wrong',20)">Review</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on the uploaded Cambridge IGCSE Biology coursebook Chapter 13, printed pages 262–274 (PDF pages 272–284), and chapter keyword list. Kidney treatment and water-balance cards are labelled extension. Original questions, diagrams and simulations; not official Cambridge questions or measured data.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted">${saveOK ? "Progress is saved in this browser." : "Browser storage unavailable. Export a backup."} · Level ${1 + Math.floor(data.xp / 100)}</p>`;
}
function start(t, n) {
  let pool = Q.filter(
    (q) => t === "all" || (t === "wrong" ? data.records[q.id]?.correct === false : q.t === t),
  );
  if (!pool.length) {
    alert("No mistakes to review yet. Try a practice round first.");
    return;
  }
  if (
    session &&
    !session.finished &&
    view !== "feed" &&
    !confirm("Start a new round instead of your unfinished round?")
  )
    return;
  let wrong = shuffle(pool.filter((q) => data.records[q.id]?.correct === false)),
    unseen = shuffle(pool.filter((q) => !data.records[q.id])),
    rest = shuffle(pool.filter((q) => data.records[q.id]?.correct === true));
  let ids = [...wrong.slice(0, Math.ceil(n * 0.4)), ...unseen.slice(0, Math.ceil(n * 0.6))];
  ids.push(
    ...[...wrong, ...unseen, ...rest].filter((q) => !ids.includes(q)).slice(0, Math.max(0, n - ids.length)),
  );
  session = {
    ids: shuffle(ids.slice(0, n)).map((q) => q.id),
    i: 0,
    t,
    n,
    answers: [],
    sel: null,
    checked: false,
    finished: false,
  };
  init();
  go("feed");
}
function current() {
  return Q[session.ids[session.i]];
}
function init() {
  let q = current();
  session.sel =
    q.kind === "multi"
      ? []
      : q.kind === "order"
        ? shuffle(q.opts.map((_, i) => i))
        : q.kind === "match"
          ? q.opts.map(() => null)
          : null;
  session.order =
    q.kind === "match"
      ? shuffle(q.opts.map((_, i) => i))
      : ["mc", "multi"].includes(q.kind)
        ? shuffle(q.opts.map((_, i) => i))
        : q.opts
          ? q.opts.map((_, i) => i)
          : [];
  session.checked = false;
  store();
}
function select(i) {
  let q = current();
  if (session.checked) return;
  if (q.kind === "multi") {
    session.sel = session.sel.includes(i) ? session.sel.filter((v) => v !== i) : [...session.sel, i];
    store();
    render(false);
  } else {
    session.sel = i;
    check();
  }
}
function move(i, d) {
  let a = session.sel,
    j = i + d;
  if (j >= 0 && j < a.length) {
    [a[i], a[j]] = [a[j], a[i]];
    store();
    render(false);
  }
}
function matchSelect(i, v) {
  session.sel[i] = v === "" ? null : +v;
  store();
}
function input(v) {
  session.sel = v;
  store();
}
function valid(q) {
  let s = session.sel;
  return q.kind === "match"
    ? s.every((x) => x !== null)
    : q.kind === "multi"
      ? s.length > 0
      : q.kind === "order"
        ? true
        : s !== null && String(s).trim() !== "";
}
function grade(q, s) {
  if (q.kind === "match") return s.every((x, i) => x === i);
  if (q.kind === "num") {
    let n = Number(String(s).replace(/×\s*10\s*\^?\s*([+-]?\d+)/, "e$1"));
    return Number.isFinite(n) && Math.abs(n - q.a) <= Math.max(1e-10, Math.abs(q.a) * 0.005);
  }
  if (q.kind === "text") return q.a.includes(String(s).trim().toLowerCase().replace(/\s+/g, " "));
  if (q.kind === "multi") return JSON.stringify([...s].sort()) === JSON.stringify([...q.a].sort());
  if (q.kind === "order") return s.every((v, i) => v === i);
  return s === q.a;
}
function answer(q) {
  if (q.kind === "match") return q.opts.map((x) => x.join(" → ")).join("; ");
  if (q.kind === "num") return `${q.a} ${q.unit}`;
  if (q.kind === "text") return q.a[0];
  if (Array.isArray(q.a)) return q.a.map((i) => q.opts[i]).join(q.kind === "order" ? " → " : ", ");
  return q.opts[q.a];
}
function check(skip = false) {
  if (session.checked) return;
  let q = current();
  if (!skip && !valid(q)) {
    alert("Please complete your answer first.");
    return;
  }
  let correct = !skip && grade(q, session.sel),
    points = 0;
  if (!skip) {
    let d = data.days[day()] || (data.days[day()] = {});
    if (!Object.hasOwn(d, q.id)) {
      points = correct ? 15 : 5;
      d[q.id] = points;
      data.xp += points;
    }
    let old = data.records[q.id] || { attempts: 0 };
    data.records[q.id] = { correct, attempts: old.attempts + 1 };
  }
  session.answers.push({ id: q.id, correct, skip, points });
  session.checked = true;
  store();
  render(false);
}
function next() {
  if (!session?.checked || session.finished) return;
  if (session.i === session.ids.length - 1) {
    session.finished = true;
    store();
    results();
    window.scrollTo(0, 0);
  } else {
    session.i++;
    init();
    render();
    window.scrollTo(0, 0);
  }
}
function render(animate = true) {
  if (!session) {
    home();
    return;
  }
  if (session.finished) {
    results();
    return;
  }
  let q = current(),
    s = session.sel,
    c = session.checked,
    controls = "",
    disabled = c ? "disabled" : "";
  if (["mc", "tf"].includes(q.kind))
    controls = `<div class="options">${session.order.map((i, j) => `<button ${disabled} class="option ${c ? (i === q.a ? "correct" : i === s ? "wrong" : "") : ""}" onclick="select(${i})"><span class="letter">${String.fromCharCode(65 + j)}</span>${esc(q.opts[i])}</button>`).join("")}</div>`;
  if (q.kind === "multi")
    controls = `<div class="options">${session.order.map((i) => `<button ${disabled} class="option ${c ? (q.a.includes(i) ? "correct" : s.includes(i) ? "wrong" : "") : s.includes(i) ? "selected" : ""}" onclick="select(${i})">${s.includes(i) ? "☑" : "☐"} ${esc(q.opts[i])}</button>`).join("")}</div>`;
  if (["num", "text"].includes(q.kind))
    controls = `<label class="muted tiny" for="ans">${q.unit ? "Answer in " + esc(q.unit) + " (number only)" : "Type your answer"}</label><input ${disabled} id="ans" class="input" value="${esc(s ?? "")}" placeholder="${q.kind === "num" ? "e.g. 0.002 or 2e-3" : "Your answer"}" oninput="input(this.value)" onkeydown="if(event.key==='Enter')check()">`;
  if (q.kind === "match")
    controls = q.opts
      .map(
        (x, i) =>
          `<div class="match"><span>${esc(x[0])}</span><select ${disabled} onchange="matchSelect(${i},this.value)"><option value="">Choose match</option>${session.order.map((j) => `<option value="${j}" ${s[i] === j ? "selected" : ""}>${esc(q.opts[j][1])}</option>`).join("")}</select></div>`,
      )
      .join("");
  if (q.kind === "order")
    controls = s
      .map(
        (i, j) =>
          `<div class="order"><span>${j + 1}. ${esc(q.opts[i])}</span><button ${c || j === 0 ? "disabled" : ""} onclick="move(${j},-1)" aria-label="Move up">↑</button><button ${c || j === s.length - 1 ? "disabled" : ""} onclick="move(${j},1)" aria-label="Move down">↓</button></div>`,
      )
      .join("");
  if (q.kind === "hot")
    controls = `<div class="hotspots">${q.opts.map((o, i) => `<button ${disabled} onclick="select(${i})">${esc(o)}</button>`).join("")}</div>`;
  let type = {
    mc: "Multiple choice",
    tf: "True / false",
    num: "Calculation",
    text: "Fill the blank",
    multi: "Multiple selection",
    order: "Order the steps",
    match: "Matching",
    hot: "Graph hotspot",
  }[q.kind];
  let r = session.answers.at(-1);
  app.innerHTML = `<div class="feed"><div class="feedtop"><span class="eyebrow">Study feed · ${session.i + 1}/${session.ids.length}</span><span class="tiny muted">Level ${1 + Math.floor(data.xp / 100)}</span></div><div class="bar"><i style="width:${(100 * (session.i + (c ? 1 : 0))) / session.ids.length}%"></i></div><article class="question-card ${animate ? "appear" : ""}"><div class="eyebrow">${topics[q.t]} · ${type}</div><h2>${esc(q.p)}</h2>${q.visual ? visual(q.visual, q.kind === "hot" && !c) : ""}${controls}${!c ? `<div class="row" style="margin-top:15px"><button class="small" onclick="check(true)">Skip</button>${!["mc", "tf", "hot"].includes(q.kind) ? '<button class="primary grow" onclick="check()">Check answer</button>' : '<span class="muted tiny">Tap an answer</span>'}</div>` : `<div class="feedback ${r.correct ? "" : "bad"}"><b>${r.correct ? "✓ Correct!" : r.skip ? "Skipped · learn the answer" : "Not quite — keep going"} ${r.points ? " · +" + r.points + " XP" : ""}</b><p class="answer">${esc(answer(q))}</p><p>${esc(q.e)}</p></div><button class="swipe" id="swipe" onclick="next()">${session.i === session.ids.length - 1 ? "Finish round" : "Next card"}</button>`}</article><p class="tiny muted" style="text-align:center">${c ? "Review the explanation before continuing." : "No timer. Think before you answer."}</p></div>`;
}
function results() {
  let a = session.answers,
    c = a.filter((x) => x.correct).length;
  app.innerHTML = `<div class="feed card"><div class="eyebrow">Round complete</div><h1 style="color:var(--mint)">${c}/${a.length}</h1><h3>${c === a.length ? "Excellent recall!" : "Every attempt helps you learn."}</h3><p>+${a.reduce((s, x) => s + x.points, 0)} XP this round. Take a break or review your errors.</p><div class="row"><button class="primary" onclick="start(session.t,session.n)">New round</button><button onclick="go('home')">Home</button></div><h2>Review</h2>${a.map((r) => `<div class="review"><span style="color:${r.correct ? "var(--mint)" : "var(--pink)"}">${r.correct ? "✓" : "○"}</span> ${esc(Q[r.id].p)}<p class="tiny muted">${esc(answer(Q[r.id]))} — ${esc(Q[r.id].e)}</p></div>`).join("")}</div>`;
}

// Original practice renderer, adapted to the template's screen-fit layout.
const baseRender = render;
render = function (animate = true) {
  baseRender(animate);
  if (!session || session.finished) {
    fit(false);
    return;
  }
  fit(true);
  let feed = app.querySelector(".feed"),
    card = feed.querySelector(".question-card"),
    sc = document.createElement("div");
  sc.className = "study-scroll";
  card.before(sc);
  sc.append(card);
  let dock = document.createElement("div");
  dock.className = "study-dock";
  let btn = card.querySelector("#swipe");
  if (btn) dock.append(btn);
  else {
    let row = Array.from(card.children).find(
      (x) => x.matches(".row") && x.querySelector('[onclick="check(true)"]'),
    );
    if (row) {
      dock.append(...row.childNodes);
      row.remove();
    }
  }
  if (session.checked) {
    let f = card.querySelector(".feedback");
    if (f) {
      let parts = Array.from(card.children).filter((x) => x !== f && !x.matches("h2,.eyebrow,.visual"));
      if (parts.length) {
        let d = document.createElement("details");
        d.className = "review-choices";
        let su = document.createElement("summary");
        su.textContent = "Review answer choices";
        d.append(su, ...parts);
        f.before(d);
      }
    }
  }
  feed.querySelector("p.tiny.muted")?.remove();
  feed.append(dock);
  if (session.checked) {
    let f = card.querySelector(".feedback");
    if (f && f.offsetTop + f.offsetHeight > sc.clientHeight) sc.scrollTop = f.offsetTop - card.offsetTop - 8;
  }
};
const baseResults = results;
results = function () {
  fit(false);
  baseResults();
};
document.addEventListener("keydown", (e) => {
  if (
    view === "feed" &&
    session?.checked &&
    !session.finished &&
    e.key === "ArrowUp" &&
    !["INPUT", "SELECT", "BUTTON", "TEXTAREA"].includes(document.activeElement.tagName)
  ) {
    e.preventDefault();
    next();
  }
});
const SVG = (b, w = 420, h = 220) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${b}</svg>`;
const T = (x, y, s, c = "#43546b", size = 12) =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle">${esc(s)}</text>`;
const LN = (x, y, x2, y2, c = "#61788b", sw = 2) =>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-width="${sw}" fill="none"/>`;
const box = (x, y, w, h, fill = "#e2f4ed") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="#c4d9dd"/>`;
function flow(items) {
  return `<div class="flowline">${items.map((i, j) => `${j ? ' <span aria-hidden="true" style="background:transparent;border:0;padding:0">→</span> ' : ""}<span>${esc(i)}</span>`).join("")}</div>`;
}
function urinary() {
  return SVG(
    `<path d="M123 37C53 13 48 115 101 130C137 137 151 102 127 82C110 64 142 51 123 37Z" fill="#bc7776" stroke="#944949" stroke-width="2"/><path d="M297 37C367 13 372 115 319 130C283 137 269 102 293 82C310 64 278 51 297 37Z" fill="#bc7776" stroke="#944949" stroke-width="2"/><path d="M195 15V119M195 55L127 66M195 55L293 66" stroke="#bd4d51" stroke-width="9" fill="none"/><path d="M222 15V119M222 84L127 84M222 84L293 84" stroke="#527da7" stroke-width="9" fill="none"/><path d="M123 110Q133 156 185 173M297 110Q287 156 235 173" stroke="#b99c62" stroke-width="7" fill="none"/><path d="M178 166Q210 155 242 166Q256 205 210 209Q164 205 178 166Z" fill="#edd1a3" stroke="#a4804f" stroke-width="2"/><path d="M210 208V241" stroke="#b99c62" stroke-width="7"/>` +
      LN(110, 40, 49, 25) +
      T(47, 20, "Kidney") +
      LN(195, 32, 163, 20) +
      T(152, 13, "Renal artery") +
      LN(224, 82, 278, 10) +
      T(312, 13, "Renal vein") +
      LN(155, 151, 90, 170) +
      T(60, 174, "Ureter") +
      LN(239, 182, 320, 187) +
      T(354, 191, "Bladder") +
      LN(211, 231, 305, 231) +
      T(345, 235, "Urethra"),
    420,
    255,
  );
}
function nephron() {
  return SVG(
    `<path d="M104 38C49 8 17 89 67 110Q108 131 135 86" stroke="#ad704b" stroke-width="4" fill="none"/><path d="M37 54H78" stroke="#bc4e50" stroke-width="9"/><path d="M71 55C42 21 120 19 99 58S60 90 75 51S123 48 102 88S61 73 102 37" fill="none" stroke="#b94b51" stroke-width="4"/><path d="M107 37Q207 10 231 95Q261 143 163 173" stroke="#b94b51" stroke-width="5" fill="none"/><path d="M127 87Q188 75 187 116V196Q187 218 215 218H230Q250 218 250 196V117Q250 96 286 103H301" stroke="#b07b4d" stroke-width="14" fill="none"/><path d="M127 87Q188 75 187 116V196Q187 218 215 218H230Q250 218 250 196V117Q250 96 286 103H301" stroke="#f0d7a8" stroke-width="10" fill="none"/><path d="M301 83V242" stroke="#b07b4d" stroke-width="17"/><path d="M301 83V242" stroke="#f0d7a8" stroke-width="12"/>` +
      T(80, 15, "Glomerulus") +
      T(75, 130, "Bowman’s capsule") +
      T(215, 66, "Kidney tubule") +
      T(347, 113, "Collecting") +
      T(347, 127, "duct") +
      T(303, 257, "Urine ↓") +
      T(95, 165, "Reabsorption") +
      T(95, 181, "into blood") +
      LN(178, 151, 136, 151, "#087f72", 3) +
      `<path d="M136 151l9 -5v10Z" fill="#087f72"/>` +
      T(210, 237, "Loop of Henle"),
    420,
    268,
  );
}
function skin(hot = true) {
  let width = hot ? 13 : 4;
  return SVG(
    `<rect x="15" y="55" width="390" height="137" rx="10" fill="#ebc7a4"/><rect x="15" y="55" width="390" height="18" fill="#c89173"/><path d="M53 185V109Q53 84 80 84H340Q367 84 367 109V185" fill="none" stroke="#b94d51" stroke-width="${width}"/><path d="M55 185H365" stroke="#b94d51" stroke-width="10"/><path d="M206 173C172 166 241 153 206 145S188 129 206 118V57" fill="none" stroke="#766698" stroke-width="4"/>${[75, 135, 285, 345].map((x) => `<path d="M${x} 69L${hot ? x + 32 : x - 5} ${hot ? 45 : 15}" stroke="#77523c" stroke-width="3"/>`).join("")}${hot ? [90, 210, 330].map((x) => `<path d="M${x} 44V12m-6 6 6 -6 6 6" stroke="#d38545" stroke-width="3" fill="none"/>`).join("") + '<path d="M206 26Q188 47 206 49Q224 47 206 26" fill="#65b4d9"/>' : ""}` +
      T(
        210,
        210,
        hot ? "Vasodilation · more blood near surface" : "Vasoconstriction · less blood near surface",
      ) +
      T(206, 190, "Sweat gland", "#664a83"),
    420,
    226,
  );
}
function glucose(v = 8) {
  let high = v > 5.5,
    low = v < 4.5;
  return SVG(
    box(10, 25, 130, 55, "#eaf3ff") +
      T(75, 46, "Blood glucose") +
      T(75, 65, high ? "Above set point" : low ? "Below set point" : "Near set point") +
      box(155, 25, 110, 55) +
      T(210, 46, "Pancreas") +
      T(210, 65, high ? "Insulin" : low ? "Glucagon" : "Baseline") +
      box(280, 25, 130, 55, "#fff0df") +
      T(345, 46, "Liver") +
      T(
        345,
        65,
        high ? "Glucose → glycogen" : low ? "Glycogen → glucose" : "Stable regulation",
        "#43546b",
        10,
      ) +
      LN(140, 52, 155, 52) +
      LN(265, 52, 280, 52) +
      `<path d="M345 84V133H75V84" stroke="#087f72" stroke-width="3" fill="none" stroke-dasharray="5 4"/><path d="M75 84l-5 9h10Z" fill="#087f72"/>` +
      T(
        210,
        154,
        high ? "Blood glucose decreases" : low ? "Blood glucose increases" : "No large correction needed",
        "#087f72",
        13,
      ) +
      T(210, 176, "Negative feedback"),
    420,
    195,
  );
}
function water(v = 50) {
  let urine = 15 + v * 0.65;
  return SVG(
    box(25, 25, 155, 130, "#eaf5ff") +
      box(240, 25, 155, 130, "#fff3da") +
      `<rect x="46" y="${130 - v * 0.8}" width="113" height="${v * 0.8 + 10}" fill="#69b4dd" rx="6"/><rect x="261" y="${140 - urine}" width="113" height="${urine}" fill="${v < 35 ? "#d7a344" : v < 70 ? "#e6bf65" : "#f2d99a"}" rx="6"/>` +
      T(103, 48, "Water intake") +
      T(317, 48, "Urine volume") +
      T(
        210,
        185,
        v < 35
          ? "Less urine · more concentrated"
          : v < 70
            ? "Intermediate water balance"
            : "More urine · more dilute",
      ),
    420,
    200,
  );
}
function dialysis() {
  return SVG(
    box(85, 45, 250, 125, "#e4f3fa") +
      `<rect x="85" y="84" width="250" height="45" fill="#f4d9db" stroke="#bd5961" stroke-dasharray="5 4"/><path d="M10 107H410" stroke="#bd5961" stroke-width="4"/><path d="M410 107l-10 -6v12Z" fill="#bd5961"/><path d="M310 197V147H115V20" stroke="#5088b5" stroke-width="3" fill="none"/><path d="M115 20l-5 9h10Z" fill="#5088b5"/>` +
      [120, 170, 220, 270, 315]
        .map(
          (x) =>
            `<circle cx="${x}" cy="100" r="4" fill="#bc7a29"/><path d="M${x} 94V72m-4 5 4 -5 4 5" stroke="#bc7a29" stroke-width="2" fill="none"/>`,
        )
        .join("") +
      T(43, 93, "Blood in") +
      T(378, 93, "Blood out") +
      T(212, 66, "Urea diffuses out") +
      T(215, 140, "Partially permeable membrane", "#43546b", 10) +
      T(116, 15, "Used fluid") +
      T(310, 214, "Fresh fluid"),
    420,
    225,
  );
}
function cooling(th = 2) {
  let f = (t) => 20 + 60 * Math.exp(-t / (4 + th * 3)),
    pts = Array.from({ length: 41 }, (_, i) => `${43 + i * 8.7},${180 - (f(i / 4) - 20) * 2.3}`).join(" ");
  return SVG(
    LN(43, 15, 43, 180) +
      LN(43, 180, 400, 180) +
      `<polyline points="${pts}" fill="none" stroke="#087f72" stroke-width="3"/>` +
      T(220, 210, "Time / min") +
      T(50, 30, "80°C") +
      T(22, 180, "20°C") +
      T(43, 195, "0") +
      T(391, 195, "10") +
      T(275, 34, "Cooling model · " + th + " layers"),
    420,
    225,
  );
}
function visual(v) {
  if (v && v.startsWith("book:")) {
    let k = v.slice(5),
      a = BOOK13[k];
    return `<figure class="visual"><img src="${a[0]}" alt="Coursebook illustration: ${k}"><figcaption class="tiny muted">Uploaded coursebook · printed page ${a[1]}</figcaption></figure>`;
  }
  let map = {
    urinary: urinary,
    nephron: nephron,
    skin: () => skin(true),
    glucose: () => glucose(8),
    water: () => water(50),
    dialysis: dialysis,
    cooling: () => cooling(2),
    waste: () =>
      SVG(
        box(10, 40, 190, 110, "#eaf3ff") +
          box(220, 40, 190, 110) +
          T(105, 70, "Lungs") +
          T(105, 94, "Carbon dioxide") +
          T(105, 119, "Exhaled") +
          T(315, 70, "Kidneys") +
          T(315, 94, "Urea, water, ions") +
          T(315, 119, "Urine"),
        420,
        175,
      ),
  };
  if (v === "urea")
    return `<div class="visual">${flow(["Excess amino acids", "Liver: deamination", "Urea in blood", "Kidneys", "Urine"])}</div>`;
  if (v === "feedback")
    return `<div class="visual">${flow(["Deviation", "Receptor", "Coordination", "Effector", "Corrective response"])}</div>`;
  return map[v]
    ? `<div class="visual">${map[v]()}<p class="tiny muted">Original schematic · not to scale</p></div>`
    : "";
}
let lessonIndex = Math.min(data.lessonIndex || 0, LESSONS.length - 1),
  lessonFilter = "all";
function learningPool() {
  return LESSONS.map((l, i) => i).filter((i) => lessonFilter === "all" || LESSONS[i].t === +lessonFilter);
}
function learn(i = lessonIndex) {
  let pool = learningPool();
  if (!pool.includes(i)) i = pool[0];
  lessonIndex = i;
  data.lessonIndex = i;
  store();
  let l = LESSONS[i],
    pos = pool.indexOf(i),
    opts = shuffle(l.opts.map((_, j) => j));
  fit(true);
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;learn(learningPool()[0])"><option value="all">All sections</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div><div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: ${l.page.includes("extension") ? esc(l.page) : "Coursebook p. " + esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="markLesson();${pos === pool.length - 1 ? "go('home')" : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
}
function markLesson() {
  data.learned[lessonIndex] = true;
  store();
}
function lessonAnswer(j) {
  let l = LESSONS[lessonIndex];
  document.querySelectorAll("[data-check]").forEach((b) => {
    b.classList.toggle("correct", +b.dataset.check === l.a);
    b.classList.toggle("wrong", +b.dataset.check === j && j !== l.a);
  });
  document.querySelector("#lesson-feedback").innerHTML =
    `<div class="feedback ${j === l.a ? "" : "bad"}"><b>${j === l.a ? "Correct!" : "Review this idea"}</b><p>${esc(l.why)}</p></div>`;
  if (j === l.a) markLesson();
}
function notes() {
  app.innerHTML = `<div class="eyebrow">Chapter reference</div><h1>Chapter notes</h1><p class="muted">Concise revision by topic.</p>${topics
    .map(
      (t, i) =>
        `<details class="card lesson" ${i === 0 ? "open" : ""}><summary>${esc(t)}</summary>${LESSONS.filter(
          (l) => l.t === i,
        )
          .map((l) => `<h3 style="margin-top:15px">${esc(l.title)}</h3><p>${esc(l.body)}</p>`)
          .join("")}<button class="primary" onclick="start(${i},10)">Practise topic</button></details>`,
    )
    .join("")}`;
}
// Animated, shaded educational anatomy. Self-contained SVG; no external assets.
let simPaused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  simSpeed = 1,
  simKidney = "system";
function simSVG(id, body, h = 310) {
  return `<svg viewBox="0 0 600 ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Animated ${id} teaching model"><defs><radialGradient id="${id}bg"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></radialGradient><radialGradient id="${id}flesh" cx=".3" cy=".25" r=".8"><stop stop-color="#e5a08b"/><stop offset=".45" stop-color="#a84d50"/><stop offset="1" stop-color="#54232c"/></radialGradient><radialGradient id="${id}red"><stop stop-color="#ffbea3"/><stop offset=".5" stop-color="#d74345"/><stop offset="1" stop-color="#721c2e"/></radialGradient><radialGradient id="${id}blue"><stop stop-color="#b8e6ff"/><stop offset=".5" stop-color="#557fa7"/><stop offset="1" stop-color="#233d65"/></radialGradient><linearGradient id="${id}tube" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff1c4"/><stop offset=".35" stop-color="#ce9b67"/><stop offset=".7" stop-color="#81523e"/><stop offset="1" stop-color="#e4c897"/></linearGradient><radialGradient id="${id}gold"><stop stop-color="#fff6bb"/><stop offset=".65" stop-color="#d7a044"/><stop offset="1" stop-color="#84552b"/></radialGradient><filter id="${id}shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2" dy="5" stdDeviation="5" flood-opacity=".5"/></filter><filter id="${id}texture" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="3" seed="8" result="noise"/><feColorMatrix in="noise" type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".13"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="soft-light"/></filter></defs><rect width="600" height="${h}" fill="url(#${id}bg)"/>${body}</svg>`;
}
function st(x, y, t, size = 13, color = "#f2f7fa", anchor = "middle") {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" text-anchor="${anchor}" fill="${color}">${esc(t)}</text>`;
}
function svpath(d, c, w = 3, extra = "") {
  return `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${extra}/>`;
}
function lead(x, y, x2, y2, t, anchor = "start") {
  return (
    svpath(`M${x} ${y}L${x2} ${y2}`, "#c7dfe4", 1) +
    st(x2 + (anchor === "start" ? 5 : -5), y2 + 4, t, 12, "#f0f9fb", anchor)
  );
}
function particlesOn(d, color, n = 7, r = 3, seconds = 4, kind = "dot") {
  return Array.from(
    { length: n },
    (_, i) =>
      `<g>${kind === "rbc" ? `<ellipse rx="${r * 1.6}" ry="${r}" fill="#e66761" stroke="#8f2632" stroke-width=".8"/><ellipse rx="${r * 0.65}" ry="${r * 0.37}" fill="#972e38" opacity=".7"/>` : `<circle r="${r}" fill="${color}" stroke="#ffffff99" stroke-width=".7"/>`}<animateMotion path="${d}" dur="${seconds / simSpeed}s" begin="-${(((seconds / simSpeed) * i) / n).toFixed(2)}s" repeatCount="indefinite" rotate="auto"/></g>`,
  ).join("");
}
function vessel(d, id, kind, width) {
  let base = kind === "red" ? "#6c2435" : "#253b5b",
    mid = kind === "red" ? "#c75255" : "#547fa2";
  return (
    svpath(d, base, width + 3) +
    svpath(d, mid, width) +
    svpath(d, `url(#${id}${kind})`, width - 3) +
    svpath(d, "#fff3", Math.max(1, width / 5))
  );
}
function anatomyUrinary(examView = false) {
  let id = "u",
    kid =
      "M174 52C115 22 64 67 70 130C75 189 123 221 166 190C192 172 195 145 174 129C155 115 160 93 179 81C189 67 185 59 174 52Z",
    k2 =
      "M426 52C485 22 536 67 530 130C525 189 477 221 434 190C408 172 405 145 426 129C445 115 440 93 421 81C411 67 415 59 426 52Z",
    artery = "M288 12V172 M288 93C241 91 221 116 176 115 M288 93C343 91 381 116 424 115",
    vein = "M310 12V172 M310 123C253 123 226 134 178 132 M310 123C366 123 389 134 422 132",
    ul = "M170 141C196 184 211 236 270 254",
    ur = "M430 141C404 184 389 236 330 254";
  let b =
    `<g filter="url(#ushadow)"><path d="${kid}" fill="url(#uflesh)" stroke="#743640" stroke-width="2" filter="url(#utexture)"/><path d="${k2}" fill="url(#uflesh)" stroke="#743640" stroke-width="2" filter="url(#utexture)"/>` +
    vessel(artery, id, "red", 18) +
    vessel(vein, id, "blue", 17) +
    `<path d="M423 61C475 37 514 79 509 129C503 177 468 191 444 174C429 162 428 146 442 130C458 112 438 94 423 80Z" fill="#d89183" stroke="#ac655f"/>` +
    Array.from({ length: 6 }, (_, i) => {
      let a = ((-78 + i * 30) * Math.PI) / 180,
        x = 455 + 43 * Math.cos(a),
        y = 118 + 57 * Math.sin(a);
      return `<path d="M${x - 10} ${y - 13}Q${x + 13} ${y - 7} ${x + 12} ${y + 10}L438 126Z" fill="url(#uflesh)" stroke="#934650" stroke-width="1"/>`;
    }).join("") +
    svpath("M433 90Q463 111 436 138L430 151", "url(#utube)", 14) +
    svpath(ul, "#704b38", 12) +
    svpath(ur, "#704b38", 12) +
    svpath(ul, "url(#utube)", 8) +
    svpath(ur, "url(#utube)", 8) +
    `<path d="M267 248C254 268 259 292 279 300Q300 308 321 300C341 292 346 268 333 248Q300 234 267 248Z" fill="url(#utube)" stroke="#a57e67" stroke-width="2"/><path d="M270 280Q300 289 330 280Q325 303 300 303Q275 303 270 280Z" fill="url(#ugold)" opacity=".8"/>` +
    svpath("M300 305V333", "url(#utube)", 10) +
    `</g>` +
    particlesOn("M288 13V93C241 91 221 116 176 115", "#ffb4ac", 7, 3, 4, "rbc") +
    particlesOn("M288 13V93C343 91 381 116 424 115", "#ffb4ac", 7, 3, 4, "rbc") +
    particlesOn("M178 132C226 134 253 123 310 123V12", "#ffb4ac", 7, 3, 4, "rbc") +
    particlesOn("M422 132C389 134 366 123 310 123V12", "#ffb4ac", 7, 3, 4, "rbc") +
    particlesOn(ul, "#ffdb69", 5, 2.6, 5) +
    particlesOn(ur, "#ffdb69", 5, 2.6, 5) +
    lead(104, 76, 43, 42, "Kidney") +
    lead(288, 35, 220, 26, "Renal artery", "end") +
    lead(310, 35, 372, 25, "Renal vein") +
    lead(508, 93, 549, 57, examView ? "A" : "Cortex", "end") +
    lead(478, 116, 554, 178, examView ? "B" : "Medulla", "end") +
    lead(224, 224, 123, 234, "Ureter", "end") +
    lead(329, 268, 402, 265, "Bladder") +
    lead(300, 328, 395, 324, "Urethra") +
    st(300, 352, "Blood flow and urine transport", 13);
  return simSVG(
    id,
    examView ? b.replace(/<g>(?:(?!<\/g>)[\s\S])*?<animateMotion[^>]*\/>(?:(?!<\/g>)[\s\S])*?<\/g>/g, "") : b,
    365,
  );
}
function anatomyNephron(mode = "filtration") {
  let id = "n",
    g =
      "M54 100C95 100 97 42 144 54C199 68 116 130 124 75C137 26 190 100 154 119C112 144 105 59 165 72C202 80 183 31 226 31",
    t =
      "M176 134C228 113 263 138 240 162S221 207 270 211L270 273Q270 310 306 310Q337 310 337 274V185C337 145 383 136 404 163S450 186 469 146L489 146",
    collect = "M489 85V335",
    blood = "M226 31C310 31 365 78 357 110S286 113 288 168C291 207 385 215 374 261S335 332 391 332H560";
  let b =
    `<path d="M188 128C152 164 82 135 83 83C84 32 139 19 179 38Q214 54 206 91L188 128Z" fill="#b99167" stroke="#d4b68a" stroke-width="5" filter="url(#nshadow)"/><path d="M180 124C149 146 96 123 97 83C98 48 135 34 167 48Q194 60 191 86Z" fill="#553940" opacity=".8"/>` +
    vessel(g, id, "red", 14) +
    vessel(blood, id, "blue", 12) +
    svpath(t, "#684536", 25) +
    svpath(t, "url(#ntube)", 21) +
    svpath(t, "#e5c48a", 10) +
    svpath(collect, "#704a39", 28) +
    svpath(collect, "url(#ntube)", 22) +
    svpath(collect, "#d7b87a", 11) +
    particlesOn(g, "#fa9891", 11, 3, 4, "rbc") +
    particlesOn(blood, "#fa9891", 12, 3, 6, "rbc");
  if (mode === "filtration") {
    let colors = ["#72d9ff", "#f9c875", "#d9a7ff", "#81edb9"];
    b +=
      Array.from({ length: 16 }, (_, i) =>
        particlesOn(
          `M${129 + (i % 4) * 10} ${80 + (i % 3) * 9}Q${155 + (i % 5) * 4} ${110 + (i % 3) * 5} 178 133`,
          colors[i % 4],
          1,
          2.6,
          1.7 + (i % 3) * 0.4,
        ),
      ).join("") + particlesOn(t, "#72d9ff", 10, 2.3, 8);
  }
  if (mode === "reabsorption") {
    b +=
      particlesOn(t, "#d7b7ff", 9, 2.7, 7) +
      [0, 1, 2, 3]
        .map((i) =>
          particlesOn(
            `M${240 + i * 8} ${164 + i * 10}Q${255 + i * 6} ${146 + i * 11} ${287 + i * 9} ${166 + i * 8}`,
            ["#72d9ff", "#81edb9", "#f9c875", "#72d9ff"][i],
            4,
            3,
            2.3,
          ),
        )
        .join("") +
      svpath("M245 169L281 162 M261 189L300 190", "#8be4b9", 2, 'stroke-dasharray="4 4"');
  }
  if (mode === "urine") {
    b +=
      particlesOn(t, "#d9a7ff", 9, 3, 6) +
      particlesOn(collect, "#f9c875", 10, 3, 4) +
      particlesOn(collect, "#d9a7ff", 7, 2.4, 4.4);
  }
  b +=
    lead(132, 65, 55, 23, "Glomerulus") +
    lead(96, 124, 30, 167, "Bowman’s capsule") +
    lead(255, 146, 292, 77, "Tubule") +
    lead(490, 113, 536, 68, "Collecting duct", "end") +
    lead(380, 260, 540, 278, "Blood capillary", "end") +
    st(303, 345, "Loop of Henle", 12) +
    st(489, 355, "Urine ↓", 13, "#ffe3a3");
  return simSVG(id, b, 370);
}
function anatomyGlucose(v) {
  let id = "g",
    high = v > 5.5,
    low = v < 4.5,
    mode = high ? "Insulin" : low ? "Glucagon" : "Baseline";
  let liver =
      "M333 43C378 16 469 29 534 66C561 80 559 118 529 128Q467 144 430 109C414 133 368 141 337 115Q304 91 333 43Z",
    pan =
      "M72 82C105 48 133 61 155 69C192 53 228 76 236 101C214 116 195 104 177 113C154 126 135 114 118 123C95 125 59 112 72 82Z",
    vesselD = "M35 187H565";
  let b =
    `<path d="${liver}" fill="url(#gflesh)" filter="url(#gtexture)" stroke="#b46d66" stroke-width="2"/><path d="${pan}" fill="url(#gtube)" filter="url(#gtexture)" stroke="#b58b69" stroke-width="2"/>` +
    Array.from(
      { length: 18 },
      (_, i) =>
        `<ellipse cx="${83 + (i % 9) * 16}" cy="${85 + Math.floor(i / 9) * 17 + (i % 3) * 3}" rx="9" ry="8" fill="url(#ggold)" opacity=".65"/>`,
    ).join("") +
    vessel(vesselD, id, "red", 30) +
    particlesOn(vesselD, "#ef9994", 16, 4, 7, "rbc") +
    particlesOn(vesselD, "#fbd978", high ? 24 : low ? 5 : 11, 3.2, 6);
  if (high || low) {
    let hormone = "M156 117V187H420V126",
      glucosePath = high ? "M430 187V132" : "M430 132V187";
    b +=
      particlesOn(hormone, high ? "#7fe8ce" : "#c7a7ff", 12, 3.4, 5) +
      particlesOn(glucosePath, "#fbd978", 7, 3.5, 2);
  }
  b +=
    Array.from(
      { length: high ? 20 : low ? 9 : 14 },
      (_, i) =>
        `<circle cx="${380 + (i % 7) * 17}" cy="${66 + Math.floor(i / 7) * 14}" r="4.1" fill="#f2d586" stroke="#985f31" stroke-width=".7"/>`,
    ).join("") +
    st(150, 36, "Pancreas", 15) +
    st(438, 20, "Liver", 15) +
    st(150, 151, mode, 14, high ? "#8df5d7" : low ? "#e0c6ff" : "#dae9f0") +
    st(439, 152, high ? "Glucose → glycogen" : low ? "Glycogen → glucose" : "Glucose balance", 13) +
    st(300, 222, "Bloodstream · glucose " + v.toFixed(1) + " mmol/dm³", 13) +
    st(
      300,
      250,
      high
        ? "Glucose uptake and storage increase"
        : low
          ? "Glucose released into blood"
          : "Near the model set point",
      14,
    );
  return simSVG(id, b, 265);
}
function anatomySkin(t) {
  let id = "s",
    hot = t > 37,
    cold = t < 37,
    wide = hot ? 15 : cold ? 4 : 9,
    cap =
      "M80 228V167Q80 136 113 136Q145 136 145 167V195Q145 217 170 217H220V168Q220 136 251 136Q281 136 281 168V195Q281 217 306 217H360V168Q360 136 391 136Q421 136 421 168V195Q421 217 455 217H520V228",
    artery = "M30 250H570",
    feed = "M80 250V228";
  let b =
    `<path d="M20 81Q65 74 110 82T200 81T290 81T380 81T470 81T580 81V242H20Z" fill="#c88972" filter="url(#stexture)"/><path d="M20 81Q65 74 110 82T200 81T290 81T380 81T470 81T580 81V104Q540 111 490 102T400 105T310 104T220 104T130 102T20 104Z" fill="#e0b39a" stroke="#a47666" stroke-width="2"/><rect x="20" y="242" width="560" height="56" fill="#8e6343"/>` +
    Array.from(
      { length: 25 },
      (_, i) =>
        `<ellipse cx="${32 + (i % 13) * 43}" cy="${255 + Math.floor(i / 13) * 27}" rx="19" ry="15" fill="url(#sgold)" stroke="#b0824a" stroke-width=".8"/>`,
    ).join("") +
    vessel(artery, id, "red", 20) +
    vessel(feed, id, "red", wide) +
    vessel(cap, id, "red", 5) +
    particlesOn(artery, "#ea9990", 15, 3.6, 6, "rbc") +
    particlesOn(cap, "#ef9990", hot ? 18 : cold ? 3 : 9, 2.1, hot ? 5 : cold ? 10 : 7, "rbc");
  let hairXs = [105, 200, 395, 490];
  b += hairXs
    .map(
      (x) =>
        `<path d="M${x} 188Q${x - 14} 149 ${x} 91" fill="none" stroke="#985748" stroke-width="13" stroke-linecap="round"/><path d="M${x} 180Q${x - 6} 131 ${x} 91L${hot ? x + 48 : cold ? x - 8 : x + 24} ${hot ? 64 : cold ? 20 : 45}" fill="none" stroke="#3e2b24" stroke-width="4" stroke-linecap="round"/><path d="M${x - 7} 160L${x - 33} 112" stroke="#9f454b" stroke-width="${cold ? 8 : 4}" stroke-linecap="round"/>`,
    )
    .join("");
  let coil =
    "M310 81V150C310 164 283 159 283 176S338 180 338 198S282 220 283 199S339 172 339 184S308 226 308 212";
  b += svpath(coil, "#6d465c", 11) + svpath(coil, "#c69dab", 7) + svpath(coil, "#efd1cf", 2);
  if (hot) {
    b +=
      particlesOn("M308 211C333 190 283 185 310 155V79", "#80d8f9", 7, 2.7, 2.8) +
      [100, 215, 310, 450, 520]
        .map(
          (x, i) =>
            `<g><path d="M${x} 67q-11 12 0 16q11 -4 0 -16" fill="#9ee7ff" stroke="#d3f5ff"/><circle cx="${x}" cy="62" r="3" fill="#b5edff"><animate attributeName="cy" values="68;20" dur="${(2 + i * 0.18) / simSpeed}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="${(2 + i * 0.18) / simSpeed}s" repeatCount="indefinite"/></circle></g>`,
        )
        .join("");
  }
  if (cold) {
    b += `<path d="M30 307H570" stroke="#c86e76" stroke-width="9" stroke-dasharray="14 6"><animate attributeName="stroke-width" values="7;13;7" dur="${0.65 / simSpeed}s" repeatCount="indefinite"/></path>`;
  }
  b +=
    lead(80, 240, 36, 321, "Arteriole") +
    lead(250, 138, 270, 117, "Capillaries") +
    lead(326, 197, 360, 230, "Sweat gland") +
    lead(482, 279, 553, 324, "Fat layer", "end") +
    st(
      300,
      12,
      hot ? "Heat loss ↑" : cold ? "Heat conservation + shivering" : "Temperature near set point",
      15,
    ) +
    st(
      300,
      350,
      hot
        ? "Vasodilation · sweat evaporation"
        : cold
          ? "Vasoconstriction · reduced sweating"
          : "Balanced heat production and loss",
      13,
    );
  return simSVG(id, b, 365);
}
function anatomyWater(w) {
  let id = "w",
    level = 35 + w * 0.65,
    fill = w < 35 ? "#c88a26" : w < 70 ? "#e8b54f" : "#f0d98b";
  let b =
    `<path d="M90 45H235L220 230Q162 255 105 230Z" fill="#cfefff22" stroke="#a6d7e4" stroke-width="3"/><path d="M105 ${222 - w * 1.48}Q162 ${213 - w * 1.48} 220 ${222 - w * 1.48}L220 230Q162 245 105 230Z" fill="#5cb7df" opacity=".83"/><path d="M363 45H510L495 230Q435 255 378 230Z" fill="#cfefff22" stroke="#a6d7e4" stroke-width="3"/><path d="M378 ${230 - level * 1.55}Q435 ${223 - level * 1.55} 495 ${230 - level * 1.55}L495 230Q435 245 378 230Z" fill="${fill}" opacity=".9"/>` +
    particlesOn("M162 16V218", "#80ddff", Math.max(2, Math.round(w / 12)), 3, 3) +
    particlesOn("M435 16V215", "#f5c461", Math.max(3, Math.round(w / 10)), 3, 3.5) +
    st(162, 268, "Water intake") +
    st(435, 268, "Urine volume") +
    st(
      300,
      296,
      w < 35
        ? "Low volume · more concentrated"
        : w < 70
          ? "Intermediate water balance"
          : "Higher volume · more dilute",
      14,
    );
  return simSVG(id, b, 310);
}
function anatomyCooling(c) {
  let id = "c",
    f = (t) => 20 + 60 * Math.exp(-t / (4 + c * 3));
  let b = `<rect x="49" y="58" width="190" height="218" rx="15" fill="#8097a6" stroke="#b1d5e2" stroke-width="2"/>`;
  for (let i = 0; i < c; i++)
    b += `<rect x="${48 - i * 5}" y="${58 - i * 3}" width="${192 + i * 10}" height="${218 + i * 6}" rx="${15 + i * 4}" fill="none" stroke="${i % 2 ? "#c4a67a" : "#a38a64"}" stroke-width="5"/>`;
  b +=
    `<path d="M70 78H218V246Q144 267 70 246Z" fill="#78c0d844" stroke="#c9e7ed" stroke-width="2"/><path d="M70 140Q144 131 218 140V246Q144 258 70 246Z" fill="#57b0cc99"/><rect x="59" y="72" width="171" height="13" rx="5" fill="#b7c4c6"/><path d="M147 25V213" stroke="#e5f3f4" stroke-width="12" stroke-linecap="round"/><path d="M147 55V213" stroke="#ef796e" stroke-width="4"/><circle cx="147" cy="216" r="10" fill="#d54b4d"/>` +
    Array.from(
      { length: 7 },
      (_, i) =>
        `<circle cx="${75 + i * 22}" cy="${130 + (i % 2) * 15}" r="4" fill="#ffad7a"><animate attributeName="cy" from="145" to="${c > 2 ? 100 : 35}" dur="${(2 + c * 0.3 + i * 0.14) / simSpeed}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="${(2 + c * 0.3 + i * 0.14) / simSpeed}s" repeatCount="indefinite"/></circle>`,
    ).join("") +
    svpath("M313 45V258H580", "#d9eef3", 1.5) +
    `<polyline points="${Array.from({ length: 41 }, (_, i) => `${313 + i * 6.6},${258 - (f(i / 4) - 20) * 3.3}`).join(" ")}" fill="none" stroke="#79e4c9" stroke-width="3"/>` +
    st(306, 50, "80°C", 11, "#d7e7ef", "end") +
    st(306, 259, "20°C", 11, "#d7e7ef", "end") +
    st(440, 281, "Time / min") +
    st(144, 300, c + " insulation layers") +
    st(440, 22, "Cooling curve", 15);
  return simSVG(id, b, 318);
}
function simStage(id, html, cap) {
  document.getElementById(id).innerHTML = html + `<p class="sim-caption">${esc(cap)}</p>`;
  syncSimMotion();
}
function syncSimMotion() {
  if (view !== "lab") return;
  document.querySelectorAll(".sim-lab svg").forEach((s) => {
    try {
      simPaused ? s.pauseAnimations() : s.unpauseAnimations();
    } catch {}
  });
  let b = document.getElementById("simPause");
  if (b) {
    b.textContent = simPaused ? "▶ Resume animations" : "Ⅱ Pause animations";
    b.setAttribute("aria-pressed", String(simPaused));
  }
}
function toggleSim() {
  simPaused = !simPaused;
  syncSimMotion();
}
function speedSim(v) {
  simSpeed = Number(v);
  kidneyExplain(simKidney);
  updateLab();
}
function kidneyExplain(v) {
  simKidney = v;
  simStage(
    "kidneyPlot",
    v === "system" ? anatomyUrinary() : anatomyNephron(v),
    v === "system"
      ? "Organ view · red blood cells and urine flow"
      : v === "filtration"
        ? "Filtration · small molecules cross; red blood cells stay in the vessel"
        : v === "reabsorption"
          ? "Reabsorption · useful substances move back into blood"
          : "Urine formation · remaining urea, excess water and ions",
  );
  document.querySelector("#kidneyText").textContent = {
    system:
      "Blood enters the kidneys via renal arteries; urine flows through ureters to the bladder. The right kidney is shown in cutaway.",
    filtration:
      "High pressure filters water, glucose, urea and ions into Bowman’s capsule. Blood cells and large proteins stay in the blood.",
    reabsorption: "All glucose normally, most water and required ions return from the tubule to the blood.",
    urine: "Urea, excess water and excess ions pass into collecting ducts and eventually the ureter.",
  }[v];
  document
    .querySelectorAll("[data-simmode]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.simmode === v)));
}
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · anatomical motion studio</div><h1>See biology in motion.</h1><p class="muted">Shaded anatomical cutaways with moving cells and molecules. Educational models, not real microscopy, measured data or clinical predictions.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select aria-label="Animation speed" onchange="speedSim(this.value)"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div><div class="card lesson"><h3>1 · Urinary system & nephron</h3><div class="row">${[
    ["system", "Organ cutaway"],
    ["filtration", "Filtration"],
    ["reabsorption", "Reabsorption"],
    ["urine", "Urine formation"],
  ]
    .map(
      ([v, t]) =>
        `<button class="sim-mode" data-simmode="${v}" onclick="kidneyExplain('${v}')">${t}</button>`,
    )
    .join(
      "",
    )}</div><div id="kidneyPlot" class="visual anatomy-stage"></div><div class="sim-legend"><span><i style="background:#e66761"></i>Red blood cells</span><span><i style="background:#72d9ff"></i>Water</span><span><i style="background:#81edb9"></i>Glucose</span><span><i style="background:#d9a7ff"></i>Urea</span><span><i style="background:#f9c875"></i>Ions / urine flow (organ view)</span></div><p id="kidneyText" class="sim-note"></p></div><div class="card lesson"><h3>2 · Blood glucose feedback</h3><div class="visual anatomy-stage" id="glucosePlot"></div><label class="sim-control">Model blood glucose: <strong id="glucoseVal"></strong><input id="glucoseRange" type="range" min="3" max="9" step=".5" value="7" oninput="updateLab('glucose')"></label><div class="sim-legend"><span><i style="background:#fbd978"></i>Glucose</span><span><i style="background:#7fe8ce"></i>Insulin</span><span><i style="background:#c7a7ff"></i>Glucagon</span></div><p id="glucoseText" class="sim-note"></p></div><div class="card lesson"><h3>3 · Thermoregulation</h3><div class="visual anatomy-stage" id="skinPlot"></div><label class="sim-control">Model body temperature: <strong id="tempVal"></strong><input id="tempRange" type="range" min="35" max="39" step=".5" value="38" oninput="updateLab('skin')"></label><p id="skinText" class="sim-note"></p></div><div class="card lesson"><h3>4 · Water balance (extension)</h3><div class="visual anatomy-stage" id="waterPlot"></div><label class="sim-control">Relative water intake: <strong id="waterVal"></strong><input id="waterRange" type="range" min="0" max="100" value="50" oninput="updateLab('water')"></label><p class="sim-note">Qualitative comparison of water intake, urine volume and concentration.</p></div><div class="card lesson"><h3>5 · Insulation and cooling</h3><div class="visual anatomy-stage" id="coolPlot"></div><label class="sim-control">Insulation layers: <strong id="coolVal"></strong><input id="coolRange" type="range" min="0" max="5" value="2" oninput="updateLab('cool')"></label><p id="coolText" class="formula"></p><p class="tiny muted">Illustrative exponential cooling model at 20°C room temperature, starting at 80°C. Not experimental data.</p></div></div>`;
  kidneyExplain(simKidney);
  updateLab();
  syncSimMotion();
}
function updateLab(only) {
  let $ = (id) => document.getElementById(id);
  if (!only || only === "glucose") {
    let g = +$("glucoseRange").value;
    $("glucoseVal").textContent = g + " mmol/dm³";
    simStage("glucosePlot", anatomyGlucose(g), "Hormones travel in the bloodstream to the liver");
    $("glucoseText").textContent =
      g > 5.5
        ? "Insulin secretion increases; glucose uptake and glycogen storage lower the concentration."
        : g < 4.5
          ? "Glucagon secretion increases; liver glycogen breaks down to release glucose."
          : "Near the model set point; no major correction.";
  }
  if (!only || only === "skin") {
    let t = +$("tempRange").value;
    $("tempVal").textContent = t.toFixed(1) + "°C";
    simStage(
      "skinPlot",
      anatomySkin(t),
      "Skin cross-section · arterioles regulate blood flow to capillaries",
    );
    $("skinText").textContent =
      t > 37
        ? "Arterioles dilate, increasing surface blood flow. Sweat evaporates, transferring thermal energy from the skin."
        : t < 37
          ? "Arterioles constrict; surface blood flow and sweating decrease. Shivering increases respiration and heat production."
          : "Near 37°C: no major corrective response in this simplified model.";
  }
  if (!only || only === "water") {
    let w = +$("waterRange").value;
    $("waterVal").textContent = w + " / 100";
    simStage("waterPlot", anatomyWater(w), "Qualitative water-balance model");
  }
  if (!only || only === "cool") {
    let c = +$("coolRange").value;
    $("coolVal").textContent = c;
    simStage(
      "coolPlot",
      anatomyCooling(c),
      "Simulated cooling · more insulation slows thermal energy transfer",
    );
    let end = 20 + 60 * Math.exp(-10 / (4 + c * 3));
    $("coolText").textContent = `After 10 min: ${end.toFixed(1)}°C · decrease ${(80 - end).toFixed(1)}°C`;
  }
}

function calculate() {
  app.innerHTML = `<div class="eyebrow">Calculate · show your working</div><h1>Calculation practice</h1><p class="muted">Original model data for Paper 4 & Paper 6 skills. Check your answer and reveal every step.</p>${CALCS.map((c, i) => `<div class="card lesson"><div class="eyebrow">${i + 1} · ${data.calculated[i] ? "✓ Correct" : "Calculation"}</div><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p><label class="tiny muted" for="calc${i}">Answer / ${esc(c[3])}</label><div class="row"><input id="calc${i}" class="input grow" inputmode="decimal" placeholder="Numerical answer" onkeydown="if(event.key==='Enter')checkCalc(${i})"><button class="primary" onclick="checkCalc(${i})">Check</button></div><div id="cf${i}" class="calc-feedback" aria-live="polite"></div><details class="worked-details"><summary>Show working</summary><ol>${c[4].map((x) => `<li>${esc(x)}</li>`).join("")}</ol><p class="formula">${c[2]} ${esc(c[3])}</p></details></div>`).join("")}`;
}
function checkCalc(i) {
  let input = document.querySelector("#calc" + i).value.trim(),
    n = Number(input),
    c = CALCS[i],
    ok = input !== "" && Number.isFinite(n) && Math.abs(n - c[2]) <= Math.max(1e-10, Math.abs(c[2]) * 0.005);
  if (ok) data.calculated[i] = true;
  store();
  document.querySelector("#cf" + i).innerHTML =
    `<div class="feedback ${ok ? "" : "bad"}"><b>${ok ? "✓ Correct!" : "Not quite"}</b><p>${ok ? esc(c[2] + " " + c[3]) : "Try again, or open Show working."}</p></div>`;
}
function examMax(e) {
  return e[5] || e[2].length;
}
function examScore(i) {
  return Math.min(examMax(EXAMS[i]), Object.values(data.examMarks[i] || {}).filter(Boolean).length);
}
let examFilter = "all";
function exam() {
  let ids = EXAMS.map((_, i) => i).filter(
    (i) => examFilter === "all" || (examFilter === "refs" ? i >= 10 : i < 10),
  );
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original practice plus the eight question cards based on your supplied Cambridge references and marking points. References are supplied, not independently verified. Self-mark up to the stated maximum.</p><div class="row"><label class="grow">Question bank<select aria-label="Filter exam questions" onchange="examFilter=this.value;exam()"><option value="all" ${examFilter === "all" ? "selected" : ""}>All ${EXAMS.length} questions</option><option value="refs" ${examFilter === "refs" ? "selected" : ""}>Referenced questions (8)</option><option value="original" ${examFilter === "original" ? "selected" : ""}>Original practice (10)</option></select></label></div><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>Urea is produced in the liver and excreted by the kidneys.</li><li>Arterioles, not capillaries, constrict or dilate.</li><li>Arterioles constrict; hair erector muscles contract.</li><li>Skin receptors detect external temperature; hypothalamus detects blood temperature.</li></ol><p class="tiny muted">These reminders come from your supplied summary; the exact examiner reports have not been independently checked.</p></details>${ids
    .map((i) => {
      let e = EXAMS[i],
        max = examMax(e);
      return `<article class="card exam-card"><div class="row"><div class="eyebrow grow">Question ${i + 1} · ${e[4] ? "Referenced topic" : e[1].startsWith("Plan") ? "Paper 6 style" : "Paper 4 style"}</div><span class="marks">[${max} marks]</span></div><h3>${esc(e[0])}</h3>${e[4] ? `<p class="tiny muted pp-ref">${esc(e[4])}</p>` : ""}<p>${esc(e[1])}</p>${e[3] === "urinary" ? `<div class="visual">${anatomyUrinary(true)}</div>` : ""}<textarea class="exam-answer" aria-label="Answer to question ${i + 1}" rows="4" placeholder="Write your answer here…" oninput="data.examDrafts[${i}]=this.value;store()">${esc(data.examDrafts[i] || "")}</textarea><details class="worked-details"><summary>Reveal ${e[4] ? "supplied" : "suggested"} mark points</summary><p class="muted tiny">Tick each clearly expressed point. Maximum ${max} marks; additional valid points may be alternatives. This is a self-assessment aid.</p>${e[2].map((p, j) => `<label class="markpoint"><input type="checkbox" ${data.examMarks[i]?.[j] ? "checked" : ""} onchange="markExam(${i},${j},this.checked)"><span>${esc(p)}</span></label>`).join("")}${e[6] ? `<div class="exam-tip">${esc(e[6])}</div>` : ""}<div class="score" id="score${i}">${examScore(i)}/${max} marks</div></details></article>`;
    })
    .join("")}`;
}
function markExam(i, j, v) {
  (data.examMarks[i] ??= {})[j] = v;
  store();
  document.querySelector("#score" + i).textContent = examScore(i) + "/" + examMax(EXAMS[i]) + " marks";
}
function theme13(v) {
  document.body.classList.toggle("dark13", v);
  try {
    localStorage.setItem("biolab13-dark", String(v));
  } catch {}
  document.getElementById("dark13").checked = v;
}
function review13() {
  let rows = Q.filter((q) => data.records[q.id]?.correct === false);
  app.innerHTML = `<section class="card"><h1>Review mistakes</h1><p>${rows.length} questions to revisit</p><button class="primary" onclick="start('wrong',20)" ${rows.length ? "" : "disabled"}>Practice mistakes</button></section>${rows.map((q) => `<article class="card section"><h3>${esc(q.p)}</h3><details><summary>Show answer and explanation</summary><p>${esc(answer(q))}</p><p>${esc(q.e)}</p></details></article>`).join("")}`;
}
let mockState13 = null;
function mock13() {
  if (!mockState13) {
    app.innerHTML = `<section class="card"><h1>Chapter 13 mock test</h1><p>20 best-of-four questions. Answers and explanations appear after submission.</p><button class="primary" onclick="mockStart13()">Start mock</button></section>`;
    return;
  }
  let m = mockState13;
  if (m.finished) {
    let score = m.ids.filter((id, i) => Q[id].a === m.answers[i]).length;
    app.innerHTML = `<section class="card"><h1>${score}/${m.ids.length}</h1><p>Mock test result</p><button onclick="mockState13=null;mock13()">New mock</button></section>${m.ids.map((id, i) => `<article class="card section"><h3>${i + 1}. ${esc(Q[id].p)}</h3><p>${m.answers[i] === Q[id].a ? "Correct" : "Incorrect or skipped"} · ${esc(Q[id].opts[Q[id].a])}</p><p>${esc(Q[id].e)}</p></article>`).join("")}`;
    return;
  }
  let q = Q[m.ids[m.i]];
  app.innerHTML = `<section class="card"><p>Mock · ${m.i + 1}/${m.ids.length} · ${Object.keys(m.answers).length} answered</p><h2>${esc(q.p)}</h2><div class="options">${m.orders[m.i].map((j) => `<button class="option ${m.answers[m.i] === j ? "selected" : ""}" onclick="mockState13.answers[${m.i}]=${j};mock13()">${esc(q.opts[j])}</button>`).join("")}</div><div class="row"><button onclick="mockState13.i--;mock13()" ${m.i === 0 ? "disabled" : ""}>Previous</button><button onclick="mockState13.i++;mock13()" ${m.i === m.ids.length - 1 ? "disabled" : ""}>Next</button><button class="primary" onclick="if(confirm('Submit mock test?')){mockState13.finished=true;mock13()}">Submit</button></div></section><div class="grid section">${m.ids.map((id, i) => `<button onclick="mockState13.i=${i};mock13()">${i + 1}${m.answers[i] !== undefined ? " ✓" : ""}</button>`).join("")}</div>`;
}
function mockStart13() {
  let ids = shuffle(Q.filter((q) => q.kind === "mc" && q.opts.length === 4))
    .slice(0, 20)
    .map((q) => q.id);
  mockState13 = {
    started: Date.now(),
    ids,
    i: 0,
    answers: {},
    orders: ids.map((id) => shuffle(Q[id].opts.map((_, i) => i))),
    finished: false,
  };
  mock13();
}
const home13base = home;
home = function () {
  home13base();
  let el = document.createElement("section");
  el.className = "card section";
  el.innerHTML =
    '<h2>Exam readiness</h2><p class="muted">Test yourself without immediate feedback.</p><button class="primary" onclick="go(\'mock\')">20-question mock test</button>';
  app.querySelector(".hero").after(el);
};
function heroProgressMarkup52() {
  const total = Q.length,
    attempted = Q.filter((q) => data.records[q.id]).length,
    correct = Q.filter((q) => data.records[q.id]?.correct).length;
  const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
  const rings = [
    ["Coverage", pct(attempted, total), attempted + " / " + total + " attempted", "#3977b8", true],
    ["Mastery", pct(correct, total), correct + " / " + total + " correct", "#087f72", true],
    [
      "Accuracy",
      pct(correct, attempted),
      attempted ? correct + " / " + attempted + " correct" : "No answers yet",
      "#8055b5",
      attempted > 0,
    ],
  ];
  return `<div class="hero-progress-heading"><h2>Your chapter progress</h2><button class="small" onclick="report50()">Details</button></div><div class="hero-progress-rings">${rings.map(([label, value, detail, color, known]) => `<div class="hero-ring-item"><svg viewBox="0 0 110 110" role="img" aria-label="${label}: ${known ? value + " percent" : "not assessed"}; ${detail}"><circle class="ring-track" cx="55" cy="55" r="43" fill="none" stroke-width="10"/><circle class="ring-value" cx="55" cy="55" r="43" fill="none" stroke="${color}" stroke-width="10" pathLength="100" stroke-dasharray="${value} ${100 - value}" transform="rotate(-90 55 55)" ${value === 0 ? 'visibility="hidden"' : ""}/><text class="ring-number" x="55" y="56" text-anchor="middle" dominant-baseline="middle">${known ? value + "%" : "—"}</text></svg><span class="ring-title">${label}</span><span class="ring-detail">${detail}</span></div>`).join("")}</div><p class="hero-progress-note">Mastery = latest correct answers ÷ all questions. Accuracy = latest correct ÷ attempted.</p>`;
}

function report50() {
  nav("home");
  app.innerHTML = `<section class="hero"><div class="eyebrow">Learning analytics</div><h1>Student report</h1><p>Latest recorded results, not a predicted examination grade.</p><button onclick="window.print()">Print / Save PDF</button> <button onclick="go('home')">Back</button></section><div class="card">${topics
    .map((t, i) => {
      let qs = Q.filter((q) => q.t === i),
        a = qs.filter((q) => data.records[q.id]),
        c = a.filter((q) => data.records[q.id].correct).length;
      return `<h3>${esc(t)}</h3><p>Coverage: ${a.length}/${qs.length} · Accuracy: ${a.length ? Math.round((c / a.length) * 100) + "%" : "Not assessed"}</p><div class="bar"><i style="width:${(100 * a.length) / qs.length}%"></i></div><p>${!a.length ? "Start with theory and diagnostic practice." : c / a.length < 0.8 ? "Review this topic and retry mistakes." : "Continue retrieval and exam application."}</p><button onclick="start(${i},10)">Practise topic</button><hr>`;
    })
    .join("")}</div>`;
}
const storeHero52 = store;
store = function () {
  const result = storeHero52();
  const panel = document.getElementById("heroProgress52");
  if (panel) panel.innerHTML = heroProgressMarkup52();
  return result;
};
const RECEIVER =
  "https://script.google.com/macros/s/AKfycbwYF9QKQPMJIcWwJ5VP4GffX3mOFdTaIsZSgWQSNXR8KZ5QTVtyzRi7S0ZmABfcoqit/exec";
let account = null,
  syncTimer = 0,
  busy = false,
  dirty = false,
  lastSent = "",
  syncMessage = "Offline study · not connected";
function profileKey() {
  return account ? KEY + ".student." + account.id : KEY;
}
function syncStatus(msg) {
  syncMessage = msg;
  document.getElementById("cloudStatus").textContent = msg;
  document.getElementById("cloudButton").textContent = account ? "☁ " + account.id : "Connect";
}
function snapshot() {
  return {
    chapter: 13,
    attempted: Q.filter((q) => data.records[q.id]).length,
    correct: Q.filter((q) => data.records[q.id]?.correct).length,
    xp: data.xp,
    minutes: Math.round((data.activeSeconds8 || 0) / 6) / 10,
    events: (data.events8 || []).slice(0, 40),
  };
}
function scheduleSync() {
  if (!account) return;
  dirty = true;
  clearTimeout(syncTimer);
  syncStatus("Saved locally · awaiting sync");
  syncTimer = setTimeout(sendProgress, 1500);
}
async function sendProgress() {
  if (!account || busy) return;
  if (!navigator.onLine) {
    syncStatus("Offline · pending sync");
    return;
  }
  const who = account,
    snap = snapshot(),
    signature = JSON.stringify(snap);
  if (signature === lastSent && !dirty) return;
  busy = true;
  dirty = false;
  syncStatus("Synchronising…");
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(RECEIVER, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ ...snap, studentId: who.id, accessCode: who.code }),
      credentials: "omit",
      redirect: "follow",
      signal: controller.signal,
    });
    if (!response.ok) throw Error("HTTP");
    const result = await response.json();
    if (result.success !== true || Number(result.chapter) !== 13) throw Error("Rejected");
    if (result.trackingVersion !== 2) throw Error("Receiver upgrade required");
    const ack = new Set(result.accepted || []);
    data.events8 = (data.events8 || []).filter((e) => !ack.has(e.id));
    localStore7();
    if (data.events8.length) dirty = true;
    lastSent = signature;
    syncStatus("✓ Synced to Google Sheets");
  } catch (e) {
    dirty = true;
    syncStatus("Not confirmed · check code or connection");
  } finally {
    clearTimeout(timeout);
    busy = false;
    if (dirty && JSON.stringify(snapshot()) !== signature) scheduleSync();
  }
}
function openCloud() {
  closeSettings();
  document.getElementById("cloudDialog").showModal();
  document.getElementById("cloudForm").hidden = !!account;
  document.getElementById("cloudActions").hidden = !account;
  document.getElementById("cloudInfo").textContent = account
    ? "Connected profile: " + account.id
    : "Use the ID and private access code supplied by your teacher. When connected, BioLab sends progress to your teacher when you are online.";
}
function connectCloud(e) {
  e.preventDefault();
  if (busy || account) return;
  const id = document.getElementById("studentId").value.trim(),
    code = document.getElementById("studentCode").value.trim();
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || !code) return;
  account = { id, code };
  data = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey()));
    if (saved?.records && saved?.days) data = { ...fresh(), ...saved };
  } catch {}
  session = data.session;
  mockState13 = null;
  lastSent = "";
  document.getElementById("studentCode").value = "";
  document.getElementById("cloudDialog").close();
  go("home");
  store();
}
function disconnectCloud() {
  if (busy) {
    alert("Wait for the current submission to finish.");
    return;
  }
  if (!confirm("Disconnect this student? Local progress is retained on this device.")) return;
  clearTimeout(syncTimer);
  account = null;
  mockState13 = null;
  dirty = false;
  lastSent = "";
  data = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.records && saved?.days) data = { ...fresh(), ...saved };
  } catch {}
  session = data.session;
  document.getElementById("studentId").value = "";
  document.getElementById("cloudDialog").close();
  syncStatus("Offline study · not connected");
  go("home");
  store();
}
const localStore7 = store;
store = function () {
  localStore7();
  if (account) scheduleSync();
};
window.addEventListener("online", () => {
  if (account) scheduleSync();
});
window.addEventListener("offline", () => {
  if (account) syncStatus("Offline · pending sync");
});

function event8(kind, fields) {
  if (!account) return;
  const id =
    globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  (data.events8 ??= []).push({ id, kind, ...fields });
  store();
}
const check8 = check;
check = function (skip = false) {
  const q = current(),
    before = data.records[q.id]?.attempts || 0;
  check8(skip);
  const r = data.records[q.id];
  if (!skip && r && r.attempts > before)
    event8("attempt", {
      question: String(q.id),
      topic: topics[q.t].replace(/[^A-Za-z0-9 &(),/–-]/g, " "),
      correct: r.correct,
      attempt: r.attempts,
    });
};
const mark8 = markExam;
markExam = function (i, j, v) {
  mark8(i, j, v);
  event8("exam", { question: String(i), score: examScore(i), total: examMax(EXAMS[i]) });
};
const mock8 = mock13;
mock13 = function () {
  const m = mockState13;
  if (m?.finished && !m.logged8) {
    m.logged8 = true;
    event8("mock", {
      score: m.ids.filter((id, i) => Q[id].a === m.answers[i]).length,
      total: m.ids.length,
      duration: Math.round((Date.now() - m.started) / 6000) / 10,
    });
  }
  mock8();
};
let activity8 = Date.now(),
  tick8 = Date.now();
["pointerdown", "keydown", "touchstart", "scroll"].forEach((n) =>
  window.addEventListener(n, () => (activity8 = Date.now()), { passive: true }),
);
setInterval(() => {
  const now = Date.now(),
    elapsed = Math.min(10, (now - tick8) / 1000);
  tick8 = now;
  if (account && !document.hidden && now - activity8 < 60000) {
    data.activeSeconds8 = (data.activeSeconds8 || 0) + elapsed;
    store();
  }
}, 10000);

try {
  theme13(localStorage.getItem("biolab13-dark") === "true");
} catch {}
applyFonts();
store();
go("home");

// Chapter 13 uses a separate connection dialog and reading mode.
document.getElementById("cloudButton").addEventListener("click", openCloud);
document.getElementById("cloudForm").addEventListener("submit", connectCloud);
document.querySelector('[data-action="sendProgress"]').addEventListener("click", sendProgress);
document.querySelector('[data-action="disconnectCloud"]').addEventListener("click", disconnectCloud);
document.getElementById("dark13").addEventListener("change", function () {
  theme13(this.checked);
});
