/*
  Fridge scanner.

  Photograph the fridge, and a vision model lists what it can see. The names are
  handed back to the app as a "fridge:detected" event, so this file knows nothing
  about recipes, scoring or the pantry.

  The rest of the app works offline. This bit needs the network. In the Android
  build the key is held by the app and this file never sees it; in a browser the
  user supplies their own key, which lives in localStorage on that device only.
*/
(function () {
  "use strict";

  var MODEL = "qwen/qwen3.8-27b";
  var MAX_EDGE = 1280;
  var MAX_ITEMS = 24;

  /* Transport, key handling and JSON digging all live in ai.js. */
  var readKey = WCT.ai.readKey;
  var writeKey = WCT.ai.writeKey;

  /* Things vision models like to name that we cannot cook with. */
  var NOT_FOOD = [
    "shelf", "shelves", "fridge", "freezer", "fridge door", "door", "drawer", "rack",
    "jar", "bottle", "container", "packet", "wrapper", "label", "bag", "box", "carton",
    "plate", "bowl", "tray", "sink", "table", "counter", "wall", "floor", "light",
    "handle", "cutlery", "knife", "fork", "spoon"
  ];

  var SYSTEM = [
    "You are a kitchen inventory scanner.",
    "Look at a photo of a fridge, freezer, cupboard, counter or shopping bag and list",
    "the food ingredients you can actually identify.",
    'Reply with JSON only, no prose: {"ingredients":["eggs","milk"]}.',
    "Rules:",
    "use short lowercase British English names (aubergine, courgette, yogurt, peppers);",
    "one or two words each, no quantities, no brands and no packaging descriptions;",
    "merge duplicates;",
    "skip anything that is not food (shelves, jars with unreadable labels, drinks);",
    "omit anything you are not reasonably confident about;",
    "at most 24 items."
  ].join(" ");

  var ui = {};
  var detected = [];
  var busy = false;
  var photoShown = false;

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- api key ---------- */

  function openKeyPanel(focus) {
    ui.keyPanel.hidden = false;
    ui.keyInput.value = readKey();
    ui.keyForget.hidden = !readKey();
    if (focus) ui.keyInput.focus();
  }

  function closeKeyPanel() {
    ui.keyPanel.hidden = true;
  }

  /* ---------- panel plumbing ---------- */

  function setStatus(text, kind) {
    ui.status.textContent = text;
    ui.status.dataset.kind = kind || "";
    ui.spin.hidden = kind !== "working";
    ui.photoWrap.classList.toggle("is-working", kind === "working");
  }

  function showActions(apply, retry) {
    ui.actions.hidden = false;
    ui.apply.hidden = !apply;
    ui.retry.hidden = !retry;
  }

  function hideActions() {
    ui.actions.hidden = true;
  }

  function openPanel() {
    ui.panel.hidden = false;
  }

  function closePanel() {
    ui.panel.hidden = true;
    ui.results.innerHTML = "";
    detected = [];
    photoShown = false;
    ui.photo.removeAttribute("src");
    ui.photoWrap.hidden = true;
    hideActions();
  }

  function resetForNewPhoto() {
    hideActions();
    ui.results.innerHTML = "";
    detected = [];
    photoShown = false;
    ui.photo.removeAttribute("src");
    ui.photoWrap.hidden = true;
  }

  /* ---------- image ---------- */

  function canvasToJpeg(source, width, height) {
    var scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    var w = Math.max(1, Math.round(width * scale));
    var h = Math.max(1, Math.round(height * scale));

    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;

    var ctx = canvas.getContext("2d");
    ctx.drawImage(source, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.82);
  }

  function shrink(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file).then(function (bitmap) {
        try {
          return canvasToJpeg(bitmap, bitmap.width, bitmap.height);
        } finally {
          if (bitmap.close) bitmap.close();
        }
      });
    }

    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          resolve(canvasToJpeg(img, img.naturalWidth, img.naturalHeight));
        } catch (e) {
          reject(e);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("That file isn't an image I can read."));
      };
      img.src = url;
    });
  }

  /* ---------- groq ---------- */

  function buildPayload(dataUrl) {
    return {
      model: MODEL,
      max_completion_tokens: 1000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: [
            { type: "text", text: "List the food ingredients visible in this photo." },
            { type: "image_url", image_url: { url: dataUrl } }
          ]
        }
      ]
    };
  }

  function ask(dataUrl) {
    return WCT.ai.complete(buildPayload(dataUrl)).then(function (content) {
      var parsed = WCT.ai.parseJson(content);
      if (!parsed) throw new Error("I couldn't read the ingredient list.");
      return parsed;
    });
  }

  function listFrom(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (!parsed || typeof parsed !== "object") return [];

    var keys = ["ingredients", "ingredient", "items", "food", "foods", "list", "results"];
    for (var i = 0; i < keys.length; i++) {
      if (Array.isArray(parsed[keys[i]])) return parsed[keys[i]];
    }

    var own = Object.keys(parsed);
    if (own.length === 1 && Array.isArray(parsed[own[0]])) return parsed[own[0]];
    return [];
  }

  function cleanName(raw) {
    var s = String(raw == null ? "" : raw).toLowerCase().trim();
    if (!s) return "";

    s = s.replace(/^[\s\-*•·]+/, "");
    s = s.replace(/[.!;,]+$/, "");
    s = s.replace(/^\d+(?:\.\d+)?\s*(?:x|×)?\s*/, "");
    s = s.replace(/\s*\([^)]*\)\s*/g, " ");
    s = s.replace(/\b(?:packet|tin|can|jar|bunch|bag|box|punnet)(?: of)?\b/g, " ");
    s = s.replace(/\b(?:some|a few|two|three|four|five|half|one)\b/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    s = s.replace(/^of\s+/, "");

    if (!s || s.length > 40) return "";
    return s;
  }

  function normalise(parsed) {
    var raw = listFrom(parsed).slice(0, MAX_ITEMS * 2);
    var seen = new Set();
    var out = [];

    raw.forEach(function (entry) {
      var name = cleanName(typeof entry === "string" ? entry : entry && entry.name);
      if (!name || NOT_FOOD.indexOf(name) !== -1) return;

      /* "egg" and "eggs" are the same chip in the review list. */
      var key = name.replace(/s$/, "");
      if (seen.has(key)) return;
      seen.add(key);
      out.push(name);
    });

    return out.slice(0, MAX_ITEMS);
  }

  /* ---------- results ---------- */

  function renderResults(items) {
    ui.results.innerHTML = items.map(function (name, index) {
      return '<button type="button" class="chip chip--pick is-on" data-i="' + index +
        '" aria-pressed="true">' + escapeHtml(name) + "</button>";
    }).join("");
    updateApplyLabel();
  }

  function selectedNames() {
    return Array.prototype.map.call(
      ui.results.querySelectorAll(".chip--pick.is-on"),
      function (chip) {
        return detected[Number(chip.dataset.i)];
      }
    ).filter(Boolean);
  }

  function updateApplyLabel() {
    var n = selectedNames().length;
    ui.apply.textContent = n ? "Add " + n + (n === 1 ? " item" : " items") : "Add nothing";
    ui.apply.disabled = !n;
  }

  /* ---------- flow ---------- */

  function analyse(file) {
    if (busy) return;

    if (!WCT.ai.hasKey()) {
      openKeyPanel(true);
      setStatus("Add your Groq key first. It stays on this device.", "error");
      openPanel();
      return;
    }

    busy = true;
    closeKeyPanel();
    openPanel();
    resetForNewPhoto();
    setStatus("Reading your fridge…", "working");

    shrink(file).then(function (dataUrl) {
      ui.photo.src = dataUrl;
      ui.photoWrap.hidden = false;
      photoShown = true;
      return ask(dataUrl);
    }).then(function (parsed) {
      var items = normalise(parsed);
      if (!items.length) {
        setStatus("I couldn't spot any food. Try again with more light, or hold the phone closer.", "error");
        showActions(false, true);
        return;
      }
      detected = items;
      renderResults(items);
      setStatus("Found " + items.length + (items.length === 1 ? " thing" : " things") +
        ". Untick anything that isn't right.", "done");
      showActions(true, true);
    }).catch(function (err) {
      handleError(err);
    }).then(function () {
      busy = false;
    });
  }

  function handleError(err) {
    if (err && err.name === "AbortError") {
      setStatus("That took too long. Check your signal and try again.", "error");
    } else if (err instanceof WCT.ai.ApiError) {
      if (err.status === 401 || err.status === 403) {
        if (WCT.ai.useBuiltInKey()) {
          setStatus("Scanning isn't available right now. You can still add ingredients by hand.", "error");
        } else {
          setStatus("Groq rejected that key. Check it and try again.", "error");
          openKeyPanel(true);
        }
      } else if (err.status === 429) {
        setStatus("Groq is rate-limiting you. Give it a minute, then retry.", "error");
      } else if (err.status === 400) {
        setStatus("Groq didn't like the request" + WCT.ai.reasonFrom(err.body) + ".", "error");
      } else if (err.status === 413) {
        setStatus("That photo is too big for Groq. Try again.", "error");
      } else {
        setStatus("Groq had a wobble (" + err.status + "). Try again in a moment.", "error");
      }
    } else if (err instanceof TypeError) {
      setStatus("Couldn't reach Groq. Check your connection and try again.", "error");
    } else {
      setStatus((err && err.message) || "Something went wrong.", "error");
    }

    if (!photoShown) ui.photoWrap.hidden = true;
    showActions(false, photoShown);
  }

  /* ---------- wiring ---------- */

  function init() {
    ui.panel = byId("scanPanel");
    ui.photoWrap = byId("scanPhotoWrap");
    ui.photo = byId("scanPhoto");
    ui.spin = byId("scanSpin");
    ui.status = byId("scanStatus");
    ui.results = byId("scanResults");
    ui.actions = byId("scanActions");
    ui.apply = byId("scanApply");
    ui.retry = byId("scanRetry");
    ui.close = byId("scanClose");
    ui.trigger = byId("scanStart");
    ui.file = byId("scanFile");
    ui.keyPanel = byId("keyPanel");
    ui.keyInput = byId("keyInput");
    ui.keySave = byId("keySave");
    ui.keyForget = byId("keyForget");
    ui.keyClose = byId("keyClose");

    if (!ui.panel || !ui.file) return;

    /*
     * The chef shares the same key, so when it needs one it borrows this panel
     * rather than growing a second copy of it.
     */
    WCT.ai.askForKey = function () {
      openKeyPanel(true);
      if (ui.keyPanel.scrollIntoView) {
        ui.keyPanel.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    };

    ui.trigger.addEventListener("click", function () {
      if (WCT.ai.hasKey()) {
        ui.file.value = "";
        ui.file.click();
      } else {
        openKeyPanel(true);
        setStatus("Paste a Groq API key to scan. Everything else still works without one.", "error");
        openPanel();
      }
    });

    ui.file.addEventListener("change", function () {
      var file = ui.file.files && ui.file.files[0];
      if (file) analyse(file);
    });

    ui.results.addEventListener("click", function (e) {
      var chip = e.target.closest(".chip--pick");
      if (!chip) return;
      var on = chip.classList.toggle("is-on");
      chip.setAttribute("aria-pressed", String(on));
      updateApplyLabel();
    });

    ui.apply.addEventListener("click", function () {
      var items = selectedNames();
      if (!items.length) return;
      document.dispatchEvent(new CustomEvent("fridge:detected", { detail: { items: items } }));
      closePanel();
    });

    ui.retry.addEventListener("click", function () {
      ui.file.value = "";
      ui.file.click();
    });

    ui.close.addEventListener("click", closePanel);

    ui.keySave.addEventListener("click", function () {
      var value = ui.keyInput.value.trim();
      if (!value) {
        setStatus("That key is empty.", "error");
        return;
      }
      writeKey(value);
      closeKeyPanel();
      setStatus("Key saved. You're good to go.", "done");
      showActions(false, false);
      hideActions();
      ui.trigger.focus();
    });

    ui.keyForget.addEventListener("click", function () {
      writeKey("");
      ui.keyInput.value = "";
      ui.keyForget.hidden = true;
      setStatus("Key removed.", "done");
    });

    ui.keyClose.addEventListener("click", closeKeyPanel);

    ui.keyInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        ui.keySave.click();
      }
    });

    ui.file.addEventListener("click", function (e) {
      /* let the same file be re-picked after an error */
      e.target.value = "";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
