const app = document.querySelector("#app"),
  KEY = "biolab.ch11.v4",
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
    localStorage.setItem(KEY, JSON.stringify(data));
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
  let b = new Blob([JSON.stringify({ chapter: 11, data, fonts }, null, 2)], { type: "application/json" }),
    u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch11-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
async function importData(el) {
  try {
    let f = el.files[0];
    if (!f) return;
    let x = JSON.parse(await f.text());
    if (
      x.chapter !== 11 ||
      !x.data?.records ||
      !x.data?.days ||
      !Number.isFinite(x.data.xp) ||
      x.data.session?.ids?.some((i) => !Q[i])
    )
      throw Error("Invalid Chapter 11 backup");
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
    alert("Could not import this Chapter 11 backup.");
  } finally {
    el.value = "";
  }
}
function resetProgress() {
  if (confirm("Reset all Chapter 11 study progress? Font preferences will be kept.")) {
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
  nav(v);
  (({ home, lab, learn, calculate, exam, feed: render, notes })[v] || home)();
}
function resumePractice() {
  if (session && !session.finished) go("feed");
  else start("all", 10);
}
function home() {
  let done = Q.filter((q) => data.records[q.id]).length,
    master = Q.filter((q) => data.records[q.id]?.correct).length,
    today = Object.keys(data.days[day()] || {}).length;
  app.innerHTML = `<section class="hero"><div class="eyebrow">Cambridge 0610 · Core & Extended</div><h1>Respiration &<br><span style="color:var(--mint)">gas exchange.</span></h1><p class="muted">Chapter 11 · Learn biology one card at a time. Interactive diagrams, quick challenges and exam-style practice.</p><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
    [
      "learn",
      "▣",
      "Learn",
      "Theory cards + checkpoints",
      Object.keys(data.learned).length + "/" + LESSONS.length + " studied",
    ],
    ["feed", "▤", "Practice", "Mixed question types", done + " attempted"],
    ["lab", "⚗", "Explore", "Interactive biology models", "5 activities + diagrams"],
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="start('wrong',20)">Review</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on the Chapter 11 revision content and supplied keyword guide. The May/June 2026 Paper 61 Q2 reference is checked against the uploaded paper and mark scheme. Other questions are original practice. Online diagrams credited in the gallery; simulations are illustrative.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted">${saveOK ? "Progress is saved in this browser." : "Browser storage unavailable. Export a backup."} · Level ${1 + Math.floor(data.xp / 100)}</p>`;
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
      : q.kind === "mc"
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
const diagramSources = {
  lungs: [
    "Human respiratory system",
    "../images/chapter11/Human_respiratory_system-NIH.PNG",
    "https://commons.wikimedia.org/wiki/File:Human_respiratory_system-NIH.PNG",
    "NIH / NHLBI · public domain",
  ],
  alveoli: [
    "Gas exchange in alveoli",
    "../images/chapter11/Alveoli.svg",
    "https://commons.wikimedia.org/wiki/File:Alveoli.svg",
    "Helix84 · CC BY-SA 3.0",
  ],
  inspiration: [
    "Inhalation",
    "../images/chapter11/Inhalation_diagram.svg",
    "https://commons.wikimedia.org/wiki/File:Inhalation_diagram.svg",
    "LadyofHats · public domain",
  ],
  expiration: [
    "Exhalation",
    "../images/chapter11/Expiration_diagram.svg",
    "https://commons.wikimedia.org/wiki/File:Expiration_diagram.svg",
    "LadyofHats · public domain",
  ],
};
const SVG = (body, w = 600, h = 300) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
const T = (x, y, t, c = "#43546b", size = 15) =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle">${esc(t)}</text>`;
function flow(items) {
  return `<div class="model-line">${items.map((v, i) => `${i ? "<b>→</b>" : ""}<span>${esc(v)}</span>`).join("")}</div>`;
}
function sourceDiagram(k) {
  let [name, url, page, credit] = diagramSources[k];
  return `<figure class="visual online-diagram"><img src="${url}" alt="${esc(name)}" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div hidden>${k === "lungs" ? lungModel(false) : k === "alveoli" ? alveolusModel(50) : lungModel(k === "inspiration")}<p class="tiny muted">Image could not load. Original schematic fallback shown.</p></div><figcaption><b>${esc(name)}</b> · ${esc(credit)}. <a href="${page}" target="_blank" rel="noopener">Original source</a>${k === "alveoli" ? ' · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">Licence</a>' : ""}</figcaption></figure>`;
}
function visual(v) {
  if (diagramSources[v]) return sourceDiagram(v);
  let m = {
    energy: ["Nutrients", "Respiration in cells", "Energy for metabolism"],
    aerobic: ["Glucose + oxygen", "Carbon dioxide + water", "Energy released"],
    muscle: ["Glucose", "Lactic acid", "Less energy released"],
    debt: ["Vigorous exercise", "Anaerobic respiration", "Lactic acid accumulates", "Recovery uses oxygen"],
    yeast: ["Glucose + yeast", "Ethanol + carbon dioxide", "Collect gas over time"],
  };
  if (m[v]) return `<div class="visual">${flow(m[v])}</div>`;
  if (v === "temperature") return `<div class="visual">${yeastModel(35)}</div>`;
  if (v === "air") return `<div class="visual">${airTable()}</div>`;
  return "";
}
function airTable() {
  return `<table class="reading-table"><thead><tr><th>Gas</th><th>Inspired</th><th>Expired</th></tr></thead><tbody><tr><td>Oxygen</td><td>21%</td><td>16%</td></tr><tr><td>Carbon dioxide</td><td>0.04%</td><td>4%</td></tr><tr><td>Water vapour</td><td>Variable</td><td>Usually higher</td></tr></tbody></table>`;
}
function dots(path, color, n = 8, d = 4) {
  return Array.from(
    { length: n },
    (_, i) =>
      `<circle r="4" fill="${color}"><animateMotion path="${path}" dur="${d / speed}s" begin="-${(i * d) / n / speed}s" repeatCount="indefinite"/></circle>`,
  ).join("");
}
let speed = 1,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
function lungModel(inhale) {
  let w = inhale ? 98 : 76,
    h = inhale ? 104 : 87,
    y = inhale ? 175 : 165;
  return SVG(
    `<rect width="600" height="300" rx="15" fill="#193846"/><path d="M300 43C170 5 94 99 106 243H494C506 99 430 5 300 43" fill="none" stroke="#d3e2df" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${inhale ? 115 : 132} ${100 + i * 27}Q180 ${75 + i * 27} 282 ${103 + i * 27} M318 ${103 + i * 27}Q420 ${75 + i * 27} ${inhale ? 485 : 468} ${100 + i * 27}" stroke="#f1d4b6" stroke-width="5" fill="none" opacity=".55"/>`).join("")}<ellipse cx="205" cy="${y}" rx="${w}" ry="${h - 20}" fill="#d98c94"/><ellipse cx="395" cy="${y}" rx="${w}" ry="${h - 20}" fill="#d98c94"/><path d="M300 22V94L205 151M300 94L395 151" fill="none" stroke="#9bd3d9" stroke-width="16" stroke-linejoin="round"/>${[205, 395].map((x) => `<path d="M${x} 150l-45 53m45 -53l40 50m-40 -50v69" stroke="#9bd3d9" stroke-width="6" fill="none"/>`).join("")}<path d="${inhale ? "M108 252Q300 268 492 252" : "M125 244Q300 155 475 244"}" stroke="#ffbb85" stroke-width="10" fill="none"/>${dots(inhale ? "M300 10V94L205 151" : "M205 151L300 94V10", "#75e6ff", 7, 2)}${dots(inhale ? "M300 10V94L395 151" : "M395 151L300 94V10", "#75e6ff", 7, 2.3)}${T(300, 289, inhale ? "Diaphragm contracts and flattens" : "Diaphragm relaxes and domes", "#ffe2bd")}${T(300, 17, inhale ? "Air in ↓" : "Air out ↑", "#d3f9ff", 13)}${T(62, 151, inhale ? "Ribs out" : "Ribs in", "#fff", 13)}${T(539, 151, inhale ? "Volume ↑" : "Volume ↓", "#fff", 13)}`,
  );
}
function alveolusModel(v) {
  let n = Math.max(2, Math.round(v / 8));
  return SVG(
    `<rect width="600" height="300" rx="15" fill="#193846"/><path d="M275 18V57C180 70 145 159 197 204C250 250 353 250 405 204C457 159 420 70 325 57V18" fill="#c7e4ec" stroke="#8bb5c2" stroke-width="5"/><path d="M145 90C66 213 180 267 300 267S535 213 455 90" fill="none" stroke="#768fc4" stroke-width="29"/><path d="M300 267C420 267 535 213 455 90" fill="none" stroke="#d66f76" stroke-width="29"/>${dots("M145 90C66 213 180 267 300 267S535 213 455 90", "#ffb5ac", 10, 6)}${dots("M260 125L175 217", "#51baff", n, 2)}${dots("M340 232L320 125", "#eaa34d", n, 2.4)}${T(300, 98, "Alveolar air", "#193846", 17)}${T(207, 153, "O₂ → blood", "#14548b", 14)}${T(355, 168, "CO₂ → air", "#945018", 14)}${T(91, 62, "Blood in", "#c8dbff", 15)}${T(504, 62, "Blood out", "#ffc9c9", 15)}${T(300, 293, "Capillary · short diffusion distance", "#fff", 13)}`,
  );
}
function yeastRate(t) {
  return t >= 65 ? 0 : Math.max(0, 5 * Math.exp(-Math.pow((t - 36) / (t < 36 ? 17 : 10), 2)));
}
function yeastModel(t) {
  let r = yeastRate(t),
    pts = Array.from({ length: 61 }, (_, i) => `${320 + i * 4},${240 - yeastRate(i + 5) * 35}`).join(" ");
  return SVG(
    `<rect width="600" height="300" rx="15" fill="#edf6fa"/><rect x="15" y="93" width="248" height="157" rx="8" fill="#b5deed" stroke="#639fb3"/><path d="M80 45V205Q80 228 106 228H153Q180 228 180 205V45Z" fill="#fff9" stroke="#7399a5" stroke-width="3"/><path d="M85 128H175V205Q175 223 151 223H108Q85 223 85 205Z" fill="#d6b56f"/><rect x="77" y="42" width="106" height="14" rx="3" fill="#667e8a"/><path d="M130 42V20H237V55" fill="none" stroke="#506a79" stroke-width="6"/><rect x="219" y="55" width="40" height="88" fill="#fff" stroke="#506a79" stroke-width="2"/><path d="M219 ${134 - r * 11}H259" stroke="#526e80" stroke-width="5"/>${r > 0.03 ? dots("M130 205V65", "#fff5db", Math.max(1, Math.round(r * 2)), 4) : ""}${T(130, 272, "Water bath " + t + "°C")}${T(130, 290, "Yeast + glucose", "#43546b", 13)}<path d="M320 55V240H565" stroke="#43546b" stroke-width="2" fill="none"/><polyline points="${pts}" stroke="#087f72" stroke-width="3" fill="none"/><circle cx="${320 + (t - 5) * 4}" cy="${240 - r * 35}" r="6" fill="#b84060"/>${T(440, 37, "Illustrative rate / cm³ min⁻¹")}${T(440, 278, "Temperature / °C")}${T(320, 258, "5", "#43546b", 11)}${T(560, 258, "65", "#43546b", 11)}${T(305, 241, "0", "#43546b", 11)}${T(305, 68, "5", "#43546b", 11)}`,
  );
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
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;learn(learningPool()[0])"><option value="all">All sections</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div><div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: ${esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="markLesson();${pos === pool.length - 1 ? "go('home')" : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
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
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · interactive physiology studio</div><h1>See biology in motion.</h1><p class="muted">Original animated teaching models plus externally sourced anatomy illustrations. Models are qualitative or illustrative, not clinical predictions or measured results.</p><div class="row sim-toolbar"><button id="simPause" onclick="paused=!paused;syncSim()">Pause animations</button><label class="grow">Animation speed<select onchange="speed=Number(this.value);updateLab()"><option value=".5" ${speed === 0.5 ? "selected" : ""}>0.5×</option><option value="1" ${speed === 1 ? "selected" : ""}>1×</option><option value="2" ${speed === 2 ? "selected" : ""}>2×</option></select></label></div><div class="card lesson"><h3>1 · Ventilation mechanics</h3><div class="row"><button onclick="document.getElementById('breath').value='in';updateLab()">Inspiration</button><button onclick="document.getElementById('breath').value='out';updateLab()">Expiration</button><select id="breath" aria-label="Breathing phase" onchange="updateLab()"><option value="in">Inspiration</option><option value="out">Expiration</option></select></div><div id="breathPlot" class="visual anatomy-stage"></div><p id="breathText" class="sim-note"></p></div><div class="card lesson"><h3>2 · Alveolar gas exchange</h3><div id="alveoliPlot" class="visual anatomy-stage"></div><label class="sim-control">Relative concentration gradient: <strong id="gradVal"></strong><input id="grad" type="range" min="10" max="100" value="55" oninput="updateLab()"></label><p class="sim-note">A steeper gradient increases diffusion rate, other factors held constant. Blue particles represent oxygen and gold represents carbon dioxide.</p></div><div class="card lesson"><h3>3 · Yeast respiration and temperature</h3><div id="yeastPlot" class="visual"></div><label class="sim-control">Water bath temperature: <strong id="tempVal"></strong><input id="temp" type="range" min="5" max="65" value="35" oninput="updateLab()"></label><p id="yeastText" class="formula"></p><div class="row"><button onclick="recordYeast()">Record model result</button><button onclick="labRows=[];updateRows()">Clear table</button></div><div class="table-scroll" id="yeastRows"></div><p class="tiny muted">Invented model values, not experimental data. Optimum is illustrative, not universal for all yeast strains.</p></div><div class="card lesson"><h3>4 · Exercise and recovery</h3><label class="sim-control">Relative exercise intensity: <strong id="exVal"></strong><input id="exercise" type="range" min="0" max="100" value="20" oninput="updateLab()"></label><div id="exercisePlot" class="visual"></div><p id="exText" class="sim-note"></p><p class="tiny muted">Illustrative model, not an individual health prediction.</p></div><div class="card lesson"><h3>5 · Inspired and expired air</h3>${airTable()}<p class="sim-note">More carbon dioxide in expired air causes limewater to turn cloudy more quickly under comparable conditions.</p></div><section class="section"><h2>Online diagram atlas</h2><p class="muted">Original illustrations from NIH/NHLBI and Wikimedia Commons. Select the source link to view the full-size original. Internet access is required for the online images.</p><div class="diagram-gallery">${Object.keys(diagramSources).map(sourceDiagram).join("")}</div></section></div>`;
  updateLab();
}
let labRows = [];
function recordYeast() {
  let t = +document.getElementById("temp").value;
  labRows.push([t, yeastRate(t).toFixed(2), (yeastRate(t) * 5).toFixed(2)]);
  updateRows();
}
function updateRows() {
  document.getElementById("yeastRows").innerHTML =
    `<table><thead><tr><th>Temperature / °C</th><th>Model rate / cm³ min⁻¹</th><th>5-min volume / cm³</th></tr></thead><tbody>${labRows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function syncSim() {
  document.querySelectorAll(".sim-lab svg").forEach((s) => {
    try {
      paused ? s.pauseAnimations() : s.unpauseAnimations();
    } catch {}
  });
  let b = document.getElementById("simPause");
  if (b) b.textContent = paused ? "▶ Resume animations" : "Ⅱ Pause animations";
}
function updateLab() {
  let $ = (id) => document.getElementById(id),
    i = $("breath").value === "in",
    g = +$("grad").value,
    t = +$("temp").value,
    e = +$("exercise").value;
  $("breathPlot").innerHTML = lungModel(i);
  $("breathText").textContent = i
    ? "External intercostal muscles and diaphragm contract → volume increases → pressure falls → air enters."
    : "External intercostal muscles and diaphragm relax → volume decreases → pressure rises → air leaves.";
  $("gradVal").textContent = g + " / 100";
  $("alveoliPlot").innerHTML = alveolusModel(g);
  $("tempVal").textContent = t + "°C";
  $("yeastPlot").innerHTML = yeastModel(t);
  $("yeastText").textContent = "Model rate: " + yeastRate(t).toFixed(2) + " cm³/min";
  $("exVal").textContent = e + " / 100";
  let b = 12 + Math.round(e * 0.32);
  $("exercisePlot").innerHTML = SVG(
    `<rect width="600" height="170" rx="12" fill="#eaf5f1"/>${T(300, 32, "Relative ventilation model", "#087f72", 18)}<path d="M25 95${Array.from({ length: 6 }, (_, j) => `q${45 - e * 0.12} ${-(20 + e * 0.36)} ${90 - e * 0.24} 0`).join("")}" stroke="#087f72" stroke-width="4" fill="none"/>${T(300, 145, b + " breaths/min (illustrative)", "#43546b", 17)}`,
    600,
    170,
  );
  $("exText").textContent =
    e > 70
      ? "Higher energy demand; anaerobic respiration may contribute when oxygen supply cannot meet demand. During recovery extra oxygen helps remove accumulated lactic acid."
      : "Higher activity increases respiration and carbon dioxide production, increasing breathing rate and depth.";
  updateRows();
  syncSim();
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
    (i) => examFilter === "all" || (examFilter === "refs" ? Boolean(EXAMS[i][4]) : !EXAMS[i][4]),
  );
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original structured practice and one verified 2026 past-paper planning question. Write answers, reveal marking points, and self-mark.</p><label>Question bank<select onchange="examFilter=this.value;exam()"><option value="all" ${examFilter === "all" ? "selected" : ""}>All ${EXAMS.length}</option><option value="refs" ${examFilter === "refs" ? "selected" : ""}>Verified past paper (1)</option><option value="original" ${examFilter === "original" ? "selected" : ""}>Original practice (${EXAMS.length - 1})</option></select></label><details class="card lesson"><summary>Examiner traps</summary><ol><li>Respiration releases energy, not creates it.</li><li>Gas exchange is diffusion, not respiration or breathing.</li><li>Explain ventilation in order: muscles, volume, pressure, airflow.</li><li>State which variables are controlled and how.</li></ol></details>${ids
    .map((i) => {
      let e = EXAMS[i],
        max = examMax(e);
      return `<article class="card exam-card"><div class="row"><div class="eyebrow grow">Question ${i + 1} · ${e[4] ? "Verified past paper" : e[1].startsWith("Plan") ? "Paper 6 style" : "Paper 4 style"}</div><span class="marks">[${max} marks]</span></div><h3>${esc(e[0])}</h3>${e[4] ? `<p class="tiny muted pp-ref">${esc(e[4])}</p>` : ""}<p>${esc(e[1])}</p><textarea class="exam-answer" aria-label="Answer to question ${i + 1}" rows="4" placeholder="Write your answer here…" oninput="data.examDrafts[${i}]=this.value;store()">${esc(data.examDrafts[i] || "")}</textarea><details class="worked-details"><summary>Reveal ${e[4] ? "verified (paraphrased)" : "suggested"} mark points</summary><p class="tiny muted">Tick each distinct valid point. Maximum ${max} marks.</p>${e[2].map((p, j) => `<label class="markpoint"><input type="checkbox" ${data.examMarks[i]?.[j] ? "checked" : ""} onchange="markExam(${i},${j},this.checked)"><span>${esc(p)}</span></label>`).join("")}${e[6] ? `<div class="exam-tip">${esc(e[6])}</div>` : ""}<div class="score" id="score${i}">${examScore(i)}/${max} marks</div>${e[3] ? visual(e[3]) : ""}</details></article>`;
    })
    .join("")}`;
}
function markExam(i, j, v) {
  (data.examMarks[i] ??= {})[j] = v;
  store();
  document.querySelector("#score" + i).textContent = examScore(i) + "/" + examMax(EXAMS[i]) + " marks";
}

applyFonts();
store();
go("home");
