const app = document.querySelector("#app"),
  KEY = "biolab.ch14.v62",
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
  app.innerHTML = `<section class="hero"><div class="hero-progress-layout"><div class="hero-progress-copy"><div class="eyebrow">Cambridge 0610 · Core &amp; Extended</div><h1>Reproduction in<br><span style="color:var(--mint)">plants.</span></h1><p class="muted">Chapter 14 · Learn biology one card at a time. Textbook-matched botanical diagrams (Figs 14.6, 14.8, 14.12, 14.16 &amp; 14.17), interactive germination &amp; pollination models, and exam-style practice.</p><p class="tiny muted">Chapter 14 covers Core and Supplement material from Cambridge IGCSE Biology (0610) §§16.1–16.3 (Coursebook 4th ed., Chapter 14: §§14.1–14.3, pp. 270–287).</p></div><section class="hero-progress-panel" id="heroProgress52" aria-label="Chapter 14 practice progress">${heroProgressMarkup52()}</section></div><div class="row"><select id="length" aria-label="Round length"><option value="10">10-card round</option><option value="5">5-card quick round</option><option value="20">20-card challenge</option><option value="${Q.length}">All ${Q.length} questions</option></select><button class="primary grow" onclick="start('all',+document.querySelector('#length').value)">Start study feed ↑</button></div>${session && !session.finished ? `<button style="margin-top:10px;width:100%" onclick="go('feed')">Resume saved round · ${session.i + 1}/${session.ids.length}</button>` : ""}</section><div class="stats"><div class="stat"><strong>${master}/${Q.length}</strong><small>Latest correct</small></div><div class="stat"><strong>${today}/10</strong><small>Daily goal</small></div><div class="stat"><strong>${streak()} days</strong><small>Study streak</small></div></div><section class="section learning-hub"><h2>Choose how to learn</h2><div class="grid">${[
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
    )}</div></section><div class="section card"><div class="row"><div class="grow"><h3>Review mistakes</h3><p class="muted tiny">Revisit the questions you got wrong.</p></div><button onclick="go('review')">Review Practice & Learn</button><button onclick="go('notes')">Chapter notes</button></div></div><details class="section tiny muted"><summary>Local settings & source</summary><p>Based on Cambridge IGCSE Biology (0610) Coursebook 4th ed., Chapter 14: Reproduction in plants (pp. 270–287). Original questions, animated models, textbook-style vector recreations modeled on Figs 14.2, 14.6, 14.8, 14.12, 14.16 &amp; 14.17, and illustrative data; not official Cambridge questions.</p><button class="small" onclick="openSettings()">Open hidden settings</button></details><p class="tiny muted"><span id="profileSummary62">${saveSummary62()}</span> · Level ${1 + Math.floor(data.xp / 100)}</p>`;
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
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plant reproduction teaching diagram">${b}</svg>`;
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
  const defs = `<defs><linearGradient id="stagebg" x2="0" y2="1"><stop stop-color="#355460"/><stop offset="1" stop-color="#142631"/></linearGradient><radialGradient id="petalG" cx=".35" cy=".3" r=".8"><stop stop-color="#ffd0d9"/><stop offset=".6" stop-color="#ec6b86"/><stop offset="1" stop-color="#b23052"/></radialGradient><linearGradient id="leafG" x2="0" y2="1"><stop stop-color="#a6db78"/><stop offset=".55" stop-color="#61a345"/><stop offset="1" stop-color="#356625"/></linearGradient><linearGradient id="pollenG" x2="0" y2="1"><stop stop-color="#fff099"/><stop offset="1" stop-color="#d69c1c"/></linearGradient><radialGradient id="glass" cx=".28" cy=".22" r=".9"><stop stop-color="#e9feff"/><stop offset=".26" stop-color="#8ed7e7"/><stop offset=".73" stop-color="#4a91ad"/><stop offset="1" stop-color="#244b68"/></radialGradient><linearGradient id="soilG" x2="0" y2="1"><stop stop-color="#9e7453"/><stop offset="1" stop-color="#5c3e27"/></linearGradient><radialGradient id="purple" cx=".25" cy=".2"><stop stop-color="#efc6ff"/><stop offset=".58" stop-color="#9f76b3"/><stop offset="1" stop-color="#49375c"/></radialGradient></defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="url(#stagebg)"/>${b}`.replace(
      /(id="|url\(#)(stagebg|petalG|leafG|pollenG|glass|soilG|purple)(?="|\))/g,
      (_, prefix, id) => prefix + id + suffix,
    ),
    600,
    h,
  );
}
const W = (x, y, s, z = 14) => T(x, y, s, "#f2f7fa", z);

// --- CHAPTER 14 TEXTBOOK-MATCHED BOTANICAL ILLUSTRATION HELPERS (WHITE BOOK-STYLE STAGE) ---
function bookStage(body, h = 280) {
  let suffix = ++stageCount;
  const defs = `<defs>
    <linearGradient id="bkPetal" x2="0" y2="1"><stop stop-color="#ffe0e8"/><stop offset=".55" stop-color="#f2849e"/><stop offset="1" stop-color="#cc4c6b"/></linearGradient>
    <linearGradient id="bkGreen" x2="0" y2="1"><stop stop-color="#cbe896"/><stop offset=".55" stop-color="#84ba52"/><stop offset="1" stop-color="#4e7d2b"/></linearGradient>
    <linearGradient id="bkGrass" x2="0" y2="1"><stop stop-color="#e8ee9b"/><stop offset=".6" stop-color="#a2be54"/><stop offset="1" stop-color="#6b852e"/></linearGradient>
    <linearGradient id="bkAnther" x2="0" y2="1"><stop stop-color="#fff394"/><stop offset="1" stop-color="#e0a91b"/></linearGradient>
    <linearGradient id="bkCream" x2="0" y2="1"><stop stop-color="#fffbe0"/><stop offset="1" stop-color="#ebe0a7"/></linearGradient>
  </defs>`;
  return SVG(
    `${defs}<rect width="600" height="${h}" fill="#ffffff"/>${body}`.replace(
      /(id="|url\(#)(bkPetal|bkGreen|bkGrass|bkAnther|bkCream)(?="|\))/g,
      (_, p, id) => p + id + suffix,
    ),
    600,
    h,
  );
}

