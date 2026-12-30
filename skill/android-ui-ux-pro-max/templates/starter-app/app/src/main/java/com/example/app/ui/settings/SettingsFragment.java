package com.example.app.ui.settings;

import android.content.Intent;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.CompoundButton;
import android.widget.Switch;

import androidx.annotation.AttrRes;
import androidx.annotation.DrawableRes;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.StringRes;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.view.AccessibilityDelegateCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat;
import androidx.fragment.app.DialogFragment;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.example.app.BuildConfig;
import com.example.app.R;
import com.example.app.data.CourseRepository;
import com.example.app.databinding.FragmentSettingsBinding;
import com.example.app.databinding.ItemSettingBinding;
import com.example.app.ui.CoursesViewModel;
import com.example.app.ui.auth.LoginActivity;
import com.example.app.ui.welcome.WhatsNewSheet;
import com.example.app.util.AppBars;
import com.example.app.util.Insets;
import com.example.app.util.Notifications;
import com.example.app.util.ThemeManager;
import com.google.android.material.color.DynamicColors;
import com.google.android.material.color.MaterialColors;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

/** Grouped cards of item_setting rows. Settings apply immediately; there is no Save button. */
public class SettingsFragment extends Fragment {

    /** Same order as R.array.theme_modes. */
    private static final int[] MODES = {
            AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM,
            AppCompatDelegate.MODE_NIGHT_NO,
            AppCompatDelegate.MODE_NIGHT_YES,
    };

    // Icon tile colors, one pair per section: {background, icon}.
    private static final int[] PRIMARY = {androidx.appcompat.R.attr.colorPrimary,
            com.google.android.material.R.attr.colorOnPrimary};
    private static final int[] SECONDARY = {com.google.android.material.R.attr.colorSecondary,
            com.google.android.material.R.attr.colorOnSecondary};
    private static final int[] TERTIARY = {com.google.android.material.R.attr.colorTertiary,
            com.google.android.material.R.attr.colorOnTertiary};
    private static final int[] NEUTRAL = {com.google.android.material.R.attr.colorSurfaceContainerHighest,
            com.google.android.material.R.attr.colorOnSurfaceVariant};

    private static final String KEY_FAQ_OPEN = "faq_open";

    private FragmentSettingsBinding binding;
    private boolean[] faqOpen;

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        faqOpen = savedInstanceState != null ? savedInstanceState.getBooleanArray(KEY_FAQ_OPEN)
                : new boolean[getResources().getStringArray(R.array.faq_questions).length];
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putBooleanArray(KEY_FAQ_OPEN, faqOpen);
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        binding = FragmentSettingsBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        Insets.padHorizontal(binding.getRoot());
        Insets.padBottom(binding.settingsScroll);
        AppBars.collapseWhenShort(binding.settingsAppBar);
        for (View header : new View[]{binding.headerAppearance, binding.headerAccount, binding.headerHelp, binding.headerAbout, binding.headerSample}) {
            ViewCompat.setAccessibilityHeading(header, true);
        }
        binding.appVersion.setText(getString(R.string.app_version, BuildConfig.VERSION_NAME));
        binding.cardApp.setOnClickListener(v -> open(new AboutDialog(), "about"));

