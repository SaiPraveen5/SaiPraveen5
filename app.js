(() => {
  // Progressive reliability improvements: native lazy loading, safe external tabs,
  // and graceful handling when optional browser APIs are unavailable.
  document.querySelectorAll("img").forEach(image => {
    if (!image.hasAttribute("loading")) image.loading = "lazy";
    if (!image.hasAttribute("decoding")) image.decoding = "async";
  });
  document.querySelectorAll('a[target="_blank"]').forEach(link => {
    const rel = new Set((link.getAttribute("rel") || "").split(/\\s+/).filter(Boolean));
    rel.add("noopener");
    rel.add("noreferrer");
    link.setAttribute("rel", [...rel].join(" "));
  });

  // Close the mobile navigation with Escape and keep its accessibility state accurate.
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const mobileNav = document.getElementById("nav");
    const menuButton = document.getElementById("menuToggle");
    if (mobileNav?.classList.contains("open")) {
      mobileNav.classList.remove("open");
      menuButton?.setAttribute("aria-expanded", "false");
      menuButton?.focus();
    }
  });

  // Keep in-page links from silently targeting missing sections.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    const target = link.getAttribute("href");
    if (target && target !== "#" && !document.querySelector(target)) {
      link.addEventListener("click", event => {
        event.preventDefault();
        console.warn("Portfolio link target was not found:", target);
      });
    }
  });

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
    if (!nav) return;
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
  const configured = typeof config.supabaseUrl === "string" &&
    typeof config.supabasePublishableKey === "string" &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.supabaseUrl.trim()) &&
    config.supabasePublishableKey.trim().length > 20 &&
    !config.supabasePublishableKey.includes("YOUR_SUPABASE");

  let supabaseClient = null;
  if (configured && window.supabase?.createClient) {
    try {
      supabaseClient = window.supabase.createClient(
        config.supabaseUrl.trim(),
        config.supabasePublishableKey.trim()
      );
      if (status) status.textContent = "Send a message using the form below.";
    } catch (error) {
      console.error("Could not initialize the contact form:", error);
    }
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    if (String(data.get("website") || "").trim()) return;

    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (!name || !email || !message) {
      if (status) status.textContent = "Please complete all fields before sending.";
      return;
    }
    if (name.length > 100 || email.length > 254 || message.length > 5000) {
      if (status) status.textContent = "Please shorten your message and try again.";
      return;
    }
    if (!supabaseClient) {
      if (status) status.textContent = "The form is not connected yet. Please email me directly at sairasu5@gmail.com.";
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    const originalButtonContent = button?.innerHTML || "Send message";
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.textContent = "Sending…";
    }
    if (status) {
      status.textContent = "Sending your message…";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
    }

    try {
      const { error } = await supabaseClient
        .from("portfolio_messages")
        .insert({ name, email, message });

      if (error) throw error;
      form.reset();
      if (status) status.textContent = "Thanks! Your message has been sent successfully.";
    } catch (error) {
      console.error("Supabase contact form error:", error);
      if (status) status.textContent = "Sorry, your message could not be sent. Please try again or email me directly.";
    } finally {
      if (button) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.innerHTML = originalButtonContent;
      }
    }
  });

  // Reveal sections and their content in a gentle stagger as visitors scroll.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealTargets = document.querySelectorAll(
      "main > .section, .section-kicker, .section-title, .section-intro, .section-heading-row, .feature-card, .timeline-item, .education-card, .edu-details, .project-card, .project-info, .credential-card, .activity-item, .language-item, .contact-layout > *"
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
  // Quick copy action for the portfolio email address.
  const copyEmailButton = document.querySelector(".copy-email-btn");
  copyEmailButton?.addEventListener("click", async () => {
    const email = copyEmailButton.dataset.copyEmail;
    const label = copyEmailButton.querySelector(".copy-email-label");
    try {
      await navigator.clipboard.writeText(email);
      label.textContent = "Email copied!";
      copyEmailButton.classList.add("copied");
    } catch {
      label.textContent = email;
    }
    window.setTimeout(() => {
      label.textContent = "Copy email";
      copyEmailButton.classList.remove("copied");
    }, 2200);
  });

  // Subtle pointer tilt gives desktop cards depth without affecting touch devices.
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".feature-card, .project-card, .credential-card, .education-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty("--tilt-x", (y * -3).toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", (x * 3).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });
  }





  // Native command palette: quick navigation with Ctrl/Cmd + K.
  const commandDialog = document.getElementById("commandPalette");
  const commandTrigger = document.getElementById("commandTrigger");
  const commandSearch = document.getElementById("commandSearch");
  const commandResults = document.getElementById("commandResults");
  const commandEmpty = document.getElementById("commandEmpty");
  const commandClose = document.getElementById("commandClose");
  const commandItems = [...(commandResults?.querySelectorAll("a") || [])];
  let commandActiveIndex = 0;

  const visibleCommandItems = () => commandItems.filter(item => !item.hidden);
  const setCommandActive = index => {
    const visible = visibleCommandItems();
    if (!visible.length) return;
    commandActiveIndex = (index + visible.length) % visible.length;
    visible.forEach((item, i) => {
      item.classList.toggle("is-current", i === commandActiveIndex);
      if (i === commandActiveIndex) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
    visible[commandActiveIndex].scrollIntoView({ block: "nearest" });
  };
  const filterCommands = () => {
    const query = commandSearch.value.trim().toLowerCase();
    commandItems.forEach(item => {
      item.hidden = !item.dataset.command.toLowerCase().includes(query);
    });
    commandEmpty.hidden = visibleCommandItems().length !== 0;
    commandActiveIndex = 0;
    setCommandActive(0);
  };
  const openCommandPalette = () => {
    if (!commandDialog || typeof commandDialog.showModal !== "function") return;
    if (!commandDialog.open) commandDialog.showModal();
    commandSearch.value = "";
    filterCommands();
    requestAnimationFrame(() => commandSearch.focus());
  };
  commandTrigger?.addEventListener("click", openCommandPalette);
  commandClose?.addEventListener("click", () => commandDialog.close());
  commandSearch?.addEventListener("input", filterCommands);
  commandSearch?.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setCommandActive(commandActiveIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      const selected = visibleCommandItems()[commandActiveIndex];
      if (selected) {
        event.preventDefault();
        selected.click();
      }
    }
  });
  commandItems.forEach(item => item.addEventListener("click", () => {
    if (commandDialog.open) commandDialog.close();
    if (item.target === "_blank") return;
    if (item.getAttribute("href")?.startsWith("#")) {
      document.querySelector(item.getAttribute("href"))?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start"
      });
    }
  }));
  commandDialog?.addEventListener("click", event => {
    if (event.target === commandDialog) commandDialog.close();
  });
  commandDialog?.addEventListener("close", () => commandTrigger?.focus());
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openCommandPalette();
    }
  });


  // Pointer-following card highlights add depth without shifting layout.
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(
      ".feature-card, .project-card, .credential-card, .education-card, .timeline-body, .language-item"
    ).forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--card-glow-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--card-glow-y", `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  // Small magnetic response on primary calls to action (desktop pointers only).
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".hero-actions .btn").forEach(button => {
      button.addEventListener("pointermove", event => {
        const rect = button.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) * .055;
        const dy = (event.clientY - rect.top - rect.height / 2) * .08;
        button.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
      }, { passive: true });
      button.addEventListener("pointerleave", () => {
        button.style.transform = "";
      });
    });
  }



  // Pointer-reactive depth on the hero illustration, restrained for a polished feel.
  const interactiveHeroArt = document.querySelector(".hero-art");
  if (interactiveHeroArt && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    interactiveHeroArt.addEventListener("pointermove", event => {
      const rect = interactiveHeroArt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      interactiveHeroArt.style.setProperty("--hero-depth-x", `${(-y * 5).toFixed(2)}deg`);
      interactiveHeroArt.style.setProperty("--hero-depth-y", `${(x * 7).toFixed(2)}deg`);
      interactiveHeroArt.style.setProperty("--hero-shift-x", `${(x * 13).toFixed(1)}px`);
      interactiveHeroArt.style.setProperty("--hero-shift-y", `${(y * 11).toFixed(1)}px`);
    }, { passive: true });
    interactiveHeroArt.addEventListener("pointerleave", () => {
      interactiveHeroArt.style.setProperty("--hero-depth-x", "0deg");
      interactiveHeroArt.style.setProperty("--hero-depth-y", "0deg");
      interactiveHeroArt.style.setProperty("--hero-shift-x", "0px");
      interactiveHeroArt.style.setProperty("--hero-shift-y", "0px");
    });
  }

  // Add a restrained ambient particle field behind the hero code illustration.
  const heroArt = document.querySelector(".hero-art");
  if (heroArt && !reduceMotion) {
    const particleLayer = document.createElement("div");
    particleLayer.className = "hero-particles";
    particleLayer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i += 1) {
      const particle = document.createElement("span");
      particle.className = "hero-particle";
      particle.style.setProperty("--particle-x", `${(i * 37 + 11) % 100}%`);
      particle.style.setProperty("--particle-y", `${(i * 53 + 17) % 100}%`);
      particle.style.setProperty("--particle-delay", `${-((i * 1.7) % 12)}s`);
      particle.style.setProperty("--particle-duration", `${9 + (i % 6) * 1.7}s`);
      particleLayer.appendChild(particle);
    }
    heroArt.prepend(particleLayer);
  }

  // Give the code illustration a quiet editor-style active state when visible.
  const codeWindow = document.querySelector(".code-window");
  if (codeWindow && "IntersectionObserver" in window) {
    const codeObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        codeWindow.classList.toggle("code-in-view", entry.isIntersecting);
      });
    }, { threshold: 0.35 });
    codeObserver.observe(codeWindow);
  }



  // Add a gentle spotlight that tracks the pointer across content cards.
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".feature-card, .project-card, .credential-card, .education-card, .timeline-body, .language-item").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--card-glow-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--card-glow-y", `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  // Highlight the section currently occupying the visitor's reading area.
  const focusSections = document.querySelectorAll("main > .section");
  if ("IntersectionObserver" in window && focusSections.length) {
    const focusObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle("section-current", entry.isIntersecting));
    }, { rootMargin: "-18% 0px -58% 0px", threshold: 0 });
    focusSections.forEach(section => focusObserver.observe(section));
  }

})();


