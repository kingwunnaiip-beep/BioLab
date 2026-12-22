(() => {
  const feedback = document.getElementById("bioFeedback52");
  if (feedback) toast52 = feedback;

  const nav = document.querySelector(".footer-nav");
  const badge = document.getElementById("dr-king-wunna-badge");
  if (!nav || !badge) return;

  // Include borders, wrapped rows and safe-area padding in the measured height.
  const measure = () => {
    const navHeight = nav.getBoundingClientRect().height;
    const badgeHeight = badge.getBoundingClientRect().height;
    const style = document.documentElement.style;
    style.setProperty("--credit-nav-height", navHeight + "px");
    style.setProperty("--credit-height", badgeHeight + "px");
  };
  measure();
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(measure);
    observer.observe(nav, { box: "border-box" });
    observer.observe(badge, { box: "border-box" });
  } else {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    new MutationObserver(measure).observe(document.body, { attributeFilter: ["class"] });
  }

  // A modal sits above the page, including elements with a fixed position.
  const followDialog = new MutationObserver(() => {
    const host = document.querySelector("dialog[open]") || document.body;
    if (badge.parentElement !== host) host.append(badge);
  });
  document.querySelectorAll("dialog").forEach((dialog) => {
    followDialog.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  });
})();
