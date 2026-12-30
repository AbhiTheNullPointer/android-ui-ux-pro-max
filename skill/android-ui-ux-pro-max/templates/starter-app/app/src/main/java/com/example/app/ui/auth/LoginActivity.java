package com.example.app.ui.auth;

import android.os.Bundle;
import android.view.View;
import android.view.inputmethod.EditorInfo;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.ViewCompat;
import androidx.lifecycle.ViewModelProvider;

import com.example.app.R;
import com.example.app.databinding.ActivityLoginBinding;
import com.example.app.databinding.ViewLoginFormBinding;
import com.example.app.util.Insets;
import com.google.android.material.snackbar.Snackbar;
import com.google.android.material.textfield.TextInputLayout;

/** Sign-in form. Phones show the form alone; layout-w840dp/ adds a brand pane beside it. */
public class LoginActivity extends AppCompatActivity {

    private ActivityLoginBinding binding;
    private ViewLoginFormBinding form;
    private LoginViewModel viewModel;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
        binding = ActivityLoginBinding.inflate(getLayoutInflater());
        form = binding.loginForm;
        setContentView(binding.getRoot());
        Insets.padAllWithIme(binding.loginScroll);
        ViewCompat.setAccessibilityHeading(form.loginTitle, true);

        viewModel = new ViewModelProvider(this).get(LoginViewModel.class);
        form.loginBack.setOnClickListener(v -> getOnBackPressedDispatcher().onBackPressed());
        form.signInButton.setOnClickListener(v -> submit());
        form.passwordInput.setOnEditorActionListener((v, action, event) -> {
            if (action != EditorInfo.IME_ACTION_DONE) return false;
            submit();
            return true;
        });
        // Validate when the user leaves a field, not on every key.
        form.emailInput.setOnFocusChangeListener((v, focused) -> { if (!focused && !email().isEmpty()) checkEmail(); });
        form.passwordInput.setOnFocusChangeListener((v, focused) -> { if (!focused && !password().isEmpty()) checkPassword(); });

        viewModel.getStatus().observe(this, this::render);
    }

    private void render(@NonNull LoginViewModel.Status status) {
        boolean busy = status == LoginViewModel.Status.SUBMITTING;
        form.signInButton.setEnabled(!busy);
        form.signInButton.setText(busy ? R.string.login_signing_in : R.string.login_sign_in);
        form.emailLayout.setEnabled(!busy);
        form.passwordLayout.setEnabled(!busy);
        form.loginProgress.setVisibility(busy ? View.VISIBLE : View.INVISIBLE);
        if (status == LoginViewModel.Status.SUCCESS) {
            setResult(RESULT_OK);
            finish();
        } else if (status == LoginViewModel.Status.FAILED) {
            Snackbar.make(binding.getRoot(), R.string.login_failed, Snackbar.LENGTH_LONG).show();
            viewModel.onFailureShown();
        }
    }

    private void submit() {
        boolean emailOk = checkEmail();
        boolean passwordOk = checkPassword();
        if (!emailOk) form.emailInput.requestFocus();
        else if (!passwordOk) form.passwordInput.requestFocus();
        else viewModel.signIn(email(), password());
    }

    private boolean checkEmail() {
        return check(form.emailLayout, LoginViewModel.isEmailValid(email()), getString(R.string.login_email_error));
    }

    private boolean checkPassword() {
        return check(form.passwordLayout, LoginViewModel.isPasswordValid(password()),
                getString(R.string.login_password_error, LoginViewModel.MIN_PASSWORD));
    }

    private static boolean check(TextInputLayout field, boolean valid, String message) {
        field.setError(valid ? null : message); // TextInputLayout announces the error to TalkBack
        return valid;
    }

    private String email() {
        return String.valueOf(form.emailInput.getText()).trim();
    }

    private String password() {
        return String.valueOf(form.passwordInput.getText());
    }
}
