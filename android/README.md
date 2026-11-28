# Android app

A minimal, dependency-free Android wrapper around the web app. It is a single
`WebView` that serves the seven web files from `assets/` over a virtual
`https://appassets.androidplatform.net` origin. That gives the page a proper secure
origin, so `localStorage` and the clipboard work exactly as they do in a browser.

- **One permission** — `INTERNET`, used only by the optional fridge scan and chef.
  Everything else works offline.
- **No camera permission** — photos are taken by the phone's own camera app.
- **No libraries** — only the Android framework (`android.jar`).
- **No Gradle** — `build.ps1` calls `aapt2`, `javac`, `d8`, `zipalign` and `apksigner` directly.

## Build

The only requirement is the Android SDK (build-tools 34 + platform 34) and a JDK.

```powershell
powershell -ExecutionPolicy Bypass -File android\build.ps1
```

The script finds the SDK via `ANDROID_HOME`, `ANDROID_SDK_ROOT`, or
`%LOCALAPPDATA%\Android\Sdk`. To point it somewhere else:

```powershell
powershell -ExecutionPolicy Bypass -File android\build.ps1 -SdkPath "D:\Android\Sdk"
```

Output: `android\what-to-cook-today.apk`.

The web assets are copied from the repository root on every build, so
`index.html`, `styles.css`, `app.js`, `recipes.js`, `ai.js`, `scanner.js` and
`chef.js` remain the single source of truth. Edit those, rebuild, and the APK
picks up the change.

## Fridge scan

The **Scan fridge** button uses a plain `<input type="file" accept="image/*"
capture="environment">`. That becomes a `content://` URI through the WebView file
chooser, which is handled natively:

| Piece | Job |
| --- | --- |
| `FilePicker` in `MainActivity.java` | static `WebChromeClient` that catches `onShowFileChooser` |
| `beginFileChooser` / `startFileChooser` | tries the camera, falls back to `params.createIntent()` (gallery/files) |
| `CameraStore.java` | tiny `ContentProvider` that gives the camera a private writable file in `cacheDir/captures` |

`CameraStore` exists because the app has no AndroidX and therefore no
`FileProvider`. It accepts only engine-generated file names, is `exported="false"`,
and grants the camera app a one-shot read/write URI. Cached captures older than
24 hours are deleted on the next app start.

The photo is downscaled before it goes anywhere: `scanner.js` shrinks it to a 1280 px
long edge and re-encodes it as JPEG before handing the request over.

`FilePicker` and `LocalContentClient` are deliberately **static nested classes**.
d8 in build-tools 34 fails with an internal error on anonymous inner classes that
capture the activity, so keep new clients static and pass the activity explicitly.

## The shared key

The scan and the chef work with no setup on the phone: the key is built into the
APK. It never reaches the web page, though. `ai.js` posts the request body to
`ScanBridge`, a small Java class exposed as `window.ScanBridge`; Java adds the
`Authorization` header and calls Groq, then hands the raw status and body back
through `window.__wctScanResult`. All the prompts, parsing and error messages stay
in `scanner.js` and `chef.js`.

That means the key is **not** in `localStorage`, not in the page's memory, and not
visible in `chrome://inspect`. It is still inside the APK.

| Piece | Job |
| --- | --- |
| `ScanBridge.java` | worker thread, `HttpURLConnection`, returns status + body to the page |
| `Secrets.java` | decodes the key from resources at startup |
| `res/values/secrets.xml` | the stored key, as base64 of the XORed bytes |

The base64/XOR is only there so that searching the APK for `gsk_` finds nothing and
so the key doesn't leak by accident into a log or a screenshot. **It is obscurity,
not security.** Anyone who unpacks the APK and reads the resources can recover it
in a few lines, which is unavoidable when the client is the app.

Because of that:

- Cap the key's spend in the Groq console.
- Treat the key as semi-public; do not reuse it elsewhere.
- Rotate it if it leaks. That means shipping a new APK, so keep a fast path to
  rebuild.

### Change or remove the key

```bat
android\set-key.bat gsk_yourNewKeyHere
android\build.bat
```

or without arguments, `set-key.bat` prompts. It rewrites `secrets.xml` with the
new obfuscated value, then the normal build puts it in the APK. The browser
back end (`server\start.bat`) reads this same file, so restart it after a change.
`-Clear` disables the AI features until a key is set again.

The key is baked in at build time, so an installed app keeps using the key it was
built with until it is rebuilt and reinstalled.

### Testing the scan on a phone

1. Install and open the app, tap **Scan fridge** — no key prompt should appear.
2. The system camera should open. Take a photo.
3. The preview appears with a spinner, then tickable ingredient chips. Apply and
   confirm they show up as pantry chips.
4. If you deny the camera, or no camera app is installed, the request falls back to
   the gallery picker.

No device was attached while this feature was written, so steps 2–4 are untested on
hardware. Everything up to the network call was verified in a desktop browser, the
Groq request was verified with a real photo and key, and the bridge itself was
tested in the browser against a simulated `ScanBridge`.

### The chef on the phone

**Ask the chef** uses the same bridge and the same built-in key, so it also asks
for nothing. It sends its JSON body through `ScanBridge` and the recipe comes back
as if it had been in `recipes.js` all along. The **Cuisine** picker is part of that
body: a chosen country is named in the prompt and forced onto the result, so the
card gets the same origin chip as a curated recipe.

