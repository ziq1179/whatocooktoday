# What to cook today?

One answer to the breakfast, lunch or dinner question. Tell it how much time, effort
and money you have — it picks a meal. No feed, no browsing, no 40 open tabs of recipes.

## Breakfast, lunch or dinner

Pick the meal at the top of the page, or press `1`, `2` or `3`. On first load the app
guesses from the clock: before 11:00 it is breakfast, before 16:00 lunch, otherwise
dinner. Only recipes tagged for that meal are ever offered, so "another idea" stays in
the right part of the day.

Every recipe lists the meals it suits:

```js
meals: ["breakfast", "lunch"],
```

A recipe can suit more than one — shakshuka is breakfast and lunch — and the pools are
currently 11 breakfast, 41 lunch and 40 dinner ideas.

## Pick a cuisine

The **Cuisine** picker narrows the offline list to British, Italian, Mexican, Indian,
Pakistani, Thai, Chinese, Japanese, Korean, Middle Eastern, Greek, Spanish, French or
American dishes. **Anywhere** is the default and shows everything. Each card carries a
small country chip so you can see where the idea came from.

Origins live in `COUNTRY_OF` in `recipes.js`, keyed by recipe id, so the 58 recipes do
not need editing. A few cuisines (Japanese, for example) have no curated recipe yet —
the app shows an **Ask the chef** panel instead of a blank card. The chef writes from
the chosen cuisine and labels its dish the same way. Your choice is saved with the
other preferences.

## Run it

The offline app needs no setup: **double-click `index.html`**, or open it in any
browser. Picking meals, cuisines, pantry and history all run on your machine and
are stored in `localStorage`.

**Scan fridge** and **Ask the chef** need the bundled back end. With JDK 21 on
your PATH, run:

```bat
server\start.bat
```

Then open the URL it prints, normally **http://127.0.0.1:8765/**. There is no key
box and nothing to paste — the server holds the credential and adds it only
after the page sends a request. See `server/README.md` for details.

## Deploy to Vercel

The repo is ready for Vercel too. `api/groq.mjs` is the server-side endpoint at
`/api/groq`, so **Scan fridge** and **Ask the chef** work there as well.

In the Vercel project, add an environment variable called `GROQ_API_KEY` with the
Groq key, then redeploy. If you do not set it, the function falls back to the
same obfuscated value in `android/app/src/main/res/values/secrets.xml`, so a
plain push still works — but an environment variable is the cleaner option.
The Node function is only for Vercel; your local build still needs no Node.js.

## Scan your fridge

Take a photo of your fridge, cupboard or shopping bag and the app fills in your
pantry from what it can see. It needs an internet connection; without one, the
rest of the app works exactly as before.

1. Tap **Scan fridge** next to the pantry.
2. Take a photo, or pick one from the gallery if the camera is unavailable.
3. Check the list it found — untick anything wrong — then **Add these**.

Nobody is ever asked for a key:

| Where | Key |
| --- | --- |
| **Android app** | `scanner.js` hands the request to `ScanBridge` (Java), which adds the header. |
| **Browser** | `ai.js` posts to `/api/groq`; the local Java server adds the header. |

In both cases the key stays outside the web page: not in `localStorage`, not in
page memory, and not in the browser's network log. The browser server reads the
same obfuscated value the APK uses and serves only the eight public web files.

How it works:

- The photo is downscaled in the browser to a 1280 px long edge and JPEG-compressed
  to roughly 200–400 KB before it is sent, so it uploads quickly over mobile data.
- It goes to `qwen/qwen3.8-27b` on Groq with a JSON-only prompt, and comes back as
  a short list of lowercase British ingredient names.
- Non-food guesses (shelves, jars, packaging) are dropped. The rest are run through
  the same synonym rules as manual pantry entries, so *cheddar cheese* becomes
  **cheese** and *spinach leaves* becomes **spinach**.
- The photo itself is not stored by the app; it only lives in the page while the
  scan panel is open.

If a scan fails the app tells you why (rate limit, no connection, etc.) and
leaves your pantry untouched.

**Key safety:** the key is still recoverable from the public repo or the APK.
Treat it as semi-public, cap its spend in the Groq console, and rotate it with
`android\set-key.bat` if it leaks. The browser server binds to `127.0.0.1` only.

## Ask the chef

