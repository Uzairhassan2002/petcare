"use strict";

(function () {
  var csrf = document.body.getAttribute("data-csrf") || "";

  /* ---------------------------------------------------------- sidebar */
  var menuBtn = document.querySelector("[data-admin-menu]");
  var sidebar = document.getElementById("adminSidebar");
  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", function () {
      sidebar.classList.toggle("is-open");
    });
    document.addEventListener("click", function (event) {
      if (!sidebar.classList.contains("is-open")) return;
      if (sidebar.contains(event.target) || menuBtn.contains(event.target)) return;
      sidebar.classList.remove("is-open");
    });
  }

  /* ---------------------------------------------------------- confirm */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-confirm]"), function (form) {
    form.addEventListener("submit", function (event) {
      if (!window.confirm(form.getAttribute("data-confirm"))) event.preventDefault();
    });
  });

  /* ---------------------------------------------------------- copy */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-copy-url]"), function (btn) {
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy-url")).then(function () {
        var prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = prev; }, 1500);
      });
    });
  });

  /* ---------------------------------------------------------- uploads */
  function uploadFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("No file selected."));
      if (!/^image\//.test(file.type)) return reject(new Error("Please choose an image file."));
      if (file.size > 8 * 1024 * 1024) return reject(new Error("Image must be under 8 MB."));
      var reader = new FileReader();
      reader.onload = function () {
        fetch("/admin/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, data: reader.result, csrf: csrf })
        })
          .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
          .then(function (result) {
            if (!result.ok || !result.data.ok) throw new Error(result.data.error || "Upload failed.");
            resolve(result.data);
          })
          .catch(reject);
      };
      reader.onerror = function () { reject(new Error("Could not read that file.")); };
      reader.readAsDataURL(file);
    });
  }

  /* cover upload inside the editor */
  var coverInput = document.querySelector("[data-upload-cover]");
  var coverField = document.querySelector("[data-cover-input]");
  var coverPreview = document.querySelector("[data-cover-preview]");
  var uploadNote = document.querySelector("[data-upload-note]");

  function setNote(text, isError) {
    if (!uploadNote) return;
    uploadNote.textContent = text;
    uploadNote.style.color = isError ? "#b33a3a" : "";
  }

  if (coverInput) {
    coverInput.addEventListener("change", function () {
      var file = coverInput.files && coverInput.files[0];
      if (!file) return;
      setNote("Uploading\u2026", false);
      uploadFile(file)
        .then(function (data) {
          if (coverField) coverField.value = data.url;
          if (coverPreview) {
            coverPreview.classList.add("has-image");
            coverPreview.innerHTML = "";
            var img = document.createElement("img");
            img.src = data.url;
            img.alt = "";
            coverPreview.appendChild(img);
          }
          setNote("Uploaded. Remember to save the post.", false);
        })
        .catch(function (err) { setNote(err.message, true); });
    });
  }

  if (coverField && coverPreview) {
    coverField.addEventListener("change", function () {
      var url = coverField.value.trim();
      if (!url) {
        coverPreview.classList.remove("has-image");
        coverPreview.innerHTML = "<span>No image selected</span>";
        return;
      }
      coverPreview.classList.add("has-image");
      coverPreview.innerHTML = "";
      var img = document.createElement("img");
      img.src = url;
      img.alt = "";
      coverPreview.appendChild(img);
    });
  }

  /* media library uploads */
  var mediaInput = document.querySelector("[data-upload-media]");
  var mediaResult = document.querySelector("[data-upload-result]");
  var dropzone = document.querySelector("[data-dropzone]");

  function handleMediaFile(file) {
    if (!file) return;
    if (mediaResult) mediaResult.textContent = "Uploading\u2026";
    uploadFile(file)
      .then(function (data) {
        if (mediaResult) {
          mediaResult.innerHTML =
            'Uploaded! <a href="' + data.url + '" target="_blank" rel="noopener">Open image</a> \u00b7 <button type="button" class="copy-url" data-copied-url="' + data.url + '">Copy URL</button>';
          var copyBtn = mediaResult.querySelector("[data-copied-url]");
          if (copyBtn) {
            copyBtn.addEventListener("click", function () {
              copyText(data.url).then(function () { copyBtn.textContent = "Copied!"; });
            });
          }
        }
        setTimeout(function () { window.location.reload(); }, 1200);
      })
      .catch(function (err) {
        if (mediaResult) mediaResult.textContent = err.message;
      });
  }

  if (mediaInput) {
    mediaInput.addEventListener("change", function () {
      handleMediaFile(mediaInput.files && mediaInput.files[0]);
    });
  }

  if (dropzone) {
    ["dragenter", "dragover"].forEach(function (name) {
      dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (name) {
      dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        dropzone.classList.remove("is-dragover");
      });
    });
    dropzone.addEventListener("drop", function (event) {
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      handleMediaFile(file);
    });
  }

  /* ---------------------------------------------------------- editor tools */
  var editor = document.querySelector("[data-content]");
  var wordCount = document.querySelector("[data-wordcount]");

  function updateWords() {
    if (!editor || !wordCount) return;
    var words = editor.value.trim().split(/\s+/).filter(Boolean).length;
    wordCount.textContent = words + (words === 1 ? " word" : " words");
  }

  if (editor) {
    editor.addEventListener("input", updateWords);
    updateWords();
  }

  function insertAtCursor(text, wrap) {
    if (!editor) return;
    var start = editor.selectionStart;
    var end = editor.selectionEnd;
    var selected = editor.value.slice(start, end);
    var insert;
    if (wrap) {
      insert = wrap + (selected || "text") + wrap;
    } else {
      insert = text + selected;
    }
    editor.value = editor.value.slice(0, start) + insert + editor.value.slice(end);
    var cursor = start + insert.length;
    editor.focus();
    editor.setSelectionRange(cursor, cursor);
    updateWords();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-md]"), function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-md");
      if (kind === "h2") insertAtCursor("## ", false);
      else if (kind === "bold") insertAtCursor("", "**");
      else if (kind === "italic") insertAtCursor("", "*");
      else if (kind === "link") {
        /* handled by the dedicated link handler below */
      }
      else if (kind === "ul") insertAtCursor("- ", false);
      else if (kind === "ol") insertAtCursor("1. ", false);
      else if (kind === "quote") insertAtCursor("> ", false);
      else if (kind === "image") insertAtCursor("![alt text](https://)", false);
    });
  });

  /* special handling for link: wrap the selection as [selection](url) */
  var linkBtn = document.querySelector('[data-md="link"]');
  if (linkBtn) {
    linkBtn.addEventListener("click", function (event) {
      event.stopImmediatePropagation();
      if (!editor) return;
      var start = editor.selectionStart;
      var end = editor.selectionEnd;
      var selected = editor.value.slice(start, end) || "link text";
      var insert = "[" + selected + "](https://)";
      editor.value = editor.value.slice(0, start) + insert + editor.value.slice(end);
      var pos = start + insert.length - 1;
      editor.focus();
      editor.setSelectionRange(pos, pos);
      updateWords();
    });
  }

  /* slug suggestion */
  var titleInput = document.querySelector("[data-title-input]");
  var slugInput = document.querySelector("[data-slug-input]");
  var slugTouched = false;

  function slugify(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  if (slugInput) {
    slugInput.addEventListener("input", function () { slugTouched = Boolean(slugInput.value.trim()); });
    if (slugInput.value) slugTouched = true;
  }

  if (titleInput && slugInput) {
    titleInput.addEventListener("input", function () {
      if (!slugTouched) slugInput.value = slugify(titleInput.value);
    });
  }

  /* auto-hide flash alerts */
  Array.prototype.forEach.call(document.querySelectorAll(".alert--success"), function (alert) {
    setTimeout(function () {
      alert.style.transition = "opacity .4s ease";
      alert.style.opacity = "0";
      setTimeout(function () { alert.remove(); }, 450);
    }, 4000);
  });
})();
