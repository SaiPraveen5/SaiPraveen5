(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const welcome = $("#welcome");
  const enterButton = $("#enterPortfolio");
  const main = $("#main");
  const header = $("#siteHeader");

  // Welcome screen: one short, calm transition into the portfolio.
  const enter = () => {
    if (!welcome || welcome.classList.contains("welcome-hidden")) return;
    enterButton?.setAttribute("disabled", "true");
    welcome.classList.add("welcome-hidden");
    document.body.style.overflow = "";
    window.setTimeout(() => {
      welcome.setAttribute("aria-hidden", "true");
      $("#home")?.setAttribute("tabindex", "-1");
      $("#home")?.focus({ preventScroll: true });
    }, 820);
  };
  enterButton?.addEventListener("click", enter);
  welcome?.addEventListener("keydown", event => {
    if (event.key === "Escape" || event.key === "Enter") {
      if (event.target === welcome) enter();
    }
  });

  // Mobile navigation with an accurate accessible expanded state.
  const menuButton = $("#menuToggle");
  const nav = $("#primaryNav");
  const closeMenu = () => {
    nav?.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open navigation");
  };
  menuButton?.addEventListener("click", () => {
    const opening = !nav?.classList.contains("open");
    nav?.classList.toggle("open", opening);
    menuButton.setAttribute("aria-expanded", String(opening));
    menuButton.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
  });
  $$("#primaryNav a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });
  document.addEventListener("click", event => {
    if (!nav?.classList.contains("open")) return;
    if (!nav.contains(event.target) && !menuButton?.contains(event.target)) closeMenu();
  });

  // Reveal sections only when they approach the viewport.
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  // Scroll progress and active section navigation.
  const progress = $(".scroll-progress");
  let ticking = false;
  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const amount = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progress) progress.style.transform = "scaleX(" + amount + ")";
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScroll);
  }, { passive: true });
  updateScroll();

  const sections = $$("main section[id]");
  const navLinks = $$("#primaryNav a[href^='#']");
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    sections.forEach(section => sectionObserver.observe(section));
  }

  // Footer year stays current without changing the rest of the page.
  const year = $("#footerYear");
  if (year) year.textContent = String(new Date().getFullYear());

  // Contact form: use Supabase when configured; otherwise open a prefilled email.
  const form = $("#contactForm");
  const status = $("#formStatus");
  const config = window.PORTFOLIO_CONFIG || {};
  const isConfigured = config.supabaseUrl &&
    config.supabasePublishableKey &&
    !config.supabaseUrl.includes("YOUR_PROJECT_ID") &&
    !config.supabasePublishableKey.includes("YOUR_SUPABASE");
  let supabaseClient = null;
  if (isConfigured && window.supabase?.createClient) {
    try {
      supabaseClient = window.supabase.createClient(
        config.supabaseUrl,
        config.supabasePublishableKey
      );
    } catch (error) {
      console.error("Could not initialize the contact form:", error);
    }
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (!name || !email || !message) return;

    const submit = $('button[type="submit"]', form);
    const originalText = submit?.innerHTML || "Send message";
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Sending…";
    }
    if (status) status.textContent = "Preparing your message…";

    try {
      if (supabaseClient) {
        const { error } = await supabaseClient
          .from("portfolio_messages")
          .insert([{ name, email, message }]);
        if (error) throw error;
        form.reset();
        if (status) status.textContent = "Thanks — your message has been sent successfully.";
      } else {
        const subject = encodeURIComponent("Portfolio message from " + name);
        const body = encodeURIComponent("Name: " + name + "\nEmail: " + email + "\n\n" + message);
        window.location.href = "mailto:sairasu5@gmail.com?subject=" + subject + "&body=" + body;
        if (status) status.textContent = "Your email app is opening with the message ready to send.";
      }
    } catch (error) {
      console.error("Contact form submission failed:", error);
      if (status) status.textContent = "Message could not be sent. Please email sair asu5@gmail.com directly.".replace("sair asu5", "sairasu5");
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.innerHTML = originalText;
      }
    }
  });

  // Avoid broken image placeholders if the profile asset is unavailable.
  const portrait = $(".portrait-frame img");
  portrait?.addEventListener("error", () => {
    portrait.alt = "SaiPraveen Arjunan — Java Developer";
    portrait.style.visibility = "hidden";
    $(".portrait-frame")?.classList.add("portrait-unavailable");
  }, { once: true });

  // Make any in-page link with a missing target harmless rather than jumping to top.
  $$('a[href^="#"]').forEach(link => {
    const target = link.getAttribute("href");
    if (target && target !== "#" && !$(target)) {
      link.addEventListener("click", event => event.preventDefault());
    }
  });
})();