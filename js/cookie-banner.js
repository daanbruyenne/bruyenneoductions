(() => {
  const overlay = document.querySelector("[data-cookie-notice-overlay]");
  if (!overlay) return;
  const close = overlay.querySelector("[data-cookie-notice-close]");
  if (!close) return;
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  close.focus();
  close.addEventListener("click", () => {
    overlay.hidden = true;
    document.body.style.overflow = previousOverflow;
  });
  overlay.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
    }
    if (event.key === "Tab") {
      event.preventDefault();
      close.focus();
    }
  });
})();