/* Defensive enhancements: resilient media, form guidance and connectivity feedback. */
(() => {
  "use strict";

  // Keep the mobile menu harmless if markup is changed or partially unavailable.
  const menuButton = document.getElementById("menuToggle");
  const menuPanel = document.getElementById("nav");
  if (menuButton && !menuPanel) {
    menuButton.disabled = true;
    menuButton.setAttribute("aria-disabled", "true");
  }

  // Mark failed images for a quiet CSS fallback instead of repeatedly requesting them.
  document.querySelectorAll("img").forEach(image => {
    image.addEventListener("error", () => {
      image.classList.add("media-unavailable");
      image.setAttribute("data-load-error", "true");
    }, { once: true });
  });

  // Add unobtrusive live character counts to the contact fields.
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.querySelectorAll('input[name="name"],input[name="email"],textarea[name="message"]').forEach(field => {
      if (field.maxLength < 1 || field.nextElementSibling?.classList.contains("field-count")) return;
      const counter = document.createElement("small");
      counter.className = "field-count";
      counter.setAttribute("aria-live", "polite");
      const updateCount = () => {
        const remaining = Math.max(0, field.maxLength - field.value.length);
        counter.textContent = `${field.value.length} / ${field.maxLength}`;
        counter.classList.toggle("near-limit", remaining <= Math.ceil(field.maxLength * .1));
      };
      field.insertAdjacentElement("afterend", counter);
      field.addEventListener("input", updateCount, { passive: true });
      updateCount();
    });

    const nameField = contactForm.querySelector('[name="name"]');
    const emailField = contactForm.querySelector('[name="email"]');
    nameField?.addEventListener("blur", () => { nameField.value = nameField.value.trim().replace(/\s+/g, " "); });
    emailField?.addEventListener("blur", () => { emailField.value = emailField.value.trim().toLowerCase(); });
  }

  // Notify visitors if the browser goes offline; never block portfolio navigation.
  let connectivityNotice = null;
  const showConnectivity = message => {
    if (!connectivityNotice) {
      connectivityNotice = document.createElement("div");
      connectivityNotice.className = "portfolio-connectivity";
      connectivityNotice.setAttribute("role", "status");
      connectivityNotice.setAttribute("aria-live", "polite");
      document.body.appendChild(connectivityNotice);
    }
    connectivityNotice.textContent = message;
    connectivityNotice.classList.add("is-visible");
  };
  const hideConnectivity = () => connectivityNotice?.classList.remove("is-visible");
  window.addEventListener("offline", () => showConnectivity("You're offline. Some external links may be unavailable."));
  window.addEventListener("online", () => {
    showConnectivity("Connection restored.");
    window.setTimeout(hideConnectivity, 2600);
  });
  if (!navigator.onLine) showConnectivity("You're offline. Some external links may be unavailable.");

})();



