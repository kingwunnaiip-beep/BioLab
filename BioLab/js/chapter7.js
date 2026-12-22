const app = document.querySelector("#app"),
  KEY = "biolab.ch7.v62",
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
  return persist62(data);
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
  if (view === "learn" && lessonFilter === "wrong") resetLessons62();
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
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core &amp; Extended</div><h1>Human<br><span style="color:var(--mint)">nutrition.</span></h1><p class="muted">Chapter 7 · Learn diet, digestion and absorption one card at a time. Textbook-style vector diagrams (digestive system, human tooth, villus Fig 7.14 &amp; enzyme summary Fig 7.12), bile emulsification models, DCPIP/Visking practicals and exam training.</p><p class="tiny muted">Chapter 7 covers Core and Supplement material from Cambridge IGCSE Biology (0610) §7 Human nutrition (Coursebook 4th ed., Chapter 7: §§7.1–7.4, pp. 111–127).</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 7 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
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
      CALCS.filter((_, i) => data.calculated[i] === true).length +
        "/" +
        CALCS.length +
        " solved at least once",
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="go('review')">Review Practice & Learn</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on Cambridge IGCSE Biology (0610) Coursebook 4th ed., Chapter 7: Human nutrition (pp. 111–127). Original questions, animated models, textbook-style vector recreations modeled on Figs 7.2, 7.12, 7.14 &amp; Exam Q6–Q7, and illustrative data; not official Cambridge questions.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted"><span id="profileSummary62">${saveSummary62()}</span> · Level ${1 + Math.floor(data.xp / 100)}</p>`;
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
  delete session.legacy62;
}
function select(i) {
  let q = current();
  if (session.checked) return;
  if (q.kind === "multi") {
    haptic("tap");
    session.sel = session.sel.includes(i) ? session.sel.filter((v) => v !== i) : [...session.sel, i];
    store();
    render(false);
    focusStudyControl(app.querySelectorAll(".option")[session.order.indexOf(i)]);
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
    let controls = app.querySelectorAll(".order")[j]?.querySelectorAll("button");
    if (controls) {
      let m = d < 0 ? 0 : 1;
      focusStudyControl(controls[m].disabled ? controls[1 - m] : controls[m]);
    }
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

// Commit one attempt, including its schedule and feedback, before painting it.
function components62(q, selected) {
  if (!Array.isArray(selected)) return {};
  if (q.kind === "multi") {
    const hits = q.a.filter((i) => selected.includes(i)).length;
    const extras = selected.filter((i) => !q.a.includes(i)).length;
    return { hits, extras, partial: [Math.max(0, hits - extras), q.a.length] };
  }
  if (["match", "drag"].includes(q.kind)) {
    const hits = selected.filter((v, i) => v === i).length;
    return { hits, extras: 0, partial: [hits, q.opts.length] };
  }
  return {};
}
function learningCredit62(r, q, selected) {
  if (r.skip || !r.partial) return "";
  const [credit, total] = r.partial;
  const summary = "Learning credit " + credit + "/" + total;
  if (q.kind !== "multi") return '<p class="learning-credit">' + esc(summary) + " · correct pairs</p>";
  if (!Number.isInteger(r.hits) && q.kind === "multi" && total !== q.a.length)
    return '<p class="learning-credit">Original learning credit ' + esc(credit + "/" + total) + "</p>";
  const info = Number.isInteger(r.hits) ? r : components62(q, selected);
  if (!Number.isInteger(info.hits)) return '<p class="learning-credit">' + esc(summary) + "</p>";
  const counts = info.hits + "/" + total + " correct choices selected · " + info.extras + " extra";
  const rule = info.extras ? " Each extra choice costs one point, down to zero." : "";
  return '<p class="learning-credit">' + esc(counts) + "<br>" + esc(summary + "." + rule) + "</p>";
}
function reviewDays62(correct, streak, level = "auto") {
  if (!correct) return 1;
  const factor = level === "easy" ? 2 : level === "hard" ? 0.5 : 1;
  return Math.min(30, Math.max(1, Math.round(2 ** streak * factor)));
}
function check(skip = false) {
  if (!session || session.checked || session.finished) return;
  const q = current();
  if (!skip && !valid(q)) {
    haptic("wrong");
    alert("Please complete your answer first.");
    return;
  }
  const correct = !skip && grade(q, session.sel);
  const r = { id: q.id, correct, skip, points: 0 };
  r.prompt = prompt60(q);
  if (q.diagram) r.markers60 = v6markers(q).slice();
  v6ensure();
  if (skip) {
    data.skipped60[q.id] = (data.skipped60[q.id] || 0) + 1;
  } else {
    delete data.skipped60[q.id];
    const daily = (data.days[day()] ??= {});
    if (!Object.hasOwn(daily, q.id)) {
      r.points = correct ? 15 : 5;
      daily[q.id] = r.points;
      data.xp += r.points;
    }
    data.records[q.id] = { correct, attempts: (data.records[q.id]?.attempts || 0) + 1 };
    if (correct) delete data.practiceMistakes[q.id];
    else
      data.practiceMistakes[q.id] = {
        selected: Array.isArray(session.sel) ? session.sel.slice() : session.sel,
        skip: false,
        attempts: (data.practiceMistakes[q.id]?.attempts || 0) + 1,
      };
    const stats = (data.stats60[q.id] ??= { attempts: 0, correct: 0, first: correct, streak: 0 });
    stats.attempts++;
    stats.correct += Number(correct);
    stats.streak = correct ? stats.streak + 1 : 0;
    data.revision43 ??= {};
    data.revision43[q.id] = {
      due: Date.now() + reviewDays62(correct, stats.streak) * V6DAY,
      level: "auto",
    };
    Object.assign(r, components62(q, session.sel));
  }
  session.answers.push(r);
  session.checked = true;
  store();
  haptic(skip ? "tap" : correct ? "correct" : "wrong");
  render(false);
  if (!skip) signal52(correct, app.querySelector(".question-card"));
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
  if (q.kind === "multi" && c && session.legacy62)
    controls =
      "<p>This card has changed since you answered it. Your original score is preserved. The current answer appears below.</p>";
  else if (q.kind === "multi")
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
          `<div class="order"><span>${j + 1}. ${esc(q.opts[i])}</span><button ${c || j === 0 ? "disabled" : ""} onclick="move(${j},-1)" aria-label="Move up · ${esc(q.opts[i])}">↑</button><button ${c || j === s.length - 1 ? "disabled" : ""} onclick="move(${j},1)" aria-label="Move down · ${esc(q.opts[i])}">↓</button></div>`,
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
  app.innerHTML = `<div class="feed"><div class="feedtop"><span class="eyebrow">Study feed · ${session.i + 1}/${session.ids.length}</span><span class="tiny muted">Level ${1 + Math.floor(data.xp / 100)}</span></div><div class="bar"><i style="width:${(100 * (session.i + (c ? 1 : 0))) / session.ids.length}%"></i></div><article class="question-card ${animate ? "appear" : ""}"><div class="eyebrow">${topics[q.t]} · ${type}</div><h2>${esc(q.p)}</h2>${q.diagram ? quizDiagram(q, c, s) : q.visual ? visual(q.visual) : ""}${controls}${!c ? `<div class="row" style="margin-top:15px"><button class="small" onclick="check(true)">Skip</button>${!["mc", "tf", "hot", "label"].includes(q.kind) ? '<button class="primary grow" onclick="check()">Check answer</button>' : '<span class="muted tiny">Tap an answer</span>'}</div>` : `<div class="feedback ${r.skip ? "skipped62" : r.correct ? "" : "bad"}"><b>${r.correct ? "✓ Correct!" : r.skip ? "Skipped · learn the answer" : "Not quite — keep going"} ${r.points ? " · +" + r.points + " XP" : ""}</b><p class="answer">${esc(answer(q))}</p>${learningCredit62(r, q, s)}<p>${esc(q.e)}</p></div><button class="swipe" id="swipe" onclick="next()">${session.i === session.ids.length - 1 ? "Finish round" : "Next card"}</button>`}</article><p class="tiny muted" style="text-align:center">${c ? "Review the explanation before continuing." : "No timer. Think before you answer."}</p></div>`;
}

function results() {
  const a = session.answers;
  const answered = a.filter((r) => !r.skip);
  const c = answered.filter((r) => r.correct).length;
  const skipped = a.length - answered.length;
  const xp = answered.reduce((n, r) => n + (Number(r.points) || 0), 0);
  const heading = answered.length ? c + "/" + answered.length : "No scored answers";
  const totals =
    answered.length + " attempted · " + (answered.length - c) + " incorrect · " + skipped + " skipped";
  app.innerHTML = `<div class="feed card">
        <div class="eyebrow">Round complete</div>
        <h1 style="color:var(--mint)">${heading}</h1>
        <p>${totals}</p>
        <p>+${xp} XP this round.${skipped ? " Skipped cards are excluded from your score." : ""}</p>
        <div class="row">
            <button class="primary" onclick="start(session.t,session.n)">New round</button>
            ${skipped ? '<button onclick="retrySkipped60()">Retry pending skips</button>' : ""}
            <button onclick="go('home')">Home</button>
        </div>
        <h2>Review</h2>
        ${a
          .map(
            (r) => `<div class="review">
            <strong style="color:var(${r.skip ? "--muted" : r.correct ? "--mint" : "--pink"})">${r.skip ? "Skipped" : r.correct ? "Correct" : "Incorrect"}</strong> · ${recapPrompt62(r)}<p class="tiny muted">${esc(answer(Q[r.id]))} — ${esc(Q[r.id].e)}</p>${recapDiagram62(r)}
            ${learningCredit62(r, Q[r.id])}
        </div>`,
          )
          .join("")}
    </div>`;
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
  feed.querySelector(":scope > p.tiny.muted")?.remove();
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
    e.target.id === "swipe" &&
    !e.repeat &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
    next();
  }
});
const SVG = (b, w = 600, h = 280) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Human nutrition and digestion teaching diagram">${b}</svg>`;
const T = (x, y, s, c = "#25354c", size = 14) =>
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
  if (simPaused) return stillPulse62(d, color, n, r);
  return Array.from(
    { length: n },
    (_, i) =>
      `<circle r="${r}" fill="${color}" stroke="#fff" stroke-width=".6"><animateMotion path="${d}" dur="${secs / simSpeed}s" begin="-${(i * secs) / n / simSpeed}s" repeatCount="indefinite"/></circle>`,
  ).join("");
}
let stageCount = 0;
function stage(b, h = 280) {
  let suffix = ++stageCount;
  const defs = `<defs><linearGradient id="stagebg" x2="0" y2="1"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></linearGradient><radialGradient id="tissue" cx=".3" cy=".28" r=".85"><stop stop-color="#fff0e0"/><stop offset=".55" stop-color="#ba8b7e"/><stop offset="1" stop-color="#60474a"/></radialGradient><radialGradient id="glass" cx=".28" cy=".22" r=".9"><stop stop-color="#e9feff"/><stop offset=".26" stop-color="#8ed7e7"/><stop offset=".73" stop-color="#4a91ad"/><stop offset="1" stop-color="#244b68"/></radialGradient><linearGradient id="muscle" x2=".2" y2="1"><stop stop-color="#e37c86"/><stop offset=".48" stop-color="#a63646"/><stop offset="1" stop-color="#571c2d"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe8a3"/><stop offset="1" stop-color="#c98e2b"/></linearGradient><radialGradient id="purple" cx=".25" cy=".2"><stop stop-color="#efc6ff"/><stop offset=".58" stop-color="#9f76b3"/><stop offset="1" stop-color="#49375c"/></radialGradient><radialGradient id="greenGerm" cx=".3" cy=".3"><stop stop-color="#d7f9a8"/><stop offset=".6" stop-color="#75b548"/><stop offset="1" stop-color="#33591e"/></radialGradient></defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="url(#stagebg)"/>${b}`.replace(
      /(id="|url\(#)(stagebg|tissue|glass|muscle|gold|purple|greenGerm)(?="|\))/g,
      (_, prefix, id) => prefix + id + suffix,
    ),
    600,
    h,
  );
}
const W = (x, y, s, z = 14) => T(x, y, s, "#f2f7fa", z);

// --- CHAPTER 7 TEXTBOOK-MATCHED ILLUSTRATION HELPERS (WHITE BOOK-STYLE STAGE) ---
function bookStage(body, h = 280) {
  let suffix = ++stageCount;
  const defs = `<defs>
    <linearGradient id="bkLiver" x2="1" y2="1"><stop stop-color="#c96857"/><stop offset="1" stop-color="#8c372b"/></linearGradient>
    <linearGradient id="bkStom" x2="0" y2="1"><stop stop-color="#f7c8c0"/><stop offset="1" stop-color="#e09286"/></linearGradient>
    <linearGradient id="bkDentine" x2="0" y2="1"><stop stop-color="#fff4c4"/><stop offset="1" stop-color="#e8d084"/></linearGradient>
    <linearGradient id="bkPulp" x2="0" y2="1"><stop stop-color="#f28c98"/><stop offset="1" stop-color="#c44558"/></linearGradient>
    <linearGradient id="bkEpi" x2="1" y2="0"><stop stop-color="#f7c6d4"/><stop offset="1" stop-color="#e39bb1"/></linearGradient>
    <linearGradient id="bkLact" x2="0" y2="1"><stop stop-color="#fff1a6"/><stop offset="1" stop-color="#e6c453"/></linearGradient>
  </defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="#ffffff"/>${body}`.replace(
      /(id="|url\(#)(bkLiver|bkStom|bkDentine|bkPulp|bkEpi|bkLact)(?="|\))/g,
      (_, p, id) => p + id + suffix,
    ),
    600,
    h,
  );
}

// Human digestive system (modeled on Coursebook Exam Q6 / Fig 7.7)
function drawBookGut() {
  return (
    `<path d="M238 42C242 20 264 14 298 14C332 14 352 24 356 46L354 64L388 84V268H210V84L244 64Z" fill="#f7fafc" stroke="#9eb7c4" stroke-width="1.6"/>` +
    `<path d="M294 44H306V124H294Z" fill="#f2b8b0" stroke="#7a3b34" stroke-width="1.8"/>` +
    `<path d="M226 124C226 108 264 106 292 118C296 132 280 158 242 162C228 162 224 146 226 124Z" fill="url(#bkLiver)" stroke="#5c2119" stroke-width="2"/>` +
    `<ellipse cx="272" cy="158" rx="9" ry="6" fill="#6ab55b" stroke="#295922" stroke-width="1.4"/>` +
    `<path d="M300 120C328 112 362 126 360 150C358 174 328 180 302 168C296 164 296 146 300 120Z" fill="url(#bkStom)" stroke="#8c3f34" stroke-width="2"/>` +
    `<path d="M292 174C316 170 342 174 354 182C340 190 314 188 292 182Z" fill="#f5de7a" stroke="#967717" stroke-width="1.8"/>` +
    `<path d="M242 256V194H360V254H304V268" fill="none" stroke="#c99c8c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M292 172C274 176 270 192 292 198C336 204 342 212 294 218C258 222 258 232 300 236C334 240 330 250 288 250" fill="none" stroke="#e8a4a8" stroke-width="8" stroke-linecap="round"/>`
  );
}