// Fig 14.6: Simple insect-pollinated flower
function drawBookFlower() {
  return (
    `<path d="M291 232V272H309V232Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2"/>` +
    `<path d="M250 218Q300 242 350 218Q332 204 300 206Q268 204 250 218Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2"/>` +
    `<path d="M262 214Q214 226 168 214Q208 194 264 202Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2"/>` +
    `<path d="M338 214Q386 226 432 214Q392 194 336 202Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2"/>` +
    `<path d="M264 202C160 182 128 84 182 54C224 32 268 96 284 186Z" fill="url(#bkPetal)" stroke="#5c2133" stroke-width="2.2"/>` +
    `<path d="M336 202C440 182 472 84 418 54C376 32 332 96 316 186Z" fill="url(#bkPetal)" stroke="#5c2133" stroke-width="2.2"/>` +
    line(
      "M192 86Q224 134 268 186 M218 76Q244 128 274 184 M408 86Q376 134 332 186 M382 76Q356 128 326 184",
      "#9e2a4c",
      1.4,
    ) +
    `<ellipse cx="268" cy="198" rx="9" ry="5" fill="#ffd966" stroke="#80541c" stroke-width="1.3"/><ellipse cx="332" cy="198" rx="9" ry="5" fill="#ffd966" stroke="#80541c" stroke-width="1.3"/>` +
    line("M262 192Q232 146 218 104 M338 192Q368 146 382 104", "#d4c48a", 5.5) +
    line("M262 192Q232 146 218 104 M338 192Q368 146 382 104", "#5c522c", 1.4) +
    `<ellipse cx="214" cy="96" rx="16" ry="11" transform="rotate(-24 214 96)" fill="url(#bkAnther)" stroke="#5c4310" stroke-width="2"/>` +
    `<ellipse cx="386" cy="96" rx="16" ry="11" transform="rotate(24 386 96)" fill="url(#bkAnther)" stroke="#5c4310" stroke-width="2"/>` +
    `<path d="M276 72Q300 84 324 72Q322 86 309 98V146C348 156 350 212 300 214C250 212 252 156 291 146V98Q278 86 276 72Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2.2"/>` +
    `<ellipse cx="300" cy="182" rx="26" ry="25" fill="#e8f5d6" stroke="#3c6124" stroke-width="1.6"/>` +
    [
      [289, 170],
      [311, 170],
      [289, 192],
      [311, 192],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="8" fill="#ffffff" stroke="#3c6124" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="2.2" fill="#233720"/>`,
      )
      .join("")
  );
}

// Fig 14.8b & 14.8c: Anther cross-section
function drawBookAnther() {
  const leftDots = [
    [166, 134],
    [176, 126],
    [186, 136],
    [172, 146],
    [184, 148],
    [162, 146],
    [232, 96],
    [244, 90],
    [252, 100],
    [238, 110],
    [248, 112],
    [226, 108],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#4f4222"/>`)
    .join("");
  const rightDots = [
    [356, 92],
    [368, 86],
    [376, 98],
    [364, 106],
    [352, 70],
    [374, 64],
    [396, 74],
    [418, 84],
    [432, 72],
    [442, 90],
    [426, 104],
    [412, 118],
    [424, 132],
    [446, 122],
    [406, 138],
    [436, 144],
    [392, 94],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#4f4222"/>`)
    .join("");
  return (
    `<path d="M126 168C118 118 164 96 196 116C202 68 266 56 290 102V144H306V98C318 68 336 68 352 104C368 128 386 128 402 98C414 128 422 146 462 126C472 178 438 228 378 232C340 236 320 222 300 220C280 222 256 238 214 232C154 226 130 198 126 168Z" fill="url(#bkCream)" stroke="#2b3822" stroke-width="2.4"/>` +
    `<circle cx="176" cy="142" r="28" fill="#efe6be" stroke="#2b3822" stroke-width="2"/>` +
    `<circle cx="242" cy="102" r="28" fill="#efe6be" stroke="#2b3822" stroke-width="2"/>` +
    leftDots +
    rightDots +
    `<ellipse cx="300" cy="206" rx="16" ry="12" fill="#8f5126" stroke="#2b1b0e" stroke-width="2"/>`
  );
}

// Fig 14.12: Wind-pollinated grass flower
function drawBookWind() {
  const pollen = [
    [176, 220],
    [192, 232],
    [168, 244],
    [204, 248],
    [216, 228],
    [184, 256],
    [226, 242],
    [158, 230],
    [198, 214],
    [236, 254],
    [212, 262],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#3a3319"/>`)
    .join("");
  const feather = Array.from({ length: 18 }, (_, i) => {
    let y = 108 + i * 5,
      dx = (i % 2 ? 1 : -1) * (16 + Math.sin(i) * 8);
    return line(`M376 ${y}Q${376 + dx * 0.6} ${y - 4} ${376 + dx} ${y + 3}`, "#293822", 1.6);
  }).join("");
  return (
    `<path d="M402 224L478 218Q448 118 394 42Q390 124 402 224Z" fill="url(#bkGrass)" stroke="#233720" stroke-width="2.2"/>` +
    `<path d="M404 222L224 146L344 134L448 212Z" fill="url(#bkGrass)" stroke="#233720" stroke-width="2"/>` +
    `<path d="M424 214L268 100L348 118L442 204Z" fill="#d8e88c" stroke="#233720" stroke-width="1.8"/>` +
    line("M224 146L82 96", "#4d6326", 2) +
    line("M374 142Q324 88 262 128 M382 146Q346 112 316 172 M376 154Q346 154 334 198", "#425222", 2.2) +
    `<path d="M266 124L222 174L214 186 M272 130L228 180L228 192" fill="none" stroke="#e0a91b" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M266 124L222 174 M272 130L228 180" fill="none" stroke="#5c4310" stroke-width="1.5"/>` +
    `<path d="M316 168L298 224 M322 170L304 226" fill="none" stroke="#e0a91b" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M336 196L318 256 M342 198L324 258" fill="none" stroke="#e0a91b" stroke-width="5.5" stroke-linecap="round"/>` +
    feather +
    pollen
  );
}

// Fig 14.16: Section through carpel showing pollen tube growth down style to ovule & micropyle
function drawBookFert() {
  return (
    `<path d="M212 36Q238 22 282 44Q300 52 318 44Q362 22 388 36Q394 56 356 84Q336 100 338 136Q368 164 374 268H348V184Q348 148 300 148Q252 148 252 184V268H226Q232 164 262 136Q264 100 244 84Q206 56 212 36Z" fill="url(#bkGreen)" stroke="#233720" stroke-width="2.4"/>` +
    `<circle cx="262" cy="38" r="8" fill="#fff099" stroke="#7d5812" stroke-width="2"/><circle cx="262" cy="38" r="2.2" fill="#233720"/>` +
    `<circle cx="290" cy="48" r="8" fill="#fff099" stroke="#7d5812" stroke-width="2"/><path d="M287 54V92Q290 96 293 92V54Z" fill="#ffffff" stroke="#233720" stroke-width="1.5"/><circle cx="290" cy="72" r="2.2" fill="#233720"/>` +
    `<circle cx="336" cy="42" r="8" fill="#fff099" stroke="#7d5812" stroke-width="2"/>` +
    `<path d="M333 48Q340 84 328 118Q324 146 330 184L324 186Q318 146 322 118Q334 84 327 48Z" fill="#ffffff" stroke="#233720" stroke-width="1.8"/>` +
    `<circle cx="326" cy="162" r="3.4" fill="#182e3d"/>` +
    `<path d="M348 202H334C328 178 274 176 268 212C264 242 326 254 334 214H348" fill="#f7fce8" stroke="#233720" stroke-width="2.2"/>` +
    `<path d="M322 190Q318 196 312 198" fill="none" stroke="#ffffff" stroke-width="5"/>` +
    `<circle cx="300" cy="212" r="16" fill="#ffffff" stroke="#53783a" stroke-width="1.5"/><circle cx="300" cy="212" r="3.8" fill="#182e3d"/>`
  );
}

// --- CHAPTER 14 ANIMATED SHADED STUDIO MODELS ---
function reproDiagram(mode = "sexual") {
  if (mode === "asexual") {
    return stage(
      `<rect x="40" y="168" width="520" height="84" rx="12" fill="url(#soilG)" stroke="#c9a585" stroke-width="2"/>` +
        `<path d="M180 168V94 M180 124L135 96 M180 116L226 92" stroke="#8ad46e" stroke-width="6" stroke-linecap="round"/>` +
        `<ellipse cx="132" cy="90" rx="28" ry="12" fill="url(#leafG)"/><ellipse cx="230" cy="88" rx="28" ry="12" fill="url(#leafG)"/><ellipse cx="180" cy="78" rx="24" ry="14" fill="url(#leafG)"/>` +
        line("M180 168Q240 206 300 202Q360 198 424 206", "#d9ba8c", 5) +
        `<ellipse cx="300" cy="206" rx="34" ry="20" fill="#e6c48a" stroke="#6e4b23" stroke-width="2"/><ellipse cx="424" cy="208" rx="38" ry="22" fill="#e6c48a" stroke="#6e4b23" stroke-width="2"/>` +
        pulse("M180 96V168Q240 204 300 204", "#ffdf78", 4, 2.4, 4.5) +
        `<path d="M424 186V138 M424 156L454 140 M424 158L394 142" stroke="#9be37a" stroke-width="4.5" stroke-linecap="round"/>` +
        W(180, 50, "Parent potato (2n)", 13) +
        W(300, 244, "Stem tuber storing starch", 11) +
        W(424, 126, "New clone (2n) from bud", 12) +
        W(300, 24, "Asexual reproduction · genetically identical offspring from ONE parent", 14) +
        W(
          300,
          268,
          "Sucrose translocated from leaves → stored as starch in tubers → buds grow into clones",
          11,
        ),
      282,
    );
  }
  return stage(
    `<circle cx="122" cy="112" r="40" fill="url(#pollenG)" stroke="#fff3c4" stroke-width="2.5"/>` +
      `<circle cx="122" cy="206" r="40" fill="url(#petalG)" stroke="#ffd6e0" stroke-width="2.5"/>` +
      `<circle cx="310" cy="158" r="52" fill="url(#purple)" stroke="#f0d4ff" stroke-width="3"/>` +
      `<rect x="424" y="114" width="136" height="88" rx="16" fill="url(#leafG)" stroke="#d9ffb8" stroke-width="2.5"/>` +
      pulse("M162 112Q228 112 258 152", "#ffdf78", 3, 2, 4.5) +
      pulse("M162 206Q228 206 258 164", "#ff9eb5", 3, 2, 4.5) +
      pulse("M362 158H422", "#7ce0be", 3, 1.8, 4.5) +
      W(122, 108, "Male gamete", 11.5) +
      W(122, 126, "Haploid (n)", 11) +
      W(122, 202, "Female gamete", 11.5) +
      W(122, 220, "Haploid (n)", 11) +
      W(310, 152, "Fertilisation", 12) +
      W(310, 172, "Diploid zygote (2n)", 11) +
      W(492, 150, "Genetically varied", 12) +
      W(492, 168, "offspring (2n)", 11.5) +
      W(300, 24, "Sexual reproduction · fusion of haploid gamete nuclei → diploid zygote", 14) +
      W(
        300,
        268,
        "Haploid (n) + Haploid (n) → Diploid (2n) zygote dividing by mitosis into varied offspring",
        11,
      ),
    282,
  );
}

function flowerSimDiagram(mode = "insect") {
  if (mode === "wind")
    return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookWind() + T(300, 24, "Wind-pollinated grass flower (modeled on Fig 14.12)", "#24374e", 14) + T(124, 186, "Dangling anthers", "#5c4310", 12) + T(490, 126, "Feathery stigma", "#233720", 12) + T(114, 252, "Light smooth pollen", "#24374e", 11.5), 280)}</div>`;
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookFlower() + T(300, 22, "Insect-pollinated flower (modeled on Fig 14.6)", "#24374e", 14) + T(106, 86, "Bright petal", "#9e2a4c", 12) + T(466, 94, "Anther (pollen)", "#80541c", 12) + T(300, 56, "Sticky stigma", "#233720", 12) + T(464, 184, "Ovary + ovules", "#233720", 12) + T(112, 216, "Green sepal", "#233720", 12), 280)}</div>`;
}

function antherSimDiagram(mode = "split") {
  const split = mode === "split";
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookAnther() + T(300, 24, split ? "Mature anther · walls split open releasing pollen (Fig 14.8c)" : "Young anther · 4 pollen sacs inside (Fig 14.8b)", "#24374e", 14) + T(126, 76, "Intact pollen sacs", "#233720", 12) + T(482, 66, "Released pollen grains", "#5c4310", 12) + T(300, 264, "Central vascular bundle connects to filament", "#5c4310", 11.5), 280)}</div>`;
}

function fertSimDiagram(mode = "fusion") {
  const fuse = mode === "fusion";
  return `<div style="background:#fff;border-radius:16px;overflow:hidden">${bookStage(drawBookFert() + (fuse ? pulse("M334 46Q338 86 326 122Q322 152 326 184L312 198L300 212", "#cc4c6b", 4, 2.2, 4.5) : pulse("M334 46Q338 86 326 122Q322 146 326 164", "#cc4c6b", 3, 2.4, 4)) + T(300, 22, fuse ? "Fertilisation · male nucleus enters micropyle & fuses with female nucleus" : "Pollen tube secretes enzymes digesting down style (Fig 14.16)", "#24374e", 13.5) + T(134, 42, "Pollen on stigma", "#5c4310", 11.5) + T(470, 108, "Pollen tube in style", "#233720", 11.5) + T(474, 166, "Male gamete nucleus", "#9e2a4c", 11.5) + T(134, 218, "Ovule + female nucleus", "#233720", 11.5), 280)}</div>`;
}

function germDiagram(tube = "A") {
  const cfg = {
    A: {
      title: "Tube A (Control) · wet cotton, air, 20 °C → GERMINATES!",
      water: true,
      oil: false,
      temp: "20 °C",
      grow: true,
      note: "Water activates enzymes, oxygen fuels aerobic respiration, and 20 °C gives suitable enzyme kinetic energy.",
    },
    B: {
      title: "Tube B · dry cotton wool, air, 20 °C → NO germination",
      water: false,
      oil: false,
      temp: "20 °C",
      grow: false,
      note: "No water: seed coat stays dry/hard, enzymes remain inactive and food reserves cannot be mobilised.",
    },
    C: {
      title: "Tube C · boiled cooled water + oil, 20 °C → NO germination",
      water: true,
      oil: true,
      temp: "20 °C",
      grow: false,
      note: "No oxygen: boiling drove out dissolved O₂ and oil blocks air, preventing aerobic respiration.",
    },
    D: {
      title: "Tube D · wet cotton wool, air, 4 °C fridge → NO germination",
      water: true,
      oil: false,
      temp: "4 °C (fridge)",
      grow: false,
      note: "Too cold: enzyme kinetic energy is too low for germination reactions to proceed (warming to 20 °C restores growth).",
    },
  }[tube];
  return stage(
    `<path d="M242 52V212Q242 246 300 246Q358 246 358 212V52" fill="#e8f5fa" fill-opacity=".18" stroke="#c7e6ff" stroke-width="3.5"/>` +
      (cfg.water
        ? `<path d="M245 ${cfg.oil ? 114 : 182}V212Q245 243 300 243Q355 243 355 212V${cfg.oil ? 114 : 182}Z" fill="#5fb6e3" opacity=".55"/>`
        : "") +
      (cfg.oil
        ? `<rect x="245" y="96" width="110" height="18" fill="url(#pollenG)"/>` +
          W(438, 108, "Oil layer blocks O₂", 12)
        : "") +
      `<ellipse cx="300" cy="214" rx="48" ry="18" fill="${cfg.water ? "#cbe7f5" : "#f2f5f7"}" stroke="#8ba6b8" stroke-width="1.5"/>` +
      [274, 300, 326]
        .map(
          (x) =>
            `<circle cx="${x}" cy="204" r="8" fill="#c98b32" stroke="#52350e" stroke-width="1.5"/>` +
            (cfg.grow
              ? `<path d="M${x} 196Q${x - 6} 164 ${x + 4} 138 M${x} 212Q${x + 4} 224 ${x - 2} 234" fill="none" stroke="#9be37a" stroke-width="3.5" stroke-linecap="round"/>`
              : ""),
        )
        .join("") +
      (!cfg.oil ? pulse("M300 44V176", "#85ecff", 3, 2.2, 4) : "") +
      W(138, 128, "Temperature: " + cfg.temp, 13) +
      W(138, 154, cfg.water ? "Water present" : "Dry (no water)", 12) +
      W(138, 178, cfg.oil ? "No O₂ (boiled + oil)" : "Oxygen available", 12) +
      W(300, 24, cfg.title, 14) +
      W(300, 268, cfg.note, 11),
    282,
  );
}

