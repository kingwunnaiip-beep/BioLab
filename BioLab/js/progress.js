// Use the same question IDs and attempted-question count as the chapter home screens.
// Only read the local chapter keys. Connected student saves are private to each profile.
(() => {
  const bars = document.querySelectorAll(".chapter-progress progress[data-key]");

  function update(bar) {
    const label = bar.nextElementSibling;
    const total = bar.max;
    try {
      const saved = localStorage.getItem(bar.dataset.key);
      const records = saved === null ? {} : JSON.parse(saved)?.records;
      if (!records || typeof records !== "object") throw new Error("Invalid practice records");

      let attempted = 0;
      for (let id = 0; id < total; id++) {
        if (records[id]) attempted++;
      }
      const percent = Math.round((attempted / total) * 100);
      const detail = percent + "% · " + attempted + " of " + total + " practice questions attempted";
      bar.value = attempted;
      bar.setAttribute("aria-valuetext", detail);
      bar.removeAttribute("aria-hidden");
      bar.parentElement.title = detail;
      label.setAttribute("aria-hidden", "true");
      label.textContent = percent + "%";
    } catch {
      // An unreadable or blocked save is different from an untouched chapter.
      bar.value = 0;
      bar.setAttribute("aria-hidden", "true");
      bar.parentElement.title = "Practice progress unavailable in this browser";
      label.removeAttribute("aria-hidden");
      label.textContent = "N/A";
    }
  }

  function refresh() {
    bars.forEach(update);
  }

  refresh();
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refresh();
  });
  window.addEventListener("storage", (event) => {
    for (const bar of bars) {
      if (event.key === null || event.key === bar.dataset.key) update(bar);
    }
  });
})();
