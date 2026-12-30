package com.example.app.util;

import android.app.UiModeManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatDelegate;

import com.google.android.material.color.DynamicColorsOptions;

/** Persists System / Light / Dark and the dynamic color choice. */
public final class ThemeManager {

    /** The condition is checked for every Activity, so the setting works without a restart. */
    public static final DynamicColorsOptions DYNAMIC_COLORS = new DynamicColorsOptions.Builder()
            .setPrecondition((activity, theme) -> isDynamicColorEnabled(activity))
            .build();

    private static final String PREFS = "appearance";
    private static final String KEY_NIGHT_MODE = "night_mode";
    private static final String KEY_DYNAMIC_COLOR = "dynamic_color";

    private ThemeManager() { }

    /** Call from Application.onCreate(), before any Activity starts. */
    public static void applyNightMode(@NonNull Context context) {
        AppCompatDelegate.setDefaultNightMode(getNightMode(context));
    }

    public static int getNightMode(@NonNull Context context) {
        return prefs(context).getInt(KEY_NIGHT_MODE, AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM);
    }

    /** @param mode one of the AppCompatDelegate.MODE_NIGHT_* constants */
    public static void setNightMode(@NonNull Context context, int mode) {
        prefs(context).edit().putInt(KEY_NIGHT_MODE, mode).apply();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            // Tells the system, so that the splash screen of the next start has the same theme.
            context.getSystemService(UiModeManager.class).setApplicationNightMode(
                    mode == AppCompatDelegate.MODE_NIGHT_YES ? UiModeManager.MODE_NIGHT_YES
                            : mode == AppCompatDelegate.MODE_NIGHT_NO ? UiModeManager.MODE_NIGHT_NO
                            : UiModeManager.MODE_NIGHT_AUTO);
        }
        AppCompatDelegate.setDefaultNightMode(mode);
    }

    public static boolean isDynamicColorEnabled(@NonNull Context context) {
        return prefs(context).getBoolean(KEY_DYNAMIC_COLOR, false);
    }

    /** Recreate the Activity afterwards to apply the change. */
    public static void setDynamicColorEnabled(@NonNull Context context, boolean enabled) {
        prefs(context).edit().putBoolean(KEY_DYNAMIC_COLOR, enabled).apply();
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
