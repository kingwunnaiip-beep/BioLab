let account12 = null;
const app = document.querySelector("#app"),
  KEY = "biolab.ch4.v42",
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
  let b = new Blob([JSON.stringify({ chapter: 4, version: 42, data, fonts }, null, 2)], {
      type: "application/json",
    }),
    u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch4-v42-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
async function importData(el) {
  try {
    let f = el.files[0];
    if (!f) return;
    let x = JSON.parse(await f.text());
    if (
      x.chapter !== 4 ||
      x.version !== 42 ||
      !x.data?.records ||
      !x.data?.days ||
      !Number.isFinite(x.data.xp) ||
      x.data.session?.ids?.some((i) => !Q[i])
    )
      throw Error("Invalid Chapter 4 backup");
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
    alert("Could not import this Chapter 4 backup.");
  } finally {
    el.value = "";
  }
}
function resetProgress() {
  if (confirm("Reset all Chapter 4 study progress? Font preferences will be kept.")) {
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
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core & Extended</div><h1>Biological<br><span style="color:var(--mint)">molecules.</span></h1><p class="muted">Chapter 4 · Learn biology one card at a time. Interactive macromolecules, all five food tests, DNA double helix models and exam-style practice.</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 4 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="go('review')">Review Practice & Learn</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on Cambridge IGCSE Biology (0610) Chapter 4: Biological molecules (Coursebook 4th ed., pp. 57–67). Original questions, shaded animated models, vector teaching diagrams and illustrative data; not official Cambridge questions.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted">${saveOK ? "Progress is saved in this browser." : "Browser storage unavailable. Export a backup."} · Level ${1 + Math.floor(data.xp / 100)}</p>`;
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
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Biological molecules teaching model">${b}</svg>`;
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
  const defs = `<defs><linearGradient id="stagebg" x2="0" y2="1"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></linearGradient><radialGradient id="tissue" cx=".3" cy=".28" r=".85"><stop stop-color="#fff0e0"/><stop offset=".55" stop-color="#ba8b7e"/><stop offset="1" stop-color="#60474a"/></radialGradient><radialGradient id="glass" cx=".28" cy=".22" r=".9"><stop stop-color="#e9feff"/><stop offset=".26" stop-color="#8ed7e7"/><stop offset=".73" stop-color="#4a91ad"/><stop offset="1" stop-color="#244b68"/></radialGradient><linearGradient id="muscle" x2=".2" y2="1"><stop stop-color="#d8a28e"/><stop offset=".46" stop-color="#9a414e"/><stop offset="1" stop-color="#4d2437"/></linearGradient><radialGradient id="purple" cx=".25" cy=".2"><stop stop-color="#efc6ff"/><stop offset=".58" stop-color="#9f76b3"/><stop offset="1" stop-color="#49375c"/></radialGradient><linearGradient id="plantGreen" x2=".8" y2=".2"><stop stop-color="#375e38"/><stop offset=".42" stop-color="#a6d175"/><stop offset=".72" stop-color="#659f56"/><stop offset="1" stop-color="#2d653e"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe8a3"/><stop offset="1" stop-color="#c98e2b"/></linearGradient></defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="url(#stagebg)"/>${b}`.replace(
      /(id="|url\(#)(stagebg|tissue|glass|muscle|purple|plantGreen|gold)(?="|\))/g,
      (_, prefix, id) => prefix + id + suffix,
    ),
    600,
    h,
  );
}
const W = (x, y, s, z = 14) => T(x, y, s, "#f2f7fa", z);

// --- CHAPTER 4 INTERACTIVE SHADED ANIMATED SVG MODELS ---
function carbDiagram(mode = "starch") {
  const hex = (x, y, fill = "#75d4b0") =>
    `<polygon points="${x - 20},${y} ${x - 10},${y - 17} ${x + 10},${y - 17} ${x + 20},${y} ${x + 10},${y + 17} ${x - 10},${y + 17}" fill="${fill}" stroke="#e4fff4" stroke-width="2"/>`;
  if (mode === "glucose")
    return stage(
      hex(300, 138, "#ffdf78") +
        W(300, 143, "G", 15) +
        W(300, 26, "Glucose · small soluble sugar (C, H, O)", 15) +
        W(300, 210, "Used in respiration to release energy; sub-unit of polysaccharides", 13) +
        W(300, 256, "Positive Benedict's test (heated): blue → brick-red precipitate", 12),
      278,
    );
  if (mode === "starch")
    return stage(
      [100, 165, 230, 295, 360, 425, 490]
        .map(
          (x, i) =>
            hex(x, 138 + (i % 2 ? 14 : -14), "#75d4b0") +
            (i < 6
              ? line(
                  `M${x + 20} ${138 + (i % 2 ? 14 : -14)}L${x + 45} ${138 + ((i + 1) % 2 ? 14 : -14)}`,
                  "#ffdf78",
                  4,
                )
              : ""),
        )
        .join("") +
        pulse("M100 124H490", "#ffdf78", 4, 2.8, 4) +
        W(300, 26, "Starch · long chain of glucose (plant energy store)", 15) +
        W(300, 214, "Insoluble in water (no effect on cell water potential)", 13) +
        W(300, 256, "Positive iodine test: orange-brown → blue-black", 12),
      278,
    );
  if (mode === "glycogen")
    return stage(
      [120, 185, 250, 315, 380, 445]
        .map((x, i) => hex(x, 156, "#7abde8") + (i < 5 ? line(`M${x + 20} 156H${x + 45}`, "#ffdf78", 4) : ""))
        .join("") +
        line("M250 139V108 M380 139V108", "#ffdf78", 4) +
        hex(250, 92, "#a4d8f8") +
        hex(315, 92, "#a4d8f8") +
        line("M270 92H295", "#ffdf78", 4) +
        hex(380, 92, "#a4d8f8") +
        W(300, 26, "Glycogen · branched chain of glucose (animal energy store)", 15) +
        W(300, 216, "Stored as insoluble granules in mammalian liver & muscle cells", 13) +
        W(300, 256, "Elements: carbon (C), hydrogen (H), oxygen (O)", 12),
      278,
    );
  return stage(
    [110, 175, 240, 305, 370, 435, 500]
      .map(
        (x, i) =>
          hex(x, 110, "#98d982") +
          hex(x, 168, "#98d982") +
          (i < 6 ? line(`M${x + 20} 110H${x + 45} M${x + 20} 168H${x + 45}`, "#e8f7c8", 4) : ""),
      )
      .join("") +
      [110, 240, 370, 500].map((x) => line(`M${x} 127V151`, "#ffdf78", 2.5)).join("") +
      W(300, 26, "Cellulose · straight tough glucose fibres (plant cell walls)", 15) +
      W(300, 220, "Fully permeable · strong fibres prevent plant cells bursting", 13) +
      W(300, 256, "Elements: carbon (C), hydrogen (H), oxygen (O)", 12),
    278,
  );
}

