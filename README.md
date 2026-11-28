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

There is no build step and no dependencies. Open `index.html` in a browser.

- **Double-click `index.html`**, or
- Right-click → *Open with* → your browser.

Picking meals and everything else runs entirely on your machine. Your cooking
history, preferences (including the cuisine) and pantry are stored in `localStorage`,
so they survive a refresh but never leave your device.

The optional exceptions are **Scan fridge** and **Ask the chef** — both send a
request to Groq, and only when you tap them.

## Scan your fridge

Take a photo of your fridge, cupboard or shopping bag and the app fills in your
pantry from what it can see. It needs an internet connection; without one, the
rest of the app works exactly as before.

1. Tap **Scan fridge** next to the pantry.
2. Take a photo, or pick one from the gallery if the camera is unavailable.
3. Check the list it found — untick anything wrong — then **Add these**.

There are two ways the scan gets its key:

| Where | Key |
| --- | --- |
| **Android app** | Built in. Nobody is asked for anything — tap, photograph, done. |
| **Browser** | You paste your own free [Groq key](https://console.groq.com/keys) the first time. It is stored in `localStorage` (`wct.groq.key`) and can be removed with **Remove**. |

In the Android app the key never enters the web page: `scanner.js` hands the
request to `ScanBridge` (Java), which adds the `Authorization` header and calls
Groq. So the key is not in `localStorage`, not in the page's memory, and not in
the WebView's network log. It is still inside the APK, though — see
`android/README.md` for what that means and how to change it.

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

If a scan fails the app tells you why (bad key, rate limit, no connection) and
leaves your pantry untouched.

**Key safety:** treat any Groq key like a password — anyone holding it can spend
your quota. A key baked into an APK cannot be hidden from someone who opens the
APK, so cap its spend in the Groq console and rotate it if it leaks. A key pasted
into the browser lives in `localStorage` and is readable by anything else on that
same origin, so avoid saving it on a shared web host.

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