// Human molar tooth internal longitudinal section (modeled on Coursebook Exam Q7c)
function drawBookTooth() {
  return (
    `<rect x="190" y="138" width="220" height="128" rx="14" fill="#f5d9cf" stroke="#b87b6c" stroke-width="1.8"/>` +
    `<path d="M220 138C220 116 246 116 254 138H346C354 116 380 116 380 138V154H220Z" fill="#ed9aa4" stroke="#9e4350" stroke-width="1.8"/>` +
    `<path d="M240 144L252 252L284 252L294 192L306 192L316 252L348 252L360 144Z" fill="#d9cbb0" stroke="#786a4e" stroke-width="3.5"/>` +
    `<path d="M236 138C226 98 238 44 268 42C284 40 292 52 300 52C308 52 316 40 332 42C362 44 374 98 364 138Z" fill="#ffffff" stroke="#24374e" stroke-width="3"/>` +
    `<path d="M248 140C242 104 252 62 272 60C286 58 292 68 300 68C308 68 314 58 328 60C348 62 358 104 352 140L342 246H322L312 184H288L278 246H258Z" fill="url(#bkDentine)" stroke="#9e8234" stroke-width="1.8"/>` +
    `<path d="M276 124C276 98 324 98 324 124L322 172L334 246H326L310 176H290L274 246H266L278 172Z" fill="url(#bkPulp)" stroke="#8c2535" stroke-width="1.6"/>` +
    line("M272 248L286 156L298 118 M328 248L314 156L302 118", "#d62839", 1.8) +
    line("M276 248L290 158L302 122", "#2a6fdb", 1.5) +
    line("M324 248L310 158L298 122", "#ffd43b", 1.4)
  );
}

// Intestinal villus longitudinal section (modeled on Coursebook Fig 7.14)
function drawBookVillus() {
  return (
    `<path d="M214 262V104C214 48 250 32 300 32C350 32 386 48 386 104V262Z" fill="url(#bkEpi)" stroke="#9e3b58" stroke-width="2.4"/>` +
    `<path d="M210 112C210 42 252 26 300 26C348 26 390 42 390 112" fill="none" stroke="#9e3b58" stroke-width="4" stroke-dasharray="3 3"/>` +
    `<path d="M236 262V108C236 66 262 54 300 54C338 54 364 66 364 108V262Z" fill="#fff7f9" stroke="#c97d94" stroke-width="1.6"/>` +
    `<path d="M286 262V96C286 78 314 78 314 96V262Z" fill="url(#bkLact)" stroke="#9e821e" stroke-width="2"/>` +
    `<path d="M248 262V112C248 72 272 62 300 62C328 62 352 72 352 112V262" fill="none" stroke="#d93848" stroke-width="5"/>` +
    `<path d="M254 114H284 M316 114H346 M254 156H284 M316 156H346 M254 198H284 M316 198H346" fill="none" stroke="#d93848" stroke-width="3"/>` +
    `<path d="M352 162V262 M352 226H396" fill="none" stroke="#2d6bb8" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M248 226H204" fill="none" stroke="#d93848" stroke-width="6" stroke-linecap="round"/>`
  );
}

// Summary of physical & chemical digestion (modeled on Coursebook Fig 7.12 — 4 quadrants)
function drawBookEnzyme() {
  const box = (x, y, w, h, bg) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${bg}" stroke="#8da9b4" stroke-width="1.6"/>`;
  const hex = (cx, cy, c = "#5ca8e0") =>
    `<polygon points="${cx - 10},${cy} ${cx - 5},${cy - 8} ${cx + 5},${cy - 8} ${cx + 10},${cy} ${cx + 5},${cy + 8} ${cx - 5},${cy + 8}" fill="${c}" stroke="#1f4d73" stroke-width="1.4"/>`;
  return (
    box(28, 58, 256, 94, "#f6fcf2") +
    `<circle cx="78" cy="106" r="24" fill="#f5cf42" stroke="#9e7810" stroke-width="2"/>` +
    line("M112 106H144 M138 100L144 106L138 112", "#297036", 2.5) +
    [
      [172, 92],
      [192, 102],
      [176, 118],
      [204, 90],
      [214, 112],
      [232, 96],
      [244, 116],
    ]
      .map(
        ([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f5cf42" stroke="#9e7810" stroke-width="1.4"/>`,
      )
      .join("") +
    box(316, 58, 256, 94, "#f2f9ff") +
    [340, 360, 380, 400, 420].map((x) => hex(x, 106, "#5ca8e0")).join("") +
    line("M438 106H466 M460 100L466 106L460 112", "#1f4d73", 2.5) +
    hex(488, 92, "#7ec4f2") +
    hex(508, 92, "#7ec4f2") +
    hex(488, 120, "#7ec4f2") +
    hex(508, 120, "#7ec4f2") +
    box(316, 164, 256, 94, "#edf9f4") +
    hex(356, 210, "#7ec4f2") +
    hex(376, 210, "#7ec4f2") +
    line("M400 210H432 M426 204L432 210L426 216", "#087f72", 2.5) +
    hex(464, 196, "#56c49d") +
    hex(496, 214, "#56c49d") +
    hex(530, 196, "#56c49d") +
    box(28, 164, 256, 94, "#fff5f7") +
    [
      [54, 210, "#e06c75"],
      [74, 210, "#61afef"],
      [94, 210, "#98c379"],
      [114, 210, "#d19a66"],
    ]
      .map(
        ([x, y, c]) =>
          `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="4" fill="${c}" stroke="#24374e" stroke-width="1.4"/>`,
      )
      .join("") +
    line("M134 210H164 M158 204L164 210L158 216", "#b84060", 2.5) +
    [
      [192, 194, "#e06c75"],
      [220, 218, "#61afef"],
      [244, 194, "#98c379"],
      [262, 218, "#d19a66"],
    ]
      .map(
        ([x, y, c]) =>
          `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="4" fill="${c}" stroke="#24374e" stroke-width="1.3"/>`,
      )
      .join("")
  );
}

// --- CHAPTER 7 ANIMATED SHADED STUDIO MODELS ---
function dietSimDiagram(mode = "energy") {
  if (mode === "defic")
    return stage(
      `<rect x="30" y="72" width="126" height="136" rx="16" fill="url(#gold)" stroke="#fff3c4" stroke-width="2"/>` +
        `<rect x="168" y="72" width="126" height="136" rx="16" fill="url(#glass)" stroke="#d4f6ff" stroke-width="2"/>` +
        `<rect x="306" y="72" width="126" height="136" rx="16" fill="url(#purple)" stroke="#edd1fc" stroke-width="2"/>` +
        `<rect x="444" y="72" width="126" height="136" rx="16" fill="url(#muscle)" stroke="#ffc4cb" stroke-width="2"/>` +
        W(93, 104, "Vitamin C", 13) +
        W(93, 128, "Collagen", 11.5) +
        W(93, 152, "Lack →", 10.5) +
        W(93, 174, "SCURVY", 12.5) +
        W(231, 104, "Vitamin D", 13) +
        W(231, 128, "Ca²⁺ uptake", 11.5) +
        W(231, 152, "Lack →", 10.5) +
        W(231, 174, "RICKETS", 12.5) +
        W(369, 104, "Calcium", 13) +
        W(369, 128, "Bones/clot", 11.5) +
        W(369, 152, "Lack →", 10.5) +
        W(369, 174, "BRITTLE", 12) +
        W(507, 104, "Iron", 13) +
        W(507, 128, "Haemoglobin", 11.5) +
        W(507, 152, "Lack →", 10.5) +
        W(507, 174, "ANAEMIA", 12.5) +
        W(300, 26, "Essential vitamins & minerals · roles & deficiency diseases (Tables 7.1–7.2)", 13.5) +
        W(
          300,
          248,
          "Balanced diet = carbohydrates + proteins + fats + vitamins + minerals + water + fibre",
          11.5,
        ),
      276,
    );
  const bars = [
    ["Child 8y", 7.5, "#64c4de"],
    ["Teen ♂", 11.5, "#f59f3d"],
    ["Teen ♀", 9.0, "#64c4de"],
    ["Adult ♂", 10.5, "#f59f3d"],
    ["Adult ♀", 8.0, "#64c4de"],
    ["Pregnant", 9.2, "#7ce0be"],
  ];
  return stage(
    `<path d="M56 54V218H558" fill="none" stroke="#c7e6ff" stroke-width="2.2"/>` +
      bars
        .map(([lbl, mj, col], i) => {
          const x = 76 + i * 78,
            h = Math.round(mj * 12.5),
            y = 218 - h;
          return (
            `<rect x="${x}" y="${y}" width="44" height="${h}" rx="6" fill="${col}" stroke="#fff" stroke-width="1.2"/>` +
            W(x + 22, y - 8, mj + " MJ", 10.5) +
            W(x + 22, 236, lbl, 10.5)
          );
        })
        .join("") +
      W(300, 24, "Daily energy requirements across life stages (modeled on Fig 7.2)", 14) +
      W(
        300,
        264,
        "Depends on age, sex, activity level & pregnancy · 1 g fat ≈ 2× energy of 1 g carb/protein",
        11,
      ),
    280,
  );
}

function gutSimDiagram(mode = "canal") {
  const show = mode === "canal";
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookGut() + (show ? pulse("M300 48V124Q336 144 300 172Q272 194 316 210Q280 232 304 260", "#087f72", 5, 3, 4.5) : pulse("M264 148L286 176 M324 182L292 178", "#e08a19", 4, 2, 4.5)) + T(300, 20, show ? "Alimentary canal pathway (mouth → anus)" : "Associated organs (liver, gall bladder, pancreas → duodenum)", "#24374e", 13.5) + T(142, 138, "Liver (makes bile)", "#8c372b", 12) + T(448, 144, "Stomach (HCl + pepsin)", "#8c3f34", 12) + T(452, 184, "Pancreas (enzymes)", "#80541c", 12) + T(456, 228, "Small intestine (ileum)", "#9e3b58", 12), 278)}</div>`;
}

function toothSimDiagram(mode = "section") {
  if (mode === "types")
    return stage(
      `<rect x="34" y="84" width="120" height="106" rx="16" fill="url(#glass)" stroke="#d4f6ff" stroke-width="2"/>` +
        `<rect x="172" y="84" width="120" height="106" rx="16" fill="url(#muscle)" stroke="#ffc4cb" stroke-width="2"/>` +
        `<rect x="310" y="84" width="120" height="106" rx="16" fill="url(#gold)" stroke="#fff3c4" stroke-width="2"/>` +
        `<rect x="448" y="84" width="120" height="106" rx="16" fill="url(#greenGerm)" stroke="#e4ffc4" stroke-width="2"/>` +
        W(94, 118, "Incisors", 13.5) +
        W(94, 142, "Chisel-shaped", 11) +
        W(94, 164, "Bite & cut", 11.5) +
        W(232, 118, "Canines", 13.5) +
        W(232, 142, "Pointed crown", 11) +
        W(232, 164, "Grip & tear", 11.5) +
        W(370, 118, "Premolars", 13.5) +
        W(370, 142, "Broad ridged", 11) +
        W(370, 164, "Chew & grind", 11.5) +
        W(508, 118, "Molars", 13.5) +
        W(508, 142, "Broad cusps", 11) +
        W(508, 164, "Crush & grind", 11.5) +
        W(300, 26, "Four types of human teeth · physical digestion in the mouth", 14.5) +
        W(
          300,
          248,
          "Physical digestion breaks food into smaller pieces → larger surface area for enzymes",
          11.5,
        ),
      276,
    );
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookTooth() + T(300, 22, "Internal structure of a human molar tooth (Exam Q7c)", "#24374e", 14) + T(460, 64, "Enamel (hard crown)", "#24374e", 12) + T(460, 114, "Dentine (bone-like)", "#80541c", 12) + T(466, 162, "Pulp (nerves & blood)", "#8c2535", 12) + T(460, 226, "Cement & root", "#5c4b32", 12), 278)}</div>`;
}

function enzymeSimDiagram(mode = "summary") {
  if (mode === "summary")
    return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookEnzyme() + T(300, 22, "Summary of physical & chemical digestion (modeled on Fig 7.12)", "#24374e", 13.5) + T(156, 48, "Bile emulsification (physical)", "#297036", 11.5) + T(444, 48, "Amylase: starch → maltose", "#1f4d73", 11.5) + T(444, 270, "Maltase: maltose → glucose", "#087f72", 11.5) + T(156, 270, "Protease: protein → amino acids", "#b84060", 11.5), 278)}</div>`;
  return stage(
    `<path d="M62 214H544 M62 214V52" fill="none" stroke="#c7e6ff" stroke-width="2.2"/>` +
      `<path d="M84 212Q126 56 170 212" fill="none" stroke="#ff9eb5" stroke-width="4.5"/>` +
      `<path d="M276 212Q354 56 432 212" fill="none" stroke="#7ce0be" stroke-width="4.5"/>` +
      `<path d="M326 212Q412 56 496 212" fill="none" stroke="#ffdf78" stroke-width="4.5"/>` +
      W(126, 70, "Pepsin", 12.5) +
      W(126, 88, "(pH ~2)", 11) +
      W(350, 70, "Amylase", 12) +
      W(350, 88, "(pH ~7)", 11) +
      W(446, 70, "Trypsin", 12.5) +
      W(446, 88, "(pH ~8)", 11) +
      W(126, 236, "pH 2 (Stomach)", 11.5) +
      W(350, 236, "pH 7 (Mouth)", 11.5) +
      W(460, 236, "pH 8 (Duodenum)", 11.5) +
      W(300, 24, "Optimum pH of human digestive enzymes across the gut", 14.5) +
      W(
        300,
        266,
        "HCl creates low pH for pepsin; alkaline bile raises pH in duodenum for trypsin & lipase",
        11,
      ),
    280,
  );
}

function bileSimDiagram(mode = "emulsify") {
  const em = mode === "emulsify";
  return stage(
    em
      ? `<circle cx="130" cy="146" r="54" fill="url(#gold)" stroke="#fff3c4" stroke-width="3"/>` +
          W(130, 142, "Large fat", 13) +
          W(130, 160, "globule", 13) +
          pulse("M194 146H328", "#7ce0be", 5, 2, 5) +
          W(260, 126, "Bile salts", 12.5) +
          W(260, 172, "Emulsification", 11.5) +
          [
            [372, 110],
            [416, 104],
            [464, 114],
            [364, 154],
            [410, 148],
            [458, 156],
            [386, 192],
            [436, 188],
            [486, 144],
            [512, 174],
          ]
            .map(
              ([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="14" fill="url(#gold)" stroke="#fff3c4" stroke-width="1.5"/>`,
            )
            .join("") +
          W(438, 228, "Huge surface area for LIPASE!", 12.5) +
          W(300, 24, "Bile emulsification · PHYSICAL digestion (no enzymes in bile!)", 14.5) +
          W(
            300,
            266,
            "Pancreatic lipase then chemically digests fat droplets into fatty acids + glycerol",
            11.5,
          )
      : `<rect x="44" y="88" width="150" height="96" rx="16" fill="url(#muscle)" stroke="#ffc4cb" stroke-width="2.5"/>` +
          `<rect x="225" y="88" width="150" height="96" rx="16" fill="url(#greenGerm)" stroke="#e4ffc4" stroke-width="2.5"/>` +
          `<rect x="406" y="88" width="150" height="96" rx="16" fill="url(#glass)" stroke="#d4f6ff" stroke-width="2.5"/>` +
          pulse("M194 136H406", "#ffdf78", 5, 2.2, 4.5) +
          W(119, 124, "Acidic chyme", 12.5) +
          W(119, 148, "from stomach (pH 2)", 10.5) +
          W(300, 124, "Alkaline BILE", 12.5) +
          W(300, 148, "neutralises HCl", 11) +
          W(481, 124, "Duodenum pH ~8", 12.5) +
          W(481, 148, "Trypsin & lipase act!", 11) +
          W(300, 24, "Bile neutralisation · made in LIVER, stored in GALL BLADDER", 14) +
          W(
            300,
            248,
            "Neutralising stomach acid provides the optimum alkaline pH for pancreatic enzymes",
            11.5,
          ),
    280,
  );
}

