/* Central endpoint for every public website form.
 * Apps Script Web App deployment endpoint.
 */
window.BPBackend = {
  endpoint: "https://script.google.com/macros/s/AKfycbz-ZNhT9iMXNV7t6LO-Xfe3vasG9eG0Q6fuxjTgJ4cHeQB-v4wdhw9mAezvLTQZZLUagw/exec",
  async submitForm(form, type) {
    if (!this.endpoint) {
      return {
        ok: false,
        message: "De online verwerking is momenteel niet bereikbaar. Probeer het later opnieuw of mail naar bruyenneproductions@gmail.com."
      };
    }

    const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    if (submitButton && submitButton.disabled) {
      return { ok: false, message: "Je aanvraag wordt al verwerkt." };
    }
    if (submitButton) submitButton.disabled = true;
    form.setAttribute("aria-busy", "true");

    try {
      const values = new FormData(form);
      values.set("type", type);
      const body = new URLSearchParams();
      for (const [key, value] of values.entries()) body.append(key, String(value));

      const response = await fetch(this.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: body.toString()
      });
      const result = await response.json();
      if (!response.ok || !result || result.ok !== true) {
        throw new Error("De backend heeft de aanvraag niet bevestigd.");
      }
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: "We konden de verzending niet bevestigen. Probeer het niet meteen opnieuw; mail ons via bruyenneproductions@gmail.com zodat we dubbele aanvragen vermijden."
      };
    } finally {
      if (submitButton) submitButton.disabled = false;
      form.removeAttribute("aria-busy");
    }
  }
};
