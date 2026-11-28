/*
  Shared Groq plumbing.

  There is no key UI and no key in web storage. In the Android app a Java bridge
  owns the credential and makes the request. In a browser the page posts to the
  bundled local back end (/api/groq), which adds the Authorization header from
  secrets.xml before forwarding to Groq. The page only ever sees the reply.
*/
window.WCT = window.WCT || {};
(function () {
  "use strict";

  var PROXY = "/api/groq";
  var TIMEOUT_MS = 45000;

  function ApiError(status, body) {
    this.name = "ApiError";
    this.status = status;
    this.body = body || "";
    this.message = "Groq returned " + status;
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  /* ---------- transport ---------- */

  function bridge() {
    return window.ScanBridge && typeof window.ScanBridge.post === "function" ? window.ScanBridge : null;
  }

  /* True when a request can be made without asking the user for anything. */
  function available() {
    return !!bridge() || /^https?:$/.test(window.location.protocol);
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

  /* Browser: POST to the local back end, which holds the credential. */
  function viaProxy(payload) {
    var controller = window.AbortController ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, TIMEOUT_MS);

    return fetch(PROXY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
    var request = bridge() ? viaApp(payload) : viaProxy(payload);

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

  WCT.ai = {
    ApiError: ApiError,
    available: available,
    useBuiltInKey: available,
    complete: complete,
    parseJson: parseJson,
    reasonFrom: reasonFrom
  };
})();
