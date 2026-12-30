package com.example.app.util;

import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;

import com.google.android.material.appbar.AppBarLayout;
import com.google.android.material.appbar.MaterialToolbar;

public final class AppBars {

    private static final int SHORT_WINDOW_DP = 480;

    private AppBars() { }

    /** On a phone in landscape a large title would take a third of the window, so it starts collapsed. */
    public static void collapseWhenShort(@NonNull AppBarLayout bar) {
        if (bar.getResources().getConfiguration().screenHeightDp < SHORT_WINDOW_DP) bar.setExpanded(false, false);
    }

    /** At a large font size a collapsed title and subtitle need more than the 64dp of the toolbar. */
    public static void growForLargeText(@NonNull MaterialToolbar toolbar) {
        DisplayMetrics metrics = toolbar.getResources().getDisplayMetrics();
        // Line height is 28/22 of the text size for TitleLarge and 16/12 for LabelMedium.
        float needed = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 22, metrics) * 28 / 22
                + TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 12, metrics) * 16 / 12
                + TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 12, metrics);
        ViewGroup.LayoutParams small = toolbar.getLayoutParams();
        int extra = Math.round(needed) - small.height;
        if (extra <= 0) return;
        small.height += extra;
        toolbar.setLayoutParams(small);
        View collapsing = (View) toolbar.getParent();
        ViewGroup.LayoutParams tall = collapsing.getLayoutParams();
        tall.height += extra;
        collapsing.setLayoutParams(tall);
    }
}