function villusSimDiagram(mode = "route") {
  const rt = mode === "route";
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookVillus() + (rt ? pulse("M216 106H252V226H394", "#d93848", 5, 2.6, 4.5) + pulse("M216 146H300V258", "#c99e14", 4, 2.8, 4.5) : pulse("M224 68C254 44 346 44 376 68", "#9e3b58", 4, 2.4, 4)) + T(300, 18, rt ? "Villus absorption routes · capillaries vs. lacteal (modeled on Fig 7.14)" : "Villi & microvilli · huge surface area + 1-cell epithelium + maltase", "#24374e", 13) + T(124, 74, "Microvilli + maltase", "#9e3b58", 11.5) + T(122, 150, "Lacteal (fats → lymph)", "#80620c", 11.5) + T(476, 104, "Capillaries (glucose/AA)", "#b82636", 11.5) + T(476, 226, "Hepatic portal vein → liver", "#1e4e8c", 11.5), 278)}</div>`;
}

function visual(v) {
  let map = {
    diet: () => dietSimDiagram("energy"),
    gut: () => gutSimDiagram("canal"),
    tooth: () => toothSimDiagram("section"),
    enzyme: () => enzymeSimDiagram("summary"),
    bile: () => bileSimDiagram("emulsify"),
    villus: () => villusSimDiagram("route"),
  };
  if (map[v])
    return `<div class="visual anatomy-stage">${map[v]()}<p class="sim-caption">Textbook-matched teaching diagram · not to scale</p></div>`;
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
  labs.forEach(([id]) => drawSim(id));
}
const simState = {
  diet: "energy",
  gut: "canal",
  tooth: "section",
  enzyme: "summary",
  bile: "emulsify",
  villus: "route",
};
const labs = [
  [
    "diet",
    "1 · Balanced diet, energy needs & deficiencies (Fig 7.2)",
    [
      ["energy", "Daily energy (Fig 7.2)"],
      ["defic", "Vitamins & minerals"],
    ],
    (v) => dietSimDiagram(v),
    (v) =>
      v === "energy"
        ? "Daily energy requirements depend on age, sex, physical activity and pregnancy (peaking in growing teenagers). 1 g fat ≈ 2× energy of 1 g carbohydrate or protein."
        : "Vitamin C → collagen (lack = scurvy); Vitamin D → calcium absorption (lack = rickets); Calcium → bones/clotting; Iron → haemoglobin (lack = anaemia).",
  ],
  [
    "gut",
    "2 · Human digestive system: canal & associated organs (7.2)",
    [
      ["canal", "Alimentary canal path"],
      ["glands", "Associated glands"],
    ],
    (v) => gutSimDiagram(v),
    (v) =>
      v === "canal"
        ? "Food travels strictly through mouth → oesophagus → stomach → duodenum → ileum → colon → rectum → anus via peristalsis."
        : "Salivary glands, liver, gall bladder and pancreas secrete juices via ducts into the alimentary canal without food passing inside them.",
  ],
  [
    "tooth",
    "3 · Human teeth & internal molar structure (Exam Q7)",
    [
      ["section", "Internal tooth section"],
      ["types", "Four tooth types"],
    ],
    (v) => toothSimDiagram(v),
    (v) =>
      v === "section"
        ? "Ultra-hard enamel shields the crown over living bone-like dentine and a central pulp cavity (nerves & blood capillaries); cement anchors the root."
        : "Incisors bite/cut, canines grip/tear, and premolars & molars chew/grind food to increase surface area for chemical enzymes.",
  ],
  [
    "enzyme",
    "4 · Chemical digestion & enzyme optimum pH (Fig 7.12)",
    [
      ["summary", "Digestion pathways"],
      ["ph", "Optimum pH curves"],
    ],
    (v) => enzymeSimDiagram(v),
    (v) =>
      v === "summary"
        ? "Amylase breaks starch → maltose; membrane-bound maltase breaks maltose → glucose; proteases break protein → amino acids; lipase breaks fat → fatty acids + glycerol."
        : "Stomach HCl provides acidic pH ~2 for pepsin; alkaline bile raises duodenal pH to ~8 for pancreatic trypsin, lipase and amylase.",
  ],
  [
    "bile",
    "5 · Bile: fat emulsification & acid neutralisation (Extended)",
    [
      ["emulsify", "Physical emulsification"],
      ["neutral", "Neutralising stomach HCl"],
    ],
    (v) => bileSimDiagram(v),
    (v) =>
      v === "emulsify"
        ? "Bile contains NO enzymes — bile salts physically split large fat globules into tiny droplets, vastly increasing surface area for pancreatic lipase."
        : "Made in the liver and stored in the gall bladder, alkaline bile neutralises acidic stomach chyme entering the duodenum.",
  ],
  [
    "villus",
    "6 · Intestinal villus absorption & liver assimilation (Fig 7.14)",
    [
      ["route", "Capillaries vs. lacteal"],
      ["surface", "Microvilli & maltase"],
    ],
    (v) => villusSimDiagram(v),
    (v) =>
      v === "route"
        ? "Glucose, amino acids, minerals, vitamins and water enter blood capillaries → hepatic portal vein → liver; fatty acids and glycerol enter the central lacteal."
        : "Millions of villi + microscopic microvilli (holding maltase) + one-cell-thick epithelium + mitochondria maximise diffusion and active transport.",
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
    l[3](v) + `<p class="sim-caption">Textbook-matched teaching model · not to scale</p>`;
  const svg = document.getElementById(id + "Plot").querySelector("svg");
  if (svg) {
    if (simPaused)
      svg.querySelectorAll("animate,animateTransform,animateMotion").forEach((el) => el.remove());
    svg.setAttribute("aria-label", l[1] + " · " + l[4](v));
  }
  document.getElementById(id + "Text").textContent = l[4](v);
  document
    .querySelectorAll(`[data-lab="${id}"]`)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === v)));
  syncSimMotion();
}
function lab() {
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · human nutrition &amp; digestion studio</div><h1>See digestion &amp; absorption in motion.</h1><p class="muted">Explore six interactive models matched to Coursebook Figures 7.2, 7.12, 7.14 and Exam Q6–Q7, plus quantitative nutrition and enzyme models. Illustrative models, not patient clinical measurements.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select onchange="simSpeed=Number(this.value);labs.forEach(l=>drawSim(l[0]))"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div>${labs.map(([id, title, choices]) => `<section class="card lesson"><h3>${title}</h3><div class="row">${choices.map(([v, t]) => `<button class="sim-mode" data-lab="${id}" data-value="${v}" onclick="setSim('${id}','${v}')">${t}</button>`).join("")}</div><div class="visual anatomy-stage" id="${id}Plot"></div><p class="sim-note" id="${id}Text" aria-live="polite"></p></section>`).join("")}</div>`;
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
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;if(lessonFilter==='wrong')reviewLessonIds=Object.keys(data.lessonMistakes).map(Number);learn(learningPool()[0])"><option value="all" ${lessonFilter === "all" ? "selected" : ""}>All sections</option><option value="wrong" ${lessonFilter === "wrong" ? "selected" : ""}>Review missed checkpoints</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div>${lessonIndex === 3 ? gutLocations62() : lessonIndex === 7 ? digestionComparisons62() : ""}<div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: Coursebook 4th ed., pp. ${esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="${pos === pool.length - 1 ? (lessonFilter === "wrong" ? "go('review')" : "go('home')") : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
}
function retryLesson62() {
  hideSignal52();
  learn(lessonIndex);
  const heading = app.querySelector(".checkpoint h3");
  if (heading) {
    heading.tabIndex = -1;
    focusStudyControl(heading);
  }
}
function markLesson() {
  data.learned[lessonIndex] = true;
  store();
}
function lessonAnswer(j) {
  let l = LESSONS[lessonIndex];
  haptic(j === l.a ? "correct" : "wrong");
  document.querySelectorAll("[data-check]").forEach((b) => {
    b.disabled = true;
    b.classList.toggle("correct", +b.dataset.check === l.a);
    b.classList.toggle("wrong", +b.dataset.check === j && j !== l.a);
  });
  document.querySelector("#lesson-feedback").innerHTML =
    `<div class="feedback ${j === l.a ? "" : "bad"}"><b>${j === l.a ? "Correct!" : "Review this idea"}</b>${j !== l.a ? `<p>Correct answer · ${esc(l.opts[l.a])}</p>` : ""}<p>${esc(l.why)}</p>${j === l.a ? "" : '<button class="small" type="button" onclick="retryLesson62()">Try checkpoint again</button>'}</div>`;
  const feedback = app.querySelector("#lesson-feedback");
  feedback.tabIndex = -1;
  focusStudyControl(feedback);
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
  app.innerHTML = `<div class="eyebrow">Calculate · show your working</div><h1>Calculation practice</h1><p class="muted">Original model data for Paper 4 & Paper 6 skills.</p><p class="muted" id="calcRules">Enter the number in the unit shown. Use a decimal point or comma and omit units and thousands separators. Answers within ±0.5% of the target, including both limits, count as correct.</p>${CALCS.map((c, i) => `<div class="card lesson"><div class="eyebrow" id="calcStatus${i}">${calcStatus(i)}</div><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p><label class="tiny muted" for="calc${i}">Answer / ${esc(c[3])}</label><div class="row"><input id="calc${i}" class="input grow" inputmode="decimal" placeholder="Numerical answer" aria-describedby="calcRules cf${i}" oninput="editCalc(${i})" onkeydown="if(event.key==='Enter')checkCalc(${i})"><button class="primary" onclick="checkCalc(${i})">Check</button></div><div id="cf${i}" class="calc-feedback" aria-live="polite"></div><details class="worked-details"><summary>Show working</summary><ol>${c[4].map((x) => `<li>${esc(x)}</li>`).join("")}</ol><p class="formula">${c[2]} ${esc(c[3])}</p></details></div>`).join("")}`;
}
function calcStatus(i, solvedNow = false) {
  return (
    i +
    1 +
    " · " +
    (solvedNow ? "✓ Solved" : data.calculated[i] === true ? "✓ Solved previously" : "Calculation")
  );
}
function editCalc(i) {
  hideSignal52();
  document.getElementById("cf" + i).textContent = "";
  document.getElementById("calcStatus" + i).textContent = calcStatus(i);
}
function calcInRange(input, target) {
  const [whole, frac = ""] = input.replace(",", ".").split(".");
  const [base, tail = ""] = String(target).split(".");
  const value = BigInt(whole + frac) * 10n ** BigInt(tail.length);
  const goal = BigInt(base + tail) * 10n ** BigInt(frac.length);
  const diff = value >= goal ? value - goal : goal - value;
  return diff * 200n <= goal;
}
function checkCalc(i) {
  const input = document.getElementById("calc" + i).value.trim(),
    c = CALCS[i];
  const valid = input.length <= 64 && /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(input);
  const ok = valid && calcInRange(input, c[2]);
  haptic(ok ? "correct" : "wrong");
  if (ok) data.calculated[i] = true;
  store();
  document.getElementById("calcStatus" + i).textContent = calcStatus(i, ok);
  const advice =
    input.length > 64
      ? "Use at most 64 characters."
      : !valid
        ? "Enter a number such as 1420 or 26.6, without units. You can also use a decimal comma."
        : "Try again, or open Show working.";
  document.getElementById("cf" + i).innerHTML =
    `<div class="feedback ${ok ? "" : "bad"}"><b>${ok ? "✓ Correct!" : valid ? "Not quite" : "Check the number format"}</b><p>${ok ? esc(c[2] + " " + c[3]) : advice}</p></div>`;
}

