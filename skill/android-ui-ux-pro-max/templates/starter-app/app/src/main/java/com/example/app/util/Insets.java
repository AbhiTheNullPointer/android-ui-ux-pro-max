package com.example.app.util;

import android.view.View;

import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

/**
 * Edge-to-edge helpers. Each view adds the inset of the edge it touches to its own XML padding,
 * so backgrounds still draw behind the system bars.
 */
public final class Insets {

    private static final int BARS = WindowInsetsCompat.Type.systemBars()
            | WindowInsetsCompat.Type.displayCutout();

    private Insets() { }

    /** Left and right padding, for a screen root. */
    public static void padHorizontal(@NonNull View view) {
        pad(view, true, false, false, false);
    }

    /** Bottom padding, for scrolling content. Set clipToPadding="false" on the view. */
    public static void padBottom(@NonNull View view) {
        pad(view, false, false, true, false);
    }

    /** Bottom padding that also clears the keyboard, for results below a search field. */
    public static void padBottomWithIme(@NonNull View view) {
        pad(view, false, false, true, true);
    }

    /** All edges, for content that fills the window. */
    public static void padAll(@NonNull View view) {
        pad(view, true, true, true, false);
    }

    /** All edges plus the keyboard, for a form that fills the window. */
    public static void padAllWithIme(@NonNull View view) {
        pad(view, true, true, true, true);
    }

    private static void pad(View view, boolean horizontal, boolean top, boolean bottom, boolean ime) {
        final int left0 = view.getPaddingLeft();
        final int top0 = view.getPaddingTop();
        final int right0 = view.getPaddingRight();
        final int bottom0 = view.getPaddingBottom();
        ViewCompat.setOnApplyWindowInsetsListener(view, (v, insets) -> {
            androidx.core.graphics.Insets bars =
                    insets.getInsets(ime ? BARS | WindowInsetsCompat.Type.ime() : BARS);
            v.setPadding(
                    left0 + (horizontal ? bars.left : 0),
                    top0 + (top ? bars.top : 0),
                    right0 + (horizontal ? bars.right : 0),
                    bottom0 + (bottom ? bars.bottom : 0));
            return insets;
        });
    }

    /**
     * Removes the edge already covered by the navigation component before insets reach the
     * content: the bottom edge for a navigation bar, the start edge for a navigation rail.
     * While the component is hidden, the content gets all insets.
     */
    public static void consumeNavigationEdge(@NonNull View content, @NonNull View navigation, boolean bottomBar) {
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            if (navigation.getVisibility() != View.VISIBLE) return insets;
            boolean rtl = v.getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
            WindowInsetsCompat.Builder builder = new WindowInsetsCompat.Builder(insets);
            int[] types = {WindowInsetsCompat.Type.navigationBars(), WindowInsetsCompat.Type.displayCutout()};
            for (int type : types) {
                androidx.core.graphics.Insets i = insets.getInsets(type);
                builder.setInsets(type, bottomBar
                        ? androidx.core.graphics.Insets.of(i.left, i.top, i.right, 0)
                        : androidx.core.graphics.Insets.of(rtl ? i.left : 0, i.top, rtl ? 0 : i.right, i.bottom));
            }
            return builder.build();
        });
    }
}
