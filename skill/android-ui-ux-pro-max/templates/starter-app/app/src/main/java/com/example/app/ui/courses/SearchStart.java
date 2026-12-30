package com.example.app.ui.courses;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;

import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;

import com.example.app.R;
import com.example.app.databinding.ViewSearchStartBinding;
import com.example.app.util.AppPrefs;
import com.google.android.material.chip.Chip;

import java.util.List;

/** The search page before typing: recent searches as input chips, ideas as suggestion chips. */
final class SearchStart {

    interface OnText {
        void onText(@NonNull String text);
    }

    private SearchStart() { }

    static void fill(@NonNull ViewSearchStartBinding binding, @NonNull OnText onText) {
        ViewCompat.setAccessibilityHeading(binding.recentTitle, true);
        ViewCompat.setAccessibilityHeading(binding.suggestionTitle, true);
        LayoutInflater inflater = LayoutInflater.from(binding.getRoot().getContext());
        binding.suggestionChips.removeAllViews();
        for (String text : binding.getRoot().getResources().getStringArray(R.array.subjects)) {
            Chip chip = (Chip) inflater.inflate(R.layout.item_suggestion_chip, binding.suggestionChips, false);
            chip.setText(text);
            chip.setOnClickListener(v -> onText.onText(text));
            binding.suggestionChips.addView(chip);
        }
        showRecent(binding, onText);
    }

    /** Call it again after a search was added. */
    static void showRecent(@NonNull ViewSearchStartBinding binding, @NonNull OnText onText) {
        Context context = binding.getRoot().getContext();
        List<String> recent = AppPrefs.getRecentSearches(context);
        int visibility = recent.isEmpty() ? View.GONE : View.VISIBLE;
        binding.recentTitle.setVisibility(visibility);
        binding.recentChips.setVisibility(visibility);
        binding.recentChips.removeAllViews();
        for (String text : recent) {
            Chip chip = (Chip) LayoutInflater.from(context).inflate(R.layout.item_input_chip, binding.recentChips, false);
            chip.setText(text);
            chip.setCloseIconVisible(true);
            chip.setCloseIconContentDescription(context.getString(R.string.search_remove, text));
            chip.setOnClickListener(v -> onText.onText(text));
            chip.setOnCloseIconClickListener(v -> {
                AppPrefs.removeRecentSearch(context, text);
                showRecent(binding, onText);
            });
            binding.recentChips.addView(chip);
        }
    }
}
