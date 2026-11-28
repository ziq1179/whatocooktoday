/*
  Shared Groq plumbing.

  The fridge scan and the chef's recipe generator talk to the same endpoint with
  the same credential, so the transport and the key live here rather than in each
  feature file.

  In the Android app a native bridge owns the key and makes the request, so this
  page never sees one. In a browser the user supplies their own key, which is kept
  in localStorage on that device only.
*/
window.WCT = window.WCT || {};
(function () {
  "use strict";

  var KEY_STORAGE = "wct.groq.key";
  var ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
  var TIMEOUT_MS = 45000;

  function ApiError(status, body) {
    this.name = "ApiError";
    this.status = status;
    this.body = body || "";
    this.message = "Groq returned " + status;
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  /* ---------- key ---------- */

  function readKey() {
    try {
      return (localStorage.getItem(KEY_STORAGE) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function writeKey(value) {
    try {
      if (value) localStorage.setItem(KEY_STORAGE, value);
      else localStorage.removeItem(KEY_STORAGE);
    } catch (e) {
      /* private mode — the key just won't persist */
    }
  }

  /* ---------- transport ---------- */

  function bridge() {
    return window.ScanBridge && typeof window.ScanBridge.post === "function" ? window.ScanBridge : null;
  }

  var pending = {};
  var seq = 0;

  /* The Android app calls this when a bridged request finishes. */
  window.__wctScanResult = function (requestId, status, text) {
    var settle = pending[requestId];
    if (!settle) return;
    delete pending[requestId];
    settle(status, text);
  };

  /* Android: hand the body to the app, which adds the key and makes the call. */
  function viaApp(payload) {
    return new Promise(function (resolve, reject) {
      var native = bridge();
      if (!native) {
        reject(new Error("That isn't available here."));
        return;
      }

      var id = "req-" + (++seq);
      var settled = false;

      var timer = window.setTimeout(function () {
        if (settled) return;
        settled = true;
        delete pending[id];
        var err = new Error("Timed out");
        err.name = "AbortError";
        reject(err);
      }, TIMEOUT_MS);

      pending[id] = function (status, text) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);

        /* Status 0 is the app's way of saying the request never got there. */
        if (!status) {
          reject(new TypeError(text || "Failed to fetch"));
          return;
        }

        resolve({
          ok: status >= 200 && status < 300,
          status: status,
          text: function () {
            return Promise.resolve(text);
          }
        });
      };

      try {
        native.post(id, JSON.stringify(payload));
      } catch (e) {
        settled = true;
        delete pending[id];
        window.clearTimeout(timer);
        reject(e);
      }
    });
  }

  /* Browser: POST with the user's own key. */
  function viaFetch(payload, key) {
    var controller = window.AbortController ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, TIMEOUT_MS);

    return fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key
      },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      window.clearTimeout(timer);
      return response;
    }, function (err) {
      window.clearTimeout(timer);
      throw err;
    });
  }

  /* A payload goes in; the model's raw message content comes out. */
  function complete(payload) {
    var native = bridge();
    var request = native ? viaApp(payload) : viaFetch(payload, readKey());

    return request.then(function (response) {
      return response.text().then(function (text) {
        if (!response.ok) throw new ApiError(response.status, text);

        var data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          throw new Error("Groq sent something I couldn't read.");
        }

        var choice = data && data.choices && data.choices[0];
        return String((choice && choice.message && choice.message.content) || "");
      });
    });
  }

  /* Models occasionally wrap JSON in prose or fences. Find it anyway. */
  function parseJson(text) {
    var attempts = [text];

    var fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) attempts.push(fenced[1]);

    var brace = [text.indexOf("{"), text.lastIndexOf("}")];
    if (brace[0] !== -1 && brace[1] > brace[0]) attempts.push(text.slice(brace[0], brace[1] + 1));

    var bracket = [text.indexOf("["), text.lastIndexOf("]")];
    if (bracket[0] !== -1 && bracket[1] > bracket[0]) attempts.push(text.slice(bracket[0], bracket[1] + 1));

    for (var i = 0; i < attempts.length; i++) {
      try {
        var value = JSON.parse(attempts[i]);
        if (value && typeof value === "object") return value;
      } catch (e) {
        /* try the next shape */
      }
    }
    return null;
  }

  function reasonFrom(body) {
    try {
      var data = JSON.parse(body);
      var message = data && data.error && data.error.message;
      if (message) return ": " + String(message).slice(0, 90);
    } catch (e) {
      /* not json */
    }
    return "";
  }

  function hasKey() {
    return !!bridge() || !!readKey();
  }

  WCT.ai = {
    ApiError: ApiError,
    readKey: readKey,
    writeKey: writeKey,
    hasKey: hasKey,
    useBuiltInKey: function () {
      return !!bridge();
    },
    complete: complete,
    parseJson: parseJson,
    reasonFrom: reasonFrom,

    /* The scan UI fills this in: it knows how to show the key panel. */
    askForKey: null,

    /* True when a request can be made; otherwise ask for a key and return false. */
    ensureKey: function (message) {
      if (hasKey()) return true;
      if (typeof WCT.ai.askForKey === "function") WCT.ai.askForKey(message);
      return false;
    }
  };
})();
