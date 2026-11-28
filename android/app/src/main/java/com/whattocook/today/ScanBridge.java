package com.whattocook.today;

import android.webkit.JavascriptInterface;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;

/**
 * Posts scan requests for the page so the shared key stays out of JavaScript,
 * localStorage and the WebView network log.
 *
 * The page builds the JSON body, prompt and all; this class only adds the
 * Authorization header and forwards it to Groq. The raw reply — status and
 * body — goes back to window.__wctScanResult(requestId, status, body), so all
 * parsing, error mapping and UI stay in scanner.js.
 */
public class ScanBridge {

    static final String NAME = "ScanBridge";

    private static final String ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final int CONNECT_TIMEOUT_MS = 15000;
    private static final int READ_TIMEOUT_MS = 60000;

    private final MainActivity activity;
    private final String key;

    ScanBridge(MainActivity activity, String key) {
        this.activity = activity;
        this.key = key;
    }

    /** Called from JavaScript. Returns immediately; the result arrives later. */
    @JavascriptInterface
    public void post(String requestId, String body) {
        new Thread(new Worker(this, requestId, body), "groq-scan").start();
    }

    /* Static nested classes only: d8 in build-tools 34 fails on anonymous ones. */
    private static final class Worker implements Runnable {

        private final ScanBridge bridge;
        private final String requestId;
        private final String body;

        Worker(ScanBridge bridge, String requestId, String body) {
            this.bridge = bridge;
            this.requestId = requestId;
            this.body = body;
        }

        @Override
        public void run() {
            int status = 0;
            String text = "";
            try {
                Reply reply = send(bridge.key, body);
                status = reply.status;
                text = reply.body;
            } catch (IOException e) {
                text = e.getMessage() == null ? e.toString() : e.getMessage();
            } catch (RuntimeException e) {
                text = e.toString();
            }
            bridge.activity.deliverScanResult(requestId, status, text);
        }
    }

    private static final class Reply {
        final int status;
        final String body;

        Reply(int status, String body) {
            this.status = status;
            this.body = body;
        }
    }

    private static Reply send(String key, String body) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(ENDPOINT).openConnection();
        try {
            connection.setRequestMethod("POST");
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("Authorization", "Bearer " + key);

            byte[] payload = body == null ? new byte[0] : body.getBytes(UTF8);
            connection.setFixedLengthStreamingMode(payload.length);

            OutputStream out = connection.getOutputStream();
            try {
                out.write(payload);
            } finally {
                out.close();
            }

            int status = connection.getResponseCode();
            InputStream in = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            return new Reply(status, in == null ? "" : readAll(in));
        } finally {
            connection.disconnect();
        }
    }

    private static String readAll(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int read;
            while ((read = in.read(chunk)) != -1) {
                buffer.write(chunk, 0, read);
            }
            return new String(buffer.toByteArray(), UTF8);
        } finally {
            in.close();
        }
    }
}
