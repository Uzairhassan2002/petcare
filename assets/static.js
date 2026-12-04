/* PetsCare static-site helper (no backend). */
(function () {
  "use strict";

  /* Newsletter forms */
  Array.prototype.forEach.call(document.querySelectorAll("[data-static-newsletter]"), function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var note = form.querySelector("[data-form-note], .newsletter-form__note");
      if (note) {
        note.textContent = "This is a static copy. Connect a form service (Formspree, Netlify Forms) to collect emails.";
        note.className = "form-note is-error";
      }
    });
  });

  /* Contact form */
  Array.prototype.forEach.call(document.querySelectorAll("[data-static-contact]"), function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = form.getAttribute("data-email") || "hello@example.com";
      var note = form.querySelector(".form-note");
      if (note) {
        note.innerHTML = 'This is a static copy, so the form cannot send. Email <a href="mailto:' + email + '">' + email + "</a> instead.";
        note.className = "form-note is-error";
      }
    });
  });

  /* Client-side search/filter for blog.html?q=... */
  if (/blog\.html$/.test(location.pathname)) {
    var params = new URLSearchParams(location.search);
    var q = (params.get("q") || "").trim().toLowerCase();
    var sort = (params.get("sort") || "").trim().toLowerCase();
    var cards = Array.prototype.slice.call(document.querySelectorAll(".card--post"));

    if (sort === "popular" && cards.length) {
      cards.sort(function (a, b) {
        var av = parseInt(a.getAttribute("data-views") || "0", 10);
        var bv = parseInt(b.getAttribute("data-views") || "0", 10);
        return bv - av;
      });
      var grid = document.querySelector(".post-grid");
      if (grid) cards.forEach(function (c) { grid.appendChild(c); });
    }

    if (q) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = card.textContent.toLowerCase().indexOf(q) !== -1;
        card.style.display = match ? "" : "none";
        if (match) shown++;
      });
      if (!shown) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML = '<span>\uD83D\uDD0D</span><h2>No guides found</h2><p>Try a shorter search, or browse all guides.</p><a class="btn btn--primary" href="blog.html">Browse all guides</a>';
        var container = document.querySelector(".post-grid");
        if (container && container.parentNode) {
          container.parentNode.insertBefore(empty, container);
          container.style.display = "none";
        }
      }
    }
  }
})();
