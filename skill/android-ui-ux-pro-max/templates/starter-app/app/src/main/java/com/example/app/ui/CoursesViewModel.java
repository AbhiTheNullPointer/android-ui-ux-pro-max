package com.example.app.ui;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.SavedStateHandle;
import androidx.lifecycle.ViewModel;

import com.example.app.data.Course;
import com.example.app.data.CourseRepository;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** Shared by Home and Courses. Filter and selection survive rotation and process death. */
public class CoursesViewModel extends ViewModel {

    private static final String KEY_SUBJECT = "subject";
    private static final String KEY_SELECTED = "selected";

    private final SavedStateHandle saved;
    private final CourseRepository repository = CourseRepository.get();
    private final MutableLiveData<UiState<List<Course>>> state = new MutableLiveData<>(UiState.loading());
    private final MutableLiveData<Course> selected = new MutableLiveData<>();
    private List<Course> all = Collections.emptyList();

    public CoursesViewModel(@NonNull SavedStateHandle saved) {
        this.saved = saved;
        reload();
    }

    public LiveData<UiState<List<Course>>> getState() { return state; }

    public LiveData<Course> getSelected() { return selected; }

    @Nullable public String getSubject() { return saved.get(KEY_SUBJECT); }

    public void reload() {
        state.setValue(UiState.loading());
        repository.load(new CourseRepository.Callback() {
            @Override
            public void onSuccess(@NonNull List<Course> courses) {
                all = courses;
                Long id = saved.get(KEY_SELECTED);
                if (id != null) select(id);
                publish();
            }

            @Override
            public void onError(@NonNull IOException error) {
                state.setValue(UiState.error());
            }
        });
    }

    /** @param subject null shows every subject */
    public void setSubject(@Nullable String subject) {
        saved.set(KEY_SUBJECT, subject);
        if (!all.isEmpty()) publish();
    }

    public void select(long id) {
        saved.set(KEY_SELECTED, id);
        for (Course c : all) if (c.id == id) selected.setValue(c);
    }

    /** Courses whose title or subject contains the text, in every subject. Empty text finds nothing. */
    @NonNull
    public List<Course> search(@NonNull String text) {
        String query = text.trim().toLowerCase(Locale.getDefault());
        List<Course> found = new ArrayList<>();
        if (query.isEmpty()) return found;
        for (Course c : all) {
            if ((c.title + '\n' + c.subject).toLowerCase(Locale.getDefault()).contains(query)) found.add(c);
        }
        return found;
    }

    /** The course in progress that is furthest along, or null. */
    @Nullable
    public Course getContinueCourse() {
        Course best = null;
        for (Course c : all) {
            boolean active = c.progressPercent > 0 && c.progressPercent < 100;
            if (active && (best == null || c.progressPercent > best.progressPercent)) best = c;
        }
        return best;
    }

    private void publish() {
        String subject = getSubject();
        List<Course> visible = new ArrayList<>();
        for (Course c : all) if (subject == null || subject.equals(c.subject)) visible.add(c);
        state.setValue(visible.isEmpty() ? UiState.empty() : UiState.content(visible));
    }
}
