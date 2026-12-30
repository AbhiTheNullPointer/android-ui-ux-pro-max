package com.example.app.data;

import android.os.Handler;
import android.os.Looper;

import androidx.annotation.NonNull;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Sample data source. Replace load() with your network or database call; keep the callback contract. */
public final class CourseRepository {

    public interface Callback {
        void onSuccess(@NonNull List<Course> courses);
        void onError(@NonNull IOException error);
    }

    private static final CourseRepository INSTANCE = new CourseRepository();

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean simulateFailure;

    private CourseRepository() { }

    public static CourseRepository get() {
        return INSTANCE;
    }

    /** Sample-only switch (Settings) that makes the error state reachable. */
    public void setSimulateFailure(boolean fail) {
        simulateFailure = fail;
    }

    public boolean isSimulateFailure() {
        return simulateFailure;
    }

    /** Loads off the main thread; the callback runs on the main thread. */
    public void load(@NonNull Callback callback) {
        io.execute(() -> {
            try {
                Thread.sleep(600);
                if (simulateFailure) throw new IOException("Simulated failure");
                main.post(() -> callback.onSuccess(SAMPLE));
            } catch (IOException e) {
                main.post(() -> callback.onError(e));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
    }

    private static final List<Course> SAMPLE = Arrays.asList(
            new Course(1, "Linear algebra foundations", "Maths", "Vectors, matrices and the ideas behind them, built up from pictures before formulas. Each lesson ends with a short set of problems and worked solutions.", 24, 62),
            new Course(2, "Everyday statistics", "Maths", "Read charts critically, understand averages and spread, and know when a sample is too small to trust.", 16, 0),
            new Course(3, "Cell biology", "Science", "How cells store information, make energy and divide. Includes annotated microscope images.", 20, 35),
            new Course(4, "Physics of motion", "Science", "Forces, momentum and energy explained with experiments you can repeat at home.", 18, 100),
            new Course(5, "World history since 1900", "History", "The events and ideas that shaped the last century, told through letters, maps and photographs.", 30, 12),
            new Course(6, "Conversational Spanish", "Languages", "Short daily dialogues for travel, work and friends, with slow and natural-speed audio.", 40, 48),
            new Course(7, "Writing clearly", "Languages", "Plan, draft and edit essays that say what you mean. Weekly feedback prompts included.", 12, 0),
            new Course(8, "Chemistry of cooking", "Science", "Why bread rises, onions brown and sauces split, with a kitchen experiment in every lesson.", 14, 5));
}
