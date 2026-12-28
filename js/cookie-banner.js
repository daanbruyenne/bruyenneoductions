(() => {
  const notice = document.querySelector("[data-cookie-notice-overlay]");
  if (!notice) return;
  const close = notice.querySelector("[data-cookie-notice-close]");
  if (!close) return;
  close.addEventListener("click", () => {
    notice.hidden = true;
  });
})();