function examMax(e) {
  return e[5] || e[2].length;
}
function examHasDraft(i) {
  return typeof data.examDrafts[i] === "string" && data.examDrafts[i].trim().length > 0;
}
function examScore(i) {
  if (!examHasDraft(i)) return 0;
  return Math.min(examMax(EXAMS[i]), EXAMS[i][2].filter((_, j) => data.examMarks[i]?.[j] === true).length);
}
function examNotice(i) {
  return examHasDraft(i)
    ? "Editing this answer clears its marks."
    : "Write an answer to enable self-marking.";
}
function updateExamDraft(i, value) {
  if (value === data.examDrafts[i]) return;
  const hadDraft = examHasDraft(i),
    marked = examScore(i) > 0;
  data.examDrafts[i] = value;
  delete data.examMarks[i];
  const hasDraft = examHasDraft(i);
  if (marked || hadDraft !== hasDraft) {
    const note = document.getElementById("examNotice" + i);
    note.textContent = marked && hasDraft ? "Answer changed. Mark the revised answer again." : examNotice(i);
    note
      .closest(".exam-card")
      .querySelectorAll(".markpoint input")
      .forEach((box) => {
        box.checked = false;
        box.disabled = !hasDraft;
      });
    document.getElementById("score" + i).textContent = "0/" + examMax(EXAMS[i]) + " marks";
  }
  store();
}
let examFilter = "all";
function exam() {
  let ids = EXAMS.map((_, i) => i);
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original Paper 4 and Paper 6-style practice. Write your answer, reveal suggested marking points and self-mark up to the stated maximum.</p><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>NEVER call bile an enzyme or say the gall bladder makes bile — <b>the LIVER makes bile</b>, the gall bladder stores it, and <b>emulsification is PHYSICAL digestion</b> (no chemical change to fat molecules).</li><li><b>MOST water</b> is absorbed in the <b>SMALL INTESTINE</b> (not the colon — the colon absorbs additional remaining water).</li><li>Never confuse <b>EGESTION</b> (undigested faeces leaving the anus) with <b>EXCRETION</b> (metabolic waste like urea &amp; CO₂).</li><li>In DCPIP vitamin C tests, <b>FEWER drops</b> needed to clear blue DCPIP means a <b>HIGHER</b> concentration of vitamin C!</li></ol></details>${ids
    .map((i) => {
      let e = EXAMS[i],
        max = examMax(e);
      return `<article class="card exam-card"><div class="row"><div class="eyebrow grow">Question ${i + 1} · ${e[0].startsWith("Paper 6") ? "Paper 6 style" : "Paper 4 style"}</div><span class="marks">[${max} marks]</span></div><h3>${esc(e[0])}</h3><p>${esc(e[1])}</p><textarea class="exam-answer" aria-label="Answer to question ${i + 1}" rows="4" placeholder="Write your answer here…" aria-describedby="examNotice${i}" oninput="updateExamDraft(${i},this.value)">${esc(data.examDrafts[i] || "")}</textarea><p id="examNotice${i}" class="tiny muted" role="status">${examNotice(i)}</p><details class="worked-details"><summary>Reveal suggested mark points</summary><p class="muted tiny">Tick each clearly expressed point. Maximum ${max} marks; additional valid points may be alternatives. This is a self-assessment aid.</p>${e[2].map((p, j) => `<label class="markpoint"><input type="checkbox" ${!examHasDraft(i) ? "disabled" : data.examMarks[i]?.[j] === true ? "checked" : ""} onchange="markExam(${i},${j},this.checked)"><span>${esc(p)}</span></label>`).join("")}${e[6] ? `<div class="exam-tip">${esc(e[6])}</div>` : ""}<div class="score" id="score${i}">${examScore(i)}/${max} marks</div></details></article>`;
    })
    .join("")}`;
}
function markExam(i, j, v) {
  if (!examHasDraft(i)) return;
  document.getElementById("examNotice" + i).textContent = examNotice(i);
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
    lessonIndex = reviewLessonIds[0];
    go("learn");
  } else {
    lessonFilter = "all";
    go("review");
  }
}
function review() {
  let practice = Q.filter((q) => data.practiceMistakes[q.id] || data.records[q.id]?.correct === false),
    ls = Object.keys(data.lessonMistakes)
      .map(Number)
      .filter((i) => LESSONS[i]);
  app.innerHTML = `<div class="eyebrow">Retrieval practice · targeted revision</div><h1>Review mistakes</h1><p class="muted">Revisit explanations and retry. An item leaves the review queue only after a correct response.</p><div class="grid"><section class="card"><h2>Practice · ${practice.length} pending</h2><p class="muted">Incorrect practice cards.</p><button class="primary" ${practice.length ? "" : "disabled"} onclick="start('wrong',${practice.length})">Retry practice mistakes</button>${practice.map((q) => `<details class="worked-details"><summary>${esc(q.p)}</summary><p><b>Correct answer:</b> ${esc(answer(q))}</p><p>${esc(q.e)}</p>${q.diagram ? quizDiagram(q, true, null) : ""}<button onclick="reviewTopic(${q.t})">Relearn this topic</button></details>`).join("") || "<p>No pending mistakes. Keep practising!</p>"}</section><section class="card"><h2>Learn · ${ls.length} pending</h2><p class="muted">Missed theory checkpoints, with their original explanations.</p><button class="primary" ${ls.length ? "" : "disabled"} onclick="reviewLearn()">Review missed checkpoints</button>${ls.map((i) => `<details class="worked-details"><summary>${esc(LESSONS[i].title)}</summary><p>${esc(LESSONS[i].body)}</p><p><b>Checkpoint:</b> ${esc(LESSONS[i].q)}</p><p>${esc(LESSONS[i].opts[LESSONS[i].a])} — ${esc(LESSONS[i].why)}</p><button onclick="reviewSingleLesson(${i})">Relearn and retry</button></details>`).join("") || "<p>No missed checkpoints yet.</p>"}</section></div>`;
}
function reviewSingleLesson(i) {
  reviewLessonIds = [i];
  lessonFilter = "wrong";
  lessonIndex = i;
  go("learn");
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
  return `<p class="tiny muted" id="placementHelp">Drag a term onto a destination, or tap a term then tap its destination. Each term can be used once.</p><div class="dragbank">${session.order.map((i) => `<button class="dragchip ${chosenDrag === i ? "selected" : ""}" ${c || s.includes(i) ? "disabled" : ""} draggable="${!c && !s.includes(i)}" ondragstart="event.dataTransfer.setData('text/plain','${i}');event.dataTransfer.effectAllowed='move'" onclick="chooseDrag(${i})">${esc(q.opts[i][1])}</button>`).join("")}</div><div class="dropgrid">${q.opts.map((x, i) => `<button class="dropzone ${c ? (s[i] === i ? "right" : "wrong") : ""}" ${c ? "disabled" : ""} ondragover="event.preventDefault()" ondrop="event.preventDefault();placeDrag(${i},Number(event.dataTransfer.getData('text/plain')))" onclick="dropTap(${i})"><b>${esc(x[0])}</b><span>${s[i] === null ? "Drop or tap here" : esc(q.opts[s[i]][1])}</span></button>`).join("")}</div><button class="small" ${c ? "disabled" : ""} onclick="session.sel=session.sel.map(()=>null);chosenDrag=null;store();render(false)">Clear placements</button>`;
}
function chooseDrag(i) {
  haptic("tap");
  chosenDrag = i;
  render(false);
  focusStudyControl(app.querySelector(".dragchip.selected"));
}
function placeDrag(i, j) {
  if (session.checked || !Number.isInteger(j) || j < 0 || j >= current().opts.length) return;
  haptic("place");
  session.sel = session.sel.map((v, k) => (v === j && k !== i ? null : v));
  session.sel[i] = j;
  chosenDrag = null;
  store();
  render(false);
  focusStudyControl(app.querySelectorAll(".dropzone")[i]);
}
function dropTap(i) {
  if (chosenDrag !== null) placeDrag(i, chosenDrag);
  else {
    haptic("tap");
    session.sel[i] = null;
    store();
    render(false);
    focusStudyControl(app.querySelectorAll(".dropzone")[i]);
  }
}
const oldInit = init;
init = function () {
  chosenDrag = null;
  oldInit();
};

// --- CHAPTER 7 TEXTBOOK-MATCHED UNLABELED QUIZ DIAGRAMS (WHITE BOOK-STYLE STAGE) ---
const QUIZ_DIAGRAMS = {
  gutQuiz: {
    w: 600,
    h: 280,
    caption: "Human digestive system · Textbook-style vector diagram modeled on Exam Q6 (labels masked)",
    spots: [
      [454, 74, 306, 82],
      [118, 148, 246, 144],
      [456, 144, 344, 148],
      [464, 182, 326, 178],
      [464, 228, 334, 218],
    ],
    labels: [
      "Oesophagus",
      "Liver (makes bile)",
      "Stomach (churning, HCl & pepsin)",
      "Pancreas (secretes amylase, trypsin & lipase)",
      "Small intestine / ileum (main absorption site)",
    ],
    draw: drawBookGut,
  },
  toothQuiz: {
    w: 600,
    h: 280,
    caption: "Internal structure of a human molar tooth · Modeled on Exam Q7c (labels masked)",
    spots: [
      [464, 58, 348, 66],
      [468, 112, 332, 114],
      [470, 164, 302, 158],
      [464, 226, 336, 222],
    ],
    labels: [
      "Enamel (hard non-living outer layer of crown)",
      "Dentine (bone-like middle layer)",
      "Pulp cavity (living nerves & blood vessels)",
      "Cement & root anchored in jawbone",
    ],
    draw: drawBookTooth,
  },
  villusQuiz: {
    w: 600,
    h: 280,
    caption: "Structure of an intestinal villus · Modeled on Fig 7.14 (labels masked)",
    spots: [
      [136, 68, 238, 76],
      [472, 102, 340, 108],
      [122, 152, 298, 148],
      [472, 226, 356, 226],
    ],
    labels: [
      "Microvilli on one-cell-thick epithelium (surface area & maltase)",
      "Blood capillaries (absorb glucose, amino acids & water)",
      "Central lacteal (absorbs fatty acids & glycerol)",
      "Hepatic portal vein (carries blood to the liver)",
    ],
    draw: drawBookVillus,
  },
  enzymeQuiz: {
    w: 600,
    h: 280,
    caption: "Summary of physical and chemical digestion · Modeled on Fig 7.12 (labels masked)",
    spots: [
      [150, 42, 150, 78],
      [450, 42, 450, 78],
      [450, 248, 450, 214],
      [150, 248, 150, 214],
    ],
    labels: [
      "Bile emulsification (physical · large fat globule → tiny droplets)",
      "Amylase breaking starch chain into maltose molecules",
      "Maltase breaking maltose into single glucose molecules",
      "Protease breaking protein chain into single amino acids",
    ],
    draw: drawBookEnzyme,
  },
};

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
function confidenceNote62(id) {
  const entry = data.revision43?.[id];
  if (!entry) return "Choose a confidence level to adjust your next review.";
  const days = Math.max(1, Math.round((entry.due - Date.now()) / V6DAY));
  return (
    (entry.level === "auto" ? "Scheduled for review in " : "Next review in ") +
    days +
    " day" +
    (days === 1 ? "" : "s") +
    "."
  );
}
function rateRecall(level) {
  if (!session?.checked || session.finished) return;
  const r = session.answers.at(-1);
  if (!r || r.skip) return;
  const days = reviewDays62(r.correct, data.stats60?.[r.id]?.streak || 1, level);
  data.revision43 ??= {};
  data.revision43[r.id] = { due: Date.now() + days * V6DAY, level };
  store();
  document
    .querySelectorAll(".confidence button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.level === level)));
  const note = document.querySelector("#confidenceNote");
  if (note) note.textContent = confidenceNote62(r.id);
}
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
    )}</div><p class="tiny muted" id="confidenceNote" aria-live="polite">${confidenceNote62(current().id)}</p>`;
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
  section.innerHTML = `<h2>Predict · Observe · Explain</h2><p>Choose a model below. Before changing its controls, predict the result. Then compare your observation with your prediction and explain the biology.</p><label for="prediction43">Your prediction</label><textarea id="prediction43" placeholder="If bile is added alongside lipase, or if temperature rises past 45 °C for amylase …, I predict … because …"></textarea><label for="observation43">Your observation and explanation</label><textarea id="observation43" placeholder="I observed … This happens because …"></textarea><p class="tiny muted">Notes are saved locally and included in your progress backup.</p>`;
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
    "All 6 nutrients + fibre",
    "Right amounts & proportions",
    "Energy matched to age/sex/activity",
    "Vitamins C, D & minerals Ca, Fe",
    "Balanced diet & deficiency prevention",
  ],
  [
    "Ingestion in mouth",
    "Teeth & stomach physical breakdown",
    "Larger food surface area",
    "Faster enzyme access",
    "Peristalsis moves food along gut",
  ],
  [
    "Starch in bread",
    "Salivary & pancreatic amylase",
    "Maltose in duodenum/ileum",
    "Maltase on microvilli membranes",
    "Absorbable glucose molecules",
  ],
  [
    "Liver makes alkaline bile",
    "Stored in gall bladder → duodenum",
    "Neutralises HCl & emulsifies fat",
    "Pancreatic lipase acts rapidly",
    "Fatty acids & glycerol → lacteal",
  ],
  [
    "Villi + microvilli (huge area)",
    "1-cell-thick epithelium",
    "Capillaries → hepatic portal vein",
    "Liver stores glycogen / makes urea",
    "Efficient absorption & assimilation",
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
  app.innerHTML = `<section class="hero"><div class="eyebrow">Classroom presentation</div><h1>Teacher mode</h1><p>Ask students to predict, discuss in pairs, then reveal the concept.</p><button onclick="document.documentElement.requestFullscreen?.().catch(()=>{})">Fullscreen</button> <button onclick="exitTeacherMode()">Exit</button></section>${concepts50.map((a, i) => `<article class="card exam-card"><h2>${esc(topics[i])}</h2><p>Explain how ${esc(a[0])} leads to ${esc(a[a.length - 1])}.</p><details><summary>Reveal pathway</summary><div class="flowline">${a.map((x) => `<span>${esc(x)}</span>`).join(" → ")}</div></details><button onclick="map50(${i})">Interactive pathway</button></article>`).join("")}`;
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
  e.innerHTML = `<div class="eyebrow">Study tools</div><h2>Your learning studio</h2><div class="grid">${[
    ["diagnostic50()", "Diagnostic test", "15 questions across five topics"],
    ["adaptive50()", "Adaptive practice", "Prioritise mistakes and unseen questions"],
    ["map50()", "Concept maps", "Step-by-step pathways and missing-stage recall"],
    ["mockStart50()", "Timed mock", "10 to 30 questions · 10 to 45 minutes"],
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
  d.innerHTML = `<summary>Guided tutor · need a hint?</summary><p>Check nutrient roles/deficiencies, physical vs. chemical digestion, enzyme sites &amp; pH, bile emulsification, or villus capillary vs. lacteal routes.</p><details><summary>Topic-specific cue</summary><p>${esc(["Vitamin C → scurvy; Vitamin D → rickets; Iron → anaemia; Calcium → bones/clotting; Fibre → peristalsis; 1 g fat ≈ 2× energy of carb/protein.", "Alimentary canal = mouth → anus; associated organs = salivary glands, liver, gall bladder, pancreas. Physical digestion increases surface area without chemical change.", "Amylase (mouth/duodenum): starch → maltose; Maltase (villi membranes): maltose → glucose; Pepsin (stomach pH 2) & Trypsin (duodenum pH 8): protein → AA; Lipase: fat → FA + glycerol. Bile has NO enzymes!", "Most water & nutrients are absorbed in the small intestine (ileum). Capillaries → hepatic portal vein → liver (glucose/AA); Lacteal → lymph (fatty acids & glycerol).", "DCPIP: FEWER drops = HIGHER vitamin C! Bile + lipase lowers pH faster; Visking tubing lets small soluble maltose diffuse out while retaining large starch."][q.t] || "Recall the relevant syllabus definition.")}</p></details>`;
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
const lesson52 = lessonAnswer;
lessonAnswer = function (j) {
  if (!app.querySelector("[data-check]:enabled")) return;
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
  const expected = concepts50[i].at(-2);
  const alternatives = [
    ["vitamins and minerals", "calcium iron vitamin c and d", "prevent scurvy rickets anaemia"],
    ["faster chemical digestion", "faster enzyme action", "enzymes act faster"],
    ["maltase on villi", "maltase breaks maltose to glucose", "maltase on small intestine"],
    ["lipase digests fat", "pancreatic lipase digests droplets", "lipase breaks fat into fatty acids"],
    ["liver assimilates nutrients", "glycogen storage and deamination", "liver converts glucose to glycogen"],
  ];
  const normal = (x) =>
    x
      .toLowerCase()
      .trim()
      .replace(/[.,!?]+$/, "")
      .replace(/\s+/g, " ");
  const entered = normal(document.getElementById("mapAnswer50").value);
  const ok = [expected, ...alternatives[i]].some((x) => normal(x) === entered);
  const f = document.getElementById("mapFeedback50");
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
          a[0] <= 5 &&
          a[1] >= 5 &&
          a[1] <= 15,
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

// Randomised marker labels + accessible location text (v6.2)
function v6markers(q) {
  let n = QUIZ_DIAGRAMS[q.diagram]?.spots.length || 0;
  return view === "feed" && session?.ids?.[session.i] === q.id && v6perm(session.markers60, n)
    ? session.markers60
    : Array.from({ length: n }, (_, i) => i);
}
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
const locations62 = {
  gutQuiz: [
    "Straight vertical muscular tube passing down through the chest from the throat toward the stomach.",
    "Large reddish-brown wedge-shaped organ on the viewer's left (body's right) sitting directly under the diaphragm.",
    "J-shaped pale-pink muscular sac on the viewer's right (body's left) beneath the diaphragm.",
    "Elongated yellow leaf-shaped gland tucked directly underneath the lower curve of the stomach.",
    "Long tightly coiled narrow pink tube filling the centre of the lower abdomen inside the frame of the large intestine.",
  ],
  toothQuiz: [
    "Thick bright-white outer cap covering the very top chewing surface of the crown.",
    "Broad pale-yellow bone-like middle layer sitting directly beneath the white enamel.",
    "Red-pink hollow central chamber inside the tooth containing red/blue capillaries and yellow nerves.",
    "Thin brownish-grey outer layer coating the lower forked root anchored inside the jawbone.",
  ],
  villusQuiz: [
    "Tiny brush-like folds along the top outer edge of the single layer of pink epithelial cells covering the finger-shaped villus.",
    "Looping red-and-blue network of fine blood vessels running directly inside the epithelial border.",
    "Wide pale-yellow blind-ended central tube running vertically down the core of the villus.",
    "Large blue outgoing blood vessel at the bottom right carrying absorbed nutrient-rich blood away toward the liver.",
  ],
  enzymeQuiz: [
    "Upper-left panel showing one large yellow oil globule breaking into many small yellow droplets in the presence of green bile.",
    "Upper-right panel showing a long blue-hexagon starch chain cut into double-hexagon maltose pairs.",
    "Lower-right panel showing double-hexagon maltose pairs cut into individual single blue glucose hexagons.",
    "Lower-left panel showing a chain of multi-coloured protein beads cut into separate individual amino acid shapes.",
  ],
};
function markerLetter62(mapping, i) {
  return String.fromCharCode(65 + mapping[i]);
}
function recapLabels62(q, r) {
  const n = q.opts.length;
  return v6perm(r.markers60, n) ? r.markers60 : q.opts.map((_, i) => i);
}
function recapPrompt62(r) {
  const q = Q[r.id];
  if (q.kind === "label")
    return "Identify structure " + markerLetter62(recapLabels62(q, r), q.target) + " on this diagram.";
  return esc(r.prompt || q.p);
}
function recapDiagram62(r) {
  const q = Q[r.id];
  if (!q.diagram) return "";
  const mapping = recapLabels62(q, r);
  const label = markerLetter62(mapping, q.a);
  return `<details class="quizrecap62"><summary>Review diagram · ${label} · ${esc(q.opts[q.a])}</summary>${quizDiagram(q, true, q.a, mapping)}</details>`;
}
function quizDiagram(q, c, s, stored = null) {
  const a = QUIZ_DIAGRAMS[q.diagram];
  if (!a) return "";
  const labels = stored || v6markers(q),
    loc = locations62[q.diagram];
  const active = q.kind === "hot" && !c;
  const targetLetter = markerLetter62(labels, q.a);
  const order = a.spots.map((_, i) => i).sort((i, j) => labels[i] - labels[j]);
  const markers = a.spots
    .map(([x, y, tx, ty], i) => {
      const target = i === q.a,
        letter = markerLetter62(labels, i);
      let col =
        c && target
          ? "#6fe0b5"
          : c && i === s && q.kind === "hot"
            ? "#f4a3b0"
            : q.kind === "label" && target
              ? "#ffd66b"
              : "#ffffff";
      return `<g ${active ? `class="target-hot" onclick="select(${i})"` : ""}><path d="M${x} ${y}L${tx} ${ty}" fill="none" stroke="#213b51" stroke-width="2"/><circle cx="${tx}" cy="${ty}" r="4" fill="#213b51" stroke="white" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="19" fill="${col}" stroke="#213b51" stroke-width="2.5"/><text x="${x}" y="${y + 6}" font-size="16" font-weight="800" fill="#213b51" text-anchor="middle">${letter}</text></g>`;
    })
    .join("");
  const buttons = active
    ? `<div class="row hotspotkeys" role="group" aria-label="Choose a marker">${order.map((i) => `<button class="small" onclick="select(${i})" aria-label="${markerLetter62(labels, i)} · ${esc(loc[i])}">${markerLetter62(labels, i)}</button>`).join("")}</div>`
    : "";
  const summary = c
    ? "Correct marker · " +
      targetLetter +
      " · " +
      esc(q.opts[q.a]) +
      (q.kind === "hot" && Number.isInteger(s) && s !== q.a
        ? " (you chose " + markerLetter62(labels, s) + ")"
        : "")
    : "";
  const textAlt = `<details class="location62"><summary>Read marker locations</summary><ul>${order.map((i) => `<li><b>${markerLetter62(labels, i)}</b> ${esc(loc[i])}</li>`).join("")}</ul></details>`;
  const keyList =
    c && !stored
      ? `<details class="bookdetails"><summary>Show labelled diagram key</summary><ul class="tiny" style="text-align:left;margin:8px 0">${order.map((i) => `<li><b>${markerLetter62(labels, i)}</b> — ${esc(a.labels[i])}</li>`).join("")}</ul></details>`
      : "";
  return `<figure class="visual real-quiz">${bookStage(a.draw() + markers, a.h).replace("<svg ", '<svg aria-hidden="true" focusable="false" ')}
    <figcaption class="tiny muted">${esc(a.caption)}</figcaption>
    <button class="small" aria-pressed="false" onclick="this.closest('figure').classList.toggle('zoom60');this.textContent=this.closest('figure').classList.contains('zoom60')?'Fit diagram':'Enlarge diagram';this.setAttribute('aria-pressed',String(this.closest('figure').classList.contains('zoom60')))">Enlarge diagram</button>
    ${buttons}${c ? `<p class="correctMarker62">${summary}</p>` : ""}${textAlt}${keyList}
  </figure>`;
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
      94: ["vitamin c deficiency"],
      95: ["vitamin d deficiency"],
      96: ["peristaltic waves"],
      97: ["assimilating"],
      98: ["emulsify"],
      99: ["pepsin protease"],
      100: ["a lacteal"],
      101: ["hepatic portal"],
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

// Persistent mock examination with absolute deadline, reconciliation & history (v6.2)
let examActive60 = false;
const nav60 = nav;
nav = function (v) {
  if (examActive60) {
    clearInterval(clock50);
    examActive60 = false;
    reconcileMock62();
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
  app.innerHTML = `<section class="hero"><h1>Timed practice examination</h1><p>These multiple-choice questions come from the Chapter 7 practice bank. Answers and explanations appear after submission.</p><label>Questions <select id="mockCount60"><option>10</option><option selected>20</option><option>30</option></select></label><label>Duration (minutes) <select id="mockMinutes60"><option>10</option><option selected>20</option><option>30</option><option>45</option></select></label><button class="primary" onclick="mockStart60()">Begin examination</button> <button onclick="history60()">Examination history</button></section>`;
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
  focusStudyControl(app.querySelector(".option.selected"));
}
function mockJump60(i) {
  data.mock60.pos = i;
  store();
  mockRender50();
  let h = app.querySelector(".exam-card h2");
  if (h && examActive60) {
    h.tabIndex = -1;
    focusStudyControl(h);
  }
}
function mockFlag60() {
  let m = data.mock60;
  m.flags = m.flags.includes(m.pos) ? m.flags.filter((i) => i !== m.pos) : [...m.flags, m.pos];
  store();
  mockRender50();
  focusStudyControl(app.querySelector('[onclick="mockFlag60()"]'));
}
function mockLeave60() {
  if (confirm("Leave this exam? The timer will keep running.")) go("home");
}
mockRender50 = function () {
  let m = data.mock60;
  if (!m) return mockSetup60();
  if (Date.now() >= m.end) return mockFinish50();
  examActive60 = true;
  fit(false);
  let i = m.pos,
    q = assessmentItem62(m, m.ids[i]);
  app.innerHTML = `<section class="hero"><div class="row"><h2 class="grow">Timed mock · ${i + 1}/${m.ids.length}</h2><strong id="mockClock50" role="timer"></strong></div><p>${Object.keys(m.answers).length}/${m.ids.length} answered · ${m.flags.length} flagged · no answer feedback yet</p><div class="mock-grid60">${m.ids.map((_, k) => `<button class="${k === i ? "current60" : ""} ${Object.hasOwn(m.answers, k) ? "answered60" : ""} ${m.flags.includes(k) ? "flag60" : ""}" aria-label="Question ${k + 1}${Object.hasOwn(m.answers, k) ? ", answered" : ""}${m.flags.includes(k) ? ", flagged" : ""}" onclick="mockJump60(${k})">${k + 1}${m.flags.includes(k) ? " ⚑" : ""}</button>`).join("")}</div></section><article class="card exam-card"><h2>${esc(q.p)}</h2>${q.visual ? visual(q.visual) : ""}<div class="options">${m.orders[i].map((j, k) => `<button class="option ${m.answers[i] === j ? "selected" : ""}" aria-pressed="${m.answers[i] === j}" onclick="mockChoose60(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(q.opts[j])}</button>`).join("")}</div><div class="row" style="margin-top:16px"><button ${i === 0 ? "disabled" : ""} onclick="mockJump60(${i - 1})">← Previous</button><button onclick="mockFlag60()">${m.flags.includes(i) ? "Remove flag" : "⚑ Flag for review"}</button><button ${i === m.ids.length - 1 ? "disabled" : ""} onclick="mockJump60(${i + 1})">Next →</button></div></article><div class="row section"><button onclick="mockLeave60()">Save & leave</button><button class="primary" onclick="if(confirm('Submit examination now? Unanswered questions receive zero.'))mockFinish50()">Submit exam</button></div>`;
  clearInterval(clock50);
  clock50 = setInterval(mockTick60, 500);
  mockTick60();
};
const olderItems62 = {};
function assessmentItem62(m, id) {
  return m.earlierBank === true && olderItems62[id] ? { ...Q[id], ...olderItems62[id] } : Q[id];
}
let pendingEnd62;
function finishMock62() {
  const m = data.mock60;
  if (!m) return null;
  clearTimeout(pendingEnd62);
  clearInterval(clock50);
  examActive60 = false;
  const score = m.ids.filter((id, i) => m.answers[i] === Q[id].a).length;
  const result = { ...m, score, finished: Math.min(m.end, Date.now()) };
  data.history60.unshift(result);
  data.history60 = data.history60.slice(0, 50);
  data.mock60 = null;
  store();
  return result;
}
mockFinish50 = function () {
  const result = finishMock62();
  if (result) {
    haptic("complete");
    mockResult60(result);
  }
};
function reconcileMock62() {
  clearTimeout(pendingEnd62);
  const m = data.mock60;
  if (!m) return null;
  const remaining = m.end - Date.now();
  if (remaining <= 0) return finishMock62();
  pendingEnd62 = setTimeout(refreshExam62, Math.min(remaining, 2147483647));
  return null;
}
function refreshExam62() {
  if (examActive60) return;
  if (!reconcileMock62()) return;
  if (document.getElementById("examHistory62")) history60();
  else if (document.getElementById("heroProgress52")) home();
  else if (document.getElementById("examCount62"))
    document.getElementById("examCount62").textContent = data.history60.length;
}
window.addEventListener("pageshow", refreshExam62);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshExam62();
});
function mockResult60(m) {
  nav("exam");
  app.innerHTML = `<section class="hero"><h1>${m.score}/${m.ids.length}</h1><p>${Math.round((100 * m.score) / m.ids.length)}% · Practice score from the study bank, not a predicted exam grade.</p><button onclick="history60()">Exam history</button> <button onclick="go('home')">Home</button></section>${m.ids
    .map((id, i) => {
      let q = assessmentItem62(m, id),
        ok = m.answers[i] === q.a;
      return `<article class="card exam-card ${ok ? "mock-good52" : "mock-bad52"}"><b>${ok ? "✓" : "✗"} ${esc(q.p)}</b>${q.visual ? visual(q.visual) : ""}<p>Your answer: ${esc(q.opts[m.answers[i]] || "Unanswered")}</p><p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`;
    })
    .join("")}`;
}
function history60() {
  nav("exam");
  reconcileMock62();
  app.innerHTML = `<section class="hero" id="examHistory62"><h1>Exam history</h1><p>Up to 50 completed mock exams saved on this browser.</p><button onclick="mockSetup60()">${data.mock60 ? "Resume exam" : "New mock"}</button> <button onclick="go('home')">Home</button></section><div class="card">${data.history60.map((m, i) => `<div class="review row"><div class="grow"><b>${new Date(m.finished).toLocaleString()}</b><p>${m.score}/${m.ids.length} · ${Math.round((100 * m.score) / m.ids.length)}%</p></div><button onclick="mockResult60(data.history60[${i}])">Review</button></div>`).join("") || "No completed mocks yet."}</div>`;
}
document.addEventListener(
  "click",
  (e) => {
    if (!examActive60) return;
    let b = e.target.closest("button");
    if (!b) return;
    if (b.closest("header") || b.closest(".footer-nav")) {
      if (b.id === "saveBadge" || b.classList.contains("gear")) return;
      if (!confirm("Leave this exam? The timer will keep running.")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  },
  true,
);

function level60(q) {
  return q.level;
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
    const levels = [1, 2, 3, 4].filter((x) => p.some((q) => level60(q) === x));
    l =
      levels.find((x) => {
        const qs = p.filter((q) => level60(q) === x);
        return qs.filter((q) => data.records[q.id]?.correct).length / qs.length < 0.8;
      }) ||
      levels.at(-1) ||
      1;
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
  reconcileMock62();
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
    )}<button onclick="history60()">Exam history (<span id="examCount62">${data.history60.length}</span>)</button> <button onclick="diagnostic50()">Pre/post-test</button><p class="tiny muted">Attempt history starts with v6.0.</p>`;
  app.append(el);
};

