package com.example.app;

import android.os.Bundle;
import android.view.View;

import androidx.activity.EdgeToEdge;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.ViewGroupCompat;
import androidx.fragment.app.Fragment;
import androidx.fragment.app.FragmentManager;
import androidx.lifecycle.Lifecycle;
import androidx.navigation.NavController;
import androidx.navigation.fragment.NavHostFragment;
import androidx.navigation.ui.NavigationUI;

import com.example.app.databinding.ActivityMainBinding;
import com.example.app.ui.welcome.WelcomeFragment;
import com.example.app.ui.welcome.WhatsNewSheet;
import com.example.app.util.AnimatedLogo;
import com.example.app.util.AppPrefs;
import com.example.app.util.Insets;
import com.example.app.util.ThemeManager;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.color.DynamicColors;

/**
 * Single-activity shell. The window width picks the layout:
 * layout/ = bottom navigation, layout-w600dp/ = navigation rail, layout-w1200dp/ = expanded rail.
 * Every variant uses the id navigation_bar, and both widgets are NavigationBarView, so this class
 * needs no size checks.
 */
public class MainActivity extends AppCompatActivity {

    private ActivityMainBinding binding;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this); // before super.onCreate()
        // It applied Theme.App again, which removes the wallpaper colors set just before.
        DynamicColors.applyToActivityIfAvailable(this, ThemeManager.DYNAMIC_COLORS);
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
        AnimatedLogo.finishOnSplash(this, splash);

        if (AppPrefs.isWelcomeDone(this)) {
            showApp();
            if (AppPrefs.hasUnseenNews(this)) {
                // After the splash logo, and only if the user is still here. Otherwise the next start shows it.
                getWindow().getDecorView().postDelayed(this::showNews, 2 * AnimatedLogo.DURATION_MS);
            }
            return;
        }
        // First start: the welcome steps fill the window. The app is built when they are done.
        FragmentManager fragments = getSupportFragmentManager();
        fragments.setFragmentResultListener(WelcomeFragment.RESULT_DONE, this, (key, result) -> {
            Fragment welcome = fragments.findFragmentById(android.R.id.content);
            if (welcome != null) fragments.beginTransaction().remove(welcome).commitNow();
            showApp();
        });
        if (savedInstanceState == null) {
            fragments.beginTransaction().add(android.R.id.content, new WelcomeFragment()).commit();
        }
    }

    private void showNews() {
        if (getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) WhatsNewSheet.show(getSupportFragmentManager());
    }

    private void showApp() {
        binding = ActivityMainBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());
        // Below API 30 one child consuming insets would hide them from its siblings.
        ViewGroupCompat.installCompatInsetsDispatch(binding.getRoot());
        Insets.consumeNavigationEdge(binding.navHost, binding.navigationBar, binding.navigationBar instanceof BottomNavigationView);

        NavHostFragment host = binding.navHost.getFragment();
        NavController controller = host.getNavController();
        NavigationUI.setupWithNavController(binding.navigationBar, controller);
    }

    /** Full-screen content such as search covers the bottom bar. A rail stays: it does not take height. */
    public void setBottomBarVisible(boolean visible) {
        if (!(binding.navigationBar instanceof BottomNavigationView)) return;
        binding.navigationBar.setVisibility(visible ? View.VISIBLE : View.GONE);
        ViewCompat.requestApplyInsets(binding.navHost);
    }
}
