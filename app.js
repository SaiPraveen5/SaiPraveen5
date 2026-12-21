(() => {
  // Thin reading-progress indicator and interactive hero spotlight.
  const progress = document.createElement("div");
  progress.className = "portfolio-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.prepend(progress);

  let scrollTicking = false;
  const updateProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const percent = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    progress.style.transform = `scaleX(${percent / 100})`;
    scrollTicking = false;
  };
  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateProgress);
      scrollTicking = true;
    }
  }, { passive: true });
  updateProgress();

  const hero = document.querySelector(".hero");
  if (hero && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", event => {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      hero.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
    }, { passive: true });
  }

  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("nav");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle?.setAttribute("aria-expanded", "false");
  }));

  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");
  const config = window.PORTFOLIO_CONFIG || {};
  const configured = config.supabaseUrl && config.supabasePublishableKey &&
    !config.supabaseUrl.includes("YOUR_PROJECT_ID") &&
    !config.supabasePublishableKey.includes("YOUR_SUPABASE");

  let supabaseClient = null;
  if (configured && window.supabase?.createClient) {
    supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
    status.textContent = "Send a message using the form below.";
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    if (data.get("website")) return; // basic honeypot spam check
    if (!supabaseClient) {
      status.textContent = "The form is not connected yet. Please email me directly at sairasu5@gmail.com.";
      return;
    }
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Sending…";
    status.textContent = "";
    const { error } = await supabaseClient.from("portfolio_messages").insert({
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      message: String(data.get("message")).trim()
    });
    button.disabled = false;
    button.innerHTML = 'Send message <span>→</span>';
    if (error) {
      console.error("Supabase contact form error:", error);
      status.textContent = "Sorry, your message could not be sent. Please email me directly.";
    } else {
      form.reset();
      status.textContent = "Thanks! Your message has been sent successfully.";
    }
  });

  // Reveal sections and their content in a gentle stagger as visitors scroll.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealTargets = document.querySelectorAll(
      "main > .section, .section-kicker, .section-title, .section-intro, .section-heading-row, .feature-card, .timeline-item, .education-card, .edu-details, .skill-group, .project-card, .project-info, .credential-card, .activity-item, .language-item, .contact-layout > *, .skill-list span"
    );
    revealTargets.forEach((element, index) => {
      element.classList.add("scroll-reveal");
      const stagger = element.matches(".skill-list span") ? (index % 8) * 45 : (index % 4) * 85;
      element.style.setProperty("--reveal-delay", `${stagger}ms`);
    });
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealTargets.forEach(element => revealObserver.observe(element));
  }


  // Keep the section navigation in sync with the visitor's position.
  const sectionLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const observedSections = sectionLinks
    .map(link => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window && observedSections.length) {
    const activeSections = new Map();
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => activeSections.set(entry.target.id, entry.isIntersecting));
      const visible = observedSections
        .filter(section => activeSections.get(section.id))
        .sort((a, b) => Math.abs(a.getBoundingClientRect().top) - Math.abs(b.getBoundingClientRect().top))[0];
      if (visible) {
        sectionLinks.forEach(link => {
          const active = link.getAttribute("href") === `#${visible.id}`;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    }, { rootMargin: "-22% 0px -62% 0px", threshold: 0 });
    observedSections.forEach(section => navObserver.observe(section));
  }

  // Animate the experience timeline line as it enters the viewport.
  const timeline = document.querySelector(".timeline");
  if (timeline && !reduceMotion) {
    let timelineTicking = false;
    const updateTimeline = () => {
      const rect = timeline.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight * .72 - rect.top) / rect.height));
      timeline.style.setProperty("--timeline-progress", progress);
      timelineTicking = false;
    };
    window.addEventListener("scroll", () => {
      if (!timelineTicking) {
        window.requestAnimationFrame(updateTimeline);
        timelineTicking = true;
      }
    }, { passive: true });
    updateTimeline();
  }

})();
