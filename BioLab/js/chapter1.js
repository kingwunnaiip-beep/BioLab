let account12 = null;
const app = document.querySelector("#app"),
  KEY = "biolab.ch1.v42",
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
};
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
    localStorage.setItem(account12 ? KEY + ".student." + account12.id : KEY, JSON.stringify(data));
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
  let b = new Blob([JSON.stringify({ chapter: 1, version: 42, data, fonts }, null, 2)], {
      type: "application/json",
    }),
    u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch1-v42-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
async function importData(el) {
  try {
    let f = el.files[0];
    if (!f) return;
    let x = JSON.parse(await f.text());
    if (
      x.chapter !== 1 ||
      x.version !== 42 ||
      !x.data?.records ||
      !x.data?.days ||
      !Number.isFinite(x.data.xp) ||
      x.data.session?.ids?.some((i) => !Q[i])
    )
      throw Error("Invalid Chapter 1 backup");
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
    alert("Could not import this Chapter 1 backup.");
  } finally {
    el.value = "";
  }
}
function resetProgress() {
  if (confirm("Reset all Chapter 1 study progress? Font preferences will be kept.")) {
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
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core & Extended</div><h1>Characteristics &<br><span style="color:var(--mint)">classification.</span></h1><p class="muted">Chapter 1 · Learn biology one card at a time. Interactive models, dichotomous keys, quick challenges and exam-style practice.</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 1 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="go('review')">Review Practice & Learn</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on Cambridge IGCSE Biology (0610) Chapter 1 (Coursebook 4th ed., pp. 2–23). Original questions, shaded animated models, vector teaching diagrams and illustrative data; not official Cambridge questions.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted">${saveOK ? "Progress is saved in this browser." : "Browser storage unavailable. Export a backup."} · Level ${1 + Math.floor(data.xp / 100)}</p>`;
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
  app.innerHTML = `<div class="feed"><div class="feedtop"><span class="eyebrow">Study feed · ${session.i + 1}/${session.ids.length}</span><span class="tiny muted">Level ${1 + Math.floor(data.xp / 100)}</span></div><div class="bar"><i style="width:${(100 * (session.i + (c ? 1 : 0))) / session.ids.length}%"></i></div><article class="question-card ${animate ? "appear" : ""}"><div class="eyebrow">${topics[q.t]} · ${type}</div><h2>${esc(q.p)}</h2>${q.diagram ? quizDiagram(q, c, s) : q.visual ? visual(q.visual) : ""}${controls}${!c ? `<div class="row" style="margin-top:15px"><button class="small" onclick="check(true)">Skip</button>${!["mc", "tf", "hot", "label"].includes(q.kind) ? '<button class="primary grow" onclick="check()">Check answer</button>' : '<span class="muted tiny">Tap an answer</span>'}</div>` : `<div class="feedback ${r.correct ? "" : "bad"}"><b>${r.correct ? "✓ Correct!" : r.skip ? "Skipped · learn the answer" : "Not quite — keep going"} ${r.points ? " · +" + r.points + " XP" : ""}</b><p class="answer">${esc(answer(q))}</p><p>${esc(q.e)}</p></div><button class="swipe" id="swipe" onclick="next()">${session.i === session.ids.length - 1 ? "Finish round" : "Next card"}</button>`}</article><p class="tiny muted" style="text-align:center">${c ? "Review the explanation before continuing." : "No timer. Think before you answer."}</p></div>`;
}
function results() {
  let a = session.answers,
    c = a.filter((x) => x.correct).length;
  app.innerHTML = `<div class="feed card"><div class="eyebrow">Round complete</div><h1 style="color:var(--mint)">${c}/${a.length}</h1><h3>${c === a.length ? "Excellent recall!" : "Every attempt helps you learn."}</h3><p>+${a.reduce((s, x) => s + x.points, 0)} XP this round. Take a break or review your errors.</p><div class="row"><button class="primary" onclick="start(session.t,session.n)">New round</button><button onclick="go('home')">Home</button></div><h2>Review</h2>${a.map((r) => `<div class="review"><span style="color:${r.correct ? "var(--mint)" : "var(--pink)"}">${r.correct ? "✓" : "○"}</span> ${esc(r.prompt || Q[r.id].p)}<p class="tiny muted">${esc(answer(Q[r.id]))} — ${esc(Q[r.id].e)}</p></div>`).join("")}</div>`;
}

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
      let parts = Array.from(card.children).filter(
        (x) => x !== f && !x.matches("h2,.eyebrow,.visual,.real-quiz"),
      );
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
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Biology teaching model">${b}</svg>`;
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
  const defs = `<defs><linearGradient id="stagebg" x2="0" y2="1"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></linearGradient><radialGradient id="tissue" cx=".3" cy=".28" r=".85"><stop stop-color="#fff0e0"/><stop offset=".55" stop-color="#ba8b7e"/><stop offset="1" stop-color="#60474a"/></radialGradient><radialGradient id="glass" cx=".28" cy=".22" r=".9"><stop stop-color="#e9feff"/><stop offset=".26" stop-color="#8ed7e7"/><stop offset=".73" stop-color="#4a91ad"/><stop offset="1" stop-color="#244b68"/></radialGradient><linearGradient id="muscle" x2=".2" y2="1"><stop stop-color="#d8a28e"/><stop offset=".46" stop-color="#9a414e"/><stop offset="1" stop-color="#4d2437"/></linearGradient><radialGradient id="purple" cx=".25" cy=".2"><stop stop-color="#efc6ff"/><stop offset=".58" stop-color="#9f76b3"/><stop offset="1" stop-color="#49375c"/></radialGradient><linearGradient id="plantGreen" x2=".8" y2=".2"><stop stop-color="#375e38"/><stop offset=".42" stop-color="#a6d175"/><stop offset=".72" stop-color="#659f56"/><stop offset="1" stop-color="#2d653e"/></linearGradient><linearGradient id="chitin" x2="0" y2="1"><stop stop-color="#f2c48d"/><stop offset=".5" stop-color="#b87641"/><stop offset="1" stop-color="#683d20"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe8a3"/><stop offset="1" stop-color="#c98e2b"/></linearGradient></defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="url(#stagebg)"/>${b}`.replace(
      /(id="|url\(#)(stagebg|tissue|glass|muscle|purple|plantGreen|chitin|gold)(?="|\))/g,
      (_, prefix, id) => prefix + id + suffix,
    ),
    600,
    h,
  );
}
const W = (x, y, s, z = 14) => T(x, y, s, "#f2f7fa", z);

// --- CHAPTER 1 INTERACTIVE SHADED ANIMATED SVG MODELS ---
function mrsgrenDiagram(mode = "living") {
  if (mode === "living") {
    return stage(
      `<rect x="135" y="48" width="330" height="184" rx="46" fill="url(#plantGreen)" stroke="#b8e59d" stroke-width="5"/>` +
        `<rect x="148" y="60" width="304" height="160" rx="38" fill="#1e4444" stroke="#85d2be" stroke-width="2"/>` +
        `<circle cx="245" cy="138" r="34" fill="url(#purple)" stroke="#e7ccfa" stroke-width="2"/>` +
        `${W(245, 142, "Nucleus", 12)}` +
        `<ellipse cx="365" cy="112" rx="34" ry="18" fill="url(#muscle)" stroke="#f0a8ad" stroke-width="2"/>` +
        `${W(365, 116, "Respiration", 11)}` +
        `<ellipse cx="365" cy="172" rx="38" ry="16" fill="url(#glass)" stroke="#b6f1f8" stroke-width="2"/>` +
        `${W(365, 176, "Metabolism", 11)}` +
        `${line("M42 112H142", "#ffe082", 4) + line("M132 105L144 112L132 119", "#ffe082", 3) + W(84, 96, "Nutrition", 12) + W(84, 132, "Glucose in", 11)}` +
        `${line("M456 172H556", "#ff9eb5", 4) + line("M546 165L558 172L546 179", "#ff9eb5", 3) + W(514, 155, "Excretion", 12) + W(514, 193, "CO₂ / waste out", 11)}` +
        `${pulse("M48 112H332", "#ffe082", 5, 2.6, 4) + pulse("M395 172H552", "#ff9eb5", 4, 2.4, 4) + pulse("M275 138Q320 112 332 112Q375 142 365 156", "#7ef5cf", 3, 2.2, 3)}` +
        `${W(300, 26, "Living cell · all 7 MRS GREN processes active", 15) + W(300, 264, "Permanent growth · sensitivity · reproduction · respiration", 13)}`,
      285,
    );
  }
  return stage(
    `<polygon points="300,66 362,102 362,174 300,210 238,174 238,102" fill="url(#purple)" stroke="#e4c9f7" stroke-width="4"/>` +
      `<path d="M270 120Q288 100 300 128T330 128Q312 162 292 150T270 165" fill="none" stroke="#ffdf78" stroke-width="4" stroke-linecap="round"/>` +
      `${[0, 60, 120, 180, 240, 300]
        .map((a) => {
          let rad = (a * Math.PI) / 180,
            x1 = 300 + Math.cos(rad) * 64,
            y1 = 138 + Math.sin(rad) * 64,
            x2 = 300 + Math.cos(rad) * 84,
            y2 = 138 + Math.sin(rad) * 84;
          return line(`M${x1} ${y1}L${x2} ${y2}`, "#c9e6ee", 3) + circle(x2, y2, 5, "#ffdf78");
        })
        .join("")}` +
      `${W(128, 118, "No cell membrane", 12) + W(128, 142, "No cytoplasm", 12) + W(128, 166, "No respiration", 12)}` +
      `${W(472, 118, "Protein coat only", 12) + W(472, 142, "DNA / RNA inside", 12) + W(472, 166, "Needs host cell", 12)}` +
      `${W(300, 26, "Virus particle · NOT a living organism", 15) + W(300, 264, "No independent metabolism, growth, excretion or respiration", 13)}`,
    285,
  );
}

