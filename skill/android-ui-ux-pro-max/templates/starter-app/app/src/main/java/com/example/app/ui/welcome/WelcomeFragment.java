package com.example.app.ui.welcome;

import android.Manifest;
import android.graphics.LinearGradient;
import android.graphics.Shader;
import android.os.Build;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;
import androidx.fragment.app.Fragment;
import androidx.transition.TransitionManager;

import com.example.app.R;
import com.example.app.databinding.FragmentWelcomeBinding;
import com.example.app.databinding.ViewWelcomePagesBinding;
import com.example.app.util.AnimatedLogo;
import com.example.app.util.AppPrefs;
import com.example.app.util.Insets;
import com.example.app.util.Notifications;
import com.google.android.material.color.MaterialColors;
import com.google.android.material.transition.MaterialSharedAxis;

/**
 * First start: introduction, privacy policy, notification permission (Android 13+ only).
 * MainActivity shows it instead of the app until it sends RESULT_DONE.
 */
public class WelcomeFragment extends Fragment {

    public static final String RESULT_DONE = "welcome_done";

    private static final int STEP_INTRO = 0;
    private static final int STEP_PRIVACY = 1;
    private static final int STEP_PERMISSION = 2;
    private static final String KEY_STEP = "step";
    private static final String KEY_STEPS = "steps";

    private static final int[] FEATURE_ICONS = {R.drawable.ic_school, R.drawable.ic_devices, R.drawable.ic_dark_mode};
    private static final int[] PERMISSION_ICONS = {R.drawable.ic_notifications};

    private int step = STEP_INTRO;
    private int steps;
    private ViewWelcomePagesBinding pages;

    // Both answers lead into the app: it works without notifications.
    private final ActivityResultLauncher<String> askNotifications = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(), granted -> finish());

    private final OnBackPressedCallback previousStep = new OnBackPressedCallback(false) {
        @Override
        public void handleOnBackPressed() {
            goTo(step - 1);
        }
    };

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null) {
            steps = Notifications.mustAsk(requireContext()) ? 3 : 2;
        } else {
            step = savedInstanceState.getInt(KEY_STEP);
            steps = savedInstanceState.getInt(KEY_STEPS);
        }
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        FragmentWelcomeBinding binding = FragmentWelcomeBinding.inflate(inflater, container, false);
        pages = binding.pages;
        Insets.padAll(pages.getRoot());
        if (binding.brandLogo != null) { // wide windows show the logo in its own pane
            pages.welcomeLogo.setVisibility(View.GONE);
            if (state == null) AnimatedLogo.play(binding.brandLogo);
        }
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        pages.titleIntro.setText(getString(R.string.welcome_title, getString(R.string.app_name)));
        for (TextView title : new TextView[]{pages.titleIntro, pages.titlePrivacy, pages.titlePermission}) {
            ViewCompat.setAccessibilityHeading(title, true);
            paintGradient(title);
        }
        FeatureList.fill(pages.featureList, R.array.welcome_feature_titles, R.array.welcome_feature_texts, FEATURE_ICONS);
        FeatureList.fill(pages.permissionList, R.array.welcome_permission_titles, R.array.welcome_permission_texts, PERMISSION_ICONS);

        pages.welcomeProgress.setMax(steps);
        pages.welcomeContinue.setOnClickListener(v -> onContinue());
        pages.welcomeSkip.setOnClickListener(v -> finish());
        requireActivity().getOnBackPressedDispatcher().addCallback(getViewLifecycleOwner(), previousStep);
        AnimatedLogo.play(pages.welcomeLogo);
    }

    /** The checkbox has its saved state only from here on. */
    @Override
    public void onViewStateRestored(@Nullable Bundle savedInstanceState) {
        super.onViewStateRestored(savedInstanceState);
        pages.welcomeAgree.setOnCheckedChangeListener((box, checked) -> showStep());
        showStep();
    }

    private void onContinue() {
        if (step < steps - 1) {
            goTo(step + 1);
        } else if (step == STEP_PERMISSION && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS);
        } else {
            finish();
        }
    }

    private void goTo(int next) {
        TransitionManager.beginDelayedTransition(pages.welcomeFrame, new MaterialSharedAxis(MaterialSharedAxis.X, next > step));
        step = next;
        showStep();
    }

    private void showStep() {
        pages.pageIntro.setVisibility(visibleIf(step == STEP_INTRO));
        pages.pagePrivacy.setVisibility(visibleIf(step == STEP_PRIVACY));
        pages.pagePermission.setVisibility(visibleIf(step == STEP_PERMISSION));
        pages.welcomeAgree.setVisibility(visibleIf(step == STEP_PRIVACY));
        pages.welcomeSkip.setVisibility(visibleIf(step == STEP_PERMISSION));

        pages.welcomeContinue.setEnabled(step != STEP_PRIVACY || pages.welcomeAgree.isChecked());
        pages.welcomeContinue.setText(step == STEP_PERMISSION ? R.string.welcome_allow : R.string.action_continue);
        String position = getString(R.string.welcome_step, step + 1, steps);
        pages.welcomeProgress.setProgressCompat(step + 1, true);
        pages.welcomeProgress.setContentDescription(position);
        ViewCompat.setAccessibilityPaneTitle(pages.welcomeFrame, position); // announced when it changes
        previousStep.setEnabled(step > STEP_INTRO);
    }

    private void finish() {
        AppPrefs.setWelcomeDone(requireContext());
        getParentFragmentManager().setFragmentResult(RESULT_DONE, Bundle.EMPTY);
    }

    /** Primary to tertiary. Both roles are readable on the surface color. */
    private static void paintGradient(TextView view) {
        int from = MaterialColors.getColor(view, androidx.appcompat.R.attr.colorPrimary);
        int to = MaterialColors.getColor(view, com.google.android.material.R.attr.colorTertiary);
        view.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
            if (r - l == or - ol) return;
            view.getPaint().setShader(new LinearGradient(0, 0, r - l, 0, from, to, Shader.TileMode.CLAMP));
            view.invalidate();
        });
    }

    private static int visibleIf(boolean visible) {
        return visible ? View.VISIBLE : View.GONE;
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putInt(KEY_STEP, step);
        outState.putInt(KEY_STEPS, steps);
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        pages = null;
    }
}
