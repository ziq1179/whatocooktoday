(function () {
  "use strict";

  var PREFS_KEY = "wct.prefs.v1";
  var HISTORY_KEY = "wct.history.v1";
  var CHEF_RECENT_KEY = "wct.chef.recent.v1";

  var TIMES = [
    { value: 15, label: "15 min" },
    { value: 25, label: "25 min" },
    { value: 40, label: "40 min" },
    { value: 60, label: "1 hour" },
    { value: 9999, label: "No rush" }
  ];
  var EFFORTS = ["low", "medium", "high"];
  var COSTS = [1, 2, 3];

  var MEALS = [
    { value: "breakfast", label: "Breakfast" },
    { value: "lunch", label: "Lunch" },
    { value: "dinner", label: "Dinner" }
  ];

  var EFFORT_LABEL = { low: "Low", medium: "Medium", high: "High" };
  var EFFORT_PHRASE = {
    low: "barely any chopping",
    medium: "a bit of proper cooking",
    high: "worth the washing up"
  };
  var COST_LABEL = { 1: "£", 2: "££", 3: "£££" };
  var COST_TITLE = { 1: "Cheap", 2: "Midweek", 3: "A treat" };
  var COST_NAME = { 1: "cheap", 2: "midweek", 3: "a treat" };

  var PANTRY_CHIPS = [
    "eggs", "chicken", "beef", "pasta", "rice", "noodles", "potatoes",
    "bread", "tomatoes", "onion", "garlic", "cheese", "milk", "butter",
    "beans", "chickpeas", "lentils", "tuna", "sausages", "peppers",
    "mushrooms", "spinach", "carrot", "lemon", "oats", "yogurt",
    "bananas", "berries", "bacon", "avocado", "hummus"
  ];

  /* Ingredient names that should count as the same thing. */
  var GROUPS = [
    ["tomatoes", "tomato", "tinned tomatoes", "canned tomatoes", "passata", "cherry tomatoes"],
    ["chicken", "chicken breast", "chicken breasts", "chicken thigh", "chicken thighs", "whole chicken"],
    ["cheese", "cheddar", "mozzarella", "parmesan", "gruyere", "pecorino", "cheddar cheese", "parmesan cheese"],
    ["beans", "baked beans", "black beans", "kidney beans", "cannellini beans", "white beans", "butter beans"],
    ["noodles", "egg noodles", "rice noodles", "udon", "ramen"],
    ["pasta", "spaghetti", "penne", "fusilli", "macaroni", "rigatoni", "linguine", "tagliatelle", "farfalle"],
    ["rice", "basmati rice", "long grain rice"],
    ["potatoes", "potato", "new potatoes", "baby potatoes"],
    ["bread", "toast", "sourdough", "baguette", "sliced bread", "loaf", "bread rolls"],
    ["onion", "onions", "red onion", "red onions", "shallots"],
    ["garlic", "garlic cloves"],
    ["milk", "whole milk", "semi skimmed milk", "skimmed milk"],
    ["oats", "porridge oats", "rolled oats"],
    ["yogurt", "yoghurt", "greek yogurt", "greek yoghurt", "natural yogurt"],
    ["berries", "blueberries", "strawberries", "raspberries", "blackberries"],
    ["bananas", "banana"],
    ["bacon", "bacon rashers", "smoked bacon"],
    ["avocado", "avocados"],
    ["hummus", "houmous"],
    ["mayonnaise", "mayo"],
    ["eggs", "egg", "free range eggs", "large eggs"],
    ["peppers", "pepper", "bell pepper", "bell peppers", "red pepper", "green pepper", "yellow pepper", "sweet pepper", "capsicum"],
    ["mushrooms", "mushroom", "button mushrooms", "chestnut mushrooms", "portobello"],
    ["spinach", "baby spinach", "spinach leaves", "fresh spinach", "spinach leaf"],
    ["tuna", "tinned tuna", "canned tuna"],
    ["sausages", "sausage", "pork sausages", "cumberland sausages"],
    ["carrot", "carrots"],
    ["lemon", "lemons"],
    ["butter", "salted butter", "unsalted butter"],
    ["beef", "beef mince", "minced beef", "ground beef", "steak", "beef steak"],
    ["cream", "double cream", "single cream", "heavy cream", "creme fraiche", "crème fraîche"],
    ["courgette", "courgettes", "zucchini"],
    ["aubergine", "aubergines", "eggplant"],
    ["chickpeas", "chickpea", "garbanzo beans"],
    ["lentils", "red lentils", "green lentils"]
  ];

  var state = {
    meal: "dinner",
    maxMinutes: 40,
    effort: "low",
    cost: 2,
    cuisine: "any",
    pantry: [],
    currentId: null,
    current: null,
    chefRecent: [],
    seen: new Set(),
    jitter: new Map(),
    history: []
  };

  var el = {};

  /* ---------- helpers ---------- */

  var IRREGULAR = { leaves: "leaf", halves: "half", loaves: "loaf" };

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function canonical(name) {
    var n = String(name).toLowerCase().trim().replace(/\s+/g, " ");
    for (var i = 0; i < GROUPS.length; i++) {
      if (GROUPS[i].indexOf(n) !== -1) return GROUPS[i][0];
    }
    if (IRREGULAR[n]) return IRREGULAR[n];
    if (/(us|is|ss)$/.test(n)) return n;
    return n.replace(/s$/, "");
  }

  function pantryMatch(recipe, pantry) {
    var have = [];
    var missing = [];
    var set = new Set(pantry.map(canonical));
    recipe.core.forEach(function (item) {
      if (set.has(canonical(item))) have.push(item);
      else missing.push(item);
    });
    return { have: have, missing: missing };
  }

  function listJoin(items) {
    if (!items.length) return "";
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + " and " + items[1];
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  function prettyMinutes(m) {
    if (m < 60) return m + " minutes";
    if (m % 60 === 0) return (m / 60) + (m === 60 ? " hour" : " hours");
    return m + " minutes";
  }

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* private mode, file:// restrictions, quota — not worth failing over */
    }
  }

  /* ---------- meals ---------- */

  function mealForNow() {
    var hour = new Date().getHours();
    if (hour < 11) return "breakfast";
    if (hour < 16) return "lunch";
    return "dinner";
  }

  function mealLabel(value) {
    for (var i = 0; i < MEALS.length; i++) {
      if (MEALS[i].value === value) return MEALS[i].label;
    }
    return value;
  }

  function cuisineLabel(value) {
    if (!value || value === "any") return "Anywhere";
    if (typeof CUISINES !== "undefined") {
      for (var i = 0; i < CUISINES.length; i++) {
        if (CUISINES[i].value === value) return CUISINES[i].label;
      }
    }
    return String(value).replace(/-/g, " ").replace(/\b\w/g, function (c) {
      return c.toUpperCase();
    });
  }

  function inCuisine(recipe) {
    if (state.cuisine === "any") return true;
    if (recipe.ai && recipe.country) return recipe.country === state.cuisine;
    return typeof COUNTRY_OF !== "undefined" && COUNTRY_OF[recipe.id] === state.cuisine;
  }

  /* Only recipes that suit the chosen meal and cuisine are ever offered. */
  function candidates() {
    return RECIPES.filter(function (r) {
      return Array.isArray(r.meals) &&
        r.meals.indexOf(state.meal) !== -1 &&
        inCuisine(r);
    });
  }

  /* ---------- scoring ---------- */

  function lastCookedDays(id) {
    var best = null;
    state.history.forEach(function (entry) {
      if (!entry || entry.id !== id || !entry.at) return;
      var then = new Date(entry.at).getTime();
      if (isNaN(then)) return;
      var days = (Date.now() - then) / 86400000;
      if (best === null || days < best) best = days;
    });
    return best;
  }

  function scoreRecipe(recipe) {
    var score = 0;

    if (state.maxMinutes >= 9999) {
      score += 18;
    } else if (recipe.minutes <= state.maxMinutes) {
      score += 42;
      score += Math.min(8, (recipe.minutes / state.maxMinutes) * 8);
    } else {
      score -= (recipe.minutes - state.maxMinutes) * 1.15;
      if (recipe.minutes > state.maxMinutes * 1.5) score -= 45;
    }

    var order = { low: 0, medium: 1, high: 2 };
    var effortGap = order[recipe.effort] - order[state.effort];
    if (effortGap <= 0) score += 20 + effortGap * 3;
    else score -= effortGap * 24;

    var costGap = recipe.cost - state.cost;
    if (costGap <= 0) score += 16 + costGap * 2;
    else score -= costGap * 22;

    if (state.pantry.length) {
      var m = pantryMatch(recipe, state.pantry);
      score += m.have.length * 7;
      score -= m.missing.length * 5;
      score += (m.have.length / Math.max(1, recipe.core.length)) * 16;
      if (m.missing.length === 0) score += 26;
    }

    var days = lastCookedDays(recipe.id);
    if (days !== null) {
      if (days < 3) score -= 60;
      else if (days < 7) score -= 30;
      else if (days < 14) score -= 10;
    }

    score += state.jitter.get(recipe.id) || 0;
    return score;
  }

  function rank() {
    return candidates().sort(function (a, b) {
      return scoreRecipe(b) - scoreRecipe(a);
    });
  }

  function pickNext() {
    var list = rank();
    if (!list.length) return null;

    var choice = list.find(function (r) { return !state.seen.has(r.id); });

    if (!choice) {
      state.seen.clear();
      choice = list.find(function (r) { return r.id !== state.currentId; }) || list[0];
    }

    state.currentId = choice.id;
    state.seen.add(choice.id);
    return choice;
  }

  /* ---------- rendering ---------- */

  function reasonFor(recipe, match) {
    var bits = [
      "Ready in " + prettyMinutes(recipe.minutes) + " with " + EFFORT_PHRASE[recipe.effort] + "."
    ];

    if (state.pantry.length) {
      if (match.have.length) bits.push("Uses your " + listJoin(match.have) + ".");
      if (match.missing.length === 0) bits.push("Nothing else to buy.");
      else if (match.missing.length === 1) bits.push("You just need " + match.missing[0] + ".");
      else bits.push("Only " + match.missing.length + " things to pick up.");
    }

    return bits.join(" ");
  }

  function cardHTML(recipe) {
    var match = pantryMatch(recipe, state.pantry);
    var usingPantry = state.pantry.length > 0;

    var tags = recipe.tags.filter(function (t) {
      return !/^\d+ minutes$/.test(t);
    }).slice(0, 2);

    /* Time stays first so its dark chip styling is unaffected by the origin chip. */
    var meta = ['<span class="chip chip--meta">' + recipe.minutes + " min</span>"];

    var origin = recipe.country ||
      (recipe.ai ? "" : typeof COUNTRY_OF !== "undefined" ? COUNTRY_OF[recipe.id] : "");
    if (origin && origin !== "any") {
      var originLabel = cuisineLabel(origin);
      meta.push('<span class="chip chip--country" title="' + esc(originLabel) +
        ' cuisine">' + esc(originLabel) + "</span>");
    }

    meta.push(
      '<span class="chip chip--meta">' + EFFORT_LABEL[recipe.effort] + " effort</span>",
      '<span class="chip chip--meta" title="' + COST_TITLE[recipe.cost] + '">' + COST_LABEL[recipe.cost] + "</span>",
      '<span class="chip chip--meta">Serves ' + recipe.serves + "</span>"
    );
    var metaHTML = meta.concat(tags.map(function (t) {
      return '<span class="chip chip--tag">' + esc(t) + "</span>";
    })).join("") + (recipe.ai ? '<span class="chip chip--ai">✦ Chef\'s special</span>' : "");

    var ingredients = recipe.core.map(function (item) {
      var cls = "dot";
      var note = "";
      if (usingPantry) {
        var has = match.have.indexOf(item) !== -1;
        cls += has ? " dot--have" : " dot--need";
        if (!has) note = '<span class="ing__note">to buy</span>';
      }
      return '<li class="ing__item"><span class="' + cls + '" aria-hidden="true"></span>' +
        "<span>" + esc(item) + "</span>" + note + "</li>";
    }).join("");

    var steps = recipe.steps.map(function (step, i) {
      return '<li class="step"><span class="step__n">' + (i + 1) + "</span>" +
        "<span>" + esc(step) + "</span></li>";
    }).join("");

    var copyLink = usingPantry && match.missing.length
      ? '<button type="button" class="link" id="copyList">Copy shopping list</button>'
      : "";

    var legend = usingPantry
      ? '<p class="legend">Green = you have it</p>'
      : "";

    return (
      '<article class="card" id="card">' +
        '<div class="card__meta">' + metaHTML + "</div>" +
        '<h2 class="card__title">' + esc(recipe.title) + "</h2>" +
        '<p class="card__reason">' + esc(reasonFor(recipe, match)) + "</p>" +
        '<div class="card__rule"></div>' +
        '<div class="card__cols">' +
          '<section class="col">' +
            '<div class="col__head"><h3 class="col__title">Ingredients</h3>' + copyLink + "</div>" +
            '<ul class="ing">' + ingredients + "</ul>" +
            (recipe.also.length ? '<p class="plus">Plus ' + esc(recipe.also.join(", ")) + ".</p>" : "") +
            legend +
          "</section>" +
          '<section class="col">' +
            '<h3 class="col__title">Method</h3>' +
            '<ol class="steps">' + steps + "</ol>" +
          "</section>" +
        "</div>" +
        '<div class="card__actions">' +
          '<button type="button" class="btn btn--primary" id="another">Another idea <span aria-hidden="true">→</span></button>' +
          '<button type="button" class="btn btn--ghost" id="cooked">' +
            '<span class="btn__tick" aria-hidden="true">✓</span> I cooked this' +
          "</button>" +
          '<button type="button" class="btn btn--chef" id="chef">' +
            esc(recipe.ai ? "Ask for another" : "Ask the chef") + ' <span aria-hidden="true">✦</span>' +
          "</button>" +
        "</div>" +
      "</article>"
    );
  }

  function showRecipe(recipe) {
    if (!recipe) return;
    state.current = recipe;
    el.answer.innerHTML = cardHTML(recipe);

    var another = document.getElementById("another");
    if (another) another.addEventListener("click", next);

    var cooked = document.getElementById("cooked");
    if (cooked) cooked.addEventListener("click", function () { markCooked(recipe); });

    var chef = document.getElementById("chef");
    if (chef) chef.addEventListener("click", function () { askChef(chef); });

    var copy = document.getElementById("copyList");
    if (copy) {
      copy.addEventListener("click", function () {
        var m = pantryMatch(recipe, state.pantry);
        copyText("For " + recipe.title + ": " + m.missing.join(", "));
      });
    }

    updateStats();
  }

  function showEmpty() {
    state.current = null;

    var label = cuisineLabel(state.cuisine);
    var specific = state.cuisine !== "any";
    var message = specific
      ? "No " + label + " recipes match this meal in the offline list yet. Switch meal or ask the chef to write one from that cuisine."
      : "Nothing in the offline list matches those filters. Try a different time, effort or budget.";

    el.answer.innerHTML =
      '<article class="card card--empty" id="card">' +
        '<div class="card__meta">' +
          (specific ? '<span class="chip chip--country">' + esc(label) + "</span>" : "") +
        "</div>" +
        '<h2 class="card__title">No match yet</h2>' +
        '<p class="card__reason">' + esc(message) + "</p>" +
        '<div class="card__actions">' +
          (specific
            ? '<button type="button" class="btn btn--chef" id="chef">Ask the chef <span aria-hidden="true">✦</span></button>' +
              '<button type="button" class="btn btn--ghost" id="showAnywhere">Show anywhere</button>'
            : "") +
        "</div>" +
      "</article>";

    var chef = document.getElementById("chef");
    if (chef) chef.addEventListener("click", function () { askChef(chef); });

    var anywhere = document.getElementById("showAnywhere");
    if (anywhere) anywhere.addEventListener("click", function () {
      selectCuisine("any");
    });

    updateStats();
  }

  function next() {
    var recipe = pickNext();
    if (recipe) showRecipe(recipe);
    else showEmpty();
  }

  function markCooked(recipe) {
    state.history.push({ id: recipe.id, at: new Date().toISOString() });
    saveJSON(HISTORY_KEY, state.history);
    toast("Logged — " + recipe.title + ".");
    window.setTimeout(next, 420);
  }

  /* ---------- the chef ---------- */

  var chefBusy = false;

  function rememberTitle(title) {
    var clean = String(title || "").trim();
    if (!clean) return;

    state.chefRecent = [clean].concat(state.chefRecent.filter(function (t) {
      return t.toLowerCase() !== clean.toLowerCase();
    })).slice(0, 6);

    saveJSON(CHEF_RECENT_KEY, state.chefRecent);
  }

  function chefContext() {
    return {
      meal: state.meal,
      mealLabel: mealLabel(state.meal),
      maxMinutes: state.maxMinutes,
      effort: state.effort,
      cost: state.cost,
      cuisine: state.cuisine,
      cuisineLabel: cuisineLabel(state.cuisine),
      serves: 2,
      pantry: state.pantry.slice(),
      avoid: state.chefRecent.slice()
    };
  }

  function askChef(button) {
    if (chefBusy) return;

    if (!WCT.chef) {
      toast("The chef isn't available in this build.");
      return;
    }

    if (!WCT.ai.ensureKey()) {
      toast("Add a Groq key to ask the chef. Everything else still works without one.");
      return;
    }

    chefBusy = true;
    var label = button.innerHTML;
    button.disabled = true;
    button.classList.add("is-busy");
    button.textContent = "Asking the chef…";

    WCT.chef.generate(chefContext()).then(function (recipe) {
      rememberTitle(recipe.title);
      showRecipe(recipe);
      toast("Fresh from the chef — " + recipe.title + ".");
    }).catch(function (err) {
      button.disabled = false;
      button.classList.remove("is-busy");
      button.innerHTML = label;

      if (err && (err.status === 401 || err.status === 403) && !WCT.ai.useBuiltInKey()) {
        toast(WCT.chef.message(err));
        WCT.ai.askForKey();
        return;
      }

      toast(WCT.chef.message(err));
    }).then(function () {
      chefBusy = false;
    });
  }

  /* ---------- stats ---------- */

  function computeStreak(days) {
    var cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    if (!days.has(cursor.toDateString())) {
      cursor.setDate(cursor.getDate() - 1);
      if (!days.has(cursor.toDateString())) return 0;
    }

    var streak = 0;
    while (days.has(cursor.toDateString())) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function updateStats() {
    var total = state.history.length;
    if (!total) {
      el.stats.textContent = "Nothing logged yet — cook something.";
      return;
    }

    var days = new Set(state.history.map(function (entry) {
      var d = new Date(entry.at);
      return isNaN(d.getTime()) ? "" : d.toDateString();
    }));
    var streak = computeStreak(days);

    el.stats.textContent = total + (total === 1 ? " meal" : " meals") + " cooked" +
      (streak > 1 ? " · " + streak + "-day streak" : "") + ".";
  }

  /* ---------- controls ---------- */

  function setPressed(container, activeButton) {
    Array.prototype.forEach.call(container.querySelectorAll(".pill"), function (btn) {
      btn.setAttribute("aria-pressed", String(btn === activeButton));
    });
  }

  function buildPills() {
    el.mealPills.innerHTML = MEALS.map(function (m) {
      return '<button type="button" class="pill pill--meal" data-value="' + m.value + '" aria-pressed="' +
        (state.meal === m.value) + '">' + m.label + "</button>";
    }).join("");

    el.timePills.innerHTML = TIMES.map(function (t) {
      return '<button type="button" class="pill" data-value="' + t.value + '" aria-pressed="' +
        (state.maxMinutes === t.value) + '">' + t.label + "</button>";
    }).join("");

    el.effortPills.innerHTML = EFFORTS.map(function (value) {
      return '<button type="button" class="pill" data-value="' + value + '" aria-pressed="' +
        (state.effort === value) + '">' + EFFORT_LABEL[value] + "</button>";
    }).join("");

    el.costPills.innerHTML = COSTS.map(function (value) {
      return '<button type="button" class="pill" data-value="' + value + '" title="' +
        COST_TITLE[value] + '" aria-pressed="' + (state.cost === value) + '">' +
        COST_LABEL[value] + "</button>";
    }).join("");
  }

  function buildCuisines() {
    var list = typeof CUISINES !== "undefined"
      ? CUISINES
      : [{ value: "any", label: "Anywhere" }];

    el.cuisineSelect.innerHTML = list.map(function (c) {
      return '<option value="' + esc(c.value) + '">' + esc(c.label) + "</option>";
    }).join("");
    el.cuisineSelect.value = state.cuisine;
  }

  function updateMealUI() {
    var label = mealLabel(state.meal).toLowerCase();
    el.heroMeal.textContent = "for " + label + "?";
    document.title = "What to cook for " + label + "?";
  }

  function selectMeal(value) {
    if (state.meal === value) return;
    state.meal = value;

    var btn = el.mealPills.querySelector('[data-value="' + value + '"]');
    if (btn) setPressed(el.mealPills, btn);

    updateMealUI();
    refresh(true);
  }

  function selectCuisine(value) {
    if (state.cuisine === value) return;
    if (typeof CUISINES !== "undefined" && !CUISINES.some(function (c) {
      return c.value === value;
    })) return;

    state.cuisine = value;
    el.cuisineSelect.value = value;
    refresh(true);
  }

  function renderPantryChips() {
    var selected = new Set(state.pantry);

    var standard = PANTRY_CHIPS.map(function (name) {
      var on = selected.has(name);
      return '<button type="button" class="chip chip--pantry' + (on ? " is-on" : "") +
        '" data-name="' + name + '" aria-pressed="' + on + '">' + name + "</button>";
    }).join("");

    var custom = state.pantry.filter(function (name) {
      return PANTRY_CHIPS.indexOf(name) === -1;
    }).map(function (name) {
      return '<button type="button" class="chip chip--pantry is-on chip--custom" data-name="' +
        esc(name) + '" data-custom="1" aria-pressed="true">' + esc(name) +
        ' <span aria-hidden="true">×</span></button>';
    }).join("");

    el.pantryChips.innerHTML = standard + custom;
  }

  function updatePantryState() {
    var n = state.pantry.length;
    el.pantryState.textContent = n ? n + " selected" : "optional";
  }

  /* Turn whatever the scanner saw into one of our pantry names where we can. */
  function normalizePantryName(raw) {
    var key = canonical(raw);
    if (!key) return "";

    for (var i = 0; i < PANTRY_CHIPS.length; i++) {
      if (canonical(PANTRY_CHIPS[i]) === key) return PANTRY_CHIPS[i];
    }
    return key;
  }

  function absorbDetected(items) {
    var added = 0;

    items.forEach(function (raw) {
      var name = normalizePantryName(raw);
      if (!name) return;

      var exists = state.pantry.some(function (n) {
        return canonical(n) === canonical(name);
      });
      if (exists) return;

      state.pantry.push(name);
      added++;
    });

    renderPantryChips();
    updatePantryState();

    if (added) {
      el.pantryToggle.setAttribute("aria-expanded", "true");
      el.pantryBody.hidden = false;
    }

    refresh(true);

    if (added) {
      toast(added + (added === 1 ? " ingredient added." : " ingredients added."));
    } else {
      toast("Those were already in your kitchen.");
    }
  }

  function savePrefs() {
    saveJSON(PREFS_KEY, {
      maxMinutes: state.maxMinutes,
      effort: state.effort,
      cost: state.cost,
      cuisine: state.cuisine,
      pantry: state.pantry
    });
  }

  function refresh(reset) {
    if (reset) {
      state.seen.clear();
      state.jitter = new Map(RECIPES.map(function (r) {
        return [r.id, Math.random() * 5];
      }));
    }
    var recipe = pickNext();
    if (recipe) showRecipe(recipe);
    else showEmpty();
    savePrefs();
  }

  /* ---------- toast + clipboard ---------- */

  var toastTimer = null;

  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.toast.classList.remove("is-on");
    }, 2600);
  }

  function copyText(text) {
    function done() { toast("Shopping list copied."); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {
        toast("Couldn't copy — select it manually.");
      }
      document.body.removeChild(ta);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  }

  /* ---------- init ---------- */

  function bindEvents() {
    el.mealPills.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill");
      if (!btn) return;
      selectMeal(btn.dataset.value);
    });

    el.cuisineSelect.addEventListener("change", function () {
      selectCuisine(el.cuisineSelect.value);
    });

    el.timePills.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill");
      if (!btn) return;
      state.maxMinutes = Number(btn.dataset.value);
      setPressed(el.timePills, btn);
      refresh(true);
    });

    el.effortPills.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill");
      if (!btn) return;
      state.effort = btn.dataset.value;
      setPressed(el.effortPills, btn);
      refresh(true);
    });

    el.costPills.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill");
      if (!btn) return;
      state.cost = Number(btn.dataset.value);
      setPressed(el.costPills, btn);
      refresh(true);
    });

    el.pantryToggle.addEventListener("click", function () {
      var open = el.pantryToggle.getAttribute("aria-expanded") === "true";
      el.pantryToggle.setAttribute("aria-expanded", String(!open));
      el.pantryBody.hidden = open;
    });

    document.addEventListener("fridge:detected", function (e) {
      var items = e.detail && e.detail.items;
      if (Array.isArray(items) && items.length) absorbDetected(items);
    });

    el.pantryChips.addEventListener("click", function (e) {
      var btn = e.target.closest(".chip--pantry");
      if (!btn) return;
      var name = btn.dataset.name;

      if (btn.dataset.custom) {
        state.pantry = state.pantry.filter(function (n) { return n !== name; });
      } else {
        var i = state.pantry.indexOf(name);
        if (i === -1) state.pantry.push(name);
        else state.pantry.splice(i, 1);
      }

      renderPantryChips();
      updatePantryState();
      refresh(true);
    });

    el.pantryForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var value = el.pantryInput.value.trim();
      if (!value) return;

      var lower = value.toLowerCase();
      var known = PANTRY_CHIPS.find(function (n) { return n === lower; });
      var exists = state.pantry.some(function (n) { return n.toLowerCase() === lower; });

      if (!exists) state.pantry.push(known || value);

      el.pantryInput.value = "";
      renderPantryChips();
      updatePantryState();
      refresh(true);
    });

    el.reset.addEventListener("click", function () {
      if (!state.history.length) {
        toast("Nothing to reset.");
        return;
      }
      if (!window.confirm("Clear your cooking history?")) return;
      state.history = [];
      saveJSON(HISTORY_KEY, state.history);
      refresh(true);
      toast("History cleared.");
    });

    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      var key = e.key.toLowerCase();
      if (key === "1" || key === "2" || key === "3") {
        e.preventDefault();
        selectMeal(MEALS[Number(key) - 1].value);
      } else if (key === "n") {
        e.preventDefault();
        next();
      } else if (key === "c") {
        e.preventDefault();
        if (state.current) markCooked(state.current);
      }
    });
  }

  function init() {
    el.answer = document.getElementById("answer");
    el.heroMeal = document.getElementById("heroMeal");
    el.today = document.getElementById("today");
    el.stats = document.getElementById("stats");
    el.toast = document.getElementById("toast");
    el.mealPills = document.getElementById("mealPills");
    el.timePills = document.getElementById("timePills");
    el.effortPills = document.getElementById("effortPills");
    el.costPills = document.getElementById("costPills");
    el.cuisineSelect = document.getElementById("cuisineSelect");
    el.pantryToggle = document.getElementById("pantryToggle");
    el.pantryBody = document.getElementById("pantryBody");
    el.pantryChips = document.getElementById("pantryChips");
    el.pantryForm = document.getElementById("pantryForm");
    el.pantryInput = document.getElementById("pantryInput");
    el.pantryState = document.getElementById("pantryState");
    el.reset = document.getElementById("reset");

    el.today.textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

    var history = loadJSON(HISTORY_KEY, []);
    state.history = Array.isArray(history) ? history.filter(function (entry) {
      return entry && typeof entry.id === "string" && entry.at;
    }) : [];

    var recent = loadJSON(CHEF_RECENT_KEY, []);
    state.chefRecent = Array.isArray(recent) ? recent.filter(function (title) {
      return typeof title === "string" && title.trim();
    }).slice(0, 6) : [];

    var prefs = loadJSON(PREFS_KEY, null);
    if (prefs && typeof prefs === "object") {
      if (typeof prefs.maxMinutes === "number") state.maxMinutes = prefs.maxMinutes;
      if (EFFORTS.indexOf(prefs.effort) !== -1) state.effort = prefs.effort;
      if (COSTS.indexOf(prefs.cost) !== -1) state.cost = prefs.cost;
      if (typeof CUISINES !== "undefined" && CUISINES.some(function (c) {
        return c.value === prefs.cuisine;
      })) state.cuisine = prefs.cuisine;
      if (Array.isArray(prefs.pantry)) {
        state.pantry = prefs.pantry.filter(function (n) {
          return typeof n === "string" && n.trim();
        });
      }
    }

    state.meal = mealForNow();

    buildPills();
    buildCuisines();
    updateMealUI();
    renderPantryChips();
    updatePantryState();
    bindEvents();
    refresh(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
