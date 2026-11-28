package com.whattocook.today;

import android.content.Context;
import android.util.Base64;

/**
 * The shared Groq key for the fridge scan.
 *
 * The key never reaches the web layer: the page asks ScanBridge to make the
 * request, and only this class holds the credential. It is stored in
 * res/values/secrets.xml as base64 of the XORed bytes, so a plain search of the
 * APK for "gsk_" finds nothing. That is obscurity, not security — anyone who
 * disassembles the APK can still recover it.
 *
 * Rewrite the resource with android\set-key.ps1 rather than editing it by hand.
 */
final class Secrets {

    /* Keep the mask in step with android\set-key.ps1. */
    private static final byte[] MASK = {
            'w', 'h', 'a', 't', 't', 'o', 'c', 'o', 'o', 'k', 't', 'o', 'd', 'a', 'y', '!'
    };

    private Secrets() {
    }

    /** The decoded key, or "" when none was baked in. */
    static String groqKey(Context context) {
        try {
            String encoded = context.getString(R.string.groq_key).trim();
            if (encoded.isEmpty()) return "";

            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            for (int i = 0; i < bytes.length; i++) {
                bytes[i] = (byte) (bytes[i] ^ MASK[i % MASK.length]);
            }
            return new String(bytes, "UTF-8").trim();
        } catch (Exception e) {
            /* No key, or a corrupt one: the app falls back to asking the user. */
            return "";
        }
    }
}
