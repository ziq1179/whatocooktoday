package com.whattocook.today;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;

/**
 * WebView shell.
 *
 * The whole app lives in assets/ and is served from a virtual https origin so that
 * localStorage, the clipboard and fetch behave like they do in a normal browser.
 * The only network traffic is the optional fridge scan to Groq; everything else is
 * local, and the scan's shared key stays on this side of the WebView (see
 * ScanBridge). The camera is reached through the system camera app, which is why
 * the app asks for no camera permission of its own.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int CHROME = Color.WHITE;

    private static final int REQ_CAPTURE = 1001;
    private static final int REQ_PICK = 1002;

    private static final String CAPTURE_DIR = "captures";

    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private Uri captureUri;
    private String captureName;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(CHROME);
        window.setNavigationBarColor(CHROME);
        window.getDecorView().setSystemUiVisibility(lightBars());

        webView = new WebView(this);
        webView.setBackgroundColor(CHROME);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        /* File inputs hand back content:// URIs (camera capture, gallery picks). */
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(false);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(true);

        webView.setWebViewClient(new LocalContentClient(getAssets()));
        webView.setWebChromeClient(new FilePicker(this));

        /*
         * When a key is baked in, the page gets a bridge instead of a key field:
         * scanning just works, and the key never appears in localStorage, devtools
         * or the WebView network log. Built without a key, the page falls back to
         * asking the user for their own.
         */
        String groqKey = Secrets.groqKey(this);
        if (!groqKey.isEmpty()) {
            webView.addJavascriptInterface(new ScanBridge(this, groqKey), ScanBridge.NAME);
        }

        setContentView(webView);
        webView.loadUrl(START_URL);
    }

    private static int lightBars() {
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        return flags;
    }

    /* ---------- file chooser: camera first, gallery as the fallback ---------- */

    boolean beginFileChooser(ValueCallback<Uri[]> callback, WebChromeClient.FileChooserParams params) {
        if (fileCallback != null) {
            fileCallback.onReceiveValue(null);
        }
        fileCallback = callback;
        captureUri = null;
        captureName = null;
        return startFileChooser(params);
    }

    private boolean startFileChooser(WebChromeClient.FileChooserParams params) {
        if (wantsCamera(params) && startCamera()) {
            return true;
        }

        try {
            Intent pick = params.createIntent();
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(pick, REQ_PICK);
            return true;
        } catch (ActivityNotFoundException e) {
            finishFileChooser(null);
            return false;
        }
    }

    private static boolean wantsCamera(WebChromeClient.FileChooserParams params) {
        if (!params.isCaptureEnabled()) return false;

        String[] accept = params.getAcceptTypes();
        if (accept == null || accept.length == 0) return true;

        for (String type : accept) {
            if (type != null && type.trim().toLowerCase(Locale.US).startsWith("image/")) return true;
        }
        return false;
    }

    private boolean startCamera() {
        try {
            File dir = new File(getCacheDir(), CAPTURE_DIR);
            if (!dir.exists() && !dir.mkdirs()) return false;

            String name = "fridge-" + System.currentTimeMillis() + ".jpg";
            Uri target = CameraStore.uriFor(name);

            Intent capture = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            capture.putExtra(MediaStore.EXTRA_OUTPUT, target);
            capture.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);

            captureUri = target;
            captureName = name;
            startActivityForResult(capture, REQ_CAPTURE);
            return true;
        } catch (ActivityNotFoundException e) {
            captureUri = null;
            captureName = null;
            return false;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_CAPTURE) {
            Uri result = null;
            if (resultCode == RESULT_OK && captureUri != null) {
                File shot = new File(new File(getCacheDir(), CAPTURE_DIR), captureName);
                if (shot.exists() && shot.length() > 0) result = captureUri;
            }
            finishFileChooser(result == null ? null : new Uri[]{result});
            captureUri = null;
            captureName = null;
            return;
        }

        if (requestCode == REQ_PICK) {
            finishFileChooser(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            return;
        }

        super.onActivityResult(requestCode, resultCode, data);
    }

    private void finishFileChooser(Uri[] result) {
        if (fileCallback != null) {
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface(ScanBridge.NAME);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /* ---------- scan bridge ---------- */

    /** Called from ScanBridge's worker thread. */
    void deliverScanResult(String requestId, int status, String body) {
        runOnUiThread(new Deliverer(this, requestId, status, body));
    }

    void deliverNow(String requestId, int status, String body) {
        WebView view = webView;
        if (view == null) return;

        view.evaluateJavascript(
                "window.__wctScanResult(" + jsString(requestId) + "," + status + ","
                        + jsString(body == null ? "" : body) + ");",
                null);
    }

    /* JSON quoted, plus the two characters that are legal in JSON but not in JS. */
    private static String jsString(String value) {
        return JSONObject.quote(value)
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029");
    }

    private static final class Deliverer implements Runnable {

        private final MainActivity activity;
        private final String requestId;
        private final int status;
        private final String body;

        Deliverer(MainActivity activity, String requestId, int status, String body) {
            this.activity = activity;
            this.requestId = requestId;
            this.status = status;
            this.body = body;
        }

        @Override
        public void run() {
            activity.deliverNow(requestId, status, body);
        }
    }

    /*
     * d8 in build-tools 34 fails on anonymous inner classes that reach back to the
     * activity, so this stays a static nested class with an explicit reference.
     */
    private static class FilePicker extends WebChromeClient {

        private final MainActivity activity;

        FilePicker(MainActivity activity) {
            this.activity = activity;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            return activity.beginFileChooser(callback, params);
        }
    }

    private static String mimeTypeFor(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static class LocalContentClient extends WebViewClient {

        private final AssetManager assets;

        LocalContentClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (HOST.equals(uri.getHost())) return false;

            /*
             * Assets stay in the app; real links (the Groq key page) go to the browser.
             * fetch() to the API is not a navigation, so this never touches the scan.
             */
            String scheme = uri.getScheme();
            if ("https".equals(scheme) || "http".equals(scheme)) {
                try {
                    view.getContext().startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    /* nothing can open it — just stay put */
                }
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            String prefix = "https://" + HOST + "/";
            if (!url.startsWith(prefix)) return null;

            String path = url.substring(prefix.length());
            int cut = path.indexOf('?');
            if (cut >= 0) path = path.substring(0, cut);
            cut = path.indexOf('#');
            if (cut >= 0) path = path.substring(0, cut);
            if (path.isEmpty()) path = "index.html";
            if (path.contains("..")) return null;

            try {
                InputStream stream = assets.open(path);
                HashMap<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(mimeTypeFor(path), "utf-8", 200, "OK", headers, stream);
            } catch (IOException e) {
                return new WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        404,
                        "Not Found",
                        new HashMap<String, String>(),
                        new ByteArrayInputStream("Not found".getBytes())
                );
            }
        }
    }
}
