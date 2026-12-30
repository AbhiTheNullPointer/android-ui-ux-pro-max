package com.example.app.ui;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

/** One value describes the whole screen, so loading, content, empty and error can never overlap. */
public final class UiState<T> {

    public enum Status { LOADING, CONTENT, EMPTY, ERROR }

    @NonNull public final Status status;
    @Nullable public final T data;

    private UiState(@NonNull Status status, @Nullable T data) {
        this.status = status;
        this.data = data;
    }

    public static <T> UiState<T> loading() { return new UiState<>(Status.LOADING, null); }
    public static <T> UiState<T> content(@NonNull T data) { return new UiState<>(Status.CONTENT, data); }
    public static <T> UiState<T> empty() { return new UiState<>(Status.EMPTY, null); }
    public static <T> UiState<T> error() { return new UiState<>(Status.ERROR, null); }
}
