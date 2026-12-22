// One typography editor for the library and all versions of the chapter reader.
const BioLabType = (() => {
  "use strict";
  const library = document.body.classList.contains("library");
  const faces = {
    system: ["System", "system-ui, sans-serif"],
    atkinson: ["Atkinson Hyperlegible", '"Atkinson Hyperlegible", sans-serif'],
    inter: ["Inter", "Inter, sans-serif"],
    lexend: ["Lexend", "Lexend, sans-serif"],
    nunito: ["Nunito", "Nunito, sans-serif"],
    lora: ["Lora", "Lora, serif"],
    slab: ["Roboto Slab", '"Roboto Slab", serif'],
    source: ["Source Serif 4", '"Source Serif 4", serif'],
    jetbrains: ["JetBrains Mono", '"JetBrains Mono", monospace'],
    sans: ["Arial", "Arial, sans-serif"],
    serif: ["Georgia", "Georgia, serif"],
    mono: ["Monospace", "ui-monospace, monospace"],
  };

  // Each rule describes one kind of text. CSS selectors also match cards created
  // after navigation. Base sizes are kept responsive where the layout needs it.
  const styles = {};
  function role(id, group, label, sample, weight, rules) {
    styles[id] = { group, label, sample, weight, rules };
  }
  role("base", "", "Default for all text", "Every cell has a structure that helps it do its job.", 400, []);
  if (library) {
    role("title", "Cover", "Page title", "Biology chapters", 700, [["main h1", "clamp(30px, 5vw, 46px)"]]);
    role("chapter", "Cover", "Chapter names", "Characteristics & classification", 650, [
      ["nav .chapter-copy", "clamp(15px, 2vw, 17px)"],
    ]);
    role("meta", "Cover", "Chapter numbers & labels", "Chapter 01", 750, [["main small", 11]]);
    role("body", "Cover", "Introduction", "Choose a chapter to begin.", 400, [["main p", 16]]);
    role("progress", "Cover", "Progress percentages", "25%     50%     100%", 700, [[".percentage", 13]]);
  } else {
    role("title", "Pages", "Page titles", "Biology in focus", 750, [
      ["#app h1", "clamp(28px, 5vw, 46px)"],
      ["#app .hero h1", "clamp(32px, 5vw, 57px)"],
    ]);
    role("heading", "Pages", "Section headings", "Choose how to learn", 700, [
      [
        "#app h2:not(.question-card h2, .exam-card h2, #diagPrompt61, .hero-progress-heading h2, .card:has(.options) h2)",
        23,
      ],
      [
        "#app h3:not(.tile h3, .exam-card h3, .checkpoint h3, .lesson:has(.calc-feedback) h3, .lesson:has(input[id^=calc]) h3), #app .lesson summary",
        18,
      ],
    ]);
    role("card", "Pages", "Card & topic titles", "Interactive diagrams", 700, [
      ["#app .tile h3, #app .tile strong, #app .tile b, #app .index-button", 17],
    ]);
    role("body", "Pages", "General reading", "Plants respond to light and gravity.", 400, [
      [
        "#app > p:not(.tiny), #app .hero-progress-copy p, #app .hero > p, #app .card > p:not(.tiny, .formula, .sim-note, .exam-card p, .lesson p, .inquiry61 p), #app details.lesson > p",
        16,
      ],
    ]);
    role("meta", "Pages", "Small labels & hints", "Core · Study feed", 600, [
      ["#app .eyebrow", 11],
      ["#app .tiny:not(figcaption, .visual *, .feedback *), #app .topic-tag, #app .learning-credit", 12],
    ]);
    role("progress", "Pages", "Scores & progress", "Progress · 24 / 30", 700, [
      ["#app .stat strong", 22],
      ["#app .ring-number", 18],
      ["#app .score, #app .hero-progress-heading h2, #app .marks, #app .master-row", 15],
      ["#app .ring-title, #app .stat small", 12],
      ["#app .ring-detail, #app .hero-progress-note", 10],
    ]);
    role("lessonTitle", "Learn", "Lesson titles", "The structure of a cell", 700, [
      ["#app .question-card:has(.lesson-copy) h2, #app details.lesson h3", "clamp(21px, 3vw, 31px)"],
    ]);
    role("lesson", "Learn", "Lesson text", "Cells are the basic units of living organisms.", 400, [
      ["#app .lesson-copy, #app .lesson-copy p, #app details.lesson > p", 17],
    ]);
    role("check", "Learn", "Checkpoint questions", "Which statement is correct?", 700, [
      ["#app .checkpoint h3", 18],
    ]);
    role("tips", "Learn", "Exam tips", "Remember to include the units.", 500, [
      ["#app .exam-tip, #app .exam-tip p", 15],
    ]);
    role("question", "Practice", "Practice questions", "Which structure controls the cell?", 700, [
      [
        "#app .question-card:not(:has(.lesson-copy)) h2, #app .review h3, #app .recall-box h3, #app .recall-box h4",
        "clamp(21px, 3vw, 31px)",
      ],
    ]);
    role("choices", "Practice", "Answer choices", "A   The nucleus", 500, [
      [
        "#app .option, #app .options > button, #app .dragchip, #app .dropzone, #app .hotspotkeys button, #app .match, #app .match select, #app .order, #app .location62 li",
        "clamp(14px, 3vw, 16px)",
      ],
      ["#app .option .letter", 13],
    ]);
    role("input", "Practice", "Typed answers", "My answer goes here.", 400, [
      [
        "#app input:not([type=checkbox], [type=range], [type=radio]), #app textarea, #app [contenteditable=true]",
        16,
      ],
    ]);
    role("feedback", "Practice", "Answer explanations", "The nucleus contains genetic material.", 400, [
      [
        "#app .feedback, #app .feedback p:not(.answer), #app .calc-feedback, #app .quizrecap62 p, #app .review p",
        15,
      ],
    ]);
    role("answer", "Practice", "Correct answers", "Answer · Nucleus", 650, [
      ["#app .feedback .answer, #app .feedback > b, #app .answer", 15],
    ]);
    role(
      "exam",
      "Exam & calculations",
      "Exam and mock questions",
      "Describe one feature of a plant cell.",
      500,
      [
        ["#app .exam-card > h2, #app #diagPrompt61, #app .card:has(> .options) > h2", 21],
        ["#app .exam-card > h3", 19],
        ["#app .exam-card > p:not(.tiny)", 16],
      ],
    );
    role("mark", "Exam & calculations", "Marking points", "One mark for each correct description.", 400, [
      ["#app .markpoint, #app .markpoint span, #app .exam-card .worked-details summary", 15],
    ]);
    role("calc", "Exam & calculations", "Calculation questions", "Calculate the percentage change.", 500, [
      ["#app .lesson:has(input[id^=calc]) > h3, #app .lesson:has(.calc-feedback) > h3", 19],
      ["#app .lesson:has(input[id^=calc]) > p, #app .lesson:has(.calc-feedback) > p", 16],
    ]);
    role(
      "formula",
      "Exam & calculations",
      "Formulas & worked steps",
      "Magnification = image size ÷ actual size",
      500,
      [
        [
          "#app .formula, #app .worked-details p:not(.tiny), #app .worked-details li, #app .lesson .worked-details summary",
          16,
        ],
      ],
    );
    role("lab", "Explore", "Activity instructions", "Observe the changes and record your results.", 400, [
      [
        "#app .sim-lab p:not(.sim-caption), #app .inquiry61 p, #app .sim-control, #app .sim-note, #app .recall-box p",
        15,
      ],
    ]);
    role("caption", "Explore", "Figure captions & legends", "Figure 1 · Animal cell", 400, [
      ["#app figcaption, #app .visual .tiny, #app .sim-caption, #app .sim-legend, #app .sim-legend span", 12],
    ]);
    role("diagram", "Explore", "Diagram & graph labels", "Time (minutes)", 500, [
      ["#app svg text:not(.ring-number)", 13],
    ]);
    role("table", "Explore", "Tables & data", "Time     Distance     Rate", 400, [
      ["#app th, #app td, #app caption", 14],
    ]);
    role("button", "Interface", "Action buttons", "Check answer", 600, [
      [
        "#app button:not(.option, .options button, .dragchip, .dropzone, .hotspotkeys button, .tile, .index-button, .small), #app select:not(.match select)",
        15,
      ],
      ["#app button.small:not(.option, .hotspotkeys button), #app .confidence button", 13],
    ]);
    role("nav", "Interface", "Bottom navigation", "Home    Practice    Learn", 500, [
      [".footer-nav button", "clamp(10px, 2.7vw, 13px)"],
    ]);
  }
  role(
    "header",
    "Interface",
    "Header & chapter label",
    "BioLab    IGCSE Biology",
    700,
    library
      ? [
          [".library-brand strong", 27],
          ["header > span", 14],
        ]
      : [
          ["header .brand-copy", "clamp(17px, 3vw, 22px)"],
          ["header .brand-copy small", "clamp(8px, 1.5vw, 10px)"],
        ],
  );
  if (!library)
    role("toolbar", "Interface", "Top bar controls & XP", "100 XP    Home", 550, [
      ["header .xp, header button.small:not(.gear), #saveBadge", "clamp(10px, 2.5vw, 13px)"],
    ]);
  role("credit", "Interface", "Dr King Wunna badge", "Dr King Wunna", 700, [["#dr-king-wunna-badge", 11]]);
  role("settings", "Interface", "Settings & dialogs", "Reading preferences", 500, [
    ["dialog h2", 21],
    ["dialog h3", 16],
    [
      "dialog :is(label, button, input, select, summary, .sync-preference, p):not(.font-scope, #fontControls p, .tiny)",
      14,
    ],
    ["dialog .font-scope, dialog .tiny, dialog .type-label, dialog .type-value", 12],
  ]);

  const defaults = Object.freeze({ family: "system", reading: 1, question: 1, choices: 1, leading: 1.55 });
  const isFace = (name) => typeof name === "string" && Object.hasOwn(faces, name);
  const valid = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
  function normalize(raw) {
    const clean = { ...defaults, styles: {} };
    if (!raw || typeof raw !== "object") return clean;
    if (isFace(raw.family)) clean.family = raw.family;
    if (raw.styles && typeof raw.styles === "object") {
      for (const id of Object.keys(styles)) {
        const src = raw.styles[id];
        if (!src || typeof src !== "object") continue;
        const out = {};
        if (isFace(src.family)) out.family = src.family;
        if (valid(src.size, 0.8, 1.6)) out.size = src.size;
        if (valid(src.weight, 400, 800)) out.weight = src.weight;
        if (valid(src.leading, 1.1, 2.2)) out.leading = src.leading;
        if (Object.keys(out).length) clean.styles[id] = out;
      }
    } else {
      // Migrate the four older sliders without tying the new controls together.
      const oldGroups = {
        reading: ["body", "lesson", "tips", "mark", "input", "feedback", "lab", "answer"],
        question: ["title", "question", "lessonTitle", "check"],
        choices: ["choices"],
      };
      for (const [name, ids] of Object.entries(oldGroups)) {
        if (valid(raw[name], 0.8, 1.6) && raw[name] !== 1)
          for (const id of ids) if (styles[id]) clean.styles[id] = { size: raw[name] };
      }
      if (valid(raw.leading, 1.2, 2) && raw.leading !== 1.55) clean.styles.base = { leading: raw.leading };
    }
    clean.reading = clean.styles.lesson?.size ?? 1;
    clean.question = clean.styles.question?.size ?? 1;
    clean.choices = clean.styles.choices?.size ?? 1;
    clean.leading = clean.styles.base?.leading ?? 1.55;
    return clean;
  }

  const sheet = document.createElement("style");
  sheet.id = "reading-styles";
  document.head.append(sheet);
  function apply(raw) {
    const state = normalize(raw);
    const base = state.styles.base || {};
    const root = document.documentElement;
    root.style.setProperty("--family", faces[state.family][1]);
    root.style.setProperty("--leading", state.leading);
    root.classList.toggle("large-nav", (state.styles.nav?.size ?? base.size ?? 1) > 1.05);
    root.classList.toggle(
      "large-header",
      Math.max(state.styles.header?.size ?? base.size ?? 1, state.styles.toolbar?.size ?? base.size ?? 1) >
        1.1,
    );
    let css = "";
    for (const [id, s] of Object.entries(styles)) {
      // Diagrams use fixed coordinates. Change their label geometry only when explicitly selected.
      const choice = id === "diagram" ? { ...state.styles[id] } : { ...base, ...state.styles[id] };
      const family = choice.family || state.family;
      const face =
        family !== "system" || choice.family || (library && (id === "progress" || id === "meta"))
          ? "font-family:" + faces[family][1] + "!important;"
          : "";
      const weight = choice.weight ? "font-weight:" + choice.weight + "!important;" : "";
      const line = choice.leading ? "line-height:" + choice.leading + "!important;" : "";
      for (const [selector, unit] of s.rules) {
        const size = choice.size
          ? "font-size:calc(" +
            (typeof unit === "number" ? unit + "px" : unit) +
            " * " +
            choice.size +
            ")!important;"
          : "";
        if (face || weight || line || size) css += selector + "{" + face + weight + line + size + "}\n";
      }
    }
    sheet.textContent = css;
    return state;
  }

  const panel = document.getElementById("fontControls");
  let current,
    saveKey,
    onUpdate,
    selected = "base";
  const byId = (id) => document.getElementById("type-" + id);
  const showMessage = (msg) => {
    byId("message").textContent = msg;
  };
  function save(state, message = "") {
    current = apply(state);
    onUpdate(current);
    try {
      localStorage.setItem(saveKey, JSON.stringify(current));
      showMessage(message);
    } catch {
      showMessage("Storage is unavailable. Changes apply until this page closes.");
    }
  }
  function options(items) {
    return items.map(([key, text]) => '<option value="' + key + '">' + text + "</option>").join("");
  }
  function initEditor() {
    const sections = new Map();
    for (const [key, style] of Object.entries(styles)) {
      if (!sections.has(style.group)) sections.set(style.group, []);
      sections.get(style.group).push([key, style.label]);
    }
    let groups = "";
    for (const [name, entries] of sections) {
      groups += name
        ? '<optgroup label="' + name + '">' + options(entries) + "</optgroup>"
        : options(entries);
    }
    panel.innerHTML =
      '<div class="type-heading"><label for="type-target">Text type</label><button type="button" id="type-clear">Reset this type</button></div>' +
      '<select id="type-target">' +
      groups +
      "</select>" +
      '<div class="type-sample"><span class="type-label">Preview</span><div id="type-sample"></div></div>' +
      '<div class="type-face-row"><label>Font family<select id="type-family"></select></label>' +
      '<label>Weight<select id="type-weight">' +
      options([
        ["", "Default"],
        [400, "Regular"],
        [500, "Medium"],
        [600, "Semibold"],
        [700, "Bold"],
        [800, "Extra bold"],
      ]) +
      "</select></label></div>" +
      '<label class="type-range" for="type-size">Font size<output class="type-value" id="type-size-out" for="type-size"></output>' +
      '<input type="range" min="80" max="160" step="5" aria-label="Font size" id="type-size"></label>' +
      '<label class="type-range" for="type-leading">Line spacing<output class="type-value" id="type-leading-out" for="type-leading"></output>' +
      '<input type="range" min="1.1" max="2.2" step="0.05" aria-label="Line spacing" id="type-leading"></label>' +
      (library ? "" : '<button type="button" id="type-copy">Apply fonts to all chapters</button>') +
      '<div role="status" id="type-message"></div>';
    byId("target").addEventListener("change", (event) => {
      selected = event.target.value;
      showMessage("");
      render();
    });
    for (const prop of ["family", "weight", "size", "leading"]) {
      const el = byId(prop);
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        const value = el.value;
        const chosen = (current.styles[selected] ||= {});
        if (selected === "base" && prop === "family") current.family = value;
        else if (value === "") delete chosen[prop];
        else chosen[prop] = prop === "family" ? value : Number(value) / (prop === "size" ? 100 : 1);
        save(current);
        preview();
      });
    }
    byId("clear").addEventListener("click", () => {
      delete current.styles[selected];
      if (selected === "base") current.family = "system";
      save(current);
      render();
    });
    byId("copy")?.addEventListener("click", () => {
      if (
        !confirm(
          "Use these font settings in all 20 chapters? This replaces their font preferences and keeps study progress unchanged.",
        )
      )
        return;
      try {
        const raw = JSON.stringify(current);
        for (let n = 1; n <= 20; n++) {
          const version = n === 11 || n === 13 ? "v4" : n <= 6 || n === 12 ? "v42" : "v62";
          localStorage.setItem("biolab.ch" + n + "." + version + ".fonts", raw);
        }
        showMessage("Fonts saved for all 20 chapters.");
      } catch {
        showMessage("The browser couldn’t save every chapter’s preferences.");
      }
    });
  }
  function preview() {
    const s = styles[selected];
    const value =
      selected === "diagram"
        ? current.styles[selected] || {}
        : { ...current.styles.base, ...current.styles[selected] };
    const sample = byId("sample");
    sample.textContent = s.sample;
    sample.style.fontFamily = faces[value.family || current.family][1];
    sample.style.fontSize = 18 * (value.size ?? 1) + "px";
    sample.style.fontWeight = value.weight || s.weight;
    sample.style.lineHeight = value.leading || 1.55;
    for (const name of ["size", "leading"]) {
      const el = byId(name);
      const label = name === "size" ? el.value + "%" : Number(el.value).toFixed(2);
      byId(name + "-out").textContent = label;
      el.setAttribute("aria-valuetext", label);
      el.style.setProperty("--fill", ((el.valueAsNumber - el.min) / (el.max - el.min)) * 100 + "%");
    }
    byId("clear").disabled =
      !current.styles[selected] && (selected !== "base" || current.family === "system");
  }
  function render() {
    const own = current.styles[selected] || {};
    const value = selected === "diagram" ? own : { ...current.styles.base, ...own };
    byId("target").value = selected;
    const items = Object.entries(faces).map(([id, face]) => [id, face[0]]);
    if (selected !== "base") items.unshift(["", "Default · " + faces[current.family][0]]);
    byId("family").innerHTML = options(items);
    byId("family").value = selected === "base" ? current.family : own.family || "";
    byId("weight").value = own.weight || "";
    byId("size").value = Math.round((value.size ?? 1) * 100);
    byId("leading").value = value.leading || 1.55;
    preview();
  }
  function edit(state, key, update) {
    if (!byId("target")) initEditor();
    current = normalize(state);
    saveKey = key;
    onUpdate = update;
    showMessage("");
    render();
  }
  function reset() {
    selected = "base";
    save(defaults);
    render();
  }
  if (library) {
    const key = "biolab.library.fonts";
    const dialog = document.getElementById("settings");
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {}
    let prefs = apply(saved);
    document.getElementById("library-type").addEventListener("click", () => {
      edit(prefs, key, (next) => {
        prefs = next;
      });
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    dialog
      .querySelectorAll('[data-action="closeSettings"]')
      .forEach((b) => b.addEventListener("click", () => dialog.close()));
    dialog.querySelector('[data-action="resetFonts"]').addEventListener("click", reset);
    dialog.addEventListener("toggle", () => {
      (dialog.open ? dialog : document.body).append(document.getElementById("dr-king-wunna-badge"));
    });
  }
  return { defaults, normalize, apply, edit, reset };
})();
