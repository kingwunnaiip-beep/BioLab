(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const paths = {
    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    users:
      "M15 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3.5a4 4 0 0 1 0 7.5M22 20v-2a4 4 0 0 0-4-4",
    book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
    graph: "M3 3v18h18M7 16v-4m5 4V6m5 10V9",
    notice: "M3 10v4l13 5V5L3 10Zm3 6 2 5h3l-2-4M20 9a5 5 0 0 1 0 6",
    settings:
      "M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
    logout: "M10 3H4v18h6m-1-9h13m-5-5 5 5-5 5",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
    eye: "M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    arrow: "M4 12h16M14 6l6 6-6 6",
    external: "M14 3h7v7m0-7L10 14M9 5H4v15h15v-5",
    refresh: "M21 10a9 9 0 1 0-1 7m1-13v6h-6",
    menu: "M3 6h18M3 12h18M3 18h18",
    plus: "M12 4v16M4 12h16",
    close: "M6 6l12 12M6 18 18 6",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
    edit: "m4 15 12-12 5 5L9 20l-6 1zM14 5l5 5",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    check: "M4 12l5 5L20 6",
    right: "M9 5l7 7-7 7",
    copy: "M8 8h12v13H8zM16 5V3H4v13h1",
    target: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1",
    file: "M6 3h9l4 4v14H5V3zM14 3v6h5M9 13h6M9 17h4",
  };
  const icon = (k) =>
    `<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
  const pages = {
    overview: ["Overview", "grid"],
    students: ["Students", "users"],
    chapters: ["Chapters", "book"],
    reports: ["Reports", "graph"],
    notice: ["Class notice", "notice"],
  };
  const shell = $("#shell"),
    login = $("#signin"),
    content = $("#content"),
    modal = $("#modal");
  $$("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  $("#menu").innerHTML = Object.entries(pages)
    .map(([id, [name, i]]) => `<a href="#${id}">${icon(i)}${name}</a>`)
    .join("");
  let state,
    page,
    timer,
    epoch = 0,
    activeFilter = "",
    group = "",
    query = "",
    chapterFilter = "";
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "—");
  const pretty = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : "No reports yet";
  const student = (id) => state.students.find((s) => s.id === Number(id));
  const chapter = (id) => state.chapters.find((c) => c.id === Number(id));
  const visible = () => state.chapters.filter((c) => c.visible);
  const sum = (arr, k) => arr.reduce((a, s) => a + s[k], 0);
  const initial = (name) =>
    esc(
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => Array.from(s)[0])
        .join("")
        .toUpperCase(),
    );
  const two = (n) => String(n).padStart(2, "0");
  const route = () => location.hash.slice(1) || "overview";
  function toast(msg) {
    clearTimeout(timer);
    $("#toast").textContent = msg;
    $("#toast").hidden = false;
    timer = setTimeout(() => ($("#toast").hidden = true), 4000);
  }
  const logoutSignal = "biolab.admin.logout";
  function signOut(broadcast = false) {
    epoch++;
    state = null;
    modal.close();
    modal.replaceChildren();
    content.replaceChildren();
    shell.hidden = true;
    login.hidden = false;
    $("#signin-form").reset();
    $(".error", login).textContent = "";
    $("input[name=password]", login).type = "password";
    $("[data-action=show-password]", login).setAttribute("aria-label", "Show password");
    filtersReset();
    if (broadcast)
      try {
        localStorage.setItem(logoutSignal, String(Date.now()));
      } catch {}
    $("#toast").hidden = true;
    document.title = "Admin sign in · BioLab";
    menu(false);
  }
  async function api(path, body) {
    const res = await fetch("/api/admin/" + path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      mode: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const value = await res.json();
    if (!res.ok) {
      if (res.status === 401 && path !== "login" && path !== "password") signOut();
      throw new Error(value.error || "Could not complete that action.");
    }
    return value;
  }
  function menu(show) {
    shell.classList.toggle("show-menu", show);
    $(".menu-toggle").setAttribute("aria-expanded", String(show));
  }
  async function refresh() {
    const id = ++epoch;
    const data = await api("dashboard");
    if (id !== epoch) return;
    state = data;
    login.hidden = true;
    shell.hidden = false;
    render();
  }
  function stats(s, chapters = visible()) {
    const list = s.progress.filter((p) => chapters.some((c) => c.id === p.chapter));
    const attempted = sum(list, "attempted"),
      correct = sum(list, "correct"),
      total = sum(chapters, "total");
    return {
      attempted,
      correct,
      total,
      lessons: sum(list, "lessons"),
      xp: sum(list, "xp"),
      accuracy: pct(correct, attempted),
      completion: pct(attempted, total),
      updated: list
        .map((p) => p.updated)
        .sort()
        .pop(),
    };
  }
  function title(name, desc, buttons = "") {
    return `<div class="heading"><div><h1>${name}</h1><p>${desc}</p></div><div class="buttons">${buttons}</div></div>`;
  }
  const addButton = `<button data-action="add" class="primary">${icon("plus")}Add student</button>`;
  const exportButton = `<button class="primary" data-action="export">${icon("download")}Export CSV</button>`;
  function metric(label, value, hint, i, tone = "mint") {
    return `<article class="metric"><div class="metric-name"><span class="chip ${tone}">${icon(i)}</span>${label}</div><div class="number">${value}</div><div class="sub">${hint}</div></article>`;
  }
  function bar(a, b) {
    return `<div class="bar"><progress value="${a}" max="${b || 1}" aria-label="Practice progress"></progress><span>${pct(a, b)}</span></div>`;
  }
  function overview() {
    const active = state.students.filter((s) => s.active),
      list = visible(),
      roll = active.map((s) => stats(s, list));
    const tried = sum(roll, "attempted"),
      completed = sum(roll, "correct");
    const total = sum(state.chapters, "total"),
      published = sum(list, "total");
    const recent = active
      .filter((s) => stats(s).updated)
      .sort((a, b) => stats(b).updated.localeCompare(stats(a).updated))
      .slice(0, 5);
    const rows = recent.length ? recent : active.slice(-5);
    const bars = state.chapters
      .map((c) => {
        const scores = active.map((s) => s.progress.find((p) => p.chapter === c.id)?.attempted || 0);
        const count = scores.reduce((a, b) => a + b, 0),
          max = c.total * active.length;
        const percent = max ? (count / max) * 100 : 0;
        const label = `${c.id}. ${c.title} · ${c.visible ? pct(count, max) + " completion" : "Hidden"}`;
        return `<button class="chart-bar ${!c.visible ? "unpublished" : ""}" title="${esc(label)}" aria-label="${esc(label)}" data-action="chart" data-id="${c.id}"><span><i style="height:${percent}%;min-height:${count ? 3 : 0}px"></i></span><small>${c.id}</small></button>`;
      })
      .join("");
    return (
      title("Class overview", "A snapshot of your IGCSE Biology classroom.", addButton) +
      `<div class="metrics">
 ${metric("Students", fmt(active.length), state.students.length - active.length + " inactive accounts", "users")}
 ${metric("Published chapters", list.length + "<small> / " + state.chapters.length + "</small>", fmt(published) + " practice questions", "book", "blue")}
 ${metric("Questions attempted", fmt(tried), "Across active students", "file", "amber")}
 ${metric("Accuracy", pct(completed, tried), fmt(completed) + " correct answers", "target", "purple")}
 </div>
 <div class="overview-panels"><article class="panel chart-panel"><div class="panel-head"><div><h2>Chapter completion</h2><p>Average share of questions attempted</p></div><a href="#reports">Reports ${icon("right")}</a></div>
 <div class="plot"><div class="axis"><span>100%</span><span>50%</span><span>0%</span></div><div class="chart">${bars}</div></div>
 <div class="chart-foot"><span><i class="dot"></i>Completion by chapter</span><small>${tried ? "Select a chapter to view its report." : "Waiting for student activity"}</small></div></article>
 <article class="panel library-panel"><div class="panel-head"><h2>Study library</h2>${icon("book")}</div>
 <div class="course-art"><div><strong>IGCSE<br>Biology</strong><small>${state.chapters.length} chapters</small></div></div>
 <div class="counts"><div><b>${fmt(total)}</b>Questions</div><div><b>${fmt(sum(state.chapters, "lessons"))}</b>Lessons</div><div><b>${fmt(sum(state.chapters, "exams"))}</b>Exam items</div></div>
 <a href="#chapters">Manage chapters ${icon("arrow")}</a></article></div>
 <article class="panel table-panel"><div class="panel-head"><h2>${recent.length ? "Recent activity" : "Students"}</h2><a href="#students">View all ${icon("right")}</a></div>
 ${rows.length ? studentRows(rows) : empty("users", state.students.length ? "No active students" : "Add your first student", "Student reports appear here after they sign in and start studying.", state.students.length ? "" : '<button data-action="add">Add student</button>')}</article>`
    );
  }
  function empty(i, label, body, action = "") {
    return `<div class="empty"><span class="chip">${icon(i)}</span><div><h3>${label}</h3><p>${body}</p></div>${action}</div>`;
  }
  function person(s) {
    return `<button class="person" data-action="detail" data-id="${s.id}"><span class="avatar">${initial(s.name)}</span><span>${esc(s.name)}<small>${esc(s.login)}</small></span></button>`;
  }
  function table(headers, rows) {
    return `<div class="table-scroll"><table><thead><tr>${headers.map((v) => "<th>" + v + "</th>").join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function studentRows(list) {
    return table(
      ["Student", "Group", "Completion", "Accuracy", "Last report", "Status", ""],
      list
        .map((s) => {
          const x = stats(s);
          return `<tr><td>${person(s)}</td><td>${esc(s.group) || "—"}</td><td>${bar(x.attempted, x.total)}</td><td>${x.accuracy}</td><td>${pretty(x.updated)}</td><td>${pill(s.active, "Active", "Disabled")}</td><td><button class="icon-btn" data-action="detail" data-id="${s.id}" aria-label="View ${esc(s.name)}">${icon("right")}</button></td></tr>`;
        })
        .join(""),
    );
  }
  function pill(on, yes, no) {
    return `<span class="pill ${on ? "" : "off"}">${on ? yes : no}</span>`;
  }
  function opts(values, current) {
    return values
      .map(
        ([key, label]) =>
          `<option value="${esc(key)}" ${String(current) === String(key) ? "selected" : ""}>${esc(label)}</option>`,
      )
      .join("");
  }
  function controls() {
    const groups = Array.from(new Set(state.students.map((s) => s.group).filter(Boolean))).sort();
    const isCh = page === "chapters";
    const groupSelect = `<select aria-label="Group" id="group">${opts([["", "All groups"], ...groups.map((x) => [x, x])], group)}</select>`;
    return `<div class="filters"><label class="search">${icon("search")}<input type="search" id="search" value="${esc(query)}" placeholder="Search ${isCh ? "chapters" : "students"}" aria-label="Search"></label>
 ${isCh ? "" : groupSelect}
 ${
   page === "reports"
     ? `<select id="chapter-filter" aria-label="Chapter">${opts([["", "Published chapters"], ...state.chapters.map((c) => [c.id, two(c.id) + " · " + c.title])], chapterFilter)}</select>`
     : `<select id="active-filter" aria-label="Status">${opts(
         [
           ["", "All statuses"],
           ["yes", isCh ? "Published" : "Active"],
           ["no", isCh ? "Hidden" : "Disabled"],
         ],
         activeFilter,
       )}</select>`
 }
 </div>`;
  }
  function filtered() {
    const term = query.trim().toLowerCase();
    if (page === "chapters")
      return state.chapters.filter(
        (c) =>
          (!activeFilter || c.visible === (activeFilter === "yes")) &&
          (two(c.id) + " " + c.title).toLowerCase().includes(term),
      );
    return state.students.filter(
      (s) =>
        (!activeFilter || s.active === (activeFilter === "yes")) &&
        (!group || s.group === group) &&
        [s.name, s.login, s.group].some((v) => v.toLowerCase().includes(term)),
    );
  }
  function listing() {
    const list = filtered();
    if (!list.length)
      return empty(
        page === "chapters" ? "book" : "users",
        state.students.length || page === "chapters" ? "No matches" : "No students yet",
        state.students.length || page === "chapters"
          ? "Try a different search or filter."
          : "Create a student account to start tracking progress.",
      );
    if (page === "students") return studentRows(list);
    if (page === "chapters")
      return `<div class="chapter-list">${list.map((c) => `<div class="chapter-row"><span class="chip"><img src="${esc(c.icon)}" width="24" height="24" alt=""></span><div class="grow"><small>Chapter ${two(c.id)}</small><h3>${esc(c.title)}</h3><p>${c.total} questions · ${c.lessons} lessons · ${c.exams} exam items</p></div>${pill(c.visible, "Published", "Hidden")}<div class="tools">${c.visible ? `<a class="icon-btn" href="/html/chapter${c.id}.html" target="_blank" rel="noopener" aria-label="Open chapter ${c.id}" title="Open chapter">${icon("external")}</a>` : ""}<button class="icon-btn" data-action="chapter" data-id="${c.id}" aria-label="Edit chapter ${c.id}" title="Edit chapter">${icon("edit")}</button></div></div>`).join("")}</div>`;
    const ch = chapterFilter ? [chapter(chapterFilter)] : visible();
    return table(
      ["Student", "Group", "Attempted", "Completion", "Correct", "Accuracy", "Lessons", "XP"],
      list
        .map((s) => {
          const x = stats(s, ch);
          return `<tr><td>${person(s)}</td><td>${esc(s.group) || "—"}</td><td>${x.attempted} / ${x.total}</td><td>${bar(x.attempted, x.total)}</td><td>${x.correct}</td><td>${x.accuracy}</td><td>${x.lessons}</td><td>${x.xp}</td></tr>`;
        })
        .join(""),
    );
  }
  function render() {
    if (!state) return;
    page = route();
    if (!Object.hasOwn(pages, page) && page !== "settings") page = "overview";
    const label = pages[page]?.[0] || "Settings";
    document.title = label + " · BioLab Admin";
    $$("#rail nav a").forEach((a) => {
      if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (page === "overview") content.innerHTML = overview();
    else if (page === "settings")
      content.innerHTML =
        title("Settings", "Manage administrator access.") +
        `<form id="password-form" class="panel editor"><h2>Change password</h2><p>Changing your password ends all admin sessions.</p>
 <label>Current password<input name="current" type="password" autocomplete="current-password" required maxlength="256"></label>
 <label>New password<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="256" required></label>
 <label>Confirm new password<input name="repeat" type="password" autocomplete="new-password" required maxlength="256"></label><div class="error" role="alert"></div><button class="primary">Change password</button></form>`;
    else if (page === "notice")
      content.innerHTML =
        title("Class notice", "Post a message on the study library cover page.") +
        `<form id="notice-form" class="panel editor"><h2>Library announcement</h2><p>Visible to everyone who opens this library, including guests. Keep student details private.</p><label>Message<textarea name="text" placeholder="Write a message for your class…" rows="6" maxlength="1000">${esc(state.notice)}</textarea></label><div class="error" role="alert"></div><div class="buttons"><button class="primary">Publish notice</button>${state.notice ? '<button data-action="clear-notice" type="button">Remove notice</button>' : ""}</div></form>`;
    else {
      const info = {
        students: ["Create logins and review individual practice results.", addButton],
        chapters: ["Manage chapter names and availability in the study library.", ""],
        reports: ["Compare student totals for published chapters or select a single chapter.", exportButton],
      }[page];
      content.innerHTML =
        title(label, ...info) +
        `<article class="panel table-panel">${controls()}<div id="results">${listing()}</div></article>` +
        (page === "reports"
          ? '<p class="footnote">Each question counts once. Accuracy uses the latest recorded answer. These are student-reported practice totals.</p>'
          : "");
    }
  }
  function filtersReset() {
    query = "";
    activeFilter = "";
    chapterFilter = "";
    group = "";
  }
  function redraw() {
    if ($("#results")) $("#results").innerHTML = listing();
  }

  function show(title, inner, large = false) {
    modal.classList.toggle("wide", large);
    modal.innerHTML = `<div class="panel-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-btn" data-action="close" aria-label="Close">${icon("close")}</button></div><div class="modal-body">${inner}</div>`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    const field = $("form input:not(:disabled)", modal);
    if (field) field.focus();
  }
  function formHTML(id, body, action, item = "") {
    return `<form id="${id}" data-id="${item}">${body}<div class="error" role="alert"></div><div class="form-actions"><button type="button" data-action="close">Cancel</button><button class="primary">${action}</button></div></form>`;
  }
  function editStudent(s) {
    show(
      s ? "Edit student" : "Add student",
      formHTML(
        "student-form",
        `
 <label>Student name<input name="name" maxlength="100" required value="${esc(s?.name)}" autocomplete="off"></label>
 <label>Student ID<input name="login" required maxlength="40" pattern="[A-Za-z0-9_.\\-]+" value="${esc(s?.login)}" ${s ? "disabled" : ""} autocomplete="off"></label>
 <label>Group <span>(optional)</span><input name="group" maxlength="80" placeholder="e.g. Year 10" value="${esc(s?.group)}"></label>
 <p>${s ? "The student ID remains the same." : "BioLab will generate a private sign-in code. Give it only to this student."}</p>`,
        s ? "Save changes" : "Create student",
        s?.id,
      ),
    );
  }
  function editChapter(c) {
    show(
      "Chapter " + two(c.id),
      formHTML(
        "chapter-form",
        `<label>Library title<input name="title" required maxlength="120" value="${esc(c.title)}"></label>
 <label class="check"><input type="checkbox" name="visible" ${c.visible ? "checked" : ""}>Published in the study library</label>
 <p>Hidden chapters are unavailable to new visitors on this server. Existing progress is retained. The lesson content stays unchanged.</p>`,
        "Save changes",
        c.id,
      ),
    );
  }
  function showCode(id, code) {
    show(
      "Student access code",
      `<p>This code is shown once. Share it privately with the student.</p>
 <div class="secret"><small>Student ID</small><strong id="new-id">${esc(id)}</strong>
 <small>Access code</small><code id="new-code">${esc(code)}</code></div>
 <div class="form-actions"><button data-action="copy">${icon("copy")}Copy details</button><button class="primary" data-action="close">Done</button></div>`,
    );
  }
  function detail(s) {
    const x = stats(s);
    show(
      s.name,
      `<div class="identity"><span>${esc(s.login)} · ${esc(s.group) || "No group"}</span>${pill(s.active, "Active", "Disabled")}</div>
 <div class="buttons"><button data-action="edit" data-id="${s.id}">${icon("edit")}Edit</button>
 <button data-action="rotate" data-id="${s.id}">Reset code</button>
 <button class="${s.active ? "danger" : ""}" data-action="toggle" data-id="${s.id}">${s.active ? "Disable" : "Enable"} account</button></div>
 <div class="summary"><div>Completion<b>${x.completion}</b></div><div>Accuracy<b>${x.accuracy}</b></div><div>Lessons<b>${x.lessons}</b></div><div>XP<b>${x.xp}</b></div></div>
 <p>Summary for published chapters · ${x.updated ? "Last report " + pretty(x.updated) : "No reports yet"}</p>
 <div class="panel-head subhead"><h3>Chapter breakdown</h3><button data-action="individual" data-id="${s.id}">${icon("download")}CSV</button></div>
 ${table(
   ["Chapter", "Completion", "Correct", "Lessons"],
   state.chapters
     .map((c) => {
       const item = stats(s, [c]);
       return `<tr><td>${two(c.id)} · ${esc(c.title)}${c.visible ? "" : " (hidden)"}</td><td>${bar(item.attempted, item.total)}</td><td>${item.correct}/${item.attempted}</td><td>${item.lessons}/${c.lessons}</td></tr>`;
     })
     .join(""),
 )}`,
      true,
    );
  }
  function csv(list, chapters) {
    if (!list.length || !chapters.length) return toast("There are no matching records to export.");
    const rows = [
      [
        "Student ID",
        "Name",
        "Group",
        "Account",
        "Chapter",
        "Title",
        "Published",
        "Questions",
        "Attempted",
        "Correct",
        "Completion",
        "Accuracy",
        "Lessons",
        "XP",
        "Last report (UTC)",
      ],
    ];
    for (const s of list)
      for (const c of chapters) {
        const v = stats(s, [c]);
        rows.push([
          s.login,
          s.name,
          s.group,
          s.active ? "Active" : "Disabled",
          c.id,
          c.title,
          c.visible ? "Yes" : "No",
          c.total,
          v.attempted,
          v.correct,
          v.completion,
          v.accuracy,
          v.lessons,
          v.xp,
          v.updated || "",
        ]);
      }
    const quote = (v) => {
      let t = String(v);
      if (/^[\s\x00-\x1F]*[=+@-]/.test(t)) t = "'" + t;
      return '"' + t.replaceAll('"', '""') + '"';
    };
    const url = URL.createObjectURL(
      new Blob(["\ufeff", rows.map((row) => row.map(quote).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "BioLab-progress-" + new Date().toISOString().slice(0, 10) + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function mutate(path, data, message) {
    const result = await api(path, data);
    modal.close();
    await refresh();
    if (message) toast(message);
    return result;
  }
  async function handle(button) {
    const action = button.dataset.action,
      id = Number(button.dataset.id);
    switch (action) {
      case "show-password": {
        const input = $("input[name=password]", login);
        input.type = input.type === "password" ? "text" : "password";
        button.setAttribute("aria-label", input.type === "text" ? "Hide password" : "Show password");
        return;
      }
      case "toggle-menu":
        return menu(!shell.classList.contains("show-menu"));
      case "refresh":
        await refresh();
        return toast("Dashboard updated");
      case "logout":
        await api("logout", {});
        signOut(true);
        return;
      case "close":
        modal.close();
        return;
      case "add":
        return editStudent();
      case "edit":
        return editStudent(student(id));
      case "chapter":
        return editChapter(chapter(id));
      case "detail":
        return detail(student(id));
      case "chart":
        filtersReset();
        chapterFilter = String(id);
        location.hash = "reports";
        return;
      case "individual":
        return csv([student(id)], state.chapters);
      case "export":
        return csv(filtered(), chapterFilter ? [chapter(chapterFilter)] : visible());
      case "copy": {
        const note =
          "Student ID: " + $("#new-id").textContent + "\nAccess code: " + $("#new-code").textContent;
        try {
          await navigator.clipboard.writeText(note);
          button.textContent = "Copied";
        } catch {
          window.getSelection().selectAllChildren($(".secret", modal));
          button.textContent = "Select and copy";
        }
        return;
      }
      case "toggle": {
        const s = student(id);
        if (
          s.active &&
          !confirm("Disable " + s.name + " and end their active sessions? Saved results will remain.")
        )
          return;
        return mutate(
          "students/" + id,
          { active: !s.active },
          s.active ? "Account disabled" : "Account enabled",
        );
      }
      case "rotate": {
        const s = student(id);
        if (!confirm("Replace the code for " + s.name + "? The previous code will stop working.")) return;
        const result = await mutate("students/" + id, { resetCode: true });
        return showCode(s.login, result.code);
      }
      case "clear-notice":
        if (confirm("Remove the current notice from the study library?"))
          await mutate("notice", { text: "" }, "Notice removed");
        return;
    }
  }
  document.addEventListener("click", async (e) => {
    const a = e.target.closest("a");
    if (a) {
      menu(false);
      if (a.hash) filtersReset();
    }
    const button = e.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    e.preventDefault();
    try {
      await handle(button);
    } catch (err) {
      toast(err.message);
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "search") {
      query = e.target.value;
      redraw();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "group") group = e.target.value;
    else if (e.target.id === "active-filter") activeFilter = e.target.value;
    else if (e.target.id === "chapter-filter") chapterFilter = e.target.value;
    else return;
    redraw();
  });
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target,
      values = Object.fromEntries(new FormData(form)),
      id = form.dataset.id;
    const submit = e.submitter || $(".primary", form),
      error = $(".error", form);
    if (submit.disabled) return;
    submit.disabled = true;
    error.textContent = "";
    try {
      if (form.id === "signin-form") {
        await api("login", { password: values.password });
        form.reset();
        $("input[name=password]", form).type = "password";
        await refresh();
      } else if (form.id === "student-form") {
        if (id) await mutate("students/" + id, values, "Student updated");
        else {
          filtersReset();
          const result = await api("students", values);
          showCode(values.login.trim(), result.code);
          await refresh();
        }
      } else if (form.id === "chapter-form") {
        await mutate(
          "chapters/" + id,
          { title: values.title, visible: values.visible === "on" },
          "Chapter updated",
        );
      } else if (form.id === "notice-form") {
        await mutate("notice", values, values.text.trim() ? "Notice published" : "Notice removed");
      } else if (form.id === "password-form") {
        if (values.password !== values.repeat) throw new Error("The new passwords do not match.");
        await api("password", { current: values.current, password: values.password });
        signOut(true);
        toast("Password changed. Please sign in again.");
      }
    } catch (err) {
      if (error.isConnected) error.textContent = err.message;
      else toast(err.message);
    } finally {
      submit.disabled = false;
    }
  });
  modal.addEventListener("close", () => {
    if (!modal.open) modal.replaceChildren();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") menu(false);
  });
  window.addEventListener("hashchange", () => {
    menu(false);
    modal.close();
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener("storage", (e) => {
    if (e.key === logoutSignal) signOut();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      signOut();
      start();
    }
  });
  function checkSession() {
    if (!document.hidden && state) api("session").catch(() => {});
  }
  document.addEventListener("visibilitychange", checkSession);
  async function start() {
    try {
      await refresh();
    } catch (e) {
      signOut();
      if (e.message !== "Please sign in again.")
        $(".error", login).textContent = "Start the BioLab server and reload this page.";
    }
  }
  setInterval(() => {
    if (
      !document.hidden &&
      state &&
      !modal.open &&
      ["overview", "reports"].includes(page) &&
      !content.contains(document.activeElement)
    )
      refresh().catch(() => {});
    else checkSession();
  }, 60000);
  start();
})();