function crossDiagram(mode = "cross") {
  const cr = mode === "cross";
  return stage(
    `<rect x="92" y="182" width="14" height="62" fill="url(#leafG)"/><circle cx="99" cy="148" r="36" fill="url(#petalG)" stroke="#ffd6e0" stroke-width="2.5"/><circle cx="99" cy="148" r="14" fill="url(#pollenG)"/>` +
      `<rect x="494" y="182" width="14" height="62" fill="url(#leafG)"/><circle cx="501" cy="148" r="36" fill="url(#purple)" stroke="#f0d4ff" stroke-width="2.5"/><circle cx="501" cy="148" r="14" fill="url(#pollenG)"/>` +
      (cr
        ? line("M118 134Q300 56 482 134", "#ffdf78", 5) +
          pulse("M118 134Q300 56 482 134", "#ffdf78", 5, 2.2, 5.5) +
          W(300, 82, "Pollen transferred to a DIFFERENT plant of same species", 12.5) +
          W(300, 24, "Cross-pollination · HIGH genetic variation (adaptable)", 15) +
          W(
            300,
            266,
            "Combines alleles from two different parents → better survival under environmental change/disease",
            11,
          )
        : line("M99 110C48 64 150 64 99 110", "#ffdf78", 4.5) +
          pulse("M99 110C48 64 150 64 99 110", "#ffdf78", 3, 2, 4.5) +
          W(312, 138, "Pollen stays on SAME flower or SAME plant", 13) +
          W(312, 162, "(e.g. closed violet buds, Fig 14.19)", 11.5) +
          W(300, 24, "Self-pollination · LIMITED variation (still sexual)", 15) +
          W(
            300,
            266,
            "Works when pollinators or nearby mates are scarce, but lowers genetic diversity over time",
            11,
          )) +
      W(99, 258, "Plant 1", 11.5) +
      W(501, 258, "Plant 2", 11.5),
    282,
  );
}