function binomialDiagram(mode = "close") {
  const close = mode === "close";
  const seqA = "A T C G G C T A C G A T";
  const seqB = close ? "A T C G G C T A C G A C" : "G T A C G T A A T C G C";
  const aArr = seqA.split(" "),
    bArr = seqB.split(" ");
  let bars = aArr
    .map((ch, i) => {
      let same = ch === bArr[i],
        x = 140 + i * 30;
      return (
        `<rect x="${x - 11}" y="96" width="22" height="24" rx="5" fill="${same ? "#359e85" : "#b84d65"}"/><text x="${x}" y="113" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">${ch}</text>` +
        `<rect x="${x - 11}" y="132" width="22" height="24" rx="5" fill="${same ? "#359e85" : "#b84d65"}"/><text x="${x}" y="149" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">${bArr[i]}</text>` +
        (same
          ? ""
          : `<text x="${x}" y="174" fill="#ff9eb5" font-size="11" font-weight="800" text-anchor="middle">≠</text>`)
      );
    })
    .join("");
  let tree = close
    ? `${line("M160 245L260 212L360 245", "#8ce0c5", 4) + line("M260 212V190", "#8ce0c5", 4) + circle(260, 212, 6, "#ffdf78") + W(160, 264, "Panthera leo", 12) + W(360, 264, "Panthera tigris", 12) + W(485, 222, "Recent common ancestor", 12)}`
    : `${line("M120 245L260 192L400 245", "#f2b07e", 4) + circle(260, 192, 6, "#ffdf78") + W(120, 264, "Panthera leo", 12) + W(400, 264, "Canis lupus", 12) + W(495, 222, "Distant ancestor", 12)}`;
  return stage(
    `${W(300, 26, close ? "Same genus (Panthera) · 11/12 DNA bases match (92%)" : "Different families · 4/12 DNA bases match (33%)", 15)}` +
      `${W(72, 113, "Species 1", 12) + W(72, 149, "Species 2", 12)}${bars}${tree}` +
      `${pulse(close ? "M260 212L160 245" : "M260 192L120 245", "#ffdf78", 2, 2.4, 3) + pulse(close ? "M260 212L360 245" : "M260 192L400 245", "#ffdf78", 2, 2.4, 3)}`,
    285,
  );
}

function dichotomousDiagram(spec = "insect") {
  const meta = {
    insect: {
      name: "Insect (e.g. Apis)",
      legs: "3 pairs (6 legs)",
      ant: "1 pair antennae",
      path: ["1a: 3 pairs of legs", "2a: Head, thorax, abdomen", "→ INSECT"],
      col: "#72e0bc",
    },
    arachnid: {
      name: "Arachnid (e.g. Araneus)",
      legs: "4 pairs (8 legs)",
      ant: "0 antennae",
      path: ["1b: More than 3 pairs", "2b: 4 pairs, no antennae", "→ ARACHNID"],
      col: "#ffd479",
    },
    crustacean: {
      name: "Crustacean (e.g. Cancer)",
      legs: "5+ pairs (10+ legs)",
      ant: "2 pairs antennae",
      path: ["1b: More than 3 pairs", "3a: 2 pairs of antennae", "→ CRUSTACEAN"],
      col: "#7cd5f2",
    },
    myriapod: {
      name: "Myriapod (e.g. Lithobius)",
      legs: "Many pairs on segments",
      ant: "1 pair antennae",
      path: ["1b: More than 3 pairs", "3b: Long segmented body", "→ MYRIAPOD"],
      col: "#d7a9f2",
    },
  }[spec] || { name: "Insect", legs: "3 pairs", ant: "1 pair", path: ["1a", "2a", "INSECT"], col: "#72e0bc" };
  let body = "";
  if (spec === "insect")
    body =
      `<ellipse cx="110" cy="145" rx="18" ry="15" fill="url(#chitin)"/><ellipse cx="155" cy="145" rx="24" ry="19" fill="url(#chitin)"/><ellipse cx="215" cy="145" rx="34" ry="18" fill="url(#chitin)"/>` +
      line("M98 134Q78 112 62 112 M98 156Q78 178 62 178", "#f2cf9b", 3) +
      line(
        "M140 128L128 96 M155 126L155 92 M170 128L182 96 M140 162L128 194 M155 164L155 198 M170 162L182 194",
        "#f2cf9b",
        3,
      );
  else if (spec === "arachnid")
    body =
      `<ellipse cx="135" cy="145" rx="24" ry="20" fill="url(#chitin)"/><ellipse cx="195" cy="145" rx="34" ry="26" fill="url(#muscle)"/>` +
      [0, 1, 2, 3]
        .map((i) =>
          line(
            `M${118 + i * 11} 128L${92 + i * 24} 94 M${118 + i * 11} 162L${92 + i * 24} 196`,
            "#f2cf9b",
            3,
          ),
        )
        .join("");
  else if (spec === "crustacean")
    body =
      `<ellipse cx="165" cy="145" rx="46" ry="34" fill="url(#muscle)" stroke="#f0a8ad" stroke-width="2"/>` +
      line(
        "M124 130Q90 102 68 108 M124 138Q92 124 72 128 M124 160Q90 188 68 182 M124 152Q92 166 72 162",
        "#8ce3f5",
        2.5,
      ) +
      [0, 1, 2, 3, 4]
        .map((i) =>
          line(
            `M${135 + i * 14} 114L${118 + i * 20} 85 M${135 + i * 14} 176L${118 + i * 20} 205`,
            "#f2cf9b",
            3,
          ),
        )
        .join("");
  else
    body =
      Array.from(
        { length: 8 },
        (_, i) =>
          `<ellipse cx="${90 + i * 22}" cy="145" rx="13" ry="15" fill="url(#chitin)" stroke="#f0cca0"/>` +
          line(
            `M${90 + i * 22} 130L${85 + i * 22} 104 M${90 + i * 22} 160L${85 + i * 22} 186`,
            "#f2cf9b",
            2.5,
          ),
      ).join("") + line("M78 136Q60 116 48 118 M78 154Q60 174 48 172", "#f2cf9b", 3);
  let steps =
    meta.path
      .map(
        (s, i) =>
          `<rect x="308" y="${62 + i * 62}" width="258" height="44" rx="12" fill="${i === 2 ? "#185c4f" : "#213c4a"}" stroke="${meta.col}" stroke-width="2"/>` +
          W(437, 89 + i * 62, s, 13),
      )
      .join("") + line("M437 106V124 M437 168V186", meta.col, 3);
  return stage(
    `${W(300, 26, "Dichotomous key trace · " + meta.name, 15)}${body}${W(165, 228, meta.legs + " · " + meta.ant, 12)}${steps}${pulse("M437 84V208", meta.col, 3, 2.2, 4)}`,
    275,
  );
}

