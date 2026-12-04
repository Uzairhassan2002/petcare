"use strict";

(function () {
  var root = document.documentElement;

  /* ---------------------------------------------------------- theme */
  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function activeTheme() {
    return root.getAttribute("data-theme") || systemTheme();
  }

  var themeToggles = document.querySelectorAll("[data-theme-toggle]");
  Array.prototype.forEach.call(themeToggles, function (btn) {
    btn.addEventListener("click", function () {
      var next = activeTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("ph-theme", next);
      } catch (e) {}
    });
  });

  /* ---------------------------------------------------------- header */
  var header = document.getElementById("siteHeader");
  var toTop = document.querySelector("[data-to-top]");
  var progress = document.getElementById("progressBar");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (toTop) toTop.classList.toggle("is-visible", y > 700);
    if (progress) {
      var height = document.documentElement.scrollHeight - window.innerHeight;
      var pct = height > 0 ? Math.min(100, (y / height) * 100) : 0;
      progress.style.width = pct + "%";
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------------------------------------------------------- mobile nav */
  var navToggle = document.querySelector("[data-nav-toggle]");
  var drawer = document.getElementById("mobileDrawer");
  if (navToggle && drawer) {
    navToggle.addEventListener("click", function () {
      var open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!open));
      navToggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      drawer.hidden = open;
    });
    Array.prototype.forEach.call(drawer.querySelectorAll("a"), function (link) {
      link.addEventListener("click", function () {
        drawer.hidden = true;
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------------------------------------------------------- search overlay */
  var overlay = document.getElementById("searchOverlay");
  var searchInput = overlay ? overlay.querySelector("[data-search-input]") : null;
  var lastFocused = null;

  function openSearch() {
    if (!overlay) return;
    lastFocused = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    if (searchInput) setTimeout(function () { searchInput.focus(); }, 30);
  }

  function closeSearch() {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-search-open]"), function (btn) {
    btn.addEventListener("click", openSearch);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-search-close]"), function (btn) {
    btn.addEventListener("click", closeSearch);
  });
  if (overlay) {
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeSearch();
    });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (overlay && !overlay.hidden) closeSearch();
      if (drawer && !drawer.hidden) {
        drawer.hidden = true;
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      }
    }
    if ((event.key === "/" || (event.key === "k" && (event.metaKey || event.ctrlKey))) && overlay && overlay.hidden) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        event.preventDefault();
        openSearch();
      }
    }
  });

  /* ---------------------------------------------------------- copy helpers */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-copy-url]"), function (btn) {
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy-url")).then(function () {
        var previous = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = previous; }, 1800);
      });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
    btn.addEventListener("click", function () {
      var block = btn.closest(".code-block");
      var code = block ? block.querySelector("code") : null;
      if (!code) return;
      copyText(code.textContent).then(function () {
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = "Copy"; }, 1800);
      });
    });
  });

  var shareBtn = document.querySelector("[data-share]");
  if (shareBtn && navigator.share) {
    shareBtn.addEventListener("click", function () {
      navigator.share({ title: document.title, url: window.location.href }).catch(function () {});
    });
  } else if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      copyText(window.location.href).then(function () {
        var prev = shareBtn.textContent;
        shareBtn.textContent = "Link copied";
        setTimeout(function () { shareBtn.textContent = prev; }, 1800);
      });
    });
  }

  /* ---------------------------------------------------------- newsletter */
  Array.prototype.forEach.call(document.querySelectorAll("[data-newsletter-form]"), function (form) {
    var note = form.querySelector("[data-form-note]");
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = form.querySelector('input[type="email"]');
      if (!email || !email.value.trim()) {
        if (note) { note.textContent = "Please enter your email address."; note.className = "form-note is-error"; }
        return;
      }
      var original = button ? button.textContent : "";
      if (button) { button.disabled = true; button.textContent = "Joining\u2026"; }

      fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: email.value.trim(), source: "website" })
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (result) {
          if (!result.ok || !result.data.ok) throw new Error(result.data.error || "Something went wrong.");
          if (note) {
            note.textContent = result.data.message || "You are in! Check your inbox.";
            note.className = "form-note is-success";
          }
          form.classList.add("is-success");
          email.value = "";
        })
        .catch(function (err) {
          if (note) {
            note.textContent = err.message || "Could not subscribe. Please try again.";
            note.className = "form-note is-error";
          }
          form.classList.add("is-error");
        })
        .then(function () {
          if (button) { button.disabled = false; button.textContent = original; }
        });
    });
  });

  /* ---------------------------------------------------------- TOC scrollspy */
  var tocLinks = document.querySelectorAll(".toc a");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var map = {};
    Array.prototype.forEach.call(tocLinks, function (link) {
      var id = (link.getAttribute("href") || "").replace(/^#/, "");
      if (id) map[id] = link;
    });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && map[entry.target.id]) {
            Array.prototype.forEach.call(tocLinks, function (l) { l.classList.remove("is-active"); });
            map[entry.target.id].classList.add("is-active");
          }
        });
      },
      { rootMargin: "-90px 0px -70% 0px", threshold: 0 }
    );
    Array.prototype.forEach.call(document.querySelectorAll(".prose h2, .prose h3"), function (heading) {
      if (heading.id) observer.observe(heading);
    });
  }
})();