function lipidProteinDiagram(mode = "lipid") {
  if (mode === "lipid")
    return stage(
      `<rect x="135" y="68" width="58" height="148" rx="14" fill="url(#purple)" stroke="#edd1fc" stroke-width="3"/>` +
        `${[96, 142, 188].map((y) => `<path d="M193 ${y}Q250 ${y - 14} 305 ${y}T420 ${y}T495 ${y}" fill="none" stroke="url(#gold)" stroke-width="18" stroke-linecap="round"/>` + line(`M193 ${y}H218`, "#fff", 3)).join("")}` +
        `${pulse("M215 96H490", "#fff3c4", 3, 2.5, 3) + pulse("M215 142H490", "#fff3c4", 3, 2.8, 3) + pulse("M215 188H490", "#fff3c4", 3, 2.6, 3)}` +
        `${W(164, 146, "Glycerol", 11) + W(355, 66, "3 fatty acid molecules", 14) + W(300, 26, "Lipid (fat or oil) · 1 glycerol + 3 fatty acids (C, H, O)", 15) + W(300, 256, "Insoluble in water · ethanol emulsion test → cloudy white emulsion", 12)}`,
      278,
    );
  const cols = ["#e88b9c", "#85d6b8", "#8cc2f0", "#ffda79", "#c99df2", "#f0a675"];
  const pts = [
    [125, 148],
    [172, 112],
    [226, 96],
    [282, 114],
    [325, 152],
    [374, 174],
    [426, 154],
    [465, 112],
  ];
  return stage(
    line("M125 148L172 112L226 96L282 114L325 152L374 174L426 154L465 112", "#dceef2", 6) +
      pts
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="18" fill="${cols[i % cols.length]}" stroke="#fff" stroke-width="2"/>` +
            T(x, y + 5, "AA" + (i + 1), "#182e3d", 10),
        )
        .join("") +
      `${pulse("M125 148L172 112L226 96L282 114L325 152L374 174L426 154L465 112", "#ffffff", 4, 3, 4)}` +
      `${W(300, 26, "Protein · long chain of amino acids (C, H, O, N)", 15) + W(300, 218, "20 different amino acids · specific sequence → unique 3D shape", 13) + W(300, 256, "Biuret test (no heat): blue → purple / lilac", 12)}`,
    278,
  );
}

function foodTestDiagram(test = "iodine") {
  const cfg = {
    iodine: {
      title: "Iodine test · STARCH (no heat)",
      neg: "#d68938",
      pos: "#1e2545",
      negLbl: "Negative: orange-brown",
      posLbl: "Positive: blue-black",
      note: "Add drops of iodine solution directly to food extract or surface.",
    },
    benedict: {
      title: "Benedict's test · REDUCING SUGARS (requires heat!)",
      neg: "#4395d6",
      pos: "#c9482e",
      negLbl: "Negative: clear blue",
      posLbl: "Positive: brick-red ppt.",
      note: "Heat with Benedict's solution in an 80 °C water bath: blue → green → yellow → orange → brick-red.",
    },
    biuret: {
      title: "Biuret test · PROTEINS (no heat)",
      neg: "#4395d6",
      pos: "#8f52b8",
      negLbl: "Negative: clear blue",
      posLbl: "Positive: purple / lilac",
      note: "Mix food extract with biuret reagent at room temperature; wear safety goggles (corrosive alkali).",
    },
    ethanol: {
      title: "Ethanol emulsion test · FATS & OILS (no flames!)",
      neg: "#bfe4f2",
      pos: "#f2f5f7",
      negLbl: "Negative: clear liquid",
      posLbl: "Positive: cloudy white emulsion",
      note: "Shake with ethanol first (dissolves lipid), then pour into cold water → milky white emulsion.",
    },
    dcpip: {
      title: "DCPIP test · VITAMIN C (drop by drop)",
      neg: "#2a6ec4",
      pos: "#dcecf2",
      negLbl: "Start / negative: blue DCPIP",
      posLbl: "Positive: turns colourless",
      note: "Add juice drop by drop gently; fewer drops to decolourise = higher vitamin C concentration.",
    },
  }[test];
  const tube = (x, fill, label) =>
    `<rect x="${x - 28}" y="74" width="56" height="142" rx="24" fill="#1b3442" stroke="#d4edf5" stroke-width="3"/><rect x="${x - 24}" y="128" width="48" height="84" rx="20" fill="${fill}" stroke="#ffffff40"/>` +
    W(x, 236, label, 12);
  return stage(
    tube(185, cfg.neg, cfg.negLbl) +
      tube(415, cfg.pos, cfg.posLbl) +
      line("M250 155H348", "#ffdf78", 4) +
      line("M336 147L350 155L336 163", "#ffdf78", 3) +
      pulse("M250 155H348", "#ffdf78", 3, 1.8, 4) +
      W(300, 26, cfg.title, 15) +
      W(300, 268, cfg.note, 11),
    282,
  );
}

function benedictScaleDiagram(level = "high") {
  const cols = [
    ["none", "#4395d6", "0% · Blue"],
    ["low", "#4ba868", "Low · Green"],
    ["med", "#e6a938", "Mod · Orange"],
    ["high", "#c9482e", "High · Brick-red"],
  ];
  return stage(
    cols
      .map(([k, c, lbl], i) => {
        let x = 105 + i * 130,
          sel = k === level;
        return (
          `<rect x="${x - 30}" y="72" width="60" height="136" rx="24" fill="#1b3442" stroke="${sel ? "#ffdf78" : "#9bc0cc"}" stroke-width="${sel ? 5 : 2.5}"/><rect x="${x - 25}" y="124" width="50" height="80" rx="20" fill="${c}"/>` +
          W(x, 230, lbl, 12)
        );
      })
      .join("") +
      W(300, 26, "Benedict's semi-quantitative scale (heated in 80 °C water bath)", 15) +
      W(
        300,
        262,
        "More reducing sugar → more insoluble copper(I) oxide precipitate (green → yellow → orange → brick-red)",
        11,
      ),
    278,
  );
}

