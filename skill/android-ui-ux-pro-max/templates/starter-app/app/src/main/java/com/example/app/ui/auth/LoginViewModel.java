package com.example.app.ui.auth;

import android.os.Handler;
import android.os.Looper;
import android.util.Patterns;

import androidx.annotation.NonNull;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

/** Form state survives rotation; the pending request is dropped when the screen goes away. */
public class LoginViewModel extends ViewModel {

    public enum Status { IDLE, SUBMITTING, SUCCESS, FAILED }

    public static final int MIN_PASSWORD = 8;

    private final MutableLiveData<Status> status = new MutableLiveData<>(Status.IDLE);
    private final Handler main = new Handler(Looper.getMainLooper());

    public LiveData<Status> getStatus() { return status; }

    public static boolean isEmailValid(@NonNull String email) {
        return Patterns.EMAIL_ADDRESS.matcher(email).matches();
    }

    public static boolean isPasswordValid(@NonNull String password) {
        return password.length() >= MIN_PASSWORD;
    }

    /** Sample implementation: replace with your auth call. Emails starting with "fail" are rejected. */
    public void signIn(@NonNull String email, @NonNull String password) {
        if (status.getValue() == Status.SUBMITTING) return;
        status.setValue(Status.SUBMITTING);
        main.postDelayed(() -> status.setValue(email.startsWith("fail") ? Status.FAILED : Status.SUCCESS), 1200);
    }

    /** Call after showing the failure, so it is not shown again on rotation. */
    public void onFailureShown() {
        status.setValue(Status.IDLE);
    }

    @Override
    protected void onCleared() {
        main.removeCallbacksAndMessages(null);
    }
}