function kingdomDiagram(k = "plant") {
  if (k === "animal")
    return stage(
      `<ellipse cx="300" cy="145" rx="145" ry="90" fill="url(#tissue)" stroke="#f7dfd0" stroke-width="4"/><circle cx="285" cy="140" r="34" fill="url(#purple)" stroke="#ebd0fa" stroke-width="2"/><ellipse cx="375" cy="162" rx="22" ry="11" fill="url(#muscle)"/>${W(300, 26, "Animal kingdom · eukaryotic, no cell wall, no chloroplasts", 14) + W(285, 144, "Nucleus", 12) + W(375, 186, "Mitochondrion", 11) + W(112, 92, "Cell membrane", 12) + line("M162 94L192 108", "#d8ece9") + W(300, 264, "Multicellular · feeds on organic food", 13)}`,
      285,
    );
  if (k === "plant")
    return stage(
      `<rect x="145" y="55" width="310" height="175" rx="24" fill="url(#plantGreen)" stroke="#c7edae" stroke-width="7"/><rect x="160" y="70" width="280" height="145" rx="18" fill="#1e4444"/><ellipse cx="320" cy="145" rx="75" ry="44" fill="url(#glass)" opacity=".8"/><circle cx="205" cy="122" r="24" fill="url(#purple)" stroke="#ebd0fa" stroke-width="2"/>${[
        [210, 185],
        [405, 105],
        [405, 175],
      ]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="11" fill="#63c27a" stroke="#c7f2be"/>`)
        .join(
          "",
        )}${W(300, 26, "Plant kingdom · cellulose cell wall + chloroplasts", 14) + W(320, 149, "Large vacuole", 12) + W(205, 126, "Nucleus", 11) + W(88, 105, "Cellulose wall", 12) + line("M136 105H148", "#d8ece9") + W(518, 105, "Chloroplast", 12) + line("M475 105H428", "#d8ece9") + W(300, 264, "Multicellular · makes food by photosynthesis", 13)}`,
      285,
    );
  if (k === "fungus")
    return stage(
      `<path d="M90 155H480 M240 155Q280 95 360 95H500 M310 155Q350 205 430 205H510" fill="none" stroke="url(#chitin)" stroke-width="26" stroke-linecap="round"/><path d="M90 155H480 M240 155Q280 95 360 95H500 M310 155Q350 205 430 205H510" fill="none" stroke="#f7e3c3" stroke-width="2" stroke-dasharray="1 36"/>${[
        [150, 155],
        [210, 155],
        [315, 103],
        [415, 95],
        [380, 155],
        [445, 205],
      ]
        .map(([x, y]) => circle(x, y, 7, "#c495e6"))
        .join(
          "",
        )}${pulse("M95 155H475", "#ffdf78", 5, 3, 3) + W(300, 26, "Fungus kingdom · hyphae, chitin cell wall, no chloroplasts", 14) + W(170, 198, "Nuclei in hyphae", 12) + W(440, 62, "Chitin cell wall", 12) + W(300, 264, "Feeds saprophytically/parasitically · reproduces by spores", 13)}`,
      285,
    );
  if (k === "prokaryote")
    return stage(
      `<rect x="165" y="76" width="270" height="130" rx="65" fill="url(#gold)" stroke="#ffefc2" stroke-width="5"/><rect x="178" y="88" width="244" height="106" rx="53" fill="#21424c"/><path d="M235 140C235 105 315 105 315 140C315 175 235 175 235 140Z" fill="none" stroke="#ff96b0" stroke-width="5"/><circle cx="372" cy="126" r="14" fill="none" stroke="#85f0cb" stroke-width="4"/><circle cx="362" cy="164" r="11" fill="none" stroke="#85f0cb" stroke-width="4"/>${line("M435 141Q495 110 545 141Q565 155 580 135", "#d6eef2", 4) + W(300, 26, "Prokaryote (bacterium) · cell wall, NO nucleus", 14) + W(275, 228, "Circular loop of DNA", 12) + line("M275 212V172", "#ff96b0") + W(465, 86, "Plasmids", 12) + line("M430 88L385 118", "#85f0cb") + W(95, 112, "Cell wall", 12) + line("M130 112H165", "#ffefc2") + W(300, 264, "Unicellular · no nucleus and no mitochondria", 13)}`,
      285,
    );
  if (k === "protoctist")
    return stage(
      `<path d="M180 135Q195 72 275 82Q340 55 395 105Q445 140 390 190Q335 235 255 205Q165 200 180 135Z" fill="url(#glass)" stroke="#c7f2fa" stroke-width="3"/><circle cx="295" cy="142" r="26" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/><ellipse cx="360" cy="135" rx="18" ry="10" fill="#68c980"/><circle cx="235" cy="155" r="14" fill="#d9f4fb" opacity=".7"/>${W(300, 26, "Protoctist kingdom · eukaryotic (has nucleus), mostly unicellular", 14) + W(295, 146, "Nucleus", 11) + W(300, 264, "Diverse: some like animals (Amoeba), some like plants (Chlorella)", 13)}`,
      285,
    );
  return mrsgrenDiagram("virus");
}

function vertebrateDiagram(v = "fish") {
  const info = {
    fish: {
      title: "Fish · wet scales & gills",
      feat: [
        "Wet overlapping scales",
        "Gills for gas exchange",
        "Fins & lateral line",
        "Shell-less eggs in water",
      ],
      col: "#62b9db",
    },
    amphibian: {
      title: "Amphibian · moist scaleless skin",
      feat: [
        "Smooth, moist skin (no scales)",
        "Gills in tadpoles; lungs/skin in adults",
        "Four limbs in adults",
        "Jelly-coated eggs in water",
      ],
      col: "#72cf9e",
    },
    reptile: {
      title: "Reptile · dry scaly skin",
      feat: [
        "Dry, waterproof scaly skin",
        "Lungs for gas exchange",
        "Eggs with leathery/rubbery shells",
        "Laid on land (no aquatic larvae)",
      ],
      col: "#c4b468",
    },
    bird: {
      title: "Bird · feathers & wings",
      feat: [
        "Feathers (unique to birds)",
        "Beak and wings (forelimbs)",
        "Hard-shelled eggs",
        "Constant body temperature",
      ],
      col: "#e8a774",
    },
    mammal: {
      title: "Mammal · fur/hair & mammary glands",
      feat: [
        "Fur or hair on body",
        "Mammary glands produce milk",
        "External ears (pinnae)",
        "Lungs, diaphragm & varied teeth",
      ],
      col: "#d495b8",
    },
  }[v];
  let icon = "";
  if (v === "fish")
    icon = `<path d="M80 145Q145 85 225 145Q145 205 80 145Z" fill="url(#glass)" stroke="#d6f6ff" stroke-width="3"/><polygon points="220,145 268,108 268,182" fill="url(#glass)" stroke="#d6f6ff" stroke-width="2"/><circle cx="115" cy="135" r="7" fill="#132531"/><path d="M142 120Q152 145 142 170" fill="none" stroke="#ffdf78" stroke-width="4"/>${W(145, 205, "Gills + wet scales", 12)}`;
  else if (v === "amphibian")
    icon = `<ellipse cx="165" cy="150" rx="68" ry="42" fill="url(#plantGreen)" stroke="#c2efb5" stroke-width="3"/><circle cx="122" cy="116" r="14" fill="#a2de92" stroke="#18382c" stroke-width="2"/><circle cx="122" cy="116" r="5" fill="#132531"/>${line("M120 185L95 212 M210 185L245 208L230 220", "#8cd488", 7) + W(165, 244, "Moist skin · no scales", 12)}`;
  else if (v === "reptile")
    icon = `<path d="M75 150Q145 110 220 145Q255 162 282 140" fill="none" stroke="url(#gold)" stroke-width="28" stroke-linecap="round"/><circle cx="96" cy="138" r="5" fill="#132531"/>${[120, 145, 170, 195, 220].map((x) => `<path d="M${x} 130L${x + 10} 142L${x} 154" fill="none" stroke="#5c4014" stroke-width="2"/>`).join("")}${W(170, 210, "Dry waterproof scales", 12)}`;
  else if (v === "bird")
    icon = `<ellipse cx="165" cy="155" rx="56" ry="34" fill="url(#chitin)" stroke="#ffe0b8" stroke-width="2"/><circle cx="112" cy="122" r="22" fill="url(#chitin)"/><polygon points="90,122 62,128 90,134" fill="#ffdf78"/><path d="M135 142Q185 88 242 118Q210 165 135 142Z" fill="#e5b07e" stroke="#fff0d4" stroke-width="2"/><circle cx="106" cy="118" r="4" fill="#132531"/>${W(165, 215, "Feathers · wings · beak", 12)}`;
  else
    icon = `<ellipse cx="170" cy="155" rx="68" ry="42" fill="url(#tissue)" stroke="#fce7d9" stroke-width="3"/><circle cx="105" cy="130" r="24" fill="url(#tissue)"/><ellipse cx="116" cy="100" rx="9" ry="18" fill="url(#muscle)" stroke="#fce7d9" stroke-width="2"/><circle cx="96" cy="126" r="4" fill="#132531"/>${W(118, 75, "Pinna", 11) + W(170, 220, "Fur/hair · mammary glands", 12)}`;
  let cards = info.feat
    .map(
      (f, i) =>
        `<rect x="302" y="${52 + i * 52}" width="272" height="40" rx="11" fill="#1f3a47" stroke="${info.col}" stroke-width="2"/>` +
        W(438, 77 + i * 52, f, 12),
    )
    .join("");
  return stage(`${W(300, 26, info.title, 15)}${icon}${cards}`, 275);
}

function plantGroupDiagram(p = "monocot") {
  if (p === "fern")
    return stage(
      line("M165 240V60", "#85cf88", 6) +
        [85, 112, 139, 166, 193]
          .map((y, i) => {
            let w = 30 + i * 12;
            return (
              `<ellipse cx="${165 - w / 2 - 6}" cy="${y}" rx="${w / 2}" ry="9" fill="url(#plantGreen)" stroke="#b8e59d"/><ellipse cx="${165 + w / 2 + 6}" cy="${y}" rx="${w / 2}" ry="9" fill="url(#plantGreen)" stroke="#b8e59d"/>` +
              circle(165 - w / 2 - 6, y, 3, "#c97b3a") +
              circle(165 + w / 2 + 6, y, 3, "#c97b3a")
            );
          })
          .join("") +
        `${W(300, 26, "Fern · fronds + spores on underside (NO flowers)", 15)}` +
        `<rect x="300" y="65" width="265" height="44" rx="12" fill="#1f3a47" stroke="#85cf88" stroke-width="2"/>` +
        W(432, 92, "Divided leaves called fronds", 13) +
        `<rect x="300" y="125" width="265" height="44" rx="12" fill="#1f3a47" stroke="#e09c5a" stroke-width="2"/>` +
        W(432, 152, "Reproduces by spores (no seeds)", 13) +
        `<rect x="300" y="185" width="265" height="44" rx="12" fill="#1f3a47" stroke="#85cf88" stroke-width="2"/>` +
        W(432, 212, "True roots, stems and chlorophyll", 13),
      275,
    );
  if (p === "monocot")
    return stage(
      `<path d="M135 230Q110 140 135 58Q160 140 135 230Z" fill="url(#plantGreen)" stroke="#c7f0a8" stroke-width="2"/>` +
        [125, 135, 145].map((x) => line(`M${x} 222V68`, "#ddf7c8", 1.5)).join("") +
        `${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="${242 + Math.cos((a * Math.PI) / 180) * 22}" cy="${120 + Math.sin((a * Math.PI) / 180) * 22}" rx="11" ry="18" transform="rotate(${a + 90} ${242 + Math.cos((a * Math.PI) / 180) * 22} ${120 + Math.sin((a * Math.PI) / 180) * 22})" fill="url(#gold)" stroke="#fff2c2"/>`).join("") + circle(242, 120, 9, "#965927")}` +
        `${W(135, 252, "Parallel veins", 12) + W(242, 175, "6 petals (×3)", 12) + W(300, 26, "Monocotyledon · 1 cotyledon · parallel veins · 3s", 15)}` +
        `<rect x="315" y="65" width="255" height="44" rx="12" fill="#1f3a47" stroke="#78dcb8" stroke-width="2"/>` +
        W(442, 92, "Parallel leaf veins (narrow leaf)", 12) +
        `<rect x="315" y="125" width="255" height="44" rx="12" fill="#1f3a47" stroke="#ffdf78" stroke-width="2"/>` +
        W(442, 152, "Flower parts in multiples of 3", 12) +
        `<rect x="315" y="185" width="255" height="44" rx="12" fill="#1f3a47" stroke="#78dcb8" stroke-width="2"/>` +
        W(442, 212, "1 cotyledon · fibrous roots", 12),
      275,
    );
  return stage(
    `<path d="M135 225Q72 170 92 105Q112 64 135 55Q158 64 178 105Q198 170 135 225Z" fill="url(#plantGreen)" stroke="#c7f0a8" stroke-width="2"/>` +
      line(
        "M135 225V62 M135 182L102 152 M135 182L168 152 M135 142L98 112 M135 142L172 112 M135 104L112 85 M135 104L158 85",
        "#ddf7c8",
        2,
      ) +
      `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${246 + Math.cos((a * Math.PI) / 180) * 22}" cy="${120 + Math.sin((a * Math.PI) / 180) * 22}" rx="13" ry="18" transform="rotate(${a + 90} ${246 + Math.cos((a * Math.PI) / 180) * 22} ${120 + Math.sin((a * Math.PI) / 180) * 22})" fill="url(#purple)" stroke="#f5d9ff"/>`).join("") + circle(246, 120, 10, "#ffdf78")}` +
      `${W(135, 252, "Branching veins", 12) + W(246, 175, "5 petals (4s/5s)", 12) + W(300, 26, "Dicotyledon · 2 cotyledons · branching veins · 4s/5s", 15)}` +
      `<rect x="315" y="65" width="255" height="44" rx="12" fill="#1f3a47" stroke="#d5a3f5" stroke-width="2"/>` +
      W(442, 92, "Branching network of veins", 12) +
      `<rect x="315" y="125" width="255" height="44" rx="12" fill="#1f3a47" stroke="#ffdf78" stroke-width="2"/>` +
      W(442, 152, "Flower parts in multiples of 4 or 5", 12) +
      `<rect x="315" y="185" width="255" height="44" rx="12" fill="#1f3a47" stroke="#d5a3f5" stroke-width="2"/>` +
      W(442, 212, "2 cotyledons · tap root · ring bundles", 12),
    275,
  );
}

function visual(v) {
  let map = {
    mrsgren: () => mrsgrenDiagram("living"),
    virus: () => mrsgrenDiagram("virus"),
    binomial: () => binomialDiagram("close"),
    dna: () => binomialDiagram("close"),
    dichotomous: () => dichotomousDiagram("insect"),
    arthropods: () => dichotomousDiagram("insect"),
    kingdoms: () => kingdomDiagram("plant"),
    vertebrates: () => vertebrateDiagram("mammal"),
    plants: () => plantGroupDiagram("dicot"),
  };
  if (map[v])
    return `<div class="visual anatomy-stage">${map[v]()}<p class="sim-caption">Original shaded teaching model · not to scale</p></div>`;
  let f = {
    growth: [
      "Batch of similar seedlings",
      "Wash & blot dry",
      "Oven-dry to constant mass",
      "Plot dry mass vs time",
    ],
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
  mrsgren: "living",
  binomial: "close",
  dichotomous: "insect",
  kingdoms: "plant",
  vertebrates: "fish",
  plants: "monocot",
};
const labs = [
  [
    "mrsgren",
    "1 · Living cell vs virus (MRS GREN)",
    [
      ["living", "Living cell"],
      ["virus", "Virus particle"],
    ],
    (v) => mrsgrenDiagram(v),
    (v) =>
      v === "living"
        ? "A living cell carries out all 7 MRS GREN characteristics: respiration, nutrition, excretion, sensitivity, movement, permanent growth and reproduction."
        : "A virus consists only of genetic material (DNA/RNA) inside a protein coat. It is acellular and cannot carry out metabolism or reproduce outside a host cell.",
  ],
  [
    "binomial",
    "2 · DNA sequences & relatedness",
    [
      ["close", "Same genus (Panthera)"],
      ["far", "Distant family (Canis)"],
    ],
    (v) => binomialDiagram(v),
    (v) =>
      v === "close"
        ? "Panthera leo and Panthera tigris share the same genus and have very similar DNA base sequences, showing a recent common ancestor."
        : "More DNA base differences indicate an older divergence from a more distant common ancestor.",
  ],
  [
    "dichotomous",
    "3 · Arthropod dichotomous key",
    [
      ["insect", "Insect"],
      ["arachnid", "Arachnid"],
      ["crustacean", "Crustacean"],
      ["myriapod", "Myriapod"],
    ],
    (v) => dichotomousDiagram(v),
    (v) =>
      v === "insect"
        ? "3 pairs of jointed legs, 1 pair of antennae and 3 body parts (head, thorax, abdomen) identify an insect."
        : v === "arachnid"
          ? "4 pairs of jointed legs, no antennae and 2 body parts (cephalothorax and abdomen) identify an arachnid."
          : v === "crustacean"
            ? "More than 4 pairs of jointed legs and 2 pairs of antennae identify a crustacean."
            : "An elongated body with many similar leg-bearing segments and 1 pair of antennae identifies a myriapod.",
  ],
  [
    "kingdoms",
    "4 · Five kingdoms & viruses",
    [
      ["animal", "Animal"],
      ["plant", "Plant"],
      ["fungus", "Fungus"],
      ["prokaryote", "Prokaryote"],
      ["protoctist", "Protoctist"],
      ["virus", "Virus"],
    ],
    (v) => kingdomDiagram(v),
    (v) =>
      ({
        animal: "Multicellular eukaryote; nucleus present, no cell wall, no chloroplasts.",
        plant: "Multicellular eukaryote; cellulose cell wall and chloroplasts for photosynthesis.",
        fungus:
          "Eukaryote with chitin cell walls, no chloroplasts; hyphae/mycelium and spores (yeast is unicellular).",
        prokaryote: "Unicellular bacterium; cell wall and circular DNA/plasmids, NO membrane-bound nucleus.",
        protoctist: "Eukaryote (has nucleus), mostly unicellular; varied features (e.g. Amoeba, Chlorella).",
        virus: "Non-living acellular particle: genetic material (DNA/RNA) inside a protein coat.",
      })[v],
  ],
  [
    "vertebrates",
    "5 · Five vertebrate classes",
    [
      ["fish", "Fish"],
      ["amphibian", "Amphibian"],
      ["reptile", "Reptile"],
      ["bird", "Bird"],
      ["mammal", "Mammal"],
    ],
    (v) => vertebrateDiagram(v),
    (v) =>
      ({
        fish: "Wet overlapping scales, fins, gills for gas exchange, shell-less eggs in water.",
        amphibian:
          "Smooth moist scaleless skin, gills in larvae (tadpoles), lungs/skin in adults, jelly eggs in water.",
        reptile: "Dry waterproof scaly skin, lungs, eggs with leathery/rubbery shells laid on land.",
        bird: "Feathers (unique to birds), beak, wings, hard-shelled eggs and constant body temperature.",
        mammal: "Fur or hair, mammary glands producing milk, external ears (pinnae), lungs and diaphragm.",
      })[v],
  ],
  [
    "plants",
    "6 · Ferns, monocots & dicots",
    [
      ["fern", "Fern"],
      ["monocot", "Monocotyledon"],
      ["dicot", "Dicotyledon"],
    ],
    (v) => plantGroupDiagram(v),
    (v) =>
      v === "fern"
        ? "Ferns have roots, stems and fronds, do NOT produce flowers or seeds, and reproduce by spores on the underside of fronds."
        : v === "monocot"
          ? "Monocotyledons have 1 cotyledon, narrow leaves with parallel veins, fibrous roots, scattered stem vascular bundles and flower parts in multiples of 3."
          : "Dicotyledons have 2 cotyledons, broad leaves with branching veins, tap roots, ringed stem vascular bundles and flower parts in multiples of 4 or 5.",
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
    l[3](v) +
    `<p class="sim-caption">Shaded procedural biology animation · qualitative teaching model · not to scale</p>`;
  document.getElementById(id + "Text").textContent = l[4](v);
  document
    .querySelectorAll(`[data-lab="${id}"]`)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
  syncSimMotion();
}
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · interactive biology studio</div><h1>See classification in action.</h1><p class="muted">Explore six original interactive models of characteristics, kingdoms, vertebrates, arthropods and plant groups. Illustrative diagrams, not measured data.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select onchange="simSpeed=Number(this.value);labs.forEach(l=>drawSim(l[0]))"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div>${labs.map(([id, title, choices]) => `<section class="card lesson"><h3>${title}</h3><div class="row">${choices.map(([v, t]) => `<button class="sim-mode" data-lab="${id}" data-value="${v}" onclick="setSim('${id}','${v}')">${t}</button>`).join("")}</div><div class="visual anatomy-stage" id="${id}Plot"></div><p class="sim-note" id="${id}Text" aria-live="polite"></p></section>`).join("")}</div>`;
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
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;if(lessonFilter==='wrong')reviewLessonIds=Object.keys(data.lessonMistakes).map(Number);learn(learningPool()[0])"><option value="all" ${lessonFilter === "all" ? "selected" : ""}>All sections</option><option value="wrong" ${lessonFilter === "wrong" ? "selected" : ""}>Review missed checkpoints</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div><div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: Coursebook 4th ed., pp. ${esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="${pos === pool.length - 1 ? (lessonFilter === "wrong" ? "go('review')" : "go('home')") : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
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
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original Paper 4 and Paper 6-style practice. Write your answer, reveal suggested marking points and self-mark up to the stated maximum.</p><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>Growth is a <b>permanent</b> increase in size and dry mass — temporary inflation (e.g. a pufferfish) is not growth.</li><li>In binomial names, Capitalise the Genus and use lowercase for the species (e.g. <i>Panthera leo</i>).</li><li>Excretion removes metabolic waste and excess substances — undigested faeces is egestion, not excretion.</li><li>Viruses are not living organisms and do not belong to any of the five kingdoms.</li></ol></details>${ids
    .map((i) => {
      let e = EXAMS[i],
        max = examMax(e);
      return `<article class="card exam-card"><div class="row"><div class="eyebrow grow">Question ${i + 1} · ${e[0].startsWith("Paper 6") ? "Paper 6 style" : "Paper 4 style"}</div><span class="marks">[${max} marks]</span></div><h3>${esc(e[0])}</h3><p>${esc(e[1])}</p><textarea class="exam-answer" aria-label="Answer to question ${i + 1}" rows="4" placeholder="Write your answer here…" oninput="data.examDrafts[${i}]=this.value;store()">${esc(data.examDrafts[i] || "")}</textarea><details class="worked-details"><summary>Reveal suggested mark points</summary><p class="muted tiny">Tick each clearly expressed point. Maximum ${max} marks; additional valid points may be alternatives. This is a self-assessment aid.</p>${e[2].map((p, j) => `<label class="markpoint"><input type="checkbox" ${data.examMarks[i]?.[j] ? "checked" : ""} onchange="markExam(${i},${j},this.checked)"><span>${esc(p)}</span></label>`).join("")}<div class="score" id="score${i}">${examScore(i)}/${max} marks</div></details></article>`;
    })
    .join("")}`;
}
function markExam(i, j, v) {
  haptic("tap");
  (data.examMarks[i] ??= {})[j] = v;
  store();
  document.querySelector("#score" + i).textContent = examScore(i) + "/" + examMax(EXAMS[i]) + " marks";
}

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

// --- UNLABELED VECTOR QUIZ DIAGRAMS WITH RANDOMISED MARKERS ---
const QUIZ_DIAGRAMS = {
  insectQuiz: {
    caption: "Insect body plan (unlabeled vector diagram)",
    spots: [
      [78, 78, 136, 115],
      [145, 58, 178, 138],
      [285, 55, 285, 130],
      [455, 62, 435, 135],
      [255, 235, 285, 195],
    ],
    labels: ["Antenna", "Head", "Thorax", "Abdomen", "Jointed leg"],
    draw: () =>
      `<path d="M168 124Q132 104 102 102 M168 158Q132 184 104 188" fill="none" stroke="#f0cca0" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M250 165L220 218L200 242 M285 170L285 224L272 252 M318 165L352 218L376 242 M250 118L222 86 M285 112L285 82 M318 118L348 86" fill="none" stroke="#f0cca0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<ellipse cx="182" cy="142" rx="30" ry="26" fill="url(#chitin)" stroke="#f6d8b4" stroke-width="2.5"/>` +
      `<circle cx="172" cy="130" r="8" fill="#172834"/>` +
      `<ellipse cx="285" cy="142" rx="52" ry="34" fill="url(#chitin)" stroke="#f6d8b4" stroke-width="2.5"/>` +
      `<path d="M265 122Q328 74 422 96Q372 132 275 134Z" fill="url(#glass)" opacity=".55" stroke="#d9f7fc" stroke-width="2"/>` +
      `<ellipse cx="430" cy="142" rx="76" ry="32" fill="url(#muscle)" stroke="#f5b8bc" stroke-width="2.5"/>` +
      `${[385, 412, 438, 464].map((x) => line(`M${x} 114V170`, "#5e2632", 2)).join("")}`,
  },
  plantQuiz: {
    caption: "Monocot leaf, dicot leaf and fern frond comparison",
    spots: [
      [62, 92, 102, 135],
      [240, 60, 295, 125],
      [435, 62, 475, 112],
      [545, 195, 495, 165],
    ],
    labels: ["Parallel veins (monocot)", "Branching veins (dicot)", "Fern frond", "Spore clusters (sori)"],
    draw: () =>
      `<path d="M108 238Q78 148 108 58Q138 148 108 238Z" fill="url(#plantGreen)" stroke="#cbf2b0" stroke-width="2.5"/>` +
      `${[97, 108, 119].map((x) => line(`M${x} 228V68`, "#e4fad4", 1.8)).join("")}` +
      `<path d="M295 236Q222 178 242 108Q264 66 295 56Q326 66 348 108Q368 178 295 236Z" fill="url(#plantGreen)" stroke="#cbf2b0" stroke-width="2.5"/>` +
      `${line("M295 236V62 M295 190L258 158 M295 190L332 158 M295 148L254 116 M295 148L336 116 M295 108L270 86 M295 108L320 86", "#e4fad4", 2)}` +
      `${line("M475 238V68", "#8fd691", 5)}` +
      `${[92, 120, 148, 176, 204]
        .map((y, i) => {
          let w = 24 + i * 9;
          return (
            `<ellipse cx="${475 - w / 2 - 5}" cy="${y}" rx="${w / 2}" ry="8" fill="url(#plantGreen)" stroke="#b8e59d"/><ellipse cx="${475 + w / 2 + 5}" cy="${y}" rx="${w / 2}" ry="8" fill="url(#plantGreen)" stroke="#b8e59d"/>` +
            circle(475 + w / 2 + 5, y, 3.5, "#c97b3a") +
            circle(475 - w / 2 - 5, y, 3.5, "#c97b3a")
          );
        })
        .join("")}`,
  },
  microQuiz: {
    caption: "Virus particle (left) and prokaryotic bacterial cell (right)",
    spots: [
      [78, 76, 132, 106],
      [165, 232, 165, 152],
      [445, 76, 435, 136],
    ],
    labels: ["Virus protein coat", "Virus genetic material (DNA/RNA)", "Prokaryote circular DNA"],
    draw: () =>
      `<polygon points="165,78 220,110 220,174 165,206 110,174 110,110" fill="url(#purple)" stroke="#e9d2fa" stroke-width="4"/>` +
      `<path d="M138 124Q154 106 165 132T192 132Q176 164 158 152T138 168" fill="none" stroke="#ffdf78" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="305" y="88" width="238" height="114" rx="57" fill="url(#gold)" stroke="#ffefc2" stroke-width="5"/>` +
      `<rect x="318" y="100" width="212" height="90" rx="45" fill="#21424c"/>` +
      `<path d="M368 145C368 114 446 114 446 145C446 176 368 176 368 145Z" fill="none" stroke="#ff96b0" stroke-width="5"/>` +
      `<circle cx="488" cy="134" r="12" fill="none" stroke="#85f0cb" stroke-width="3.5"/>` +
      `<circle cx="480" cy="166" r="9" fill="none" stroke="#85f0cb" stroke-width="3.5"/>`,
  },
};