function dnaDiagram(mode = "helix") {
  const pairs = [
    ["A", "T", "#ff8da1", "#7ce0be"],
    ["T", "A", "#7ce0be", "#ff8da1"],
    ["C", "G", "#ffda79", "#7dbef2"],
    ["G", "C", "#7dbef2", "#ffda79"],
    ["A", "T", "#ff8da1", "#7ce0be"],
    ["C", "G", "#ffda79", "#7dbef2"],
  ];
  if (mode === "ladder")
    return stage(
      `<rect x="155" y="54" width="22" height="178" rx="9" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/>` +
        `<rect x="423" y="54" width="22" height="178" rx="9" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/>` +
        pairs
          .map(([b1, b2, c1, c2], i) => {
            let y = 72 + i * 28;
            return (
              `<rect x="177" y="${y - 9}" width="110" height="18" rx="6" fill="${c1}"/><rect x="313" y="${y - 9}" width="110" height="18" rx="6" fill="${c2}"/>` +
              line(`M287 ${y}H313`, "#ffffff", 3) +
              T(232, y + 5, b1, "#162a38", 13) +
              T(368, y + 5, b2, "#162a38", 13)
            );
          })
          .join("") +
        `${W(300, 26, "DNA complementary base pairing · A—T and C—G", 15) + W(84, 122, "Nucleotide", 12) + W(84, 140, "strand 1", 12) + W(516, 122, "Nucleotide", 12) + W(516, 140, "strand 2", 12) + W(300, 256, "Bonds between opposite base pairs hold the two strands together", 12)}`,
      278,
    );
  return stage(
    `<path d="M195 54C195 104 405 112 405 148C405 184 195 192 195 236" fill="none" stroke="url(#purple)" stroke-width="14" stroke-linecap="round"/>` +
      `<path d="M405 54C405 104 195 112 195 148C195 184 405 192 405 236" fill="none" stroke="url(#glass)" stroke-width="14" stroke-linecap="round"/>` +
      [
        [72, "A", "T", 218, 382],
        [102, "C", "G", 252, 348],
        [148, "T", "A", 212, 388],
        [186, "G", "C", 254, 346],
        [218, "A", "T", 216, 384],
      ]
        .map(
          ([y, b1, b2, x1, x2]) =>
            line(`M${x1} ${y}H${x2}`, "#ffdf78", 5) +
            circle((x1 + x2) / 2 - 24, y, 10, "#ff8da1") +
            circle((x1 + x2) / 2 + 24, y, 10, "#7ce0be") +
            T((x1 + x2) / 2 - 24, y + 4, b1, "#162a38", 11) +
            T((x1 + x2) / 2 + 24, y + 4, b2, "#162a38", 11),
        )
        .join("") +
      `${pulse("M195 54C195 104 405 112 405 148C405 184 195 192 195 236", "#ffdf78", 4, 3, 4) + pulse("M405 54C405 104 195 112 195 148C195 184 405 192 405 236", "#7ef5cf", 4, 3, 4)}` +
      `${W(300, 26, "DNA double helix · two coiled strands of nucleotides", 15) + W(300, 260, "Base sequence (A, T, C, G) codes for the amino acid sequence of proteins", 12)}`,
    278,
  );
}

