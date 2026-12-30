package com.example.app.ui.settings;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;

import com.example.app.databinding.SheetPrivacyBinding;
import com.example.app.util.Insets;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;

/** The same text the user agreed to on the first start. */
public class PrivacySheet extends BottomSheetDialogFragment {

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        SheetPrivacyBinding binding = SheetPrivacyBinding.inflate(inflater, container, false);
        Insets.padBottom(binding.getRoot());
        ViewCompat.setAccessibilityHeading(binding.privacyTitle, true);
        return binding.getRoot();
    }
}