function v6markers(q) {
  let n = QUIZ_DIAGRAMS[q.diagram]?.spots.length || 0;
  return view === "feed" && session?.ids?.[session.i] === q.id && v6perm(session.markers60, n)
    ? session.markers60
    : Array.from({ length: n }, (_, i) => i);
}
function quizDiagram(q, c, s) {
  let a = QUIZ_DIAGRAMS[q.diagram];
  if (!a) return "";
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
            : "#ffffff";
      return `<g ${active ? `class="target-hot" tabindex="0" role="button" aria-label="Choose hotspot ${letter}" onclick="select(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();select(${i})}"` : ""}><path d="M${x} ${y}L${tx} ${ty}" fill="none" stroke="#f0f7fa" stroke-width="2.2"/><circle cx="${tx}" cy="${ty}" r="4" fill="#ffdf78" stroke="#182e3d" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="18" fill="${col}" stroke="#182e3d" stroke-width="2.5"/><text x="${x}" y="${y + 5}" font-size="15" font-weight="800" fill="#182e3d" text-anchor="middle">${letter}</text></g>`;
    })
    .join("");
  let keyList = c
    ? `<details class="bookdetails"><summary>Show labelled diagram key</summary><ul class="tiny" style="text-align:left;margin:8px 0">${a.spots
        .map((_, i) => i)
        .sort((i, j) => labels[i] - labels[j])
        .map((i) => `<li><b>${String.fromCharCode(65 + labels[i])}</b> — ${esc(a.labels[i])}</li>`)
        .join("")}</ul></details>`
    : "";
  return `<figure class="visual real-quiz quiz-anatomy">${stage(a.draw() + markers, 280)}<figcaption class="tiny muted">${esc(a.caption)} · Original vector diagram · not to scale</figcaption><button class="small" onclick="this.closest('figure').classList.toggle('zoom60');this.textContent=this.closest('figure').classList.contains('zoom60')?'Fit diagram':'Enlarge diagram'">Enlarge diagram</button>${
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
  }${keyList}</figure>`;
}

