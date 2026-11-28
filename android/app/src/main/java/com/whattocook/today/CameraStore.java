package com.whattocook.today;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Hands the system camera a writable content:// URI for one capture.
 *
 * The app has no AndroidX, so it cannot use FileProvider. This is the smallest
 * provider that does the same job: openFile() onto a file inside our own cache,
 * reachable only by the app we grant the URI to.
 */
public class CameraStore extends ContentProvider {

    public static final String AUTHORITY = "com.whattocook.today.capture";
    private static final String DIR = "captures";
    private static final long KEEP_MS = 24L * 60L * 60L * 1000L;

    public static Uri uriFor(String fileName) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY).appendPath(fileName).build();
    }

    /** Where the capture lands, or null when the name is not one we generated. */
    public static File fileFor(Uri uri, File cacheDir) {
        if (uri == null) return null;
        String name = uri.getLastPathSegment();
        if (name == null || !name.matches("[A-Za-z0-9._-]{1,64}")) return null;
        return new File(new File(cacheDir, DIR), name);
    }

    @Override
    public boolean onCreate() {
        /* Photos pile up in the cache; drop yesterday's on the next app start. */
        try {
            File dir = new File(getContext().getCacheDir(), DIR);
            File[] old = dir.listFiles();
            if (old != null) {
                long cutoff = System.currentTimeMillis() - KEEP_MS;
                for (File file : old) {
                    if (file.lastModified() < cutoff) file.delete();
                }
            }
        } catch (Exception ignored) {
            /* housekeeping only */
        }
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = fileFor(uri, getContext().getCacheDir());
        if (file == null) throw new FileNotFoundException("Bad capture path");

        int flags;
        if ("r".equals(mode)) {
            flags = ParcelFileDescriptor.MODE_READ_ONLY;
        } else {
            flags = ParcelFileDescriptor.MODE_WRITE_ONLY
                    | ParcelFileDescriptor.MODE_CREATE
                    | ParcelFileDescriptor.MODE_TRUNCATE;
        }
        return ParcelFileDescriptor.open(file, flags);
    }

    @Override
    public String getType(Uri uri) {
        return "image/jpeg";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        File file = fileFor(uri, getContext().getCacheDir());
        if (file == null) return null;

        String[] columns = projection != null
                ? projection
                : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};

        MatrixCursor cursor = new MatrixCursor(columns, 1);
        Object[] row = new Object[columns.length];
        for (int i = 0; i < columns.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(columns[i])) row[i] = file.getName();
            else if (OpenableColumns.SIZE.equals(columns[i])) row[i] = file.length();
            else row[i] = null;
        }
        cursor.addRow(row);
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