function visual(v) {
  let map = {
    repro: () => reproDiagram("sexual"),
    flower: () => flowerSimDiagram("insect"),
    anther: () => antherSimDiagram("split"),
    wind: () => flowerSimDiagram("wind"),
    fert: () => fertSimDiagram("fusion"),
    germ: () => germDiagram("A"),
    cross: () => crossDiagram("cross"),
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
  repro: "sexual",
  flower: "insect",
  anther: "split",
  fert: "fusion",
  germ: "A",
  cross: "cross",
};
const labs = [
  [
    "repro",
    "1 · Asexual (potato tubers) vs. sexual reproduction",
    [
      ["sexual", "Sexual (n + n → 2n)"],
      ["asexual", "Asexual (tubers, Fig 14.2)"],
    ],
    (v) => reproDiagram(v),
    (v) =>
      v === "sexual"
        ? "Haploid (n) male and female gamete nuclei fuse at fertilisation to form a diploid (2n) zygote and genetically varied offspring."
        : 'Potato leaves send sucrose to underground stem tubers stored as starch; each bud ("eye") grows into a genetically identical clone.',
  ],
  [
    "flower",
    "2 · Insect-pollinated vs. wind-pollinated flowers",
    [
      ["insect", "Insect (Fig 14.6)"],
      ["wind", "Wind / grass (Fig 14.12)"],
    ],
    (v) => flowerSimDiagram(v),
    (v) =>
      v === "insect"
        ? "Large bright petals with guide-lines, scent, nectary, stiff internal stamens and sticky stigma inside the flower."
        : "Small dull green bracts, no scent/nectar, dangling anthers on long flexible filaments, feathery stigmas outside and smooth light pollen.",
  ],
  [
    "anther",
    "3 · Anther pollen sacs & release (Fig 14.8)",
    [
      ["split", "Mature split anther"],
      ["young", "4 pollen sacs"],
    ],
    (v) => antherSimDiagram(v),
    (v) =>
      v === "split"
        ? "When the flower bud opens, the mature anther walls split open so pollen grains sit exposed for insects or wind."
        : "Inside a young anther are four pollen sacs where cells divide to produce pollen grains containing haploid male gamete nuclei.",
  ],
  [
    "fert",
    "4 · Pollen tube growth & fertilisation (Fig 14.16)",
    [
      ["fusion", "Nuclear fusion at micropyle"],
      ["tube", "Pollen tube digesting style"],
    ],
    (v) => fertSimDiagram(v),
    (v) =>
      v === "fusion"
        ? "The pollen tube enters the ovule via the micropyle; the haploid male nucleus fuses with the haploid female nucleus to form a diploid zygote."
        : "After landing on a compatible stigma, the pollen grain grows a pollen tube secreting enzymes to digest a pathway down the style.",
  ],
  [
    "germ",
    "5 · Seed germination apparatus (Fig 14.17, Tubes A–D)",
    [
      ["A", "Tube A (control)"],
      ["B", "Tube B (dry)"],
      ["C", "Tube C (no O₂)"],
      ["D", "Tube D (4 °C)"],
    ],
    (v) => germDiagram(v),
    (v) =>
      ({
        A: "Tube A has water, oxygen and warmth (20 °C) — seeds germinate reliably as the positive control.",
        B: "Tube B lacks water — dry seed coat stays closed and enzymes cannot activate.",
        C: "Tube C has boiled cooled water topped with oil — lacks oxygen for aerobic respiration.",
        D: "Tube D is in a 4 °C fridge — too cold for rapid enzyme activity.",
      })[v],
  ],
  [
    "cross",
    "6 · Self-pollination vs. cross-pollination (14.3)",
    [
      ["cross", "Cross-pollination"],
      ["self", "Self-pollination"],
    ],
    (v) => crossDiagram(v),
    (v) =>
      v === "cross"
        ? "Pollen moves to a different plant of the same species → high genetic variation and better survival under environmental change."
        : "Pollen stays on the same flower or same plant → works without pollinators/mates (e.g. closed violets), but gives limited genetic variation.",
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
  app.innerHTML = `<div class="sim-lab"><div class="eyebrow">Explore · plant reproduction studio</div><h1>See plant reproduction in motion.</h1><p class="muted">Explore six interactive models matched to Coursebook Figures 14.2, 14.6, 14.8, 14.12, 14.16 and 14.17. Illustrative diagrams, not measured data.</p><div class="sim-toolbar row"><button id="simPause" onclick="toggleSim()">Pause animations</button><label class="grow">Animation speed<select onchange="simSpeed=Number(this.value);labs.forEach(l=>drawSim(l[0]))"><option value="0.5" ${simSpeed === 0.5 ? "selected" : ""}>0.5× · slow</option><option value="1" ${simSpeed === 1 ? "selected" : ""}>1× · normal</option><option value="2" ${simSpeed === 2 ? "selected" : ""}>2× · fast</option></select></label></div>${labs.map(([id, title, choices]) => `<section class="card lesson"><h3>${title}</h3><div class="row">${choices.map(([v, t]) => `<button class="sim-mode" data-lab="${id}" data-value="${v}" onclick="setSim('${id}','${v}')">${t}</button>`).join("")}</div><div class="visual anatomy-stage" id="${id}Plot"></div><p class="sim-note" id="${id}Text" aria-live="polite"></p></section>`).join("")}</div>`;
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
  app.innerHTML = `<div class="feed"><div class="row"><span class="eyebrow grow">Learn · ${pos + 1}/${pool.length}</span><select aria-label="Lesson topic" onchange="lessonFilter=this.value;if(lessonFilter==='wrong')reviewLessonIds=Object.keys(data.lessonMistakes).map(Number);learn(learningPool()[0])"><option value="all" ${lessonFilter === "all" ? "selected" : ""}>All sections</option><option value="wrong" ${lessonFilter === "wrong" ? "selected" : ""}>Review missed checkpoints</option>${topics.map((t, j) => `<option value="${j}" ${String(j) === lessonFilter ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div class="bar"><i style="width:${(100 * (pos + 1)) / pool.length}%"></i></div><div class="study-scroll"><article class="question-card"><div class="eyebrow">${esc(topics[l.t])} · ${data.learned[i] ? "✓ Studied" : "Theory card"}</div><h2>${esc(l.title)}</h2>${visual(l.v)}<div class="lesson-copy">${esc(l.body)}</div>${lessonIndex === 2 ? flowerLocations62() : lessonIndex === 10 ? pollinationComparisons62() : ""}<div class="exam-tip"><b>Exam tip</b><br>${esc(l.tip)}</div><div class="checkpoint"><div class="eyebrow">Check your understanding</div><h3>${esc(l.q)}</h3><div class="options">${opts.map((j, k) => `<button class="option" data-check="${j}" onclick="lessonAnswer(${j})"><span class="letter">${String.fromCharCode(65 + k)}</span>${esc(l.opts[j])}</button>`).join("")}</div><div id="lesson-feedback" aria-live="polite"></div></div><p class="tiny muted">Source: Coursebook 4th ed., pp. ${esc(l.page)}</p><details class="card lesson"><summary>Lesson index · ${Object.keys(data.learned).length}/${LESSONS.length} studied</summary>${pool.map((j) => `<button class="index-button" onclick="learn(${j})">${data.learned[j] ? "✓" : "○"} ${esc(LESSONS[j].title)}</button>`).join("")}</details></article></div><div class="study-dock"><button ${pos === 0 ? "disabled" : ""} onclick="learn(${pool[pos - 1] ?? i})">← Previous</button><button class="primary grow" onclick="${pos === pool.length - 1 ? (lessonFilter === "wrong" ? "go('review')" : "go('home')") : `learn(${pool[pos + 1]})`}">${pos === pool.length - 1 ? "Finish section" : "Next card"}</button></div></div>`;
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
        ? "Enter a number such as 76 or 1.5, without units. You can also use a decimal comma."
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
  app.innerHTML = `<div class="eyebrow">Paper 4 & Paper 6 · exam training</div><h1>Exam training</h1><p class="muted">Original Paper 4 and Paper 6-style practice. Write your answer, reveal suggested marking points and self-mark up to the stated maximum.</p><details class="card lesson"><summary>Examiner traps · read before attempting</summary><ol><li>Never confuse <b>pollination</b> (transfer of pollen from anther to stigma) with <b>fertilisation</b> (fusion of haploid pollen nucleus with ovule nucleus).</li><li>Transfer between two different flowers on the <b>SAME plant</b> is still <b>self-pollination</b>, NOT cross-pollination.</li><li>Most seeds do <b>NOT require light</b> to germinate — they need <b>water, oxygen and a suitable temperature</b>.</li><li>In Experimental Skills 14.1 (Tube C), state BOTH <b>boil</b> water (drives out O₂) AND <b>cool</b> before adding seeds (prevents killing enzymes), then add <b>oil</b>.</li></ol></details>${ids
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

// --- CHAPTER 14 TEXTBOOK-MATCHED UNLABELED QUIZ DIAGRAMS (WHITE BOOK-STYLE STAGE) ---
const QUIZ_DIAGRAMS = {
  flowerQuiz: {
    w: 600,
    h: 280,
    caption:
      "Structure of a simple insect-pollinated flower · Textbook-style vector diagram modeled on Fig 14.6 (labels masked)",
    spots: [
      [96, 74, 178, 96],
      [476, 68, 386, 98],
      [300, 32, 300, 72],
      [496, 192, 334, 186],
      [104, 226, 204, 218],
    ],
    labels: ["Petal", "Anther", "Stigma", "Ovary (containing ovules)", "Sepal"],
    draw: drawBookFlower,
  },
  antherQuiz: {
    w: 600,
    h: 280,
    caption:
      "Anther cross-section: intact pollen sacs (left) & split open releasing pollen (right) · Modeled on Fig 14.8b/c (labels masked)",
    spots: [
      [96, 76, 174, 140],
      [494, 64, 432, 88],
      [496, 162, 422, 158],
      [300, 250, 300, 210],
    ],
    labels: [
      "Pollen sac (containing pollen grains)",
      "Released pollen grains",
      "Split-open anther wall",
      "Vascular bundle / filament attachment",
    ],
    draw: drawBookAnther,
  },
  windQuiz: {
    w: 600,
    h: 280,
    caption:
      "Wind-pollinated grass flower · Textbook-style vector diagram modeled on Fig 14.12 (labels masked)",
    spots: [
      [492, 126, 396, 138],
      [108, 154, 234, 174],
      [246, 56, 338, 108],
      [108, 236, 196, 232],
    ],
    labels: [
      "Feathery stigma (catches wind-borne pollen)",
      "Dangling anther exposed to wind",
      "Long flexible filament",
      "Small smooth airborne pollen grains",
    ],
    draw: drawBookWind,
  },
  fertQuiz: {
    w: 600,
    h: 280,
    caption: "Pollen tube growth down style to ovule & micropyle · Modeled on Fig 14.16 (labels masked)",
    spots: [
      [142, 42, 262, 48],
      [472, 96, 336, 104],
      [478, 162, 332, 162],
      [142, 216, 282, 216],
    ],
    labels: [
      "Pollen grain landed on stigma",
      "Pollen tube growing down the style",
      "Male gamete nucleus travelling in pollen tube",
      "Ovule containing female gamete nucleus",
    ],
    draw: drawBookFert,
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
  section.innerHTML = `<h2>Predict · Observe · Explain</h2><p>Choose a model below. Before changing its controls, predict the result. Then compare your observation with your prediction and explain the biology.</p><label for="prediction43">Your prediction</label><textarea id="prediction43" placeholder="If I switch germination Tube A to Tube C (boiled water + oil), or compare insect vs. wind flowers …, I predict … because …"></textarea><label for="observation43">Your observation and explanation</label><textarea id="observation43" placeholder="I observed … This happens because …"></textarea><p class="tiny muted">Notes are saved locally and included in your progress backup.</p>`;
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
    "Haploid male & female gametes",
    "Fertilisation (nuclear fusion)",
    "Diploid zygote (2n)",
    "Mitosis builds embryo",
    "Genetically varied offspring",
  ],
  [
    "Pollen lands on stigma",
    "Pollen tube digests style",
    "Enters ovule via micropyle",
    "Nuclei fuse (fertilisation)",
    "Ovule → seed · ovary → fruit",
  ],
  [
    "Small dull green bracts",
    "Long flexible filaments",
    "Dangling anthers shake pollen",
    "Light smooth airborne pollen",
    "Feathery stigma catches pollen",
  ],
  [
    "Water activates enzymes",
    "Oxygen fuels respiration",
    "Suitable temperature (no denat.)",
    "Stored food mobilised",
    "Radicle & plumule emerge",
  ],
  [
    "Asexual (0 variation)",
    "Self-pollination (limited)",
    "Cross-pollination (high)",
    "Greater genetic variation",
    "Higher chance to survive change",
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
  d.innerHTML = `<summary>Guided tutor · need a hint?</summary><p>Check whether gametes/fertilisation are involved, insect vs. wind adaptations, germination conditions, or same-plant vs. different-plant pollination.</p><details><summary>Topic-specific cue</summary><p>${esc(["Asexual = 1 parent, identical clones (tubers, runners, suckers, Hydra). Sexual = haploid gametes fuse → diploid zygote + genetic variation.", "Stamen (male) = anther + filament; Carpel (female) = stigma + style + ovary. Wind = small dull petals, dangling anthers, feathery stigmas, smooth light pollen.", "Pollen tube digests down style → micropyle → ovule becomes seed, ovary becomes fruit. Germination needs water, oxygen & suitable temperature.", "Genetic variation: asexual (none) < self-pollination (limited, same plant) < cross-pollination (high, two plants of same species).", "Tube A = control; B = dry; C = boiled cooled water + oil (no O₂); D = 4 °C fridge (cold). Use ≥10 seeds per tube."][q.t] || "Recall the relevant definition.")}</p></details>`;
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
    ["mitosis forms embryo", "embryo formed by mitosis", "mitosis"],
    ["nuclear fusion", "fertilisation", "male and female nuclei fuse"],
    ["smooth light airborne pollen", "lightweight smooth pollen", "wind-blown smooth pollen"],
    ["food reserves mobilised", "stored starch digested", "stored food broken down"],
    ["greater genetic variation", "high genetic variation", "more genetic variation"],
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
          a[0] <= 50 &&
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
  flowerQuiz: [
    "Large brightly coloured curved structure on the upper-left side attracting insects.",
    "Yellow lobed pollen-producing tip sitting on top of a stalk on the upper-right.",
    "Flat sticky receptive tip at the very top centre of the female carpel.",
    "Swollen green base at the centre of the flower containing round white ovules.",
    "Small green leaf-like protective structure curving outward beneath the petal on the lower-left.",
  ],
  antherQuiz: [
    "One of the four rounded chambers inside the intact left half of the anther packed with dots.",
    "Cloud of small dark pollen grains scattering upward out of the split mature half on the right.",
    "Curled-back outer tissue of the split-open anther lobe on the right.",
    "Small brown circular central vascular bundle at the bottom centre where the filament attaches.",
  ],
  windQuiz: [
    "Branched, feathery tuft protruding outward on the right side of the grass flower.",
    "Elongated yellow anther hanging loosely down on the left side outside the green bracts.",
    "Long, thin, curving flexible stalk suspending the anther outside the flower.",
    "Scattered cloud of tiny smooth pollen dots drifting away on the lower-left.",
  ],
  fertQuiz: [
    "Small golden pollen grain resting on the indented upper surface of the green stigma.",
    "Narrow white tubular extension growing vertically down through the green style.",
    "Small dark nucleus travelling near the advancing lower tip of the white pollen tube.",
    "Rounded inner chamber inside the lower ovary containing a central dark female gamete nucleus.",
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
      94: ["asexual reproduction"],
      95: ["fertilization"],
      96: ["haploid nucleus", "n"],
      97: ["diploid nucleus", "2n"],
      98: ["self-pollination", "cross-pollination"],
      99: ["anthers", "the anther"],
      100: ["the micropyle"],
      101: ["cross pollination"],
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
  app.innerHTML = `<section class="hero"><h1>Timed practice examination</h1><p>These multiple-choice questions come from the Chapter 14 practice bank. Answers and explanations appear after submission.</p><label>Questions <select id="mockCount60"><option>10</option><option selected>20</option><option>30</option></select></label><label>Duration (minutes) <select id="mockMinutes60"><option>10</option><option selected>20</option><option>30</option><option>45</option></select></label><button class="primary" onclick="mockStart60()">Begin examination</button> <button onclick="history60()">Examination history</button></section>`;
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

// Investigation studio · temperature vs. percentage seed germination (illustrative enzyme-driven model)
const lab60 = lab;
lab = function () {
  lab60();
  let e = document.createElement("section");
  e.className = "card section";
  e.innerHTML = `<h2>Investigation studio · temperature &amp; seed germination</h2><p>Explore an illustrative relationship between temperature (°C) and percentage germination of mustard seeds given water and oxygen. Predict, vary temperature, record readings, and explain the optimum curve in terms of enzymes.</p><label>Temperature <strong id="lightVal60">20 °C</strong><input id="light60" type="range" min="0" max="50" step="5" value="20" oninput="lightUpdate60()"></label><div id="lightPlot60"></div><p class="tiny muted">This model saves 30 readings. Once full, you can replace the oldest reading or cancel.</p><div class="row"><button onclick="lightRecord60()">Record reading</button><button onclick="lightClear60()">Clear readings</button></div><div id="lightData60"></div><details><summary>Experimental variables and interpretation</summary><p>Independent: temperature (°C). Dependent: percentage of seeds germinating (%). Controls: same seed species/batch, water supply, oxygen availability, number of seeds (e.g. 20) and observation duration. Germination rises with kinetic energy to an optimum (~20–25 °C) and drops to 0% above ~45 °C as respiratory/digestive enzymes denature. Values are illustrative, not measured lab data.</p></details>`;
  app.append(e);
  lightUpdate60();
  lightTable60();
};
function lightDiameter60(x) {
  if (x >= 45) return 0;
  return Math.max(0, Math.round(96 * Math.exp(-Math.pow((x - 24) / 12, 2))));
}
function lightUpdate60() {
  let x = +document.querySelector("#light60").value,
    pct = lightDiameter60(x),
    barW = Math.round((pct / 100) * 230);
  document.querySelector("#lightVal60").textContent = x + " °C";
  document.querySelector("#lightPlot60").innerHTML =
    `<svg viewBox="0 0 320 140" role="img" aria-label="Illustrative ${pct} percent seed germination at ${x} degrees Celsius"><rect x="42" y="42" width="236" height="32" rx="12" fill="#e5eef2" stroke="#087f72" stroke-width="2"/><rect x="44" y="44" width="${Math.max(6, barW)}" height="28" rx="10" fill="${x >= 40 ? "#c44153" : x <= 10 ? "#4a82b5" : "#087f72"}"/><text x="160" y="63" text-anchor="middle" fill="${barW > 115 ? "#fff" : "#25354c"}" font-size="13" font-weight="800">${pct}% germinated</text><text x="160" y="108" text-anchor="middle" fill="currentColor">${x >= 45 ? "Enzymes denatured (0%)" : x <= 5 ? "Too cold · low kinetic energy" : "Temperature " + x + " °C"} · illustrative</text></svg>`;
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
    `<p role="status" class="tiny muted">${a.length} / 30 readings recorded</p><svg viewBox="0 0 320 180" role="img" aria-label="Graph of illustrative percentage germination against temperature"><path d="M40 12V145H295" fill="none" stroke="currentColor"/><text x="168" y="172" text-anchor="middle" fill="currentColor" font-size="11">Temperature (°C)</text><text x="44" y="10" fill="currentColor" font-size="10">Germination (%)</text>${[0, 25, 50].map((x) => `<text x="${40 + x * 4.9}" y="158" text-anchor="middle" fill="currentColor" font-size="10">${x}</text>`).join("")}${[0, 50, 100].map((y) => `<text x="34" y="${145 - y * 1.25}" text-anchor="end" fill="currentColor" font-size="10">${y}</text>`).join("")}<polyline points="${sorted.map(([x, y]) => `${40 + x * 4.9},${145 - y * 1.25}`).join(" ")}" fill="none" stroke="#087f72" stroke-width="2"/>${sorted.map(([x, y]) => `<circle cx="${40 + x * 4.9}" cy="${145 - y * 1.25}" r="4" fill="#087f72"/>`).join("")}</svg><div class="table-scroll"><table><thead><tr><th>Temperature (°C)</th><th>Germination (%)</th></tr></thead><tbody>${a.map(([x, y]) => `<tr><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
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
  0: [
    "",
    "Fusion of two haploid gamete nuclei defines SEXUAL reproduction, not asexual reproduction.",
    "Transfer of pollen from anther to stigma is POLLINATION.",
    "Growth of a seed into a seedling is GERMINATION.",
  ],
  2: [
    "",
    "Transfer of pollen from anther to stigma is pollination — fertilisation happens later inside the ovule.",
    "Runners are a method of asexual reproduction with no gamete fusion.",
    "Water uptake into a seed starts germination, not fertilisation.",
  ],
  5: [
    "",
    "Gametes have HALF the diploid number (7), not the full number (14).",
    "A zygote is diploid (7 + 7 = 14), not haploid (7).",
    "Gametes never have double the body cell chromosome number.",
  ],
  24: [
    "",
    "Wind-pollinated pollen must be smooth and lightweight so it stays airborne; spiky/sticky pollen clings to insects.",
    "Insect-pollinated pollen is typically larger and sticky or spiky so it attaches to visiting bees.",
    "Pollen grains show dramatic structural adaptations matching their pollination vector.",
  ],
  31: [
    "",
    "Plants have no muscles; the pollen tube extends by tip growth and enzymatic digestion.",
    "Stomata are leaf pores for gas exchange, not style channels.",
    "Stomachs secrete HCl in animals; pollen tubes secrete digestive enzymes.",
  ],
  36: [
    "",
    "Light and CO₂ are needed for PHOTOSYNTHESIS once green leaves emerge, not for germination of dormant seeds.",
    "Wind and bees are pollination agents, not germination conditions.",
    "Boiling water and oil kill seeds and exclude oxygen.",
  ],
  47: [
    "",
    "Asexual reproduction produces zero genetic variation (clones), less than self-pollination.",
    "Cross-pollination produces the MOST genetic variation, not the least.",
    "Cross-pollination produces more genetic variation than self-pollination because two different parents contribute alleles.",
  ],
  59: [
    "",
    "Cross-pollination requires two DIFFERENT individual plants of the same species.",
    "Because pollen and ovule gametes still fuse, it is sexual reproduction, not asexual.",
    "Gametes from anther and ovule are still required for fertilisation.",
  ],
  61: [
    "",
    "Boiling water must be COOLED before adding seeds so heat does not kill them.",
    "Oil acts as an impermeable barrier keeping atmospheric O₂ OUT.",
    "Seeds need O₂ (not CO₂) for aerobic respiration during germination.",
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

// Two additional Chapter 14 quantitative inquiry models
const inquiryModels61 = {
  tube: {
    title: "Pollen tube growth model · time vs. length down style",
    variable: "Hours after pollination (h)",
    unit: "Illustrative pollen tube length (mm)",
    min: 0,
    max: 10,
    step: 2,
    start: 4,
    calc: (x) => +(x * 1.4).toFixed(1),
    explain:
      "After landing on a compatible stigma, the pollen tube secretes enzymes to digest down the style at a steady rate until reaching the micropyle of an ovule. Linear growth is an illustrative model; actual growth varies with species and temperature.",
    control: "Keep species, stigma sugar concentration and temperature constant.",
  },
  pollen: {
    title: "Pollen germination model · sucrose concentration vs. % germinated",
    variable: "Sucrose solution concentration (%)",
    unit: "Illustrative pollen grains germinating (%)",
    min: 0,
    max: 25,
    step: 5,
    start: 10,
    calc: (x) => Math.max(4, Math.round(86 * Math.exp(-Math.pow((x - 10) / 7.5, 2)))),
    explain:
      "Moderate sucrose mimics natural stigma secretions and stimulates pollen tube emergence. Very concentrated sucrose (20–25%) lowers external water potential, drawing water out of pollen grains by osmosis and reducing germination.",
    control: "Keep pollen species, batch freshness, temperature and incubation duration constant.",
  },
};
function inquiryMarkup61(k) {
  let m = inquiryModels61[k];
  return `<section class="card section inquiry61"><h2>${esc(m.title)}</h2><p>${esc(m.explain)}</p><label for="range61${k}">${esc(m.variable)} <strong id="val61${k}"></strong></label><input id="range61${k}" type="range" min="${m.min}" max="${m.max}" step="${m.step}" value="${m.start}" oninput="inquiryUpdate61('${k}')"><p id="out61${k}" role="status"></p><p class="tiny muted">This model saves 30 readings. Once full, you can replace the oldest reading or cancel.</p><div class="row"><button onclick="inquiryRecord61('${k}')">Record reading</button><button onclick="inquiryClear61('${k}')">Clear readings</button></div><div id="graph61${k}"></div><details><summary>Variables and evaluation</summary><p>Independent: ${esc(m.variable)}. Dependent: ${esc(m.unit)}. Controls: ${esc(m.control)}</p><p>Explain the trend, identify one limitation of this model, and suggest how real measurements could be obtained.</p></details></section>`;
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
function flowerLocations62() {
  const names = ["Anther", "Ovary", "Sepal"];
  return `<section class="recall-box" aria-labelledby="flTitle62">
  <h3 id="flTitle62">Locate three parts of a simple flower (Fig 14.6)</h3>
  <p>Match each numbered pointer to the floral structure.</p>
  <svg role="img" aria-labelledby="flTitle62 flDesc62" viewBox="0 0 370 232" style="width:100%;max-width:560px;height:auto;display:block;margin:auto;border-radius:12px;background:#ffffff;border:1px solid #d5e2ea">
   <desc id="flDesc62">In this simple flower cross-section, 1 points to the yellow pollen-bearing tip at the top of a stamen, 2 points to the swollen green central base holding white ovules, and 3 points to the outer green leaf-like sepal beneath the petal.</desc>
   <path d="M180 184V218H190V184Z" fill="#6ca848" stroke="#233720" stroke-width="2"/>
   <path d="M164 176Q126 184 96 174Q126 158 164 166Z" fill="#7ebd54" stroke="#233720" stroke-width="1.8"/>
   <path d="M206 176Q244 184 274 174Q244 158 206 166Z" fill="#7ebd54" stroke="#233720" stroke-width="1.8"/>
   <path d="M162 164C102 148 92 78 124 56C148 40 168 88 176 152Z" fill="#f2849e" stroke="#5c2133" stroke-width="2"/>
   <path d="M208 164C268 148 278 78 246 56C222 40 202 88 194 152Z" fill="#f2849e" stroke="#5c2133" stroke-width="2"/>
   <path d="M164 154Q144 120 134 90 M206 154Q226 120 236 90" fill="none" stroke="#c4b274" stroke-width="4"/>
   <ellipse cx="132" cy="84" rx="11" ry="7" transform="rotate(-20 132 84)" fill="#f2c438" stroke="#5c4310" stroke-width="1.6"/>
   <ellipse cx="238" cy="84" rx="11" ry="7" transform="rotate(20 238 84)" fill="#f2c438" stroke="#5c4310" stroke-width="1.6"/>
   <path d="M170 68Q185 78 200 68Q198 80 190 88V124C214 132 214 176 185 176C156 176 156 132 180 124V88Q172 80 170 68Z" fill="#84ba52" stroke="#233720" stroke-width="2"/>
   <circle cx="179" cy="148" r="6" fill="#fff" stroke="#3c6124"/><circle cx="191" cy="148" r="6" fill="#fff" stroke="#3c6124"/><circle cx="185" cy="160" r="6" fill="#fff" stroke="#3c6124"/>
   <g font-family="system-ui,sans-serif" fill="#18384a" font-size="13" text-anchor="middle">
    ${[
      [302, 68, 242, 84],
      [306, 150, 202, 152],
      [62, 188, 120, 174],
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
  <details><summary>Text description of the diagram</summary><p>1 points to the yellow anther at the top of the right stamen. 2 points to the swollen central ovary containing white ovules. 3 points to the outer green sepal below the left petal.</p></details>
  ${[1, 2, 3].map((i) => `<p><label>Point ${i} <select id="flChoice62${i}" onchange="document.getElementById('flFeedback62').textContent=''"><option value="">Choose a structure</option>${names.map((n) => `<option>${n}</option>`).join("")}</select></label></p>`).join("")}
  <button type="button" onclick="flowerCheck62()">Check structures</button>
  <p role="status" id="flFeedback62"></p>
 </section>`;
}
function flowerCheck62() {
  const answer = ["Anther", "Ovary", "Sepal"];
  const choices = answer.map((_, i) => document.getElementById("flChoice62" + (i + 1)).value);
  const f = document.getElementById("flFeedback62");
  if (choices.includes("")) {
    f.textContent = "Choose all three structures before checking.";
    return;
  }
  const missed = answer.map((a, i) => (choices[i] === a ? null : i + 1)).filter(Boolean);
  f.textContent = missed.length
    ? "Recheck " +
      (missed.length === 1 ? "point " : "points ") +
      missed.join(", ") +
      ". Look for the pollen-making anther, the ovule-holding ovary, and the outer green sepal."
    : "✓ All three correct. The anther (1) makes pollen grains, the ovary (2) holds ovules, and the sepal (3) protects the bud.";
}
function pollinationComparisons62() {
  return `<section class="recall-box"><h3>Compare reproduction &amp; pollination scenarios</h3>
 <p>Predict the outcome for each textbook scenario before opening the explanation.</p>
 <h4>1 · Seedless banana plantations vs. wild bananas</h4>
 <p>Why are breeders returning to wild seed-bearing banana plants to rescue commercial cultivars?</p>
 <details><summary>Compare your prediction</summary><p>Commercial banana suckers are asexual clones with zero genetic variation, so one fungal disease can wipe out entire plantations. Crossing wild bananas sexually produces genetic variation from which disease-resistant varieties can be bred.</p></details>
 <h4>2 · Closed violet flowers (Fig 14.19)</h4>
 <p>Why do some violets produce closed flowers that self-pollinate alongside open flowers?</p>
 <details><summary>Compare your prediction</summary><p>Open flowers allow cross-pollination for high genetic variation when insects visit; closed flowers guarantee seed production by self-pollination even if pollinators are scarce.</p></details>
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
  return JSON.stringify({ chapter: 14, version: 62, data: value, fonts: style });
}
function download62(text, name) {
  const file = new Blob([text], { type: name.endsWith(".json") ? "application/json" : "text/plain" });
  const url = URL.createObjectURL(file),
    a = document.createElement("a");
  a.href = url;
  a.download = "biolab-ch14-" + name;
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
      "Reset all Chapter 14 progress and recovery copies in this browser? Font preferences will be kept.",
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
      if (x.chapter !== 14 || ![42, 60, 61, 62].includes(x.version)) throw Error();
      prepared = prepare62(x.data);
      style = loadFonts62(x.fonts);
    } catch {
      alert("Invalid or incompatible Chapter 14 backup. Your progress was kept.");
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
