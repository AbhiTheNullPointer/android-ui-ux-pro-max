package com.example.app.ui;

import android.view.View;

import androidx.annotation.NonNull;

import com.example.app.R;
import com.example.app.databinding.ViewStateBinding;

/** Shows exactly one of: progress, message (empty or error), content. */
public final class StateViews {

    private StateViews() { }

    public static void render(@NonNull ViewStateBinding state, @NonNull View content,
                              @NonNull UiState.Status status, @NonNull Runnable onRetry, @NonNull Runnable onEmptyAction) {
        boolean error = status == UiState.Status.ERROR;
        boolean message = error || status == UiState.Status.EMPTY;
        content.setVisibility(status == UiState.Status.CONTENT ? View.VISIBLE : View.GONE);
        state.stateProgress.setVisibility(status == UiState.Status.LOADING ? View.VISIBLE : View.GONE);
        state.stateMessage.setVisibility(message ? View.VISIBLE : View.GONE);
        if (!message) return;
        state.stateIcon.setImageResource(error ? R.drawable.ic_cloud_off : R.drawable.ic_search);
        state.stateTitle.setText(error ? R.string.state_error_title : R.string.state_empty_title);
        state.stateBody.setText(error ? R.string.state_error_body : R.string.state_empty_body);
        state.stateAction.setText(error ? R.string.action_retry : R.string.action_show_all);
        state.stateAction.setOnClickListener(v -> (error ? onRetry : onEmptyAction).run());
    }
}
