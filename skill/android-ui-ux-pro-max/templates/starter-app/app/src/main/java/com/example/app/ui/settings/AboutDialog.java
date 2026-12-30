package com.example.app.ui.settings;

import android.app.Dialog;
import android.os.Bundle;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.DialogFragment;

import com.example.app.BuildConfig;
import com.example.app.R;
import com.example.app.databinding.DialogAboutBinding;
import com.example.app.util.AnimatedLogo;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

public class AboutDialog extends DialogFragment {

    @NonNull
    @Override
    public Dialog onCreateDialog(@Nullable Bundle savedInstanceState) {
        DialogAboutBinding binding = DialogAboutBinding.inflate(getLayoutInflater());
        binding.aboutVersion.setText(getString(R.string.app_version, BuildConfig.VERSION_NAME));
        AnimatedLogo.play(binding.aboutLogo);
        return new MaterialAlertDialogBuilder(requireContext())
                .setView(binding.getRoot())
                .setPositiveButton(R.string.action_got_it, null)
                .create();
    }
}
