package com.example.app.ui.welcome;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;
import androidx.fragment.app.FragmentManager;

import com.example.app.BuildConfig;
import com.example.app.R;
import com.example.app.databinding.SheetWhatsNewBinding;
import com.example.app.util.AnimatedLogo;
import com.example.app.util.AppPrefs;
import com.example.app.util.Insets;
import com.google.android.material.bottomsheet.BottomSheetBehavior;
import com.google.android.material.bottomsheet.BottomSheetDialog;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;

/** News of the installed version. Shown once after an update, and from the settings. */
public class WhatsNewSheet extends BottomSheetDialogFragment {

    private static final String TAG = "whats_new";
    /** One icon per entry of R.array.whats_new_titles. */
    private static final int[] ICONS = {R.drawable.ic_settings, R.drawable.ic_sparkle, R.drawable.ic_shield};

    /** Does nothing if it is already open, so a double tap is harmless. */
    public static void show(@NonNull FragmentManager manager) {
        if (!manager.isStateSaved() && manager.findFragmentByTag(TAG) == null) new WhatsNewSheet().showNow(manager, TAG);
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        SheetWhatsNewBinding binding = SheetWhatsNewBinding.inflate(inflater, container, false);
        Insets.padBottom(binding.getRoot());
        ViewCompat.setAccessibilityHeading(binding.whatsNewTitle, true);
        binding.whatsNewVersion.setText(getString(R.string.app_version, BuildConfig.VERSION_NAME));
        FeatureList.fill(binding.whatsNewList, R.array.whats_new_titles, R.array.whats_new_texts, ICONS);
        binding.whatsNewDone.setOnClickListener(v -> dismiss());
        AnimatedLogo.play(binding.whatsNewLogo);
        AppPrefs.setNewsSeen(requireContext());
        return binding.getRoot();
    }

    @Override
    public void onStart() {
        super.onStart();
        BottomSheetBehavior<?> behavior = ((BottomSheetDialog) requireDialog()).getBehavior();
        behavior.setSkipCollapsed(true);
        behavior.setState(BottomSheetBehavior.STATE_EXPANDED);
    }
}