// Investigation studio · Daily energy requirements across life stages (modeled on Fig 7.2)
const stageNames60 = [
  "Child aged 8",
  "Teenage male",
  "Teenage female",
  "Adult male",
  "Adult female",
  "Pregnant female",
];
const stageMJ60 = [7.5, 11.5, 9.0, 10.5, 8.0, 9.2];
const lab60 = lab;
lab = function () {
  lab60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Investigation studio · daily energy requirements (Fig 7.2)</h2><p>Compare daily energy requirements (MJ/day) across six life stages from Coursebook Figure 7.2. Predict which group needs the most energy per day, record values and compare growth, sex and pregnancy demands.</p><label>Life stage <strong id="lightVal60">Teenage male</strong><input id="light60" type="range" min="0" max="5" step="1" value="1" oninput="lightUpdate60()"></label><div id="lightPlot60"></div><p class="tiny muted">This model saves 30 readings. Once full, you can replace the oldest reading or cancel.</p><div class="row"><button onclick="lightRecord60()">Record reading</button><button onclick="lightClear60()">Clear readings</button></div><div id="lightData60"></div><details><summary>Variables and biological explanation</summary><p>Independent: life stage (0 = Child 8y, 1 = Teenage male, 2 = Teenage female, 3 = Adult male, 4 = Adult female, 5 = Pregnant female). Dependent: typical daily energy requirement in MJ. Growing teenagers need peak energy for rapid tissue synthesis plus active body mass; pregnant women require extra energy, calcium and iron to build fetal tissues.</p></details>`;
  app.append(e);
  lightUpdate60();
  lightTable60();
};
function lightDiameter60(x) {
  return stageMJ60[x] ?? 8.0;
}
function lightUpdate60() {
  let i = +document.querySelector("#light60").value,
    mj = lightDiameter60(i),
    w = Math.round(mj * 18);
  document.querySelector("#lightVal60").textContent = stageNames60[i];
  document.querySelector("#lightPlot60").innerHTML =
    `<svg viewBox="0 0 320 120" role="img" aria-label="${stageNames60[i]}: ${mj} megajoules per day"><rect x="44" y="42" width="${w}" height="28" rx="8" fill="#087f72"/><text x="160" y="28" text-anchor="middle" fill="currentColor" font-size="12" font-weight="800">${stageNames60[i]} · ${mj} MJ / day</text><text x="160" y="96" text-anchor="middle" fill="currentColor" font-size="11.5">Equivalent to ${Math.round(mj * 1000)} kJ per day</text></svg>`;
}
function lightRecord60() {
  let x = +document.querySelector("#light60").value;
  data.light60 ??= [];
  if (!roomForReading62(data.light60)) return;
  data.light60.push([x, lightDiameter60(x)]);
  data.light60 = data.light60.slice(-30);
  store();
  lightTable60();
}
function lightClear60() {
  if (!confirm("Clear saved readings for this model?")) return;
  data.light60 = [];
  store();
  lightTable60();
}
function lightTable60() {
  let a = Array.isArray(data.light60) ? data.light60 : [];
  let sorted = a.slice().sort((a, b) => a[0] - b[0]);
  document.querySelector("#lightData60").innerHTML =
    `<p role="status" class="tiny muted">${a.length} / 30 readings recorded</p><svg viewBox="0 0 320 180" role="img" aria-label="Graph of daily energy requirement against life stage index"><path d="M40 12V145H295" fill="none" stroke="currentColor"/><text x="168" y="172" text-anchor="middle" fill="currentColor" font-size="11">Life stage index (0–5)</text><text x="44" y="10" fill="currentColor" font-size="10">Energy (MJ/day)</text>${[0, 2, 5].map((x) => `<text x="${40 + x * 49}" y="158" text-anchor="middle" fill="currentColor" font-size="10">${x}</text>`).join("")}${[6, 9, 12].map((y) => `<text x="34" y="${145 - ((y - 5) / 8) * 125}" text-anchor="end" fill="currentColor" font-size="10">${y}</text>`).join("")}<polyline points="${sorted.map(([x, y]) => `${40 + x * 49},${145 - ((y - 5) / 8) * 125}`).join(" ")}" fill="none" stroke="#087f72" stroke-width="2"/>${sorted.map(([x, y]) => `<circle cx="${40 + x * 49}" cy="${145 - ((y - 5) / 8) * 125}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th>Life stage</th><th>Daily energy (MJ)</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(stageNames60[x] ?? x)}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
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
  e.innerHTML = `<h2>Mastery learning · v6.2</h2><p>Choose targeted practice, compare diagnostic results, or continue a saved examination.</p><div class="row"><button onclick="adaptive60()">Cognitive levels</button><button onclick="diagnostic50()">Pre / post-test</button><button onclick="mockSetup60()">${data.mock60 ? "Resume saved mock" : "Start timed mock"}</button><button onclick="history60()">Exam history</button><button onclick="teacher50()">Teacher mode</button><button onclick="retrySkipped60()">Retry skipped (${Object.keys(data.skipped60).length})</button></div>`;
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

// v6.1/v6.2: separate diagnostic assessment with retakes, robust grading, inquiry and accessibility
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
  const { pre, post } = data.diagnostic60 || {},
    run = data.diagRun61;
  const repeats = data.diagRetakes62 || [];
  const change = post ? Math.round((100 * (post.score - pre.score)) / 15) : 0;
  const resumePost = run?.phase === "post";
  const postLabel = post
    ? resumePost
      ? "Resume practice retake"
      : "Retake for practice"
    : resumePost
      ? "Resume post-test"
      : "Start post-test";
  app.innerHTML = `<section class="hero">
    <div class="eyebrow">Assessment for learning</div>
    <h1>Independent diagnostic assessment</h1>
    <p>15 questions, three from each topic. No hints or answer feedback during any test. Results do not change practice XP, mastery or review queues.</p>
    <p>Complete the pre-test, study the chapter, then take the same questions with shuffled options in the post-test. Individual answers appear after the first post-test, and that score stays fixed as your pair comparison. Further retakes are saved below.</p>
    <div class="row">
      <button class="primary" onclick="diagStart61('pre')">${run?.phase === "pre" ? "Resume pre-test" : "Start new pre-test"}</button>
      <button ${pre ? "" : "disabled"} onclick="diagStart61('post')">${postLabel}</button>
    </div>
    ${pre ? `<p>Pre-test: ${pre.score}/15${post ? " · First post-test: " + post.score + "/15 · Change: " + (change >= 0 ? "+" : "") + change + " percentage points" : ""}</p>` : ""}
    ${post?.answers ? '<button onclick="diagReview61()">Review first post-test</button>' : ""}
    <p class="tiny muted">These questions come from the chapter practice bank. Improvement on familiar questions cannot establish performance on new ones or predict an exam grade.</p>
  </section>${
    repeats.length
      ? `<section class="card section"><h2>Practice retakes</h2>
    <p class="tiny muted">Taken on the same 15 questions after the first post-test. Up to 50 retakes are kept.</p>
    ${repeats.map((r, i) => `<div class="retake62"><div><b>${r.score}/15</b> · <span>${new Date(r.date).toLocaleString()}</span></div><button class="small" onclick="diagReview61(${i})">Review</button></div>`).join("")}
  </section>`
      : ""
  }`;
}
diagnostic50 = diagnostic61;
function diagStart61(phase) {
  const m = data.diagRun61;
  if (m?.phase === phase) {
    diagRender61();
    return;
  }
  if (m && !confirm("Replace the unfinished diagnostic?")) return;
  const pre = data.diagnostic60?.pre;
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
    !confirm("Start a new diagnostic pair? Submitting it will replace the previous pair and its retakes.")
  )
    return;
  const ids =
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
    earlierBank: phase === "post" && pre.earlierBank === true,
    orders: ids.map((i) => freshChoiceOrder53("q" + i, Q[i].opts)),
    answers: {},
    pos: 0,
  };
  store();
  diagRender61();
}
function phase62(m) {
  return m.phase === "pre" ? "Pre-test" : data.diagnostic60?.post ? "Practice retake" : "Post-test";
}
function updateDiagnostic62() {
  const m = data.diagRun61,
    el = document.getElementById("diagStatus62");
  if (el && m) el.textContent = Object.keys(m.answers).length + "/15 answered · " + saveMessage62();
}
function diagRender61() {
  nav("home");
  const m = data.diagRun61;
  if (!m) return diagnostic61();
  diagActive61 = true;
  const q = assessmentItem62(m, m.ids[m.pos]);
  app.innerHTML = `<section class="hero"><h2>${phase62(m)} · ${m.pos + 1}/15</h2>
    <p id="diagStatus62" role="status"></p>
    <div class="mock-grid60">${m.ids.map((_, i) => `<button aria-label="Question ${i + 1}${Object.hasOwn(m.answers, i) ? ", answered" : ""}" class="${i === m.pos ? "current60" : ""} ${Object.hasOwn(m.answers, i) ? "answered60" : ""}" onclick="diagJump61(${i})">${i + 1}</button>`).join("")}</div></section>
    <article class="card"><h2 tabindex="-1" id="diagPrompt61">${esc(q.p)}</h2>
      <div class="options">${m.orders[m.pos].map((j, k) => `<button class="option ${m.answers[m.pos] === j ? "selected" : ""}" aria-pressed="${m.answers[m.pos] === j}" onclick="diagChoose61(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(q.opts[j])}</button>`).join("")}</div>
      <div class="row section"><button ${m.pos === 0 ? "disabled" : ""} onclick="diagJump61(${m.pos - 1})">Previous</button><button ${m.pos === 14 ? "disabled" : ""} onclick="diagJump61(${m.pos + 1})">Next</button><button onclick="go('home')">Save & leave</button><button class="primary" onclick="diagSubmit61()">Submit test</button></div>
    </article>`;
  updateDiagnostic62();
}
function diagJump61(i) {
  data.diagRun61.pos = i;
  store();
  diagRender61();
  document.getElementById("diagPrompt61")?.focus();
}
function diagChoose61(j) {
  const m = data.diagRun61;
  m.answers[m.pos] = j;
  store();
  document.querySelectorAll(".option").forEach((b, k) => {
    const on = m.orders[m.pos][k] === j;
    b.classList.toggle("selected", on);
    b.setAttribute("aria-pressed", String(on));
  });
  const item = app.querySelectorAll(".mock-grid60 button")[m.pos];
  item.classList.add("answered60");
  item.setAttribute("aria-label", "Question " + (m.pos + 1) + ", answered");
  updateDiagnostic62();
}
function diagSubmit61() {
  const m = data.diagRun61;
  if (!m || !confirm("Submit " + phase62(m).toLowerCase() + "? Unanswered questions receive zero.")) return;
  const score = m.ids.filter((id, i) => m.answers[i] === Q[id].a).length;
  const result = {
    ids: m.ids.slice(),
    earlierBank: m.earlierBank === true,
    score,
    date: Date.now(),
    answers: { ...m.answers },
  };
  if (m.phase === "pre") {
    data.diagnostic60 = { pre: result };
    data.diagRetakes62 = [];
  } else if (data.diagnostic60?.post) {
    data.diagRetakes62 = [result, ...(data.diagRetakes62 || [])].slice(0, 50);
  } else data.diagnostic60.post = result;
  data.diagRun61 = null;
  store();
  diagnostic61();
}
function diagReview61(index = -1) {
  const m = index === -1 ? data.diagnostic60?.post : data.diagRetakes62?.[index];
  if (!m?.answers) return;
  nav("home");
  app.innerHTML = `<section class="hero"><h1>${index === -1 ? "First post-test review" : "Practice retake review"} · ${m.score}/15</h1>
    <p>${new Date(m.date).toLocaleString()}</p>
    <button onclick="diagnostic61()">Diagnostic results</button></section>
    ${m.ids
      .map((id, i) => {
        const q = assessmentItem62(m, id),
          ok = m.answers[i] === q.a;
        return `<article class="card section"><b>${ok ? "✓ Correct" : "✗ Incorrect or unanswered"} · ${esc(q.p)}</b>
        <p>Your answer: ${esc(q.opts[m.answers[i]] ?? "Unanswered")}</p>
        <p>Correct: ${esc(q.opts[q.a])}</p><p>${esc(q.e)}</p></article>`;
      })
      .join("")}`;
}

const distract61 = {
  3: [
    "",
    "Fat yields roughly 38 kJ/g compared with ~17 kJ/g for carbohydrates and proteins — about TWICE as much, not half.",
    "Fats are high-energy molecules and do not prevent scurvy (vitamin C does).",
    "Water contains zero chemical energy, whereas fats are the most energy-dense nutrient.",
  ],
  9: [
    "",
    "Humans lack cellulase enzymes, so cellulose fibre is NEVER digested or absorbed into villi capillaries.",
    "Iron (not fibre) is needed to make haemoglobin.",
    "Alkaline bile neutralises stomach acid in the duodenum, not dietary fibre.",
  ],
  20: [
    "",
    "EXCRETION removes metabolic wastes made by cells (like urea and CO₂); undigested food leaving the anus is EGESTION.",
    "Absorption moves digested nutrients into blood.",
    "Assimilation is the uptake and use of nutrients by cells.",
  ],
  39: [
    "",
    "Very common exam mistake! The LIVER makes bile; the gall bladder only stores it before releasing it into the duodenum.",
    "The pancreas secretes amylase, trypsin and lipase — not bile.",
    "The stomach secretes HCl and pepsin, never bile.",
  ],
  41: [
    "",
    "Bile contains NO enzymes at all — lipase is secreted by the pancreas.",
    "Bile acts in the duodenum, never in the mouth.",
    "Bile does not turn fats into starch; it splits large fat globules into tiny droplets.",
  ],
  45: [
    "",
    "Past Paper trap! Although the colon absorbs remaining water, the SMALL INTESTINE absorbs the greatest total volume of water.",
    "The stomach absorbs almost no water or nutrients.",
    "The mouth only ingests, chews and starts starch digestion.",
  ],
  61: [
    "",
    "Apple juice needed 24 drops (almost 5× more volume) to decolourise the same DCPIP — meaning it had the LOWEST vitamin C concentration!",
    "Orange juice needed 8 drops, so it is less concentrated than lemon juice (5 drops).",
    "Different drop counts prove different vitamin C concentrations.",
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
  if (q.kind === "multi" && !session.legacy62)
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

// Two additional Chapter 7 quantitative inquiry models
const inquiryModels61 = {
  amyl: {
    title: "Amylase activity model · temperature vs. starch digestion rate",
    variable: "Water bath temperature (°C)",
    unit: "Illustrative starch digestion rate (arbitrary units)",
    min: 10,
    max: 60,
    step: 5,
    start: 35,
    calc: (x) =>
      x >= 55
        ? 0
        : Math.max(
            0,
            Math.round(
              100 * Math.exp(-Math.pow((x - 37) / 13, 2)) * (x > 37 ? Math.max(0, 1 - (x - 37) / 18) : 1),
            ),
          ),
    explain:
      "Rate increases up to human body temperature (37 °C) as kinetic energy and enzyme–substrate collisions rise, then plunges sharply to zero above ~55 °C as heat denatures amylase active sites. Values are illustrative.",
    control: "Keep pH at 7 (buffer), starch concentration, amylase volume and mixing constant.",
  },
  villi: {
    title: "Villus surface area model · relative absorptive area vs. glucose uptake rate",
    variable: "Relative absorptive surface area (1 = flat gut, 5 = intact villi + microvilli)",
    unit: "Illustrative glucose absorption rate (mg/min)",
    min: 1,
    max: 5,
    step: 1,
    start: 3,
    calc: (x) => x * 18,
    explain:
      "Increasing internal surface area through folds, villi and microvilli raises glucose absorption rate proportionally; flattening of villi (as in coeliac disease) sharply cuts nutrient uptake. Values are illustrative.",
    control: "Keep lumen glucose concentration, temperature (37 °C) and blood flow constant.",
  },
};
function inquiryMarkup61(k) {
  let m = inquiryModels61[k];
  return `<section class="card section inquiry61"><h2>${esc(m.title)}</h2><p>${esc(m.explain)}</p><label for="range61${k}">${esc(m.variable)} <strong id="val61${k}"></strong></label><input id="range61${k}" type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${m.start}" oninput="inquiryUpdate61('${k}')"><p id="out61${k}" role="status"></p><p class="tiny muted">This model saves 30 readings. Once full, you can replace the oldest reading or cancel.</p><div class="row"><button onclick="inquiryRecord61('${k}')">Record reading</button><button onclick="inquiryClear61('${k}')">Clear readings</button></div><div id="graph61${k}"></div><details><summary>Variables and evaluation</summary><p>Independent: ${esc(m.variable)}. Dependent: ${esc(m.unit)}. Controls: ${esc(m.control)}</p><p>Explain the shape of the graph in terms of enzyme kinetics or diffusion surface area.</p></details></section>`;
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
  if (!roomForReading62(a)) return;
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
    max = Math.max(
      ...Array.from({ length: Math.round((m.max - m.min) / m.step) + 1 }, (_, i) =>
        m.calc(m.min + i * m.step),
      ),
      1,
    ),
    px = (x) => 40 + ((x - m.min) / (m.max - m.min)) * 255,
    py = (y) => 145 - (y / max) * 120;
  document.querySelector("#graph61" + k).innerHTML =
    `<p role="status" class="tiny muted">${a.length} / 30 readings recorded</p><svg style="display:block;width:100%;max-width:540px;height:auto;margin:auto" viewBox="0 0 330 192" role="img" aria-label="${esc(m.unit)} against ${esc(m.variable)}. Recorded values are in the table below."><text x="40" y="12" fill="currentColor" font-size="11">${esc(m.unit)}</text><text x="165" y="182" text-anchor="middle" fill="currentColor" font-size="11">${esc(m.variable)}</text><path d="M40 20V145H295" stroke="currentColor" fill="none"/>${[0, 0.5, 1].map((f) => `<text x="33" y="${py(max * f) + 4}" text-anchor="end" fill="currentColor" font-size="10">${+(max * f).toFixed(1)}</text><text x="${px(m.min + (m.max - m.min) * f)}" y="160" text-anchor="middle" fill="currentColor" font-size="10">${m.min + (m.max - m.min) * f}</text>`).join("")}<polyline points="${a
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
  reconcileMock62();
  home61();
  let e = app.querySelector(".hero+.section h2");
  if (e) e.textContent = "Mastery learning · v6.2";
};

// Inline Learn activities (independent of scored practice)
function gutLocations62() {
  const names = ["Liver (makes bile)", "Stomach (HCl & pepsin)", "Pancreas (secretes enzymes)"];
  return `<section class="recall-box" aria-labelledby="gtTitle62">
  <h3 id="gtTitle62">Locate three key upper-abdomen digestive organs</h3>
  <p>Match each numbered pointer on the simplified abdomen diagram.</p>
  <svg role="img" aria-labelledby="gtTitle62 gtDesc62" viewBox="0 0 370 232" style="width:100%;max-width:560px;height:auto;display:block;margin:auto;border-radius:12px;background:#ffffff;border:1px solid #d5e2ea">
   <desc id="gtDesc62">In this simplified upper abdomen diagram, 1 points to the large brown wedge-shaped liver on the left side of the diagram, 2 points to the J-shaped pink stomach on the right side, and 3 points to the yellow leaf-shaped pancreas tucked directly beneath the stomach.</desc>
   <rect x="174" y="14" width="14" height="62" fill="#f2b8b0" stroke="#7a3b34" stroke-width="1.6"/>
   <path d="M104 92C104 70 152 68 176 82C178 100 160 128 118 130C106 130 102 114 104 92Z" fill="#b34d3d" stroke="#5c2119" stroke-width="2"/>
   <path d="M180 78C214 70 250 86 248 114C246 142 212 148 184 134C178 130 176 110 180 78Z" fill="#f2b8b0" stroke="#8c3f34" stroke-width="2"/>
   <path d="M174 148C204 142 232 148 244 158C228 168 198 166 174 158Z" fill="#f5de7a" stroke="#967717" stroke-width="1.8"/>
   <g font-family="system-ui,sans-serif" fill="#18384a" font-size="13" text-anchor="middle">
    ${[
      [54, 96, 122, 98],
      [312, 102, 238, 108],
      [312, 164, 234, 158],
    ]
      .map(
        ([x, y, tx, ty], i) => `
     <path d="M${x} ${y}L${tx} ${ty}" stroke="#18384a" stroke-width="2.5"/>
     <circle cx="${tx}" cy="${ty}" r="5" stroke="white" stroke-width="2"/>
     <circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 5}" fill="white" font-size="16" font-weight="700">${i + 1}</text>`,
      )
      .join("")}
   </g>
  </svg>
  <details><summary>Text description of the diagram</summary><p>1 points to the large brown liver on the viewer's left. 2 points to the J-shaped pink stomach on the viewer's right. 3 points to the elongated yellow pancreas tucked directly underneath the stomach.</p></details>
  ${[1, 2, 3].map((i) => `<p><label>Point ${i} <select id="gtChoice62${i}" onchange="document.getElementById('gtFeedback62').textContent=''"><option value="">Choose an organ</option>${names.map((n) => `<option>${n}</option>`).join("")}</select></label></p>`).join("")}
  <button type="button" onclick="gutCheck62()">Check organs</button>
  <p role="status" id="gtFeedback62"></p>
 </section>`;
}
function gutCheck62() {
  const answer = ["Liver (makes bile)", "Stomach (HCl & pepsin)", "Pancreas (secretes enzymes)"];
  const choices = answer.map((_, i) => document.getElementById("gtChoice62" + (i + 1)).value);
  const f = document.getElementById("gtFeedback62");
  if (choices.includes("")) {
    f.textContent = "Choose all three organs before checking.";
    return;
  }
  const missed = answer.map((a, i) => (choices[i] === a ? null : i + 1)).filter(Boolean);
  f.textContent = missed.length
    ? "Recheck " +
      (missed.length === 1 ? "point " : "points ") +
      missed.join(", ") +
      ". Remember anatomical orientation: liver is on the viewer's left, stomach on the right, and pancreas underneath the stomach."
    : "✓ All three correct. Liver (1) makes bile, stomach (2) secretes HCl & pepsin, and pancreas (3) secretes amylase, trypsin & lipase.";
}
function digestionComparisons62() {
  return `<section class="recall-box"><h3>Compare digestion misconceptions</h3>
 <p>Predict the outcome for each scenario before opening the explanation.</p>
 <h4>1 · Is bile emulsification chemical digestion or physical digestion?</h4>
 <p>Does bile break chemical bonds inside fat molecules?</p>
 <details><summary>Compare your prediction</summary><p>Emulsification is PHYSICAL digestion: bile contains NO enzymes and only splits large fat globules into tiny droplets to increase surface area. Pancreatic lipase then performs chemical digestion into fatty acids and glycerol.</p></details>
 <h4>2 · Where is MOST water absorbed into the blood?</h4>
 <p>Compare the small intestine (ileum) with the large intestine (colon).</p>
 <details><summary>Compare your prediction</summary><p>MOST water is absorbed in the SMALL INTESTINE because of its great length and massive villi/microvilli surface area; the colon absorbs additional remaining water to form faeces.</p></details>
 </section>`;
}
function roomForReading62(a) {
  return a.length < 30 || confirm("All 30 reading slots are full. Replace the oldest one with this reading?");
}
function stillPulse62(d, color, n, r) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const total = path.getTotalLength();
  const point = (f) => path.getPointAtLength(f * total);
  const dots = Array.from({ length: n }, (_, i) => {
    const p = point(((i + 0.5) * 0.82) / n);
    return `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${color}" stroke="#27384b" stroke-width=".75"/>`;
  }).join("");
  const tip = point(0.99),
    tail = point(0.92);
  const angle = (Math.atan2(tip.y - tail.y, tip.x - tail.x) * 180) / Math.PI;
  return `<g class="static-pulse" aria-hidden="true">${dots}<path d="M0 0L-9 -5V5Z" transform="translate(${tip.x} ${tip.y}) rotate(${angle})" fill="${color}" stroke="#27384b" stroke-width=".75"/></g>`;
}

