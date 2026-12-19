// Dilshan Ansari — lightweight portfolio interactions
// No heavy libraries. Everything below degrades to plain HTML when JS is off.
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var year = new Date().getFullYear();

  document.documentElement.classList.remove("no-js");

  document.querySelectorAll(".year").forEach(function (el) {
    el.textContent = year;
  });

  /* Current page in the nav. */
  var self = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a[href]").forEach(function (a) {
    var href = a.getAttribute("href");
    if (!href || href.indexOf("http") === 0) return;
    var target = href.split("#")[0];
    if (target === self || (self === "index.html" && target === "index.html")) {
      a.setAttribute("aria-current", "page");
    }
  });

  /* Scroll progress. */
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  function updateProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  /* Mobile menu. */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        links.classList.remove("open");
        toggle.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) {
        links.classList.remove("open");
        toggle.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* Scroll reveals: hidden only when JS marks .pre, so no-JS stays readable. */
  var revealTargets = document.querySelectorAll(
    ".fade, .story-section, .story-card, .proj, .card, .skill, .contact-card, .post, .article, .scroll-in, .step, .stat-strip > *, .hero-actions, .role-switch, .hero-bottom, .scroll-cue"
  );
  var revealAll = function () {
    revealTargets.forEach(function (el) { el.classList.add("in", "visible"); });
  };

  /* Small stagger inside grids so groups arrive as a set, not one block. */
  document.querySelectorAll(".story-cards, .grid2, .grid3, .steps, .stat-strip").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (el, i) {
      if (i < 6) el.style.setProperty("--reveal-delay", (i * 70) + "ms");
    });
  });

  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in", "visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });

    revealTargets.forEach(function (el) { el.classList.add("pre"); io.observe(el); });

    /* Reveal what is already visible on load; avoids a blank hero or first section. */
    requestAnimationFrame(function () {
      revealTargets.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
          el.classList.add("in", "visible");
          io.unobserve(el);
        }
      });
    });
  } else {
    revealAll();
  }

  /* Very light parallax for the decorative story orbs. */
  var parallaxEls = document.querySelectorAll(".story-art");
  var tickParallax = function () {
    if (reduce) return;
    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var center = r.top + r.height / 2;
      var offset = (center - window.innerHeight / 2) / window.innerHeight;
      el.style.setProperty("--parallax", (offset * -14).toFixed(2) + "px");
    });
  };
  window.addEventListener("scroll", tickParallax, { passive: true });
  window.addEventListener("resize", tickParallax);
  tickParallax();

  /* Custom play cursor: desktop fine pointers only; touch keeps the native cursor. */
  if (finePointer) {
    var cursor = document.createElement("div");
    cursor.className = "custom-cursor";
    cursor.setAttribute("aria-hidden", "true");
    var ring = document.createElement("div");
    ring.className = "custom-cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);
    document.body.appendChild(ring);
    document.body.classList.add("has-custom-cursor");

    var cx = window.innerWidth / 2;
    var cy = window.innerHeight / 2;
    var hx = cx;
    var hy = cy;
    var cursorReady = false;

    function placeCursor() {
      hx += (cx - hx) * 0.18;
      hy += (cy - hy) * 0.18;
      cursor.style.transform = "translate3d(" + (hx - 35) + "px," + (hy - 35) + "px,0)";
      ring.style.transform = "translate3d(" + (hx - 46) + "px," + (hy - 46) + "px,0)";
      requestAnimationFrame(placeCursor);
    }
    requestAnimationFrame(placeCursor);

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      cx = e.clientX;
      cy = e.clientY;
      if (!cursorReady) {
        cursorReady = true;
        cursor.style.opacity = "1";
        ring.style.opacity = "1";
      }
      var onField = e.target.closest && e.target.closest("input, textarea, [contenteditable='true']");
      cursor.classList.toggle("is-hidden", Boolean(onField));
      ring.classList.toggle("is-hidden", Boolean(onField));
    }, { passive: true });

    document.addEventListener("pointerover", function (e) {
      if (!e.target.closest || !e.target.closest("a, button, .proj, .card, .story-card, .role-switch button, .stack-dots button, .ph")) return;
      cursor.classList.add("is-active");
      ring.classList.add("is-active");
    });

    document.addEventListener("pointerout", function (e) {
      if (!e.target.closest || !e.target.closest("a, button, .proj, .card, .story-card, .role-switch button, .stack-dots button, .ph")) return;
      cursor.classList.remove("is-active");
      ring.classList.remove("is-active");
    });

    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      cursor.classList.add("is-down");
      window.setTimeout(function () { cursor.classList.remove("is-down"); }, 180);
      var burst = document.createElement("div");
      burst.className = "cursor-burst";
      burst.style.left = e.clientX + "px";
      burst.style.top = e.clientY + "px";
      document.body.appendChild(burst);
      window.setTimeout(function () { burst.remove(); }, 760);
    });

    document.addEventListener("pointerleave", function () {
      cursor.classList.add("is-hidden");
      ring.classList.add("is-hidden");
    });

    document.addEventListener("pointerenter", function () {
      cursor.classList.remove("is-hidden");
      ring.classList.remove("is-hidden");
    });
  }

  /* Home hero role switcher: short, real answers, no typing gimmick. */
  document.querySelectorAll(".role-switch button").forEach(function (button) {
    button.addEventListener("click", function () {
      var active = button.closest(".role-switch");
      var copy = document.getElementById(active.getAttribute("data-copy"));
      if (!copy) return;
      document.querySelectorAll(".role-switch button").forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      copy.classList.add("is-changing");
      window.setTimeout(function () {
        copy.textContent = button.getAttribute("data-copy-text") || copy.textContent;
        copy.classList.remove("is-changing");
      }, 180);
    });
  });

  /* Photo stack (gallery page). */
  var stack = document.getElementById("stack");
  var stackDots = document.getElementById("stackDots");
  if (stack && stackDots) {
    var images = (stack.getAttribute("data-imgs") || "").split(",").filter(Boolean);
    var cards = [];
    var buttons = [];
    var current = 0;

    images.forEach(function (src, i) {
      var card = document.createElement("div");
      card.className = "stack-card";
      var img = document.createElement("img");
      img.src = src.trim();
      img.alt = "Dilshan Ansari photo " + (i + 1);
      img.loading = "lazy";
      card.appendChild(img);
      stack.appendChild(card);

      var dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Show photo " + (i + 1));
      dot.addEventListener("click", function () {
        current = i;
        renderStack();
      });
      stackDots.appendChild(dot);
      cards.push(card);
      buttons.push(dot);
    });

    function renderStack() {
      cards.forEach(function (card, i) {
        var offset = (i - current + images.length) % images.length;
        if (offset > images.length / 2) offset -= images.length;
        card.style.opacity = String(Math.max(0.1, 1 - Math.abs(offset) * 0.25));
        card.style.transform =
          "translateX(" + (offset * 58) + "px) translateZ(" + (-Math.abs(offset) * 80) + "px) rotateY(" +
          (-offset * 4) + "deg) scale(" + (1 - Math.abs(offset) * 0.06) + ")";
        card.style.zIndex = String(20 - Math.abs(offset));
        card.classList.toggle("active", offset === 0);
      });
      buttons.forEach(function (button, i) {
        button.classList.toggle("active", i === current);
      });
    }

    if (images.length) {
      renderStack();
      if (!reduce && finePointer) {
        window.setInterval(function () {
          var rect = stack.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0 && !document.hidden) {
            current = (current + 1) % images.length;
            renderStack();
          }
        }, 3800);
      }
    }
  }

  /* Photo grid -> simple accessible lightbox. */
  var galleryImages = Array.prototype.slice.call(document.querySelectorAll(".ph img"));
  if (galleryImages.length) {
    var lightbox = document.createElement("div");
    lightbox.className = "photo-lightbox";
    lightbox.hidden = true;
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Photo viewer");
    lightbox.innerHTML =
      '<div class="lightbox-stage">' +
      '<button class="lightbox-close" type="button" aria-label="Close photo">&times;</button>' +
      '<img class="lightbox-image" alt="">' +
      '<p class="lightbox-caption"></p>' +
      "</div>";
    document.body.appendChild(lightbox);

    var lightboxImage = lightbox.querySelector(".lightbox-image");
    var lightboxCaption = lightbox.querySelector(".lightbox-caption");
    var lastFocus = null;

    function closeLightbox() {
      lightbox.hidden = true;
      if (lastFocus) lastFocus.focus();
    }

    galleryImages.forEach(function (img, i) {
      var card = img.closest(".ph");
      if (!card) return;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", "Open photo " + (i + 1));

      function open() {
        lastFocus = document.activeElement;
        lightboxImage.src = img.currentSrc || img.src;
        lightboxImage.alt = img.alt || "Dilshan Ansari photo";
        lightboxCaption.textContent = "Photo " + (i + 1) + " · Dilshan Ansari";
        lightbox.hidden = false;
        lightbox.querySelector(".lightbox-close").focus();
      }

      card.addEventListener("click", open);
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    lightbox.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
    });
  }

  /* Small click sound (synthesised, no asset). */
  var clickAudio = null;
  var lastTap = 0;
  document.addEventListener("click", function (e) {
    if (reduce || !e.target.closest("a, button, [role='button']")) return;
    var now = Date.now();
    if (now - lastTap < 85) return;
    lastTap = now;
    try {
      clickAudio = clickAudio || new (window.AudioContext || window.webkitAudioContext)();
      if (clickAudio.state === "suspended") clickAudio.resume();
      var osc = clickAudio.createOscillator();
      var gain = clickAudio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, clickAudio.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, clickAudio.currentTime + 0.055);
      gain.gain.setValueAtTime(0.025, clickAudio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, clickAudio.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(clickAudio.destination);
      osc.start();
      osc.stop(clickAudio.currentTime + 0.075);
    } catch (err) { /* audio is optional */ }
  });
})();