/* Motion orchestration: stagger skill chips and pause decorative effects off-screen. */
(() => {
  "use strict";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const skillGroups = document.querySelectorAll("#skills .skill-group");
  skillGroups.forEach((group, groupIndex) => {
    group.querySelectorAll(".skill-list span").forEach((chip, chipIndex) => {
      chip.style.setProperty("--skill-index", groupIndex * 3 + chipIndex);
      chip.style.animationDelay = `${(chipIndex % 7) * -0.32}s`;
    });
  });

  // Pause ambient animations when a section is far outside the viewport.
  if ("IntersectionObserver" in window && !reduceMotion) {
    const motionSections = document.querySelectorAll("main > .section, .hero");
    const motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle("motion-in-view", entry.isIntersecting);
      });
    }, { rootMargin: "160px 0px 160px 0px", threshold: 0 });
    motionSections.forEach(section => motionObserver.observe(section));
  }

  // Add a tiny pointer parallax to the project artwork, only for precise pointers.
  if (!reduceMotion && window.matchMedia?.("(pointer: fine)")?.matches) {
    document.querySelectorAll(".project-card .project-art").forEach(art => {
      let frame = 0;
      art.addEventListener("pointermove", event => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          const rect = art.getBoundingClientRect();
          const x = (event.clientX - rect.left) / Math.max(rect.width, 1) - .5;
          const y = (event.clientY - rect.top) / Math.max(rect.height, 1) - .5;
          art.style.setProperty("--art-shift-x", `${(x * 7).toFixed(1)}px`);
          art.style.setProperty("--art-shift-y", `${(y * 7).toFixed(1)}px`);
          frame = 0;
        });
      }, { passive: true });
      art.addEventListener("pointerleave", () => {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        art.style.setProperty("--art-shift-x", "0px");
        art.style.setProperty("--art-shift-y", "0px");
      });
    });
  }
})();