- Model: `openai/gpt-oss-120b` in `chef.js`; the scan stays on `qwen/qwen3.8-27b`.
- The answer is cleaned and clamped in `chef.js` before rendering, so a bad reply
  shows a toast instead of a broken card.
- A generation takes a second or three; the button turns into "Asking the chef…"
  and is disabled while it runs.
- Verified in a desktop browser against the real Groq API and against a simulated
  `ScanBridge`, including 401, 429, offline, fenced JSON and malformed replies.
  Not yet tapped on hardware.

## Test on a phone

Double-click these. They pause on exit so you can read the output.

| Script | What it does |
| --- | --- |
| `android\build.bat` | Builds `what-to-cook-today.apk`. Arguments are passed to `build.ps1`. |
| `android\install.bat` | Builds, finds the phone over USB, installs, and opens the app. |
| `android\logs.bat` | Restarts the app and streams its web/crash log to the screen and `last-log.txt`. |
| `android\uninstall.bat` | Removes the app and its saved pantry/history from the phone. |
| `android\wireless.bat` | Pairs with a phone over Wi-Fi (Android 11+) so no cable is needed. |
| `android\set-key.bat` | Replaces the Groq key baked into the app, then rebuild with `build.bat`. |

`install.bat` shortcuts:

```bat
android\install.bat             rem build, install, launch
android\install.bat --no-build  rem install the APK that is already there
android\install.bat R58M1234AB  rem use a specific device from "adb devices"
```

**Before the first USB install**, enable developer mode on the phone:

1. Settings → About phone → tap **Build number** seven times.
2. Settings → System → Developer options → turn on **USB debugging**.
3. Plug in the cable, choose **File transfer** in the phone's notification.
4. Tap **Allow** on the "Allow USB debugging?" prompt.

If something goes wrong, run `logs.bat`, reproduce the problem, press Ctrl+C,
and read `android\last-log.txt` — app crashes show up there with the Java stack
trace, and WebView console errors appear as `chromium` lines.

## Install

**Over USB**

```powershell
adb install -r android\what-to-cook-today.apk
```

**Without a cable**

Copy the APK to the phone (email, cloud drive, USB storage), tap it, and allow
"install unknown apps" for whichever app you opened it from.

## Signing

The build uses `android\debug.keystore`, generated on first run. That is fine for
sideloading and personal use, but it is **not** suitable for publishing: Google Play
requires a private release key, and a debug build is also debuggable.

For a release build, generate your own key and sign the aligned APK with it:

```powershell
keytool -genkeypair -keystore release.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
apksigner sign --ks release.keystore --out what-to-cook-today-release.apk build\aligned.apk
```

Keep that keystore safe — losing it means you can never update the app on Play.

## Things you may want to change

| What | Where |
| --- | --- |
| App name shown under the icon | `app/src/main/res/values/strings.xml` (`app_name`) |
| Package / application id | `AndroidManifest.xml` (`package`) and the `java/com/whattocook/today` folder |
| Version | `AndroidManifest.xml` (`versionCode` / `versionName`) |
| Colours | `res/values/colors.xml` |
| Launcher icon | `design/icon-source.png` + `make-icons.ps1` regenerates all launcher icons and the root `logo.png`; `res/drawable/ic_launcher_foreground.xml` is the monochrome layer |
| Minimum Android | `--min-sdk-version` in `build.ps1` (currently 26 = Android 8.0) |
| Status bar / toolbar tint | `MainActivity.java` (`CHROME`) |
| Groq model used by the scan | `scanner.js` (`MODEL`) |
| Groq model used by the chef | `chef.js` (`MODEL`) |
| Cuisine list / recipe origins | `recipes.js` (`CUISINES` / `COUNTRY_OF`) |
| Shared Groq key | `android\set-key.bat`, then rebuild (writes `res/values/secrets.xml`) |

## Layout

```
android/
  build.ps1                          the whole build
  build.bat                          double-click build
  install.bat                        build + install + launch over USB
  logs.bat                           live app log, saved to last-log.txt
  uninstall.bat                      remove the app from the phone
  wireless.bat                       optional Wi-Fi pairing (Android 11+)
  set-key.bat / set-key.ps1          replace the built-in Groq key
  make-icons.ps1                     regenerates launcher icon PNGs
  design/icon-source.png             source artwork for the launcher icon
  app/src/main/
    AndroidManifest.xml
    java/com/whattocook/today/
      MainActivity.java              WebView, local asset server, file chooser
      CameraStore.java               content provider for camera captures
      ScanBridge.java                posts Groq requests with the shared key
      Secrets.java                   decodes the key from resources
    res/
      drawable/ic_launcher_foreground.xml   monochrome adaptive-icon layer
      drawable-*/ic_launcher_photo.png      colour adaptive-icon foreground
      mipmap-*/ic_launcher{,_round}.png     legacy launcher icons
      mipmap-anydpi-v26/ic_launcher*.xml    adaptive icons
      values/{colors,strings,styles}.xml
      values/secrets.xml             the obfuscated Groq key
    assets/                          copied from the repo root at build time
                                     (index.html, styles.css, app.js,
                                      recipes.js, ai.js, scanner.js, chef.js,
                                       logo.png)
```