        setUpAppearance();
        setUpAccount();
        FaqList.fill(binding.faqList, binding.settingsContent, faqOpen);
        setUpAbout();
        setUpSample();
    }

    /** The user may come back from the system settings. */
    @Override
    public void onResume() {
        super.onResume();
        binding.rowNotifications.settingSummary.setText(Notifications.areAllowed(requireContext())
                ? R.string.settings_notifications_on : R.string.settings_notifications_off);
    }

    private void setUpAppearance() {
        String[] themes = getResources().getStringArray(R.array.theme_modes);
        fill(binding.rowTheme, R.drawable.ic_dark_mode, PRIMARY, R.string.settings_theme, themes[currentMode()]);
        binding.rowTheme.getRoot().setOnClickListener(v -> chooseTheme(themes));

        boolean available = DynamicColors.isDynamicColorAvailable();
        fill(binding.rowDynamicColor, R.drawable.ic_color, PRIMARY, R.string.settings_dynamic_color, getString(
                available ? R.string.settings_dynamic_color_summary : R.string.settings_dynamic_color_unavailable));
        makeSwitch(binding.rowDynamicColor, available, available && ThemeManager.isDynamicColorEnabled(requireContext()),
                (button, checked) -> {
                    ThemeManager.setDynamicColorEnabled(requireContext(), checked);
                    requireActivity().recreate();
                });
    }

    private void setUpAccount() {
        fill(binding.rowSignIn, R.drawable.ic_person, SECONDARY, R.string.settings_sign_in, getString(R.string.settings_sign_in_summary));
        binding.rowSignIn.getRoot().setOnClickListener(v -> startActivity(new Intent(requireContext(), LoginActivity.class)));

        fill(binding.rowNotifications, R.drawable.ic_notifications, SECONDARY, R.string.settings_notifications, "");
        binding.rowNotifications.getRoot().setOnClickListener(v -> openNotificationSettings());
    }

    private void setUpAbout() {
        fill(binding.rowWhatsNew, R.drawable.ic_sparkle, TERTIARY, R.string.whats_new_title, getString(R.string.settings_whats_new_summary));
        binding.rowWhatsNew.getRoot().setOnClickListener(v -> WhatsNewSheet.show(getChildFragmentManager()));

        fill(binding.rowPrivacy, R.drawable.ic_shield, TERTIARY, R.string.privacy_title, getString(R.string.settings_privacy_summary));
        binding.rowPrivacy.getRoot().setOnClickListener(v -> open(new PrivacySheet(), "privacy"));
    }

    private void setUpSample() {
        fill(binding.rowFailure, R.drawable.ic_cloud_off, NEUTRAL, R.string.settings_simulate_failure, getString(R.string.settings_simulate_failure_summary));
        makeSwitch(binding.rowFailure, true, CourseRepository.get().isSimulateFailure(), (button, checked) -> {
            CourseRepository.get().setSimulateFailure(checked);
            new ViewModelProvider(requireActivity()).get(CoursesViewModel.class).reload();
        });

        fill(binding.rowTestNotification, R.drawable.ic_notifications, NEUTRAL, R.string.settings_test_notification, getString(R.string.settings_test_notification_summary));
        binding.rowTestNotification.getRoot().setOnClickListener(v -> {
            if (!Notifications.sendReminder(requireContext())) openNotificationSettings();
        });
    }

    private void fill(ItemSettingBinding row, @DrawableRes int icon, @AttrRes int[] colors, @StringRes int title, CharSequence summary) {
        row.settingIcon.setImageResource(icon);
        row.settingIcon.setBackgroundTintList(ColorStateList.valueOf(MaterialColors.getColor(row.settingIcon, colors[0])));
        row.settingIcon.setImageTintList(ColorStateList.valueOf(MaterialColors.getColor(row.settingIcon, colors[1])));
        row.settingTitle.setText(title);
        row.settingSummary.setText(summary);
    }

    /** The whole row toggles, and screen readers announce the row as one switch. */
    private void makeSwitch(ItemSettingBinding row, boolean enabled, boolean checked, CompoundButton.OnCheckedChangeListener listener) {
        row.settingArrow.setVisibility(View.GONE);
        row.settingSwitch.setVisibility(View.VISIBLE);
        row.settingSwitch.setChecked(checked);
        row.settingSwitch.setEnabled(enabled);
        row.settingSwitch.setOnCheckedChangeListener(listener);
        row.getRoot().setEnabled(enabled);
        row.getRoot().setOnClickListener(v -> row.settingSwitch.toggle());
        ViewCompat.setAccessibilityDelegate(row.getRoot(), new AccessibilityDelegateCompat() {
            @Override
            public void onInitializeAccessibilityNodeInfo(@NonNull View host, @NonNull AccessibilityNodeInfoCompat info) {
                super.onInitializeAccessibilityNodeInfo(host, info);
                info.setClassName(Switch.class.getName());
                info.setCheckable(true);
                info.setChecked(row.settingSwitch.isChecked() ? AccessibilityNodeInfo.CHECKED_STATE_TRUE
                        : AccessibilityNodeInfo.CHECKED_STATE_FALSE);
            }
        });
    }

    private void chooseTheme(String[] themes) {
        new MaterialAlertDialogBuilder(requireContext())
                .setTitle(R.string.settings_theme)
                .setSingleChoiceItems(themes, currentMode(), (dialog, which) -> {
                    dialog.dismiss();
                    ThemeManager.setNightMode(requireContext(), MODES[which]);
                    if (binding != null) binding.rowTheme.settingSummary.setText(themes[which]);
                })
                .setNegativeButton(R.string.action_cancel, null)
                .show();
    }

    private int currentMode() {
        int mode = ThemeManager.getNightMode(requireContext());
        for (int i = 0; i < MODES.length; i++) if (MODES[i] == mode) return i;
        return 0;
    }

    private void openNotificationSettings() {
        startActivity(Notifications.settingsIntent(requireContext()));
    }

    /** A quick double tap must not open it twice. */
    private void open(DialogFragment dialog, String tag) {
        if (!getChildFragmentManager().isStateSaved() && getChildFragmentManager().findFragmentByTag(tag) == null) {
            dialog.showNow(getChildFragmentManager(), tag);
        }
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