When the curated list isn't what you fancy — or you've picked a cuisine with no
offline recipes — **Ask the chef** writes a new recipe for your current meal, time,
effort, budget and cuisine, leaning on whatever is already in your pantry. Like the
scan, it needs an internet connection and the same Groq key; without either it tells
you why and the rest of the app carries on.

- It uses `openai/gpt-oss-120b` and asks for one recipe as JSON, then clamps every
  number and cleans the ingredients before showing it, so a stray value cannot
  break the card.
- A chosen cuisine goes into the prompt and the reply is forced to carry that
  `country`; with **Anywhere**, the model picks one and we keep it. Either way the
  generated card gets the same origin chip as a curated one.
- The result behaves like any other recipe: pantry ticks, shopping list, history
  and **I cooked this** all work. It is not added to `recipes.js` — ask again for
  another, or use **Another idea** to go back to the curated list.
- The last six generated titles (`wct.chef.recent.v1` in `localStorage`) go with
  each request so it stops suggesting the same dish twice.
- Nothing is generated until you tap the button, and the request carries only your
  filters, pantry names and those titles — never your history or a photo.

## How it picks

Recipes for the chosen meal are scored against your settings, then the best one is
shown:

| Signal | Effect |
| --- | --- |
| Time | Inside your limit scores highly; going over is penalised, and heavily if it is way over |
| Effort | At or below your chosen effort scores well; harder recipes are pushed down |
| Budget | At or below your budget scores well |
| Pantry | Each ingredient you have adds points; each one you are missing costs points, with a bonus for needing nothing |
| Cuisine | Unless it is "Anywhere", only recipes tagged with that origin are considered |
| History | Anything cooked in the last few days is suppressed so you get variety |

"Another idea" walks down the ranking without repeating itself. When every recipe has
been seen, the cycle starts again.

Pantry matching understands obvious synonyms — *tinned tomatoes* counts as *tomatoes*,
*parmesan* counts as *cheese*, *chicken thighs* count as *chicken*.

## Add or change recipes

Recipes live in `recipes.js` as a plain array. Add an object and it appears immediately:

```js
{
  id: "my-dish",              // unique, lowercase
  title: "My Dish",
  meals: ["lunch", "dinner"], // breakfast | lunch | dinner, any combination
  minutes: 25,                // total time
  effort: "low",              // low | medium | high
  cost: 1,                    // 1 = cheap, 2 = midweek, 3 = a treat
  serves: 2,
  tags: ["one-pan", "veggie"],
  core: ["eggs", "tomatoes"], // things you might already own; used for pantry matching
  also: ["olive oil", "salt"],// assumed cupboard staples, never counted as missing
  steps: [
    "Do the first thing.",
    "Then the second."
  ]
}
```

Keep `core` entries to simple, lower-case ingredient names so pantry matching works.
Anything you type into the pantry box is matched literally (with the same synonym rules).

Origins are kept separately. Add `"my-dish": "italian"` to `COUNTRY_OF` near the
bottom of `recipes.js`; add a matching entry to `CUISINES` too if that slug is new to
the picker.

## Files

- `index.html` — page structure
- `styles.css` — all styling, no framework
- `app.js` — scoring, rendering, pantry matching, history
- `recipes.js` — the recipe data, plus `CUISINES` and `COUNTRY_OF`
- `ai.js` — shared Groq transport and key handling
- `scanner.js` — the optional fridge scan (photo → Groq → pantry)
- `chef.js` — the optional recipe generator (filters + pantry → Groq → card)

## Keyboard

- `1` / `2` / `3` — breakfast / lunch / dinner
- `N` — another idea
- `C` — mark the current meal as cooked

## Android

There is an Android build in `android/`. It wraps these same web files in a
WebView and builds to a signed APK without Gradle:

```powershell
powershell -ExecutionPolicy Bypass -File android\build.ps1
```

Output: `android\what-to-cook-today.apk`.

The APK asks for `INTERNET` solely so the scan and the chef can reach Groq. The
camera is reached through the phone's own camera app, so the app requests no
camera permission of its own.

To try it on a phone, double-click `android\install.bat` with the phone plugged in
over USB (developer mode + USB debugging enabled). `android\logs.bat` shows the app
log, and `android\uninstall.bat` removes it. See `android/README.md` for details and
signing. The web files at the root stay the single source of truth — the build
copies them into the APK each time.