// Haptic feedback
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
      : "Disabled.";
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
    : "Browser did not trigger vibration.";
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

// Guided learning & spaced retrieval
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
  section.innerHTML = `<h2>Predict · Observe · Explain</h2><p>Choose a model below. Before changing its controls, predict the result. Then compare your observation with your prediction and explain the biology.</p><label for="prediction43">Your prediction</label><textarea id="prediction43" placeholder="If I compare …, I predict … because …"></textarea><label for="observation43">Your observation and explanation</label><textarea id="observation43" placeholder="I observed … This happens because …"></textarea><p class="tiny muted">Notes are saved locally and included in your progress backup.</p>`;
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
  [
    "Glucose in cell",
    "Respiration releases energy",
    "Metabolism builds new cells",
    "Permanent dry mass increase",
    "Growth",
  ],
  [
    "DNA extracted",
    "Base sequences compared",
    "High base similarity",
    "Recent common ancestor",
    "Same genus or family",
  ],
  [
    "Observe one specimen",
    "Choose contrasting feature",
    "Follow matching branch",
    "Repeat binary choices",
    "Identify species",
  ],
  [
    "Jointed legs & exoskeleton",
    "Count pairs of legs",
    "Three pairs of legs",
    "Head, thorax & abdomen",
    "Insect",
  ],
  [
    "Green plant with chlorophyll",
    "Produces flowers & seeds",
    "Parallel leaf veins",
    "Flower parts in threes",
    "Monocotyledon",
  ],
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
function mockStart50() {}
function mockRender50() {}
function mockFinish50() {}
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
  d.innerHTML = `<summary>Guided tutor · need a hint?</summary><p>Identify the key biological definition or diagnostic feature in the question. Explain it in your own words before choosing an answer.</p><details><summary>Topic-specific cue</summary><p>${esc(["Check exact MRS GREN definitions, dry mass permanence, and Genus species casing.", "Focus on evolutionary ancestry, DNA similarity, and objective contrasting choices.", "Check cell walls, nuclei, chloroplasts, hyphae/plasmids, and why viruses are acellular.", "Count pairs of jointed legs and antennae, or check vertebrate skin and gas exchange organs.", "Separate spore-bearing ferns from flowering plants, then check parallel vs branching veins."][q.t] || "Recall the relevant definition.")}</p></details>`;
  card.append(d);
};

