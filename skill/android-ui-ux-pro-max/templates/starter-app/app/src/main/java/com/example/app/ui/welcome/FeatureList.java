package com.example.app.ui.welcome;

import android.view.LayoutInflater;
import android.widget.LinearLayout;

import androidx.annotation.ArrayRes;
import androidx.annotation.NonNull;

import com.example.app.databinding.ItemFeatureBinding;

/** Fills a LinearLayout with one item_feature row per entry of the string arrays. */
final class FeatureList {

    private FeatureList() { }

    static void fill(@NonNull LinearLayout list, @ArrayRes int titles, @ArrayRes int texts, @NonNull int[] icons) {
        String[] title = list.getResources().getStringArray(titles);
        String[] text = list.getResources().getStringArray(texts);
        LayoutInflater inflater = LayoutInflater.from(list.getContext());
        list.removeAllViews();
        for (int i = 0; i < title.length; i++) {
            ItemFeatureBinding row = ItemFeatureBinding.inflate(inflater, list, true);
            row.featureIcon.setImageResource(icons[i]);
            row.featureTitle.setText(title[i]);
            row.featureText.setText(text[i]);
        }
    }
}
