/*
 * Tiny back end for the browser build.
 *
 * Serves the seven public web files and exposes POST /api/groq. The browser
 * sends the request body only; this process adds the Authorization header from
 * android/app/src/main/res/values/secrets.xml and forwards it to Groq. The key
 * never appears in a web asset, localStorage, or the browser's network log.
 *
 * JDK 21 only. No Gradle, Node, Python or third-party jars.
 */
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class GroqServer {
    private static final String ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
    private static final byte[] MASK = "whattocooktoday!".getBytes(StandardCharsets.UTF_8);

    /* Only these files may be downloaded. secrets.xml and server sources stay private. */
    private static final Set<String> ALLOWED = new HashSet<>(Arrays.asList(
            "index.html", "styles.css", "app.js", "recipes.js", "ai.js",
            "scanner.js", "chef.js", "logo.png"
    ));

    private final Path root;
    private final String key;
    private final HttpClient client;

    private GroqServer(Path root, String key) {
        this.root = root;
        this.key = key;
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public static void main(String[] args) throws Exception {
        Path root = Paths.get(args.length > 0 ? args[0] : ".").toAbsolutePath().normalize();
        int port = args.length > 1 ? Integer.parseInt(args[1]) : 8765;

        String key = loadKey(root);
        if (key.isEmpty()) {
            System.err.println("No Groq key found. Run android\\set-key.ps1 first.");
            System.exit(1);
            return;
        }

        GroqServer app = new GroqServer(root, key);
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/api/groq", app.new ApiHandler());
        server.createContext("/", app.new StaticHandler());
        server.setExecutor(Executors.newFixedThreadPool(4));
        server.start();

        System.out.println("What to Cook Today: http://127.0.0.1:" + port + "/");
        System.out.println("Groq key loaded server-side. Nothing to paste in the browser.");
    }

    /** Reuses the same obfuscated value the Android app ships. */
    private static String loadKey(Path root) throws IOException {
        Path file = root.resolve("android/app/src/main/res/values/secrets.xml");
        if (!Files.isRegularFile(file)) return "";

        String xml = new String(Files.readAllBytes(file), StandardCharsets.UTF_8);
        Matcher m = Pattern.compile("<string\\s+name=\"groq_key\"[^>]*>(.*?)</string>",
                Pattern.DOTALL).matcher(xml);
        if (!m.find()) return "";

        String encoded = m.group(1).trim();
        if (encoded.isEmpty()) return "";

        byte[] bytes = Base64.getDecoder().decode(encoded);
        for (int i = 0; i < bytes.length; i++) {
            bytes[i] = (byte) (bytes[i] ^ MASK[i % MASK.length]);
        }
        return new String(bytes, StandardCharsets.UTF_8).trim();
    }

    private static String contentType(String name) {
        String lower = name.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=utf-8";
        if (lower.endsWith(".css")) return "text/css; charset=utf-8";
        if (lower.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (lower.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private void send(HttpExchange exchange, int status, byte[] body, String type) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", type);
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }

    private void sendError(HttpExchange exchange, int status, String message) throws IOException {
        String json = "{\"error\":{\"message\":\"" + message.replace("\"", "'") + "\"}}";
        send(exchange, status, json.getBytes(StandardCharsets.UTF_8),
                "application/json; charset=utf-8");
    }

    private final class ApiHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            try {
                if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                    sendError(exchange, 405, "Use POST.");
                    return;
                }

                byte[] body = exchange.getRequestBody().readAllBytes();
                if (body.length == 0 || body.length > 8 * 1024 * 1024) {
                    sendError(exchange, 413, "Empty or oversized request.");
                    return;
                }

                HttpRequest request = HttpRequest.newBuilder(URI.create(ENDPOINT))
                        .timeout(Duration.ofSeconds(60))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + key)
                        .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                        .build();

                HttpResponse<byte[]> response = client.send(
                        request, HttpResponse.BodyHandlers.ofByteArray());
                send(exchange, response.statusCode(), response.body(),
                        "application/json; charset=utf-8");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                sendError(exchange, 502, "Groq request was interrupted.");
            } catch (Exception e) {
                sendError(exchange, 502, "Groq could not be reached.");
            } finally {
                exchange.close();
            }
        }
    }

    private final class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            try {
                String path = URLDecoder.decode(exchange.getRequestURI().getPath(),
                        StandardCharsets.UTF_8);
                if (path.equals("/")) path = "/index.html";
                String name = path.startsWith("/") ? path.substring(1) : path;

                if (!ALLOWED.contains(name)) {
                    sendError(exchange, 404, "Not found.");
                    return;
                }

                Path file = root.resolve(name).normalize();
                if (!file.startsWith(root) || !Files.isRegularFile(file)) {
                    sendError(exchange, 404, "Not found.");
                    return;
                }

                send(exchange, 200, Files.readAllBytes(file), contentType(name));
            } finally {
                exchange.close();
            }
        }
    }
}