// v5.2 visual feedback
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
const settings52 = openSettings;
openSettings = function () {
  settings52();
  document.getElementById("visualEnabled52").checked = visual52;
};

// Live chapter progress rings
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

// v6.0 mastery learning upgrade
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
      !Array.isArray(s.answers)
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
          a[0] <= 20 &&
          a[1] >= 0 &&
          a[1] <= 500,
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
      r.streak < 0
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
    m.ids.length <= Q.filter((q) => q.kind === "mc").length &&
    m.ids.every((i) => v6id(i) && Q[i].kind === "mc") &&
    new Set(m.ids).size === m.ids.length &&
    Array.isArray(m.orders) &&
    m.orders.length === m.ids.length &&
    m.orders.every((o, i) => v6perm(o, Q[m.ids[i]].opts.length)) &&
    v6obj(m.answers)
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
const v6fresh = fresh;
exportData = function () {
  const b = new Blob([JSON.stringify({ chapter: 1, version: 61, data, fonts }, null, 2)], {
    type: "application/json",
  });
  const u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch1-v61-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
importData = async function (el) {
  try {
    const f = el.files[0];
    if (!f) return;
    if (f.size > 10000000) throw Error();
    const x = JSON.parse(await f.text());
    if (x.chapter !== 1 || ![42, 60, 61].includes(x.version) || !v6validBackup(x.data)) throw Error();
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
    alert("Invalid or incompatible Chapter 1 backup. Your current progress was not replaced.");
  } finally {
    el.value = "";
  }
};

const init60 = init;
init = function () {
  init60();
  let q = current();
  session.markers60 = q.diagram
    ? freshChoiceOrder53("marker" + q.id, QUIZ_DIAGRAMS[q.diagram]?.spots || [])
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
      94: ["excreting"],
      95: ["a species"],
      96: ["the binomial", "binomial naming"],
      97: ["a dichotomous", "a dichotomous key"],
      98: ["hypha", "mycelium"],
      99: ["a protein coat", "protein shell", "a capsid"],
      100: ["arthropod"],
      101: ["monocotyledon", "monocot"],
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

// Persistent mock examination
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
  app.innerHTML = `<section class="hero"><h1>Timed practice examination</h1><p>Original Chapter 1 questions. Answers and explanations are withheld until submission.</p><label>Questions <select id="mockCount60"><option>10</option><option selected>20</option><option>30</option></select></label><label>Duration (minutes) <select id="mockMinutes60"><option>10</option><option selected>20</option><option>30</option><option>45</option></select></label><button class="primary" onclick="mockStart60()">Begin examination</button> <button onclick="history60()">Examination history</button></section>`;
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
  app.innerHTML = `<section class="hero"><div class="row"><h2 class="grow">Timed mock · ${i + 1}/${m.ids.length}</h2><strong id="mockClock50" role="timer"></strong></div><p>${Object.keys(m.answers).length}/${m.ids.length} answered · ${m.flags.length} flagged · no answer feedback yet</p><div class="mock-grid60">${m.ids.map((_, k) => `<button class="${k === i ? "current60" : ""} ${Object.hasOwn(m.answers, k) ? "answered60" : ""} ${m.flags.includes(k) ? "flag60" : ""}" aria-label="Question ${k + 1}${Object.hasOwn(m.answers, k) ? ", answered" : ""}${m.flags.includes(k) ? ", flagged" : ""}" onclick="mockJump60(${k})">${k + 1}${m.flags.includes(k) ? " ⚑" : ""}</button>`).join("")}</div></section><article class="card exam-card"><h2>${esc(q.p)}</h2>${q.visual ? visual(q.visual) : ""}<div class="options">${m.orders[i].map((j, k) => `<button class="option ${m.answers[i] === j ? "selected" : ""}" aria-pressed="${m.answers[i] === j}" onclick="mockChoose60(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(q.opts[j])}</button>`).join("")}</div><div class="row" style="margin-top:16px"><button ${i === 0 ? "disabled" : ""} onclick="mockJump60(${i - 1})">← Previous</button><button onclick="mockFlag60()">${m.flags.includes(i) ? "Remove flag" : "⚑ Flag for review"}</button><button ${i === m.ids.length - 1 ? "disabled" : ""} onclick="mockJump60(${i + 1})">Next →</button></div></article><div class="row section"><button onclick="mockLeave60()">Save & leave</button><button class="primary" onclick="if(confirm('Submit examination now? Unanswered questions receive zero.'))mockFinish50()">Submit exam</button></div>`;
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
      return `<article class="card exam-card ${ok ? "mock-good52" : "mock-bad52"}"><b>${ok ? "✓" : "✗"} ${esc(q.p)}</b>${q.visual ? visual(q.visual) : ""}<p>Your answer: ${esc(q.opts[m.answers[i]] || "Unanswered")}</p><p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`;
    })
    .join("")}`;
}
function history60() {
  nav("exam");
  app.innerHTML = `<section class="hero"><h1>Exam history</h1><p>Up to 50 completed mock exams saved on this browser.</p><button onclick="mockSetup60()">${data.mock60 ? "Resume exam" : "New mock"}</button> <button onclick="go('home')">Home</button></section><div class="card">${data.history60.map((m, i) => `<div class="review row"><div class="grow"><b>${new Date(m.finished).toLocaleString()}</b><p>${m.score}/${m.ids.length} · ${Math.round((100 * m.score) / m.ids.length)}%</p></div><button onclick="mockResult60(data.history60[${i}])">Review</button></div>`).join("") || "No completed mocks yet."}</div>`;
}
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

// Cognitive levels heuristic tailored to Chapter 1
function level60(q) {
  if (
    /investigation|dry mass|disadvantage|preferred|misleading|poor statement|minimally needed|sequences|practical/i.test(
      q.p,
    )
  )
    return 4;
  if (
    /pufferfish|flytrap|mule|whale|reads:|leaves:|student finds|student observes|splits neatly|yeast|microscopic organism/i.test(
      q.p,
    ) ||
    q.kind === "order"
  )
    return 3;
  if (
    /why|how|differ|distinguish|compare|suggest|indicate/i.test(q.p) ||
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
    )}<button onclick="history60()">Exam history (${data.history60.length})</button> <button onclick="diagnostic50()">Pre/post-test</button><p class="tiny muted">Attempt history starts with v6.0.</p>`;
  app.append(el);
};

