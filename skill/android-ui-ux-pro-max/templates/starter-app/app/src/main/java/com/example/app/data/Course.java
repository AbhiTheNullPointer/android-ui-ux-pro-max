package com.example.app.data;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import java.util.Objects;

/** Immutable model; equals() lets DiffUtil detect content changes. */
public final class Course {

    public final long id;
    @NonNull public final String title;
    @NonNull public final String subject;
    @NonNull public final String description;
    public final int lessonCount;
    public final int progressPercent;

    public Course(long id, @NonNull String title, @NonNull String subject, @NonNull String description,
                  int lessonCount, int progressPercent) {
        this.id = id;
        this.title = title;
        this.subject = subject;
        this.description = description;
        this.lessonCount = lessonCount;
        this.progressPercent = progressPercent;
    }

    @Override
    public boolean equals(@Nullable Object o) {
        if (this == o) return true;
        if (!(o instanceof Course)) return false;
        Course c = (Course) o;
        return id == c.id && lessonCount == c.lessonCount && progressPercent == c.progressPercent
                && title.equals(c.title) && subject.equals(c.subject) && description.equals(c.description);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, title, subject, description, lessonCount, progressPercent);
    }
}