/* Pointer-aware card lighting; RAF throttling keeps the effect smooth and lightweight. */
(() => {
  const finePointer = window.matchMedia?.("(pointer: fine)")?.matches;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!finePointer || reduceMotion) return;
  document.querySelectorAll(".feature-card,.project-card,.education-card,.credential-card").forEach(card => {
    let pending = false;
    card.addEventListener("pointermove", event => {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--card-glow-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--card-glow-y", `${event.clientY - rect.top}px`);
        pending = false;
      });
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--card-glow-x", "50%");
      card.style.setProperty("--card-glow-y", "50%");
    }, { passive: true });
  });
})();


/* Accessible scroll reveals for supporting sections; content remains visible without JS/observer support. */
(() => {
  "use strict";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const revealTargets = document.querySelectorAll(".activity-item, .language-item, .contact-form, .contact-layout > div");
  if (!revealTargets.length || reduceMotion || !("IntersectionObserver" in window)) return;

  revealTargets.forEach((element, index) => {
    element.classList.add("motion-reveal");
    element.style.setProperty("--reveal-delay", `${(index % 4) * 85}ms`);
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -45px 0px" });

  revealTargets.forEach(element => revealObserver.observe(element));
})();

/* Small interaction refinements for keyboard and touch users. */
(() => {
  "use strict";
  document.querySelectorAll(".project-card a, .activity-item a").forEach(link => {
    link.addEventListener("focus", () => link.closest(".project-card, .activity-item")?.classList.add("is-focused"));
    link.addEventListener("blur", () => link.closest(".project-card, .activity-item")?.classList.remove("is-focused"));
  });
})();


/* Discoverability tools: live skill and project search plus accessible project details. */
(() => {
  "use strict";
  const makeSearch = (placeholder, label) => {
    const wrap = document.createElement("div");
    wrap.className = "portfolio-filter";
    const input = document.createElement("input");
    input.type = "search";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", label);
    input.autocomplete = "off";
    const status = document.createElement("p");
    status.className = "portfolio-filter-status";
    status.setAttribute("aria-live", "polite");
    wrap.append(input, status);
    return { wrap, input, status };
  };

  const skills = document.querySelector("#skills .skills-wrap");
  if (skills) {
    const filter = makeSearch("Search skills, tools or technologies…", "Search skills and technologies");
    filter.wrap.classList.add("skill-filter");
    filter.status.remove();
    skills.parentNode.insertBefore(filter.wrap, skills);
    const groups = [...skills.querySelectorAll(".skill-group")];
    const updateSkills = () => {
      const query = filter.input.value.trim().toLocaleLowerCase();
      let visible = 0;
      groups.forEach(group => {
        const chips = [...group.querySelectorAll("span")];
        chips.forEach(chip => {
          const show = !query || chip.textContent.toLocaleLowerCase().includes(query);
          chip.hidden = !show;
          if (show) visible += 1;
        });
        group.hidden = !chips.some(chip => !chip.hidden);
      });

    };
    filter.input.addEventListener("input", updateSkills);
    updateSkills();
  }

  const projects = document.querySelector("#projects .project-grid");
  if (projects) {
    const filter = makeSearch("Find a project by name or technology…", "Search projects by name or technology");
    projects.parentNode.insertBefore(filter.wrap, projects);
    const cards = [...projects.querySelectorAll(".project-card")];
    const updateProjects = () => {
      const query = filter.input.value.trim().toLocaleLowerCase();
      let visible = 0;
      cards.forEach(card => {
        const show = !query || card.textContent.toLocaleLowerCase().includes(query);
        card.hidden = !show;
        if (show) visible += 1;
      });
      filter.status.textContent = query ? `${visible} of ${cards.length} projects match` : `${cards.length} selected projects`;
    };
    filter.input.addEventListener("input", updateProjects);
    updateProjects();

    cards.forEach(card => {
      const list = card.querySelector(".project-info ul");
      if (!list || card.querySelector(".project-details-toggle")) return;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "project-details-toggle";
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Show project details";
      list.hidden = true;
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        list.hidden = expanded;
        toggle.textContent = expanded ? "Show project details" : "Hide project details";
      });
      list.insertAdjacentElement("beforebegin", toggle);
    });
  }
})();


