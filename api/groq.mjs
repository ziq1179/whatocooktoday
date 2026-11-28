/*
  Vercel endpoint for the browser build.

  The page posts the Groq request body to /api/groq with no key attached. This
  function adds the credential server-side, so it never reaches the browser.

  Set GROQ_API_KEY in the Vercel project. If it is absent, the function falls
  back to the same obfuscated value the Android APK uses, so a fresh deployment
  still works without extra setup.
*/
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MASK = Buffer.from("whattocooktoday!", "utf8");

function decodeKey(encoded) {
  if (!encoded) return "";
  const bytes = Buffer.from(encoded, "base64");
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] ^= MASK[i % MASK.length];
  }
  return bytes.toString("utf8").trim();
}

async function bundledKey() {
  try {
    const { readFile } = await import("node:fs/promises");
    const url = new URL("../android/app/src/main/res/values/secrets.xml", import.meta.url);
    const xml = await readFile(url, "utf8");
    const match = xml.match(/<string\s+name="groq_key"[^>]*>([\s\S]*?)<\/string>/);
    return decodeKey(match ? match[1].trim() : "");
  } catch (error) {
    return "";
  }
}

let cachedKey;
async function apiKey() {
  if (cachedKey !== undefined) return cachedKey;
  const fromEnv = (process.env.GROQ_API_KEY || "").trim();
  cachedKey = fromEnv || (await bundledKey());
  return cachedKey;
}

function json(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function message(text) {
  return { error: { message: text } };
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return json(405, message("Use POST."));
    }

    let raw;
    try {
      raw = await request.arrayBuffer();
    } catch (error) {
      return json(400, message("Could not read the request body."));
    }

    if (!raw.byteLength || raw.byteLength > 8 * 1024 * 1024) {
      return json(413, message("Empty or oversized request."));
    }

    const key = await apiKey();
    if (!key) {
      return json(503, message("No Groq key is configured."));
    }

    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`
        },
        body: raw
      });

      return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: {
          "Content-Type": response.headers.get("content-type") || "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    } catch (error) {
      return json(502, message("Groq could not be reached."));
    }
  }
};
