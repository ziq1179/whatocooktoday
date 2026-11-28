# Browser back end

The browser build has no key box. `GroqServer` serves the app and exposes one
private endpoint, `POST /api/groq`. The page sends only the request body; this
process adds the Groq `Authorization` header and forwards the call.

Run it with JDK 21 (no Gradle, Node or Python):

```bat
server\start.bat
```

Then open the URL it prints, normally **http://127.0.0.1:8765/**.

A different port is optional:

```bat
server\start.bat 9000
```

The key is read from `android\app\src\main\res\values\secrets.xml`, the same
obfuscated value the Android APK uses. Change it with `android\set-key.bat`;
restart the server afterwards. It is never sent to the browser.

Only the eight public web files are served. The server binds to `127.0.0.1`, so
it is reachable from this machine only. The obfuscated key is still recoverable
from the public repo — treat it as semi-public and cap its spend in Groq.

For Vercel, the same endpoint is provided by `api/groq.mjs`; this local server
is only needed when running the app from your own machine.