function visual(v) {
  let map = {
    carbs: () => carbDiagram("starch"),
    lipids: () => lipidProteinDiagram("lipid"),
    proteins: () => lipidProteinDiagram("protein"),
    foodtests: () => foodTestDiagram("iodine"),
    benedict: () => benedictScaleDiagram("high"),
    dna: () => dnaDiagram("helix"),
  };
  if (map[v])
    return `<div class="visual anatomy-stage">${map[v]()}<p class="sim-caption">Original shaded teaching model · not to scale</p></div>`;
  return "";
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
const simState = { carb: "starch", lp: "lipid", ft: "iodine", ben: "high", dna: "helix", prot: "enzyme" };
const labs = [
  [
    "carb",
    "1 · Carbohydrates made from glucose",
    [
      ["glucose", "Glucose"],
      ["starch", "Starch"],
      ["glycogen", "Glycogen"],
      ["cellulose", "Cellulose"],
    ],
    (v) => carbDiagram(v),
    (v) =>
      ({
        glucose: "Small, soluble reducing sugar (C, H, O) used in cellular respiration to release energy.",
        starch: "Long insoluble glucose chain used for energy storage in plants (iodine → blue-black).",
        glycogen:
          "Branched insoluble glucose chain used for energy storage in animal liver and muscle cells.",
        cellulose: "Tough, straight glucose fibres forming fully permeable plant cell walls.",
      })[v],
  ],
  [
    "lp",
    "2 · Lipids vs proteins",
    [
      ["lipid", "Lipid (fat / oil)"],
      ["protein", "Protein chain"],
    ],
    (v) => lipidProteinDiagram(v),
    (v) =>
      v === "lipid"
        ? "Lipids (C, H, O) consist of 1 glycerol + 3 fatty acid molecules; insoluble in water, positive cloudy white ethanol emulsion."
        : "Proteins (C, H, O, N) are long chains of 20 different amino acids; their sequence determines 3D shape and function (biuret → purple).",
  ],
  [
    "ft",
    "3 · Five IGCSE food tests bench",
    [
      ["iodine", "Iodine (starch)"],
      ["benedict", "Benedict's (sugar)"],
      ["biuret", "Biuret (protein)"],
      ["ethanol", "Ethanol (lipid)"],
      ["dcpip", "DCPIP (vit C)"],
    ],
    (v) => foodTestDiagram(v),
    (v) =>
      ({
        iodine: "Orange-brown iodine turns blue-black with starch (no heating required).",
        benedict:
          "Blue Benedict's turns green → yellow → orange → brick-red with reducing sugar ONLY when heated in a water bath.",
        biuret:
          "Blue biuret reagent turns purple/lilac with protein at room temperature (wear goggles — corrosive alkali).",
        ethanol:
          "Shake with ethanol first (no naked flames!), pour into cold water → cloudy white emulsion for fats/oils.",
        dcpip:
          "Blue DCPIP turns colourless when vitamin C is added drop by drop; fewer drops = higher vitamin C concentration.",
      })[v],
  ],
  [
    "ben",
    "4 · Benedict's semi-quantitative scale",
    [
      ["none", "0% (Blue)"],
      ["low", "Low (Green)"],
      ["med", "Moderate (Orange)"],
      ["high", "High (Brick-red)"],
    ],
    (v) => benedictScaleDiagram(v),
    (v) =>
      ({
        none: "Remains clear blue after heating: no reducing sugar present.",
        low: "Green colour/precipitate: trace or low concentration of reducing sugar.",
        med: "Yellow or orange precipitate: moderate concentration of reducing sugar.",
        high: "Dense brick-red precipitate: high concentration of reducing sugar.",
      })[v],
  ],
  [
    "dna",
    "5 · DNA double helix & base pairing",
    [
      ["helix", "Double helix"],
      ["ladder", "Complementary pairs"],
    ],
    (v) => dnaDiagram(v),
    (v) =>
      v === "helix"
        ? "DNA has two nucleotide strands coiled into a double helix, held together by bonds between complementary base pairs."
        : "Complementary base pairing: A always bonds with T, and C always bonds with G — so %A = %T and %C = %G.",
  ],
  [
    "prot",
    "6 · DNA code → protein shape",
    [
      ["enzyme", "Active site (enzyme)"],
      ["lipid", "Compare lipid"],
    ],
    (v) => (v === "enzyme" ? lipidProteinDiagram("protein") : lipidProteinDiagram("lipid")),
    (v) =>
      v === "enzyme"
        ? "The DNA base sequence determines the exact sequence of the 20 amino acids, which folds into a specific 3D protein shape (e.g. an enzyme active site)."
        : "Unlike proteins, lipids are not coded directly as amino acid chains — they are built from 1 glycerol + 3 fatty acids (C, H, O).",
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
    `<p class="sim-caption">Shaded procedural molecular animation · qualitative teaching model · not to scale</p>`;
  document.getElementById(id + "Text").textContent = l[4](v);
  document
    .querySelectorAll(`[data-lab="${id}"]`)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
  syncSimMotion();
}
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · interactive molecular studio</div><h1>See biological molecules in action.</h1><p class="muted">Explore six original interactive models of carbohydrates, lipids, proteins, all five food tests and DNA structure. Illustrative diagrams, not measured data.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select onchange="simSpeed=Number(this.value);labs.forEach(l=>drawSim(l[0]))"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div>${labs.map(([id, title, choices]) => `<section class="card lesson"><h3>${title}</h3><div class="row">${choices.map(([v, t]) => `<button class="sim-mode" data-lab="${id}" data-value="${v}" onclick="setSim('${id}','${v}')">${t}</button>`).join("")}</div><div class="visual anatomy-stage" id="${id}Plot"></div><p class="sim-note" id="${id}Text" aria-live="polite"></p></section>`).join("")}</div>`;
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
  let raw = document
      .querySelector("#calc" + i)
      .value.trim()
      .replace(/%$/, ""),
    n = Number(raw),
    c = CALCS[i],
    ok = raw !== "" && Number.isFinite(n) && Math.abs(n - c[2]) <= Math.max(1e-10, Math.abs(c[2]) * 0.005);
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
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original Paper 4 and Paper 6-style practice. Write your answer, reveal suggested marking points and self-mark up to the stated maximum.</p><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>One lipid molecule is made from <b>THREE fatty acids + ONE glycerol</b> (do not reverse them).</li><li>Always mention <b>heating in a water bath</b> for Benedict's test; biuret, iodine, ethanol and DCPIP need no heat.</li><li>In the DCPIP test, <b>FEWER drops</b> means a <b>HIGHER</b> vitamin C concentration.</li><li>In DNA, complementary base pairing is strictly <b>A–T</b> and <b>C–G</b> (double helix of two nucleotide strands).</li></ol></details>${ids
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
  dnaQuiz: {
    caption: "Section of a DNA double helix unwound (unlabeled vector diagram)",
    spots: [
      [82, 82, 162, 92],
      [485, 78, 312, 92],
      [485, 152, 312, 152],
      [95, 212, 248, 182],
    ],
    labels: [
      "Chain of nucleotides (strand backbone)",
      "Complementary base pair (A–T)",
      "Complementary base pair (C–G)",
      "Bonds holding opposite bases together",
    ],
    draw: () =>
      `<rect x="155" y="54" width="22" height="178" rx="9" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/>` +
      `<rect x="423" y="54" width="22" height="178" rx="9" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/>` +
      [
        ["A", "T", "#ff8da1", "#7ce0be", 92],
        ["T", "A", "#7ce0be", "#ff8da1", 122],
        ["C", "G", "#ffda79", "#7dbef2", 152],
        ["G", "C", "#7dbef2", "#ffda79", 182],
        ["A", "T", "#ff8da1", "#7ce0be", 212],
      ]
        .map(
          ([b1, b2, c1, c2, y]) =>
            `<rect x="177" y="${y - 9}" width="110" height="18" rx="6" fill="${c1}"/><rect x="313" y="${y - 9}" width="110" height="18" rx="6" fill="${c2}"/>` +
            line(`M287 ${y}H313`, "#ffffff", 3) +
            T(232, y + 5, b1, "#162a38", 13) +
            T(368, y + 5, b2, "#162a38", 13),
        )
        .join(""),
  },
  lipidQuiz: {
    caption: "Lipid molecule (left), protein chain (top right) and starch chain (bottom right)",
    spots: [
      [68, 95, 112, 142],
      [242, 60, 210, 115],
      [435, 58, 435, 104],
      [435, 232, 435, 196],
    ],
    labels: [
      "One glycerol molecule",
      "Three fatty acid molecules",
      "Long chain of amino acids (protein)",
      "Chain of glucose molecules (starch)",
    ],
    draw: () =>
      `<rect x="98" y="88" width="38" height="118" rx="10" fill="url(#purple)" stroke="#edd1fc" stroke-width="2.5"/>` +
      [110, 147, 184]
        .map(
          (y) =>
            `<path d="M136 ${y}Q172 ${y - 10} 208 ${y}T280 ${y}" fill="none" stroke="url(#gold)" stroke-width="14" stroke-linecap="round"/>`,
        )
        .join("") +
      line("M338 112L376 96L416 116L458 96L498 116L540 98", "#dceef2", 4) +
      [
        [338, 112, "#e88b9c"],
        [376, 96, "#85d6b8"],
        [416, 116, "#8cc2f0"],
        [458, 96, "#ffda79"],
        [498, 116, "#c99df2"],
        [540, 98, "#f0a675"],
      ]
        .map(([x, y, c]) => circle(x, y, 13, c))
        .join("") +
      line("M345 190H535", "#ffdf78", 4) +
      [352, 396, 440, 484, 528]
        .map(
          (x) =>
            `<polygon points="${x - 14},190 ${x - 7},178 ${x + 7},178 ${x + 14},190 ${x + 7},202 ${x - 7},202" fill="#75d4b0" stroke="#e4fff4" stroke-width="1.5"/>`,
        )
        .join(""),
  },
  foodTestQuiz: {
    caption: "Five positive food test results (unlabeled test tubes)",
    spots: [
      [90, 62, 90, 152],
      [195, 62, 195, 152],
      [300, 62, 300, 152],
      [405, 62, 405, 152],
      [510, 62, 510, 152],
    ],
    labels: [
      "Iodine test · starch (blue-black)",
      "Benedict's test · reducing sugar (brick-red)",
      "Biuret test · protein (purple)",
      "Ethanol emulsion · lipid (cloudy white)",
      "DCPIP test · vitamin C (colourless)",
    ],
    draw: () =>
      [
        [90, "#1e2545"],
        [195, "#c9482e"],
        [300, "#8f52b8"],
        [405, "#f0f3f5"],
        [510, "#d4eaf2"],
      ]
        .map(
          ([x, c]) =>
            `<rect x="${x - 24}" y="102" width="48" height="122" rx="20" fill="#1b3442" stroke="#d4edf5" stroke-width="3"/><rect x="${x - 20}" y="142" width="40" height="78" rx="16" fill="${c}"/>`,
        )
        .join(""),
  },
  benedictQuiz: {
    caption: "Four heated Benedict's test tubes after 5 minutes in an 80 °C water bath",
    spots: [
      [110, 62, 110, 148],
      [236, 62, 236, 148],
      [364, 62, 364, 148],
      [490, 62, 490, 148],
    ],
    labels: [
      "No reducing sugar (blue)",
      "Trace / low reducing sugar (green)",
      "Moderate reducing sugar (orange)",
      "High reducing sugar (brick-red)",
    ],
    draw: () =>
      [
        [110, "#4395d6"],
        [236, "#4ba868"],
        [364, "#e6a938"],
        [490, "#c9482e"],
      ]
        .map(
          ([x, c]) =>
            `<rect x="${x - 26}" y="102" width="52" height="122" rx="22" fill="#1b3442" stroke="#d4edf5" stroke-width="3"/><rect x="${x - 22}" y="142" width="44" height="78" rx="18" fill="${c}"/>`,
        )
        .join(""),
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
  section.innerHTML = `<h2>Predict · Observe · Explain</h2><p>Choose a model below. Before changing its controls, predict the result. Then compare your observation with your prediction and explain the biology.</p><label for="prediction43">Your prediction</label><textarea id="prediction43" placeholder="If I test a sample containing …, I predict … because …"></textarea><label for="observation43">Your observation and explanation</label><textarea id="observation43" placeholder="I observed … This happens because …"></textarea><p class="tiny muted">Notes are saved locally and included in your progress backup.</p>`;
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
    "Elements C, H, O",
    "Small soluble glucose",
    "Linked in long chains",
    "Insoluble storage / wall",
    "Starch, glycogen & cellulose",
  ],
  [
    "Elements C, H, O, N",
    "20 different amino acids",
    "Specific sequence in chain",
    "Folds into unique 3D shape",
    "Enzyme / antibody / carrier",
  ],
  [
    "Extract + Benedict's (blue)",
    "Heat in 80 °C water bath",
    "Blue → green → yellow",
    "Orange → brick-red ppt.",
    "High reducing sugar",
  ],
  [
    "No naked flames (safety)",
    "Shake food with ethanol",
    "Lipids dissolve in ethanol",
    "Pour into cold water",
    "Cloudy white emulsion",
  ],
  [
    "Nucleotides (A, T, C, G)",
    "Two strands coiled (helix)",
    "Bonds between A–T & C–G",
    "Base sequence = genetic code",
    "Determines protein amino acids",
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
  d.innerHTML = `<summary>Guided tutor · need a hint?</summary><p>Recall the elements, monomer sub-units, reagent colour changes, or DNA base-pairing rules before choosing an answer.</p><details><summary>Topic-specific cue</summary><p>${esc(["Carbohydrates contain C, H, O; starch (plants), glycogen (animals) and cellulose (walls) are all glucose chains.", "Lipids = 3 fatty acids + 1 glycerol (C, H, O); proteins = chains of 20 amino acids (C, H, O, N) determining 3D shape.", "Iodine → blue-black (starch); heated Benedict's → green/yellow/orange/brick-red; DCPIP → colourless (vit C).", "Biuret → purple (protein, no heat); ethanol then cold water → cloudy white emulsion (lipid, no flames).", "DNA double helix: two nucleotide strands joined by bonds between complementary base pairs A–T and C–G."][q.t] || "Recall the relevant definition.")}</p></details>`;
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
          a[0] >= 0.2 &&
          a[0] <= 2.5 &&
          a[1] >= 0 &&
          a[1] <= 100,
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
  const b = new Blob([JSON.stringify({ chapter: 4, version: 61, data, fonts }, null, 2)], {
    type: "application/json",
  });
  const u = URL.createObjectURL(b),
    a = document.createElement("a");
  a.href = u;
  a.download = "biolab-ch4-v61-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
importData = async function (el) {
  try {
    const f = el.files[0];
    if (!f) return;
    if (f.size > 10000000) throw Error();
    const x = JSON.parse(await f.text());
    if (x.chapter !== 4 || ![42, 60, 61].includes(x.version) || !v6validBackup(x.data)) throw Error();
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
    alert("Invalid or incompatible Chapter 4 backup. Your current progress was not replaced.");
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
      94: ["glucose monomers"],
      95: ["a glycerol"],
      96: ["amino acid"],
      97: ["blue black", "black-blue"],
      98: ["dcpip dye"],
      99: ["biuret test"],
      100: ["white emulsion", "cloudy white emulsion"],
      101: ["double-helix"],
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
  app.innerHTML = `<section class="hero"><h1>Timed practice examination</h1><p>Original Chapter 4 questions. Answers and explanations are withheld until submission.</p><label>Questions <select id="mockCount60"><option>10</option><option selected>20</option><option>30</option></select></label><label>Duration (minutes) <select id="mockMinutes60"><option>10</option><option selected>20</option><option>30</option><option>45</option></select></label><button class="primary" onclick="mockStart60()">Begin examination</button> <button onclick="history60()">Examination history</button></section>`;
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

// Cognitive levels heuristic tailored to Chapter 4
function level60(q) {
  if (
    /investigation|controlled|control|mistake|shake|safety|flammable|mutation|percentage|1000 bases|14 A/i.test(
      q.p,
    )
  )
    return 4;
  if (
    /Juice X|peanut|unknown|egg white|sequence A T|reads C G|30%|22%|10 complete|stays blue|sucrose/i.test(
      q.p,
    ) ||
    q.kind === "order"
  )
    return 3;
  if (
    /why|how|compare|contrast|difference|determines|essential|role/i.test(q.p) ||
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

// Investigation studio: DCPIP Vitamin C titration simulator (inverse curve: drops = 12 / concentration)
const lab60 = lab;
lab = function () {
  lab60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Investigation studio · DCPIP vitamin C titration</h2><p>Explore the inverse relationship between vitamin C concentration (mg/cm³) in a juice sample and the number of drops required to decolourise 2 cm³ of blue DCPIP solution.</p><label>Vitamin C concentration <strong id="lightVal60">1.0 mg/cm³</strong><input id="light60" type="range" min="0.2" max="2.0" step="0.2" value="1.0" oninput="lightUpdate60()"></label><div id="lightPlot60"></div><div class="row"><button onclick="lightRecord60()">Record reading</button><button onclick="lightClear60()">Clear readings</button></div><div id="lightData60"></div><details><summary>Experimental variables and interpretation</summary><p>Independent: vitamin C concentration (mg/cm³). Dependent: number of drops needed to turn DCPIP from blue to colourless. Controls: volume and concentration of DCPIP (2 cm³), drop size (same pipette/syringe), gentle swirling without vigorous aeration. Higher vitamin C concentration requires FEWER drops. Values are illustrative teaching data.</p></details>`;
  app.append(e);
  lightUpdate60();
  lightTable60();
};
function lightDiameter60(c) {
  return +(12 / c).toFixed(1);
}
function lightUpdate60() {
  let c = +document.querySelector("#light60").value,
    drops = lightDiameter60(c);
  document.querySelector("#lightVal60").textContent = c.toFixed(1) + " mg/cm³";
  document.querySelector("#lightPlot60").innerHTML =
    `<svg viewBox="0 0 320 140" role="img" aria-label="${drops} drops needed at ${c.toFixed(1)} milligrams per cubic centimetre"><rect x="132" y="28" width="56" height="86" rx="22" fill="#e8f5fa" stroke="#087f72" stroke-width="3"/><rect x="136" y="64" width="48" height="46" rx="18" fill="${drops <= 10 ? "#e6f5fa" : drops <= 24 ? "#b5dff2" : "#6cb4e8"}" stroke="#087f7230"/><text x="160" y="132" text-anchor="middle" fill="currentColor">${drops} drops to decolourise DCPIP (${c.toFixed(1)} mg/cm³)</text></svg>`;
}
function lightRecord60() {
  let x = +document.querySelector("#light60").value;
  data.light60 ??= [];
  data.light60.push([+x.toFixed(1), lightDiameter60(x)]);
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
    `<svg viewBox="0 0 320 180" role="img" aria-label="Graph of DCPIP drops needed against vitamin C concentration"><path d="M40 12V145H295" fill="none" stroke="currentColor"/><text x="168" y="172" text-anchor="middle" fill="currentColor" font-size="11">Vitamin C concentration (mg/cm³)</text><text x="44" y="10" fill="currentColor" font-size="10">Drops to decolourise</text>${[0.2, 1.0, 2.0].map((x) => `<text x="${40 + ((x - 0.2) * 245) / 1.8}" y="158" text-anchor="middle" fill="currentColor" font-size="10">${x.toFixed(1)}</text>`).join("")}${[0, 30, 60].map((y) => `<text x="34" y="${145 - y * 2}" text-anchor="end" fill="currentColor" font-size="10">${y}</text>`).join("")}<polyline points="${sorted.map(([x, y]) => `${40 + ((x - 0.2) * 245) / 1.8},${145 - y * 2}`).join(" ")}" fill="none" stroke="#087f72" stroke-width="2"/>${sorted.map(([x, y]) => `<circle cx="${40 + ((x - 0.2) * 245) / 1.8}" cy="${145 - y * 2}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th>Vitamin C (mg/cm³)</th><th>Drops needed</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(x.toFixed(1))}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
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
    "Nitrogen is present in proteins (C, H, O, N), not in carbohydrates.",
    "Carbohydrates are made of C, H and O — not phosphorus.",
    "Iron is a mineral found in haemoglobin, not a base element of carbohydrates.",
  ],
  1: [
    "",
    "Amino acids are the building blocks of proteins, not carbohydrates.",
    "Fatty acids combine with glycerol to form lipids.",
    "Nucleotides are the building blocks of DNA.",
  ],
  16: [
    "",
    "This reverses the ratio: a lipid has ONE glycerol joined to THREE fatty acids.",
    "Long chains of glucose form starch, glycogen or cellulose.",
    "Long chains of 20 different amino acids form proteins.",
  ],
  30: [
    "",
    "Benedict's solution tests for reducing sugars (needs heat; blue → brick-red).",
    "Biuret reagent tests for proteins (blue → purple).",
    "DCPIP tests for vitamin C (blue → colourless).",
  ],
  33: [
    "",
    "Glucose IS a reducing sugar — it just needs heating to react with Benedict's.",
    "Iodine detects starch, not Benedict's.",
    "Blue-black is the positive iodine test for starch.",
  ],
  35: [
    "",
    "Fewer drops means MORE concentrated vitamin C (each drop supplies more vitamin C).",
    "Different drop counts with identical DCPIP volumes prove different concentrations.",
    "Both juices decolourised blue DCPIP, proving vitamin C is present in both.",
  ],
  45: [
    "",
    "Benedict's solution tests for reducing sugars and requires heating.",
    "Iodine solution tests for starch (orange-brown → blue-black).",
    "DCPIP tests for vitamin C (blue → colourless).",
  ],
  47: [
    "",
    "Iodine tests for starch, not lipids.",
    "Biuret tests for protein, not lipids.",
    "DCPIP tests for vitamin C, not lipids.",
  ],
  63: [
    "",
    "A never pairs with C — A pairs exclusively with T, and C with G.",
    "A pairs with T (not G) and C pairs with G (not T).",
    "Base pairing is strictly specific (complementary), never random.",
  ],
  67: [
    "",
    "30% is the percentage of C (which pairs with G), not A.",
    "40% is the combined total of A + T; divide by 2 to get A alone (20%).",
    "70% ignores that C also takes up 30% of the bases.",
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

// Two Chapter 4 quantitative inquiry models
const inquiryModels61 = {
  dna: {
    title: "DNA base-pairing model · complementary percentages",
    variable: "Percentage of Adenine (% A) in double-stranded DNA",
    unit: "Percentage of Cytosine (% C = (100 − 2×%A) ÷ 2)",
    min: 10,
    max: 40,
    step: 2,
    start: 24,
    calc: (x) => 50 - x,
    explain:
      "Because A always pairs with T (%A = %T) and C always pairs with G (%C = %G), increasing %A decreases %C linearly (%C = 50 − %A). Every real intact double-stranded DNA molecule obeys this exact Chargaff pairing rule.",
    control: "Ensure the sample is intact double-stranded DNA (not single-stranded viral RNA/DNA).",
  },
  lipid: {
    title: "Lipid synthesis model · fatty acids required",
    variable: "Number of lipid (triglyceride) molecules formed",
    unit: "Total fatty acid molecules combined (3 × N)",
    min: 5,
    max: 40,
    step: 5,
    start: 15,
    calc: (x) => 3 * x,
    explain:
      "Every single lipid (fat or oil) molecule combines exactly three fatty acid chains with one glycerol molecule. Doubling the number of lipids doubles both fatty acids and glycerol required in a fixed 3:1 ratio.",
    control: "Count complete lipid (triglyceride) molecules only.",
  },
};
function inquiryMarkup61(k) {
  let m = inquiryModels61[k];
  return `<section class="card section inquiry61"><h2>${esc(m.title)}</h2><p>${esc(m.explain)}</p><label for="range61${k}">${esc(m.variable)} <strong id="val61${k}"></strong></label><input id="range61${k}" type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${m.start}" oninput="inquiryUpdate61('${k}')"><p id="out61${k}" role="status"></p><div class="row"><button onclick="inquiryRecord61('${k}')">Record reading</button><button onclick="inquiryClear61('${k}')">Clear readings</button></div><div id="graph61${k}"></div><details><summary>Variables and evaluation</summary><p>Independent: ${esc(m.variable)}. Dependent: ${esc(m.unit)}. Controls: ${esc(m.control)}</p><p>Explain the relationship mathematically and link it to the molecular structure in Chapter 4.</p></details></section>`;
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
    max = Math.max(m.calc(m.min), m.calc(m.max)),
    px = (x) => 40 + ((x - m.min) / (m.max - m.min)) * 255,
    py = (y) => 145 - (y / max) * 120;
  document.querySelector("#graph61" + k).innerHTML =
    `<svg viewBox="0 0 330 175" role="img" aria-label="Graph of recorded model readings; data also in table"><path d="M40 20V145H295" stroke="currentColor" fill="none"/>${[0, 0.5, 1].map((f) => `<text x="33" y="${py(max * f) + 4}" text-anchor="end" fill="currentColor" font-size="10">${+(max * f).toFixed(1)}</text><text x="${px(m.min + (m.max - m.min) * f)}" y="160" text-anchor="middle" fill="currentColor" font-size="10">${m.min + (m.max - m.min) * f}</text>`).join("")}<polyline points="${a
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

// Connected edition: Chapter 4 teacher sync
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
    chapter: 4,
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
    if (!r.ok || result.success !== true || Number(result.chapter) !== 4 || result.trackingVersion !== 2)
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