// Investigation studio: Seedling dry mass growth curve
const lab60 = lab;
lab = function () {
  lab60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Investigation studio · seedling dry mass growth</h2><p>Explore an illustrative growth curve of germinating bean seedlings measured by dry mass. Predict why dry mass dips slightly during early germination before rising steeply.</p><label>Days after sowing <strong id="lightVal60">6 days</strong><input id="light60" type="range" min="0" max="20" step="2" value="6" oninput="lightUpdate60()"></label><div id="lightPlot60"></div><div class="row"><button onclick="lightRecord60()">Record reading</button><button onclick="lightClear60()">Clear readings</button></div><div id="lightData60"></div><details><summary>Experimental variables and interpretation</summary><p>Independent: time after sowing (days). Dependent: mean dry mass (mg). Controls: same species, initial seed size, water, light intensity and temperature. Dry mass first decreases slightly as stored food is respired before green leaves unfold and photosynthesis exceeds respiration. Values are illustrative teaching data.</p></details>`;
  app.append(e);
  lightUpdate60();
  lightTable60();
};
function lightDiameter60(d) {
  return d <= 4 ? Math.round(120 - 7 * d) : Math.round(92 + 1.2 * (d - 4) * (d - 4));
}
function lightUpdate60() {
  let d = +document.querySelector("#light60").value,
    m = lightDiameter60(d),
    h = Math.min(82, 12 + d * 3.4),
    leaves = d >= 6;
  document.querySelector("#lightVal60").textContent = d + " days";
  document.querySelector("#lightPlot60").innerHTML =
    `<svg viewBox="0 0 320 140" role="img" aria-label="Illustrative seedling dry mass ${m} milligrams at day ${d}"><rect x="30" y="102" width="260" height="14" rx="5" fill="#7a5b44"/><ellipse cx="160" cy="102" rx="14" ry="8" fill="#c79558"/>${d > 0 ? `<path d="M160 100V${100 - h}" stroke="#4b995e" stroke-width="5" stroke-linecap="round"/>` : ""}${leaves ? `<ellipse cx="144" cy="${100 - h}" rx="16" ry="7" transform="rotate(-22 144 ${100 - h})" fill="#58b068"/><ellipse cx="176" cy="${100 - h}" rx="16" ry="7" transform="rotate(22 176 ${100 - h})" fill="#58b068"/>` : ""}<text x="160" y="135" text-anchor="middle" fill="currentColor">Day ${d} · ${m} mg dry mass (illustrative)</text></svg>`;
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
    `<svg viewBox="0 0 320 180" role="img" aria-label="Graph of recorded illustrative seedling dry mass against days"><path d="M38 12V145H300" fill="none" stroke="currentColor"/><text x="168" y="172" text-anchor="middle" fill="currentColor" font-size="11">Days after sowing</text><text x="42" y="10" fill="currentColor" font-size="10">Dry mass (mg)</text>${[0, 10, 20].map((x) => `<text x="${38 + 13 * x}" y="158" fill="currentColor" font-size="10">${x}</text>`).join("")}${[0, 200, 400].map((y) => `<text x="32" y="${145 - y * 0.31}" text-anchor="end" fill="currentColor" font-size="10">${y}</text>`).join("")}<polyline points="${sorted.map(([x, y]) => `${38 + x * 13},${145 - y * 0.31}`).join(" ")}" fill="none" stroke="#087f72" stroke-width="2"/>${sorted.map(([x, y]) => `<circle cx="${38 + x * 13}" cy="${145 - y * 0.31}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th>Day</th><th>Dry mass (mg)</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
}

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

// v6.1: independent diagnostic assessment, robust grading, inquiry and accessibility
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

const distract61 = {
  0: [
    "",
    "Nutrition is taking in materials for energy, growth and development — not the chemical breakdown releasing energy.",
    "Excretion removes metabolic waste and excess substances.",
    "Sensitivity is detecting and responding to environmental changes.",
  ],
  1: [
    "",
    "Temporary swelling reverses and adds no dry mass.",
    "Cell division without permanent increase in size and dry mass does not meet the full definition.",
    "Changing position or place defines movement, not growth.",
  ],
  3: [
    "",
    "Removing undigested faeces from the gut is egestion, not excretion.",
    "Breaking down glucose to release energy is respiration.",
    "Taking in materials for energy and growth is nutrition.",
  ],
  8: [
    "",
    "Many different species share the same habitat.",
    "Common names vary regionally and can apply to different species.",
    "Identical-looking organisms whose offspring are infertile belong to different species.",
  ],
  10: [
    "",
    "The genus name must begin with a capital letter.",
    "The species name must be entirely lowercase.",
    "Only the first letter of the genus is capitalised, not the entire name.",
  ],
  17: [
    "",
    "Size and colour can look similar in unrelated species living in similar habitats.",
    "Different kingdoms and unrelated species live in identical climates.",
    "Common names vary by language and do not reflect genetic ancestry.",
  ],
  22: [
    "",
    "'Large' and 'small' are subjective and comparative — impossible to decide with one specimen.",
    "'Colourful' and 'dull' are subjective opinions.",
    "Habitat cannot be observed from a single specimen alone.",
  ],
  31: [
    "",
    "Prokaryotes have no nucleus or mitochondria; yeast has both.",
    "Plants have chloroplasts and cellulose cell walls; yeast lacks chloroplasts and has chitin walls.",
    "Animal cells lack cell walls; yeast has a cell wall.",
  ],
  37: [
    "",
    "Viruses lack cell walls completely — they have a protein coat.",
    "Viruses DO contain genetic material (DNA or RNA).",
    "Viruses have no chloroplasts and do not photosynthesise.",
  ],
  45: [
    "",
    "Insects and bats also have wings, so wings alone do not identify a bird.",
    "Fish, amphibians, reptiles and monotremes also lay eggs.",
    "Humans and kangaroos also have two legs.",
  ],
  51: [
    "",
    "Arachnids have 4 pairs of legs and no antennae.",
    "Crustaceans have more than 4 pairs of legs and 2 pairs of antennae.",
    "Myriapods have many similar leg-bearing body segments.",
  ],
  65: [
    "",
    "Monocotyledons have parallel leaf veins and flower parts in multiples of 3.",
    "Ferns do not produce flowers.",
    "Fungi are not plants and do not have leaves or flowers.",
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

// Two Chapter 1 quantitative inquiry models
const inquiryModels61 = {
  dna: {
    title: "DNA divergence model · common ancestry",
    variable: "Evolutionary time since common ancestor (model units)",
    unit: "Illustrative DNA base differences (%)",
    min: 1,
    max: 10,
    step: 1,
    start: 3,
    calc: (x) => x * 4,
    explain:
      "Over evolutionary time, DNA base differences accumulate between diverging lineages. Species sharing a more recent common ancestor therefore have fewer DNA base differences. This linear curve is a simplified model; real mutation rates vary across genes and taxa.",
    control: "Compare the same homologous gene region of equal base length across species.",
  },
  key: {
    title: "Dichotomous key model · binary branching capacity",
    variable: "Number of binary decision steps (n)",
    unit: "Maximum distinct species separated (2ⁿ)",
    min: 1,
    max: 6,
    step: 1,
    start: 3,
    calc: (x) => Math.pow(2, x),
    explain:
      "Each balanced pair of contrasting statements can split remaining organisms into two groups, doubling identification capacity at every step. Real biological keys are sometimes unbalanced when one distinctive species separates early.",
    control: "Use mutually exclusive, observable features visible on one specimen at every step.",
  },
};
function inquiryMarkup61(k) {
  let m = inquiryModels61[k];
  return `<section class="card section inquiry61"><h2>${esc(m.title)}</h2><p>${esc(m.explain)}</p><label for="range61${k}">${esc(m.variable)} <strong id="val61${k}"></strong></label><input id="range61${k}" type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${m.start}" oninput="inquiryUpdate61('${k}')"><p id="out61${k}" role="status"></p><div class="row"><button onclick="inquiryRecord61('${k}')">Record reading</button><button onclick="inquiryClear61('${k}')">Clear readings</button></div><div id="graph61${k}"></div><details><summary>Variables and evaluation</summary><p>Independent: ${esc(m.variable)}. Dependent: ${esc(m.unit)}. Controls: ${esc(m.control)}</p><p>Explain the trend, identify one limitation of this model, and suggest how real biological data could be collected.</p></details></section>`;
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

// Connected edition: Chapter 1 teacher sync
const receiver12 =
  "https://script.google.com/macros/s/AKfycbwYF9QKQPMJIcWwJ5VP4GffX3mOFdTaIsZSgWQSNXR8KZ5QTVtyzRi7S0ZmABfcoqit/exec";
let busy12 = false,
  timer12 = 0,
  last12 = "",
  status12 = "Offline study · not connected",
  activity12 = Date.now(),
  tick12 = Date.now();
function state12(msg) {
  status12 = msg;
  document.querySelector("#cloudStatus12").textContent = msg;
  const b = document.querySelector("#cloud12");
  b.textContent = account12
    ? msg.startsWith("✓")
      ? "☁ ✓"
      : msg.startsWith("Not")
        ? "☁ !"
        : "☁ …"
    : "☁ Connect";
  b.title = msg;
}
function openCloud12() {
  closeSettings();
  document.querySelector("#cloudForm12").hidden = !!account12;
  document.querySelector("#cloudActions12").hidden = !account12;
  document.querySelector("#cloudStatus12").textContent = (account12 ? account12.id + " · " : "") + status12;
  document.querySelector("#cloudDialog12").showModal();
}
function load12() {
  data = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(account12 ? KEY + ".student." + account12.id : KEY));
    if (saved?.records && saved?.days) data = { ...fresh(), ...saved };
  } catch {}
  session = data.session;
  v6ensure();
  ensure61();
  lessonIndex = Math.min(data.lessonIndex || 0, LESSONS.length - 1);
  lessonFilter = "all";
  reviewLessonIds = [];
  clearInterval(clock50);
  examActive60 = false;
  diagActive61 = false;
  activity12 = tick12 = Date.now();
  last12 = "";
  go("home");
  store();
}
function connect12(e) {
  e.preventDefault();
  if (account12 || busy12) return;
  const id = document.querySelector("#student12").value.trim(),
    code = document.querySelector("#code12").value.trim();
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || !code) return;
  account12 = { id, code };
  document.querySelector("#code12").value = "";
  document.querySelector("#cloudDialog12").close();
  load12();
  schedule12();
}
function disconnect12() {
  if (busy12) return alert("Wait for sync to finish.");
  if (!confirm("Disconnect? Local progress remains on this device.")) return;
  clearTimeout(timer12);
  account12 = null;
  document.querySelector("#student12").value = "";
  document.querySelector("#cloudDialog12").close();
  load12();
  state12("Offline study · not connected");
}
function snap12() {
  return {
    chapter: 1,
    attempted: Q.filter((q) => data.records[q.id]).length,
    correct: Q.filter((q) => data.records[q.id]?.correct).length,
    xp: data.xp,
    minutes: Math.round((data.activeSeconds12 || 0) / 6) / 10,
    events: (data.events12 || []).slice(0, 40),
  };
}
function schedule12() {
  if (!account12) return;
  clearTimeout(timer12);
  state12(navigator.onLine ? "Saved locally · pending sync" : "Offline · pending sync");
  timer12 = setTimeout(() => send12(), 1500);
}
async function send12(force = false) {
  if (!account12 || busy12) return;
  if (!navigator.onLine) return state12("Offline · pending sync");
  const snap = snap12(),
    sig = JSON.stringify(snap);
  if (!force && sig === last12) return;
  busy12 = true;
  state12("Synchronising…");
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 20000);
  let ok = false;
  try {
    const r = await fetch(receiver12, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ ...snap, studentId: account12.id, accessCode: account12.code }),
      credentials: "omit",
      redirect: "follow",
      signal: controller.signal,
    });
    const result = await r.json();
    if (!r.ok || result.success !== true || Number(result.chapter) !== 1 || result.trackingVersion !== 2)
      throw Error("Rejected");
    const ack = new Set(result.accepted || []);
    if (snap.events.some((e) => !ack.has(e.id))) throw Error("Missing acknowledgement");
    data.events12 = (data.events12 || []).filter((e) => !ack.has(e.id));
    baseStore12();
    last12 = JSON.stringify({ ...snap, events: [] });
    ok = true;
    state12("✓ Synced to Google Sheets");
  } catch (e) {
    state12("Not confirmed · check access code, chapter registry or connection");
  } finally {
    clearTimeout(timeout);
    busy12 = false;
    if (ok && JSON.stringify(snap12()) !== last12) schedule12();
  }
}
const baseStore12 = store;
store = function () {
  const r = baseStore12();
  if (account12 && JSON.stringify(snap12()) !== last12) schedule12();
  return r;
};
function event12(kind, fields) {
  if (!account12) return;
  const id =
    globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  (data.events12 ??= []).push({ id, kind, ...fields });
  store();
}
const baseCheck12 = check;
check = function (skip = false) {
  if (!session || session.checked) return;
  const q = current(),
    before = data.records[q.id]?.attempts || 0;
  baseCheck12(skip);
  const r = data.records[q.id];
  if (!skip && r && r.attempts > before)
    event12("attempt", {
      question: String(q.id),
      topic: topics[q.t].replace(/^\d+\.\d+(?:–\d+\.\d+)?\s*/, "").replace(/[^A-Za-z0-9 &(),/–-]/g, " "),
      correct: r.correct,
      attempt: r.attempts,
    });
};
const baseMark12 = markExam;
markExam = function (i, j, v) {
  baseMark12(i, j, v);
  event12("exam", { question: String(i), score: examScore(i), total: examMax(EXAMS[i]) });
};
const baseMock12 = mockFinish50;
mockFinish50 = function () {
  const m = data.mock60;
  if (!m) return;
  const score = m.ids.filter((id, i) => m.answers[i] === Q[id].a).length;
  event12("mock", {
    score,
    total: m.ids.length,
    duration: Math.max(0, Math.min(m.minutes, (Date.now() - m.started) / 60000)),
  });
  baseMock12();
};
const baseReset12 = resetProgress;
resetProgress = function () {
  if (account12) return alert("Disconnect before resetting guest progress.");
  baseReset12();
};
const baseImport12 = importData;
importData = function (el) {
  if (account12) {
    el.value = "";
    return alert("Disconnect before importing a guest backup.");
  }
  return baseImport12(el);
};
["pointerdown", "keydown", "touchstart", "scroll"].forEach((n) =>
  window.addEventListener(n, () => (activity12 = Date.now()), { passive: true }),
);
document.addEventListener("visibilitychange", () => {
  tick12 = Date.now();
  if (!document.hidden) activity12 = 0;
});
setInterval(() => {
  const now = Date.now(),
    elapsed = Math.max(0, Math.min(10, (now - tick12) / 1000));
  tick12 = now;
  if (account12 && !document.hidden && now - activity12 < 60000) {
    data.activeSeconds12 = (data.activeSeconds12 || 0) + elapsed;
    store();
  }
}, 10000);
window.addEventListener("online", () => {
  if (account12) schedule12();
});
window.addEventListener("offline", () => {
  if (account12) state12("Offline · pending sync");
});

applyFonts();
store();
go("home");
