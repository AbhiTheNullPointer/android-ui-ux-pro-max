package com.example.app.util;

import android.content.Context;
import android.content.SharedPreferences;
import android.text.TextUtils;

import androidx.annotation.NonNull;

import com.example.app.BuildConfig;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** What the user has already seen (the first start, the news of each version) and searched for. */
public final class AppPrefs {

    private static final String PREFS = "app";
    private static final String KEY_WELCOME_DONE = "welcome_done";
    private static final String KEY_SEEN_VERSION = "seen_version";
    private static final String KEY_RECENT_SEARCHES = "recent_searches";
    private static final int MAX_RECENT_SEARCHES = 5;

    private AppPrefs() { }

    public static boolean isWelcomeDone(@NonNull Context context) {
        return prefs(context).getBoolean(KEY_WELCOME_DONE, false);
    }

    /** A new user has seen the welcome screen, so the news of this version is not shown as well. */
    public static void setWelcomeDone(@NonNull Context context) {
        prefs(context).edit()
                .putBoolean(KEY_WELCOME_DONE, true)
                .putInt(KEY_SEEN_VERSION, BuildConfig.VERSION_CODE)
                .apply();
    }

    /** True on the first starts after an update, until "What's new" was shown. */
    public static boolean hasUnseenNews(@NonNull Context context) {
        return isWelcomeDone(context) && prefs(context).getInt(KEY_SEEN_VERSION, 0) < BuildConfig.VERSION_CODE;
    }

    public static void setNewsSeen(@NonNull Context context) {
        prefs(context).edit().putInt(KEY_SEEN_VERSION, BuildConfig.VERSION_CODE).apply();
    }

    /** Newest first. */
    @NonNull
    public static List<String> getRecentSearches(@NonNull Context context) {
        String saved = prefs(context).getString(KEY_RECENT_SEARCHES, "");
        return saved.isEmpty() ? new ArrayList<>() : new ArrayList<>(Arrays.asList(saved.split("\n")));
    }

    public static void addRecentSearch(@NonNull Context context, @NonNull String text) {
        String entry = text.trim().replace('\n', ' ');
        if (entry.isEmpty()) return;
        List<String> recent = getRecentSearches(context);
        recent.removeIf(entry::equalsIgnoreCase);
        recent.add(0, entry);
        saveRecentSearches(context, recent.subList(0, Math.min(recent.size(), MAX_RECENT_SEARCHES)));
    }

    public static void removeRecentSearch(@NonNull Context context, @NonNull String text) {
        List<String> recent = getRecentSearches(context);
        recent.remove(text);
        saveRecentSearches(context, recent);
    }

    private static void saveRecentSearches(Context context, List<String> recent) {
        prefs(context).edit().putString(KEY_RECENT_SEARCHES, TextUtils.join("\n", recent)).apply();
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
