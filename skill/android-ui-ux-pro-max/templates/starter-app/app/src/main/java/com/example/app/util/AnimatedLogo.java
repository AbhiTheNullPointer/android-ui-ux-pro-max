package com.example.app.util;

import android.graphics.drawable.Animatable;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.view.View;
import android.widget.ImageView;
import android.window.SplashScreenView;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.core.splashscreen.SplashScreen;

/** Plays drawable/logo_animated.xml inside the app and lets the splash screen finish it. */
public final class AnimatedLogo {

    /** Length of drawable/logo_animated.xml; also windowSplashScreenAnimationDuration in styles.xml. */
    public static final long DURATION_MS = 950;
    private static final long FADE_MS = 150;

    private AnimatedLogo() { }

    /** Starts the animation of an ImageView that shows logo_animated. */
    public static void play(@NonNull ImageView view) {
        Drawable logo = view.getDrawable();
        if (logo instanceof Animatable) ((Animatable) logo).start();
    }

    /**
     * Without this, the splash screen disappears with the first frame of the app and cuts the
     * animation short. Before Android 12 the splash logo does not move, so there is nothing to wait for.
     */
    public static void finishOnSplash(@NonNull ComponentActivity activity, @NonNull SplashScreen splash) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
        splash.setOnExitAnimationListener(provider -> {
            Runnable remove = () -> {
                provider.remove();
                EdgeToEdge.enable(activity); // the splash changed the color of the system bar icons
            };
            // Starts from a notification can come without a logo; provider.getIconView() fails then.
            View icon = provider.getView() instanceof SplashScreenView
                    ? ((SplashScreenView) provider.getView()).getIconView() : null;
            if (icon == null) {
                remove.run();
                return;
            }
            long started = provider.getIconAnimationStartMillis();
            long left = started == 0 ? 0 : started + DURATION_MS - System.currentTimeMillis();
            icon.animate()
                    .alpha(0f)
                    .setStartDelay(Math.max(0, Math.min(left, DURATION_MS)))
                    .setDuration(FADE_MS)
                    .withEndAction(remove)
                    .start();
        });
    }
}
