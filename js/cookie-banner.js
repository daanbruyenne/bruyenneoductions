(() => {
  const notice = document.querySelector("[data-cookie-notice-overlay]");
  if (!notice) return;
  const close = notice.querySelector("[data-cookie-notice-close]");
  if (!close) return;

  const storageKey = "bruyenne-cookie-notice-seen";
  try {
    if (sessionStorage.getItem(storageKey) === "1") {
      notice.hidden = true;
      return;
    }
  } catch (error) {
    // If session storage is unavailable, the notice still works for this page.
  }

  close.addEventListener("click", () => {
    notice.hidden = true;
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch (error) {
      // The notice remains dismissed on this page even if storage is unavailable.
    }
  });
})();