// Keep keyboard focus within the usable viewport, including after font changes.
(() => {
  const root = document.documentElement,
    header = document.querySelector("header");
  function measure() {
    root.style.setProperty("--header-height", Math.ceil(header.getBoundingClientRect().height) + "px");
    root.classList.toggle("short-study", (window.visualViewport?.height || innerHeight) < 500);
  }
  measure();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(header);
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  app.addEventListener("focusin", (event) => {
    const target = event.target;
    if (root.classList.contains("fit-study") || root.classList.contains("short-study")) return;
    const r = target.getBoundingClientRect(),
      top = header.getBoundingClientRect().bottom + 7,
      bottom = document.querySelector(".footer-nav").getBoundingClientRect().top - 7;
    if (r.top < top || r.bottom > bottom) {
      const dy = r.height > bottom - top || r.top < top ? r.top - top : r.bottom - bottom;
      window.scrollBy({ top: dy, behavior: "instant" });
    }
  });
  function afterAnswer(event) {
    const el = event.target.closest(
      ".question-card .option,.target-hot,.hotspotkeys button,.study-dock button,#ans",
    );
    if (!el || el.isConnected || view !== "feed" || !session?.checked || session.finished) return;
    const feedback = app.querySelector(".question-card .feedback");
    if (feedback) {
      feedback.tabIndex = -1;
      focusStudyControl(feedback);
    }
  }
  app.addEventListener("click", afterAnswer);
  app.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "ans") afterAnswer(event);
  });
  app.addEventListener("click", (event) => {
    const button = event.target.closest('button[onclick*="zoom60"]');
    if (!button) return;
    const figure = button.closest(".real-quiz"),
      svg = figure?.querySelector("svg");
    if (!svg) return;
    let panel = figure.querySelector(".diagram-pan");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "diagram-pan";
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-label", "Diagram. Use arrow keys or swipe to pan when enlarged.");
      svg.before(panel);
      panel.append(svg);
    }
    const enlarged = figure.classList.contains("zoom60");
    panel.tabIndex = enlarged ? 0 : -1;
    panel.scrollLeft = panel.scrollTop = 0;
    if (enlarged) {
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "nearest", inline: "nearest" });
    } else button.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
})();
function exitTeacherMode() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  go("home");
}
function focusStudyControl(control) {
  if (!control) return;
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: "nearest", inline: "nearest" });
}