/* Search polish: clear controls, useful empty states and a lightweight keyboard shortcut. */
(() => {
  "use strict";
  document.querySelectorAll(".portfolio-filter").forEach((wrap, index) => {
    const input = wrap.querySelector('input[type="search"]');
    const status = wrap.querySelector(".portfolio-filter-status");
    const target = wrap.nextElementSibling;
    if (!input || !status || !target) return;

    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "portfolio-filter-clear";
    clear.textContent = "Clear";
    clear.setAttribute("aria-label", "Clear search");
    clear.hidden = true;
    wrap.append(clear);

    const empty = document.createElement("div");
    empty.className = "portfolio-empty-state";
    empty.hidden = true;
    empty.setAttribute("role", "status");
    empty.innerHTML = '<span class="empty-state-mark" aria-hidden="true">⌕</span><strong>No matches found</strong><span>Try another keyword or clear your search.</span>';
    target.insertAdjacentElement("afterend", empty);

    const sync = () => {
      clear.hidden = input.value.length === 0;
      const visible = index === 0
        ? [...target.querySelectorAll(".skill-group")].some(group => !group.hidden)
        : [...target.querySelectorAll(".project-card")].some(card => !card.hidden);
      empty.hidden = visible || input.value.trim().length === 0;
    };
    input.addEventListener("input", sync);
    clear.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    sync();
  });

  // Press / to find projects, or skills when already browsing the skills section.
  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
    const active = document.activeElement;
    if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
    const inSkills = document.querySelector("#skills")?.getBoundingClientRect().top < window.innerHeight * .55;
    const selector = inSkills ? '#skills .portfolio-filter input' : '#projects .portfolio-filter input';
    const search = document.querySelector(selector);
    if (!search) return;
    event.preventDefault();
    search.focus();
  });
})();


/* Technology-card motion: pointer tilt and a soft light that resets cleanly. */
(() => {
  "use strict";
  const cards = document.querySelectorAll(".toolkit-card");
  const finePointer = window.matchMedia?.("(pointer: fine)")?.matches;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!cards.length || !finePointer || reduceMotion) return;

  cards.forEach(card => {
    let frame = 0;
    card.addEventListener("pointermove", event => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
        const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
        card.style.setProperty("--tilt-y", `${((x - .5) * 5).toFixed(2)}deg`);
        card.style.setProperty("--tilt-x", `${((.5 - y) * 5).toFixed(2)}deg`);
        card.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);
        frame = 0;
      });
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
      card.style.setProperty("--pointer-x", "50%");
      card.style.setProperty("--pointer-y", "50%");
    }, { passive: true });
  });
})();

/* Portrait depth interaction: gentle pointer parallax on desktop only. */
(() => {
  "use strict";
  const stage = document.querySelector(".portrait-stage");
  const shell = stage?.querySelector(".portrait-shell");
  const image = stage?.querySelector(".hero-portrait");
  const finePointer = window.matchMedia?.("(pointer: fine)")?.matches;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!stage || !shell || !image || !finePointer || reduceMotion) return;
  let frame = 0;
  stage.addEventListener("pointermove", event => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(rect.width, 1) - .5;
      const y = (event.clientY - rect.top) / Math.max(rect.height, 1) - .5;
      shell.style.setProperty("--portrait-tilt-x", `${(-y * 3.2).toFixed(2)}deg`);
      shell.style.setProperty("--portrait-tilt-y", `${(x * 3.2).toFixed(2)}deg`);
      image.style.setProperty("--portrait-shift-x", `${(x * -5).toFixed(1)}px`);
      image.style.setProperty("--portrait-shift-y", `${(y * -5).toFixed(1)}px`);
      frame = 0;
    });
  }, { passive: true });
  stage.addEventListener("pointerleave", () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    shell.style.setProperty("--portrait-tilt-x", "0deg");
    shell.style.setProperty("--portrait-tilt-y", "0deg");
    image.style.setProperty("--portrait-shift-x", "0px");
    image.style.setProperty("--portrait-shift-y", "0px");
  }, { passive: true });
})();


