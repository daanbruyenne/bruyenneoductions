const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Menu openen" : "Menu sluiten");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Menu openen");
      primaryNav.classList.remove("is-open");
    });
  });
}

const year = document.querySelector("#current-year");
if (year) year.textContent = new Date().getFullYear();

// Connect a newsletter service later by setting this to its secure signup endpoint.
// Until then, the form does not collect or transmit visitor data.
const NEWSLETTER_ENDPOINT = "";
const newsletterForm = document.querySelector("#newsletter-form");
const newsletterStatus = document.querySelector("#newsletter-status");

if (newsletterForm && newsletterStatus) {
  newsletterForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!NEWSLETTER_ENDPOINT) {
      newsletterStatus.textContent = "Inschrijven kan binnenkort. De nieuwsbrief wordt momenteel voorbereid.";
      return;
    }

    const formData = new FormData(newsletterForm);
    const email = String(formData.get("email") || "").trim();
    const consent = formData.get("consent") === "on";

    if (!email || !consent) {
      newsletterStatus.textContent = "Vul je e-mailadres in en geef toestemming om je in te schrijven.";
      return;
    }

    newsletterStatus.textContent = "Je inschrijving wordt verwerkt…";
    try {
      const response = await fetch(NEWSLETTER_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent })
      });
      if (!response.ok) throw new Error("Newsletter signup failed");
      newsletterForm.reset();
      newsletterStatus.textContent = "Bedankt! Je bent ingeschreven.";
    } catch {
      newsletterStatus.textContent = "Inschrijven lukte niet. Probeer het later opnieuw.";
    }
  });
}
