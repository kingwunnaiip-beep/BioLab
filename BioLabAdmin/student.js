// Classroom controls are served only by the optional school server.
(() => {
  "use strict";
  const school = window.BioLabSchool;
  if (!school) return;
  const student = school.student;
  const library = document.body.classList.contains("library");
  const signal = "biolab.classroom.auth-change";
  let changingPage = false;
  let flush = async () => {};
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  async function api(action, body) {
    const response = await fetch("/api/student/" + action, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      mode: "same-origin",
      redirect: "error",
      cache: "no-store",
      keepalive: action === "progress",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) {
      const problem = new Error(result.error || "Please try again.");
      problem.status = response.status;
      throw problem;
    }
    return result;
  }
  function reload(broadcast = false) {
    if (changingPage) return;
    changingPage = true;
    if (broadcast) {
      try {
        localStorage.setItem(signal, String(Date.now()));
      } catch {}
    }
    document.documentElement.style.visibility = "hidden";
    location.reload();
  }

  // Never keep another student's view open after a shared-browser account change.
  window.addEventListener("storage", (e) => {
    if (e.key === signal) reload();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) reload();
  });
  async function verifySession() {
    if (document.hidden || changingPage) return;
    try {
      const latest = (await api("session")).student;
      if ((latest?.id ?? null) !== (student?.id ?? null)) reload();
    } catch {
      // A transient outage should not interrupt local study.
    }
  }
  document.addEventListener("visibilitychange", verifySession);
  if (student) setInterval(verifySession, 120000);

  const card = make("div", "school-profile");
  const identity = make("div", "school-identity");
  const name = make("strong", "", student ? student.name || student.login : "Studying as a guest");
  const status = make("div", "school-status");
  status.setAttribute("role", "status");
  identity.append(name);
  if (student) {
    const details = [student.name && student.login, student.group].filter(Boolean).join(" · ");
    if (details) identity.append(make("div", "school-group", details));
  }
  identity.append(status);
  const action = make(
    student || library ? "button" : "a",
    "school-action",
    student ? "Sign out" : "Student sign in",
  );
  if (action.tagName === "BUTTON") action.type = "button";
  card.append(identity, action);
  if (library) {
    const main = document.querySelector("main");
    const chapters = main.querySelector("nav");
    const area = make("div", "school-area");
    area.append(card);
    if (school.notice?.trim()) {
      const notice = make("aside", "school-notice");
      notice.append(make("strong", "", "Class notice"), make("div", "", school.notice.trim()));
      area.append(notice);
    }
    main.insertBefore(area, chapters);
    const admin = make("a", "school-admin", "Admin");
    admin.href = "/admin/";
    main.append(admin);
  } else {
    const settings = document.getElementById("settings");
    settings.querySelector(".settings-top").after(card);
  }

  if (!student) {
    status.textContent = "Your progress stays in this browser.";
    if (!library) {
      action.href = "/#student-login";
      return;
    }
    const dialog = make("dialog", "school-dialog");
    dialog.id = "student-login";
    dialog.setAttribute("aria-labelledby", "school-title");
    dialog.innerHTML = `
      <div class="school-dialog-top">
        <h2 id="school-title">Student sign in</h2>
        <button type="button" aria-label="Close sign in">×</button>
      </div>
      <form>
        <label>Student ID<input name="login" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
        <label>Access code<input name="code" type="password" required autocomplete="current-password"></label>
        <div class="school-privacy">Your work stays in this browser. Your teacher sees only chapter totals for questions attempted, correct answers, lessons completed and XP. Guest progress stays separate.</div>
        <div class="school-error" role="alert"></div>
        <button type="submit" class="school-action">Sign in</button>
      </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    const problem = dialog.querySelector(".school-error");
    const submit = form.querySelector("button");
    const show = () => {
      if (!dialog.open) dialog.showModal();
      form.elements.login.focus();
    };
    const handleLink = () => {
      if (location.hash !== "#student-login") return;
      history.replaceState(null, "", location.pathname + location.search);
      show();
    };
    action.setAttribute("aria-haspopup", "dialog");
    action.addEventListener("click", show);
    window.addEventListener("hashchange", handleLink);
    dialog.querySelector('[aria-label="Close sign in"]').addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      form.reset();
      problem.textContent = "";
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      problem.textContent = "";
      submit.textContent = "Signing in…";
      try {
        await api("login", { login: form.elements.login.value.trim(), code: form.elements.code.value });
        form.reset();
        reload(true);
      } catch (err) {
        problem.textContent = err.status
          ? err.message
          : "Could not reach the school server. Please try again.";
        form.elements.code.value = "";
        form.elements.code.focus();
      } finally {
        submit.disabled = false;
        submit.textContent = "Sign in";
      }
    });
    handleLink();
    return;
  }

  status.textContent = "Work saved in this browser. Your teacher receives chapter totals.";
  action.addEventListener("click", async () => {
    if (action.disabled) return;
    action.disabled = true;
    action.textContent = "Signing out…";
    // Allow a just-completed save to finish without holding up sign out on a slow network.
    await Promise.race([flush(true), new Promise((r) => setTimeout(r, 1600))]);
    try {
      await api("logout", {});
      reload(true);
    } catch {
      action.disabled = false;
      action.textContent = "Sign out";
      status.textContent = "Still signed in. Check your connection and try again.";
    }
  });
  if (library) return;
  if (!school.scope || typeof KEY !== "string" || !KEY.endsWith(school.scope)) {
    status.textContent = "Could not verify your chapter save. Reload before studying.";
    return;
  }

  // Read only this chapter's server-scoped local save. A missing or malformed save
  // must never clear prior results, especially when using a different device.
  const chapter = Number(/^biolab\.ch(\d+)\./.exec(KEY)?.[1]);
  const info = school.chapters.find((item) => item.id === chapter);
  if (!info) return;
  function totals() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(KEY));
    } catch {
      return null;
    }
    if (!saved || !saved.records || !saved.learned || !Number.isSafeInteger(saved.xp)) return null;
    const report = { chapter, studentId: student.id, attempted: 0, correct: 0, lessons: 0, xp: saved.xp };
    for (let i = 0; i < info.total; i++) {
      const value = saved.records[i];
      if (!value) continue;
      report.attempted++;
      if (value.correct === true) report.correct++;
    }
    for (let i = 0; i < info.lessons; i++) if (saved.learned[i]) report.lessons++;
    return report;
  }
  let acknowledged = "",
    sending = "",
    pending,
    timer,
    retry;
  function queue() {
    clearTimeout(timer);
    timer = setTimeout(() => flush(), 240);
  }
  flush = async (urgent = false) => {
    if (changingPage) return;
    const report = totals();
    if (!report) {
      status.textContent = "No saved progress available to share.";
      return;
    }
    const key = JSON.stringify(report);
    if (sending === key) return pending;
    if (sending && !urgent) return; // Finish this request first, then check the newest totals.
    if (!sending && key === acknowledged) return;
    if (!sending && !acknowledged && !report.attempted && !report.lessons && !report.xp) {
      status.textContent = "Chapter totals will sync after your first activity.";
      return;
    }
    clearTimeout(retry);
    sending = key;
    status.textContent = "Sharing chapter totals…";
    pending = api("progress", report)
      .then(() => {
        if (sending !== key) return;
        sending = "";
        acknowledged = key;
        status.textContent = "Chapter totals synced with your teacher.";
        queue();
      })
      .catch((err) => {
        if (sending !== key) return;
        sending = "";
        if (err.status === 401 || err.status === 403) {
          reload();
          return;
        }
        status.textContent = "Saved here. Waiting to sync chapter totals.";
        retry = setTimeout(() => flush(), 30000);
      });
    return pending;
  };
  // All chapter versions update the local-save indicator after writing storage,
  // including imports and resets. Leave their existing save routines untouched.
  const badge = document.getElementById("saveBadge");
  if (badge)
    new MutationObserver(queue).observe(badge, { childList: true, characterData: true, subtree: true });
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) queue();
  });
  window.addEventListener("online", queue);
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush(true);
  });
  flush();
})();