/* Portfolio-wide motion system: staggered entrances for every major content group. */
(() => {
  "use strict";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  const selectors = [
    "main > .section .section-heading-row",
    "#skills .toolkit-card", "#skills .skill-group",
    "#projects .project-card", "#experience .timeline-item",
    "#education .education-card", "#certifications .credential-card",
    "#activities .activity-item", "#languages .language-item",
    ".contact-section .contact-layout > *"
  ].join(",");
  const targets = [...document.querySelectorAll(selectors)].filter(el => !el.classList.contains("motion-reveal"));
  targets.forEach((el,index) => {
    el.classList.add("portfolio-motion");
    el.style.setProperty("--portfolio-stagger", `${(index % 5) * 75}ms`);
  });
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("portfolio-motion-in");
      obs.unobserve(entry.target);
    });
  }, {threshold:0.1, rootMargin:"0px 0px -35px 0px"});
  targets.forEach(el => observer.observe(el));
})();


/* Reusable portfolio lobby: enter the site, or return to the welcome screen anytime. */
(() => {
  "use strict";
  const entry = document.getElementById("portfolioEntry");
  const enterButton = document.getElementById("enterPortfolio");
  const returnButton = document.getElementById("lobbyReturn");
  const header = document.querySelector(".topbar");
  const main = document.getElementById("main-content");
  if (!entry || !enterButton || !main) return;

  let transitionTimer = 0;
  let cleanupTimer = 0;
  const canvas = document.getElementById("entryNetwork");
  const ctx = canvas?.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let networkFrame = 0;
  let networkWidth = 0;
  let networkHeight = 0;
  let particles = [];
  const pointer = { x: -1000, y: -1000 };

  const resizeNetwork = () => {
    if (!canvas || !ctx) return;
    const bounds = entry.getBoundingClientRect();
    networkWidth = bounds.width;
    networkHeight = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(networkWidth * ratio);
    canvas.height = Math.round(networkHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(76, Math.max(28, Math.round(networkWidth * networkHeight / 19000)));
    particles = Array.from({length:count}, () => ({
      x:Math.random()*networkWidth, y:Math.random()*networkHeight,
      vx:(Math.random()-.5)*.22, vy:(Math.random()-.5)*.22,
      radius:Math.random()*1.5+.5
    }));
    drawNetwork();
  };

  const drawNetwork = () => {
    if (!ctx || !canvas) return;
    ctx.clearRect(0,0,networkWidth,networkHeight);
    for (let i=0;i<particles.length;i++) {
      const p=particles[i];
      if (!reducedMotion) {
        p.x+=p.vx; p.y+=p.vy;
        if(p.x<0||p.x>networkWidth)p.vx*=-1;
        if(p.y<0||p.y>networkHeight)p.vy*=-1;
      }
      const dx=p.x-pointer.x,dy=p.y-pointer.y;
      const distance=Math.hypot(dx,dy);
      if(distance<150&&!reducedMotion){p.x+=dx/distance*-.12;p.y+=dy/distance*-.12;}
      ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);
      ctx.fillStyle="rgba(255,190,198,.62)";ctx.fill();
      for(let k=i+1;k<particles.length;k++){
        const q=particles[k],gap=Math.hypot(p.x-q.x,p.y-q.y);
        if(gap<138){
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
          ctx.strokeStyle=`rgba(196,133,160,${(1-gap/138)*.16})`;
          ctx.lineWidth=.7;ctx.stroke();
        }
      }
    }
    if(!reducedMotion&&!entry.classList.contains("entry-hidden")&&!entry.classList.contains("entry-leaving")){
      networkFrame=window.requestAnimationFrame(drawNetwork);
    }
  };

  const startNetwork = () => {
    if(!ctx||reducedMotion||networkFrame)return;
    networkFrame=window.requestAnimationFrame(drawNetwork);
  };
  const stopNetwork = () => {
    if(networkFrame){window.cancelAnimationFrame(networkFrame);networkFrame=0;}
  };
  if(canvas&&ctx){
    resizeNetwork();
    if(!reducedMotion)startNetwork();
    window.addEventListener("resize",resizeNetwork,{passive:true});
    entry.addEventListener("pointermove",event=>{
      const bounds=entry.getBoundingClientRect();
      pointer.x=event.clientX-bounds.left;pointer.y=event.clientY-bounds.top;
      const dx=pointer.x-bounds.width/2,dy=pointer.y-bounds.height/2;
      entry.style.setProperty("--entry-content-x",`${dx*.018}px`);
      entry.style.setProperty("--entry-content-y",`${dy*.018}px`);
      entry.style.setProperty("--entry-orbit-x",`${dx*-.12}px`);
      entry.style.setProperty("--entry-orbit-y",`${dy*-.12}px`);
      entry.style.setProperty("--entry-orbit-b-x",`${dx*-.2}px`);
      entry.style.setProperty("--entry-orbit-b-y",`${dy*-.2}px`);
    },{passive:true});
    entry.addEventListener("pointerleave",()=>{
      pointer.x=-1000;pointer.y=-1000;
      ["--entry-content-x","--entry-content-y","--entry-orbit-x","--entry-orbit-y","--entry-orbit-b-x","--entry-orbit-b-y"].forEach(name=>entry.style.setProperty(name,"0px"));
    });
  }
  const enterPortfolio = () => {
    if (entry.classList.contains("entry-leaving") || entry.classList.contains("is-warping")) return;
    window.clearTimeout(transitionTimer);
    enterButton.classList.add("is-entering");
    stopNetwork();
    entry.classList.remove("entry-hidden");
    if (reducedMotion) {
      entry.classList.add("entry-leaving");
      document.body.classList.remove("intro-locked");
      header?.removeAttribute("inert");
      main.removeAttribute("inert");
      transitionTimer = window.setTimeout(() => {
        entry.classList.add("entry-hidden");
        entry.classList.remove("entry-leaving");
        enterButton.classList.remove("is-entering");
        document.querySelector(".hero .hero-actions a")?.focus({preventScroll:true});
      }, 740);
      return;
    }

    // Cinematic software portal: the lobby opens through a luminous gateway.
    window.clearTimeout(cleanupTimer);
    const entryBounds = entry.getBoundingClientRect();
    const buttonBounds = enterButton.getBoundingClientRect();
    const originX = buttonBounds.left + buttonBounds.width / 2 - entryBounds.left;
    const originY = buttonBounds.top + buttonBounds.height / 2 - entryBounds.top;
    entry.style.setProperty("--portal-x", originX + "px");
    entry.style.setProperty("--portal-y", originY + "px");

    const portal = document.createElement("div");
    portal.className = "entry-cinematic-portal";
    portal.setAttribute("aria-hidden", "true");
    portal.innerHTML = '<div class="cinematic-code-field" aria-hidden="true"><div class="holo-panel holo-java"><div class="holo-panel-head"><i></i><i></i><i></i><b>JAVA / BACKEND</b></div><div class="holo-summary">Building reliable application logic</div><div class="holo-code"><span>Java · Spring Boot</span><span>Services · Business logic</span></div><div class="holo-panel-foot">APPLICATION LAYER · 01</div></div><div class="holo-panel holo-api"><div class="holo-panel-head"><i></i><i></i><i></i><b>API / ENGINEERING</b></div><div class="holo-summary">Connecting apps and services</div><div class="holo-code"><span>REST · JSON · HTTP</span><span>Request → response</span></div><div class="holo-panel-foot">CONNECTED SERVICES · 02</div></div><div class="holo-panel holo-ai"><div class="holo-panel-head"><i></i><i></i><i></i><b>AI / DATA</b></div><div class="holo-summary">Turning data into useful insights</div><div class="holo-code"><span>Models · Data</span><span>Patterns · Insights</span></div><div class="holo-panel-foot">INTELLIGENCE LAYER · 03</div></div><div class="holo-panel holo-deploy"><div class="holo-panel-head"><i></i><i></i><i></i><b>CLOUD / DELIVERY</b></div><div class="holo-summary">Taking software projects live</div><div class="holo-code"><span>Build · Test · Deploy</span><span>Pipeline · Live</span></div><div class="holo-panel-foot">DEPLOYMENT LAYER · 04</div></div></div><div class="cinematic-portal-rim"></div><div class="cinematic-portal-core"></div><div class="cinematic-portal-scan"></div><div class="cinematic-portal-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="cinematic-portal-label">OPENING DIGITAL EXPERIENCE</span>';
    entry.appendChild(portal);
    entry.classList.add("is-cinematic-portal", "is-warping");
    enterButton.setAttribute("aria-busy", "true");

    // Reveal the homepage as the portal reaches full scale; finish the full handoff at 2 seconds.
    transitionTimer = window.setTimeout(() => {
      document.body.classList.remove("intro-locked");
      header?.removeAttribute("inert");
      main.removeAttribute("inert");
      main.classList.add("main-arriving");
      entry.classList.add("entry-leaving");
    }, 1180);

    cleanupTimer = window.setTimeout(() => {
      entry.classList.add("entry-hidden");
      entry.classList.remove("entry-leaving", "is-warping", "is-cinematic-portal");
      enterButton.classList.remove("is-entering");
      enterButton.removeAttribute("aria-busy");
      portal.remove();
      main.classList.remove("main-arriving");
      document.querySelector(".hero .hero-actions a")?.focus({preventScroll:true});
    }, 2000);
  };

  const returnToLobby = () => {
    window.clearTimeout(transitionTimer);
    window.clearTimeout(cleanupTimer);
    entry.querySelector(".entry-cinematic-portal")?.remove();
    entry.classList.remove("is-cinematic-portal", "is-warping", "entry-hidden", "entry-leaving");
    enterButton.removeAttribute("aria-busy");
    enterButton.classList.remove("is-entering");
    resizeNetwork();
    startNetwork();
    document.body.classList.add("intro-locked");
    header?.setAttribute("inert", "");
    main.setAttribute("inert", "");
    window.scrollTo({top:0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "auto" : "smooth"});
    window.setTimeout(() => enterButton.focus({preventScroll:true}), 80);
  };

  if(!reducedMotion){
    enterButton.addEventListener("pointermove",event=>{
      const rect=enterButton.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      enterButton.style.setProperty("--cta-x",`${x*5}px`);
      enterButton.style.setProperty("--cta-y",`${y*4}px`);
    },{passive:true});
    enterButton.addEventListener("pointerleave",()=>{
      enterButton.style.setProperty("--cta-x","0px");
      enterButton.style.setProperty("--cta-y","0px");
    });
  }
  enterButton.addEventListener("click", enterPortfolio);
  returnButton?.addEventListener("click", returnToLobby);
  entry.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      enterPortfolio();
    }
  });

  // Resume-page return links open the portfolio directly, bypassing the welcome lobby.
  const openMainPortfolio = new URLSearchParams(window.location.search).get("view") === "portfolio";
  if (openMainPortfolio) {
    window.clearTimeout(transitionTimer);
    entry.classList.add("entry-hidden");
    entry.classList.remove("entry-leaving");
    enterButton.classList.remove("is-entering");
    document.body.classList.remove("intro-locked");
    header?.removeAttribute("inert");
    main.removeAttribute("inert");
    stopNetwork();
    // Consume the one-time resume return flag so a refresh starts at the lobby.
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    document.querySelector(".hero .hero-actions a")?.focus({preventScroll:true});
  } else {
    // A normal visit or refresh must always start at the welcome lobby.
    // Clear stale transition classes left by browser back/forward cache restores
    // or an interrupted animation, then lock the portfolio behind the lobby.
    entry.classList.remove(
      "entry-hidden",
      "entry-leaving",
      "is-warping",
      "is-cinematic-portal"
    );
    entry.querySelector(".entry-cinematic-portal")?.remove();
    enterButton.classList.remove("is-entering");
    enterButton.removeAttribute("aria-busy");
    document.body.classList.add("intro-locked");
    header?.setAttribute("inert", "");
    main.setAttribute("inert", "");
    enterButton.focus({preventScroll:true});
  }
})();

