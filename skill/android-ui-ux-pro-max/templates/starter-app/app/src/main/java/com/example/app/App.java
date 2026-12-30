package com.example.app;

import android.app.Application;

import com.example.app.util.Notifications;
import com.example.app.util.ThemeManager;
import com.google.android.material.color.DynamicColors;

/** Applies the saved theme mode and, when the user opted in, wallpaper colors (Android 12+). */
public class App extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        ThemeManager.applyNightMode(this);
        DynamicColors.applyToActivitiesIfAvailable(this, ThemeManager.DYNAMIC_COLORS);
        Notifications.createChannel(this);
    }
}
