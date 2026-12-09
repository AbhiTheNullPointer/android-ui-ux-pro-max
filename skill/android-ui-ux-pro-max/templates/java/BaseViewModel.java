package com.example.app.ui;

import androidx.annotation.MainThread;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

/**
 * Base ViewModel that exposes a simple loading/error/content state machine via LiveData.
 * Subclass this and add domain-specific LiveData fields.
 *
 * Usage in Fragment:
 *   viewModel.getUiState().observe(getViewLifecycleOwner(), state -> {
 *       loadingView.setVisibility(state == UiState.LOADING ? View.VISIBLE : View.GONE);
 *       emptyView.setVisibility(state == UiState.EMPTY ? View.VISIBLE : View.GONE);
 *       errorView.setVisibility(state == UiState.ERROR ? View.VISIBLE : View.GONE);
 *       contentView.setVisibility(state == UiState.CONTENT ? View.VISIBLE : View.GONE);
 *   });
 */
public abstract class BaseViewModel extends ViewModel {

    public enum UiState { LOADING, CONTENT, EMPTY, ERROR }

    private final MutableLiveData<UiState>  uiState   = new MutableLiveData<>(UiState.LOADING);
    private final MutableLiveData<String>   errorMsg  = new MutableLiveData<>();

    // -------------------------------------------------------------------------
    // Public LiveData accessors
    // -------------------------------------------------------------------------

    public LiveData<UiState> getUiState()  { return uiState;  }
    public LiveData<String>  getErrorMsg() { return errorMsg; }

    // -------------------------------------------------------------------------
    // Protected state setters (call from background work)
    // -------------------------------------------------------------------------

    @MainThread
    protected void setLoading() { uiState.setValue(UiState.LOADING); }

    @MainThread
    protected void setContent() { uiState.setValue(UiState.CONTENT); }

    @MainThread
    protected void setEmpty()   { uiState.setValue(UiState.EMPTY);   }

    @MainThread
    protected void setError(String message) {
        errorMsg.setValue(message);
        uiState.setValue(UiState.ERROR);
    }

    // -------------------------------------------------------------------------
    // Helper: post from background thread
    // -------------------------------------------------------------------------

    protected void postLoading()              { uiState.postValue(UiState.LOADING); }
    protected void postContent()              { uiState.postValue(UiState.CONTENT); }
    protected void postEmpty()                { uiState.postValue(UiState.EMPTY);   }
    protected void postError(String message)  {
        errorMsg.postValue(message);
        uiState.postValue(UiState.ERROR);
    }
}
