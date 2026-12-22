const app = document.querySelector("#app"),
  KEY = "biolab.ch12.v42",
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
  lessonMistakes: {},
  practiceMistakes: {},
  choiceHistory53: {},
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
}; // Choice order is independent of original answer IDs. Persist only the last displayed order.
function freshChoiceOrder53(key, opts) {
  const indices = opts.map((_, i) => i);
  if (
    !data.choiceHistory53 ||
    typeof data.choiceHistory53 !== "object" ||
    Array.isArray(data.choiceHistory53)
  )
    data.choiceHistory53 = {};
  const previous = data.choiceHistory53[key];
  let order = shuffle(indices);
  // For 3+ choices avoid repeating the entire prior layout; for binary questions
  // keep independent random draws, so True/False answers cannot be predicted by alternation.
  if (indices.length > 2 && Array.isArray(previous) && previous.length === order.length) {
    while (order.every((v, i) => v === previous[i])) order = shuffle(indices);
  }
  data.choiceHistory53[key] = order.slice();
  return order;
}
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
  renderHapticSettings();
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
  let b = new Blob([JSON.stringify({ chapter: 12, version: 42, data, fonts }, null, 2)], {
      type: "application/json",
    }),
    u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch12-v42-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
async function importData(el) {
  try {
    let f = el.files[0];
    if (!f) return;
    let x = JSON.parse(await f.text());
    if (
      x.chapter !== 12 ||
      x.version !== 42 ||
      !x.data?.records ||
      !x.data?.days ||
      !Number.isFinite(x.data.xp) ||
      x.data.session?.ids?.some((i) => !Q[i])
    )
      throw Error("Invalid Chapter 12 backup");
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
    alert("Could not import this Chapter 12 backup.");
  } finally {
    el.value = "";
  }
}
function resetProgress() {
  if (confirm("Reset all Chapter 12 study progress? Font preferences will be kept.")) {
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
  (({ home, lab, learn, calculate, exam, feed: render, notes, review })[v] || home)();
}
function resumePractice() {
  if (session && !session.finished) go("feed");
  else start("all", 10);
}
function home() {
  let done = Q.filter((q) => data.records[q.id]).length,
    master = Q.filter((q) => data.records[q.id]?.correct).length,
    today = Object.keys(data.days[day()] || {}).length;
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core & Extended</div><h1>Coordination &<br><span style="color:var(--mint)">response.</span></h1><p class="muted">Chapter 12 · Learn biology one card at a time. Interactive diagrams, quick challenges and exam-style practice.</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 12 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
    [
      "learn",
      "▣",
      "Learn",
      "Theory cards + checkpoints",
      Object.keys(data.learned).length + "/" + LESSONS.length + " studied",
    ],
    ["feed", "▤", "Practice", "Nine question formats", done + " attempted"],
    ["lab", "⚗", "Explore", "Interactive biology models", "6 activities"],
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="go('review')">Review Practice & Learn</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on the Chapter 12 coursebook summary (printed pp. 236–254). Original questions, shaded animated models, textbook image crops and illustrative data; not official Cambridge questions.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted">${saveOK ? "Progress is saved in this browser." : "Browser storage unavailable. Export a backup."} · Level ${1 + Math.floor(data.xp / 100)}</p>`;
}
function start(t, n) {
  let pool = Q.filter(
    (q) =>
      t === "all" ||
      (t === "wrong"
        ? !!data.practiceMistakes[q.id] || data.records[q.id]?.correct === false
        : typeof t === "string" && t.startsWith("kind:")
          ? q.kind === t.slice(5)
          : q.t === t),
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
  let ids = [];
  if (t === "all" && n >= 9) {
    for (let k of shuffle(Object.keys(KIND_NAMES))) {
      let pick = [...wrong, ...unseen, ...rest].find((q) => q.kind === k);
      if (pick) ids.push(pick);
    }
  } else {
    ids = [...wrong.slice(0, Math.ceil(n * 0.4)), ...unseen.slice(0, Math.ceil(n * 0.6))];
  }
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
        : ["match", "drag"].includes(q.kind)
          ? q.opts.map(() => null)
          : null;
  session.order = ["mc", "tf", "label", "multi"].includes(q.kind)
    ? freshChoiceOrder53("q" + q.id, q.opts)
    : ["match", "drag", "hot"].includes(q.kind)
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
    haptic("tap");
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
    haptic("tap");
    [a[i], a[j]] = [a[j], a[i]];
    store();
    render(false);
  }
}
function matchSelect(i, v) {
  haptic("tap");
  session.sel[i] = v === "" ? null : +v;
  store();
}
function input(v) {
  session.sel = v;
  store();
}
function valid(q) {
  let s = session.sel;
  return ["match", "drag"].includes(q.kind)
    ? s.every((x) => x !== null)
    : q.kind === "multi"
      ? s.length > 0
      : q.kind === "order"
        ? true
        : s !== null && String(s).trim() !== "";
}
function grade(q, s) {
  if (["match", "drag"].includes(q.kind)) return s.every((x, i) => x === i);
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
  if (q.kind === "hot") return "Hotspot " + String.fromCharCode(65 + q.a) + " · " + q.opts[q.a];
  if (["match", "drag"].includes(q.kind)) return q.opts.map((x) => x.join(" → ")).join("; ");
  if (q.kind === "num") return `${q.a} ${q.unit}`;
  if (q.kind === "text") return q.a[0];
  if (Array.isArray(q.a)) return q.a.map((i) => q.opts[i]).join(q.kind === "order" ? " → " : ", ");
  return q.opts[q.a];
}
function check(skip = false) {
  if (session.checked) return;
  let q = current();
  if (!skip && !valid(q)) {
    haptic("wrong");
    alert("Please complete your answer first.");
    return;
  }
  let correct = !skip && grade(q, session.sel),
    points = 0;
  haptic(skip ? "tap" : correct ? "correct" : "wrong");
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
  if (!correct) {
    data.practiceMistakes[q.id] = {
      selected: session.sel,
      skip,
      attempts: (data.practiceMistakes[q.id]?.attempts || 0) + 1,
    };
  } else delete data.practiceMistakes[q.id];
  session.answers.push({ id: q.id, correct, skip, points });
  session.checked = true;
  store();
  render(false);
}
function next() {
  if (!session?.checked || session.finished) return;
  if (session.i === session.ids.length - 1) {
    haptic("complete");
    session.finished = true;
    store();
    results();
    window.scrollTo(0, 0);
  } else {
    haptic("tap");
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
  if (["mc", "tf", "label"].includes(q.kind))
    controls = `<div class="options">${session.order.map((i, j) => `<button ${disabled} class="option ${c ? (i === q.a ? "correct" : i === s ? "wrong" : "") : ""}" onclick="select(${i})"><span class="letter">${q.kind === "label" ? j + 1 : String.fromCharCode(65 + j)}</span>${esc(q.opts[i])}</button>`).join("")}</div>`;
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
  if (q.kind === "hot") controls = `<p class="tiny muted">Tap a lettered target on the diagram.</p>`;
  if (q.kind === "drag") controls = dragControls(q, s, c);
  let type = {
    mc: "MCQ · best of four",
    tf: "True / false",
    num: "Calculation",
    text: "Fill the blank",
    multi: "MSQ · select all correct answers",
    order: "Order the steps",
    match: "Matching",
    hot: "Diagram hotspot",
    label: "Label diagram",
    drag: "Drag and drop",
  }[q.kind];
  let r = session.answers.at(-1);
  app.innerHTML = `<div class="feed"><div class="feedtop"><span class="eyebrow">Study feed · ${session.i + 1}/${session.ids.length}</span><span class="tiny muted">Level ${1 + Math.floor(data.xp / 100)}</span></div><div class="bar"><i style="width:${(100 * (session.i + (c ? 1 : 0))) / session.ids.length}%"></i></div><article class="question-card ${animate ? "appear" : ""}"><div class="eyebrow">${topics[q.t]} · ${type}</div><h2>${esc(q.p)}</h2>${q.diagram ? quizDiagram(q, c, s) : q.photo ? bookImage(q.photo) : q.visual ? visual(q.visual) : ""}${controls}${!c ? `<div class="row" style="margin-top:15px"><button class="small" onclick="check(true)">Skip</button>${!["mc", "tf", "hot", "label"].includes(q.kind) ? '<button class="primary grow" onclick="check()">Check answer</button>' : '<span class="muted tiny">Tap an answer</span>'}</div>` : `<div class="feedback ${r.correct ? "" : "bad"}"><b>${r.correct ? "✓ Correct!" : r.skip ? "Skipped · learn the answer" : "Not quite — keep going"} ${r.points ? " · +" + r.points + " XP" : ""}</b><p class="answer">${esc(answer(q))}</p><p>${esc(q.e)}</p></div><button class="swipe" id="swipe" onclick="next()">${session.i === session.ids.length - 1 ? "Finish round" : "Next card"}</button>`}</article><p class="tiny muted" style="text-align:center">${c ? "Review the explanation before continuing." : "No timer. Think before you answer."}</p></div>`;
}
function results() {
  let a = session.answers,
    c = a.filter((x) => x.correct).length;
  app.innerHTML = `<div class="feed card"><div class="eyebrow">Round complete</div><h1 style="color:var(--mint)">${c}/${a.length}</h1><h3>${c === a.length ? "Excellent recall!" : "Every attempt helps you learn."}</h3><p>+${a.reduce((s, x) => s + x.points, 0)} XP this round. Take a break or review your errors.</p><div class="row"><button class="primary" onclick="start(session.t,session.n)">New round</button><button onclick="go('home')">Home</button></div><h2>Review</h2>${a.map((r) => `<div class="review"><span style="color:${r.correct ? "var(--mint)" : "var(--pink)"}">${r.correct ? "✓" : "○"}</span> ${esc(r.prompt || Q[r.id].p)}<p class="tiny muted">${esc(answer(Q[r.id]))} — ${esc(Q[r.id].e)}</p></div>`).join("")}</div>`;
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
const SVG = (b, w = 600, h = 280) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Simplified biology model">${b}</svg>`;
const T = (x, y, s, c = "#43546b", size = 14) =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle">${esc(s)}</text>`;
const line = (d, c = "#668092", w = 2) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x, y, w, h, c = "#d9f2e8") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" stroke="#8da9b4"/>`;
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
function flow(items) {
  return `<div class="flowline">${items.map((i, j) => `${j ? ' <span aria-hidden="true" style="background:transparent;border:0;padding:0">→</span> ' : ""}<span>${esc(i)}</span>`).join("")}</div>`;
}
let simPaused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  simSpeed = 1;
function pulse(d, color = "#ffdf78", n = 4, secs = 3, r = 5) {
  return Array.from(
    { length: n },
    (_, i) =>
      `<circle r="${r}" fill="${color}" stroke="#fff" stroke-width=".6"><animateMotion path="${d}" dur="${secs / simSpeed}s" begin="-${(i * secs) / n / simSpeed}s" repeatCount="indefinite"/></circle>`,
  ).join("");
}
let stageCount = 0;
function stage(b, h = 280) {
  let suffix = ++stageCount;
  return SVG(
    `<defs><linearGradient id="stagebg" x2="0" y2="1"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></linearGradient><linearGradient id="nerve" x2="0" y2="1"><stop stop-color="#f4d6a3"/><stop offset="1" stop-color="#a67846"/></linearGradient><radialGradient id="iris"><stop stop-color="#d1bd76"/><stop offset="1" stop-color="#486e63"/></radialGradient></defs><rect width="600" height="${h}" fill="url(#stagebg)"/>${b}`.replace(
      /(id="|url\(#)(stagebg|nerve|iris)(?="|\))/g,
      (_, prefix, id) => prefix + id + suffix,
    ),
    600,
    h,
  );
}
const W = (x, y, s, z = 14) => T(x, y, s, "#f2f7fa", z);
function nerveDiagram() {
  return stage(
    [
      ["Sensory neurone", 105, 60],
      ["Relay neurone", 330, 140],
      ["Motor neurone", 105, 220],
    ]
      .map(([n, x, y], i) => {
        let d = i === 1 ? "M130 140H450" : `M65 ${y}H530`;
        return (
          line(d, "#e5bb79", 8) +
          Array.from(
            { length: 5 },
            (_, j) => `<rect x="${175 + j * 55}" y="${y - 9}" width="40" height="18" rx="8" fill="#98c5c5"/>`,
          ).join("") +
          (i === 0
            ? line(`M105 ${y}V${y + 28}`, "#caa5d9", 4) +
              circle(105, y + 28, 13, "#caa5d9") +
              circle(105, y + 28, 5, "#715689")
            : circle(x, y, 17, "#caa5d9") + circle(x, y, 6, "#715689")) +
          W(300, y - 23, n) +
          pulse(d, "#f9df81", 3, 3, 3)
        );
      })
      .join(""),
    265,
  );
}
function cnsDiagram() {
  return stage(
    `<path d="M295 25C245 3 220 61 247 80Q260 103 287 90Q309 110 337 83Q370 40 328 25Z" fill="#ce9ab7" stroke="#edd2e2" stroke-width="2"/>${line("M300 91V255", "#c9a9d2", 17)}${[112, 142, 175, 209, 241].map((y) => line(`M300 ${y}Q200 ${y - 12} 120 ${y + 14} M300 ${y}Q400 ${y - 12} 480 ${y + 14}`, "#e6c083", 4)).join("")}${W(300, 18, "Brain")}${W(362, 130, "Spinal cord")}${W(111, 100, "Peripheral nerves")}${W(490, 100, "Peripheral nerves")}${W(300, 274, "Brain + spinal cord = CNS")}`,
    290,
  );
}
function reflexDiagram(active = true) {
  let d1 = "M85 95H210Q245 95 245 135",
    d2 = "M245 135Q245 165 285 165",
    d3 = "M285 165Q320 165 320 205H515";
  return stage(
    `<rect x="219" y="53" width="112" height="190" rx="40" fill="#725a83" stroke="#c6a8cf" stroke-width="3"/><path d="M35 62Q60 50 85 62V124H35Z" fill="#d9a58d"/><path d="M35 62Q60 50 85 62" stroke="#f1cbb2" stroke-width="5" fill="none"/>${line(d1, "#68c7ec", 7)}${line(d2, "#d8b0ff", 7)}${line(d3, "#f1bd70", 7)}${circle(85, 95, 10, "#e5ce8a")}${circle(245, 135, 8, "#c8b0ed")}${circle(285, 165, 8, "#c8b0ed")}<path d="M478 178Q516 160 550 178L570 210Q520 248 478 220Z" fill="#ca666e" stroke="#f0a0a5" stroke-width="2"/>${[190, 202, 214].map((y) => line(`M490 ${y}L548 ${y - 3}`, "#ed9c9c", 3)).join("")}${active ? pulse(d1 + "Q245 165 285 165Q320 165 320 205H515", "#fff0a5", 5, 4) : ""}${W(60, 40, "Skin receptor")}${W(158, 82, "Sensory neurone", 12)}${W(275, 47, "Spinal cord")}${W(275, 151, "Relay", 12)}${W(410, 195, "Motor neurone", 12)}${W(520, 260, "Muscle effector")}${W(300, 275, active ? "Impulse pathway → withdrawal" : "Ready · apply stimulus", 14)}`,
    290,
  );
}
function synapseDiagram(active = true) {
  let b = `<path d="M25 110H145Q170 110 170 65Q170 30 245 30Q280 30 280 135Q280 240 245 240Q170 240 170 200Q170 155 145 155H25Z" fill="#9e7cae" stroke="#e2c5e9" stroke-width="2"/><path d="M575 110H440Q418 110 418 65Q418 30 355 30Q320 30 320 135Q320 240 355 240Q418 240 418 200Q418 155 440 155H575Z" fill="#699baf" stroke="#c4e9f2" stroke-width="2"/>${[72, 130, 188].map((y) => circle(247, y, 17, "#d1afdd") + [0, 1, 2].map((i) => circle(240 + i * 7, y + (i % 2) * 6, 3, "#ffd978")).join("") + `<path d="M320 ${y - 8}h12v16h-12" fill="none" stroke="#7ff4cb" stroke-width="4"/>`).join("")}${active ? pulse("M30 132H245", "#ffeb93", 3, 2) + [72, 130, 188].map((y) => pulse(`M264 ${y}H320`, "#ffda78", 4, 1.6, 3)).join("") + pulse("M342 132H570", "#ffeb93", 3, 2) : ""}${W(140, 20, "First neurone")}${W(455, 20, "Second neurone")}${W(300, 266, "Synaptic gap")}${W(200, 257, "Vesicles", 12)}${W(395, 257, "Receptor proteins", 12)}`;
  return stage(b, 280);
}
function eyeDiagram() {
  return stage(
    `<ellipse cx="325" cy="139" rx="174" ry="115" fill="#e2d4c9" stroke="#f2e9de" stroke-width="6"/><path d="M160 80Q95 139 160 198" fill="#91c4d9" stroke="#d6f3fc" stroke-width="5"/><path d="M174 70L199 119M174 208L199 159" stroke="#668c72" stroke-width="14"/><ellipse cx="225" cy="139" rx="27" ry="56" fill="#9cd4e5" stroke="#d4f8ff" stroke-width="2"/><path d="M405 44Q527 139 405 235" stroke="#eaa16d" stroke-width="9" fill="none"/><path d="M484 147L570 179" stroke="#ead5a3" stroke-width="18"/><circle cx="484" cy="139" r="5" fill="#9e354c"/>${line("M160 80L82 43", "#cbdfe4")}${W(60, 39, "Cornea")}${line("M187 105L85 101", "#cbdfe4")}${W(57, 97, "Iris")}${line("M183 139L88 139", "#cbdfe4")}${W(56, 144, "Pupil")}${line("M225 189L217 243", "#cbdfe4")}${W(217, 260, "Lens")}${line("M428 75L525 29", "#cbdfe4")}${W(545, 22, "Retina")}${line("M484 139L541 104", "#cbdfe4")}${W(548, 96, "Fovea", 12)}${W(530, 205, "Optic nerve", 12)}`,
    280,
  );
}
function pupilDiagram(bright = true) {
  let r = bright ? 24 : 67;
  return stage(
    `<path d="M90 140Q300 -45 510 140Q300 325 90 140Z" fill="#e9e8e1" stroke="#a6bdc4" stroke-width="2"/><circle cx="300" cy="140" r="103" fill="url(#iris)" stroke="#254d48" stroke-width="3"/>${Array.from(
      { length: 36 },
      (_, i) => {
        let a = (i * Math.PI) / 18;
        return line(
          `M${300 + Math.cos(a) * (r + 5)} ${140 + Math.sin(a) * (r + 5)}L${300 + Math.cos(a) * 99} ${140 + Math.sin(a) * 99}`,
          i % 2 ? "#b6cb9a" : "#526b51",
          2,
        );
      },
    ).join(
      "",
    )}${circle(300, 140, r, "#101820")}<ellipse cx="${300 - r * 0.35}" cy="${140 - r * 0.35}" rx="7" ry="10" fill="#fff" opacity=".7"/>${W(300, 22, bright ? "Bright light · constriction" : "Dim light · dilation", 17)}${W(300, 270, bright ? "Circular muscles contract · radial relax" : "Radial muscles contract · circular relax", 15)}`,
    290,
  );
}
function focusDiagram(near = true) {
  let rx = near ? 36 : 17;
  return stage(
    `<ellipse cx="365" cy="145" rx="190" ry="112" fill="#497181" fill-opacity=".3" stroke="#b1cdd5" stroke-width="3"/><path d="M470 55Q555 145 470 235" stroke="#e6a570" stroke-width="6" fill="none"/><ellipse cx="247" cy="145" rx="${rx}" ry="59" fill="#88c5e6" fill-opacity=".7" stroke="#d4f4ff" stroke-width="2"/>${line("M180 71Q198 49 224 64 M180 219Q198 241 224 226", "#d4a6e4", near ? 15 : 8)}${line(near ? "M196 65Q236 65 246 88 M196 225Q236 225 246 202" : "M196 65L247 88 M196 225L247 202", "#f2e1c6", 3)}${near ? circle(28, 145, 5, "#ffdf78") : ""}${[105, 145, 185].map((y) => line(`M${near ? 28 : 14} ${near ? 145 : y}L247 ${y}L512.5 145`, "#ffdf78", 2)).join("")}${W(300, 18, near ? "Near object · thicker lens" : "Distant object · thinner lens", 17)}${W(185, 40, "Ciliary muscle", 12)}${W(191, 258, "Suspensory ligaments", 12)}${W(525, 35, "Retina", 12)}${W(350, 278, near ? "More refraction" : "Less refraction")}`,
    290,
  );
}
function plantDiagram(mode = "light") {
  let side = mode === "light",
    gravity = mode === "gravity",
    curve = side ? "M250 240V160Q250 105 335 75" : gravity ? "M100 210H240Q335 210 335 115" : "M280 245V75";
  let b =
    line(curve, "#6fb58b", 32) +
    line(curve, "#a4d598", 17) +
    `<ellipse cx="${side ? 344 : gravity ? 335 : 280}" cy="${side ? 70 : gravity ? 108 : 70}" rx="19" ry="10" fill="#a1d998"/>`;
  if (side)
    b +=
      Array.from({ length: 14 }, (_, i) => circle(237 + (i % 2) * 6, 140 + i * 6, 3, "#ffe08b")).join("") +
      Array.from({ length: 4 }, (_, i) =>
        line(`M565 ${60 + i * 43}H420l12 -7m-12 7 12 7`, "#ffdc80", 3),
      ).join("") +
      W(500, 35, "Light") +
      W(160, 180, "More auxin") +
      W(160, 201, "Shaded side") +
      line("M215 185H238", "#dcefe9");
  else if (gravity)
    b +=
      Array.from({ length: 15 }, (_, i) => circle(130 + i * 9, 223, 3, "#ffe08b")).join("") +
      line("M475 65V160l-8 -12m8 12 8 -12", "#ffdc80", 3) +
      W(475, 50, "Gravity") +
      W(220, 255, "More auxin on lower side");
  else
    b +=
      Array.from({ length: 12 }, (_, i) => circle(270 + (i % 2) * 20, 90 + i * 12, 3, "#ffe08b")).join("") +
      W(400, 90, "Even distribution");
  return stage(
    b +
      W(
        300,
        23,
        side
          ? "Positive phototropism"
          : gravity
            ? "Negative gravitropism in shoot"
            : "Even light · straight growth",
        17,
      ) +
      W(
        300,
        285,
        side
          ? "Shaded side elongates faster"
          : gravity
            ? "Lower side elongates faster"
            : "Both sides elongate at similar rates",
      ),
    300,
  );
}
function adrenalineDiagram(active = true) {
  let d = "M120 100Q200 30 300 100T480 100";
  return stage(
    rect(40, 45, 160, 75, "#9c6d77") +
      rect(220, 45, 160, 75, "#667c9c") +
      rect(400, 45, 160, 75, "#598e83") +
      W(120, 73, "Adrenal gland") +
      W(120, 96, active ? "Adrenaline ↑" : "Baseline") +
      W(300, 73, "Bloodstream") +
      W(300, 96, "Hormone transport") +
      W(480, 73, "Target organs") +
      W(480, 96, "Heart · lungs · liver") +
      (active ? pulse(d, "#ffdc80", 7, 4, 4) : "") +
      [
        ["Heart rate", 100],
        ["Breathing rate", 300],
        ["Blood glucose", 500],
      ]
        .map(
          ([t, x]) =>
            `<rect x="${x - 48}" y="155" width="96" height="65" rx="12" fill="#233e4b" stroke="#7caeaf"/><rect x="${x - 38}" y="${active ? 165 : 192}" width="76" height="${active ? 45 : 18}" rx="7" fill="#80cdb1"/>${W(x, 240, t, 13)}`,
        )
        .join("") +
      W(300, 267, active ? "More oxygen and glucose for respiration" : "Resting state · qualitative model"),
    285,
  );
}
function visual(v) {
  let map = {
    cns: cnsDiagram,
    neurones: nerveDiagram,
    reflex: reflexDiagram,
    synapse: synapseDiagram,
    eye: eyeDiagram,
    pupil: pupilDiagram,
    focus: focusDiagram,
    auxin: () => plantDiagram("light"),
    gravity: () => plantDiagram("gravity"),
    plant: () => plantDiagram("even"),
    adrenaline: adrenalineDiagram,
  };
  if (map[v])
    return `<div class="visual anatomy-stage">${map[v]()}<p class="sim-caption">Original schematic · not to scale</p></div>`;
  let f = {
    path: ["Stimulus", "Receptor", "Coordinator", "Effector", "Response"],
    retina: ["Rods · dim light", "Cones · colour / bright light", "Fovea · sharp vision"],
    hormones: ["Endocrine gland", "Hormone in blood", "Target organ"],
    compare: ["Nervous · electrical / rapid", "Hormonal · chemical / longer-lasting"],
  }[v];
  return f ? `<div class="visual">${flow(f)}</div>` : "";
}
function syncSimMotion() {
  document.querySelectorAll("svg").forEach((s) => {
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
const simState = {
  reflex: "on",
  synapse: "on",
  pupil: "bright",
  focus: "near",
  plant: "light",
  adrenaline: "on",
};
const labs = [
  [
    "reflex",
    "1 · Reflex arc",
    [
      ["on", "Stimulus applied"],
      ["off", "No stimulus"],
    ],
    (v) => reflexDiagram(v === "on"),
    (v) =>
      v === "on"
        ? "Receptor → sensory neurone → relay neurone in spinal cord → motor neurone → effector. The muscle contracts."
        : "No withdrawal response is shown. Apply a stimulus to trace the pathway.",
  ],
  [
    "synapse",
    "2 · Synaptic transmission",
    [
      ["on", "Transmit impulse"],
      ["off", "Resting synapse"],
    ],
    (v) => synapseDiagram(v === "on"),
    (v) =>
      v === "on"
        ? "Vesicles release neurotransmitter, which diffuses across the gap and binds to receptor proteins. A new impulse is stimulated."
        : "Vesicles store neurotransmitter on the transmitting side. Receptor proteins are on the receiving side.",
  ],
  [
    "pupil",
    "3 · Pupil reflex",
    [
      ["bright", "Bright light"],
      ["dim", "Dim light"],
    ],
    (v) => pupilDiagram(v === "bright"),
    (v) =>
      v === "bright"
        ? "Circular muscles contract, radial muscles relax. Pupil constricts; less light enters."
        : "Radial muscles contract, circular muscles relax. Pupil dilates; more light enters.",
  ],
  [
    "focus",
    "4 · Accommodation",
    [
      ["near", "Near object"],
      ["far", "Distant object"],
    ],
    (v) => focusDiagram(v === "near"),
    (v) =>
      v === "near"
        ? "Ciliary muscles contract; ligaments slacken; lens becomes thicker and refracts more strongly."
        : "Ciliary muscles relax; ligaments tighten; lens becomes thinner and refracts less strongly.",
  ],
  [
    "plant",
    "5 · Plant tropisms",
    [
      ["light", "One-sided light"],
      ["even", "Even light"],
      ["gravity", "Horizontal shoot"],
    ],
    plantDiagram,
    (v) =>
      v === "light"
        ? "Auxin accumulates on shaded side; greater elongation bends the shoot towards light."
        : v === "gravity"
          ? "Auxin accumulates on lower side; greater elongation bends shoot upwards."
          : "More even auxin distribution leads to similar elongation on both sides.",
  ],
  [
    "adrenaline",
    "6 · Adrenaline response",
    [
      ["on", "Fight or flight"],
      ["off", "Resting"],
    ],
    (v) => adrenalineDiagram(v === "on"),
    (v) =>
      v === "on"
        ? "Adrenaline increases heart rate, breathing rate and blood glucose, supplying muscles for respiration."
        : "Compare with the fight-or-flight response. Values shown are qualitative, not measurements.",
  ],
];
function setSim(id, v) {
  simState[id] = v;
  drawSim(id);
}
function drawSim(id) {
  let l = labs.find((x) => x[0] === id),
    v = simState[id];
  document.getElementById(id + "Plot").innerHTML =
    l[3](v) + `<p class="sim-caption">Simplified teaching model · not to scale</p>`;
  document.getElementById(id + "Text").textContent = l[4](v);
  document
    .querySelectorAll(`[data-lab="${id}"]`)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
  syncSimMotion();
}
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · anatomical motion studio</div><h1>See biology in motion.</h1><p class="muted">Explore six original interactive models of coordination and response. Illustrative diagrams, not measured data.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select onchange="simSpeed=Number(this.value);labs.forEach(l=>drawSim(l[0]))"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div>${labs.map(([id, title, choices]) => `<section class="card lesson"><h3>${title}</h3><div class="row">${choices.map(([v, t]) => `<button class="sim-mode" data-lab="${id}" data-value="${v}" onclick="setSim('${id}','${v}')">${t}</button>`).join("")}</div><div class="visual anatomy-stage" id="${id}Plot"></div><p class="sim-note" id="${id}Text" aria-live="polite"></p></section>`).join("")}</div>`;
  labs.forEach((l) => drawSim(l[0]));
  syncSimMotion();
}
let reviewLessonIds = [];
let lessonIndex = Math.min(data.lessonIndex || 0, LESSONS.length - 1),
  lessonFilter = "all";
function learningPool() {
  return LESSONS.map((l, i) => i).filter(
    (i) =>
      lessonFilter === "all" ||
      (lessonFilter === "wrong" ? reviewLessonIds.includes(i) : LESSONS[i].t === +lessonFilter),
  );
}
function learn(i = lessonIndex) {
  let pool = learningPool();
  if (!pool.length) {
    lessonFilter = "all";
    go("review");
    return;
  }
  if (!pool.includes(i)) i = pool[0];
  lessonIndex = i;
  data.lessonIndex = i;
  store();
  let l = LESSONS[i],
    pos = pool.indexOf(i),
    opts = freshChoiceOrder53("lesson" + i, l.opts);
  store();
  fit(true);
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;if(lessonFilter==='wrong')reviewLessonIds=Object.keys(data.lessonMistakes).map(Number);learn(learningPool()[0])"><option value="all" ${lessonFilter === "all" ? "selected" : ""}>All sections</option><option value="wrong" ${lessonFilter === "wrong" ? "selected" : ""}>Review missed checkpoints</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div><div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: ${l.page.includes("extension") ? esc(l.page) : "Coursebook p. " + esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="${pos === pool.length - 1 ? (lessonFilter === "wrong" ? "go('review')" : "go('home')") : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
}
function markLesson() {
  data.learned[lessonIndex] = true;
  store();
}
function lessonAnswer(j) {
  let l = LESSONS[lessonIndex];
  haptic(j === l.a ? "correct" : "wrong");
  document.querySelectorAll("[data-check]").forEach((b) => {
    b.classList.toggle("correct", +b.dataset.check === l.a);
    b.classList.toggle("wrong", +b.dataset.check === j && j !== l.a);
  });
  document.querySelector("#lesson-feedback").innerHTML =
    `<div class="feedback ${j === l.a ? "" : "bad"}"><b>${j === l.a ? "Correct!" : "Review this idea"}</b><p>${esc(l.why)}</p></div>`;
  if (j === l.a) {
    delete data.lessonMistakes[lessonIndex];
    markLesson();
  } else {
    data.lessonMistakes[lessonIndex] = {
      choice: j,
      attempts: (data.lessonMistakes[lessonIndex]?.attempts || 0) + 1,
    };
    store();
  }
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
function calculate() {
  app.innerHTML = `<div class="eyebrow">Calculate · show your working</div><h1>Calculation practice</h1><p class="muted">Original model data for Paper 4 & Paper 6 skills. Check your answer and reveal every step.</p>${CALCS.map((c, i) => `<div class="card lesson"><div class="eyebrow">${i + 1} · ${data.calculated[i] ? "✓ Correct" : "Calculation"}</div><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p><label class="tiny muted" for="calc${i}">Answer / ${esc(c[3])}</label><div class="row"><input id="calc${i}" class="input grow" inputmode="decimal" placeholder="Numerical answer" onkeydown="if(event.key==='Enter')checkCalc(${i})"><button class="primary" onclick="checkCalc(${i})">Check</button></div><div id="cf${i}" class="calc-feedback" aria-live="polite"></div><details class="worked-details"><summary>Show working</summary><ol>${c[4].map((x) => `<li>${esc(x)}</li>`).join("")}</ol><p class="formula">${c[2]} ${esc(c[3])}</p></details></div>`).join("")}`;
}
function checkCalc(i) {
  let input = document.querySelector("#calc" + i).value.trim(),
    n = Number(input),
    c = CALCS[i],
    ok = input !== "" && Number.isFinite(n) && Math.abs(n - c[2]) <= Math.max(1e-10, Math.abs(c[2]) * 0.005);
  haptic(ok ? "correct" : "wrong");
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
  let ids = EXAMS.map((_, i) => i);
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original Paper 4 and Paper 6-style practice. Write your answer, reveal suggested marking points and self-mark up to the stated maximum.</p><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>Neurotransmitter diffuses across a synapse, not an electrical impulse.</li><li>The iris muscles contract; the pupil constricts or dilates.</li><li>Ciliary muscles contract for near vision; suspensory ligaments slacken.</li><li>Auxin promotes unequal cell elongation in shoots.</li></ol></details>${ids
    .map((i) => {
      let e = EXAMS[i],
        max = examMax(e);
      return `<article class="card exam-card"><div class="row"><div class="eyebrow grow">Question ${i + 1} · ${e[4] ? "Referenced topic" : e[1].startsWith("Plan") ? "Paper 6 style" : "Paper 4 style"}</div><span class="marks">[${max} marks]</span></div><h3>${esc(e[0])}</h3>${e[4] ? `<p class="tiny muted pp-ref">${esc(e[4])}</p>` : ""}<p>${esc(e[1])}</p>${""}<textarea class="exam-answer" aria-label="Answer to question ${i + 1}" rows="4" placeholder="Write your answer here…" oninput="data.examDrafts[${i}]=this.value;store()">${esc(data.examDrafts[i] || "")}</textarea><details class="worked-details"><summary>Reveal ${e[4] ? "supplied" : "suggested"} mark points</summary><p class="muted tiny">Tick each clearly expressed point. Maximum ${max} marks; additional valid points may be alternatives. This is a self-assessment aid.</p>${e[2].map((p, j) => `<label class="markpoint"><input type="checkbox" ${data.examMarks[i]?.[j] ? "checked" : ""} onchange="markExam(${i},${j},this.checked)"><span>${esc(p)}</span></label>`).join("")}${e[6] ? `<div class="exam-tip">${esc(e[6])}</div>` : ""}<div class="score" id="score${i}">${examScore(i)}/${max} marks</div></details></article>`;
    })
    .join("")}`;
}
function markExam(i, j, v) {
  haptic("tap");
  (data.examMarks[i] ??= {})[j] = v;
  store();
  document.querySelector("#score" + i).textContent = examScore(i) + "/" + examMax(EXAMS[i]) + " marks";
}

const TEXTBOOK = {
  neurones: { src: "../images/chapter12/neurones.jpg", page: 236, title: "Motor neurone" },
  cns: { src: "../images/chapter12/cns.jpg", page: 237, title: "Human nervous system" },
  reflex: { src: "../images/chapter12/reflex.jpg", page: 238, title: "Reflex arc" },
  synapse: { src: "../images/chapter12/synapse.jpg", page: 240, title: "Synapse" },
  eye: { src: "../images/chapter12/eye.jpg", page: 241, title: "Eye cross-section" },
  pupil: { src: "../images/chapter12/pupil.jpg", page: 243, title: "Bright and dim light: eye photographs" },
  retina: { src: "../images/chapter12/retina.jpg", page: 243, title: "Retinal receptor micrograph" },
  focus: { src: "../images/chapter12/focus.jpg", page: 245, title: "Accommodation" },
  hormones: { src: "../images/chapter12/hormones.jpg", page: 246, title: "Endocrine glands" },
  adrenaline: { src: "../images/chapter12/hormones.jpg", page: 246, title: "Endocrine glands" },
  plant: { src: "../images/chapter12/plant.jpg", page: 248, title: "Seedling photographs" },
  gravity: { src: "../images/chapter12/gravity.jpg", page: 248, title: "Germinating seed photograph" },
  auxin: { src: "../images/chapter12/auxin.jpg", page: 253, title: "Auxin and phototropism" },
  path: { src: "../images/chapter12/reflex.jpg", page: 238, title: "Reflex arc" },
  experiment: { src: "../images/chapter12/experiment.jpg", page: 249, title: "Phototropism experiment" },
};
const KIND_NAMES = {
  mc: "MCQ · best of four",
  multi: "MSQ · multiple selection",
  text: "Fill the blank",
  label: "Label the diagram",
  hot: "Hotspots",
  order: "Order the sequence",
  drag: "Drag and drop",
  match: "Matching",
  tf: "True / false",
};
function bookImage(v) {
  const a = TEXTBOOK[v];
  return a
    ? `<figure class="bookfigure"><img src="${a.src}" alt="${esc(a.title)}" loading="lazy"><figcaption>${esc(a.title)} · Uploaded Cambridge IGCSE Biology Coursebook, 4th ed., p. ${a.page}. Original textbook crop.</figcaption></figure>`
    : "";
}
const oldVisual = visual;
visual = function (v) {
  return (
    oldVisual(v) +
    (TEXTBOOK[v]
      ? `<details class="bookdetails" open><summary>Textbook reference image</summary>${bookImage(v)}</details>`
      : "")
  );
};
const oldLearn = learn;
learn = function (i = lessonIndex) {
  oldLearn(i);
  if (view !== "learn") return;
  let l = LESSONS[lessonIndex];
  if (l?.title.includes("Investigating phototropism")) {
    let x = app.querySelector(".lesson-copy");
    x?.insertAdjacentHTML("beforebegin", bookImage("experiment"));
  }
};
function reviewLearn() {
  reviewLessonIds = Object.keys(data.lessonMistakes).map(Number);
  lessonFilter = "wrong";
  if (reviewLessonIds.length) {
    go("learn");
  } else go("review");
}
function review() {
  let practice = Q.filter((q) => data.practiceMistakes[q.id] || data.records[q.id]?.correct === false),
    ls = Object.keys(data.lessonMistakes)
      .map(Number)
      .filter((i) => LESSONS[i]);
  app.innerHTML = `<div class="eyebrow">Retrieval practice · targeted revision</div><h1>Review mistakes</h1><p class="muted">Revisit explanations and retry. An item leaves the review queue only after a correct response.</p><div class="grid"><section class="card"><h2>Practice · ${practice.length} pending</h2><p class="muted">Incorrect and skipped practice cards.</p><button class="primary" ${practice.length ? "" : "disabled"} onclick="start('wrong',${practice.length})">Retry practice mistakes</button>${practice.map((q) => `<details class="worked-details"><summary>${esc(q.p)}</summary><p><b>Correct answer:</b> ${esc(answer(q))}</p><p>${esc(q.e)}</p>${q.diagram ? quizDiagram(q, true, null) : ""}<button onclick="reviewTopic(${q.t})">Relearn this topic</button></details>`).join("") || "<p>No pending mistakes. Keep practising!</p>"}</section><section class="card"><h2>Learn · ${ls.length} pending</h2><p class="muted">Missed theory checkpoints, with their original explanations.</p><button class="primary" ${ls.length ? "" : "disabled"} onclick="reviewLearn()">Review missed checkpoints</button>${ls.map((i) => `<details class="worked-details"><summary>${esc(LESSONS[i].title)}</summary><p>${esc(LESSONS[i].body)}</p><p><b>Checkpoint:</b> ${esc(LESSONS[i].q)}</p><p>${esc(LESSONS[i].opts[LESSONS[i].a])} — ${esc(LESSONS[i].why)}</p><button onclick="reviewSingleLesson(${i})">Relearn and retry</button></details>`).join("") || "<p>No missed checkpoints yet.</p>"}</section></div>`;
}
function reviewSingleLesson(i) {
  reviewLessonIds = [i];
  lessonFilter = "wrong";
  go("learn");
  learn(i);
}
function reviewTopic(t) {
  lessonFilter = String(t);
  go("learn");
}
const oldHome = home;
home = function () {
  oldHome();
  const section = document.createElement("section");
  section.className = "section card";
  section.innerHTML = `<h2>Practice by question format</h2><p class="muted">Choose a format to target a particular exam skill.</p><div class="grid">${Object.entries(
    KIND_NAMES,
  )
    .map(
      ([k, n]) =>
        `<button class="tile" onclick="start('kind:${k}',10)"><span class="eyebrow">${Q.filter((q) => q.kind === k).length} cards</span><b>${n}</b></button>`,
    )
    .join("")}</div>`;
  app.querySelector(".learning-hub").after(section);
  let b = app.querySelector("[onclick=\"go('review')\"]");
  if (b)
    b.textContent = `Review Practice & Learn (${Object.keys(data.practiceMistakes).length + Object.keys(data.lessonMistakes).length})`;
};
let chosenDrag = null;
function dragControls(q, s, c) {
  return `<p class="tiny muted">Drag a term onto a destination, or tap a term then tap its destination. Each term can be used once.</p><div class="dragbank">${session.order.map((i) => `<button class="dragchip ${chosenDrag === i ? "selected" : ""}" ${c || s.includes(i) ? "disabled" : ""} draggable="${!c && !s.includes(i)}" ondragstart="event.dataTransfer.setData('text/plain','${i}');event.dataTransfer.effectAllowed='move'" onclick="chooseDrag(${i})">${esc(q.opts[i][1])}</button>`).join("")}</div><div class="dropgrid">${q.opts.map((x, i) => `<button class="dropzone ${c ? (s[i] === i ? "right" : "wrong") : ""}" ${c ? "disabled" : ""} ondragover="event.preventDefault()" ondrop="event.preventDefault();placeDrag(${i},Number(event.dataTransfer.getData('text/plain')))" onclick="dropTap(${i})"><b>${esc(x[0])}</b><span>${s[i] === null ? "Drop or tap here" : esc(q.opts[s[i]][1])}</span></button>`).join("")}</div><button class="small" ${c ? "disabled" : ""} onclick="session.sel=session.sel.map(()=>null);chosenDrag=null;store();render(false)">Clear placements</button>`;
}
function chooseDrag(i) {
  haptic("tap");
  chosenDrag = i;
  render(false);
}
function placeDrag(i, j) {
  if (session.checked || !Number.isInteger(j) || j < 0 || j >= current().opts.length) return;
  haptic("place");
  session.sel = session.sel.map((v, k) => (v === j && k !== i ? null : v));
  session.sel[i] = j;
  chosenDrag = null;
  store();
  render(false);
}
function dropTap(i) {
  if (chosenDrag !== null) placeDrag(i, chosenDrag);
  else {
    haptic("tap");
    session.sel[i] = null;
    store();
    render(false);
  }
}
const oldInit = init;
init = function () {
  chosenDrag = null;
  oldInit();
};
function quizBase(v) {
  if (v === "eyeQuiz")
    return `<ellipse cx="330" cy="140" rx="174" ry="113" fill="url(#tissue)" stroke="#ebdcd0" stroke-width="7"/><path d="M169 74Q103 140 169 206" fill="url(#glass)" stroke="#c2edf3" stroke-width="5"/><path d="M170 76L192 119M170 205L192 161" stroke="url(#muscle)" stroke-width="14"/><ellipse cx="238" cy="140" rx="27" ry="57" fill="url(#glass)" stroke="#d4f8ff" stroke-width="2"/><path d="M403 44Q527 140 403 236" fill="none" stroke="#d59a66" stroke-width="10"/><path d="M486 164L566 200" stroke="url(#nerve)" stroke-width="22"/><path d="M486 164L566 200" stroke="#fff1c4" stroke-width="4" opacity=".5"/>`;
  if (v === "synQuiz")
    return `<path d="M25 110H145Q170 110 170 65Q170 30 245 30Q280 30 280 135Q280 240 245 240Q170 240 170 200Q170 155 145 155H25Z" fill="url(#purple)" stroke="#ddc3ef" stroke-width="2"/><path d="M575 110H440Q418 110 418 65Q418 30 355 30Q320 30 320 135Q320 240 355 240Q418 240 418 200Q418 155 440 155H575Z" fill="url(#glass)" stroke="#b8e7ef" stroke-width="2"/>${[72, 130, 188].map((y) => `<circle cx="247" cy="${y}" r="18" fill="#bb9ccd" stroke="#ead4f2"/><circle cx="241" cy="${y}" r="3" fill="#ffe080"/><circle cx="253" cy="${y + 3}" r="3" fill="#ffe080"/><path d="M320 ${y - 9}h14v18h-14" fill="none" stroke="#8ef4c8" stroke-width="5"/>`).join("")}`;
  return `<path d="M112 145Q80 90 46 67M112 145Q72 162 36 185M112 145Q83 196 65 228M112 145Q133 197 155 230M112 145Q146 110 194 110H545M545 110l30 -45M545 110l30 45" stroke="#d6a779" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="112" cy="145" r="37" fill="url(#purple)" stroke="#dcb9eb" stroke-width="3"/><circle cx="112" cy="145" r="13" fill="#6c4c84"/>${[207, 267, 327, 387, 447].map((x) => `<rect x="${x}" y="95" width="43" height="30" rx="14" fill="url(#glass)" stroke="#d0ecee"/>`).join("")}`;
}
function quizDiagram(q, c, s) {
  let spots = q.spots
    .map(([x, y], i) => {
      let color = c
        ? i === q.a
          ? "#31b68e"
          : i === s
            ? "#e2778a"
            : "#9eb0bd"
        : q.kind === "label" && i === q.target
          ? "#ffd977"
          : "#f7f9fc";
      return `<g ${q.kind === "hot" && !c ? `tabindex="0" role="button" aria-label="Hotspot ${String.fromCharCode(65 + i)}" onclick="select(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();select(${i})}" class="target-hot"` : ""}><circle cx="${x}" cy="${y}" r="18" fill="${color}" stroke="#23364b" stroke-width="2"/><text x="${x}" y="${y + 5}" fill="#172e42" text-anchor="middle" font-weight="800" font-size="15">${String.fromCharCode(65 + i)}</text></g>`;
    })
    .join("");
  return `<div class="visual quiz-anatomy">${stage(quizBase(q.diagram) + spots, 280)}<p class="tiny muted">Original unlabeled anatomical teaching diagram · not to scale</p>${q.kind === "hot" && !c ? `<div class="row hotspotkeys">${q.spots.map((_, i) => `<button class="small" onclick="select(${i})" aria-label="Choose hotspot ${String.fromCharCode(65 + i)}">${String.fromCharCode(65 + i)}</button>`).join("")}</div>` : ""}</div>`;
}
// Higher-detail procedural anatomy. Layered lighting, tissue texture, animated signals and state transitions.
const baseStage = stage;
stage = function (b, h = 280) {
  const defs = `<defs><radialGradient id="tissue" cx=".3" cy=".28" r=".85"><stop stop-color="#fff0e0"/><stop offset=".55" stop-color="#ba8b7e"/><stop offset="1" stop-color="#60474a"/></radialGradient><radialGradient id="glass" cx=".28" cy=".22" r=".9"><stop stop-color="#e9feff"/><stop offset=".26" stop-color="#8ed7e7"/><stop offset=".73" stop-color="#4a91ad"/><stop offset="1" stop-color="#244b68"/></radialGradient><linearGradient id="muscle" x2=".2" y2="1"><stop stop-color="#d8a28e"/><stop offset=".46" stop-color="#9a414e"/><stop offset="1" stop-color="#4d2437"/></linearGradient><radialGradient id="purple" cx=".25" cy=".2"><stop stop-color="#efc6ff"/><stop offset=".58" stop-color="#9f76b3"/><stop offset="1" stop-color="#49375c"/></radialGradient><linearGradient id="plantGreen" x2=".8" y2=".2"><stop stop-color="#375e38"/><stop offset=".42" stop-color="#a6d175"/><stop offset=".72" stop-color="#659f56"/><stop offset="1" stop-color="#2d653e"/></linearGradient><filter id="tissueShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="4" stdDeviation="4" flood-opacity=".4"/></filter></defs>`;
  let n = stageCount + 1;
  return baseStage(defs + b, h).replace(
    /(id="|url\(#)(tissue|glass|muscle|purple|plantGreen|tissueShadow)(?="|\))/g,
    (_, p, id) => p + id + n,
  );
};
// Replace flat fills in the original models with shaded tissue gradients.
function shade(svg) {
  return svg
    .replace(/fill="#(?:9e7cae|725a83|ce9ab7|caa5d9)"/g, 'fill="url(#purple' + stageCount + ')"')
    .replace(/fill="#(?:699baf|91c4d9|9cd4e5|88c5e6|98c5c5)"/g, 'fill="url(#glass' + stageCount + ')"')
    .replace(/fill="#(?:d9a58d|e2d4c9)"/g, 'fill="url(#tissue' + stageCount + ')"')
    .replace(/fill="#ca666e"/g, 'fill="url(#muscle' + stageCount + ')"');
}
const oldReflex = reflexDiagram,
  oldSynapse = synapseDiagram,
  oldEye = eyeDiagram,
  oldFocus = focusDiagram,
  oldNerve = nerveDiagram,
  oldCns = cnsDiagram;
reflexDiagram = function (a = true) {
  return shade(oldReflex(a))
    .replace(
      /(<path d="M478 178[^>]+>)/,
      a
        ? '$1<animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="' +
            1.2 / simSpeed +
            's" repeatCount="indefinite"/>'
        : "$1",
    )
    .replace(/(<path d="M478 178[^>]+)\/>\s*<animateTransform([^>]+)\/>/, "$1><animateTransform$2/></path>");
};
synapseDiagram = function (a = true) {
  return shade(oldSynapse(a));
};
eyeDiagram = function () {
  return shade(oldEye());
};
focusDiagram = function (a = true) {
  return shade(oldFocus(a));
};
nerveDiagram = function () {
  return shade(oldNerve());
};
cnsDiagram = function () {
  return shade(oldCns());
};
// Photographic-style front eye: fine iris fibres, scleral vessels, eyelid shading and continuous pupil change.
let prevPupil = 24;
pupilDiagram = function (bright = true) {
  let r = bright ? 24 : 66,
    old = prevPupil;
  prevPupil = r;
  let iris = Array.from({ length: 180 }, (_, i) => {
    let a = (i * Math.PI) / 90,
      inner = 25 + 5 * Math.sin(i * 2.3),
      outer = 99 - 5 * Math.cos(i * 1.9);
    let x = 300 + Math.cos(a) * inner,
      y = 139 + Math.sin(a) * inner;
    return `<path d="M${x} ${y}Q${300 + Math.cos(a + 0.055) * 65} ${139 + Math.sin(a + 0.055) * 65} ${300 + Math.cos(a) * outer} ${139 + Math.sin(a) * outer}" fill="none" stroke="${["#273f2f", "#a6a16b", "#c8b581", "#65876b", "#504d30"][i % 5]}" stroke-width="${i % 3 === 0 ? 1.8 : 0.8}" opacity=".7"/>`;
  }).join("");
  let b = `<defs><clipPath id="eyelids"><path d="M90 139Q300 -37 510 139Q300 303 90 139Z"/></clipPath></defs><path d="M76 141Q300 -63 524 141Q300 327 76 141Z" fill="url(#tissue)"/><g clip-path="url(#eyelids)"><path d="M90 139Q300 -37 510 139Q300 303 90 139Z" fill="#f5eee8"/><g opacity=".27" stroke="#aa5962" fill="none">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${90 + i * 7} ${130 + i * 4}q38 -${i * 7} 66 ${i * 3 - 5} M${510 - i * 7} ${130 + i * 4}q-38 -${i * 7} -66 ${i * 3 - 5}"/>`).join("")}</g><circle cx="300" cy="139" r="104" fill="url(#iris)" stroke="#1e3731" stroke-width="5"/>${iris}<circle cx="300" cy="139" r="${r}" fill="#090f14"><animate attributeName="r" from="${old}" to="${r}" dur="${0.65 / simSpeed}s" fill="freeze"/></circle><ellipse cx="270" cy="104" rx="18" ry="10" fill="#fff" opacity=".73"/><ellipse cx="274" cy="111" rx="8" ry="4" fill="#fff" opacity=".22"/></g><path d="M90 139Q300 -37 510 139M90 139Q300 303 510 139" fill="none" stroke="#543c39" stroke-width="8" stroke-linecap="round"/>${Array.from(
    { length: 25 },
    (_, i) => {
      let x = 103 + i * 16,
        y = 139 - 88 * Math.sin((i * Math.PI) / 24);
      return `<path d="M${x} ${y}q${i < 12 ? -9 : 9} -11 ${i < 12 ? -12 : 12} -19" fill="none" stroke="#292326" stroke-width="1.6"/>`;
    },
  ).join(
    "",
  )}${W(300, 20, bright ? "Bright light · pupil constricts" : "Dim light · pupil dilates", 16)}${W(300, 270, bright ? "Circular muscles contract · radial relax" : "Radial muscles contract · circular relax", 14)}`;
  return stage(b, 287);
};
plantDiagram = function (mode = "light") {
  let side = mode === "light",
    g = mode === "gravity",
    d = side
      ? "M250 245L250 185Q250 105 352 67"
      : g
        ? "M80 211L200 211Q330 211 330 100"
        : "M280 245L280 180Q280 105 280 67",
    initial = side ? "M250 245L250 185Q250 105 250 67" : g ? "M80 211L200 211Q330 211 390 211" : d,
    tip = side ? [352, 67] : g ? [330, 100] : [280, 67];
  let b = `<path d="${d}" stroke="#244d37" stroke-width="40" stroke-linecap="round" fill="none"/><path d="${d}" stroke="url(#plantGreen)" stroke-width="34" stroke-linecap="round" fill="none"><animate attributeName="d" from="${initial}" to="${d}" dur="${2.5 / simSpeed}s" fill="freeze"/></path><g transform="translate(${tip[0]} ${tip[1]})"><path d="M0 0Q-40 -46 -75 -15Q-48 21 0 0Q46 -43 75 -10Q50 26 0 0" fill="url(#plantGreen)" stroke="#95c879" stroke-width="1.6"/><path d="M-60 -13L0 0L62 -10" fill="none" stroke="#b6d593" stroke-width="1.5"/></g>`;
  let dots = side ? "M321 72Q234 107 234 165V237" : g ? "M345 120Q345 227 222 227H90" : "M265 86V237";
  b += pulse(dots, "#ffdc7a", 10, 5, 3);
  if (!side && !g) b += pulse("M294 86V237", "#ffdc7a", 10, 5, 3);
  if (side)
    b +=
      Array.from({ length: 4 }, (_, i) =>
        line(`M570 ${57 + i * 43}H438l12 -7m-12 7 12 7`, "#ffdc80", 3),
      ).join("") + W(501, 36, "Light");
  if (g) b += line("M475 65V160l-8 -12m8 12 8 -12", "#ffdc80", 3) + W(475, 50, "Gravity");
  return stage(
    b +
      W(
        300,
        23,
        side
          ? "Positive phototropism"
          : g
            ? "Negative gravitropism in shoot"
            : "Even light · straight growth",
        16,
      ) +
      W(
        300,
        277,
        side
          ? "More auxin on shaded side · greater elongation"
          : g
            ? "More auxin on lower side · greater elongation"
            : "Similar elongation on both sides",
      ),
    295,
  );
};
adrenalineDiagram = function (active = true) {
  let dur = (active ? 0.65 : 1.1) / simSpeed;
  return stage(
    `<g transform="translate(120 120)"><path d="M-38 -38Q-60 -4 -33 44Q-12 59 8 30Q-10 6 10 -20Q8 -48 -38 -38Z" fill="url(#muscle)"/><path d="M-45 -40Q-19 -75 7 -36Z" fill="#e5c075" stroke="#f5df9d"/>${W(0, -65, "Adrenal gland", 12)}</g><path d="M170 125H430" stroke="#6e273d" stroke-width="35" stroke-linecap="round"/><path d="M170 125H430" stroke="#b95161" stroke-width="27" stroke-linecap="round"/>${pulse("M175 125H425", "#e99590", 11, active ? 2.5 : 5, 5)}${active ? pulse("M130 85Q162 105 180 125H425", "#ffe07b", 8, 3, 3) : ""}<g transform="translate(490 90)"><g><path d="M0 -15C-45 -55 -59 4 -24 32L0 55L24 32C59 4 45 -55 0 -15Z" fill="url(#muscle)" stroke="#ed9597" stroke-width="2"/><animateTransform attributeName="transform" type="scale" values="1;1.08;1" dur="${dur}s" repeatCount="indefinite"/></g>${W(0, -43, "Heart", 13)}</g><g transform="translate(490 207)"><path d="M-7 -36Q-60 -45 -58 16Q-35 45 -7 20Z M7 -36Q60 -45 58 16Q35 45 7 20Z" fill="url(#tissue)" stroke="#f0b7a5"/><path d="M0 -60V-15M0 -15L-32 8M0 -15L32 8" stroke="#e9d4c2" stroke-width="6" fill="none"/><animateTransform attributeName="transform" type="scale" additive="sum" values="1;1.06;1" dur="${(active ? 1.4 : 2.7) / simSpeed}s" repeatCount="indefinite"/></g>${W(490, 264, "Lungs", 13)}${W(300, 95, "Bloodstream · hormone transport", 13)}${W(300, 178, active ? "Adrenaline secretion increases" : "Resting secretion", 14)}${W(300, 209, active ? "Heart and breathing rates rise" : "Baseline heart and breathing rates", 13)}${W(300, 235, active ? "Glucose availability rises" : "Baseline glucose availability", 13)}`,
    290,
  );
};
// Labs originally held function references: refresh with upgraded versions.
for (const l of labs) {
  if (l[0] === "plant") l[3] = plantDiagram;
  if (l[0] === "adrenaline") l[3] = (v) => adrenalineDiagram(v === "on");
}
const oldDrawSim = drawSim;
drawSim = function (id) {
  oldDrawSim(id);
  let plot = document.getElementById(id + "Plot");
  if (plot) {
    let cap = plot.querySelector(".sim-caption");
    if (cap)
      cap.textContent = "Shaded procedural anatomical animation · qualitative teaching model · not to scale";
  }
};
const oldLab = lab;
lab = function () {
  oldLab();
  for (const l of labs) {
    let plot = document.getElementById(l[0] + "Plot"),
      v = {
        plant: "plant",
        reflex: "reflex",
        synapse: "synapse",
        pupil: "pupil",
        focus: "focus",
        adrenaline: "adrenaline",
      }[l[0]];
    plot?.insertAdjacentHTML(
      "afterend",
      `<details class="bookdetails"><summary>Compare with actual textbook image</summary>${bookImage(v)}</details>`,
    );
  }
};

// v4.3: actual coursebook figures replace the custom quiz anatomy.
const REAL_QUIZ = {
  eyeQuiz: {
    src: "../images/chapter12/eyeQuiz.png",
    w: 599,
    h: 390,
    spots: [
      [62, 97, 139, 118],
      [64, 204, 168, 204],
      [64, 255, 192, 222],
      [535, 48, 435, 81],
      [535, 313, 510, 251],
    ],
    caption: "Figure 12.10 \u00b7 Eye cross-section \u00b7 p. 241",
    book: "eye",
  },
  synQuiz: {
    src: "../images/chapter12/synQuiz.png",
    w: 608,
    h: 603,
    spots: [
      [286, 45, 350, 204],
      [436, 49, 428, 164],
      [548, 557, 486, 345],
    ],
    caption: "Figure 12.8 \u00b7 Synapse \u00b7 p. 240",
    book: "synapse",
  },
  nerveQuiz: {
    src: "../images/chapter12/nerveQuiz.png",
    w: 594,
    h: 766,
    spots: [
      [407, 139, 158, 159],
      [407, 465, 190, 465],
      [407, 365, 195, 365],
    ],
    caption: "Figure 12.2 \u00b7 Motor neurone \u00b7 p. 236",
    book: "neurones",
  },
};
const schematicQuiz = quizDiagram;
quizDiagram = function (q, c, s) {
  const a = REAL_QUIZ[q.diagram];
  if (!a) return schematicQuiz(q, c, s);
  const markers = a.spots
    .map(([x, y, tx, ty], i) => {
      const active = q.kind === "hot" && !c,
        selected = q.kind === "label" && q.target === i;
      const color = c
        ? i === q.a
          ? "#6fe0b5"
          : i === s
            ? "#f4a3b0"
            : "#f8fafc"
        : selected
          ? "#ffd66b"
          : "#ffffff";
      const letter = String.fromCharCode(65 + i);
      return `<g class="${active ? "target-hot" : ""}" ${active ? `tabindex="0" role="button" aria-label="Hotspot ${letter}" onclick="select(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();select(${i})}"` : ""}><path d="M${x} ${y}L${tx} ${ty}" fill="none" stroke="#213b51" stroke-width="2"/><circle cx="${tx}" cy="${ty}" r="4" fill="#213b51" stroke="white" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="21" fill="${color}" stroke="#213b51" stroke-width="2.5"/><text x="${x}" y="${y + 6}" font-size="19" font-weight="800" fill="#213b51" text-anchor="middle">${letter}</text></g>`;
    })
    .join("");
  return `<figure class="visual real-quiz"><svg viewBox="0 0 ${a.w} ${a.h}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Textbook figure with lettered anatomical pointers"><image href="${a.src}" width="${a.w}" height="${a.h}"/>${markers}</svg><figcaption class="tiny muted">${esc(a.caption)} · Cambridge IGCSE Biology Coursebook, 4th edition. Original artwork; printed labels masked for assessment.</figcaption>${q.kind === "hot" && !c ? `<div class="row hotspotkeys">${a.spots.map((_, i) => `<button class="small" onclick="select(${i})" aria-label="Choose hotspot ${String.fromCharCode(65 + i)}">${String.fromCharCode(65 + i)}</button>`).join("")}</div>` : ""}${c ? `<details class="bookdetails"><summary>Show original labelled textbook figure</summary>${bookImage(a.book)}</details>` : ""}</figure>`;
};
// Use real source artwork as the main illustration in Learn and other static views.
const fallbackVisual = visual;
visual = function (v) {
  return TEXTBOOK[v] ? bookImage(v) : fallbackVisual(v);
};
// Keep the dynamic models, but display the corresponding authentic figure by default.
const previousLabReal = lab;
lab = function () {
  previousLabReal();
  app.querySelectorAll(".bookdetails").forEach((d) => {
    d.open = true;
    d.querySelector("summary").textContent = "Actual textbook figure · compare with animated model";
  });
};

// v4.4: optional vibration feedback, with no dependency on a native app or external service.
const HAPTIC_KEY = KEY + ".haptic";
let hapticEnabled = true;
try {
  hapticEnabled = localStorage.getItem(HAPTIC_KEY) !== "off";
} catch {}
const hapticPatterns = {
  tap: 12,
  place: 22,
  correct: [22, 45, 22],
  wrong: [65],
  complete: [25, 45, 25, 45, 40],
};
function haptic(kind = "tap") {
  if (!hapticEnabled || typeof navigator.vibrate !== "function") return false;
  try {
    return navigator.vibrate(hapticPatterns[kind] ?? hapticPatterns.tap);
  } catch {
    return false;
  }
}
function renderHapticSettings() {
  const toggle = document.getElementById("hapticEnabled"),
    status = document.getElementById("hapticStatus"),
    test = document.getElementById("hapticTest");
  if (!toggle) return;
  toggle.checked = hapticEnabled;
  const supported = typeof navigator.vibrate === "function";
  status.textContent = !supported
    ? "This browser does not expose vibration. Visual feedback still works."
    : hapticEnabled
      ? "Enabled · vibration depends on device and browser settings."
      : "Disabled · visual feedback only.";
  test.disabled = !supported || !hapticEnabled;
}
function setHaptic(v) {
  hapticEnabled = !!v;
  try {
    localStorage.setItem(HAPTIC_KEY, v ? "on" : "off");
  } catch {}
  if (!v) {
    try {
      navigator.vibrate?.(0);
    } catch {}
  } else haptic("tap");
  renderHapticSettings();
}
function testHaptic() {
  let ok = haptic("correct");
  document.getElementById("hapticStatus").textContent = ok
    ? "Vibration requested. If you feel nothing, your device or browser may block it."
    : "Vibration unavailable or blocked by this browser.";
}
document.addEventListener(
  "click",
  (event) => {
    const b = event.target.closest?.("button");
    if (!b || b.disabled) return;
    if (b.dataset.action === "testHaptic") return;
    const handler = b.getAttribute("onclick") || "";
    if (
      /\b(select|check|lessonAnswer|checkCalc|markExam|chooseDrag|placeDrag|dropTap|move|next|testHaptic|setHaptic|checkMap52)\s*\(/.test(
        handler,
      )
    )
      return;
    haptic("tap");
  },
  true,
);

// v4.3: guided learning, retrieval prompts, and confidence-aware revision.
function dueCards() {
  const now = Date.now();
  return Q.filter((q) => data.revision43?.[q.id] && data.revision43[q.id].due <= now);
}
function startDue() {
  if (!dueCards().length) {
    alert("No scheduled cards are due. Try a regular practice round.");
    return;
  }
  if (session && !session.finished && !confirm("Replace the unfinished practice round?")) return;
  let ids = dueCards()
    .sort((a, b) => data.revision43[a.id].due - data.revision43[b.id].due)
    .slice(0, 20)
    .map((q) => q.id);
  session = { ids, i: 0, t: "due52", n: ids.length, answers: [], sel: null, checked: false, finished: false };
  init();
  go("feed");
}
function rateRecall(level) {
  if (!session?.checked || session.finished) return;
  let q = current(),
    r = session.answers[session.answers.length - 1];
  if (!r || r.id !== q.id) return;
  data.revision43 ||= {};
  let days = r.correct ? (level === "easy" ? 7 : level === "okay" ? 3 : 1) : 1;
  data.revision43[q.id] = { due: Date.now() + days * 86400000, level };
  store();
  document
    .querySelectorAll(".confidence button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.level === level)));
  let el = document.querySelector("#confidenceNote");
  if (el) el.textContent = "Scheduled for review in " + days + " day" + (days === 1 ? "" : "s") + ".";
}
const check43 = check;
check = function (skip = false) {
  let was = session?.checked;
  check43(skip);
  if (!was && session?.checked) {
    let r = session.answers[session.answers.length - 1];
    data.revision43 ||= {};
    data.revision43[r.id] = { due: Date.now() + (r.correct ? 3 : 1) * 86400000, level: "auto" };
    store();
  }
};
const render43 = render;
render = function (...args) {
  render43(...args);
  if (!session?.checked || session.finished) return;
  let card = app.querySelector(".question-card");
  if (!card) return;
  let el = document.createElement("section");
  el.className = "recall-box";
  let level = data.revision43?.[current().id]?.level;
  el.innerHTML = `<b>How confident are you?</b><div class="confidence">${[
    ["hard", "Hard"],
    ["okay", "Okay"],
    ["easy", "Easy"],
  ]
    .map(
      ([k, v]) =>
        `<button class="small" data-level="${k}" aria-pressed="${level === k}" onclick="rateRecall('${k}')">${v}</button>`,
    )
    .join(
      "",
    )}</div><p class="tiny muted" id="confidenceNote" aria-live="polite">Choose a confidence level to adjust your next review.</p>`;
  card.append(el);
};
const home43 = home;
home = function () {
  home43();
  let section = document.createElement("section");
  section.className = "card pathway";
  section.innerHTML = `<div class="eyebrow">Guided learning pathway</div><h2>Learn → Explore → Recall → Apply</h2><p class="muted">Study a concept, predict what happens, test your memory, then apply it to exam questions.</p><div class="grid"><button onclick="go('learn')"><b>1 · Learn</b>Read and explain a concept</button><button onclick="go('lab')"><b>2 · Explore</b>Predict, observe and explain</button><button onclick="start('all',5)"><b>3 · Recall</b>Five-question retrieval round</button><button onclick="go('exam')"><b>4 · Apply</b>Structured exam practice</button></div><h3 style="margin-top:18px">Scheduled revision</h3><p>${dueCards().length} cards due now. Reviews are scheduled 1–30 days after practice, based on successful recall and confidence.</p><button class="primary" onclick="startDue()" ${dueCards().length ? "" : "disabled"}>Review due cards</button><h3 style="margin-top:20px">Topic mastery snapshot</h3><p class="tiny muted">Latest correct answers as a share of all questions; unattempted items are not counted as correct.</p>${topics
    .map((t, i) => {
      let qs = Q.filter((q) => q.t === i),
        c = qs.filter((q) => data.records[q.id]?.correct).length;
      return `<div class="master-row"><span>${esc(t)}</span><b>${c}/${qs.length}</b><div class="bar"><i style="width:${qs.length ? (100 * c) / qs.length : 0}%"></i></div></div>`;
    })
    .join("")}`;
  app.querySelector(".hero").after(section);
};
const lab43 = lab;
lab = function () {
  lab43();
  let section = document.createElement("section");
  section.className = "card recall-box";
  section.innerHTML = `<h2>Predict · Observe · Explain</h2><p>Choose a model below. Before changing its controls, predict the result. Then compare your observation with your prediction and explain the biology.</p><label for="prediction43">Your prediction</label><textarea id="prediction43" placeholder="If I change …, I predict … because …"></textarea><label for="observation43">Your observation and explanation</label><textarea id="observation43" placeholder="I observed … This happens because …"></textarea><p class="tiny muted">Notes are saved locally and included in your progress backup.</p>`;
  app.prepend(section);
  for (const id of ["prediction43", "observation43"]) {
    let el = document.getElementById(id);
    el.value = data.labNotes52?.[id] || "";
    el.addEventListener("input", () => {
      (data.labNotes52 ??= {})[id] = el.value;
      store();
    });
  }
};

// v5.0 standalone adaptive learning studio
const concepts50 = [
  ["Stimulus", "Receptor", "Sensory neurone", "CNS", "Motor neurone", "Effector", "Response"],
  [
    "Impulse arrives",
    "Vesicles release neurotransmitter",
    "Diffusion across gap",
    "Receptor binding",
    "New impulse",
  ],
  ["Near object", "Ciliary muscles contract", "Ligaments slacken", "Lens thickens", "More refraction"],
  ["Adrenal gland", "Adrenaline in blood", "Target organs", "Increased heart rate"],
  ["Unilateral light", "Auxin on shaded side", "Greater cell elongation", "Shoot bends towards light"],
];
function round50(ids, t) {
  if (session && !session.finished && !confirm("Replace unfinished practice round?")) return;
  session = { ids, i: 0, t, n: ids.length, answers: [], sel: null, checked: false, finished: false };
  init();
  go("feed");
}
function diagnostic50() {
  round50(
    topics.flatMap((_, i) =>
      shuffle(Q.filter((q) => q.t === i && ["mc", "tf"].includes(q.kind)))
        .slice(0, 3)
        .map((q) => q.id),
    ),
    "diagnostic50",
  );
}
function adaptive50() {
  let rank = (q) => (data.records[q.id]?.correct === false ? 0 : !data.records[q.id] ? 1 : 2);
  let ids = shuffle(Q)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 15)
    .map((q) => q.id);
  round50(ids, "adaptive50");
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
function map50(i = 0, step = 0, quiz = false) {
  nav("learn");
  let a = concepts50[i];
  app.innerHTML = `<section class="hero"><div class="eyebrow">Concept studio</div><h2>Build the biological pathway</h2><select aria-label="Topic" onchange="map50(+this.value)">${topics.map((t, j) => `<option value="${j}" ${i === j ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></section><section class="card"><div class="flowline">${a.map((x, j) => `<span style="opacity:${j <= step ? 1 : 0.35}">${(quiz && j === a.length - 2) || (!quiz && j > step) ? "?" : esc(x)}</span>${j < a.length - 1 ? "→" : ""}`).join("")}</div><p aria-live="polite">${quiz ? "Recall the missing stage." : esc(a[step])}</p>${quiz ? `<label>Missing stage<input id="mapAnswer50" class="input"></label><button onclick="checkMap52(${i})">Reveal and compare</button><p id="mapFeedback50" aria-live="polite"></p>` : `<button onclick="map50(${i},${Math.min(step + 1, a.length - 1)})" ${step === a.length - 1 ? "disabled" : ""}>Next stage</button> <button onclick="map50(${i},${a.length - 1},true)">Recall challenge</button>`} <button onclick="map50(${i})">Restart</button></section>`;
}
let mock50 = null,
  clock50 = null;
function mockStart50() {
  let ids = shuffle(Q.filter((q) => q.kind === "mc")).slice(0, 20);
  mock50 = {
    ids,
    answers: {},
    orders: ids.map((q) => freshChoiceOrder53("q" + q.id, q.opts)),
    end: Date.now() + 20 * 60000,
  };
  store();
  mockRender50();
  clearInterval(clock50);
  clock50 = setInterval(() => {
    let e = document.getElementById("mockClock50");
    if (!e) {
      clearInterval(clock50);
      return;
    }
    let n = Math.max(0, Math.ceil((mock50.end - Date.now()) / 1000));
    e.textContent = Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
    if (!n) mockFinish50();
  }, 250);
}
function mockRender50() {
  app.innerHTML = `<section class="hero"><h2>20-question timed mock</h2><p>Time remaining: <strong id="mockClock50">20:00</strong> · No feedback until submission.</p></section>${mock50.ids.map((q, i) => `<article class="card exam-card"><h3>${i + 1}. ${esc(q.p)}</h3>${mock50.orders[i].map((j, k) => `<label class="markpoint"><input type="radio" name="mock${i}" ${mock50.answers[i] === j ? "checked" : ""} onchange="mock50.answers[${i}]=${j}"> ${String.fromCharCode(65 + k)}. ${esc(q.opts[j])}</label>`).join("")}</article>`).join("")}<button class="primary" onclick="if(confirm('Submit mock exam?'))mockFinish50()">Submit mock</button>`;
}
function mockFinish50() {
  clearInterval(clock50);
  let m = mock50;
  if (!m) return;
  mock50 = null;
  let score = m.ids.filter((q, i) => m.answers[i] === q.a).length;
  app.innerHTML = `<section class="hero"><h1>${score}/${m.ids.length}</h1><p>Original practice questions · not an official Cambridge paper.</p><button onclick="go('home')">Home</button></section>${m.ids.map((q, i) => `<article class="card exam-card"><b>${m.answers[i] === q.a ? "✓" : "✗"} ${esc(q.p)}</b><p>Your answer: ${esc(q.opts[m.answers[i]] || "Unanswered")}</p><p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`).join("")}`;
}
function teacher50() {
  nav("learn");
  app.innerHTML = `<section class="hero"><div class="eyebrow">Classroom presentation</div><h1>Teacher mode</h1><p>Ask students to predict, discuss in pairs, then reveal the concept.</p><button onclick="document.documentElement.requestFullscreen?.().catch(()=>{})">Fullscreen</button> <button onclick="go('home')">Exit</button></section>${concepts50.map((a, i) => `<article class="card exam-card"><h2>${esc(topics[i])}</h2><p>Explain how ${esc(a[0])} leads to ${esc(a[a.length - 1])}.</p><details><summary>Reveal pathway</summary><div class="flowline">${a.map((x) => `<span>${esc(x)}</span>`).join(" → ")}</div></details><button onclick="map50(${i})">Interactive pathway</button></article>`).join("")}`;
}
const start52base = start;
start = function (t, n) {
  if (t === "diagnostic50") return diagnostic50();
  if (t === "adaptive50") return adaptive50();
  if (t === "due52") return startDue();
  if (t === "pre60" || t === "post60") return diagnostic50();
  if (t === "skipped60") return retrySkipped60();
  return start52base(t, n);
};
const home50 = home;
home = function () {
  home50();
  let e = document.createElement("section");
  e.className = "card pathway";
  e.innerHTML = `<div class="eyebrow">New · Adaptive learning edition</div><h2>Your learning studio</h2><div class="grid">${[
    ["diagnostic50()", "Diagnostic test", "15 questions across five topics"],
    ["adaptive50()", "Adaptive practice", "Prioritise mistakes and unseen questions"],
    ["map50()", "Concept maps", "Step-by-step pathways and missing-stage recall"],
    ["mockStart50()", "Timed mock", "20 questions · 20 minutes"],
    ["teacher50()", "Teacher mode", "Classroom discussion and reveal"],
    ["report50()", "Student report", "Coverage and accuracy by topic"],
  ]
    .map(
      ([f, t, d]) =>
        `<button class="tile" onclick="${f}"><b>${t}</b><span class="muted">${d}</span></button>`,
    )
    .join("")}</div>`;
  app.querySelector(".hero").after(e);
};
const render50 = render;
render = function (...args) {
  render50(...args);
  if (!session || session.finished || session.checked) return;
  let card = app.querySelector(".question-card");
  if (!card) return;
  let q = current();
  let d = document.createElement("details");
  d.className = "worked-details";
  d.innerHTML = `<summary>Guided tutor · need a hint?</summary><p>Identify the key biological process in the question. Explain it in your own words before choosing an answer.</p><details><summary>Topic-specific cue</summary><p>${esc(["Trace the direction of information from stimulus to response.", "Distinguish electrical impulses along neurones from chemical transmission across gaps.", "Distinguish pupil size from lens shape; identify the muscles involved.", "Identify the gland, messenger, transport route and target.", "Identify the stimulus, auxin distribution and relative elongation."][q.t] || "Recall the relevant definition.")}</p></details>`;
  card.append(d);
};

// v5.2 visual feedback, using the existing v4.4 vibration system.
const VISUAL52_KEY = KEY + ".visual52";
let visual52 = true;
try {
  visual52 = localStorage.getItem(VISUAL52_KEY) !== "off";
} catch {}
function setVisual52(v) {
  visual52 = !!v;
  try {
    localStorage.setItem(VISUAL52_KEY, v ? "on" : "off");
  } catch {}
  if (!v) hideSignal52();
}
let toast52, toastTimer52;
function hideSignal52() {
  clearTimeout(toastTimer52);
  if (toast52) {
    toast52.className = "";
    toast52.textContent = "";
  }
}
function signal52(ok, target) {
  if (!visual52) return;
  hideSignal52();
  toast52.className = ok ? "good" : "bad";
  toast52.textContent = ok ? "✓ Excellent!" : "✗ Not quite — keep learning";
  void toast52.offsetWidth;
  toast52.classList.add("show");
  if (target) {
    target.classList.remove("bio-good52", "bio-bad52");
    void target.offsetWidth;
    target.classList.add(ok ? "bio-good52" : "bio-bad52");
    setTimeout(() => target.classList.remove("bio-good52", "bio-bad52"), 600);
  }
  toastTimer52 = setTimeout(hideSignal52, 1500);
}
const check52 = check;
check = function (skip = false) {
  let before = session?.checked;
  let result = check52(skip);
  if (!skip && !before && session?.checked) {
    let r = session.answers.at(-1);
    if (r) signal52(r.correct, app.querySelector(".question-card"));
  }
  return result;
};
const lesson52 = lessonAnswer;
lessonAnswer = function (j) {
  let ok = j === LESSONS[lessonIndex].a;
  let result = lesson52(j);
  signal52(ok, app.querySelector("#lesson-feedback"));
  return result;
};
const calc52 = checkCalc;
checkCalc = function (i) {
  let result = calc52(i);
  let el = document.querySelector("#cf" + i + " .feedback");
  if (el) signal52(!el.classList.contains("bad"), el);
  return result;
};
const finish52 = mockFinish50;
mockFinish50 = function () {
  let m = mock50;
  let result = finish52();
  if (m) {
    app
      .querySelectorAll(".exam-card")
      .forEach((el, i) => el.classList.add(m.answers[i] === m.ids[i].a ? "mock-good52" : "mock-bad52"));
    haptic("complete");
  }
  return result;
};
function checkMap52(i) {
  let expected = concepts50[i].at(-2),
    entered = document.querySelector("#mapAnswer50").value.trim();
  let norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  let ok = norm(entered) === norm(expected);
  let f = document.querySelector("#mapFeedback50");
  f.textContent = (ok ? "✓ Correct! " : "Compare your answer: ") + expected;
  f.className = "feedback " + (ok ? "" : "bad");
  haptic(ok ? "correct" : "wrong");
  signal52(ok, f);
}
const nav52 = nav;
nav = function (v) {
  hideSignal52();
  if (mock50) {
    clearInterval(clock50);
    mock50 = null;
  }
  return nav52(v);
};
// The mock is initialized before rendering; navigate before creating it to avoid clearing it.
mockStart50 = function () {
  if (mock50 && !confirm("Replace the current timed mock?")) return;
  nav("exam");
  let ids = shuffle(Q.filter((q) => q.kind === "mc")).slice(0, 20);
  mock50 = {
    ids,
    answers: {},
    orders: ids.map((q) => freshChoiceOrder53("q" + q.id, q.opts)),
    end: Date.now() + 20 * 60000,
  };
  store();
  mockRender50();
  clearInterval(clock50);
  clock50 = setInterval(() => {
    let e = document.getElementById("mockClock50");
    if (!e) {
      clearInterval(clock50);
      return;
    }
    let n = Math.max(0, Math.ceil((mock50.end - Date.now()) / 1000));
    e.textContent = Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
    if (!n) mockFinish50();
  }, 250);
};
const settings52 = openSettings;
openSettings = function () {
  settings52();
  document.getElementById("visualEnabled52").checked = visual52;
};

// Live chapter progress, calculated from the existing latest-answer records.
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
const storeHero52 = store;
store = function () {
  const result = storeHero52();
  const panel = document.getElementById("heroProgress52");
  if (panel) panel.innerHTML = heroProgressMarkup52();
  return result;
};

// Record layout from a resumed v5.2 round without changing its selections.
if (session && !session.finished && Q[session.ids?.[session.i]] && Array.isArray(session.order)) {
  const q = Q[session.ids[session.i]];
  if (
    ["mc", "tf", "label", "multi"].includes(q.kind) &&
    session.order.length === q.opts.length &&
    new Set(session.order).size === q.opts.length &&
    session.order.every((i) => Number.isInteger(i) && i >= 0 && i < q.opts.length)
  ) {
    if (
      !data.choiceHistory53 ||
      typeof data.choiceHistory53 !== "object" ||
      Array.isArray(data.choiceHistory53)
    )
      data.choiceHistory53 = {};
    data.choiceHistory53["q" + q.id] = session.order.slice();
  }
}
// v6.0 mastery learning upgrade. Original answer IDs are never changed.
const V6DAY = 86400000;
const v6obj = (x) => x && typeof x === "object" && !Array.isArray(x);
const v6id = (x) => Number.isInteger(x) && x >= 0 && x < Q.length;
const v6perm = (a, n) =>
  Array.isArray(a) &&
  a.length === n &&
  new Set(a).size === n &&
  a.every((x) => Number.isInteger(x) && x >= 0 && x < n);
function v6validBackup(d) {
  if (!v6obj(d) || !v6obj(d.records) || !v6obj(d.days) || !Number.isFinite(d.xp) || d.xp < 0) return false;
  if (
    !Object.entries(d.records).every(
      ([k, r]) =>
        v6id(+k) &&
        v6obj(r) &&
        typeof r.correct === "boolean" &&
        Number.isInteger(r.attempts) &&
        r.attempts >= 1,
    )
  )
    return false;
  if (
    !Object.values(d.days).every(
      (x) => v6obj(x) && Object.entries(x).every(([k, v]) => v6id(+k) && Number.isFinite(v) && v >= 0),
    )
  )
    return false;
  for (const k of [
    "learned",
    "calculated",
    "examDrafts",
    "examMarks",
    "lessonMistakes",
    "practiceMistakes",
    "choiceHistory53",
    "revision43",
    "labNotes52",
    "stats60",
    "skipped60",
    "diagnostic60",
  ])
    if (d[k] !== undefined && !v6obj(d[k])) return false;
  for (const [k, v] of Object.entries(d.choiceHistory53 || {}))
    if (!Array.isArray(v) || !v6perm(v, v.length)) return false;
  for (const [k, v] of Object.entries(d.revision43 || {}))
    if (!v6id(+k) || !v6obj(v) || !Number.isFinite(v.due)) return false;
  if (d.session !== null && d.session !== undefined) {
    let s = d.session;
    if (
      !v6obj(s) ||
      !Array.isArray(s.ids) ||
      !s.ids.length ||
      !s.ids.every(v6id) ||
      !Number.isInteger(s.i) ||
      s.i < 0 ||
      s.i >= s.ids.length ||
      !Array.isArray(s.answers) ||
      !s.answers.every((r) => v6obj(r) && v6id(r.id) && typeof r.correct === "boolean") ||
      typeof s.checked !== "boolean" ||
      typeof s.finished !== "boolean"
    )
      return false;
    let q = Q[s.ids[s.i]];
    if (!v6perm(s.order, q.opts?.length || 0)) return false;
    if (
      ["multi", "match", "drag", "order"].includes(q.kind) &&
      (!Array.isArray(s.sel) ||
        s.sel.some((i) => i !== null && (!Number.isInteger(i) || i < 0 || i >= q.opts.length)))
    )
      return false;
  }
  if (
    d.light60 !== undefined &&
    (!Array.isArray(d.light60) ||
      d.light60.length > 30 ||
      !d.light60.every(
        (a) =>
          Array.isArray(a) &&
          a.length === 2 &&
          a.every(Number.isFinite) &&
          a[0] >= 0 &&
          a[0] <= 100 &&
          a[1] >= 0 &&
          a[1] <= 10,
      ))
  )
    return false;
  for (const [k, r] of Object.entries(d.stats60 || {}))
    if (
      !v6id(+k) ||
      !v6obj(r) ||
      !Number.isInteger(r.attempts) ||
      r.attempts < 1 ||
      !Number.isInteger(r.correct) ||
      r.correct < 0 ||
      r.correct > r.attempts ||
      !Number.isInteger(r.streak) ||
      r.streak < 0 ||
      r.streak > r.correct ||
      typeof r.first !== "boolean"
    )
      return false;
  for (const r of Object.values(d.diagnostic60 || {}))
    if (
      !v6obj(r) ||
      !Array.isArray(r.ids) ||
      !r.ids.length ||
      !r.ids.every(v6id) ||
      !Number.isInteger(r.score) ||
      r.score < 0 ||
      r.score > r.ids.length
    )
      return false;
  if (d.mock60 != null && !v6validMock(d.mock60)) return false;
  if (
    d.history60 !== undefined &&
    (!Array.isArray(d.history60) ||
      !d.history60.every(
        (m) => v6validMock(m) && Number.isFinite(m.score) && m.score >= 0 && m.score <= m.ids.length,
      ))
  )
    return false;
  return true;
}
function v6validMock(m) {
  return (
    v6obj(m) &&
    Array.isArray(m.ids) &&
    m.ids.length > 0 &&
    m.ids.length <= 74 &&
    m.ids.every((i) => v6id(i) && Q[i].kind === "mc") &&
    new Set(m.ids).size === m.ids.length &&
    Array.isArray(m.orders) &&
    m.orders.length === m.ids.length &&
    m.orders.every((o, i) => v6perm(o, Q[m.ids[i]].opts.length)) &&
    v6obj(m.answers) &&
    Object.entries(m.answers).every(
      ([i, a]) =>
        Number.isInteger(+i) &&
        +i >= 0 &&
        +i < m.ids.length &&
        Number.isInteger(a) &&
        a >= 0 &&
        a < Q[m.ids[+i]].opts.length,
    ) &&
    Number.isFinite(m.end) &&
    Number.isFinite(m.started) &&
    Array.isArray(m.flags) &&
    m.flags.every((i) => Number.isInteger(i) && i >= 0 && i < m.ids.length) &&
    Number.isInteger(m.pos) &&
    m.pos >= 0 &&
    m.pos < m.ids.length
  );
}
function v6ensure() {
  data.stats60 ??= {};
  data.skipped60 ??= {};
  data.history60 ??= [];
  data.diagnostic60 ??= {};
  if (data.mock60 && !v6validMock(data.mock60)) data.mock60 = null;
}
v6ensure();
const v6fresh = fresh; // legacy storage key retained for migration
exportData = function () {
  const b = new Blob([JSON.stringify({ chapter: 12, version: 61, data, fonts }, null, 2)], {
    type: "application/json",
  });
  const u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch12-v61-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
importData = async function (el) {
  try {
    const f = el.files[0];
    if (!f) return;
    if (f.size > 10000000) throw Error();
    const x = JSON.parse(await f.text());
    if (x.chapter !== 12 || ![42, 60, 61].includes(x.version) || !v6validBackup(x.data)) throw Error();
    if (!confirm("Replace current progress with this backup?")) return;
    data = { ...v6fresh(), ...x.data };
    v6ensure();
    session = data.session;
    fonts = { ...defaults, ...(v6obj(x.fonts) ? x.fonts : {}) };
    applyFonts();
    try {
      localStorage.setItem(FONTKEY, JSON.stringify(fonts));
    } catch {}
    store();
    closeSettings();
    go("home");
  } catch {
    alert("Invalid or incompatible Chapter 12 backup. Your current progress was not replaced.");
  } finally {
    el.value = "";
  }
};
// Randomise marker labels independently from option ordering; persist for the active card.
function v6markers(q) {
  let n = REAL_QUIZ[q.diagram]?.spots.length || 0;
  return view === "feed" && session?.ids?.[session.i] === q.id && v6perm(session.markers60, n)
    ? session.markers60
    : Array.from({ length: n }, (_, i) => i);
}
const init60 = init;
init = function () {
  init60();
  let q = current();
  session.markers60 = q.diagram
    ? freshChoiceOrder53("marker" + q.id, REAL_QUIZ[q.diagram]?.spots || [])
    : null;
  store();
};
const answer60 = answer;
answer = function (q) {
  if (q.kind === "hot") return q.opts[q.a];
  return answer60(q);
};
function prompt60(q) {
  return q.kind === "label" && q.diagram
    ? "Identify structure " + String.fromCharCode(65 + v6markers(q)[q.target]) + " on this diagram."
    : q.p;
}
const quiz60 = quizDiagram;
quizDiagram = function (q, c, s) {
  let a = REAL_QUIZ[q.diagram];
  if (!a) return quiz60(q, c, s);
  let labels = v6markers(q);
  let markers = a.spots
    .map(([x, y, tx, ty], i) => {
      let letter = String.fromCharCode(65 + labels[i]),
        active = q.kind === "hot" && !c,
        target = q.kind === "label" && q.target === i;
      let col = target
        ? c
          ? s === q.a
            ? "#6fe0b5"
            : "#ffd66b"
          : "#ffd66b"
        : q.kind === "hot" && c && i === q.a
          ? "#6fe0b5"
          : q.kind === "hot" && c && i === s
            ? "#f4a3b0"
            : "#fff";
      return `<g ${active ? `class="target-hot" tabindex="0" role="button" aria-label="Choose hotspot ${letter}" onclick="select(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();select(${i})}"` : ""}><path d="M${x} ${y}L${tx} ${ty}" fill="none" stroke="#213b51" stroke-width="2"/><circle cx="${tx}" cy="${ty}" r="4" fill="#213b51" stroke="white"/><circle cx="${x}" cy="${y}" r="21" fill="${col}" stroke="#213b51" stroke-width="2.5"/><text x="${x}" y="${y + 6}" font-size="19" font-weight="800" fill="#213b51" text-anchor="middle">${letter}</text></g>`;
    })
    .join("");
  return `<figure class="visual real-quiz"><svg viewBox="0 0 ${a.w} ${a.h}" role="group" aria-label="Anatomical pointers"><image href="${a.src}" width="${a.w}" height="${a.h}"/>${q.diagram === "eyeQuiz" ? '<rect x="473" y="316" width="90" height="35" fill="white"/>' : ""}${markers}</svg><figcaption class="tiny muted">${esc(a.caption)} · Cambridge IGCSE Biology Coursebook, 4th edition. Labels masked.</figcaption><button class="small" onclick="this.closest(\'figure\').classList.toggle(\'zoom60\');this.textContent=this.closest(\'figure\').classList.contains(\'zoom60\')?\'Fit diagram\':\'Enlarge diagram\'">Enlarge diagram</button>${
    q.kind === "hot" && !c
      ? `<div class="row hotspotkeys">${a.spots
          .map((_, i) => i)
          .sort((i, j) => labels[i] - labels[j])
          .map(
            (i) =>
              `<button class="small" onclick="select(${i})" aria-label="Choose hotspot ${String.fromCharCode(65 + labels[i])}">${String.fromCharCode(65 + labels[i])}</button>`,
          )
          .join("")}</div>`
      : ""
  }${c ? `<details class="bookdetails"><summary>Show labelled textbook figure</summary>${bookImage(a.book)}</details>` : ""}</figure>`;
};
const grade60 = grade;
grade = function (q, s) {
  if (q.kind === "text") {
    let norm = (x) =>
      String(x)
        .normalize("NFKC")
        .toLowerCase()
        .trim()
        .replace(/[.!?]+$/, "")
        .replace(/\s+/g, " ");
    let aliases = {
      84: ["a receptor", "a receptor cell", "receptors"],
      85: ["a synapse"],
      86: ["the fovea", "fovea centralis"],
      87: ["accomodation"],
      88: ["adrenalin", "epinephrin"],
      89: ["auxins"],
    };
    return [...q.a, ...(aliases[q.id] || [])].some((a) => norm(a) === norm(s));
  }
  return grade60(q, s);
};
matchSelect = function (i, v) {
  if (session.checked) return;
  let j = v === "" ? null : +v;
  if (j !== null) session.sel = session.sel.map((x, k) => (k !== i && x === j ? null : x));
  session.sel[i] = j;
  haptic("tap");
  store();
  app.querySelectorAll(".match select").forEach((el, k) => (el.value = session.sel[k] ?? ""));
};
const check60 = check;
check = function (skip = false) {
  if (!session || session.checked) return;
  let q = current(),
    oldRev = data.revision43?.[q.id],
    oldMist = data.practiceMistakes[q.id],
    sel = Array.isArray(session.sel) ? session.sel.slice() : session.sel;
  check60(skip);
  if (!session.checked) return;
  v6ensure();
  let r = session.answers.at(-1);
  if (skip) {
    data.skipped60[q.id] = (data.skipped60[q.id] || 0) + 1;
    if (oldMist) data.practiceMistakes[q.id] = oldMist;
    else delete data.practiceMistakes[q.id];
    if (oldRev) data.revision43[q.id] = oldRev;
    else delete data.revision43[q.id];
  } else {
    delete data.skipped60[q.id];
    let t = (data.stats60[q.id] ??= { attempts: 0, correct: 0, first: r.correct, streak: 0 });
    t.attempts++;
    t.correct += +r.correct;
    t.streak = r.correct ? t.streak + 1 : 0;
    let interval = r.correct ? Math.min(30, Math.pow(2, t.streak)) : 1;
    data.revision43[q.id] = { due: Date.now() + interval * V6DAY, level: "auto" };
    if (["multi", "match", "drag"].includes(q.kind)) {
      let p =
        q.kind === "multi"
          ? Math.max(
              0,
              q.a.filter((i) => sel.includes(i)).length - sel.filter((i) => !q.a.includes(i)).length,
            )
          : sel.filter((x, i) => x === i).length;
      r.partial = [p, q.kind === "multi" ? q.a.length : q.opts.length];
    }
  }
  r.prompt = prompt60(q);
  store();
  if (r.partial) {
    let el = document.createElement("p");
    el.className = "tiny";
    el.textContent = `Learning credit: ${r.partial[0]}/${r.partial[1]} components correct (full mastery still requires every component).`;
    app.querySelector(".feedback")?.append(el);
  }
};
rateRecall = function (level) {
  if (!session?.checked || session.finished) return;
  let r = session.answers.at(-1);
  if (r.skip) return;
  let q = current(),
    st = data.stats60?.[q.id]?.streak || 1,
    days = r.correct
      ? Math.min(
          30,
          Math.max(1, Math.round(Math.pow(2, st) * (level === "easy" ? 2 : level === "okay" ? 1 : 0.5))),
        )
      : 1;
  data.revision43[q.id] = { due: Date.now() + days * V6DAY, level };
  store();
  document
    .querySelectorAll(".confidence button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.level === level)));
  let e = document.querySelector("#confidenceNote");
  if (e) e.textContent = `Next review in ${days} day(s).`;
};
// Persistent mock examination with one question per screen, absolute deadline and history.
let examActive60 = false;
const nav60 = nav;
nav = function (v) {
  if (examActive60) {
    clearInterval(clock50);
    examActive60 = false;
    store();
  }
  return nav60(v);
};
function mockSetup60() {
  nav("exam");
  v6ensure();
  if (data.mock60) {
    mockRender50();
    return;
  }
  app.innerHTML = `<section class="hero"><h1>Timed practice examination</h1><p>Original Chapter 12 questions. Answers and explanations are withheld until submission.</p><label>Questions <select id="mockCount60"><option>10</option><option selected>20</option><option>30</option></select></label><label>Duration (minutes) <select id="mockMinutes60"><option>10</option><option selected>20</option><option>30</option><option>45</option></select></label><button class="primary" onclick="mockStart60()">Begin examination</button> <button onclick="history60()">Examination history</button></section>`;
}
mockStart50 = mockSetup60;
function mockStart60() {
  let count = +document.querySelector("#mockCount60").value,
    minutes = +document.querySelector("#mockMinutes60").value,
    ids = shuffle(Q.filter((q) => q.kind === "mc"))
      .slice(0, count)
      .map((q) => q.id);
  data.mock60 = {
    ids,
    orders: ids.map((i) => freshChoiceOrder53("q" + i, Q[i].opts)),
    answers: {},
    flags: [],
    pos: 0,
    started: Date.now(),
    end: Date.now() + minutes * 60000,
    minutes,
  };
  store();
  mockRender50();
}
function mockTick60() {
  let m = data.mock60;
  if (!m || !examActive60) return;
  let n = Math.max(0, Math.ceil((m.end - Date.now()) / 1000)),
    e = document.querySelector("#mockClock50");
  if (e) e.textContent = Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
  if (!n) mockFinish50();
}
function mockChoose60(j) {
  let m = data.mock60;
  if (!m || Date.now() >= m.end) {
    mockFinish50();
    return;
  }
  m.answers[m.pos] = j;
  store();
  mockRender50();
}
function mockJump60(i) {
  data.mock60.pos = i;
  store();
  mockRender50();
}
function mockFlag60() {
  let m = data.mock60;
  m.flags = m.flags.includes(m.pos) ? m.flags.filter((i) => i !== m.pos) : [...m.flags, m.pos];
  store();
  mockRender50();
}
function mockLeave60() {
  if (confirm("Leave this exam? Answers are saved, but the timer continues.")) go("home");
}
mockRender50 = function () {
  let m = data.mock60;
  if (!m) return mockSetup60();
  if (Date.now() >= m.end) return mockFinish50();
  examActive60 = true;
  fit(false);
  let i = m.pos,
    q = Q[m.ids[i]];
  app.innerHTML = `<section class="hero"><div class="row"><h2 class="grow">Timed mock · ${i + 1}/${m.ids.length}</h2><strong id="mockClock50" role="timer"></strong></div><p>${Object.keys(m.answers).length}/${m.ids.length} answered · ${m.flags.length} flagged · no answer feedback yet</p><div class="mock-grid60">${m.ids.map((_, k) => `<button class="${k === i ? "current60" : ""} ${Object.hasOwn(m.answers, k) ? "answered60" : ""} ${m.flags.includes(k) ? "flag60" : ""}" aria-label="Question ${k + 1}${Object.hasOwn(m.answers, k) ? ", answered" : ""}${m.flags.includes(k) ? ", flagged" : ""}" onclick="mockJump60(${k})">${k + 1}${m.flags.includes(k) ? " ⚑" : ""}</button>`).join("")}</div></section><article class="card exam-card"><h2>${esc(q.p)}</h2>${q.photo ? bookImage(q.photo) : q.visual ? visual(q.visual) : ""}<div class="options">${m.orders[i].map((j, k) => `<button class="option ${m.answers[i] === j ? "selected" : ""}" aria-pressed="${m.answers[i] === j}" onclick="mockChoose60(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(q.opts[j])}</button>`).join("")}</div><div class="row" style="margin-top:16px"><button ${i === 0 ? "disabled" : ""} onclick="mockJump60(${i - 1})">← Previous</button><button onclick="mockFlag60()">${m.flags.includes(i) ? "Remove flag" : "⚑ Flag for review"}</button><button ${i === m.ids.length - 1 ? "disabled" : ""} onclick="mockJump60(${i + 1})">Next →</button></div></article><div class="row section"><button onclick="mockLeave60()">Save & leave</button><button class="primary" onclick="if(confirm('Submit examination now? Unanswered questions receive zero.'))mockFinish50()">Submit exam</button></div>`;
  clearInterval(clock50);
  clock50 = setInterval(mockTick60, 500);
  mockTick60();
};
mockFinish50 = function () {
  let m = data.mock60;
  if (!m) return;
  clearInterval(clock50);
  examActive60 = false;
  let score = m.ids.filter((id, i) => m.answers[i] === Q[id].a).length;
  data.history60.unshift({ ...m, score, finished: Date.now() });
  data.history60 = data.history60.slice(0, 50);
  data.mock60 = null;
  store();
  haptic("complete");
  mockResult60(data.history60[0]);
};
function mockResult60(m) {
  nav("exam");
  app.innerHTML = `<section class="hero"><h1>${m.score}/${m.ids.length}</h1><p>${Math.round((100 * m.score) / m.ids.length)}% · Original practice questions, not an official grade.</p><button onclick="history60()">Exam history</button> <button onclick="go('home')">Home</button></section>${m.ids
    .map((id, i) => {
      let q = Q[id],
        ok = m.answers[i] === q.a;
      return `<article class="card exam-card ${ok ? "mock-good52" : "mock-bad52"}"><b>${ok ? "✓" : "✗"} ${esc(q.p)}</b>${q.photo ? bookImage(q.photo) : q.visual ? visual(q.visual) : ""}<p>Your answer: ${esc(q.opts[m.answers[i]] || "Unanswered")}</p><p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`;
    })
    .join("")}`;
}
function history60() {
  nav("exam");
  app.innerHTML = `<section class="hero"><h1>Exam history</h1><p>Up to 50 completed mock exams saved on this browser.</p><button onclick="mockSetup60()">${data.mock60 ? "Resume exam" : "New mock"}</button> <button onclick="go('home')">Home</button></section><div class="card">${data.history60.map((m, i) => `<div class="review row"><div class="grow"><b>${new Date(m.finished).toLocaleString()}</b><p>${m.score}/${m.ids.length} · ${Math.round((100 * m.score) / m.ids.length)}%</p></div><button onclick="mockResult60(data.history60[${i}])">Review</button></div>`).join("") || "No completed mocks yet."}</div>`;
}
// Intercept navigation before actions can replace the active exam. No loss of answers.
document.addEventListener(
  "click",
  (e) => {
    if (!examActive60) return;
    let b = e.target.closest("button");
    if (!b) return;
    if (b.closest("header") || b.closest(".footer-nav")) {
      if (b.id === "saveBadge" || b.classList.contains("gear")) return;
      if (!confirm("Leave this exam? Your answers are saved and the timer continues.")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  },
  true,
);
// Four transparent cognitive-demand categories (heuristic, not psychometrically calibrated).
function level60(q) {
  if (
    /investigation|dependent variable|controlled|control variable|data|graph|experiment|conclusion|reliab/i.test(
      q.p,
    )
  )
    return 4;
  if (
    /during|bright light|dim light|distant object|near object|horizontal|unilateral|exercise|predict|placed|receives/i.test(
      q.p,
    ) ||
    q.kind === "order"
  )
    return 3;
  if (
    /why|how|function|change|difference|compare|response/i.test(q.p) ||
    ["multi", "match", "drag"].includes(q.kind)
  )
    return 2;
  return 1;
}
const levels60 = ["Remember", "Understand", "Apply", "Analyse"];
function retrySkipped60() {
  let ids = Object.keys(data.skipped60 || {})
    .map(Number)
    .filter(v6id);
  if (!ids.length) {
    alert("No skipped cards awaiting retry.");
    return;
  }
  round50(ids, "skipped60");
}
function adaptive60() {
  nav("home");
  app.innerHTML = `<section class="hero"><h1>Adaptive mastery practice</h1><p>Choose a topic and cognitive level. Incorrect and unseen cards take priority.</p><label>Topic <select id="adaptiveTopic60"><option value="all">All topics</option>${topics.map((t, i) => `<option value="${i}">${esc(t)}</option>`).join("")}</select></label><label>Level <select id="adaptiveLevel60"><option value="0">Recommended level</option>${levels60.map((l, i) => `<option value="${i + 1}">${i + 1} · ${l}</option>`).join("")}</select></label><button class="primary" onclick="adaptiveRun60()">Start practice</button></section>`;
}
function adaptiveRun60() {
  let t = document.querySelector("#adaptiveTopic60").value,
    l = +document.querySelector("#adaptiveLevel60").value,
    p = Q.filter((q) => t === "all" || q.t === +t);
  if (!l) {
    l =
      [1, 2, 3, 4].find((x) => {
        let qs = p.filter((q) => level60(q) === x);
        return qs.length && qs.filter((q) => data.records[q.id]?.correct).length / qs.length < 0.8;
      }) || 4;
  }
  let pool = p.filter((q) => level60(q) === l);
  if (!pool.length) {
    alert("No questions at this level for the selected topic. Select another level.");
    return;
  }
  let rank = (q) => (data.records[q.id]?.correct === false ? 0 : !data.records[q.id] ? 1 : 2);
  round50(
    shuffle(pool)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 15)
      .map((q) => q.id),
    "adaptive50",
  );
}
adaptive50 = adaptive60;
function diagnostic60(post = false) {
  v6ensure();
  let d = data.diagnostic60;
  if (post && !d.pre) {
    alert("Complete the pre-test first.");
    return;
  }
  let ids = post
    ? d.pre.ids
    : topics.flatMap((_, i) =>
        shuffle(Q.filter((q) => q.t === i && ["mc", "tf"].includes(q.kind) && !q.photo && !q.visual))
          .slice(0, 3)
          .map((q) => q.id),
      );
  round50(ids, post ? "post60" : "pre60");
}
diagnostic50 = function () {
  nav("home");
  app.innerHTML = `<section class="hero"><h1>Diagnostic assessment</h1><p>Pre-test and post-test use the same questions, with independently randomised options. Compare learning gains; this is a practice measure, not a formal exam.</p><button onclick="diagnostic60(false)">Start new pre-test</button> <button ${data.diagnostic60?.pre ? "" : "disabled"} onclick="diagnostic60(true)">Post-test</button><p>${data.diagnostic60?.pre ? "Pre-test: " + data.diagnostic60.pre.score + "/" + data.diagnostic60.pre.ids.length : ""} ${data.diagnostic60?.post ? "· Post-test: " + data.diagnostic60.post.score + "/" + data.diagnostic60.post.ids.length : ""}</p></section>`;
};
const results60 = results;
results = function () {
  if (["pre60", "post60"].includes(session.t)) {
    let k = session.t === "pre60" ? "pre" : "post";
    if (!session.diagSaved60) {
      if (k === "pre") data.diagnostic60 = {};
      data.diagnostic60[k] = {
        ids: session.ids.slice(),
        score: session.answers.filter((r) => r.correct).length,
        date: Date.now(),
      };
      session.diagSaved60 = true;
      store();
    }
  }
  results60();
  if (["pre60", "post60"].includes(session.t)) {
    let b = app.querySelector('[onclick="start(session.t,session.n)"]');
    if (b) b.setAttribute("onclick", "diagnostic50()");
  }
};
const report60 = report50;
report50 = function () {
  report60();
  let s = Object.values(data.stats60 || {}),
    n = s.reduce((a, r) => a + r.attempts, 0),
    c = s.reduce((a, r) => a + r.correct, 0);
  let el = document.createElement("section");
  el.className = "card section";
  el.innerHTML = `<h2>Mastery and learning history</h2><p>Latest correct: ${Q.filter((q) => data.records[q.id]?.correct).length}/${Q.length} · Theory checkpoints passed: ${Object.keys(data.learned).length}/${LESSONS.length}</p><p>Skipped (not scored): ${Object.keys(data.skipped60 || {}).length} · First-attempt accuracy since v6: ${s.length ? Math.round((100 * s.filter((r) => r.first).length) / s.length) + "%" : "—"} · All-attempt accuracy since v6: ${n ? Math.round((100 * c) / n) + "%" : "—"}</p><p>Topic mastery target: 80% of all topic cards currently correct.</p>${topics
    .map((t, i) => {
      let qs = Q.filter((q) => q.t === i),
        p = Math.round((100 * qs.filter((q) => data.records[q.id]?.correct).length) / qs.length);
      return `<p><b>${esc(t)}</b> · ${p}% ${p >= 80 ? "✓ Target reached" : "· Keep practising"}</p>`;
    })
    .join(
      "",
    )}<button onclick="history60()">Exam history (${data.history60.length})</button> <button onclick="diagnostic50()">Pre/post-test</button><p class="tiny muted">Attempt history starts with v6.0; previous versions did not retain these details.</p>`;
  app.append(el);
};
// Additional quantitative inquiry activity: explicitly illustrative data, not a human measurement.
const lab60 = lab;
lab = function () {
  lab60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Investigation studio · pupil response</h2><p>Explore an illustrative relationship between light intensity and pupil diameter. Predict, change the independent variable, record readings, and explain the trend.</p><label>Relative light intensity <strong id="lightVal60">50%</strong><input id="light60" type="range" min="0" max="100" step="10" value="50" oninput="lightUpdate60()"></label><div id="lightPlot60"></div><div class="row"><button onclick="lightRecord60()">Record reading</button><button onclick="lightClear60()">Clear readings</button></div><div id="lightData60"></div><details><summary>Experimental variables and interpretation</summary><p>Independent: light intensity. Dependent: pupil diameter. Controls in a real investigation could include adaptation time, distance, and the same participant. The simulated values below are illustrative, not measured clinical data.</p></details>`;
  app.append(e);
  lightUpdate60();
  lightTable60();
};
function lightDiameter60(x) {
  return +(8 - 5 * Math.sqrt(x / 100)).toFixed(2);
}
function lightUpdate60() {
  let x = +document.querySelector("#light60").value,
    d = lightDiameter60(x);
  document.querySelector("#lightVal60").textContent = x + "%";
  document.querySelector("#lightPlot60").innerHTML =
    `<svg viewBox="0 0 320 140" role="img" aria-label="Illustrative pupil diameter ${d} millimetres"><circle cx="160" cy="70" r="60" fill="#548d81"/><circle cx="160" cy="70" r="${d * 6}" fill="#172a35"/><text x="160" y="136" text-anchor="middle" fill="currentColor">${d} mm · illustrative</text></svg>`;
}
function lightRecord60() {
  let x = +document.querySelector("#light60").value;
  data.light60 ??= [];
  data.light60.push([x, lightDiameter60(x)]);
  data.light60 = data.light60.slice(-30);
  store();
  lightTable60();
}
function lightClear60() {
  data.light60 = [];
  store();
  lightTable60();
}
function lightTable60() {
  let a = Array.isArray(data.light60) ? data.light60 : [];
  let sorted = a.slice().sort((a, b) => a[0] - b[0]);
  document.querySelector("#lightData60").innerHTML =
    `<svg viewBox="0 0 320 180" role="img" aria-label="Graph of recorded illustrative pupil diameter against relative light intensity"><path d="M35 12V145H300" fill="none" stroke="currentColor"/><text x="165" y="172" text-anchor="middle" fill="currentColor" font-size="11">Relative light intensity (%)</text><text x="40" y="10" fill="currentColor" font-size="10">Diameter (mm)</text>${[0, 50, 100].map((x) => `<text x="${35 + 2.65 * x}" y="158" fill="currentColor" font-size="10">${x}</text>`).join("")}${[0, 4, 8].map((y) => `<text x="18" y="${145 - y * 15}" fill="currentColor" font-size="10">${y}</text>`).join("")}<polyline points="${sorted.map(([x, y]) => `${35 + x * 2.65},${145 - y * 15}`).join(" ")}" fill="none" stroke="#087f72" stroke-width="2"/>${sorted.map(([x, y]) => `<circle cx="${35 + x * 2.65}" cy="${145 - y * 15}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th>Intensity (%)</th><th>Diameter (mm)</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
}
// Add a second progressive hint and learning-credit display on subsequent rendering.
const render60 = render;
render = function (...args) {
  render60(...args);
  if (!session || session.finished) return;
  let q = current(),
    card = app.querySelector(".question-card");
  if (!card) return;
  let h = card.querySelector("h2");
  if (h && q.kind === "label") h.textContent = prompt60(q);
  let ey = card.querySelector(".eyebrow");
  if (ey) ey.textContent += " · " + levels60[level60(q) - 1];
  if (!session.checked) {
    let d = card.querySelector(".worked-details");
    if (d) {
      let x = document.createElement("details");
      x.innerHTML = `<summary>More help · recall the principle</summary><p>${esc(q.e)}</p><p class="tiny muted">This explanation may reveal part of the answer.</p>`;
      d.append(x);
    }
  } else if (session.answers.at(-1)?.skip) {
    card.querySelector(".recall-box")?.remove();
    let f = card.querySelector(".feedback b");
    if (f) f.textContent = "Skipped — not scored";
  }
  if (session.checked) {
    card.querySelectorAll(".option.correct,.option.wrong").forEach((b) => {
      if (!b.querySelector(".result60")) {
        let t = document.createElement("span");
        t.className = "result60";
        t.textContent = b.classList.contains("correct") ? "✓ Correct" : "✗ Incorrect";
        b.append(t);
      }
    });
  }
  card.querySelector(".feedback")?.setAttribute("role", "status");
};
const home60 = home;
home = function () {
  v6ensure();
  home60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Mastery learning · v6.0</h2><p>Choose targeted practice, compare diagnostic results, or continue a saved examination.</p><div class="row"><button onclick="adaptive60()">Cognitive levels</button><button onclick="diagnostic50()">Pre / post-test</button><button onclick="mockSetup60()">${data.mock60 ? "Resume saved mock" : "Start timed mock"}</button><button onclick="history60()">Exam history</button><button onclick="teacher50()">Teacher mode</button><button onclick="retrySkipped60()">Retry skipped (${Object.keys(data.skipped60).length})</button></div>`;
  app.querySelector(".hero").after(e);
};
function theme60(dark) {
  document.documentElement.classList.toggle("dark60", dark);
  try {
    localStorage.setItem(KEY + ".dark60", dark ? "on" : "off");
  } catch {}
}
try {
  theme60(localStorage.getItem(KEY + ".dark60") === "on");
} catch {}
const open60 = openSettings;
openSettings = function () {
  open60();
  let e = document.querySelector("#dark60");
  if (e) e.checked = document.documentElement.classList.contains("dark60");
};
// For saved rounds originating in older versions, retain original marker mapping until the next card.

// v6.1: separate diagnostic assessment, robust grading, inquiry and accessibility.
const v61grade = grade;
grade = function (q, s) {
  if (["match", "drag", "order"].includes(q.kind) && !v6perm(s, q.opts.length)) return false;
  if (
    q.kind === "multi" &&
    (!Array.isArray(s) ||
      new Set(s).size !== s.length ||
      s.some((i) => !Number.isInteger(i) || i < 0 || i >= q.opts.length))
  )
    return false;
  if (["mc", "tf", "label", "hot"].includes(q.kind) && !Number.isInteger(s)) return false;
  return v61grade(q, s);
};
function diagValid61(m) {
  return (
    v6obj(m) &&
    ["pre", "post"].includes(m.phase) &&
    Array.isArray(m.ids) &&
    m.ids.length === 15 &&
    new Set(m.ids).size === 15 &&
    m.ids.every((i) => v6id(i) && ["mc", "tf"].includes(Q[i].kind) && !Q[i].photo && !Q[i].visual) &&
    Array.isArray(m.orders) &&
    m.orders.length === 15 &&
    m.orders.every((o, i) => v6perm(o, Q[m.ids[i]].opts.length)) &&
    v6obj(m.answers) &&
    Object.entries(m.answers).every(
      ([i, a]) =>
        Number.isInteger(+i) &&
        +i >= 0 &&
        +i < 15 &&
        Number.isInteger(a) &&
        a >= 0 &&
        a < Q[m.ids[+i]].opts.length,
    ) &&
    Number.isInteger(m.pos) &&
    m.pos >= 0 &&
    m.pos < 15
  );
}
function ensure61() {
  if (data.diagRun61 && !diagValid61(data.diagRun61)) data.diagRun61 = null;
  if (!v6obj(data.inquiry61)) data.inquiry61 = {};
}
ensure61();
let diagActive61 = false;
const nav61 = nav;
nav = function (v) {
  diagActive61 = false;
  return nav61(v);
};
function diagnostic61() {
  nav("home");
  ensure61();
  let d = data.diagnostic60 || {},
    pre = d.pre,
    post = d.post;
  app.innerHTML = `<section class="hero"><div class="eyebrow">Assessment for learning</div><h1>Independent diagnostic assessment</h1><p>15 questions, three from each topic. No hints or answer feedback during either test. Results do not change practice XP, mastery or review queues.</p><p>Complete the pre-test, study the chapter, then take the same questions with shuffled options in the post-test. Individual answers are revealed only after the post-test.</p><div class="row"><button class="primary" onclick="diagStart61('pre')">${data.diagRun61?.phase === "pre" ? "Resume pre-test" : "Start new pre-test"}</button><button ${pre ? "" : "disabled"} onclick="diagStart61('post')">${data.diagRun61?.phase === "post" ? "Resume post-test" : "Start post-test"}</button></div>${pre ? `<p>Pre-test: ${pre.score}/15${post ? " · Post-test: " + post.score + "/15 · Change: " + (post.score - pre.score >= 0 ? "+" : "") + Math.round((100 * (post.score - pre.score)) / 15) + " percentage points" : ""}</p>` : ""}${post?.answers ? '<button onclick="diagReview61()">Review post-test answers</button>' : ""}<p class="tiny muted">Scores are practice indicators, not predicted examination grades. Reusing questions measures improvement on those items, not independent transfer.</p></section>`;
}
diagnostic50 = diagnostic61;
function diagStart61(phase) {
  let m = data.diagRun61;
  if (m?.phase === phase) {
    diagRender61();
    return;
  }
  if (m && !confirm("Replace the unfinished diagnostic?")) return;
  let pre = data.diagnostic60?.pre;
  if (
    phase === "post" &&
    (!pre ||
      pre.ids.length !== 15 ||
      !pre.ids.every((i) => v6id(i) && ["mc", "tf"].includes(Q[i].kind) && !Q[i].photo && !Q[i].visual))
  ) {
    alert("Please complete a new pre-test first.");
    return;
  }
  if (
    phase === "pre" &&
    pre &&
    !confirm("Start a new diagnostic pair? This replaces the previous pair when submitted.")
  )
    return;
  let ids =
    phase === "pre"
      ? topics.flatMap((_, i) =>
          shuffle(Q.filter((q) => q.t === i && ["mc", "tf"].includes(q.kind) && !q.photo && !q.visual))
            .slice(0, 3)
            .map((q) => q.id),
        )
      : pre.ids.slice();
  data.diagRun61 = {
    phase,
    ids,
    orders: ids.map((i) => freshChoiceOrder53("q" + i, Q[i].opts)),
    answers: {},
    pos: 0,
  };
  store();
  diagRender61();
}
function diagRender61() {
  nav("home");
  let m = data.diagRun61;
  if (!m) return diagnostic61();
  diagActive61 = true;
  let q = Q[m.ids[m.pos]];
  app.innerHTML = `<section class="hero"><h2>${m.phase === "pre" ? "Pre-test" : "Post-test"} · ${m.pos + 1}/15</h2><p>${Object.keys(m.answers).length}/15 answered · answers saved</p><div class="mock-grid60">${m.ids.map((_, i) => `<button aria-label="Question ${i + 1}${Object.hasOwn(m.answers, i) ? ", answered" : ""}" class="${i === m.pos ? "current60" : ""} ${Object.hasOwn(m.answers, i) ? "answered60" : ""}" onclick="diagJump61(${i})">${i + 1}</button>`).join("")}</div></section><article class="card"><h2 tabindex="-1" id="diagPrompt61">${esc(q.p)}</h2><div class="options">${m.orders[m.pos].map((j, k) => `<button class="option ${m.answers[m.pos] === j ? "selected" : ""}" aria-pressed="${m.answers[m.pos] === j}" onclick="diagChoose61(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(q.opts[j])}</button>`).join("")}</div><div class="row section"><button ${m.pos === 0 ? "disabled" : ""} onclick="diagJump61(${m.pos - 1})">Previous</button><button ${m.pos === 14 ? "disabled" : ""} onclick="diagJump61(${m.pos + 1})">Next</button><button onclick="go('home')">Save & leave</button><button class="primary" onclick="diagSubmit61()">Submit test</button></div></article>`;
}
function diagJump61(i) {
  data.diagRun61.pos = i;
  store();
  diagRender61();
  document.querySelector("#diagPrompt61")?.focus();
}
function diagChoose61(j) {
  let m = data.diagRun61;
  m.answers[m.pos] = j;
  store();
  document.querySelectorAll(".option").forEach((b, k) => {
    let on = m.orders[m.pos][k] === j;
    b.classList.toggle("selected", on);
    b.setAttribute("aria-pressed", String(on));
  });
  app.querySelector(".hero p").textContent = Object.keys(m.answers).length + "/15 answered · answers saved";
  app.querySelectorAll(".mock-grid60 button")[m.pos].classList.add("answered60");
}
function diagSubmit61() {
  let m = data.diagRun61;
  if (!m || !confirm("Submit " + m.phase + "-test? Unanswered questions receive zero.")) return;
  let score = m.ids.filter((id, i) => m.answers[i] === Q[id].a).length;
  if (m.phase === "pre") data.diagnostic60 = {};
  data.diagnostic60[m.phase] = { ids: m.ids.slice(), score, date: Date.now(), answers: { ...m.answers } };
  data.diagRun61 = null;
  store();
  diagnostic61();
}
function diagReview61() {
  let m = data.diagnostic60?.post;
  if (!m?.answers) return;
  nav("home");
  app.innerHTML = `<section class="hero"><h1>Post-test review · ${m.score}/15</h1><button onclick="diagnostic61()">Diagnostic results</button></section>${m.ids
    .map((id, i) => {
      let q = Q[id],
        ok = m.answers[i] === q.a;
      return `<article class="card section"><b>${ok ? "✓ Correct" : "✗ Incorrect or unanswered"} · ${esc(q.p)}</b><p>Your answer: ${esc(q.opts[m.answers[i]] ?? "Unanswered")}</p><p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`;
    })
    .join("")}`;
}
// More explicit misconception feedback, authored for common high-value concepts.
const distract61 = {
  0: [
    "",
    "Receptors detect a stimulus; they do not carry out the response.",
    "Relay neurones link neurones in the CNS.",
    "Sensory neurones carry impulses towards the CNS.",
  ],
  1: [
    "",
    "Spinal nerves belong to the peripheral nervous system.",
    "Peripheral nerves are not part of the CNS.",
    "The brain is part of the CNS; peripheral nerves are not.",
  ],
  5: [
    "",
    "Electrical signals travel along neurones; chemical messengers cross this gap.",
    "Receptor proteins remain on the receiving membrane.",
    "Vesicles release transmitter; they do not cross the gap intact.",
  ],
  10: [
    "",
    "Circular muscles must contract to constrict the pupil.",
    "This combination dilates the pupil.",
    "The two muscle sets act antagonistically.",
  ],
  12: [
    "",
    "Ciliary contraction reduces tension on the ligaments.",
    "This describes focusing on a distant object.",
    "Ciliary relaxation increases ligament tension.",
  ],
  20: [
    "",
    "The shaded side accumulates more auxin in the syllabus model.",
    "Unequal auxin distribution leads to unequal elongation.",
    "The light direction determines the shaded side here.",
  ],
  52: [
    "",
    "Insulin lowers blood glucose.",
    "Oestrogen is a reproductive hormone.",
    "Testosterone is a reproductive hormone.",
  ],
};
const render61 = render;
render = function (...args) {
  render61(...args);
  if (!session || session.finished) return;
  let q = current(),
    card = app.querySelector(".question-card");
  if (!card) return;
  let h = card.querySelector("h2");
  if (h) {
    h.tabIndex = -1;
    h.id = "prompt61";
  }
  card
    .querySelectorAll(".match select")
    .forEach((e, i) => e.setAttribute("aria-label", "Match " + q.opts[i][0]));
  if (q.kind === "multi")
    card
      .querySelectorAll(".option")
      .forEach((b, i) => b.setAttribute("aria-pressed", String(session.sel.includes(session.order[i]))));
  let bar = app.querySelector(".feed>.bar");
  if (bar) {
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Practice round progress");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", session.ids.length);
    bar.setAttribute("aria-valuenow", session.i + (session.checked ? 1 : 0));
  }
  if (session.checked && !session.answers.at(-1)?.skip && distract61[q.id]) {
    let d = document.createElement("details");
    d.className = "worked-details";
    d.innerHTML = `<summary>Why the other options are incorrect</summary>${session.order
      .filter((i) => i !== q.a)
      .map((i) => `<p><b>${esc(q.opts[i])}</b> — ${esc(distract61[q.id][i])}</p>`)
      .join("")}`;
    card.querySelector(".feedback")?.append(d);
  }
};
const next61 = next;
next = function () {
  next61();
  document.querySelector("#prompt61")?.focus({ preventScroll: true });
};
// Two additional inquiry models with saved readings and explicit model limitations.
const inquiryModels61 = {
  syn: {
    title: "Synapse model · diffusion distance",
    variable: "Relative gap width (model units)",
    unit: "Relative diffusion time (model units)",
    min: 1,
    max: 5,
    step: 1,
    start: 2,
    calc: (x) => x * x,
    explain:
      "In this simplified diffusion model, characteristic diffusion time is proportional to distance squared. Real synapses have narrow gaps and transmission also depends on release and receptor binding. This is a mathematical illustration, not a measured synaptic delay.",
    control: "Keep the diffusion coefficient and temperature constant in the model.",
  },
  plant: {
    title: "Plant growth model · unilateral light",
    variable: "Relative light imbalance (%)",
    unit: "Illustrative shoot curvature (°)",
    min: 0,
    max: 100,
    step: 10,
    start: 50,
    calc: (x) => Math.round((60 * x) / 100),
    explain:
      "One-sided light can cause auxin to accumulate on the shaded side of a shoot. Greater elongation on that side bends the shoot towards light. The linear curve is an illustrative assumption, not a measured plant response.",
    control: "Keep species, starting size, exposure duration, water and temperature constant.",
  },
};
function inquiryMarkup61(k) {
  let m = inquiryModels61[k];
  return `<section class="card section inquiry61"><h2>${esc(m.title)}</h2><p>${esc(m.explain)}</p><label for="range61${k}">${esc(m.variable)} <strong id="val61${k}"></strong></label><input id="range61${k}" type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${m.start}" oninput="inquiryUpdate61('${k}')"><p id="out61${k}" role="status"></p><div class="row"><button onclick="inquiryRecord61('${k}')">Record reading</button><button onclick="inquiryClear61('${k}')">Clear readings</button></div><div id="graph61${k}"></div><details><summary>Variables and evaluation</summary><p>Independent: ${esc(m.variable)}. Dependent: ${esc(m.unit)}. Controls: ${esc(m.control)}</p><p>Explain the trend, identify one limitation of this model, and suggest how real measurements could be obtained.</p></details></section>`;
}
function inquiryUpdate61(k) {
  let m = inquiryModels61[k],
    x = +document.querySelector("#range61" + k).value;
  document.querySelector("#val61" + k).textContent = x;
  document.querySelector("#out61" + k).textContent = m.unit + ": " + m.calc(x);
}
function inquiryRecord61(k) {
  let m = inquiryModels61[k],
    x = +document.querySelector("#range61" + k).value;
  let a = (data.inquiry61[k] ??= []);
  a.push([x, m.calc(x)]);
  data.inquiry61[k] = a.slice(-30);
  store();
  inquiryGraph61(k);
}
function inquiryClear61(k) {
  if (!confirm("Clear saved readings for this model?")) return;
  data.inquiry61[k] = [];
  store();
  inquiryGraph61(k);
}
function inquiryGraph61(k) {
  let m = inquiryModels61[k],
    a = data.inquiry61[k] || [],
    max = m.calc(m.max),
    px = (x) => 40 + ((x - m.min) / (m.max - m.min)) * 255,
    py = (y) => 145 - (y / max) * 120;
  document.querySelector("#graph61" + k).innerHTML =
    `<svg viewBox="0 0 330 175" role="img" aria-label="Graph of recorded model readings; data also in table"><path d="M40 20V145H295" stroke="currentColor" fill="none"/>${[0, 0.5, 1].map((f) => `<text x="33" y="${py(max * f) + 4}" text-anchor="end" fill="currentColor" font-size="10">${max * f}</text><text x="${px(m.min + (m.max - m.min) * f)}" y="160" text-anchor="middle" fill="currentColor" font-size="10">${m.min + (m.max - m.min) * f}</text>`).join("")}<polyline points="${a
      .slice()
      .sort((u, v) => u[0] - v[0])
      .map(([x, y]) => px(x) + "," + py(y))
      .join(
        " ",
      )}" stroke="#087f72" stroke-width="2" fill="none"/>${a.map(([x, y]) => `<circle cx="${px(x)}" cy="${py(y)}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th scope="col">${esc(m.variable)}</th><th scope="col">${esc(m.unit)}</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
}
const lab61 = lab;
lab = function () {
  lab61();
  ensure61();
  for (let k of Object.keys(inquiryModels61)) {
    let e = document.createElement("div");
    e.innerHTML = inquiryMarkup61(k);
    app.append(e);
    inquiryUpdate61(k);
    inquiryGraph61(k);
  }
};
// Validate new fields and prevent malformed saved selections from being marked.
const backup61 = v6validBackup;
v6validBackup = function (d) {
  if (!backup61(d)) return false;
  if (d.diagRun61 != null && !diagValid61(d.diagRun61)) return false;
  if (
    d.inquiry61 !== undefined &&
    (!v6obj(d.inquiry61) ||
      !Object.entries(d.inquiry61).every(([k, a]) => {
        let m = inquiryModels61[k];
        return (
          m &&
          Array.isArray(a) &&
          a.length <= 30 &&
          a.every(
            (r) =>
              Array.isArray(r) &&
              r.length === 2 &&
              Number.isFinite(r[0]) &&
              r[0] >= m.min &&
              r[0] <= m.max &&
              r[1] === m.calc(r[0]),
          )
        );
      }))
  )
    return false;
  if (d.session && !d.session.finished) {
    let q = Q[d.session.ids[d.session.i]],
      s = d.session.sel;
    if (q.kind === "order" && !v6perm(s, q.opts.length)) return false;
    if (["match", "drag"].includes(q.kind) && (!Array.isArray(s) || s.length !== q.opts.length)) return false;
  }
  return true;
};
const home61 = home;
home = function () {
  ensure61();
  home61();
  let e = app.querySelector(".hero+.section h2");
  if (e) e.textContent = "Mastery learning · v6.1";
};

applyFonts();
store();
go("home");
