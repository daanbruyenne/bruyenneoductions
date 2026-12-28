(() => {
  const key = "bp-cookie-notice-dismissed";
  const notice = document.querySelector("[data-cookie-notice]");
  if (!notice) return;
  try {
    if (sessionStorage.getItem(key) === "1") {
      notice.hidden = true;
      return;
    }
  } catch (_) {}
  const close = notice.querySelector("[data-cookie-notice-close]");
  if (!close) return;
  close.addEventListener("click", () => {
    notice.hidden = true;
    try { sessionStorage.setItem(key, "1"); } catch (_) {}
  });
})();
