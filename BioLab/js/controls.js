// Shared controls for chapter navigation, settings, backup and sign-in.
(() => {
  document.querySelectorAll('[data-action="openSettings"]').forEach((element) => {
    element.addEventListener("click", function () {
      openSettings();
    });
  });
  document.querySelectorAll('[data-action="home"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("home");
    });
  });
  document.querySelectorAll('[data-action="openCloud12"]').forEach((element) => {
    element.addEventListener("click", function () {
      openCloud12();
    });
  });
  document.querySelectorAll('[data-action="closeDialog"]').forEach((element) => {
    element.addEventListener("click", function () {
      this.closest("dialog").close();
    });
  });
  document.querySelectorAll('[data-action="connect12"]').forEach((element) => {
    element.addEventListener("submit", function (event) {
      connect12(event);
    });
  });
  document.querySelectorAll('[data-action="send12"]').forEach((element) => {
    element.addEventListener("click", function () {
      send12(true);
    });
  });
  document.querySelectorAll('[data-action="disconnect12"]').forEach((element) => {
    element.addEventListener("click", function () {
      disconnect12();
    });
  });
  document.querySelectorAll('[data-action="resumePractice"]').forEach((element) => {
    element.addEventListener("click", function () {
      resumePractice();
    });
  });
  document.querySelectorAll('[data-action="lab"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("lab");
    });
  });
  document.querySelectorAll('[data-action="learn"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("learn");
    });
  });
  document.querySelectorAll('[data-action="calculate"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("calculate");
    });
  });
  document.querySelectorAll('[data-action="review"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("review");
    });
  });
  document.querySelectorAll('[data-action="exam"]').forEach((element) => {
    element.addEventListener("click", function () {
      go("exam");
    });
  });
  document.querySelectorAll('[data-action="closeSettings"]').forEach((element) => {
    element.addEventListener("click", function () {
      closeSettings();
    });
  });
  document.querySelectorAll('[data-action="theme60"]').forEach((element) => {
    element.addEventListener("change", function () {
      theme60(this.checked);
    });
  });
  document.querySelectorAll('[data-action="setHaptic"]').forEach((element) => {
    element.addEventListener("change", function () {
      setHaptic(this.checked);
    });
  });
  document.querySelectorAll('[data-action="setVisual52"]').forEach((element) => {
    element.addEventListener("change", function () {
      setVisual52(this.checked);
    });
  });
  document.querySelectorAll('[data-action="testHaptic"]').forEach((element) => {
    element.addEventListener("click", function () {
      testHaptic();
    });
  });
  document.querySelectorAll('[data-action="resetFonts"]').forEach((element) => {
    element.addEventListener("click", function () {
      resetFonts();
    });
  });
  document.querySelectorAll('[data-action="exportData"]').forEach((element) => {
    element.addEventListener("click", function () {
      exportData();
    });
  });
  document.querySelectorAll('[data-action="importData"]').forEach((element) => {
    element.addEventListener("change", function () {
      importData(this);
    });
  });
  document.querySelectorAll('[data-action="resetProgress"]').forEach((element) => {
    element.addEventListener("click", function () {
      resetProgress();
    });
  });
  document.querySelectorAll('[data-action="store"]').forEach((element) => {
    element.addEventListener("click", function () {
      store();
    });
  });
  document.querySelectorAll('[data-action="reloadSaved62"]').forEach((element) => {
    element.addEventListener("click", function () {
      reloadSaved62();
    });
  });
  document.querySelectorAll('[data-action="downloadRaw"]').forEach((element) => {
    element.addEventListener("click", function () {
      download62(baseRaw62, "unreadable-save.txt");
    });
  });
  document.querySelectorAll('[data-action="recoverDraft"]').forEach((element) => {
    element.addEventListener("click", function () {
      download62(sessionStorage.getItem(draftKey62), "unsaved-backup.json");
    });
  });
  document.querySelectorAll('[data-action="clearDraft62"]').forEach((element) => {
    element.addEventListener("click", function () {
      clearDraft62();
    });
  });
  document.querySelectorAll('[data-action="previous62"]').forEach((element) => {
    element.addEventListener("click", function () {
      previous62();
    });
  });
})();