// v6.2 validation, conflict-safe persistence and recovery
const index62 = (n, l) => Number.isInteger(n) && n >= 0 && n < l;
const count62 = (n) => Number.isSafeInteger(n) && n > 0;
const slots62 = (map, n, ok) =>
  map === undefined ||
  (v6obj(map) && Object.entries(map).every(([k, v]) => String(+k) === k && index62(+k, n) && ok(v, +k)));
const changedKeys62 = [];
function selection62(q, s, complete) {
  const n = q.opts?.length || 0,
    legal = (i) => index62(i, n);
  if (q.kind === "order") return v6perm(s, n);
  if (q.kind === "multi")
    return Array.isArray(s) && (!complete || s.length > 0) && s.every(legal) && new Set(s).size === s.length;
  if (["match", "drag"].includes(q.kind)) {
    if (!Array.isArray(s) || s.length !== n || !s.every((i) => legal(i) || (!complete && i === null)))
      return false;
    const chosen = s.filter((i) => i !== null);
    return new Set(chosen).size === chosen.length;
  }
  if (!complete && s === null) return true;
  if (["text", "num"].includes(q.kind)) return typeof s === "string" && (!complete || s.trim().length > 0);
  return legal(s);
}
function validRound62(s) {
  if (s == null) return true;
  if (
    s.ids.length > Q.length ||
    new Set(s.ids).size !== s.ids.length ||
    !count62(s.n) ||
    s.n < s.ids.length ||
    s.n > Q.length
  )
    return false;
  if (
    (s.finished && (!s.checked || s.i !== s.ids.length - 1)) ||
    s.answers.length !== s.i + Number(s.checked)
  )
    return false;
  if (typeof s.t !== "string" && !index62(s.t, topics.length)) return false;
  const q = Q[s.ids[s.i]],
    r = s.answers.at(-1);
  if (!selection62(q, s.sel, s.checked && !r?.skip)) return false;
  if (s.markers60 != null && (!q.diagram || !v6perm(s.markers60, q.opts.length))) return false;
  if (s.legacy62 !== undefined && (s.legacy62 !== true || !s.checked || !changedKeys62.includes(q.id)))
    return false;
  return s.answers.every((a, j) => {
    const item = Q[a.id],
      n = item.opts?.length || 0;
    if (
      a.id !== s.ids[j] ||
      typeof a.skip !== "boolean" ||
      (a.skip && a.correct) ||
      ![0, 5, 15].includes(a.points)
    )
      return false;
    if ((a.skip && a.points) || (a.points && a.points !== (a.correct ? 15 : 5))) return false;
    if (a.markers60 != null && (!item.diagram || !v6perm(a.markers60, n))) return false;
    if (a.prompt !== undefined && typeof a.prompt !== "string") return false;
    if (a.partial !== undefined) {
      if (
        !["multi", "match", "drag"].includes(item.kind) ||
        !Array.isArray(a.partial) ||
        a.partial.length !== 2
      )
        return false;
      const [net, total] = a.partial,
        expected = item.kind === "multi" ? item.a.length : n;
      if (!index62(net, total + 1) || total !== expected) return false;
    }
    return (
      (a.hits === undefined || index62(a.hits, n + 1)) && (a.extras === undefined || index62(a.extras, n + 1))
    );
  });
}
function answerMap62(m) {
  return v6obj(m.answers) && slots62(m.answers, m.ids.length, (a, i) => index62(a, Q[m.ids[i]].opts.length));
}
function assessment62(d) {
  const tests = d.diagnostic60 || {},
    repeats = d.diagRetakes62 ?? [];
  const matchesPre = (m) => tests.pre && m.ids.every((id, i) => id === tests.pre.ids[i]);
  const valid = (m) =>
    v6obj(m) &&
    Array.isArray(m.ids) &&
    m.ids.length === 15 &&
    new Set(m.ids).size === 15 &&
    m.ids.every((i) => v6id(i) && ["mc", "tf"].includes(Q[i].kind)) &&
    index62(m.score, 16) &&
    Number.isFinite(m.date) &&
    (m.answers === undefined ||
      (answerMap62(m) && m.score === m.ids.filter((id, i) => m.answers[i] === Q[id].a).length));
  if (!Object.entries(tests).every(([phase, m]) => ["pre", "post"].includes(phase) && valid(m))) return false;
  if (tests.post && !matchesPre(tests.post)) return false;
  if (
    !Array.isArray(repeats) ||
    repeats.length > 50 ||
    !repeats.every((m) => tests.post && valid(m) && matchesPre(m) && m.answers)
  )
    return false;
  if (
    d.diagRun61 &&
    (!answerMap62(d.diagRun61) || (d.diagRun61.phase === "post" && !matchesPre(d.diagRun61)))
  )
    return false;
  const mock = (m) => answerMap62(m) && m.end >= m.started && new Set(m.flags).size === m.flags.length;
  return (
    (!d.mock60 || mock(d.mock60)) &&
    (!d.history60 ||
      (d.history60.length <= 50 &&
        d.history60.every(
          (m) =>
            mock(m) &&
            Number.isFinite(m.finished) &&
            m.score === m.ids.filter((id, i) => m.answers[i] === Q[id].a).length,
        )))
  );
}
const validate61 = v6validBackup;
v6validBackup = function (d) {
  try {
    if (!validate61(d) || !Number.isSafeInteger(d.xp) || !validRound62(d.session) || !assessment62(d))
      return false;
    if (d.lessonIndex !== undefined && !index62(d.lessonIndex, LESSONS.length)) return false;
    if (
      !slots62(d.learned, LESSONS.length, (v) => v === true) ||
      !slots62(d.calculated, CALCS.length, (v) => v === true)
    )
      return false;
    if (
      !slots62(d.examDrafts, EXAMS.length, (v) => typeof v === "string") ||
      !slots62(d.examMarks, EXAMS.length, (m, i) =>
        slots62(m, EXAMS[i][2].length, (v) => typeof v === "boolean"),
      )
    )
      return false;
    if (
      !slots62(
        d.lessonMistakes,
        LESSONS.length,
        (m, i) => v6obj(m) && count62(m.attempts) && index62(m.choice, LESSONS[i].opts.length),
      )
    )
      return false;
    if (
      !slots62(
        d.practiceMistakes,
        Q.length,
        (m, i) => v6obj(m) && count62(m.attempts) && selection62(Q[i], m.selected, !m.skip),
      )
    )
      return false;
    if (
      !slots62(d.skipped60, Q.length, count62) ||
      !slots62(d.records, Q.length, (r) => count62(r.attempts)) ||
      !slots62(d.stats60, Q.length, (r) => count62(r.attempts)) ||
      !slots62(d.revision43, Q.length, (r) => ["auto", "hard", "okay", "easy"].includes(r.level))
    )
      return false;
    if (
      !Object.entries(d.days).every(
        ([day, items]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(day) && slots62(items, Q.length, (v) => [5, 15].includes(v)),
      )
    )
      return false;
    if (
      !Object.entries(d.labNotes52 || {}).every(
        ([key, v]) => ["prediction43", "observation43"].includes(key) && typeof v === "string",
      )
    )
      return false;
    return !d.light60 || d.light60.every(([x, y]) => lightDiameter60(x) === y);
  } catch {
    return false;
  }
};
function prepare62(raw) {
  if (!v6validBackup(raw)) throw Error("Invalid chapter data");
  const d = {
    ...fresh(),
    stats60: {},
    skipped60: {},
    history60: [],
    diagnostic60: {},
    inquiry61: {},
    ...raw,
  };
  const s = d.session;
  if (s && !s.finished) {
    const q = Q[s.ids[s.i]];
    if (["mc", "tf", "label", "multi"].includes(q.kind)) d.choiceHistory53["q" + q.id] = s.order.slice();
  }
  d.bank62 = true;
  return d;
}
function resetLessons62() {
  lessonIndex = data.lessonIndex ?? 0;
  lessonFilter = "all";
  reviewLessonIds = Object.keys(data.lessonMistakes).map(Number);
}
function loadFonts62(f) {
  return BioLabType.normalize(f);
}
function adopt62(d) {
  data = d;
  session = d.session;
  chosenDrag = null;
  resetLessons62();
  v6ensure();
  ensure61();
}
const rollbackKey62 = KEY + ".beforeImport62",
  draftKey62 = KEY + ".unsaved62";
let baseRaw62 = null,
  saveFault62 = "",
  draft62 = false,
  previousCopy62 = false,
  dirty62 = false;
function saveMessage62() {
  return saveOK ? "answers saved" : "not saved · export a backup";
}
function saveSummary62() {
  return saveOK
    ? "Progress is saved in this browser."
    : "Changes in this tab are not saved. Open Settings for recovery.";
}
function backupText62(value = data, style = fonts) {
  return JSON.stringify({ chapter: 7, version: 62, data: value, fonts: style });
}
function download62(text, name) {
  const file = new Blob([text], { type: name.endsWith(".json") ? "application/json" : "text/plain" });
  const url = URL.createObjectURL(file),
    a = document.createElement("a");
  a.href = url;
  a.download = "biolab-ch7-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function exportData() {
  download62(backupText62(), "v62-backup.json");
}
function previous62() {
  try {
    const old = JSON.parse(localStorage.getItem(rollbackKey62));
    if (old.corrupt) download62(old.raw, "pre-import-original.txt");
    else download62(backupText62(JSON.parse(old.raw), old.fonts), "pre-import-backup.json");
  } catch {
    alert("The previous copy is unavailable.");
  }
}
function clearDraft62() {
  if (!confirm("Discard the unsaved backup from this tab?")) return;
  try {
    sessionStorage.removeItem(draftKey62);
    draft62 = false;
    saveStatus62();
  } catch {
    alert("Could not remove the copy.");
  }
}
function reloadSaved62() {
  if (dirty62 && !confirm("Reload from browser storage? Unsaved changes in this tab will be replaced."))
    return;
  dirty62 = false;
  location.reload();
}
function saveStatus62() {
  saveOK = !saveFault62;
  updateDiagnostic62();
  const el = (id) => document.getElementById(id);
  el("xp").textContent = `⚡ ${data.xp} XP`;
  if (el("profileSummary62")) el("profileSummary62").textContent = saveSummary62();
  const msg =
    {
      conflict: dirty62
        ? "Another tab changed this profile. Export this tab before reloading."
        : "Another tab updated this profile. Load the browser copy before editing.",
      invalid: "Saved browser data could not be read. Export it before importing or resetting.",
      blocked: "Browser storage is unavailable. Export work before leaving.",
      failed: "Save failed. Export work before leaving.",
    }[saveFault62] || "";
  const warning = msg || (draft62 ? "Unsaved work from this tab is available in settings." : "");
  const b = el("saveBadge");
  b.textContent = saveOK ? "✓ Saved" : "Not saved";
  b.dataset.status = saveOK ? "ok" : "error";
  const w = el("saveWarning62");
  w.hidden = !warning;
  const wText = warning ? warning + " Recovery options" : "";
  if (w.firstElementChild.textContent !== wText) w.firstElementChild.textContent = wText;
  el("saveRecovery62").hidden = !(warning || previousCopy62);
  el("saveProblem62").hidden = !warning;
  el("saveProblem62").textContent = warning;
  el("exportTab62").hidden = saveOK;
  el("retrySave62").hidden = saveFault62 !== "failed";
  el("reopen62").hidden = !["blocked", "conflict"].includes(saveFault62);
  el("downloadRaw62").hidden = saveFault62 !== "invalid";
  el("downloadPrevious62").hidden = !previousCopy62;
  el("recoverDraft62").hidden = el("dropDraft62").hidden = !draft62;
  el("saveTip62").textContent =
    saveFault62 === "invalid"
      ? "Download the original data before using Import or Reset below."
      : draft62 || previousCopy62
        ? "Download a copy and use Import backup below to restore it. Backups contain private answers and notes."
        : "";
}
function unsaved62(reason, edited) {
  saveFault62 = reason;
  if (edited) {
    dirty62 = true;
    try {
      sessionStorage.setItem(draftKey62, backupText62());
      draft62 = true;
    } catch {}
  }
  saveStatus62();
  return false;
}
function persist62(next, mode = "edit") {
  const edit = mode === "edit";
  if (saveFault62 === "blocked" || (saveFault62 === "invalid" && edit)) return unsaved62(saveFault62, edit);
  try {
    const raw = JSON.stringify(next);
    if (localStorage.getItem(KEY) !== baseRaw62) return unsaved62("conflict", edit);
    if (mode === "import" && baseRaw62 !== null) {
      const prior = JSON.stringify({ raw: baseRaw62, corrupt: saveFault62 === "invalid", fonts });
      localStorage.setItem(rollbackKey62, prior);
      if (localStorage.getItem(rollbackKey62) !== prior) throw Error();
      previousCopy62 = true;
    }
    if (localStorage.getItem(KEY) !== baseRaw62) return unsaved62("conflict", edit);
    if (baseRaw62 !== raw || !edit) localStorage.setItem(KEY, raw);
    if (localStorage.getItem(KEY) !== raw) return unsaved62("conflict", edit);
    baseRaw62 = raw;
  } catch {
    return unsaved62(saveFault62 === "invalid" ? "invalid" : "failed", edit);
  }
  if (!edit) adopt62(next);
  if (mode === "reset" && previousCopy62) {
    try {
      localStorage.removeItem(rollbackKey62);
      previousCopy62 = false;
    } catch {
      alert("Reset succeeded but the previous backup could not be removed.");
    }
  }
  if (dirty62 || mode === "reset") {
    try {
      sessionStorage.removeItem(draftKey62);
      draft62 = false;
    } catch {}
  }
  dirty62 = false;
  saveFault62 = "";
  saveStatus62();
  return true;
}
window.addEventListener("storage", (e) => {
  if ((e.key !== KEY && e.key !== null) || ["blocked", "invalid"].includes(saveFault62)) return;
  try {
    const latest = localStorage.getItem(KEY);
    if (latest === baseRaw62) return;
    if (
      !dirty62 &&
      !draft62 &&
      latest !== null &&
      document.getElementById("heroProgress52") &&
      !document.getElementById("settings").open
    ) {
      let incoming;
      try {
        incoming = prepare62(JSON.parse(latest));
      } catch {
        unsaved62("conflict", false);
        return;
      }
      const length = document.getElementById("length")?.value;
      baseRaw62 = latest;
      adopt62(incoming);
      saveFault62 = "";
      saveStatus62();
      home();
      if (length && document.getElementById("length")) document.getElementById("length").value = length;
      return;
    }
    unsaved62("conflict", false);
  } catch {
    unsaved62("blocked", false);
  }
});
window.addEventListener("beforeunload", (e) => {
  if (dirty62 && !draft62) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function resetProgress() {
  if (
    !confirm(
      "Reset all Chapter 7 progress and recovery copies in this browser? Font preferences will be kept.",
    )
  )
    return;
  if (!persist62(prepare62(fresh()), "reset")) {
    alert("Reset failed. Your study progress was kept.");
    return;
  }
  closeSettings();
  go("home");
}
async function importData(el) {
  try {
    const file = el.files[0];
    if (!file) return;
    let prepared, style;
    try {
      if (file.size > 10000000) throw Error();
      const x = JSON.parse(await file.text());
      if (x.chapter !== 7 || ![42, 60, 61, 62].includes(x.version)) throw Error();
      prepared = prepare62(x.data);
      style = loadFonts62(x.fonts);
    } catch {
      alert("Invalid or incompatible Chapter 7 backup. Your progress was kept.");
      return;
    }
    if (
      !confirm(
        "Replace this profile with the backup? The previous browser copy will be available in Settings until the next import or reset.",
      )
    )
      return;
    if (!persist62(prepared, "import")) {
      alert("Could not save the import. This tab kept its progress.");
      return;
    }
    fonts = style;
    applyFonts();
    try {
      localStorage.setItem(FONTKEY, JSON.stringify(fonts));
    } catch {
      alert("Progress restored. Font preferences could not be saved.");
    }
    closeSettings();
    go("home");
  } finally {
    el.value = "";
  }
}
function loadProfile62() {
  try {
    draft62 = !!sessionStorage.getItem(draftKey62);
  } catch {}
  try {
    fonts = loadFonts62(JSON.parse(localStorage.getItem(FONTKEY)));
  } catch {}
  try {
    baseRaw62 = localStorage.getItem(KEY);
    previousCopy62 = !!localStorage.getItem(rollbackKey62);
  } catch {
    saveFault62 = "blocked";
  }
  if (baseRaw62 !== null) {
    try {
      adopt62(prepare62(JSON.parse(baseRaw62)));
    } catch {
      saveFault62 = "invalid";
    }
  }
  if (baseRaw62 === null || saveFault62 === "invalid") adopt62(prepare62(fresh()));
  applyFonts();
  if (saveFault62) saveStatus62();
  else persist62(data, "start");
}
loadProfile62();
go("home");
