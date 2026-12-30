package com.example.app.util;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.util.function.IntPredicate;

/**
 * Grid whose column count follows the width the RecyclerView really gets (not the screen width),
 * so it stays right beside a rail, in split screen and while the window is resized.
 */
public final class AdaptiveGrid extends GridLayoutManager {

    /** From this font scale on, columns get wider with the text, so words are not broken. */
    private static final float LARGE_FONT = 1.3f;

    private final int minItemWidth;

    private AdaptiveGrid(Context context, int minItemWidth) {
        super(context, 1);
        float fontScale = context.getResources().getConfiguration().fontScale;
        this.minItemWidth = Math.round(minItemWidth * (fontScale > LARGE_FONT ? fontScale : 1f));
    }

    /** @param fullWidth positions that span every column, e.g. headers */
    public static void attach(@NonNull RecyclerView list, int minItemWidth, @NonNull IntPredicate fullWidth) {
        AdaptiveGrid grid = new AdaptiveGrid(list.getContext(), minItemWidth);
        grid.setSpanSizeLookup(new SpanSizeLookup() {
            @Override
            public int getSpanSize(int position) {
                return fullWidth.test(position) ? grid.getSpanCount() : 1;
            }
        });
        list.setLayoutManager(grid);
    }

    /** Counts the columns before the items are placed, so no frame shows the old count. */
    @Override
    public void onLayoutChildren(RecyclerView.Recycler recycler, RecyclerView.State state) {
        if (!state.isPreLayout() && getWidth() > 0) {
            setSpanCount(Math.max(1, (getWidth() - getPaddingLeft() - getPaddingRight()) / minItemWidth));
        }
        super.onLayoutChildren(recycler, state);
    }
}
