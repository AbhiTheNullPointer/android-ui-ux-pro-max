package com.example.app.util;

import android.content.Context;

import androidx.appcompat.app.AppCompatDelegate;

/** Persists and applies System / Light / Dark mode. Call apply() from Application.onCreate(). */
public final class ThemeManager {
    private static final String PREFS = "app_prefs";
    private static final String KEY_NIGHT_MODE = "night_mode";

    private ThemeManager() { }

    public static void apply(Context context) {
        int mode = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getInt(KEY_NIGHT_MODE, AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM);
        AppCompatDelegate.setDefaultNightMode(mode);
    }

    public static void set(Context context, int mode) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_NIGHT_MODE, mode).apply();
        AppCompatDelegate.setDefaultNightMode(mode);
    }
}
