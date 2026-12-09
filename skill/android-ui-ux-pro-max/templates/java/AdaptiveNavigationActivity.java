package com.example.app.ui;

import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.navigation.NavigationView;
import com.google.android.material.navigationrail.NavigationRailView;

/**
 * Base Activity that adapts navigation to the current window width:
 *   compact  (< 600dp)  → bottom navigation
 *   medium   (≥ 600dp)  → navigation rail
 *   expanded (≥ 840dp)  → permanent navigation drawer
 *
 * Replace the package, layout IDs and menu handling to suit your app.
 * Your layout files must provide the right views:
 *   res/layout/            → bottom_nav (BottomNavigationView)
 *   res/layout-w600dp/     → navigation_rail (NavigationRailView)
 *   res/layout-w840dp/     → nav_drawer (NavigationView, permanent)
 *
 * All three files share the same nav_host_fragment ID.
 */
public abstract class AdaptiveNavigationActivity extends AppCompatActivity {

    // Nullable – only the view present in the inflated layout will be non-null
    @Nullable protected BottomNavigationView bottomNav;
    @Nullable protected NavigationRailView    navigationRail;
    @Nullable protected NavigationView        navDrawer;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
        setContentView(getLayoutRes());
        applyWindowInsets();
        bindNavigationViews();
        adaptNavigation();
    }

    /** Override and return R.layout.activity_main (or your root layout). */
    protected abstract int getLayoutRes();

    /** Override and return R.id.coordinator (or your root view ID). */
    protected abstract int getRootViewId();

    // -------------------------------------------------------------------------
    // Window insets
    // -------------------------------------------------------------------------

    private void applyWindowInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(getRootViewId()), (v, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
    }

    // -------------------------------------------------------------------------
    // Navigation wiring
    // -------------------------------------------------------------------------

    private void bindNavigationViews() {
        // These will be null when the layout does not contain them (intentional)
        bottomNav      = findViewById(R.id.bottom_nav);
        navigationRail = findViewById(R.id.navigation_rail);
        navDrawer      = findViewById(R.id.nav_drawer);

        if (bottomNav != null) {
            bottomNav.setOnItemSelectedListener(item -> onDestinationSelected(item.getItemId()));
            bottomNav.setOnItemReselectedListener(item -> onDestinationReselected(item.getItemId()));
        }
        if (navigationRail != null) {
            navigationRail.setOnItemSelectedListener(item -> onDestinationSelected(item.getItemId()));
        }
        if (navDrawer != null) {
            navDrawer.setNavigationItemSelectedListener(item -> {
                boolean handled = onDestinationSelected(item.getItemId());
                item.setChecked(handled);
                return handled;
            });
        }
    }

    private void adaptNavigation() {
        float widthDp = getResources().getDisplayMetrics().widthPixels
                / getResources().getDisplayMetrics().density;

        boolean compact  = widthDp < 600f;
        boolean medium   = widthDp >= 600f && widthDp < 840f;
        boolean expanded = widthDp >= 840f;

        if (bottomNav != null)      bottomNav.setVisibility(compact  ? View.VISIBLE : View.GONE);
        if (navigationRail != null) navigationRail.setVisibility(medium   ? View.VISIBLE : View.GONE);
        if (navDrawer != null)      navDrawer.setVisibility(expanded ? View.VISIBLE : View.GONE);
    }

    // -------------------------------------------------------------------------
    // Override in subclass
    // -------------------------------------------------------------------------

    /**
     * Called when a navigation destination is selected.
     * Load the appropriate fragment and return true.
     */
    protected boolean onDestinationSelected(int itemId) {
        return false;
    }

    /**
     * Called when the currently selected destination is tapped again.
     * Override to scroll the current screen to top.
     */
    protected void onDestinationReselected(int itemId) { }
}