/* System-aware appearance preferences with persistent manual overrides. */
(() => {
  const root = document.documentElement;
  const preference = document.getElementById("themePreference");
  const settings = document.getElementById("themeSettings");
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const applyTheme = mode => {
    const selected = ["system","light","dark"].includes(mode) ? mode : "system";
    const effective = selected === "system" ? (media.matches ? "dark" : "light") : selected;
    root.dataset.themePreference = selected;
    root.dataset.theme = effective;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", effective === "dark" ? "#090909" : "#f5f6f8");
    if (preference && preference.value !== selected) preference.value = selected;
  };
  let saved = "system";
  try { saved = localStorage.getItem("portfolio-theme") || "system"; } catch {}
  applyTheme(saved);
  preference?.addEventListener("change", () => {
    const selected = preference.value;
    try { localStorage.setItem("portfolio-theme", selected); } catch {}
    applyTheme(selected);
  });
  const handleSystemChange = () => {
    let selected = "system";
    try { selected = localStorage.getItem("portfolio-theme") || "system"; } catch {}
    if (selected === "system") applyTheme("system");
  };
  if (media.addEventListener) media.addEventListener("change", handleSystemChange);
  else if (media.addListener) media.addListener(handleSystemChange);
  document.addEventListener("click", event => {
    if (settings?.open && !settings.contains(event.target)) settings.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && settings?.open) settings.open = false;
  });
})();
