/*
  The chef.

  When the curated list isn't what you fancy, this asks a text model for one
  recipe that fits the current filters and uses what is already in your kitchen.
  It is strictly additive: everything else in the app keeps working with no
  network and no key, and the reply is reshaped into the same object the rest of
  the app already understands (see recipes.js), so scoring, pantry matching,
  history and the card all treat it like any other recipe.

  Transport and key handling live in ai.js.
*/
window.WCT = window.WCT || {};
(function () {
  "use strict";

  var MODEL = "openai/gpt-oss-120b";
  var MAX_STEPS = 8;
  var MAX_CORE = 10;
  var MAX_ALSO = 8;

  /* Model answers like "United Kingdom" still need to match our picker slugs. */
  var COUNTRY_ALIASES = {
    uk: "british",
    gb: "british",
    britain: "british",
    england: "british",
    "united kingdom": "british",
    italy: "italian",
    mexico: "mexican",
    india: "indian",
    pakistan: "pakistani",
    thailand: "thai",
    china: "chinese",
    japan: "japanese",
    korea: "korean",
    greece: "greek",
    spain: "spanish",
    france: "french",
    usa: "american",
    us: "american",
    america: "american",
    "united states": "american",
    "middle east": "middle-eastern",
    "middle eastern": "middle-eastern"
  };

  var SYSTEM = [
    "You are a practical home cook writing one recipe for tonight.",
    "Reply with JSON only, no prose and no markdown, in exactly this shape:",
    '{"title":"","country":"","minutes":25,"effort":"low","cost":1,"serves":2,',
    '"tags":[""],"core":[""],"also":[""],"steps":[""]}',
    "Rules:",
    "the title is two to five words, plain and appetising, with no brand names and no quotes;",
    'country is a lowercase cuisine slug such as "british", "indian", "pakistani" or "japanese";',
    'effort is "low", "medium" or "high";',
    "cost is 1 (cheap), 2 (midweek) or 3 (a treat);",
    "minutes and serves are whole numbers;",
    "tags are one to three short lowercase labels such as vegetarian, one-pan, quick;",
    "core lists the main ingredients as short lowercase ingredient names",
    "(aubergine, courgette, yogurt, peppers, miso), with no quantities and no brands;",
    "also lists only cupboard staples such as oil, salt, pepper, spices or stock;",
    "steps are three to six short one-sentence instructions with no step numbers;",
    "when a cuisine is named, keep the dish recognisably from that cuisine;",
    "cook with what the user already has wherever it makes sense,",
    "but never repeat a title the user says has already been suggested."
  ].join(" ");

  function clampInt(value, min, max, fallback) {
    var n = Math.round(Number(value));
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function text(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function oneOf(value, allowed, fallback) {
    var v = String(value == null ? "" : value).toLowerCase().trim();
    return allowed.indexOf(v) === -1 ? fallback : v;
  }

  /* A chosen cuisine always wins; otherwise keep the model's own country. */
  function normaliseCountry(raw, chosen) {
    var wanted = String(chosen || "any").toLowerCase().trim();
    var value = text(raw, 40).toLowerCase().trim();
    value = COUNTRY_ALIASES[value] || value;
    value = value.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

    if (wanted && wanted !== "any") return wanted;
    if (value && value !== "any" && /^[a-z0-9-]+$/.test(value)) return value;
    return "any";
  }

  /* Quantity words, units and prep instructions are noise on an ingredient line. */
  function cleanItem(raw) {
    var s = String(raw == null ? "" : raw).toLowerCase().trim();
    if (!s) return "";

    s = s.replace(/^[\s\-*•·]+/, "");
    s = s.replace(/^\d+(?:[.,]\d+)?\s*(?:x|×)?\s*/g, "");
    s = s.replace(/\b\d+(?:[.,]\d+)?\s*(?:g|kg|ml|l)\b/g, " ");
    s = s.replace(/\s*\([^)]*\)\s*/g, " ");
    s = s.replace(/[.!;,]+$/, "");
    s = s.replace(/\b(?:g|kg|ml|l|tbsp|tsp|tablespoons?|teaspoons?|cups?|handfuls?|pinch(?:es)?|cloves?|slices?|cans?|tins?|packets?|bunch(?:es)?)\b\.?/g, " ");
    s = s.replace(/\b(?:of|fresh|finely|roughly|chopped|diced|sliced|grated|minced|drained|rinsed)\b/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    s = s.replace(/^of\s+/, "");

    if (!s || s.length > 40) return "";
    return s;
  }

  function cleanStep(raw) {
    var s = text(raw, 400);
    if (!s) return "";
    s = s.replace(/^[-•*]\s*/, "");
    s = s.replace(/^(?:step\s*)?\d+\s*[).:-]\s*/i, "");
    if (s && !/[.!?]$/.test(s)) s += ".";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /* A model's idea of a list is sometimes a string, sometimes nested objects. */
  function list(value, max) {
    var raw = Array.isArray(value) ? value : [];
    var seen = new Set();
    var out = [];

    raw.forEach(function (entry) {
      if (out.length >= max) return;

      var name = typeof entry === "string"
        ? entry
        : entry && (entry.name || entry.item || entry.ingredient);

      if (typeof name !== "string" && typeof name !== "number") return;

      var item = cleanItem(name);
      if (!item) return;

      var key = item.replace(/s$/, "");
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    });

    return out;
  }

  function cleanTags(value) {
    var raw = Array.isArray(value) ? value : [];
    var seen = new Set();
    var out = [];

    raw.forEach(function (entry) {
      if (typeof entry !== "string" && typeof entry !== "number") return;

      var tag = text(entry, 24).toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      if (!tag || tag.length < 2 || /^\d/.test(tag) || /minutes?$/.test(tag) || seen.has(tag)) return;
      seen.add(tag);
      if (out.length < 3) out.push(tag);
    });

    return out;
  }

  function buildPrompt(context) {
    var c = context || {};
    var time = c.maxMinutes >= 9999
      ? "with no particular time limit"
      : "in about " + c.maxMinutes + " minutes";

    var origin = c.cuisine && c.cuisine !== "any"
      ? "Cook from " + (c.cuisineLabel || c.cuisine) + " cuisine (set country to \"" +
        c.cuisine + "\"). "
      : "Pick any world cuisine (set country to its lowercase slug). ";

    var lines = [
      origin + (c.mealLabel || "Dinner") + ", " + time + ".",
      (c.effort === "low" ? "Low" : c.effort === "high" ? "High" : "Medium") +
        " effort; " + (c.cost === 1 ? "cheap" : c.cost === 3 ? "a treat" : "midweek") +
        " (cost " + c.cost + "); serves " + c.serves + "."
    ];

    if (c.pantry && c.pantry.length) {
      lines.push("Already in the kitchen: " + c.pantry.join(", ") +
        ". Use as many of those as makes sense.");
    } else {
      lines.push("The kitchen is empty, so keep the shopping list short.");
    }

    if (c.avoid && c.avoid.length) {
      lines.push("Already suggested, do not reuse these titles: " + c.avoid.join("; ") + ".");
    }

    lines.push("Write one recipe.");
    return lines.join(" ");
  }

  function buildPayload(context) {
    return {
      model: MODEL,
      max_completion_tokens: 1600,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: buildPrompt(context) }
      ]
    };
  }

  /*
   * Model output is untrusted: clamp every number, drop junk entries and refuse
   * anything that isn't a usable recipe rather than rendering a half-empty card.
   */
  function normalise(parsed, context) {
    var c = context || {};
    var data = parsed && typeof parsed.recipe === "object" ? parsed.recipe : parsed;

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("The chef sent something I couldn't read. Try again.");
    }

    var core = list(data.core != null ? data.core : data.ingredients, MAX_CORE);
    var steps = (Array.isArray(data.steps) ? data.steps : [])
      .filter(function (step) { return typeof step === "string"; })
      .map(cleanStep)
      .filter(Boolean)
      .slice(0, MAX_STEPS);

    if (core.length < 2) throw new Error("The chef forgot the ingredients. Try again.");
    if (!steps.length) throw new Error("The chef forgot the method. Try again.");

    var minutes = clampInt(data.minutes != null ? data.minutes : data.time, 5, 240,
      c.maxMinutes && c.maxMinutes < 9999 ? c.maxMinutes : 30);
    var effort = oneOf(data.effort, ["low", "medium", "high"],
      minutes <= 20 ? "low" : minutes >= 60 ? "high" : "medium");

    var title = text(data.title, 60) || "Chef's surprise";
    var country = normaliseCountry(data.country, c.cuisine);
    var also = list(data.also != null ? data.also : data.staples, MAX_ALSO);
    var tags = cleanTags(data.tags);

    if (!tags.length) tags = [String(c.meal || "dinner")];

    return {
      id: "chef-" + Date.now().toString(36),
      title: title,
      country: country,
      meals: [c.meal || "dinner"],
      minutes: minutes,
      effort: effort,
      cost: clampInt(data.cost, 1, 3, c.cost || 2),
      serves: clampInt(data.serves, 1, 8, 2),
      tags: tags,
      core: core,
      also: also.length ? also : ["salt", "pepper"],
      steps: steps,
      ai: true
    };
  }

  function generate(context) {
    return WCT.ai.complete(buildPayload(context)).then(function (content) {
      var parsed = WCT.ai.parseJson(content);
      if (!parsed) throw new Error("The chef sent something I couldn't read. Try again.");
      return normalise(parsed, context);
    });
  }

  /* One friendly sentence for whatever went wrong. */
  function message(err) {
    if (err && err.name === "AbortError") {
      return "The chef took too long. Give it another go.";
    }

    if (err instanceof WCT.ai.ApiError) {
      if (err.status === 401 || err.status === 403) {
        return WCT.ai.useBuiltInKey()
          ? "The chef isn't available right now. Try again later."
          : "Groq rejected that key. Check it and try again.";
      }
      if (err.status === 429) return "Groq is busy right now. Give it a minute, then ask again.";
      if (err.status === 400) {
        return "Groq didn't like that request" + WCT.ai.reasonFrom(err.body) + ".";
      }
      return "The chef had a wobble (" + err.status + "). Try again in a moment.";
    }

    if (err instanceof TypeError) return "Couldn't reach Groq. Check your connection and try again.";

    return (err && err.message) || "The chef is stumped. Try again.";
  }

  WCT.chef = {
    generate: generate,
    message: message
  };
})();
